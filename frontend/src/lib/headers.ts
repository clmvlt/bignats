import { t } from '@/i18n/fr'

/** Lit une ligne « Nom: valeur » par en-tête ; un nom répété cumule ses valeurs. */
export function parseHeaders(text: string): Record<string, string[]> {
	const headers: Record<string, string[]> = {}
	for (const line of text.split('\n').map(l => l.trim()).filter(Boolean)) {
		const i = line.indexOf(':')
		const name = line.slice(0, i).trim()
		if (i < 1 || /\s/.test(name)) throw new Error(t.publish.badHeader(line))
		;(headers[name] ??= []).push(line.slice(i + 1).trim())
	}
	return headers
}
export const showHeaders = (headers: Record<string, string[]> | null | undefined) =>
	Object.entries(headers ?? {}).flatMap(([name, values]) => values.map(v => `${name}: ${v}`)).join('\n')
