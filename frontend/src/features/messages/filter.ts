import type { MessageFilter } from '@/api'
import type { Message } from '@/api/types'

export type From = { kind: 'last' } | { kind: 'seq', seq: number } | { kind: 'date', date: string }

/** Point de départ choisi ; une saisie vide ou invalide revient aux plus récents. */
export function parseFrom(kind: From['kind'], text: string): From {
	const date = new Date(text)
	if (kind === 'seq' && /^[1-9]\d*$/.test(text)) return { kind, seq: Number(text) }
	if (kind === 'date' && !isNaN(date.getTime())) return { kind, date: date.toISOString() }
	return { kind: 'last' }
}

/** Sans point de départ, on lit du plus récent au plus ancien ; sinon dans l'ordre de réception. */
export const isBackward = (from: From) => from.kind === 'last'

/** `cursor` est la séquence où commence la page ; la première n'en a pas. */
export function pageRequest(from: From, subjects: string[], size: number, cursor: number | null): MessageFilter {
	if (isBackward(from)) return { subjects, interval: -size, startSeq: cursor ?? undefined }
	if (cursor !== null) return { subjects, interval: size, startSeq: cursor }
	return { subjects, interval: size, ...(from.kind === 'seq' ? { startSeq: from.seq } : from.kind === 'date' && { startTime: from.date }) }
}

export function sortPage(messages: Message[], from: From): Message[] {
	const sign = isBackward(from) ? -1 : 1
	return [...messages].sort((a, b) => sign * (a.seq_num - b.seq_num))
}

/** Début de la page suivante, ou `undefined` quand il n'y a plus rien à lire. */
export function nextCursor(page: Message[], from: From, size: number): number | undefined {
	if (page.length < size) return undefined
	const last = page[page.length - 1].seq_num
	if (!isBackward(from)) return last + 1
	return last > 1 ? last - 1 : undefined
}
