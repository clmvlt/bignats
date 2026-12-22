import { useQuery } from '@tanstack/react-query'
import { Component, useEffect, useRef, type ReactNode } from 'react'
import { connections } from '@/api'
import { AboutView } from '@/features/app/AboutView'
import { JournalView } from '@/features/app/JournalView'
import { SettingsView } from '@/features/app/SettingsView'
import { ConnectionsView } from '@/features/connections/ConnectionsView'
import { ConnectionView } from '@/features/connections/ConnectionView'
import { BucketView } from '@/features/kv/BucketView'
import { BucketsView } from '@/features/kv/BucketsView'
import { LiveView } from '@/features/live/LiveView'
import { StoresView } from '@/features/objects/StoresView'
import { StoreView } from '@/features/objects/StoreView'
import { StreamsView } from '@/features/streams/StreamsView'
import { StreamView } from '@/features/streams/StreamView'
import { t } from '@/i18n/fr'
import { useResolvedTheme } from '@/lib/prefs'
import { messageOf, queryClient } from '@/lib/query'
import { loadSchemas } from '@/lib/schemas'
import { syncLinks } from '@/lib/socket'
import { UiRoot } from '@/ui'
import { TabActive } from './active'
import css from './app.module.css'
import { Sidebar } from './Sidebar'
import { TabBar } from './TabBar'
import { closeTabs, useTabs, type Tab, type TabKind } from './tabs'

function Screen({ kind, conn = '', name = '' }: Tab) {
	switch (kind) {
		case 'home': return <ConnectionsView />
		case 'connection': return <ConnectionView id={conn} />
		case 'live': return <LiveView conn={conn} />
		case 'streams': return <StreamsView conn={conn} />
		case 'stream': return <StreamView conn={conn} name={name} />
		case 'kv': return <BucketsView conn={conn} />
		case 'bucket': return <BucketView conn={conn} name={name} />
		case 'objects': return <StoresView conn={conn} />
		case 'store': return <StoreView conn={conn} name={name} />
		case 'journal': return <JournalView />
		case 'settings': return <SettingsView />
		case 'about': return <AboutView />
	}
}

/** Une erreur de rendu reste dans son onglet. */
class Boundary extends Component<{ children: ReactNode }, { error?: unknown }> {
	state: { error?: unknown } = {}
	static getDerivedStateFromError(error: unknown) { return { error } }
	render() {
		if (this.state.error === undefined) return this.props.children
		return (
			<div className={css.crash} role="alert">
				<h2>{t.app.crashed}</h2><p>{messageOf(this.state.error)}</p>
				<button type="button" onClick={() => this.setState({ error: undefined })}>{t.common.retry}</button>
			</div>
		)
	}
}

/** Type de données affiché par chaque écran, tel qu'il figure dans les clés de requête. */
const DATA: Partial<Record<TabKind, string>> = { streams: 'streams', stream: 'streams', kv: 'kv', bucket: 'kv', objects: 'objects', store: 'objects' }

function TabPane({ tab, active }: { tab: Tab, active: boolean }) {
	// monté à la première visite, puis gardé : filtres et saisies survivent au changement d'onglet
	const visited = useRef(active)
	visited.current ||= active
	useEffect(() => {
		if (active && tab.conn && DATA[tab.kind]) void queryClient.refetchQueries({ queryKey: [tab.conn, DATA[tab.kind]], type: 'active', stale: true })
	}, [active, tab])
	if (!visited.current) return null
	return (
		<section className={css.pane} hidden={!active}>
			<TabActive.Provider value={active}><Boundary><Screen {...tab} /></Boundary></TabActive.Provider>
		</section>
	)
}

export function App() {
	const theme = useResolvedTheme()
	const { tabs, active, expanded } = useTabs()
	const known = useQuery({ queryKey: ['connections'], queryFn: connections.list }).data

	useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
	useEffect(() => { void loadSchemas() }, [])
	useEffect(() => {
		if (!known) return
		const ids = known.map(c => c.id)
		closeTabs(tab => !!tab.conn && !ids.includes(tab.conn))
		syncLinks(ids.filter(id => expanded.includes(id) || tabs.some(tab => tab.conn === id)))
	}, [known, tabs, expanded])

	return (
		<UiRoot>
			<div className={css.shell}>
				<Sidebar connections={known ?? []} />
				<main className={css.main}>
					<TabBar connections={known ?? []} />
					<div className={css.panes}>
						{tabs.length === 0 && <section className={css.pane}><ConnectionsView /></section>}
						{tabs.map(tab => <TabPane key={tab.id} tab={tab} active={tab.id === active} />)}
					</div>
				</main>
			</div>
		</UiRoot>
	)
}
