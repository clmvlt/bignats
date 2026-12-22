import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type TabKind =
	| 'home' | 'connection' | 'live' | 'streams' | 'stream' | 'kv' | 'bucket' | 'objects' | 'store'
	| 'journal' | 'settings' | 'about'

export interface Tab { id: string, kind: TabKind, conn?: string, name?: string }

interface TabState { tabs: Tab[], active: string | null, expanded: string[] }

export const useTabs = create<TabState>()(persist((): TabState => ({ tabs: [], active: null, expanded: [] }), { name: 'bignats-tabs' }))

export const tabId = (kind: TabKind, conn?: string, name?: string) => JSON.stringify([kind, conn ?? null, name ?? null])

/** Ouvre un onglet, ou revient dessus s'il existe déjà. */
export function openTab(kind: TabKind, conn?: string, name?: string) {
	const id = tabId(kind, conn, name)
	useTabs.setState(s => ({
		active: id,
		tabs: s.tabs.some(tab => tab.id === id) ? s.tabs : [...s.tabs, { id, kind, conn, name }],
	}))
}

export function closeTabs(match: (tab: Tab) => boolean) {
	useTabs.setState(s => {
		const tabs = s.tabs.filter(tab => !match(tab))
		if (tabs.length === s.tabs.length) return s
		if (tabs.some(tab => tab.id === s.active)) return { tabs }
		// l'onglet actif disparaît : on prend son voisin
		const index = s.tabs.findIndex(tab => tab.id === s.active)
		return { tabs, active: tabs[Math.min(Math.max(index, 0), tabs.length - 1)]?.id ?? null }
	})
}
export const closeTab = (id: string) => closeTabs(tab => tab.id === id)
export const activateTab = (id: string) => useTabs.setState({ active: id })

export const toggleExpanded = (conn: string) => useTabs.setState(s => ({
	expanded: s.expanded.includes(conn) ? s.expanded.filter(id => id !== conn) : [...s.expanded, conn],
}))
export const expand = (conn: string) => useTabs.setState(s => s.expanded.includes(conn) ? s : { expanded: [...s.expanded, conn] })
