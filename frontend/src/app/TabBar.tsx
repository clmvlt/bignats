import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { Connection } from '@/api/types'
import { t } from '@/i18n/fr'
import { cx } from '@/ui'
import css from './app.module.css'
import { KINDS } from './kinds'
import { activateTab, closeTab, useTabs, type Tab } from './tabs'

export function TabBar({ connections }: { connections: Connection[] }) {
	const { tabs, active } = useTabs()
	const current = useRef<HTMLDivElement>(null)
	useEffect(() => { void current.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }, [active, tabs.length, connections])
	if (tabs.length === 0) return null

	const connectionOf = (tab: Tab) => connections.find(c => c.id === tab.conn)?.name
	return (
		<div className={css.tabbar} aria-label={t.app.openTabs} role="group" onWheel={e => { e.currentTarget.scrollLeft += e.deltaY }}>
			{tabs.map(tab => {
				const { icon: Icon, label } = KINDS[tab.kind]
				const title = tab.name ?? label
				const connection = connectionOf(tab)
				return (
					<div key={tab.id} ref={tab.id === active ? current : undefined} className={cx(css.tab, tab.id === active && css.tabActive)}
						title={[connection, label, tab.name].filter(Boolean).join(' › ')}
						onAuxClick={e => { if (e.button === 1) closeTab(tab.id) }}>
						<button type="button" aria-current={tab.id === active ? 'page' : undefined} onClick={() => activateTab(tab.id)}>
							<Icon size={14} /><span>{title}</span>{connection && <small>{connection}</small>}
						</button>
						<button type="button" className={css.tabClose} aria-label={t.app.closeTab(title)} onClick={() => closeTab(tab.id)}><X size={14} /></button>
					</div>
				)
			})}
		</div>
	)
}
