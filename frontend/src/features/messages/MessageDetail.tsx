import { Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Message } from '@/api/types'
import { FormatSelect, PayloadView } from '@/features/payload/PayloadView'
import { t } from '@/i18n/fr'
import { formatBytes, formatDate } from '@/lib/format'
import { Button, CopyButton, css, DetailPanel, Tip } from '@/ui'
import { toEditorText, type MSG_FORMAT } from '@/utils/editor'

/** Ajoutés par le serveur à la lecture : ils répètent la fiche et ne font pas partie du message. */
const ADDED = ['Nats-Stream', 'Nats-Subject', 'Nats-Sequence', 'Nats-Time-Stamp']

interface Props {
	message: Message
	title: string
	format: MSG_FORMAT
	onFormat: (f: MSG_FORMAT) => void
	onClose: () => void
	onDelete?: () => void
	/** Pourquoi la suppression est impossible. */
	deleteReason?: string
	footer?: ReactNode
}

export function MessageDetail({ message, title, format, onFormat, onClose, onDelete, deleteReason, footer }: Props) {
	const headers = Object.entries(message.headers ?? {}).filter(([name]) => !ADDED.includes(name))
	return (
		<DetailPanel title={title} onClose={onClose}
			actions={<><FormatSelect value={format} onChange={onFormat} /><CopyButton value={() => toEditorText(message.payload, format)} /></>}
			footer={(footer || onDelete) && <>
				{footer}
				{onDelete && (deleteReason
					? <Tip text={deleteReason}><span tabIndex={0}><Button variant="danger" icon={Trash2} disabled>{t.messages.remove}</Button></span></Tip>
					: <Button variant="danger" icon={Trash2} onClick={onDelete}>{t.messages.remove}</Button>)}
			</>}>
			<dl className={css.props}>
				<dt>{t.messages.subject}</dt><dd className={css.mono}>{message.subject}</dd>
				<dt>{t.messages.received}</dt><dd>{formatDate(message.received_at)}</dd>
				<dt>{t.common.size}</dt><dd>{formatBytes(message.payload.length)}</dd>
				{headers.map(([name, values]) => values.map((value, i) => [<dt key={`${name}${i}`}>{name}</dt>, <dd key={`${name}${i}v`} className={css.mono}>{value}</dd>]))}
			</dl>
			<PayloadView payload={message.payload} subject={message.subject} format={format} />
		</DetailPanel>
	)
}
