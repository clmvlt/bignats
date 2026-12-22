import { Beef, Database, FileBox, Home, KeyRound, Layers, Package, Radio, ScrollText, Settings, SlidersHorizontal, type LucideIcon } from 'lucide-react'
import { t } from '@/i18n/fr'
import type { TabKind } from './layout'

export const KINDS: Record<TabKind, { icon: LucideIcon, label: string }> = {
	home: { icon: Home, label: t.app.connections },
	connection: { icon: SlidersHorizontal, label: t.connections.settings },
	live: { icon: Radio, label: t.app.live },
	streams: { icon: Layers, label: t.app.streams },
	stream: { icon: Database, label: t.app.streams },
	kv: { icon: KeyRound, label: t.app.kv },
	bucket: { icon: KeyRound, label: t.app.kv },
	objects: { icon: Package, label: t.app.objects },
	store: { icon: FileBox, label: t.app.objects },
	journal: { icon: ScrollText, label: t.app.journal },
	settings: { icon: Settings, label: t.app.settings },
	about: { icon: Beef, label: t.app.about },
}
