import { ARMES, ARMURES, caArmure, lamePossible, LAMES } from '../moteur/armes'
import { OBJETS, objetsValides, OBJETS_MAX } from '../moteur/objets'
import { parcheminLisible } from '../moteur/cartes'
import type { Classe, Fiche } from '../moteur/types'
import { cle, mots, nomDuSort, objetConnu } from './srd'

export interface ObjetLu { nom: string; nombre: number }
export type Equipe = Pick<Fiche, 'arme' | 'lame' | 'armure' | 'bouclier' | 'objets'>
export interface EquipementLu {
  equipe: Equipe
  /** Objets reconnus mais laissés de côté, faute d'harmonisation ou de place. */
  enTrop: string[]
  /** Parchemins dont le sort n'est pas écrit, n'a pas de carte ou n'est pas dans la liste de la classe. */
  parchemins: string[]
}

const sansNote = (s: string) => s.replace(/[([].*$/, '').trim()
const tous = (l: string[], dans: string[]) => l.length > 0 && l.every((x) => dans.includes(x))
/** « armor » disparaît déjà des mots d'un objet. */
const utiles = (srd: string) => mots(srd).filter((m) => !['weapon', 'armor', 'of', 'the'].includes(m))
/** « Longsword of Sharpness » : l'arme magique s'appelle « Sword of Sharpness », mais une épée longue en est une. */
const avecFamille = (m: string[]) => [...m, ...(m.some((x) => /sword$|^(rapier|scimitar|glaive)$/.test(x)) ? ['sword'] : []), ...(m.some((x) => /axe$/.test(x)) ? ['axe'] : []), ...(m.some((x) => /bow$/.test(x)) ? ['bow'] : [])]
/** « +1 » doit être écrit avec son signe : « Handaxe (2) » en compte deux. */
const bonus = (s: string) => s.match(/\+\s*(\d)/)?.[1]
const bonJuste = (srd: string, nom: string) => !/^\+\d/.test(srd) || bonus(srd) === bonus(nom)

/** L'entrée la plus précise dont tous les mots sont dans le nom : « Half Plate » avant « Plate ». */
function plusPrecis<T extends { srd: string; nom: string }>(table: Record<string, T>, nom: string, garde: (id: string) => boolean = () => true): string | undefined {
  const m = avecFamille(mots(nom))
  const exacts = Object.entries(table).filter(([, x]) => cle(nom) === cle(x.nom))
  const francais = Object.entries(table).filter(([, x]) => cle(nom).startsWith(cle(x.nom))).sort(([, a], [, b]) => b.nom.length - a.nom.length)
  const anglais = Object.entries(table).filter(([, x]) => tous(utiles(x.srd), m) && bonJuste(x.srd, nom)).sort(([, a], [, b]) => utiles(b.srd).length - utiles(a.srd).length)
  return [...exacts, ...anglais, ...francais].map(([id]) => id).find(garde)
}

const PAR_NOM = new Map<string, string>()
const cleNom = (s: string) => mots(s).filter((m) => m !== 'of' && m !== 'the').join(' ')
for (const [id, o] of Object.entries(OBJETS)) if (o.genre !== 'parchemin') for (const n of [...o.srd, o.nom]) PAR_NOM.set(cleNom(n), id)
/** Armures et boucliers magiques, qui s'écrivent avec le nom de la pièce : « +1 Chain Mail », « Adamantine Breastplate ». */
const ENCHANTEES = Object.entries(OBJETS).filter(([, o]) => o.genre === 'armure' && !/Shield|Ammunition/.test(o.srd[0])).sort(([, a], [, b]) => utiles(b.srd[0]).length - utiles(a.srd[0]).length)
const MUNITIONS = /\b(arrow|bolt|bullet|needle|ammunition|fl[eè]che|carreau|munition)s?\b/i

function objetDuNom(nom: string): string | undefined {
  for (const n of [nom, sansNote(nom), nom.replace(/^[^\s]+['’]s\s+/, ''), nom.replace(/^(vial|flask|dose)s? of /i, '')]) {
    const id = PAR_NOM.get(cleNom(n))
    if (id && bonJuste(OBJETS[id].srd[0], nom)) return id
  }
  const plus = nom.match(/\+([123])/)?.[1]
  if (plus && MUNITIONS.test(nom)) return `n${plus}-ammunition`
  return undefined
}

/** Pièce d'armure, avec sa magie. Des bottes en cuir n'en sont pas une. */
function armureDuNom(nom: string): { armure: string; magie?: string } | undefined {
  const m = mots(nom)
  const magie = ENCHANTEES.find(([, o]) => tous(utiles(o.srd[0]), m) && bonJuste(o.srd[0], nom))
  const id = plusPrecis(ARMURES, nom)
  if (!id) return undefined
  const francais = cle(nom).startsWith(cle(ARMURES[id].nom))
  const reste = m.filter((x) => !/^(of|\d+)$/.test(x) && !utiles(ARMURES[id].srd).includes(x) && !(magie && utiles(magie[1].srd[0]).includes(x)))
  return francais || !reste.length ? { armure: id, magie: magie?.[0] } : undefined
}

/** Sort d'un parchemin : « Spell Scroll (Fireball) », « Scroll of Bless ». */
function parcheminDuNom(nom: string): string | undefined {
  const sort = nom.match(/\(([^)]+)\)/)?.[1] ?? nom.replace(/^.*?(scroll|parchemin)s?\s*(of|de|:|,|-)?\s*/i, '')
  const srd = nomDuSort(sort)
  return Object.entries(OBJETS).find(([, o]) => o.genre === 'parchemin' && (cle(o.nom.replace('Parchemin : ', '')) === cle(sort) || (srd !== undefined && o.sortSrd === srd)))?.[0]
}

/** Équipement du jeu tiré des armes et des objets d'une feuille. `ca` et `dex` départagent plusieurs armures. */
export function equipementLu(lesArmes: string[], objets: ObjetLu[], ca: number | undefined, dex: number, classe: Classe): EquipementLu {
  const equipe: Equipe = {}
  const lus: string[] = []
  const parchemins: string[] = []
  const armures: { armure: string; magie?: string }[] = []

  const vues = new Set(lesArmes)
  for (const nom of [...lesArmes, ...objets.map((o) => o.nom).filter((n) => !vues.has(n))]) {
    if (equipe.arme || MUNITIONS.test(nom)) continue
    const lame = plusPrecis(LAMES, nom)
    const arme = objetDuNom(nom) ? undefined : plusPrecis(ARMES, nom, (id) => objetConnu(nom) || cle(sansNote(nom)) === cle(ARMES[id].nom) || !!lame)
    // « Mace of Terror » nomme son arme ; « Oathbow » n'en a qu'une sorte.
    const portee = arme ?? (lame && LAMES[lame].armes?.[0])
    if (!portee) continue
    equipe.arme = portee
    if (lame && lamePossible(lame, portee)) equipe.lame = lame
  }

  for (const { nom, nombre } of objets) {
    if (/scroll|parchemin/i.test(nom)) {
      const id = parcheminDuNom(nom)
      if (id && parcheminLisible(classe, id)) lus.push(...Array<string>(Math.min(nombre, OBJETS_MAX)).fill(id))
      else parchemins.push(nom)
      continue
    }
    const id = objetDuNom(nom)
    if (id) lus.push(...Array<string>(OBJETS[id].consommable ? Math.min(nombre, OBJETS_MAX) : 1).fill(id))
    if (/\b(shield|bouclier)\b/i.test(nom)) equipe.bouclier = true
    else {
      const a = armureDuNom(nom)
      if (a) armures.push(a)
    }
  }
  // La feuille ne dit pas quelle armure est portée : celle qui explique le mieux sa CA.
  const ecart = (a: string) => Math.abs((ca ?? 0) - caArmure(a, dex, !!equipe.bouclier))
  const portee = armures.sort((a, b) => ecart(a.armure) - ecart(b.armure))[0]
  if (portee) {
    equipe.armure = portee.armure
    if (portee.magie && !lus.includes(portee.magie)) lus.unshift(portee.magie)
  }
  const gardes = objetsValides(lus, equipe.lame)
  if (gardes.length) equipe.objets = gardes
  const enTrop = [...new Set(lus.filter((x) => !gardes.includes(x)))].map((x) => OBJETS[x].nom)
  return { equipe, enTrop, parchemins }
}
