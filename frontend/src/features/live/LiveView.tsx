import { useQuery } from '@tanstack/react-query'
import { Eraser, Pause, Play, Plus, Radio, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { connections as api } from '@/api'
import { MessageDetail } from '@/features/messages/MessageDetail'
import { PayloadPreview } from '@/features/payload/PayloadPreview'
import { FormatSelect } from '@/features/payload/PayloadView'
import { PublishForm } from '@/features/publish/PublishForm'
import { t } from '@/i18n/fr'
import { formatBytes, formatDate, formatNumber } from '@/lib/format'
import { useFormat } from '@/lib/prefs'
import { queryClient, useAction } from '@/lib/query'
import { clearLive, link, setPaused, useSession, type LiveMessage } from '@/lib/socket'
import { Badge, Button, css, Empty, Header, IconButton, Input, SearchInput, Split } from '@/ui'
import { DataTable, type Column } from '@/ui/DataTable'
import type { Connection } from '@/api/types'

export function LiveView({ conn }: { conn: string }) {
	const connection = useQuery({ queryKey: ['connections'], queryFn: api.list }).data?.find(c => c.id === conn)
	const { messages, paused, status, error } = useSession(conn)
	const [subject, setSubject] = useState('')
	const [search, setSearch] = useState('')
	const [active, setActive] = useState<LiveMessage | null>(null)
	const [format, setFormat] = useFormat(`${conn}/live`)

	const subjects = useMemo(() => (connection?.subscriptions ?? []).map(s => s.subject), [connection])
	const key = subjects.join('\n')
	useEffect(() => {
		const live = link(conn)
		live.subscribe(key ? key.split('\n') : [])
		return () => live.subscribe([])
	}, [conn, key])

	const save = useAction((next: string[]) => api.saveSubscriptions(conn, next.map(s => ({ subject: s }))), {
		failed: t.live.saveFailed,
		onSuccess: (_, next) => queryClient.setQueryData<Connection[]>(['connections'], all => all?.map(c => c.id === conn ? { ...c, subscriptions: next.map(s => ({ subject: s })) } : c)),
	})
	const add = () => {
		const wanted = subject.trim()
		if (wanted && !subjects.includes(wanted)) save.mutate([...subjects, wanted])
		setSubject('')
	}

	const rows = useMemo(() => {
		const wanted = search.trim().toLowerCase()
		return wanted ? messages.filter(m => m.subject.toLowerCase().includes(wanted) || m.payload.toLowerCase().includes(wanted)) : messages
	}, [messages, search])

	const columns: Column<LiveMessage>[] = [
		{ id: 'date', label: t.messages.received, width: '146px', render: m => formatDate(m.received_at) },
		{ id: 'subject', label: t.messages.subject, width: 'minmax(110px, 1fr)', render: m => <span className={css.mono} title={m.subject}>{m.subject}</span> },
		{ id: 'payload', label: t.common.value, width: 'minmax(120px, 2.4fr)', render: m => <PayloadPreview payload={m.payload} subject={m.subject} format={format} /> },
		{ id: 'size', label: t.common.size, width: '70px', right: true, render: m => formatBytes(m.payload.length) },
	]

	return (
		<div className={css.page}>
			<Header title={t.live.title} subtitle={t.live.subtitle}><Badge tone={status === 'connected' ? 'ok' : 'warn'}>{t.status[status]}</Badge></Header>
			{error && <p className={css.note}>{error}</p>}
			<div className={css.columns}>
				<aside className={css.aside}>
					<section className={css.section}>
						<h3>{t.live.subscriptions}</h3>
						<form className={css.pair} onSubmit={e => { e.preventDefault(); add() }}>
							<Input value={subject} aria-label={t.live.subject} placeholder="orders.>" onChange={e => setSubject(e.target.value)} />
							<Button type="submit" icon={Plus} disabled={!subject.trim()} busy={save.isPending}>{t.live.add}</Button>
						</form>
						{subjects.length === 0 && <p className={css.soft}>{t.live.noSubscriptions}</p>}
						<ul className={css.chips}>
							{subjects.map(s => <li key={s}><span className={css.mono}>{s}</span><IconButton icon={X} label={t.live.remove(s)} onClick={() => save.mutate(subjects.filter(x => x !== s))} /></li>)}
						</ul>
					</section>
					<section className={css.section} style={{ flex: '1 0 auto' }}><h3>{t.publish.title}</h3><PublishForm conn={conn} /></section>
				</aside>
				<Split id="live" detail={active && <MessageDetail message={active} title={active.subject} format={format} onFormat={setFormat} onClose={() => setActive(null)} />}>
					<div className={css.toolbar}>
						<SearchInput value={search} onChange={setSearch} />
						<FormatSelect value={format} onChange={setFormat} />
						<span className={css.soft}>{t.live.count(formatNumber(messages.length))}</span>
						<span className={css.spacer} />
						<IconButton icon={paused ? Play : Pause} active={paused} label={paused ? t.live.resume : t.live.pause} onClick={() => setPaused(conn, !paused)} />
						<Button icon={Eraser} disabled={!messages.length} onClick={() => { clearLive(conn); setActive(null) }}>{t.live.clear}</Button>
					</div>
					{paused && <p className={css.note}>{t.live.paused}</p>}
					<DataTable label={t.live.title} columns={columns} rows={rows} rowKey={m => String(m.id)} activeKey={active && String(active.id)} onActivate={setActive}
						empty={<Empty icon={Radio}><p>{search && messages.length ? t.common.noMatch : subjects.length ? t.live.waiting : t.live.empty}</p></Empty>} />
				</Split>
			</div>
		</div>
	)
}
