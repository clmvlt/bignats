/** Vrai si `subject` correspond au motif NATS : `*` vaut un segment, `>` tout le reste. */
export function subjectMatches(pattern: string, subject: string): boolean {
	const wanted = pattern.split('.'), given = subject.split('.')
	for (let i = 0; i < wanted.length; i++) {
		if (wanted[i] === '>') return given.length > i
		if (i >= given.length || (wanted[i] !== '*' && wanted[i] !== given[i])) return false
	}
	return wanted.length === given.length
}
