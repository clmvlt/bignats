import { create } from 'zustand'
import type { Message } from '@/api/types'
import { API_ROOT } from './http'
import { log } from './log'
import { queryClient } from './query'

export type Status = 'connecting' | 'connected' | 'disconnected'
export interface LiveMessage extends Message { id: number }
export type Metrics = Record<'varz' | 'connz', Record<string, unknown> | undefined>

export interface Session {
	status: Status
	error?: string
	/** Du plus récent au plus ancien. */
	messages: LiveMessage[]
	paused: boolean
	metrics?: Metrics
	metricsError?: string
}

/** Au-delà, les plus anciens messages reçus en direct sont oubliés. */
export const MAX_LIVE = 5000
const FLUSH_MS = 100
const RETRY_MAX_MS = 10_000
const CONNECTION_GONE = 4404

const EMPTY: Session = { status: 'connecting', messages: [], paused: false }

export const useSessions = create<Record<string, Session>>(() => ({}))
export const useSession = (id: string) => useSessions(s => s[id]) ?? EMPTY

function patch(id: string, change: Partial<Session> | ((s: Session) => Partial<Session>)) {
	useSessions.setState(all => {
		const session = all[id] ?? EMPTY
		return { [id]: { ...session, ...(typeof change === 'function' ? change(session) : change) } }
	})
}

let nextMessage = 1

/** Liaison WebSocket d'une connexion : état, abonnements en direct et métriques. */
class Link {
	private ws?: WebSocket
	private retry?: number
	private flush?: number
	private attempts = 0
	private pending: LiveMessage[] = []
	private subjects: string[] = []
	private metrics = false
	private closed = false

	constructor(private readonly id: string) { this.open() }

	private open() {
		const ws = new WebSocket(`${API_ROOT.replace(/^http/, 'ws')}/ws/sub?id=${encodeURIComponent(this.id)}`)
		this.ws = ws
		ws.onopen = () => {
			this.attempts = 0
			if (this.subjects.length) this.send('subscriptions_req', { subjects: this.subjects })
			if (this.metrics) this.send('metrics_req', { enabled: true })
		}
		ws.onmessage = e => this.receive(JSON.parse(e.data as string))
		ws.onclose = e => {
			if (this.closed || this.ws !== ws) return
			patch(this.id, { status: 'disconnected', error: e.reason || undefined })
			if (e.code === CONNECTION_GONE) return
			this.retry = window.setTimeout(() => this.open(), Math.min(1000 * 2 ** this.attempts++, RETRY_MAX_MS))
		}
	}

	private send(type: string, payload: unknown) {
		if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify({ type, payload }))
	}

	private receive({ type, payload }: { type: string, payload: any }) {
		switch (type) {
			case 'connection_status': {
				const wasDown = useSessions.getState()[this.id]?.status === 'disconnected'
				const connected = payload.status === 'connected'
				patch(this.id, { status: connected ? 'connected' : 'disconnected', error: payload.error || undefined })
				// les écrans restés en erreur pendant la coupure se rechargent seuls
				if (wasDown && connected) void queryClient.invalidateQueries({ queryKey: [this.id] })
				break
			}
			case 'nats_msg':
				if (useSessions.getState()[this.id]?.paused) return
				this.pending.push({ ...payload, payload: atob(payload.payload ?? ''), id: nextMessage++ })
				// un seul rendu par lot : un sujet bavard ne doit pas figer l'interface
				this.flush ??= window.setTimeout(() => {
					const batch = this.pending.reverse()
					this.pending = []
					this.flush = undefined
					patch(this.id, s => ({ messages: [...batch, ...s.messages].slice(0, MAX_LIVE) }))
				}, FLUSH_MS)
				break
			case 'metrics_resp':
				patch(this.id, payload.error ? { metricsError: payload.error } : { metrics: payload.nats, metricsError: undefined })
				break
			case 'error':
				log('error', 'WebSocket', payload.error)
				break
		}
	}

	subscribe(subjects: string[]) {
		this.subjects = subjects
		this.send('subscriptions_req', { subjects })
	}
	setMetrics(enabled: boolean) {
		this.metrics = enabled
		this.send('metrics_req', { enabled })
	}
	/** À appeler quand les paramètres de la connexion changent. */
	restart() {
		window.clearTimeout(this.retry)
		const old = this.ws
		this.attempts = 0
		patch(this.id, { status: 'connecting', error: undefined, metrics: undefined, metricsError: undefined })
		this.open()
		old?.close()
	}
	close() {
		this.closed = true
		window.clearTimeout(this.retry)
		window.clearTimeout(this.flush)
		this.ws?.close()
	}
}

const links = new Map<string, Link>()

/** Ouvre une liaison par connexion demandée et ferme les autres. */
export function syncLinks(ids: string[]) {
	for (const [id, link] of links) {
		if (ids.includes(id)) continue
		link.close()
		links.delete(id)
		useSessions.setState(({ [id]: _, ...rest }) => rest, true)
	}
	for (const id of ids) if (!links.has(id)) links.set(id, new Link(id))
}
/** Liaison de la connexion, ouverte au besoin : un écran peut s'afficher avant `syncLinks`. */
export function link(id: string): Link {
	let found = links.get(id)
	if (!found) links.set(id, found = new Link(id))
	return found
}
export const clearLive = (id: string) => patch(id, { messages: [] })
export const setPaused = (id: string, paused: boolean) => patch(id, { paused })
