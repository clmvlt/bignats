import { expect, test } from 'vitest'
import { subjectMatches } from './subjects'

test.each([
	['orders.new', 'orders.new', true],
	['orders.*', 'orders.new', true],
	['orders.*', 'orders.new.eu', false],
	['orders.>', 'orders.new.eu', true],
	['orders.>', 'orders', false],
	['>', 'orders', true],
	['orders.*.eu', 'orders.new', false],
	['orders', 'orders.new', false],
])('%s / %s → %s', (pattern, subject, expected) => {
	expect(subjectMatches(pattern, subject)).toBe(expected)
})
