import { useSyncExternalStore } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { MSG_FORMAT } from '@/utils/editor'

export type Theme = 'light' | 'dark' | 'system'

interface Prefs {
	theme: Theme
	/** Nombre de messages chargés à chaque page. */
	pageSize: number
	/** Format d'affichage retenu pour chaque stream, bucket ou écran live. */
	formats: Record<string, MSG_FORMAT>
}

export const usePrefs = create<Prefs>()(persist((): Prefs => ({ theme: 'system', pageSize: 100, formats: {} }), { name: 'bignats-prefs' }))

const systemDark = window.matchMedia('(prefers-color-scheme: dark)')

export function useResolvedTheme(): 'light' | 'dark' {
	const theme = usePrefs(s => s.theme)
	const dark = useSyncExternalStore(
		cb => { systemDark.addEventListener('change', cb); return () => systemDark.removeEventListener('change', cb) },
		() => systemDark.matches,
	)
	return theme === 'system' ? (dark ? 'dark' : 'light') : theme
}

export function useFormat(scope: string): [MSG_FORMAT, (format: MSG_FORMAT) => void] {
	const format = usePrefs(s => s.formats[scope]) ?? MSG_FORMAT.JSON
	return [format, next => usePrefs.setState(s => ({ formats: { ...s.formats, [scope]: next } }))]
}
