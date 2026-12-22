import { Reply, Send } from 'lucide-react'
import { useState } from 'react'
import { connections as api } from '@/api'
import type { Message } from '@/api/types'
import { EditFormatSelect, PayloadEditor } from '@/features/payload/PayloadEditor'
import { PayloadView } from '@/features/payload/PayloadView'
import { t } from '@/i18n/fr'
import { parseHeaders } from '@/lib/headers'
import { useAction } from '@/lib/query'
import { Button, css, Field, Input, Textarea } from '@/ui'
import { MSG_FORMAT, toPayload } from '@/utils/editor'

/** Publie un message, ou l'envoie comme une requête et montre la réponse. */
export function PublishForm({ conn, subject: initial = '', onSent }: { conn: string, subject?: string, onSent?: () => void }) {
	const [subject, setSubject] = useState(initial)
	const [headers, setHeaders] = useState('')
	const [text, setText] = useState('')
	const [format, setFormat] = useState(MSG_FORMAT.JSON)
	const [timeout, setTimeout] = useState('2000')
	const [reply, setReply] = useState<Message | null>(null)

	const message = () => {
		const { payload, error } = toPayload(text, format)
		if (payload === undefined) throw new Error(error)
		return { subject: subject.trim(), payload, headers: parseHeaders(headers) }
	}
	const publish = useAction(async () => api.publish(conn, message()), { done: () => t.publish.sent(subject.trim()), failed: t.publish.sendFailed, onSuccess: onSent })
	const request = useAction(async () => api.request(conn, message(), Number(timeout) || 2000), { failed: t.publish.requestFailed, onSuccess: r => { setReply(r); onSent?.() } })
	const ready = !!subject.trim()

	return (
		<>
			<Field label={t.publish.subject}><Input value={subject} placeholder="orders.new" onChange={e => setSubject(e.target.value)} /></Field>
			<div className={css.section} style={{ flex: '1 0 230px' }}>
				<div className={css.inline}><strong>{t.publish.payload}</strong><span className={css.spacer} /><EditFormatSelect value={format} onChange={setFormat} /></div>
				<PayloadEditor text={text} format={format} subject={subject} onChange={setText} />
			</div>
			<Field label={t.publish.headers} help={t.publish.headersHelp}><Textarea rows={2} value={headers} onChange={e => setHeaders(e.target.value)} /></Field>
			<div className={css.inline}>
				<Button variant="primary" icon={Send} busy={publish.isPending} disabled={!ready} onClick={() => publish.mutate()}>{t.publish.send}</Button>
				<Button icon={Reply} busy={request.isPending} disabled={!ready} onClick={() => { setReply(null); request.mutate() }}>{t.publish.request}</Button>
				<Input style={{ width: 90 }} type="number" min={1} title={t.publish.timeout} aria-label={t.publish.timeout} value={timeout} onChange={e => setTimeout(e.target.value)} />
			</div>
			{reply && <div className={css.section} style={{ flex: '1 0 200px' }}><h3>{t.publish.reply}</h3><PayloadView payload={reply.payload} subject={reply.subject} format={MSG_FORMAT.JSON} /></div>}
		</>
	)
}
