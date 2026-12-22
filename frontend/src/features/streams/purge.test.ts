import { expect, test } from 'vitest'
import type { StreamState } from '@/api/types'
import { purgeCount, purgeOptions } from './purge'

const state = { messages: 10, first_seq: 5, last_seq: 14, subjects: { 'a.x': 6, 'a.y': 3, b: 1 } } as unknown as StreamState

test('une saisie incomplète ne devient jamais une purge totale', () => {
	for (const amount of ['', '0', '-1', '1.5', 'abc']) {
		expect(purgeOptions('keep', amount, '')).toBeNull()
		expect(purgeOptions('seq', amount, 'a.>')).toBeNull()
	}
	expect(purgeOptions('all', '', ' a.> ')).toEqual({ subject: 'a.>' })
	expect(purgeOptions('seq', '7', '')).toEqual({ seq: 7 })
})
test("l'aperçu compte les messages concernés", () => {
	expect(purgeCount(state, {})).toEqual({ count: 10, exact: true })
	expect(purgeCount(state, { subject: 'a.*' })).toEqual({ count: 9, exact: true })
	expect(purgeCount(state, { subject: 'a.*', keep: 4 })).toEqual({ count: 5, exact: true })
	expect(purgeCount(state, { keep: 50 })).toEqual({ count: 0, exact: true })
	expect(purgeCount(state, { seq: 8 })).toEqual({ count: 3, exact: false })
})
