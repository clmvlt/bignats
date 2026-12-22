import type { PurgeOptions } from '@/api'
import type { StreamState } from '@/api/types'
import { subjectMatches } from '@/lib/subjects'

export type PurgeMode = 'all' | 'keep' | 'seq'

/** Traduit la saisie en options, ou `null` si elle est incomplète : une purge partielle ne doit jamais devenir totale. */
export function purgeOptions(mode: PurgeMode, amount: string, subject: string): PurgeOptions | null {
	const options: PurgeOptions = subject.trim() ? { subject: subject.trim() } : {}
	if (mode === 'all') return options
	if (!/^[1-9]\d*$/.test(amount)) return null
	return { ...options, [mode]: Number(amount) }
}

/** Nombre de messages supprimés ; `exact` est faux quand seul un maximum est connu. */
export function purgeCount(state: StreamState, options: PurgeOptions): { count: number, exact: boolean } {
	const concerned = options.subject
		? Object.entries(state.subjects ?? {}).reduce((n, [s, c]) => subjectMatches(options.subject!, s) ? n + c : n, 0)
		: state.messages
	if (options.keep) return { count: Math.max(0, concerned - options.keep), exact: true }
	if (options.seq) return { count: Math.min(concerned, Math.max(0, options.seq - state.first_seq)), exact: false }
	return { count: concerned, exact: true }
}
