/**
 * Les images du joueur (portraits des héros, dessins des monstres).
 * Elles vivent dans IndexedDB, jamais dans la sauvegarde `localStorage`, et sont lues une fois au départ dans une table en mémoire :
 * les vues restent synchrones. Aucun envoi : seules des adresses `data:image/` ou `blob:` servent d'image.
 * Tout accès au stockage est dans un `try` : sans IndexedDB ou sans place, l'image sert jusqu'à la fermeture de la page.
 */

const BASE = 'lames-et-destin-images'
const MAGASIN = 'images'

export type Genre = 'heros' | 'monstre'

/** Clé d'une image : `heros:<id de la fiche>` ou `monstre:<identifiant du profil>`. */
export const cle = (genre: Genre, id: string) => `${genre}:${id}`

/** Côté de l'image gardée, en pixels, et poids maximal de son adresse, en octets. */
export const COTE = 256
export const POIDS_MAX = 40 * 1024
/** Poids maximal d'un fichier choisi, en octets. */
export const FICHIER_MAX = 20 * 1024 * 1024
export const ZOOM_MAX = 4

/** Une adresse d'image sûre : `data:image/…;base64,…` d'un type lisible, ou `blob:`. Tout autre schéma (`http:`, `javascript:`, `data:image/svg+xml`…) est refusé. */
export const adresseSure = (s: unknown): s is string =>
  typeof s === 'string' && (/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(s) || /^blob:[^\s"'<>]+$/.test(s))

// ---------- Fichier choisi (contrôles purs) ----------

export type TypeImage = 'png' | 'jpeg' | 'webp' | 'gif' | 'svg'

const debute = (o: Uint8Array, octets: number[], depart = 0) => octets.every((x, i) => o[depart + i] === x)

/** Le vrai type d'après les premiers octets (jamais d'après le nom ni le type annoncé), ou `null` s'il n'est pas reconnu (HEIC, PDF, texte…). */
export function typeReel(o: Uint8Array): TypeImage | null {
  if (debute(o, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png'
  if (debute(o, [0xff, 0xd8, 0xff])) return 'jpeg'
  if (debute(o, [0x47, 0x49, 0x46, 0x38])) return 'gif'
  if (debute(o, [0x52, 0x49, 0x46, 0x46]) && debute(o, [0x57, 0x45, 0x42, 0x50], 8)) return 'webp'
  // Un SVG est du texte : après un éventuel BOM et des blancs, `<svg` ou `<?xml`.
  const debutTexte = new TextDecoder().decode(o.subarray(0, 512)).replace(/^﻿/, '').trimStart().toLowerCase()
  if (debutTexte.startsWith('<svg') || (debutTexte.startsWith('<?xml') && debutTexte.includes('<svg')) || debutTexte.startsWith('<!doctype svg')) return 'svg'
  return null
}

export type ErreurImage = 'image.err.gros' | 'image.err.svg' | 'image.err.type'

/** Ce qui empêche de garder le fichier avant même de le décoder : trop gros, SVG, ou pas une image des quatre formats. */
export function erreurFichier(taille: number, debut: Uint8Array): ErreurImage | null {
  if (taille > FICHIER_MAX) return 'image.err.gros'
  const type = typeReel(debut)
  if (type === 'svg') return 'image.err.svg'
  return type ? null : 'image.err.type'
}

/** Poids en octets de l'image d'une adresse `data:` (le texte base64 décodé). */
export function poidsOctets(adresse: string): number {
  const base64 = adresse.slice(adresse.indexOf(',') + 1)
  const bourrage = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0
  return Math.floor((base64.length * 3) / 4) - bourrage
}

const QUALITES = [0.92, 0.85, 0.78, 0.7, 0.62, 0.55, 0.48, 0.4, 0.33, 0.26, 0.2, 0.15, 0.1, 0.05]

/**
 * Cherche la meilleure qualité qui tient en `POIDS_MAX` : WebP d'abord ; si le navigateur ne sait pas l'écrire (il rend alors un autre type), JPEG.
 * `encoder(type, qualité)` rend une adresse `data:`. `null` : rien ne tient.
 */
export function reduire(encoder: (type: 'image/webp' | 'image/jpeg', qualite: number) => string): string | null {
  for (const type of ['image/webp', 'image/jpeg'] as const) {
    for (const q of QUALITES) {
      const a = encoder(type, q)
      // Le navigateur a ignoré le type demandé : on passe au suivant.
      if (!a.startsWith(`data:${type};`)) break
      if (poidsOctets(a) <= POIDS_MAX && adresseSure(a)) return a
    }
  }
  return null
}

// ---------- Cadre (calcul pur) ----------

export interface Cadrage {
  /** 1 : le plus grand carré de l'image ; jusqu'à `ZOOM_MAX`. */
  zoom: number
  /** Position du carré dans la marge libre de l'image, de 0 (gauche) à 1 (droite). */
  x: number
  /** De 0 (haut) à 1 (bas). */
  y: number
}

/** Au départ : le centre haut de l'image (le visage d'un portrait). */
export const CADRAGE_DEPART: Cadrage = { zoom: 1, x: 0.5, y: 0 }

const borne = (v: number, min: number, max: number) => (Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : min)

/** Cadrage ramené dans ses bornes. */
export const bornerCadrage = (c: Cadrage): Cadrage => ({ zoom: borne(c.zoom, 1, ZOOM_MAX), x: borne(c.x, 0, 1), y: borne(c.y, 0, 1) })

/** Le carré à découper dans une image de `larg` × `haut` : coin haut gauche et côté, en pixels de l'image. Toujours entièrement dans l'image. */
export function cadre(larg: number, haut: number, c: Cadrage): { sx: number; sy: number; cote: number } {
  const b = bornerCadrage(c)
  const cote = Math.max(1, Math.min(larg, haut) / b.zoom)
  return { sx: b.x * Math.max(0, larg - cote), sy: b.y * Math.max(0, haut - cote), cote }
}

/** Déplace le cadre de `dx`, `dy` pixels de l'aperçu (l'image suit le doigt : le cadre va dans l'autre sens). `apercu` : côté de l'aperçu en pixels. */
export function deplacer(larg: number, haut: number, c: Cadrage, dx: number, dy: number, apercu: number): Cadrage {
  const { cote } = cadre(larg, haut, c)
  const libreX = larg - cote
  const libreY = haut - cote
  const pixel = cote / Math.max(1, apercu)
  const b = bornerCadrage(c)
  return bornerCadrage({
    zoom: b.zoom,
    x: libreX > 0 ? b.x - (dx * pixel) / libreX : b.x,
    y: libreY > 0 ? b.y - (dy * pixel) / libreY : b.y,
  })
}

/** Change le zoom en gardant le centre du carré en place. */
export function zoomer(larg: number, haut: number, c: Cadrage, zoom: number): Cadrage {
  const avant = cadre(larg, haut, c)
  const neuf = bornerCadrage({ ...c, zoom })
  const apres = cadre(larg, haut, neuf)
  const centreX = avant.sx + avant.cote / 2
  const centreY = avant.sy + avant.cote / 2
  const libreX = larg - apres.cote
  const libreY = haut - apres.cote
  return bornerCadrage({
    zoom: neuf.zoom,
    x: libreX > 0 ? (centreX - apres.cote / 2) / libreX : neuf.x,
    y: libreY > 0 ? (centreY - apres.cote / 2) / libreY : neuf.y,
  })
}

// ---------- Table en mémoire et IndexedDB ----------

const table = new Map<string, string>()
const abonnes = new Set<() => void>()
/** Les images sont gardées sur l'appareil ; `false` : seulement jusqu'à la fermeture de la page. */
let durable = true
export const stockageDurable = () => durable

/** L'image d'une clé, ou rien. */
export const image = (k: string): string | undefined => table.get(k)

/** Appelée quand les images changent (lecture au départ, ajout, retrait) ; renvoie de quoi se désabonner. */
export function suivre(f: () => void): () => void {
  abonnes.add(f)
  return () => void abonnes.delete(f)
}
const prevenir = () => abonnes.forEach((f) => f())

const requete = <T>(r: IDBRequest<T>) => new Promise<T>((ok, ko) => {
  r.onsuccess = () => ok(r.result)
  r.onerror = () => ko(r.error)
})

let base: Promise<IDBDatabase> | null = null
function ouvrir(): Promise<IDBDatabase> {
  base ??= new Promise<IDBDatabase>((ok, ko) => {
    try {
      const o = indexedDB.open(BASE, 1)
      o.onupgradeneeded = () => o.result.createObjectStore(MAGASIN)
      o.onsuccess = () => ok(o.result)
      o.onerror = () => ko(o.error)
      o.onblocked = () => ko(new Error('bloqué'))
    } catch (e) {
      ko(e)
    }
  })
  // Un échec ne reste pas mémorisé : le prochain essai repart de zéro.
  base.catch(() => { base = null })
  return base
}

async function magasin(mode: IDBTransactionMode) {
  const db = await ouvrir()
  return db.transaction(MAGASIN, mode).objectStore(MAGASIN)
}

const CLE_LUE = /^(heros|monstre):.{1,80}$/

/** Lit les images enregistrées. Sans IndexedDB, la table reste vide et `stockageDurable()` devient faux. */
export async function charger(): Promise<void> {
  try {
    const m = await magasin('readonly')
    const [cles, valeurs] = await Promise.all([requete(m.getAllKeys()), requete(m.getAll())])
    cles.forEach((k, i) => {
      const v = valeurs[i]
      // Ce qui a déjà été posé pendant la lecture reste (c'est plus récent).
      if (typeof k === 'string' && CLE_LUE.test(k) && adresseSure(v) && !table.has(k)) table.set(k, v)
    })
    durable = true
  } catch {
    durable = false
  }
  prevenir()
}

/** Garde l'image. Renvoie `true` si elle est aussi enregistrée sur l'appareil, `false` si elle ne sert que jusqu'à la fermeture de la page. */
export async function poser(k: string, adresse: string): Promise<boolean> {
  if (!adresseSure(adresse)) return false
  table.set(k, adresse)
  prevenir()
  try {
    await requete((await magasin('readwrite')).put(adresse, k))
    durable = true
  } catch {
    durable = false
  }
  return durable
}

/** Enlève l'image : l'icône revient. */
export async function enlever(k: string): Promise<void> {
  if (!table.delete(k)) return
  prevenir()
  try {
    await requete((await magasin('readwrite')).delete(k))
  } catch { /* rien à enlever d'un stockage absent */ }
}

/** Copie l'image d'une clé sur une autre (héros gardés après une campagne). */
export async function copier(de: string, vers: string): Promise<void> {
  const a = table.get(de)
  if (a) await poser(vers, a)
}

/** Pour chaque héros gardé, l'image de son ancienne fiche vers celle de la nouvelle : `anciens` et `neufs` dans le même ordre (les neufs peuvent être moins nombreux). */
export const copiesDeHeros = (anciens: { id: string }[], neufs: { id: string }[]): [string, string][] =>
  neufs.map((n, i): [string, string] => [cle('heros', anciens[i].id), cle('heros', n.id)])

/** Ce que le jeu utilise encore : les héros des fiches, de la campagne, du combat en cours et de celui qu'on rejoue. */
export function heroisUtilises(r: { fiches: { id: string }[]; campagne: { heros: { id: string }[]; avant?: { id: string }[] | null } | null; partie: { heros: { id: string }[] } | null; depart: { fiches: { id: string }[] } | null }, ouvertes: string[] = []): Set<string> {
  const ids = [...r.fiches, ...(r.campagne?.heros ?? []), ...(r.campagne?.avant ?? []), ...(r.partie?.heros ?? []), ...(r.depart?.fiches ?? [])].map((f) => f.id)
  return new Set([...ids, ...ouvertes].map((id) => cle('heros', id)))
}

/** Ménage : enlève les images de héros qui ne servent plus. Les images de monstres restent. */
export async function menage(garder: Set<string>): Promise<void> {
  for (const k of [...table.keys()]) if (k.startsWith('heros:') && !garder.has(k)) await enlever(k)
}

/** Pour les tests : vide la table et oublie la base. */
export function reinitialiser() {
  table.clear()
  abonnes.clear()
  durable = true
  base = null
}
