import { beforeEach, expect, test, vi } from 'vitest'

vi.hoisted(() => {
	const values = new Map<string, string>()
	Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
		getItem: (k: string) => values.get(k) ?? null, setItem: (k: string, v: string) => values.set(k, v), removeItem: (k: string) => values.delete(k),
	} })
})
import { closeTab, closeTabs, openTab, tabId, useTabs } from './tabs'

beforeEach(() => useTabs.setState({ tabs: [], active: null, expanded: [] }))

test('rouvrir un onglet revient dessus sans le dupliquer', () => {
	openTab('streams', 'c1'); openTab('stream', 'c1', 'A'); openTab('streams', 'c1')
	expect(useTabs.getState().tabs).toHaveLength(2)
	expect(useTabs.getState().active).toBe(tabId('streams', 'c1'))
})
test("fermer l'onglet actif active son voisin", () => {
	openTab('stream', 'c1', 'A'); openTab('stream', 'c1', 'B'); openTab('stream', 'c1', 'C')
	closeTab(tabId('stream', 'c1', 'C'))
	expect(useTabs.getState().active).toBe(tabId('stream', 'c1', 'B'))
	closeTabs(() => true)
	expect(useTabs.getState()).toMatchObject({ tabs: [], active: null })
})
test("ne rien fermer ne notifie personne", () => {
	openTab('home')
	const before = useTabs.getState()
	closeTabs(() => false)
	expect(useTabs.getState()).toBe(before)
})
