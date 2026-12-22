import { expect, test } from 'vitest'
import { parseHeaders, showHeaders } from './headers'

test('en-têtes : aller-retour, valeurs multiples et « : » dans la valeur', () => {
	const headers = { A: ['1', '2'], Lien: ['http://x:80'] }
	expect(parseHeaders(showHeaders(headers))).toEqual(headers)
	expect(parseHeaders('\n  ')).toEqual({})
	for (const bad of ['sans deux-points', ': vide', 'nom espace: x']) expect(() => parseHeaders(bad)).toThrow()
})
