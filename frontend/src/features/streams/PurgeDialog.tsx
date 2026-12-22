import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { streams as api, type PurgeOptions } from '@/api'
import { t } from '@/i18n/fr'
import { formatNumber } from '@/lib/format'
import { useAction } from '@/lib/query'
import { Button, css, Dialog, Field, Input, Loaded, Select } from '@/ui'
import { purgeCount, purgeOptions, type PurgeMode } from './purge'

export function PurgeDialog({ conn, stream, onClose }: { conn: string, stream: string, onClose: () => void }) {
	const query = useQuery({ queryKey: [conn, 'streams', stream], queryFn: () => api.get(conn, stream), staleTime: 0 })
	const [mode, setMode] = useState<PurgeMode>('all')
	const [amount, setAmount] = useState('')
	const [subject, setSubject] = useState('')
	const purge = useAction((o: PurgeOptions) => api.purge(conn, stream, o), {
		done: t.streams.purged(stream), failed: t.streams.purgeFailed, refresh: [[conn, 'streams']], onSuccess: onClose,
	})
	const options = purgeOptions(mode, amount, subject)

	return (
		<Dialog title={t.streams.purgeTitle(stream)} open onClose={onClose}>
			<Field label={t.streams.purgeWhat}>
				<Select value={mode} onChange={setMode} options={[['all', t.streams.purgeAll], ['keep', t.streams.purgeKeep], ['seq', t.streams.purgeSeq]]} />
			</Field>
			{mode !== 'all' && <Field label={mode === 'keep' ? t.streams.purgeKeepCount : t.streams.purgeSeqValue}><Input autoFocus inputMode="numeric" value={amount} onChange={e => setAmount(e.target.value)} /></Field>}
			<Field label={t.streams.purgeSubject} help={t.streams.purgeSubjectHelp}><Input value={subject} placeholder={t.common.all} onChange={e => setSubject(e.target.value)} /></Field>
			<Loaded query={query}>{info => {
				const preview = options && purgeCount(info.state, options)
				return (
					<>
						<p className={css.note} role="status">{preview ? t.streams.purgePreview(formatNumber(preview.count), formatNumber(info.state.messages), preview.exact) : t.streams.purgeIncomplete}</p>
						<div className={css.actions}>
							<Button onClick={onClose}>{t.common.cancel}</Button>
							<Button variant="primary" busy={purge.isPending} disabled={!options || preview?.count === 0} onClick={() => options && purge.mutate(options)}>{t.streams.purge}</Button>
						</div>
					</>
				)
			}}</Loaded>
		</Dialog>
	)
}
