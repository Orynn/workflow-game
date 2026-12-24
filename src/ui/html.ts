import { ICONES } from './icones'

export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
export const icone = (nom: string) => `<svg viewBox="0 0 512 512" aria-hidden="true">${ICONES[nom] ?? ''}</svg>`
export const pourcent = (x: number) => `${Math.round(x * 100)} %`
/** Pourcentage dans la langue : « 56 % » en français (avec espace), « 56% » en anglais. */
export const pourcentDe = (langue: 'fr' | 'en', x: number) => (langue === 'en' ? `${Math.round(x * 100)}%` : pourcent(x))
export const signe = (n: number) => (n < 0 ? `−${-n}` : `+${n}`)
/** Texte d'attribution demandé par le SRD 5.2.1 français, mot pour mot. */
/** Mentions exactes demandées par chaque PDF officiel. */
export const ATTRIBUTION_EN = `This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at <a href="https://www.dndbeyond.com/srd">https://www.dndbeyond.com/srd</a>. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at <a href="https://creativecommons.org/licenses/by/4.0/legalcode">https://creativecommons.org/licenses/by/4.0/legalcode</a>.`
export const ATTRIBUTION = `Cette œuvre inclut du matériel issu du System Reference Document 5.2.1 (« SRD 5.2.1 ») de Wizards of the Coast LLC, disponible à l’adresse <a href="https://www.dndbeyond.com/srd">https://www.dndbeyond.com/srd</a>. Le SRD 5.2.1 est régi par la Licence Creative Commons Attribution 4.0 International, disponible à l’adresse <a href="https://creativecommons.org/licenses/by/4.0/legalcode">https://creativecommons.org/licenses/by/4.0/legalcode</a>.`
