import css from './brand.module.css'

// Déposer logo.svg ou logo.png dans src/assets/brand suffit pour remplacer le logo texte.
const files = import.meta.glob<string>('/src/assets/brand/logo.{svg,png}', { eager: true, query: '?url', import: 'default' })
const logo = Object.values(files)[0]

export function Logo({ large }: { large?: boolean }) {
	const className = large ? `${css.logo} ${css.large}` : css.logo
	return logo
		? <span className={`${className} ${css.plate}`}><img src={logo} alt="Bignats" /></span>
		: <span className={className} role="img" aria-label="Bignats">BIG<b>NATS</b></span>
}
