import { ICONES } from './icones'

export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
export const icone = (nom: string) => `<svg viewBox="0 0 512 512" aria-hidden="true">${ICONES[nom] ?? ''}</svg>`
export const pourcent = (x: number) => `${Math.round(x * 100)} %`
export const signe = (n: number) => (n < 0 ? `−${-n}` : `+${n}`)
