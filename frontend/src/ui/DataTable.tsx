import { ArrowDown, ArrowUp } from 'lucide-react'
import { useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { Virtuoso, type VirtuosoHandle } from 'react-virtuoso'
import { t } from '@/i18n/fr'
import { css, cx, Empty } from '.'

export interface Column<T> {
	id: string
	label: string
	/** Largeur au sens de `grid-template-columns`. */
	width: string
	render: (row: T) => ReactNode
	sort?: (row: T) => string | number
	right?: boolean
}

interface Props<T> {
	label: string
	columns: Column<T>[]
	rows: T[]
	rowKey: (row: T) => string
	activeKey?: string | null
	onActivate?: (row: T) => void
	checked?: ReadonlySet<string>
	onChecked?: (keys: Set<string>) => void
	/** Touche Suppr : lignes cochées, sinon la ligne active. */
	onDelete?: (keys: string[]) => void
	onEnd?: () => void
	footer?: ReactNode
	empty?: ReactNode
}

// Défini une fois : une nouvelle fonction à chaque rendu remonterait le pied de liste.
const parts = { Footer: ({ context }: { context?: ReactNode }) => <>{context}</> }

/** Liste virtualisée, pilotable au clavier, utilisée par tous les écrans. */
export function DataTable<T>({ label, columns, rows, rowKey, activeKey, onActivate, checked, onChecked, onDelete, onEnd, footer, empty }: Props<T>) {
	const list = useRef<VirtuosoHandle>(null)
	const anchor = useRef<string | null>(null)
	const [sort, setSort] = useState<{ id: string, desc: boolean } | null>(null)

	const sorted = useMemo(() => {
		const by = sort && columns.find(c => c.id === sort.id)?.sort
		if (!by) return rows
		const sign = sort.desc ? -1 : 1
		return [...rows].sort((a, b) => {
			const x = by(a), y = by(b)
			return sign * (typeof x === 'string' ? x.localeCompare(String(y), 'fr', { numeric: true }) : x - Number(y))
		})
	}, [rows, sort, columns])

	const template = (onChecked ? '20px ' : '') + columns.map(c => c.width).join(' ')
	const allChecked = !!checked && rows.length > 0 && rows.every(r => checked.has(rowKey(r)))
	const checkAll = () => onChecked?.(allChecked ? new Set() : new Set(rows.map(rowKey)))

	const toggle = (key: string, range: boolean) => {
		const next = new Set(checked)
		const keys = sorted.map(rowKey)
		const from = anchor.current ? keys.indexOf(anchor.current) : -1
		if (range && from >= 0) {
			const to = keys.indexOf(key)
			for (const k of keys.slice(Math.min(from, to), Math.max(from, to) + 1)) next.add(k)
		} else if (!next.delete(key)) next.add(key)
		anchor.current = key
		onChecked?.(next)
	}

	const move = (step: number) => {
		if (!sorted.length || !onActivate) return
		const current = sorted.findIndex(r => rowKey(r) === activeKey)
		const index = Math.max(0, Math.min(sorted.length - 1, current < 0 ? 0 : current + step))
		onActivate(sorted[index])
		list.current?.scrollIntoView({ index })
	}

	const onKeyDown = (e: KeyboardEvent) => {
		// les champs et boutons de la ligne gardent leur propre clavier
		if (e.target !== e.currentTarget && !(e.target instanceof HTMLInputElement && e.target.type === 'checkbox')) return
		if (e.key === 'ArrowDown') move(1)
		else if (e.key === 'ArrowUp') move(-1)
		else if (e.key === 'a' && (e.ctrlKey || e.metaKey) && onChecked) checkAll()
		else if (e.key === ' ' && e.target === e.currentTarget && activeKey && onChecked) toggle(activeKey, false)
		else if (e.key === 'Delete' && onDelete) {
			const keys = checked?.size ? [...checked] : activeKey ? [activeKey] : []
			if (keys.length) onDelete(keys)
		} else return
		e.preventDefault()
	}

	const header = (
		<div role="row" className={cx(css.row, css.head)} style={{ gridTemplateColumns: template }}>
			{onChecked && <input type="checkbox" className={css.check} checked={allChecked} onChange={checkAll} aria-label={t.common.selectAll} />}
			{columns.map(c => (
				<span key={c.id} role="columnheader" className={cx(c.right && css.right)} aria-sort={sort?.id === c.id ? (sort.desc ? 'descending' : 'ascending') : undefined}>
					{c.sort
						? <button type="button" onClick={() => setSort(s => s?.id !== c.id ? { id: c.id, desc: false } : s.desc ? null : { id: c.id, desc: true })}>
							{c.label}{sort?.id === c.id && (sort.desc ? <ArrowDown size={12} /> : <ArrowUp size={12} />)}
						</button>
						: c.label}
				</span>
			))}
		</div>
	)

	return (
		<div className={css.table} role="grid" aria-label={label} aria-rowcount={rows.length} tabIndex={0} onKeyDown={onKeyDown}>
			{header}
			{rows.length === 0 ? empty ?? <Empty /> : (
				<Virtuoso
					ref={list}
					className={css.rows}
					data={sorted}
					endReached={onEnd}
					computeItemKey={(_, row) => rowKey(row)}
					context={footer}
					components={parts}
					itemContent={(_, row) => {
						const key = rowKey(row)
						return (
							<div role="row" aria-selected={key === activeKey} style={{ gridTemplateColumns: template }}
								className={cx(css.row, onActivate && css.rowClickable, key === activeKey && css.rowActive)}
								onClick={() => onActivate?.(row)}>
								{onChecked && <input type="checkbox" className={css.check} checked={checked?.has(key) ?? false} aria-label={t.common.select(key)}
									onChange={() => undefined} onClick={(e: MouseEvent) => { e.stopPropagation(); toggle(key, e.shiftKey) }} />}
								{columns.map(c => <div key={c.id} role="gridcell" className={cx(c.right && css.right)}>{c.render(row)}</div>)}
							</div>
						)
					}}
				/>
			)}
		</div>
	)
}

/** Boutons de fin de ligne ; toujours visibles. */
export const RowActions = ({ children }: { children: ReactNode }) => <div className={css.cellActions}>{children}</div>
