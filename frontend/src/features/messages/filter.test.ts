import { expect, test } from 'vitest'
import type { Message } from '@/api/types'
import { nextCursor, pageRequest, sortPage, type From } from './filter'

const page = (...seqs: number[]) => seqs.map(seq_num => ({ seq_num }) as Message)
const last: From = { kind: 'last' }

test('du plus récent au plus ancien', () => {
	expect(pageRequest(last, [], 3, null)).toEqual({ subjects: [], interval: -3, startSeq: undefined })
	const sorted = sortPage(page(8, 9, 10), last)
	expect(sorted.map(m => m.seq_num)).toEqual([10, 9, 8])
	expect(nextCursor(sorted, last, 3)).toBe(7)
	expect(nextCursor(page(3, 2, 1), last, 3)).toBeUndefined()
	expect(nextCursor(page(5, 4), last, 3)).toBeUndefined()
})
test('dans l’ordre depuis une séquence ou une date', () => {
	const from: From = { kind: 'date', date: '2026-01-01T00:00:00Z' }
	expect(pageRequest(from, ['a'], 2, null)).toEqual({ subjects: ['a'], interval: 2, startTime: from.date })
	expect(pageRequest(from, ['a'], 2, 12)).toEqual({ subjects: ['a'], interval: 2, startSeq: 12 })
	expect(pageRequest({ kind: 'seq', seq: 5 }, [], 2, null)).toEqual({ subjects: [], interval: 2, startSeq: 5 })
	expect(nextCursor(page(10, 11), from, 2)).toBe(12)
})
