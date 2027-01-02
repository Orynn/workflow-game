import { ARMES, LAMES, tientBouclier } from './armes'
import { BASES, baseDe, CARTES, combosDe, paquetDe, paquetsDuGroupe } from './cartes'
import { emplacementsMax, INFOS, maitrise } from './fiches'
import { alea, distribution, melanger, VINGT, type Mode } from './hasard'
import { ESPECES, traitsDe } from './origines'
import { equipementDe, modsPortes, OBJETS, placeDe } from './objets'
import { MONSTRES_MAX, PROFILS } from './monstres'
import { A, C, E, formater, GABARITS, K, L, MOTS, msg, R, W, Z } from './messages'
import { bonusCouvert, deplacerZone, FOUILLE, PIEGE, terrainDe, zoneDe, ZONES, type Terrain } from './terrain'
import type { Action, Attaque, AttaqueMonstre, Attente, AuraMonstre, Carac, Carte, Combattant, Combo, Coup, Effet, Etat, EtatActif, Evenement, Fiche, Heros, Message, Monstre, Partie, PriseMonstre, Rang, Resultat, TypeCoup, TypeDegats } from './types'

export const MAIN_MAX = 7
export const EFFORT = 3
export const EFFORT_MAX = 2
const MARGE_EFFLEURE = 5

export const NOMS_ETATS: Record<Etat, string> = {
  gene: 'gêné', vise: 'exposé', aTerre: 'à terre', empoisonne: 'empoisonné', entrave: 'entravé', endormi: 'endormi', effraye: 'en fuite',
  esquive: 'sur ses gardes', avantage: 'en position', bouclier: 'bouclier +5', beni: 'béni', foi: 'foi +2',
  fascine: 'fasciné', paralyse: 'paralysé', aveugle: 'aveuglé', invisible: 'invisible', aura: 'aura sacrée', chance: 'coup de chance',
  interdit: 'perd son tour', etourdi: 'étourdi', banni: 'banni', domine: 'dominé', confus: 'confus', souleve: 'tenu à distance', ralenti: 'ralenti', maudit: 'maudit',
  affaibli: 'affaibli', illumine: 'illuminé', marque: 'marqué', amorce: 'amorce', ronge: 'rongé', sansSoin: 'soins bloqués', arme: 'arme renforcée', armeMagique: 'arme magique', essaim: 'élémentaires', chatiment: 'châtiment prêt',
  armure: 'armure magique', hate: 'hâte', vol: 'en vol', mirage: 'images miroir', sanctuaire: 'sanctuaire', epines: 'bouclier de feu', peau: 'résistance', resistance: 'peau de pierre',
  armureRongee: 'armure rongée', armeRongee: 'arme rongée', possede: 'possédé', etreint: 'agrippé', avale: 'avalé', isole: 'protégé des souffles', rage: 'enragé', temeraire: 'téméraire', inspire: 'inspiré', sacree: 'arme sacrée', abri: 'à l’abri', innee: 'sorcellerie innée', intensifie: 'sort intensifié', surcharge: 'surcharge', lien: 'lien de protection', sursis: 'protégé de la mort', heroisme: 'héroïsme', auraVie: 'aura de vie', espoir: 'espoir', rempart: 'rempart', geant: 'force des géants', enduit: 'arme enduite', antidote: 'antidote', tenu: 'tenu en respect', libre: 'libre', silence: 'réduit au silence', globe: 'globe', antimagie: 'antimagie', esprit: 'esprit fermé',
}
/** Un monstre effrayé s'enfuit ; un héros se bat encore, moins bien. */
/** Nom d'une amorce selon son combo. */
export const NOMS_COMBOS: Record<Combo, string> = { faille: 'faille ouverte', brasier: 'embrasé', sacre: 'marque sacrée', desequilibre: 'déséquilibré', resonance: 'en résonance', spores: 'couvert de spores' }
export const nomEtat = (c: Heros | Monstre, e: Etat) => (e === 'effraye' && c.camp === 'heros' ? 'effrayé' : e === 'amorce' && c.etats?.amorce?.combo ? NOMS_COMBOS[c.etats.amorce.combo] : NOMS_ETATS[e])

/** Une valeur de message (`c:m0`, `k:soin|Soin`, `e:effraye@heros`…) en français ; un nombre reste un nombre. */
function valeurFrancaise(p: Pick<Partie, 'heros' | 'monstres'>, v: string | number): string | number {
  if (typeof v === 'number') return v
  const genre = /^([ckeazrwl]):(.*)$/s.exec(v)
  if (!genre) return v
  const [, g, reste] = genre
  // Plusieurs combattants à la suite : `c:m8,m9`.
  if (g === 'c') return reste.split(',').map((id) => [...p.heros, ...p.monstres].find((x) => x.id === id)?.nom ?? id).join(', ')
  if (g === 'k') return reste.slice(reste.indexOf('|') + 1)
  if (g === 'a' || g === 'l') return reste.slice(reste.indexOf('|') + 1)
  if (g === 'e') { const [etat, camp] = reste.split('@'); return nomEtat({ camp } as Heros, etat as Etat) }
  if (g === 'z') return ZONES[reste].etiquette
  if (g === 'r') return reste === 'avant' ? 'avant' : 'arrière'
  return MOTS[reste as keyof typeof MOTS]
}

/** Le texte français d'un message, d'après la table de `messages.ts`. */
export function texteFrancais(p: Pick<Partie, 'heros' | 'monstres'>, m: Message): string {
  return formater(GABARITS[m.cle], Object.fromEntries(Object.entries(m.params ?? {}).map(([k, v]) => [k, valeurFrancaise(p, v)])), 'fr')
}

// ---------- Lecture de l'état ----------

export const debout = (c: Combattant) => c.pv > 0
export const profilDe = (m: Monstre) => PROFILS[m.profil]
/** Phases déjà commencées d'un monstre, dans l'ordre. */
export const phasesCommencees = (m: Monstre) => profilDe(m).phases?.slice(0, m.phase ?? 0) ?? []
/** Attaques d'un monstre : celles du profil, puis celles de ses phases commencées. Les numéros d'attaque ne bougent donc jamais. */
const attaquesDuProfil = (m: Monstre) => (m.phase ? [...profilDe(m).attaques, ...phasesCommencees(m).flatMap((f) => f.attaques ?? [])] : profilDe(m).attaques)
/** Hydre : autant de morsures que de têtes vivantes, dans le combat comme dans ce que l'écran annonce. */
const attaquesBrutes = (m: Monstre): AttaqueMonstre[] => {
  const base = attaquesDuProfil(m)
  const tetes = profilDe(m).tetes === undefined ? undefined : m.tetes
  return tetes === undefined ? base : base.map((a) => (a.type === 'melee' ? { ...a, nombre: tetes } : a))
}
/** Un monstre qui a perdu la moitié de ses PV ou plus : le SRD dit qu'il est « blessé » (Bloodied). */
export const blesse = (c: Combattant) => c.pv > 0 && c.pv <= c.pvMax / 2
/** Attaques de ce monstre, avec les dégâts qu'il fait en ce moment : sous la moitié de ses PV, les attaques à condition `blesse` changent. */
export const attaquesDe = (m: Monstre): AttaqueMonstre[] => {
  const base = attaquesBrutes(m)
  if (!blesse(m) || !base.some((a) => a.si?.some((s) => s.quand === 'blesse'))) return base
  return base.map((a) => ({ ...a, des: Math.max(0, a.des + (a.si ?? []).filter((s) => s.quand === 'blesse').reduce((t, s) => t + s.des, 0)) }))
}
/** L'attaque que ce coup joue : le sort d'une action légendaire, sinon l'attaque du monstre à ce numéro. */
export const attaqueDuCoup = (m: Monstre, coup: Pick<Coup, 'attaque' | 'sort'>): AttaqueMonstre => coup.sort ?? attaquesDe(m)[coup.attaque]
/** Ce que les conditions du SRD ajoutent à un coup contre ce héros : dégâts (`blesse` est déjà dans `attaquesDe`) et chute. */
export function conditionsDuCoup(h: Heros, a: AttaqueMonstre, elan: boolean): { des: number; chute: boolean; suite?: number } {
  let des = 0
  let chute = false
  let suite: number | undefined
  for (const s of a.si ?? []) {
    if (s.quand === 'elan' ? !elan : s.quand === 'cibleBlessee' ? !blesse(h) : s.quand === 'cibleEntravee' ? !entrave(h) && !h.etats.etreint?.agrippe : true) continue
    des += s.des
    chute ||= !!s.chute
    if (s.quand === 'elan') suite = s.suite
  }
  return { des, chute, ...(suite !== undefined && { suite }) }
}
/** Le premier coup de mêlée de ce monstre profiterait de son élan : il en a un, et n'est pas en train de frapper au passage. */
export const aElan = (m: Monstre, a: AttaqueMonstre) => a.type === 'melee' && !m.elanPris && !!a.si?.some((s) => s.quand === 'elan')
/** Caractéristique des sorts et du DD : le paladin, le rôdeur et le moine en ont une autre que celle de leurs armes. */
const magieDe = (h: Heros) => h.magie ?? INFOS[h.classe].magie ?? h.attaque
/** Caractéristique imposée par un sort d'espèce ou de don. */
const caracPour = (h: Heros, carte: Carte): Carac | undefined => {
  // Le moine manie ses armes avec sa caractéristique d'attaque.
  if (h.classe === 'moine' && h.arme && ARMES[h.arme].moine && carte.id === `l-${h.arme}`) return undefined
  const meilleure = (l: Carac[]) => l.reduce((x, c) => (h.mods[c] > h.mods[x] ? c : x))
  return carte.carac === 'mentale' ? meilleure(['int', 'sag', 'cha']) : carte.carac === 'agile' ? meilleure(['for', 'dex']) : carte.carac
}
/** Le héros tel qu'il joue cette carte : caractéristique, DD et bonus d'attaque imposés par un sort inné, une arme ou un objet. */
function tenant(h: Heros, carte: Carte): Heros {
  const carac = caracPour(h, carte)
  if (!carac && !carte.dd && !carte.toucher) return h
  return { ...h, ...(carac && { magie: carac }), ...(carac && carte.attaque?.genre === 'arme' && { prise: carac }), ...((carte.dd || carte.toucher) && { fixe: { dd: carte.dd, toucher: carte.toucher } }) }
}
/** Joue une carte avec ce qu'elle impose, sans rien laisser ensuite sur le héros. */
function enTenant(h: Heros, carte: Carte, faire: () => void) {
  const { magie, prise, fixe } = tenant(h, carte)
  Object.assign(h, { magie, prise, fixe })
  faire()
  delete h.magie
  delete h.prise
  delete h.fixe
}
/** Le héros a ce don, ou cette espèce toutes lignées confondues. */
const possede = (h: Heros, trait: string) => h.traits.some((t) => t === trait || t.startsWith(`${trait}-`))
const modDe = (h: Heros, genre: Attaque['genre']) => h.mods[genre === 'arme' ? h.prise ?? h.attaque : magieDe(h)]
const maitriseDe = (h: Heros) => maitrise(h.niveau) + Number(possede(h, 'ioun-stone-mastery'))
export const bonusAttaque = (h: Heros, genre: Attaque['genre'] = 'arme') => (genre === 'sort' && h.fixe?.toucher) || modDe(h, genre) + maitriseDe(h) + (genre === 'sort' ? h.equipement.sort : 0)
export const ddSorts = (h: Heros) => h.fixe?.dd ?? 8 + modDe(h, 'sort') + maitriseDe(h) + h.equipement.dd + (h.etats.innee ? 1 : 0) + (h.etats.intensifie ? 4 : 0)
/** Dé d'inspiration du barde, en valeur moyenne. */
const inspiration = (h: Heros) => Math.floor(h.niveau >= 15 ? 6.5 : h.niveau >= 10 ? 5.5 : h.niveau >= 5 ? 4.5 : 3.5)
/** Dégâts d'arme en plus pendant la rage. */
const fureur = (niveau: number) => (niveau >= 16 ? 4 : niveau >= 9 ? 3 : 2)
/** Encore dans le combat : ni à terre à 0 PV, ni banni. */
const present = (c: Combattant) => debout(c) && !c.etats.banni
export const caActuelle = (c: Combattant) => Math.max(c.ca, c.etats.armure?.valeur ?? 0) + ('profil' in c ? phasesCommencees(c as Monstre).reduce((s, f) => s + (f.ca ?? 0), 0) : 0) + (c.etats.foi ? 2 : 0) + (c.etats.bouclier ? 5 : 0) + (c.etats.hate ? 2 : 0) + (c.etats.lien ? 1 : 0) + (c.etats.abri ? 2 : 0) - (c.etats.ralenti ? 2 : 0) - perteDeCa(c)

/** CA que la corrosion retire à un héros : jamais sous 10 (le SRD détruit l'armure à ce seuil), jamais plus que sa CA de base ne le permet. */
export const perteDeCa = (c: Combattant) => (c.etats.armureRongee ? Math.max(0, Math.min(Math.floor(c.etats.armureRongee.valeur ?? 0), c.ca - 10)) : 0)
/** Plus grande baisse de ses jets pour toucher qu'une arme rongée peut subir : l'arme n'est jamais détruite (le SRD la détruit à −5), le héros ne perd pas son attaque. */
export const ARME_ROUILLE_MAX = 4

/** CA d'une cible contre une attaque : avec le couvert de son rang si l'attaque est un tir ou un sort à cible unique (`vise`). */
export const caContre = (p: Partie, c: Heros | Monstre, vise: boolean) => caActuelle(c) + bonusCouvert(p, c, vise)
export const agitPas = (m: Monstre) => !!(m.etats.endormi || m.etats.effraye || m.etats.fascine || m.etats.paralyse || m.etats.interdit || m.etats.etourdi || m.etats.banni)
/** Entravé : par un sort ou un coup, agrippé ou avalé par un monstre. */
export const entrave = (c: Combattant) => !!(c.etats.entrave || (c.etats.etreint && c.etats.etreint.libere !== 0 && !c.etats.etreint.agrippe) || c.etats.avale)
/** Ténèbres ou nuage encore actifs sur ce rang des monstres : la durée n'est pas finie, et le monstre qui s'y concentre est debout et capable d'agir. */
export function voileSur(p: Pick<Partie, 'voile' | 'manche' | 'monstres'>, rang: Rang): NonNullable<Partie['voile']> | undefined {
  const v = p.voile
  if (!v || v.rang !== rang || p.manche > v.jusqua) return undefined
  const source = p.monstres.find((m) => m.id === v.source)
  return source && debout(source) && !agitPas(source) ? v : undefined
}
/** Un monstre ne tient que s'il est debout, présent et capable d'agir. */
const retient = (m: Monstre | undefined): m is Monstre => !!m && debout(m) && !m.etats.banni && !agitPas(m)
/** Héros que ce monstre tient : agrippés ou avalés. */
export const tenusPar = (p: Pick<Partie, 'heros'>, m: Monstre) => p.heros.filter((h) => debout(h) && (h.etats.etreint?.monstre === m.id || h.etats.avale?.monstre === m.id))
/** Héros avalés par ce monstre. */
export const avalesPar = (p: Pick<Partie, 'heros'>, m: Monstre) => p.heros.filter((h) => debout(h) && h.etats.avale?.monstre === m.id)
/** En mêlée, tout coup qui touche une cible sans défense est critique. */
const sansDefense = (c: Combattant) => !!(c.etats.endormi || c.etats.paralyse)

export const herosDe = (p: Partie, id: string) => p.heros.find((h) => h.id === id)
export const monstreDe = (p: Partie, id: string) => p.monstres.find((m) => m.id === id)

/** Combattants debout atteignables en mêlée : l'avant, ou l'arrière si l'avant est vide. Ceux qui volent ne le sont qu'en dernier recours. */
export function enMelee<T extends Combattant>(camp: T[]): T[] {
  const vivants = camp.filter(present)
  const auSol = vivants.filter((c) => !c.etats.vol)
  const avant = auSol.filter((c) => c.rang === 'avant')
  return avant.length ? avant : auSol.length ? auSol : vivants
}

/** Héros qu'un monstre peut prendre pour cible. Un sanctuaire ne protège pas le dernier héros visable. */
function visables(p: Partie, melee: boolean): Heros[] {
  const tous = p.heros.filter(debout)
  // Un héros avalé est à l'abri des autres coups (abri total), sauf si tous les autres sont tombés ou avalés.
  const dehors = tous.filter((h) => !h.etats.avale)
  const vivants = dehors.length ? dehors : tous
  const exposes = vivants.filter((h) => !h.etats.sanctuaire)
  const l = exposes.length ? exposes : vivants
  return melee ? enMelee(l) : l
}

/** Héros qu'une attaque de monstre peut viser : ceux que ce monstre tient pour Swallow et Pummel, sinon ceux qui sont à portée. */
function ciblesDe(p: Partie, m: Monstre, a: AttaqueMonstre): Heros[] {
  if (a.tenu) return tenusPar(p, m).filter((h) => !h.etats.avale)
  // Le corps qu'un fantôme possède n'est jamais sa cible, et la Possession ne vise ni un héros déjà possédé ni un héros qui l'a repoussée.
  const l = visables(p, auContact(a)).filter((h) => h.etats.possede?.monstre !== m.id && !(a.possession && (h.etats.possede || m.epargnes?.includes(`possession:${h.id}`))))
  return a.siEntrave ? l.filter(immobilise) : l
}

/** Entravé, agrippé, paralysé, étourdi, endormi ou avalé : une cible que la morsure du vampire peut prendre. */
const immobilise = (h: Heros) => !!(h.etats.entrave || h.etats.etreint || h.etats.paralyse || h.etats.etourdi || h.etats.endormi || h.etats.avale)

/** Sort de concentration en cours, qui se rejoue sans emplacement. */
const enMaintien = (h: Heros, carte: Carte) => !!carte.maintien && h.concentration === carte.id
/** Ressource que coûte la carte à ce moment du combat. */
export const typeDe = (h: Heros, carte: Carte) => (enMaintien(h, carte) ? carte.maintien! : carte.type)

/** Lancé à son niveau de base sans emplacement : projectile magique à volonté, ou premier lancer d'un sort gagné en campagne. */
const aVolonte = (h: Heros, carte: Carte) => (carte.id === 'projectile' && h.niveau >= 18) || !!h.offertes?.includes(carte.id)

/** Un arcane mystique d'occultiste, de niveau 6 à 9, ne lance qu'un sort de son niveau. */
const convient = (h: Heros, carte: Carte, rang: number) => INFOS[h.classe].progression !== 'pacte' || rang < 5 || rang === carte.emplacement - 1

/** Rang de l'emplacement dépensé (0 pour le niveau 1), -1 si la carte est gratuite, null si rien ne convient. `choix` impose un niveau. */
export function emplacementUtilise(h: Heros, carte: Carte, choix?: number): number | null {
  if (enMaintien(h, carte)) return -1
  if (choix) return choix >= carte.emplacement && h.emplacements[choix - 1] > 0 && convient(h, carte, choix - 1) ? choix - 1 : null
  if (carte.emplacement === 0 || aVolonte(h, carte)) return -1
  const i = h.emplacements.findIndex((n, k) => k >= carte.emplacement - 1 && n > 0 && convient(h, carte, k))
  return i < 0 ? null : i
}

/** Niveaux d'emplacement avec lesquels le joueur peut lancer ce sort. 0 : sans emplacement. */
export function niveauxPossibles(h: Heros, carte: Carte): number[] {
  if (!carte.emplacement || enMaintien(h, carte)) return []
  const payants = h.emplacements.flatMap((n, i) => (n > 0 && i + 1 >= carte.emplacement && convient(h, carte, i) && (carte.surclasse || i === emplacementUtilise(h, carte)) ? [i + 1] : []))
  return aVolonte(h, carte) ? [0, ...payants] : payants
}

const nombreAttaques = (h: Heros) => 1 + Number(h.niveau >= 5) + (h.classe === 'guerrier' ? Number(h.niveau >= 11) + Number(h.niveau >= 20) : 0)
const facteur = (niveau: number) => 1 + Number(niveau >= 5) + Number(niveau >= 11) + Number(niveau >= 17)

/** Carte telle que ce héros la joue : chiffres de son niveau et de l'emplacement dépensé. */
export function carteDe(h: Heros, base: Carte, choix?: number): Carte {
  const c = structuredClone(base)
  const utilise = emplacementUtilise(h, base, choix)
  const plus = enMaintien(h, base) ? h.concentrationNiveau - base.emplacement : utilise === null || utilise < 0 ? 0 : utilise + 1 - base.emplacement
  const gain = (base.surclasse?.des ?? 0) * plus
  const fois = base.croissance ? facteur(h.niveau) : 1
  const mineur = !!c.srd && !c.emplacement
  const type = c.attaque?.degats ?? c.sauvegarde?.degats ?? c.auto?.degats
  // Évocation puissante du magicien, sorts mineurs du clerc et du druide, affinité élémentaire de l'ensorceleur.
  const bonus = !(c.srd || c.inne) ? 0 : (h.classe === 'magicien' && h.niveau >= 10) || ((h.classe === 'clerc' || h.classe === 'druide') && h.niveau >= 7 && mineur) || (h.classe === 'ensorceleur' && h.niveau >= 6 && (type === 'feu' || type === 'elementaire')) ? h.mods[h.attaque] : 0
  // Arts martiaux : le d6 du moine devient d8, d10 puis d12.
  const arts = base.arts ? (6 + 2 * (Number(h.niveau >= 5) + Number(h.niveau >= 11) + Number(h.niveau >= 17)) + 1) / 7 : 1
  const palier = Object.entries(base.paliersDes ?? {}).filter(([n]) => h.niveau >= Number(n)).at(-1)?.[1]
  if (palier && c.sauvegarde) c.sauvegarde.des = palier
  if (palier && c.soin) c.soin.des = palier
  if (palier && c.attaque) c.attaque.des = palier
  c.type = typeDe(h, base)
  if (c.conclusion) c.conclusion.des *= fois
  // Le souffle d'un drakéide a l'élément de son ancêtre.
  if (base.id === 'o-souffle' && c.sauvegarde) c.sauvegarde.degats = h.resistances[0] ?? 'elementaire'
  // Une arme polyvalente se tient d'une main avec un bouclier.
  if (c.attaque && base.id.startsWith('a-') && tientBouclier(h)) c.attaque.des = ARMES[base.id.slice(2)].des
  if (c.attaque) {
    if (base.rayons) c.attaque.nombre *= fois
    if (c.attaque.enchaine) c.attaque.enchaine *= arts
    c.attaque.des = c.attaque.des * arts * (base.rayons ? 1 : fois) + gain + (c.attaque.genre === 'sort' && c.attaque.nombre === 1 && !(mineur && c.attaque.mod) ? bonus : 0)
    c.attaque.nombre = Math.floor(c.attaque.nombre + (base.surclasse?.nombre ?? 0) * plus)
    if ((h.classe === 'guerrier' || INFOS[h.classe].double) && c.type === 'action' && c.attaque.genre === 'arme') c.attaque.nombre = nombreAttaques(h)
    // Décharge déchirante de l'occultiste : son Charisme à chaque rayon.
    if (h.classe === 'occultiste' && h.niveau >= 2 && c.srd === 'Eldritch Blast') c.attaque.mod = true
    // Sort mineur puissant de l'évocateur.
    if (h.classe === 'magicien' && h.niveau >= 3 && mineur) c.attaque.demi = true
    if (c.attaque.genre === 'arme') {
      if (c.type === 'bonus' && possede(h, 'deux-armes')) c.attaque.mod = true
      if (c.type === 'action' && c.portee !== 'distance' && !(c.portee === 'souple' && h.rang === 'arriere') && possede(h, 'deux-mains')) c.attaque.des *= 1.1
    }
    if (h.etats.hate && c.attaque.genre === 'arme' && c.type === 'action') c.attaque.nombre++
  }
  if (c.sauvegarde && c.sauvegarde.des) c.sauvegarde.des = c.sauvegarde.des * fois + gain + bonus
  if (c.sauvegarde?.des && h.classe === 'magicien' && h.niveau >= 3 && mineur) c.sauvegarde.moitie = true
  if (c.auto) c.auto.des += gain + bonus + (c.auto.plus ? modDe(h, 'sort') + maitriseDe(h) : 0)
  if (h.etats.surcharge && profiteDeSurcharge(base) && base.emplacement + plus <= 5) for (const x of [c.attaque, c.sauvegarde, c.auto]) if (x) x.des *= 1.7
  // Ennemi de toujours : la marque d'un rôdeur de niveau 20 passe au d10.
  if (h.classe === 'rodeur' && h.niveau >= 20) for (const e of c.impose ?? []) if (e.etat === 'marque') e.valeur = 5.5
  for (const e of [...(c.attaque?.surTouche ?? []), ...(c.sauvegarde?.effets ?? []), ...(c.effets ?? []).flatMap((x) => x.suite ?? [])]) if (e.parNiveau) e.valeur = (e.valeur as number) + e.parNiveau * plus
  for (const e of c.effets ?? []) {
    if (e.paliers) e.valeur = e.paliers[Math.min(plus, e.paliers.length - 1)]
    if (typeof e.valeur === 'number' && e.degats) e.valeur += gain
  }
  if (c.reaction?.riposte && c.reaction.riposte !== 'arme') c.reaction.riposte.des += gain
  if (c.soin) c.soin.des = c.soin.des * fois * arts + gain
  // Domaine de la vie : soins plus forts, qui profitent aussi au clerc.
  if (c.soin && !c.soin.temporaire && !c.soin.max && h.classe === 'clerc' && base.emplacement && c.soin.des < 999) {
    if (h.niveau >= 17 && c.soin.des < 70) c.soin.des *= 1.7
    if (h.niveau >= 3) c.soin.des += 2 + base.emplacement + plus
    if (h.niveau >= 6) c.retour = 2 + base.emplacement + plus
  }
  if (c.reaction?.ca === 'inspiration') c.reaction.ca = inspiration(h)
  if (c.reaction?.reduction) c.reaction.reduction *= fois
  if (c.cibles) c.cibles += (base.surclasse?.cibles ?? 0) * plus
  return c
}

/** Sorts à emplacement qui infligent des dégâts tout de suite. */
const profiteDeSurcharge = (c: Carte) => !!c.srd && c.emplacement > 0 && c.emplacement <= 5 && !!(c.attaque || c.sauvegarde?.des || c.auto)

const estMelee = (h: Heros, c: Carte) => c.portee === 'melee' || (c.portee === 'souple' && h.rang === 'avant')

function sauvegardeDe(c: Heros | Monstre, carac: Carac): number {
  if (c.camp === 'monstres') return profilDe(c).sauvegardes[carac] - (c.etats.maudit ? 2 : 0) - (c.etats.ralenti && carac === 'dex' ? 2 : 0)
  const maitrisee = INFOS[c.classe].sauvegardes.includes(carac) || (c.classe === 'roublard' && c.niveau >= 15 && (carac === 'sag' || carac === 'cha')) || (c.classe === 'moine' && c.niveau >= 14)
  return c.mods[carac] + (maitrisee ? maitriseDe(c) : 0) + (c.etats.beni ? 2 : 0) - (c.etats.maudit ? 2 : 0) - (c.etats.ralenti && carac === 'dex' ? 2 : 0) + c.equipement.sauvegardes
}

/** Espèce et objets qui aident contre l'empoisonnement, puis contre les sorts. */
const CONTRE_POISON = ['nain', 'belt-of-dwarvenkind', 'necklace-of-adaptation', 'periapt-of-health']
const CONTRE_SORTS = ['mantle-of-spell-resistance', 'ring-of-spell-turning', 'robe-of-the-archmagi', 'scarab-of-protection', 'staff-of-the-magi', 'spellguard-shield', 'vengeresse']
const modeSauvegarde = (c: Heros | Monstre, magie: boolean, carac?: Carac, etat?: Etat, souffle = false): Mode => (c.camp === 'heros' ? ((c.etats.affaibli && carac === 'for' ? -1 : 0) + Number(!!(c.etats.aura || c.etats.espoir || (carac === 'dex' && c.classe === 'barbare' && c.niveau >= 2) || (possede(c, 'gnome') && (carac === 'int' || carac === 'sag' || carac === 'cha')) || (etat === 'empoisonne' && (c.etats.antidote || CONTRE_POISON.some((x) => possede(c, x)))) || (magie && CONTRE_SORTS.some((x) => possede(c, x) || c.equipement.lame === x)) || (souffle && c.traits.some((x) => x.endsWith('-dragon-scale-mail')))))) as Mode : magie && profilDe(c).resistanceMagie ? 1 : 0)
const estMagique = (h: Heros, carte: Carte) => !!carte.srd || !!carte.inne || (!!INFOS[h.classe].progression && !INFOS[h.classe].magie)

/** Aura de protection : le Charisme du meilleur paladin debout, à toutes les sauvegardes du groupe. */
const auraDe = (p: Partie) => Math.max(0, ...p.heros.filter((h) => debout(h) && h.classe === 'paladin' && h.niveau >= 6).map((h) => Math.max(1, h.mods.cha)))

export function resultatPour(naturel: number, total: number, ca: number, critique = 20): Resultat {
  if (naturel === 1) return 'rate'
  if (naturel >= critique) return 'critique'
  return total >= ca ? 'touche' : total >= ca - MARGE_EFFLEURE ? 'effleure' : 'rate'
}

interface Contexte { mode: Mode; pour: string[]; contre: string[]; bonus: number; critique: number; melee: boolean }

const modeDe = (pour: string[], contre: string[]): Mode => (pour.length && !contre.length ? 1 : contre.length && !pour.length ? -1 : 0)

/** Un avantage de plus : il annule un désavantage, et ne s'ajoute pas à un avantage. */
const modeAvecAvantage = (mode: Mode): Mode => (mode < 0 ? 0 : 1)

/**
 * Portée d'une aura : le jeu n'a que deux rangs, et pas de mètres. 30 pieds et moins : le rang du monstre et le rang voisin ;
 * au-delà (jusqu'à 60 pieds) : deux rangs. Avec deux rangs, tout ce qui est à 30 pieds ou moins est donc toujours à portée ; la règle est écrite pour les rangs à venir.
 */
export const RANGS_ORDRE: Rang[] = ['avant', 'arriere']
export const rangsDePortee = (pieds: number) => (pieds <= 30 ? 1 : 2)
export const auraAPortee = (a: Rang, b: Rang, pieds: number) => Math.abs(RANGS_ORDRE.indexOf(a) - RANGS_ORDRE.indexOf(b)) <= rangsDePortee(pieds)

/** L'aura d'autorité d'un allié (ou du monstre lui-même) couvre ce monstre : le porteur est debout, capable d'agir, et assez proche. */
export const autoriteSur = (p: Pick<Partie, 'monstres'>, m: Monstre) =>
  p.monstres.some((c) => { const x = profilDe(c).autorite; return !!x && present(c) && !agitPas(c) && auraAPortee(c.rang, m.rang, x.pieds) })

/** Avantages et désavantages communs aux deux camps. */
function contexteCommun(att: Combattant, def: Combattant, melee: boolean, ennemisDevant: boolean) {
  const pour: string[] = []
  const contre: string[] = []
  if (att.etats.avantage) pour.push('en position')
  if (def.etats.vise) pour.push('cible exposée')
  if (entrave(def)) pour.push('cible entravée')
  if (def.etats.endormi) pour.push('cible endormie')
  if (def.etats.paralyse) pour.push('cible paralysée')
  if (def.etats.aveugle) pour.push('cible aveuglée')
  if (def.etats.illumine) pour.push('cible illuminée')
  if (def.etats.etourdi) pour.push('cible étourdie')
  if (att.etats.invisible) pour.push('invisible')
  if (def.etats.aTerre) (melee ? pour : contre).push('cible à terre')
  if (att.etats.gene) contre.push('gêné')
  if (att.etats.empoisonne) contre.push('empoisonné')
  if (entrave(att)) contre.push('entravé')
  if (att.etats.aveugle) contre.push('aveuglé')
  if (def.etats.invisible) contre.push('cible invisible')
  if (def.etats.aura) contre.push('aura sacrée')
  if (def.etats.esquive) contre.push('cible sur ses gardes')
  if (!melee && att.rang === 'avant' && ennemisDevant) contre.push('tir au contact')
  return { pour, contre }
}

/** L'arme du héros est magique (lame magique, sort qui la renforce) : la corrosion ne la touche pas. */
const armeMagique = (h: Heros) => !!(h.equipement.lame || h.etats.armeMagique)

/** Dégâts que l'affaiblissement retire à chaque jet de dégâts du héros. */
const malusDegats = (h: Heros) => Math.floor(h.etats.affaibli?.valeur ?? 0)

/** Nombre de coups d'une carte : un seul pour un héros ralenti. */
const coupsDe = (h: Heros, a: Attaque) => (h.etats.ralenti ? Math.min(1, a.nombre) : a.nombre)

/** Bonus pour toucher, avec l'équipement et les sorts en cours. */
function bonusTotal(h: Heros, a: Attaque, melee: boolean): number {
  const arme = a.genre === 'arme'
  return bonusAttaque(h, a.genre) + (arme && !melee && possede(h, 'archerie') ? 2 : 0) + (h.etats.beni ? 2 : 0) - (h.etats.maudit ? 2 : 0) - (arme && !armeMagique(h) ? Math.floor(h.etats.armeRongee?.valeur ?? 0) : 0) + Math.floor(h.etats.inspire?.valeur ?? 0) + (arme && h.equipement.lame ? LAMES[h.equipement.lame].toucher ?? 0 : 0) + (arme && !melee ? h.equipement.tirToucher : 0) + (arme ? (h.etats.armeMagique?.valeur ?? 0) + (h.etats.sacree?.valeur ?? 0) : 0)
}

/** Chiffres d'une carte pour ce héros, sans parler d'une cible : ni avantage, ni résistance, ni dégâts sous condition. */
export function mesures(heros: Heros, base: Carte, emplacement?: number, partie?: Pick<Partie, 'heros' | 'monstres'>) {
  const h = tenant(heros, base)
  const carte = carteDe(h, base, emplacement)
  const soutien = partie ? bonusSoutien(partie, h, carte) : undefined
  const { attaque: a, sauvegarde: s, auto, soin } = carte
  return {
    ...(a && { attaque: { toucher: bonusTotal(h, a, estMelee(h, carte)), nombre: coupsDe(h, a), degats: Math.max(0, Math.floor(a.des + (a.mod ? modDe(h, a.genre) : 0)) - malusDegats(h)), type: typeArme(h, a), coup: coupPhysique(h, a) } }),
    ...(s && { sauvegarde: { carac: s.carac, dd: ddSorts(h), degats: Math.max(0, Math.floor(s.des) - malusDegats(h)), type: s.degats, moitie: s.moitie } }),
    ...(auto && { auto: { degats: Math.floor(auto.des), type: auto.degats } }),
    ...(soin && { soin: pvRendus(h, carte), ...(soutien && { combo: soutien.des }) }),
    ...(carte.reaction?.reduction && { epargne: pvEpargnes(h, carte.reaction) }),
  }
}

function contexteHeros(p: Partie, h: Heros, a: Attaque, melee: boolean, cible: Monstre): Contexte {
  const ennemisDevant = p.monstres.some((m) => debout(m) && m.rang === 'avant' && !agitPas(m))
  const { pour, contre } = contexteCommun(h, cible, melee, ennemisDevant)
  // Ténèbres ou nuage : on voit mal ce qui se trouve sur le rang voilé.
  if (voileSur(p, cible.rang)) contre.push('cible dans le voile')
  // Forme floue : désavantage, sauf si le monstre ne peut pas agir.
  // « Incapacitated » du SRD : endormi, paralysé, étourdi, fasciné, interdit ou banni (effrayé ne neutralise pas).
  const neutralise = !!(cible.etats.endormi || cible.etats.paralyse || cible.etats.etourdi || cible.etats.fascine || cible.etats.interdit || cible.etats.banni)
  if (profilDe(cible).flou && !neutralise) contre.push('forme floue')
  const arme = a.genre === 'arme'
  if (h.etats.effraye) contre.push('effrayé')
  // Affaibli : désavantage aux jets de Force, donc aux attaques d'arme qui se font avec la Force.
  if (arme && h.etats.affaibli && (h.prise ?? h.attaque) === 'for') contre.push('affaibli')
  if (arme && h.etats.temeraire) pour.push('téméraire')
  if (!arme && h.etats.innee) pour.push('sorcellerie innée')
  if (h.classe === 'rodeur' && h.niveau >= 17 && cible.etats.marque?.auteur === h.id) pour.push('proie marquée')
  if (possede(h, 'ring-of-elemental-command') && profilDe(cible).type === 'elementaire') pour.push('maîtrise élémentaire')
  if (['verite', 'gem-of-seeing', 'robe-of-eyes'].some((x) => possede(h, x))) for (const x of ['cible invisible', 'aveuglé']) if (contre.includes(x)) contre.splice(contre.indexOf(x), 1)
  return {
    pour, contre, melee, mode: modeDe(pour, contre),
    bonus: bonusTotal(h, a, melee),
    critique: h.classe === 'guerrier' && a.genre === 'arme' ? (h.niveau >= 15 ? 18 : h.niveau >= 3 ? 19 : 20) : 20,
  }
}

/** Dés ajoutés à la première touche d'arme de la manche : attaque sournoise, frénésie du berserker, tueur de colosses du chasseur. */
function sournoise(p: Partie, h: Heros, a: Attaque, mode: Mode, cible: Monstre): number {
  if (a.genre !== 'arme' || h.sournoise) return 0
  if (h.classe === 'barbare') return h.niveau >= 3 && h.etats.rage && h.etats.temeraire ? fureur(h.niveau) * 3.5 : 0
  if (h.classe === 'rodeur') return h.niveau >= 3 && cible.pv < cible.pvMax ? 4.5 : 0
  if (h.classe !== 'roublard' || mode < 0) return 0
  const diversion = p.heros.some((x) => x.id !== h.id && debout(x) && x.rang === 'avant')
  return mode > 0 || diversion ? Math.ceil(h.niveau / 2) * 3.5 : 0
}

/**
 * Dés en plus d'une carte de conclusion : la cible porte l'amorce du même combo, posée par un autre héros encore debout.
 * `carte` est la carte déjà adaptée au niveau (`carteDe`).
 */
export function bonusCombo(p: Pick<Partie, 'heros'>, h: Heros, carte: Carte, cible: Monstre): number {
  const k = carte.conclusion
  const amorce = cible.etats.amorce
  if (!k || !amorce || !amorce.combo || !combosDe(k).includes(amorce.combo) || !amorce.auteur || amorce.auteur === h.id) return 0
  const auteur = p.heros.find((x) => x.id === amorce.auteur)
  if (!auteur || !debout(auteur)) return 0
  return relayeurDe(p, h, cible) ? k.des * 2 : k.des
}

/**
 * Part en dés (valeur moyenne, arrondie à l'inférieur) d'une carte de soutien, et ennemi dont elle consomme l'amorce :
 * le premier ennemi debout qui porte l'amorce de son combo, posée par un autre héros encore debout que `h`.
 * `carte` est la carte déjà adaptée au niveau (`carteDe`).
 */
export function bonusSoutien(p: Pick<Partie, 'heros' | 'monstres'>, h: Heros, carte: Carte): { des: number; monstre: Monstre } | undefined {
  const k = carte.soutien ? carte.conclusion : undefined
  if (!k) return undefined
  const monstre = p.monstres.find((m) => {
    const a = m.etats.amorce
    const auteur = a?.auteur && a.auteur !== h.id ? p.heros.find((x) => x.id === a.auteur) : undefined
    return debout(m) && !!a?.combo && combosDe(k).includes(a.combo) && !!auteur && debout(auteur)
  })
  return monstre && { des: Math.floor(k.des), monstre }
}

/**
 * Une carte de soutien jouée avec une amorce adverse à profiter : l'amorce disparaît, son auteur pioche, le journal le dit.
 * Renvoie les PV en plus (0 sans amorce).
 */
function soutenir(p: Partie, h: Heros, carte: Carte): number {
  const s = bonusSoutien(p, h, carte)
  if (!s) return 0
  const auteur = p.heros.find((x) => x.id === s.monstre.etats.amorce!.auteur)!
  const pleine = auteur.main.length >= MAIN_MAX
  delete s.monstre.etats.amorce
  piocher(p, auteur, 1)
  noter(p, { genre: 'info', auteur: h.id, cible: s.monstre.id, ...msg(pleine ? 'journal.combo.soutien.plein' : 'journal.combo.soutien', { c: C(h), k: K(carte), c2: C(auteur), n: Math.round(s.des / 3.5) }) })
  return s.des
}

/** Héros qui a relayé l'amorce de la cible, s'il est encore debout et n'est pas celui qui conclut. */
export function relayeurDe(p: Pick<Partie, 'heros'>, h: Heros, cible: Monstre): Heros | undefined {
  const id = cible.etats.amorce?.relais
  const relayeur = id && id !== h.id ? p.heros.find((x) => x.id === id) : undefined
  return relayeur && debout(relayeur) ? relayeur : undefined
}

const JOURNAL_RELAIS: Partial<Record<Combo, string>> = { faille: 'journal.relais.faille', brasier: 'journal.relais.brasier', sacre: 'journal.relais.sacre' }

/**
 * Une carte de relais qui touche relaie l'amorce de son combo, posée par un autre héros debout et pas encore relayée.
 * Écrit le relayeur sur l'amorce et le dit au journal ; renvoie vrai si l'amorce a été relayée.
 */
export function relayer(p: Partie, h: Heros, carte: Carte, cible: Monstre): boolean {
  const amorce = cible.etats.amorce
  if (!carte.relais || !amorce || amorce.combo !== carte.relais.combo || amorce.relais || !amorce.auteur || amorce.auteur === h.id) return false
  const auteur = p.heros.find((x) => x.id === amorce.auteur)
  if (!auteur || !debout(auteur)) return false
  amorce.relais = h.id
  noter(p, { genre: 'info', auteur: h.id, cible: cible.id, ...msg(JOURNAL_RELAIS[amorce.combo]!, { c: C(cible), c2: C(h) }) })
  return true
}

/** Sauvagerie martiale : un quart de dés en plus à la première touche d'arme de la manche. */
const sauvagerie = (h: Heros, a: Attaque) => (a.genre === 'arme' && !h.sauvage && possede(h, 'sauvagerie') ? a.des / 4 : 0)

/** Type des dégâts d'une attaque : une arme magique peut le changer. */
const typeArme = (h: Heros, a: Attaque): TypeDegats => (a.genre === 'arme' && a.degats !== 'force' && h.equipement.lame && LAMES[h.equipement.lame].element) || a.degats

/** Dégâts que les sorts en cours ajoutent à une touche. Un critique double les dés. */
function renforts(h: Heros, a: Attaque, cible: Monstre, critique: boolean, melee: boolean): { montant: number; type: TypeDegats }[] {
  const arme = a.genre === 'arme'
  // Une marque sans concentration n'a pas de source : c'est celle de son auteur.
  const marque = (cible.etats.marque?.source ?? cible.etats.marque?.auteur) === h.id ? cible.etats.marque : undefined
  const des = [arme && h.etats.arme, arme && h.etats.chatiment, h.etats.essaim, h.etats.geant, marque].filter((x) => !!x)
    .map((x) => ({ montant: Math.floor(x.valeur! * (critique ? 2 : 1)), type: x.degats! }))
  if (!arme) return des
  const lame = h.equipement.lame ? LAMES[h.equipement.lame] : undefined
  if (lame?.toucher) des.push({ montant: lame.toucher, type: typeArme(h, a) })
  for (const x of lame?.plus ?? []) if (!x.contre || x.contre.includes(profilDe(cible).type)) des.push({ montant: Math.floor(x.valeur * (critique ? 2 : 1)), type: x.degats ?? typeArme(h, a) })
  if (!melee && h.equipement.tirDegats) des.push({ montant: h.equipement.tirDegats, type: typeArme(h, a) })
  if (h.etats.enduit && !h.etats.enduit.epreuve) des.push({ montant: Math.floor(h.etats.enduit.valeur! * (critique ? 2 : 1)), type: h.etats.enduit.degats! })
  if (h.etats.armeMagique) des.push({ montant: h.etats.armeMagique.valeur!, type: a.degats })
  if (h.etats.rage) des.push({ montant: fureur(h.niveau), type: a.degats })
  // Frappes radieuses.
  if (h.classe === 'paladin' && h.niveau >= 11) des.push({ montant: critique ? 9 : 4, type: 'radiant' })
  return des
}

/** Le monstre dévie une touche que quelques points de CA auraient évitée, une fois par manche. */
const devie = (m: Monstre, melee: boolean, r: Resultat, total: number, ca: number, dejaCetteCarte = false) => {
  const { parade = 0, bouclier, reactif } = profilDe(m)
  // Réactif : une parade à chaque tour de héros (une par carte d'attaque), au lieu d'une par manche.
  return r === 'touche' && (bouclier ? !m.etats.silence : melee) && (reactif ? !dejaCetteCarte : !m.pare) && !agitPas(m) && total < ca + parade
}

/** Riposte du SRD : après une parade de mêlée qui a fait rater le coup, le monstre frappe l'attaquant, une fois. */
function riposter(p: Partie, m: Monstre, h: Heros) {
  const { riposte } = profilDe(m)
  if (!riposte || !debout(m) || !debout(h) || agitPas(m)) return
  const a: AttaqueMonstre = { nom: riposte.nom, icone: 'crossed-swords', type: 'melee', nombre: 1, bonus: riposte.bonus, des: riposte.des, plus: riposte.plus, poids: 1 }
  noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.riposte', { c: C(m), c2: C(h) }) })
  const t = tirer(p, 'monstres', 0)
  const total = t.gardee + a.bonus
  const ca = caContre(p, h, false)
  const r = resultatPour(t.gardee, total, ca)
  noter(p, { genre: 'attaque', auteur: m.id, cible: h.id, resultat: r, ...msg('journal.monstre', { c: C(m), a: A(m, a), c2: C(h), w: W(r) }), destin: { ...t, bonus: a.bonus, total, contre: ca, camp: 'monstres' } })
  blesserHeros(p, h, degatsMonstre(m, h, a, r, false))
}

function degatsSelon(r: Resultat, des: number, plus: number): number {
  if (r === 'rate') return 0
  if (r === 'critique') return Math.max(0, Math.floor(des * 2 + plus))
  const plein = Math.max(0, Math.floor(des + plus))
  return r === 'touche' ? plein : Math.floor(plein / 2)
}

/** Absorption : un élément que le monstre absorbe ne le blesse pas, il lui rend des PV (voir `soinAbsorbe`). Remplace une immunité ou une résistance. */
const absorbe = (m: Monstre, type: TypeDegats) => !!profilDe(m).absorbe?.includes(type)

/** PV que rendent au monstre les dégâts bruts d'un coup, dans la part d'un élément qu'il absorbe (avant le plafond de ses PV). */
const soinAbsorbe = (m: Monstre, brut: number, type: TypeDegats, plus: { montant: number; type: TypeDegats }[] = []) =>
  (absorbe(m, type) ? Math.max(0, Math.floor(brut)) : 0) + plus.reduce((s, x) => s + (absorbe(m, x.type) ? Math.max(0, Math.floor(x.montant)) : 0), 0)

/** Esquive (Evasion) : jouée contre une sauvegarde de Dextérité qui permet la moitié, tant que le monstre peut agir. */
const esquive = (m: Monstre, carac: Carac, moitie: boolean) => carac === 'dex' && moitie && !!profilDe(m).esquive && !(entrave(m) || m.etats.etourdi || m.etats.paralyse || m.etats.endormi)

/**
 * Dégâts après résistances. `coup` (le type de coup d'une arme) ne sert qu'aux monstres qui ne craignent que le tranchant ou
 * que le perforant : sur des dégâts d'arme, leur immunité, résistance ou vulnérabilité vise ce coup-là seulement.
 */
function selonType(m: Monstre, montant: number, type: TypeDegats, h?: Heros, coup?: TypeCoup): number {
  const pr = profilDe(m)
  if (absorbe(m, type) || (type === 'psychique' && m.etats.esprit)) return 0
  const k = type === 'arme' && coup ? pr.coups : undefined
  if (h && (type === 'arme' || type === 'contondant') && possede(h, 'irresistible') && !pr.immunites.includes(type) && !pr.vulnerabilites.includes(type) && !k?.immunites?.includes(coup!) && !k?.vulnerabilites?.includes(coup!)) return montant
  if (pr.immunites.includes(type) || k?.immunites?.includes(coup!)) return 0
  if (pr.vulnerabilites.includes(type) || k?.vulnerabilites?.includes(coup!)) return montant * 2
  return pr.resistances?.includes(type) || k?.resistances?.includes(coup!) ? Math.floor(montant / 2) : montant
}

/** Type de coup d'une attaque de héros : celui de la carte, sinon celui de l'arme tenue pour une attaque « avec l'arme » (les poings : contondant). */
const coupDe = (h: Heros, a: Attaque): TypeCoup | undefined => a.coup ?? (a.genre === 'arme' && a.degats === 'arme' ? (h.arme ? ARMES[h.arme]?.coup : BASES[h.classe]?.attaque?.coup ?? 'contondant') : undefined)

/** Le coup qui compte pour les résistances et la division : une arme dont la magie change tout le type de dégâts n'a plus de coup. */
const coupPhysique = (h: Heros, a: Attaque): TypeCoup | undefined => (typeArme(h, a) === a.degats ? coupDe(h, a) : undefined)

const insensible = (m: Monstre, e: Effet) => [e.etat, e.comme].some((x) => x && profilDe(m).immunitesEtats.includes(x))
const effetsPossibles = (m: Monstre, effets: Effet[]) => effets.filter((e) => !insensible(m, e))

/** Prouesse martiale : une attaque manquée touche quand même, une fois par manche. */
const prouesse = (h: Heros) => !h.prouesse && possede(h, 'prouesse')

/** Chances d'un héros. Pour un halfelin, un 1 est remplacé par la carte suivante. */
function distributionDe(p: Partie, h: Heros, mode: Mode): Map<number, number> {
  const r = distribution(p.destin.heros, mode)
  const un = r.get(1)
  if (!un || !possede(h, 'halfelin')) return r
  r.delete(1)
  for (const [v, pr] of distribution(p.destin.heros.filter((x) => x !== 1), mode)) r.set(v, (r.get(v) ?? 0) + un * pr)
  return r
}

export interface Apercu {
  /** Chances de chaque issue, de 0 à 1. */
  touche: number
  effleure: number
  critique: number
  /** Dégâts d'un coup qui touche (critique d'office sur une cible endormie en mêlée). */
  degats: number
  /** Dégâts d'un coup qui effleure, ou d'une sauvegarde réussie. */
  moitie: number
  /** PV que le coup rend à la cible qui absorbe son élément (plafonnés à son maximum) ; 0 sinon. */
  soigne: number
  /** La cible absorbe l'élément du coup : l'aperçu dit « soigne », même à PV pleins (0 PV rendus). */
  absorbe: boolean
  nombre: number
  /** Dés en plus d'une conclusion de combo qui profiterait de l'amorce de la cible (valeur moyenne) ; 0 sinon. Déjà comptés dans `degats`. */
  combo: number
  /** Chances de toucher des attaques suivantes, une fois consommés les avantages qui ne servent qu'une fois. */
  suite: number
  pour: string[]
  contre: string[]
  /** CA ajoutée par le couvert de la cible : 0 sans couvert, contre la mêlée ou une zone. */
  couvert: number
  /** Caractéristique que la cible rate sa sauvegarde, pour un sort à sauvegarde. */
  sauvegarde?: Carac
}

const sansEtats = <T extends Combattant>(c: T, retirer: (etat: Etat, e: EtatActif) => boolean): T =>
  ({ ...c, etats: Object.fromEntries(Object.entries(c.etats).filter(([k, e]) => !retirer(k as Etat, e))) })

/** Chances exactes d'une carte contre une cible, d'après les cartes du destin restantes. */
export function apercu(p: Partie, h: Heros, base: Carte, cible: Monstre, effort = 0, emplacement?: number): Apercu {
  const carte = carteDe(h, base, emplacement)
  h = tenant(h, base)
  // Lancer un sort de concentration met d'abord fin au précédent et à ses effets.
  if (carte.concentration && !enMaintien(h, base)) [h, cible] = [sansEtats(h, (_, e) => e.source === h.id), sansEtats(cible, (_, e) => e.source === h.id)]
  const vide = { touche: 0, effleure: 0, critique: 0, degats: 0, moitie: 0, soigne: 0, absorbe: false, nombre: 1, combo: 0, suite: 0, pour: [] as string[], contre: [] as string[], couvert: 0 }
  if (carte.special === 'mot-mortel' && cible.pv <= MOT_MORTEL) return { ...vide, touche: 1, degats: cible.pv }
  const rendu = (brut: number, type: TypeDegats, plus: { montant: number; type: TypeDegats }[] = []) => Math.min(cible.pvMax - cible.pv, soinAbsorbe(cible, brut, type, plus))
  const absorbant = (brut: number, type: TypeDegats, plus: { montant: number; type: TypeDegats }[] = []) => soinAbsorbe(cible, brut, type, plus) > 0
  if (carte.auto) return { ...vide, touche: 1, degats: selonType(cible, Math.floor(carte.auto.des), carte.auto.degats), soigne: rendu(carte.auto.des, carte.auto.degats), absorbe: absorbant(carte.auto.des, carte.auto.degats) }
  if (carte.sauvegarde) {
    const s = carte.sauvegarde
    if (carte.seuil && cible.pv > carte.seuil) return { ...vide, contre: ['trop de PV'], sauvegarde: s.carac }
    const dd = ddSorts(h) + effort * EFFORT
    if (s.effets && !s.des && !effetsPossibles(cible, s.effets).length) return { ...vide, contre: ['cible insensible'], sauvegarde: s.carac }
    let echec = 0
    const volonte = !!s.effets && effetsPossibles(cible, s.effets).length > 0 && cible.volontes > 0
    const base = modeSauvegarde(cible, estMagique(h, carte))
    const autorite = autoriteSur(p, cible)
    const mode = autorite ? modeAvecAvantage(base) : base
    const contre = [...(volonte ? ['volonté légendaire'] : []), ...(base ? ['résiste à la magie'] : []), ...(autorite ? ['aura d’autorité'] : [])]
    if (!volonte) for (const [v, pr] of distribution(p.destin.monstres, mode)) if (v + sauvegardeDe(cible, s.carac) < dd) echec += pr
    const plein = Math.max(0, Math.floor(s.des) - malusDegats(h))
    // Esquive : une sauvegarde réussie ne coûte rien, une ratée coûte la moitié.
    if (esquive(cible, s.carac, !!s.moitie)) return { ...vide, touche: echec, degats: selonType(cible, Math.floor(plein / 2), s.degats), soigne: rendu(Math.floor(plein / 2), s.degats), absorbe: absorbant(plein, s.degats), contre, sauvegarde: s.carac }
    return { ...vide, touche: echec, effleure: s.moitie ? 1 - echec : 0, degats: selonType(cible, plein, s.degats), moitie: s.moitie ? selonType(cible, Math.floor(plein / 2), s.degats) : 0, soigne: rendu(plein, s.degats), absorbe: absorbant(plein, s.degats), contre, sauvegarde: s.carac }
  }
  if (!carte.attaque) return vide
  const a = carte.attaque
  const c = contexteHeros(p, h, a, estMelee(h, carte), cible)
  // Un tir ou un sort à cible unique est gêné par le couvert ; la mêlée et les zones, non.
  const ca = caContre(p, cible, !c.melee && !carte.zone)
  const coups = coupsDe(h, a)
  const r = { ...vide, nombre: coups, pour: c.pour, contre: c.contre, couvert: ca - caActuelle(cible) }
  const critiqueOffice = c.melee && sansDefense(cible)
  let premiereDeviee = 0
  for (const [v, pr] of h.etats.chance ? new Map([[20, 1]]) : distributionDe(p, h, c.mode)) {
    let res = resultatPour(v, v + c.bonus + effort * EFFORT, ca, c.critique)
    if (devie(cible, c.melee, res, v + c.bonus + effort * EFFORT, ca)) {
      res = 'effleure'
      premiereDeviee += pr
    }
    if (res === 'touche' && critiqueOffice) res = 'critique'
    if ((res === 'rate' || res === 'effleure') && prouesse(h)) res = 'touche'
    if (res === 'rate' && a.demi) res = 'effleure'
    if (res === 'critique') r.critique += pr
    if (res === 'touche' || res === 'critique') r.touche += pr
    if (res === 'effleure') r.effleure += pr
  }
  if (coups > 1) {
    const ensuite = sansEtats(cible, (e) => e === 'vise')
    const d = contexteHeros(p, sansEtats(h, (e) => e === 'chance' || e === 'avantage' || e === 'gene' || e === 'inspire'), a, c.melee, ensuite)
    let nette = 0
    let deviee = 0
    for (const [v, pr] of distributionDe(p, h, d.mode)) {
      const total = v + d.bonus + effort * EFFORT
      const res = resultatPour(v, total, ca, d.critique)
      if (devie(cible, c.melee, res, total, ca)) deviee += pr
      else if (res === 'touche' || res === 'critique') nette += pr
    }
    // La parade ne sert qu'une fois : moyenne des attaques suivantes, selon la chance qu'elle ait déjà servi.
    let servie = premiereDeviee
    for (let i = 1; i < coups; i++) {
      r.suite += (nette + deviee * servie) / (coups - 1)
      servie += (1 - servie) * deviee
    }
  }
  const plus = a.mod ? modDe(h, a.genre) : 0
  const critique = critiqueOffice || !!h.etats.chance
  r.combo = bonusCombo(p, h, carte, cible)
  const brut = Math.max(0, degatsSelon(critique ? 'critique' : 'touche', a.des + sournoise(p, h, a, c.mode, cible) + sauvagerie(h, a) + r.combo, plus) - malusDegats(h))
  const renfort = renforts(h, a, cible, critique, c.melee)
  r.degats = selonType(cible, brut, typeArme(h, a), h, coupPhysique(h, a)) + renfort.reduce((t, x) => t + selonType(cible, x.montant, x.type), 0)
  r.soigne = rendu(brut, typeArme(h, a), renfort)
  r.absorbe = absorbant(brut, typeArme(h, a), renfort)
  r.moitie = selonType(cible, Math.max(0, degatsSelon('effleure', a.des, plus) - malusDegats(h)), typeArme(h, a), h, coupPhysique(h, a))
  return r
}

const VOISINS_MAX = 3
/** Sous ce nombre de PV, le Mot de pouvoir mortel tue sans jet. */
const MOT_MORTEL = 100

const vise = (carte: Carte, m: Monstre) => (!carte.siHorsJeu || agitPas(m)) && !carte.sauf?.includes(profilDe(m).type) && (!carte.seulement || carte.seulement.includes(profilDe(m).type)) && !(carte.seuil && m.pv > carte.seuil)
/** Une marque par cible : celle d'un autre héros reste en place. */
const marques = (carte: Carte) => !!carte.impose?.some((e) => e.etat === 'marque')
const bannit = (carte: Carte) => !![...(carte.impose ?? []), ...(carte.sauvegarde?.effets ?? [])].some((e) => e.etat === 'banni')

/** Monstres touchés par une carte de zone : la cible, ses plus proches voisins du même rang, puis l'autre rang si la zone le couvre. */
export function ciblesDeZone(p: Partie, carte: Carte, cible?: Monstre): Monstre[] {
  const vivants = p.monstres.filter((m) => present(m) && vise(carte, m))
  if (!cible) return carte.zone === 'tous' ? vivants : enMelee(p.monstres)
  if (!carte.zone) return [cible]
  const i = vivants.indexOf(cible)
  const ecart = (m: Monstre) => Math.abs(vivants.indexOf(m) - i) + (m.rang === cible.rang ? 0 : 100)
  return vivants.filter((m) => carte.zone === 'tous' || m.rang === cible.rang).sort((a, b) => ecart(a) - ecart(b))
    .slice(0, carte.zone === 'voisins' ? VOISINS_MAX : carte.cibles)
}

/** Un monstre sous sanctuaire n'est pas visé par les héros, sauf si tous les monstres visables le sont (le dernier reste visable, comme pour les héros). */
const sansSanctuaire = (l: Monstre[]): Monstre[] => {
  const exposes = l.filter((m) => !m.etats.sanctuaire)
  return exposes.length ? exposes : l
}

export function ciblesPossibles(p: Partie, h: Heros, carte: Carte): string[] {
  if (carte.cible === 'ennemi') {
    // Avalé, le héros ne peut frapper que celui qui l'a avalé, quelle que soit la portée : il a toujours au moins sa carte de base.
    const avaleur = h.etats.avale && monstreDe(p, h.etats.avale.monstre!)
    if (avaleur) return present(avaleur) && vise(carte, avaleur) && !(marques(carte) && avaleur.etats.marque && avaleur.etats.marque.auteur !== h.id) ? [avaleur.id] : []
    // Un banni revient dès qu'il est le dernier ennemi : le sort serait perdu.
    if (bannit(carte) && p.monstres.filter(present).length < 2) return []
    if (carte.special === 'defi') return p.monstres.filter((m) => debout(m) && m.intention && m.intention.cible !== h.id && (attaquesDe(m)[m.intention.attaque].type === 'distance' || h.rang === 'avant' || enMelee(p.heros).includes(h))).map((m) => m.id)
    if (estMelee(h, carte)) return h.rang === 'avant' ? enMelee(sansSanctuaire(p.monstres.filter(present))).filter((m) => vise(carte, m)).map((m) => m.id) : []
    return sansSanctuaire(p.monstres.filter((m) => present(m) && vise(carte, m) && !(marques(carte) && m.etats.marque && m.etats.marque.auteur !== h.id))).map((m) => m.id)
  }
  if (carte.cible === 'allie') {
    if (carte.special === 'ranimer') return p.heros.filter((x) => x.mort).map((x) => x.id)
    if (carte.special === 'stabiliser') return p.heros.filter((x) => !debout(x) && !x.mort && x.succes < 3).map((x) => x.id)
    if (carte.soin || (carte.purge && !carte.effets)) return p.heros.filter((x) => !x.mort && ((carte.soin && x.pv < x.pvMax) || carte.purge?.some((e) => x.etats[e]))).map((x) => x.id)
    return p.heros.filter(debout).map((x) => x.id)
  }
  return []
}

/** Attaques encore possibles contre le groupe. */
const menaces = (p: Partie) => p.monstres.filter(debout).flatMap((m) => attaquesDe(m))
/** Une protection contre la magie ou les charmes ne sert que si un ennemi s'en sert. */
function protectionInutile(p: Partie, carte: Carte): Message | null {
  const etats = [...(carte.effets ?? []), ...(carte.impose ?? [])].map((e) => e.etat)
  if (etats.some((e) => e === 'silence' || e === 'antimagie') && !menaces(p).some((a) => a.magie)) return msg('refus.sans.sorts')
  if (etats.includes('globe') && !menaces(p).some((a) => a.magie && (a.niveau ?? 9) <= 5)) return msg('refus.sans.niveau')
  if (etats.includes('esprit') && !menaces(p).some((a) => a.surTouche?.charme || a.element?.degats === 'psychique')) return msg('refus.sans.esprit')
  return null
}

/** Raison pour laquelle une carte ne peut pas être jouée maintenant, sans regarder la cible. */
export function motifRefusCarte(p: Partie, h: Heros, carte: Carte): Message | null {
  if (!debout(h)) return msg('refus.inconscient', { c: C(h) })
  if (carte.type === 'reaction') return msg('refus.reaction')
  const type = typeDe(h, carte)
  if (h.etats.antimagie && estMagique(h, carte) && carte.attaque?.genre !== 'arme') return msg('refus.antimagie')
  const sansObjet = protectionInutile(p, carte)
  if (sansObjet) return sansObjet
  if (type === 'action' && !h.action) return msg('refus.action')
  if (type === 'bonus' && !h.bonus) return msg('refus.bonus')
  if (emplacementUtilise(h, carte) === null) return msg('refus.emplacement', { n: carte.emplacement })
  if (carte.special === 'fougue' && h.action) return msg('refus.fougue')
  if (carte.special === 'visee' && !h.mouvement) return msg('refus.visee')
  if (carte.special === 'cacher' && h.rang !== 'arriere') return msg('refus.cacher')
  if (carte.special === 'recharge' && emplacementARendre(h, carte) < 0) return carte.plafond ? msg('refus.recharge.niveau', { n: carte.plafond }) : msg('refus.recharge.pleins')
  if (carte.soin?.partage && !p.heros.some(entame)) return msg('refus.soin.moitie')
  if (carte.soin?.tous && !carte.soin.max && !p.heros.some((x) => !x.mort && x.pv < x.pvMax)) return msg('refus.personne.blesse')
  if (carte.cible === 'soi' && carte.soin && !carte.soin.temporaire && !carte.effets && h.pv >= h.pvMax) return msg('refus.pv.pleins', { c: C(h) })
  if (carte.cible === 'soi' && carte.unique && carte.effets?.every((e) => e.duree === null && h.etats[e.etat]?.jusqua === null)) return msg('refus.profite', { c: C(h) })
  if (carte.id === 'renvoi' && !p.monstres.some((m) => present(m) && vise(carte, m))) return msg('refus.renvoi')
  if (carte.cible === 'aucune' && carte.seuil && !p.monstres.some((m) => present(m) && vise(carte, m))) return msg('refus.seuil', { n: carte.seuil })
  if ((carte.cible === 'ennemi' || carte.cible === 'allie') && !ciblesPossibles(p, h, carte).length) {
    if (bannit(carte)) return msg('refus.dernier')
    if (carte.portee === 'melee') return msg('refus.melee')
    if (carte.special === 'ranimer') return msg('refus.ranimer')
    if (carte.special === 'stabiliser') return msg('refus.stabiliser')
    if (carte.purge && !carte.soin) return msg('refus.purge')
    return carte.soin ? msg('refus.personne.blesse') : msg('refus.cible.aucune')
  }
  return null
}

/** Comme `motifRefusCarte`, en français. */
export const refusCarte = (p: Partie, h: Heros, carte: Carte): string | null => {
  const m = motifRefusCarte(p, h, carte)
  return m && texteFrancais(p, m)
}

/** Rang de l'emplacement le plus haut que la carte peut rendre, ou -1. */
function emplacementARendre(h: Heros, carte: Carte): number {
  const max = emplacementsMax(h.classe, h.niveau)
  return h.emplacements.findLastIndex((n, i) => i < Math.min(carte.plafond ?? 5, Math.ceil(h.niveau / 2)) && n < max[i])
}

export const accepteEffort = (c: Carte) => !!(c.attaque || c.sauvegarde)

function motifMeneur(p: Partie, a: Extract<Action, { type: 'meneur' }>): Message | null {
  const m = monstreDe(p, a.monstre)
  if (!m || !p.attenteMeneur?.includes(m.id)) return msg('refus.meneur.monstre')
  if (a.auto) return null
  const option = choixDuMeneur(p, m).find((o) => o.attaque === a.attaque)
  if (!option) return msg('refus.meneur.attaque')
  if (option.cibles.length ? !a.cible || !option.cibles.includes(a.cible) : a.cible !== undefined) return msg('refus.meneur.cible')
  return null
}

export function motifRefus(p: Partie, a: Action): Message | null {
  if (p.phase === 'victoire' || p.phase === 'defaite') return msg('refus.termine')
  if (p.phase === 'reaction') {
    if (a.type === 'laisser') return null
    if (a.type === 'meneur') return msg('refus.reaction.attente')
    if (a.type === 'reagir') return p.attente!.options.some((o) => o.heros === a.heros && o.uid === a.uid) ? null : msg('refus.reaction.impossible')
    return msg('refus.reaction.attente')
  }
  if (a.type === 'meneur') return motifMeneur(p, a)
  if (p.attenteMeneur?.length) return msg('refus.meneur.attente')
  if (a.type === 'fin') return null
  if (a.type === 'laisser' || a.type === 'reagir') return msg('refus.coup.aucun')
  const h = herosDe(p, a.heros)
  if (!h) return msg('refus.heros.inconnu')
  if (!debout(h)) return msg('refus.inconscient', { c: C(h) })
  if (a.type === 'esquive') return h.action ? null : msg('refus.action')
  if (a.type === 'rang') return h.mouvement ? null : msg('refus.deplacement')
  if (a.type === 'fouiller') return a.rang !== 'avant' && a.rang !== 'arriere' ? msg('refus.rang.inconnu') : h.action ? null : msg('refus.action')

  const enJeu = a.type === 'carte' ? h.main.find((c) => c.uid === a.uid) : null
  if (a.type === 'carte' && !enJeu) return msg('refus.carte.absente')
  const carte = a.type === 'carte' ? CARTES[enJeu!.carte] : baseDe(h)
  const raison = motifRefusCarte(p, h, carte)
  if (raison) return raison
  if (carte.cible === 'ennemi' || carte.cible === 'allie') {
    if (!a.cible || !ciblesPossibles(p, h, carte).includes(a.cible)) {
      const abrite = carte.cible === 'ennemi' && p.monstres.find((m) => m.id === a.cible && m.etats.sanctuaire)
      return abrite ? msg('refus.sanctuaire', { c: C(abrite) }) : msg('refus.hors.portee')
    }
  }
  if (a.type === 'carte' && a.emplacement !== undefined && !niveauxPossibles(h, carte).includes(a.emplacement)) return msg('refus.emplacement.indisponible')
  const effort = a.effort ?? []
  if (effort.length) {
    if (!accepteEffort(carte)) return msg('refus.effort.non')
    if (effort.length > EFFORT_MAX) return msg('refus.effort.max', { n: EFFORT_MAX })
    if (new Set(effort).size !== effort.length) return msg('refus.effort.double')
    if (effort.some((u) => (a.type === 'carte' && u === a.uid) || !h.main.some((c) => c.uid === u))) return msg('refus.effort.invalide')
  }
  return null
}

/** Comme `motifRefus`, en français : c'est le texte de référence, et celui des erreurs du moteur. */
export function refus(p: Partie, a: Action): string | null {
  const m = motifRefus(p, a)
  return m && texteFrancais(p, m)
}

// ---------- Modification de l'état (toujours sur une copie) ----------

/** Écrit un événement : le message donne la clé et les paramètres, la table française donne le texte. */
function noter(p: Partie, e: Omit<Evenement, 'pvs' | 'texte' | 'cle' | 'params'> & Message) {
  const { cle, params, ...reste } = e
  p.journal.push({ ...reste, texte: texteFrancais(p, { cle, params }), cle, ...(params && { params }), pvs: Object.fromEntries([...p.heros, ...p.monstres].map((c) => [c.id, c.pv])) })
}

function tirer(p: Partie, camp: 'heros' | 'monstres', mode: Mode = 0, h?: Heros): { tirees: number[]; gardee: number } {
  const une = () => {
    if (!p.destin[camp].length) p.destin[camp] = melanger(p, VINGT)
    return p.destin[camp].pop()!
  }
  const tirees = mode === 0 ? [une()] : [une(), une()]
  const garder = () => (mode < 0 ? Math.min(...tirees) : Math.max(...tirees))
  // Chance du halfelin.
  if (h && garder() === 1 && possede(h, 'halfelin')) {
    noter(p, { genre: 'info', auteur: h.id, ...msg('journal.chance', { c: C(h) }) })
    tirees[tirees.indexOf(1)] = une()
  }
  return { tirees, gardee: garder() }
}

/** `contre` : ce contre quoi on résiste, en valeur de message (`E(c, état)`, `K(carte)`, `A(m, attaque)` ou `W(mot)`). */
function sauver(p: Partie, c: Heros | Monstre, carac: Carac, dd: number, contre: string, magie = false, etat?: Etat, souffle = false, desavantage = false): boolean {
  const chanceux = c.camp === 'heros' ? c : undefined
  const mode = modeSauvegarde(c, magie, carac, etat, souffle)
  // Un désavantage annule un avantage ; il ne s'ajoute pas à un autre désavantage.
  const base: Mode = desavantage ? (mode > 0 ? 0 : -1) : mode
  const t = tirer(p, c.camp, c.camp === 'monstres' && autoriteSur(p, c) ? modeAvecAvantage(base) : base, chanceux)
  let bonus = sauvegardeDe(c, carac) + (c.camp === 'heros' ? auraDe(p) + Math.floor(c.etats.inspire?.valeur ?? 0) : 0)
  if (c.camp === 'heros') delete c.etats.inspire
  // Éclair d'ingéniosité : un sphinx ajoute son bonus à la sauvegarde ratée d'un monstre, seulement si cela la fait réussir.
  if (c.camp === 'monstres' && t.gardee + bonus < dd) bonus += ingeniosite(p, c as Monstre, t.gardee + bonus, dd)
  const reussie = t.gardee + bonus >= dd
  noter(p, {
    genre: 'sauvegarde', cible: c.id, resultat: reussie ? 'reussie' : 'manquee', ...msg(reussie ? 'journal.sauvegarde.reussie' : 'journal.sauvegarde.manquee', { c: C(c), contre }),
    destin: { ...t, bonus, total: t.gardee + bonus, contre: dd, camp: c.camp },
  })
  if (reussie || c.camp === 'monstres') return reussie
  if (carac === 'dex' && c.evasion) {
    c.evasion--
    noter(p, { genre: 'info', cible: c.id, ...msg('journal.evasion', { c: C(c) }) })
    return true
  }
  if (!c.inflexible) return false
  c.inflexible--
  const n = tirer(p, 'heros', modeSauvegarde(c, magie, carac, etat), c)
  const total = n.gardee + bonus + c.niveau
  noter(p, {
    genre: 'sauvegarde', cible: c.id, resultat: total >= dd ? 'reussie' : 'manquee', ...msg('journal.inflexible', { c: C(c), n: c.niveau }),
    destin: { ...n, bonus: bonus + c.niveau, total, contre: dd, camp: 'heros' },
  })
  return total >= dd
}

/** Un monstre légendaire peut refuser un effet, quelques fois par combat. */
function volonte(p: Partie, m: Monstre): boolean {
  if (!m.volontes) return false
  m.volontes--
  noter(p, { genre: 'info', cible: m.id, ...(m.volontes ? msg('journal.volonte.encore', { c: C(m), n: m.volontes }) : msg('journal.volonte.derniere', { c: C(m) })) })
  return true
}

/** Puissance d'un effet au moment où il est posé. */
const puissance = (e: Effet, auteur: Heros | undefined, c: Heros | Monstre): number | undefined =>
  e.valeur === 'mod' ? Math.max(1, modDe(auteur!, 'sort')) : e.valeur === 'inspiration' ? inspiration(auteur!) : e.valeur === 'armure' ? 13 + (c as Heros).mods.dex : e.valeur

const JOURNAL_AMORCE: Record<Combo, string> = {
  faille: 'journal.amorce.faille', brasier: 'journal.amorce.brasier', sacre: 'journal.amorce.sacre',
  desequilibre: 'journal.amorce.desequilibre', resonance: 'journal.amorce.resonance', spores: 'journal.amorce.spores',
}

function poserEtat(p: Partie, c: Heros | Monstre, e: Effet, dd: number, source?: string, magie = false, auteur?: Heros) {
  if (!debout(c)) return
  if (c.camp === 'heros' && c.etats.libre && (e.etat === 'entrave' || e.etat === 'paralyse')) {
    noter(p, { genre: 'info', cible: c.id, ...msg('journal.libre', { c: C(c) }) })
    return
  }
  if (c.camp === 'heros' && c.equipement.insensible.includes(e.etat)) {
    noter(p, { genre: 'info', cible: c.id, ...msg('journal.protege', { c: C(c) }) })
    return
  }
  // Protection de la nature.
  if (c.camp === 'heros' && c.classe === 'druide' && c.niveau >= 10 && e.etat === 'empoisonne') {
    noter(p, { genre: 'info', cible: c.id, ...msg('journal.poison', { c: C(c) }) })
    return
  }
  // Esprit impénétrable : ni charme ni domination.
  if (c.camp === 'monstres' && c.etats.esprit && [e.etat, e.comme].some((x) => x === 'fascine' || x === 'domine')) {
    noter(p, { genre: 'info', cible: c.id, ...msg('journal.esprit', { c: C(c) }) })
    return
  }
  if (c.camp === 'monstres' && insensible(c, e)) {
    noter(p, { genre: 'info', cible: c.id, ...msg('journal.insensible', { c: C(c) }) })
    return
  }
  // Un état ne remplace pas le même état s'il est plus long, plus fort ou tenu par la concentration d'un autre héros.
  const deja = c.etats[e.etat]
  const fin = e.duree === null ? null : p.manche + e.duree
  if (deja && deja.jusqua === null && (fin !== null || (deja.source ? !!source && source !== deja.source : !!source))) return
  if (deja && deja.jusqua !== null && fin !== null && deja.jusqua > fin) return
  if (c.camp === 'monstres' && (e.sauvegarde || e.etat === 'banni') && volonte(p, c)) return
  if (e.sauvegarde) {
    if (sauver(p, c, e.sauvegarde, dd, E(c, e.etat), magie, e.etat)) return
    if (c.camp === 'monstres' && magie && auteur) corroderEsprit(p, c, auteur)
  }
  const valeur = puissance(e, auteur, c)
  c.etats[e.etat] = { jusqua: fin, ...(source && { source }), ...(auteur && { auteur: auteur.id }), ...(valeur !== undefined && { valeur }), ...(e.degats && { degats: e.degats }), ...(e.combo && { combo: e.combo }), ...(e.fragile && { fragile: true }), ...(e.suite && { suite: e.suite }), ...(e.epreuve && { epreuve: e.epreuve }), ...(e.repete && { sauvegarde: { carac: e.repete, dd, magie } }) }
  noter(p, { genre: 'etat', cible: c.id, ...(e.etat === 'amorce' && e.combo ? msg(JOURNAL_AMORCE[e.combo], { c: C(c) }) : msg('journal.etat', { c: C(c), e: E(c, e.etat) })) })
  // Un héros ralenti ne peut plus réagir (le SRD : pas de réaction), même ce tour-ci.
  if (c.camp === 'heros' && e.etat === 'ralenti') c.reaction = false
}

function finConcentration(p: Partie, h: Heros) {
  if (!h.concentration) return
  noter(p, { genre: 'info', auteur: h.id, ...msg('journal.concentration', { c: C(h), k: K(CARTES[h.concentration]) }) })
  const finie = CARTES[h.concentration]
  if (finie.maintien && finie.inne) for (const l of [h.main, h.defausse]) {
    const i = l.findIndex((c) => c.carte === finie.id)
    if (i >= 0) l.splice(i, 1)
  }
  h.concentration = null
  for (const c of [...p.heros, ...p.monstres]) {
    for (const e of Object.keys(c.etats) as Etat[]) if (c.etats[e]!.source === h.id) delete c.etats[e]
  }
}

/** Le monstre cesse de se concentrer : la zone de ténèbres ou de nuage disparaît, les alliés ne sont plus bénis. `dire` : l'écrire au journal. */
function finConcentrationMonstre(p: Partie, m: Monstre, dire = true) {
  if (!m.concentre) return
  const sort = attaquesDe(m).find((a) => (m.concentre === 'beni' ? a.soutien : a.zone))
  if (m.concentre === 'voile' && p.voile?.source === m.id) delete p.voile
  for (const c of p.monstres) for (const e of Object.keys(c.etats) as Etat[]) if (c.etats[e]!.source === m.id) delete c.etats[e]
  const visible = m.concentre === 'disparition'
  delete m.concentre
  if (dire && visible) noter(p, { genre: 'info', auteur: m.id, ...msg('journal.disparition.fin', { c: C(m) }) })
  if (dire && sort) noter(p, { genre: 'info', auteur: m.id, ...msg('journal.concentration.monstre', { c: C(m), a: A(m, sort) }) })
}

function verifierFin(p: Partie): boolean {
  if (p.phase === 'victoire' || p.phase === 'defaite') return true
  relacher(p)
  // Possession : elle finit quand il n'y a plus d'autre héros debout que le possédé.
  // Un fantôme qui tombe pendant qu'il est caché (dégâts qui durent) libère aussi le héros.
  for (const h of p.heros) if (h.etats.possede && (!p.heros.some((x) => x !== h && debout(x) && !x.etats.possede) || !monstreDe(p, h.etats.possede.monstre!) || !debout(monstreDe(p, h.etats.possede.monstre!)!))) finirPossession(p, h, 'journal.possession.seul')
  // Un fantôme qui possède un héros est encore dans le combat : il ne compte pas comme banni.
  const enCombat = (m: Monstre) => present(m) || possedant(p, m)
  if (!p.monstres.some(enCombat) && p.heros.some(debout)) for (const m of p.monstres) if (m.etats.banni) {
    delete m.etats.banni
    noter(p, { genre: 'info', cible: m.id, ...msg('journal.revient', { c: C(m) }) })
  }
  const issue = !p.monstres.some(enCombat) ? 'victoire' : !p.heros.some(debout) ? 'defaite' : null
  if (!issue) return false
  p.phase = issue
  p.file = []
  p.attente = null
  noter(p, { genre: 'fin', ...msg(issue === 'victoire' ? 'journal.victoire' : 'journal.defaite') })
  return true
}

/** Le monstre peut réagir : debout, capable d'agir, et pas de réaction déjà jouée cette manche (parade, contresort, redirection ou déviation). */
const peutReagir = (p: Partie, m: Monstre) => present(m) && !agitPas(m) && m.reagiManche !== p.manche && m.contreManche !== p.manche && !m.pare

/**
 * Déviation (Deflect Missile) : le tir perd `reduit` ; si tout est arrêté, un héros qui rate sa sauvegarde de Dextérité subit de la force (le tireur, que le monstre voit).
 * La réaction se recharge sur un 5 ou un 6 au début d'une manche (`preparer`). Renvoie les dégâts qui restent.
 */
function devierTir(p: Partie, m: Monstre, h: Heros, total: number): number {
  const d = profilDe(m).detourne
  if (!d || m.detourneEpuisee || !peutReagir(p, m)) return total
  m.reagiManche = p.manche
  m.detourneEpuisee = true
  const retire = Math.min(total, d.reduit)
  noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.devie.tir', { c: C(m), c2: C(h), a: W('deviation'), n: retire }) })
  // Le géant renvoie la force sur un héros qu'il voit : un tireur invisible n'est pas visé.
  if (total - retire === 0 && debout(h) && !h.etats.invisible) {
    if (sauver(p, h, 'dex', d.dd, W('deviation'))) noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.devie.evite', { c: C(m), c2: C(h), a: W('deviation') }) })
    else {
      const n = Math.floor(d.force * facteurDe(h, 'force'))
      noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.devie.force', { c: C(m), c2: C(h), a: W('deviation'), n }) })
      blesserHeros(p, h, n)
    }
  }
  return total - retire
}

/**
 * Porteur de l'amulette du gardien animé : le lanceur de sorts humanoïde ou mort-vivant le plus puissant de son camp (mage, archimage, liche…).
 * Le choix compte aussi les monstres à terre : l'amulette ne change pas de main quand son porteur tombe.
 */
const porteurAmulette = (p: Partie): Monstre | undefined =>
  p.monstres.filter((x) => { const pr = profilDe(x); return x.arrivee === undefined && (pr.type === 'humanoide' || pr.type === 'mort-vivant') && (!!pr.contresort || pr.attaques.some((a) => a.magie)) })
    .reduce<Monstre | undefined>((a, b) => (a && profilDe(a).xp >= profilDe(b).xp ? a : b), undefined)

/** Protection (gardien animé) : un jet d'attaque touche le porteur de l'amulette ; un gardien à portée lui donne un bonus de CA, ce coup compris. Vrai s'il a réagi. */
function protegerPorteur(p: Partie, cible: Monstre): boolean {
  if (cible.etats.bouclier || porteurAmulette(p) !== cible) return false
  const g = p.monstres.find((x) => x !== cible && profilDe(x).protection && peutReagir(p, x) && auraAPortee(x.rang, cible.rang, 5))
  if (!g) return false
  g.reagiManche = p.manche
  cible.etats.bouclier = { jusqua: p.manche }
  noter(p, { genre: 'info', auteur: g.id, cible: cible.id, ...msg('journal.protection', { c: C(g), c2: C(cible), n: 5 }) })
  return true
}

/**
 * Redirection (Redirect Attack) : un héros vise le monstre ; il échange son rang avec un allié Petit ou Moyen debout à portée (le plus en forme),
 * qui devient la cible. Une réaction par manche. Renvoie la cible du coup.
 */
function redirection(p: Partie, cible: Monstre, h: Heros): Monstre {
  if (!profilDe(cible).redirige || !peutReagir(p, cible) || cible.etats.aveugle) return cible
  const allies = p.monstres.filter((x) => x !== cible && present(x) && !profilDe(x).grand && auraAPortee(cible.rang, x.rang, 5))
  if (!allies.length) return cible
  const allie = allies.reduce((a, b) => (b.pv > a.pv ? b : a))
  cible.reagiManche = p.manche
  if (cible.rang !== allie.rang) {
    ;[cible.rang, allie.rang] = [allie.rang, cible.rang]
    delete cible.elanPris
    delete allie.elanPris
  }
  noter(p, { genre: 'info', auteur: cible.id, cible: allie.id, ...msg('journal.redirige', { c: C(cible), c2: C(allie), c3: C(h), a: W('redirection') }) })
  return allie
}

/** Le rang où ce monstre irait en réaction : l'autre rang, sauf une fosse ou une zone dangereuse qu'il éviterait (comme le Pas brumeux). */
const rangLibre = (p: Partie, m: Monstre, vers: Rang): boolean => m.rang !== vers && terrainDe(p).piegeMonstres !== vers && !(zoneDe(p, m) && zoneDe(p, { camp: 'monstres', rang: vers }))

/** Le monstre se téléporte à ce rang : un nouveau rang, un nouvel élan, et la fosse éventuelle. */
function teleporter(p: Partie, m: Monstre, vers: Rang) {
  m.rang = vers
  delete m.elanPris
  noter(p, { genre: 'info', auteur: m.id, ...msg(vers === 'avant' ? 'journal.passe.avant' : 'journal.passe.arriere', { c: C(m) }) })
  piegeMonstre(p, m)
}

/**
 * Tourbillon de sable (Whirlwind of Sand, réaction) : un jet d'attaque touche le monstre. Sa CA monte contre ce coup (le coup peut alors rater),
 * il se téléporte à l'autre rang, et chaque héros qu'il voit près de sa nouvelle place est aveuglé jusqu'à la fin de son prochain tour.
 * Vrai s'il a réagi. Pas de réaction sans rang libre qu'il voit (aveuglé), ou s'il ne peut pas agir, ou si la réaction de la manche est prise.
 */
function tourbillon(p: Partie, m: Monstre, h: Heros): boolean {
  const t = profilDe(m).tourbillon
  const vers: Rang = m.rang === 'avant' ? 'arriere' : 'avant'
  if (!t || !peutReagir(p, m) || m.etats.aveugle || !rangLibre(p, m, vers)) return false
  m.reagiManche = p.manche
  noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.tourbillon', { c: C(m), c2: C(h), a: W('tourbillon'), n: t.ca }) })
  teleporter(p, m, vers)
  // Son prochain tour : celui de cette manche s'il n'a pas encore joué, sinon celui de la suivante.
  const duree = m.tourManche === p.manche ? 1 : 0
  if (debout(m)) for (const x of p.heros) {
    if (!debout(x) || x.etats.avale || x.etats.invisible || !auraAPortee(m.rang, x.rang, 5)) continue
    noter(p, { genre: 'info', auteur: m.id, cible: x.id, ...msg('journal.tourbillon.aveugle', { c: C(m), c2: C(x), a: W('tourbillon') }) })
    poserEtat(p, x, { etat: 'aveugle', duree }, 0, m.id)
  }
  return true
}

/**
 * Poursuite (Pursuit, réaction) : un héros finit un changement de rang, vers l'avant ou l'arrière ; un monstre qui est à l'arrière se téléporte à l'avant, plus près de lui dans les deux cas.
 * Le monstre déjà à l'avant ne fait rien et ne dépense pas la réaction. Un héros invisible n'est pas vu.
 */
function poursuivre(p: Partie, h: Heros) {
  if (!debout(h) || h.etats.invisible) return
  const m = p.monstres.find((x) => profilDe(x).poursuite && x.rang === 'arriere' && peutReagir(p, x) && !x.etats.aveugle && rangLibre(p, x, 'avant'))
  if (!m) return
  m.reagiManche = p.manche
  noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.poursuite', { c: C(m), c2: C(h), a: W('poursuite') }) })
  teleporter(p, m, 'avant')
}

/**
 * Éclair d'ingéniosité (Burst of Ingenuity, réaction) : une sauvegarde d'un monstre est ratée ; un sphinx à portée ajoute son bonus, mais seulement
 * si cela la fait réussir. Renvoie le bonus ajouté (0 : rien). Deux fois par combat, une réaction par manche.
 */
function ingeniosite(p: Partie, c: Monstre, total: number, dd: number): number {
  const s = p.monstres.find((x) => {
    const i = profilDe(x).ingeniosite
    return !!i && (x.ingenieux ?? 0) < i.fois && peutReagir(p, x) && auraAPortee(x.rang, c.rang, 30) && total + i.bonus >= dd
  })
  if (!s) return 0
  const { bonus } = profilDe(s).ingeniosite!
  s.reagiManche = p.manche
  s.ingenieux = (s.ingenieux ?? 0) + 1
  noter(p, { genre: 'info', auteur: s.id, cible: c.id, ...msg('journal.ingeniosite', { c: C(s), c2: C(c), a: W('ingeniosite'), n: bonus }) })
  return bonus
}

/**
 * Carapace réfléchissante (Reflective Carapace) : un sort à jet d'attaque à distance (ou Projectile magique) qui vise le monstre.
 * 1d6 : de 1 à 5 le sort ne fait rien ; à 6 il se retourne contre le lanceur (les dégâts du sort, sans jet). Vrai si le sort est arrêté.
 */
function carapace(p: Partie, h: Heros, carte: Carte, m: Monstre): boolean {
  if (!profilDe(m).carapace || !present(m)) return false
  const de = 1 + Math.floor(alea(p) * 6)
  const dmg = carte.attaque ? { montant: carte.attaque.des + (carte.attaque.mod ? modDe(h, carte.attaque.genre) : 0), type: carte.attaque.degats } : { montant: carte.auto?.des ?? 0, type: carte.auto?.degats ?? 'force' as TypeDegats }
  if (de < 6) {
    noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.carapace', { c: C(m), c2: C(h), k: K(carte), a: W('carapace') }) })
    return true
  }
  const n = Math.floor(Math.max(0, dmg.montant) * facteurDe(h, dmg.type))
  noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.carapace.renvoi', { c: C(m), c2: C(h), k: K(carte), a: W('carapace'), n }) })
  blesserHeros(p, h, n)
  return true
}

/** Renvoie les PV perdus, PV temporaires compris. */
function blesserMonstre(p: Partie, m: Monstre, brut: number, type: TypeDegats, critique = false, plus: { montant: number; type: TypeDegats }[] = [], h?: Heros, coup?: TypeCoup, tir = false): number {
  let total = selonType(m, brut, type, h, coup) + plus.reduce((s, x) => s + selonType(m, x.montant, x.type), 0)
  // Déviation (Deflect Missile) : un tir qui touche et fait des dégâts contondants, perforants ou tranchants.
  const avant = total
  if (tir && h && total > 0 && (type === 'arme' || type === 'contondant')) total = devierTir(p, m, h, total)
  const devie = total < avant
  // PV temporaires (cri de guerre) : ils encaissent d'abord.
  const absorbes = m.temporaires && total > 0 ? Math.min(m.temporaires, total) : 0
  if (absorbes) { m.temporaires = (m.temporaires ?? 0) - absorbes; total -= absorbes }
  if (absorbes) {
    noter(p, { genre: 'info', cible: m.id, ...msg('journal.temporaires.perdus', { c: C(m), n: absorbes }) })
    // Le coup a porté, même s'il ne coûte aucun PV : il réveille comme un autre.
    delete m.etats.endormi
    delete m.etats.effraye
    delete m.etats.fascine
  }
  const montant = Math.min(m.pv, total)
  const soin = soinAbsorbe(m, brut, type, plus)
  // Division : le SRD la joue sur un coup tranchant ou de foudre, même quand l'immunité du monstre en annule les dégâts, et quand le monstre passe à la moitié de ses PV.
  const divisee = divise(m, brut, type, plus, coup) || (!!profilDe(m).divise && m.pv > m.pvMax / 2 && m.pv - montant <= m.pvMax / 2)
  if (montant <= 0) {
    if (soin > 0) absorber(p, m, soin)
    else if (brut > 0 && !devie && !absorbes) noter(p, { genre: 'info', cible: m.id, ...msg('journal.immunise', { c: C(m) }) })
    if (divisee) partager(p, m)
    return absorbes
  }
  m.pv -= montant
  // Membres détachés : les dégâts tranchants d'un tour de héros s'additionnent (voir `detacherMembres`).
  if (coup === 'tranchant' && type === 'arme' && p.phase === 'heros' && profilDe(m).membre) m.tranchant = (m.tranchant ?? 0) + montant
  // Les coups d'un héros avalé comptent pour le faire recracher.
  if (h?.etats.avale?.monstre === m.id) m.dedans = (m.dedans ?? 0) + montant
  noter(p, { genre: 'degats', cible: m.id, montant, ...msg('journal.degats', { c: C(m), n: montant }) })
  delete m.etats.endormi
  delete m.etats.effraye
  delete m.etats.fascine
  if (type === 'feu' || type === 'acide') m.brule = true
  // Têtes de l'hydre : du feu, même par une part du coup, bloque la repousse ; 25 dégâts d'un héros en un tour coupent une tête.
  if (profilDe(m).tetes !== undefined) {
    if ((type === 'feu' && selonType(m, brut, type, h, coup) > 0) || plus.some((x) => x.type === 'feu' && selonType(m, x.montant, x.type) > 0)) m.feu = true
    perdreTete(p, m, montant, h)
  }
  // Aversion au feu : des dégâts de feu subis (après résistance : un coup à 0 dégât ne compte pas) donnent le désavantage jusqu'à la fin de son prochain tour.
  if (profilDe(m).aversionFeu && ((type === 'feu' && selonType(m, brut, type, h, coup) > 0) || plus.some((x) => x.type === 'feu' && selonType(m, x.montant, x.type) > 0)) && m.pv > 0) {
    // Son tour de cette manche est passé ou en cours (riposte d'un héros) : le désavantage vaut aussi pour son tour de la manche suivante.
    const nouvelle = m.aversion === undefined
    m.aversion = m.tourManche === p.manche ? p.manche + 1 : p.manche
    if (nouvelle) noter(p, { genre: 'info', cible: m.id, ...msg('journal.aversion', { c: C(m) }) })
  }
  if (m.pv === 0 && profilDe(m).trait === 'robuste' && !critique && type !== 'radiant' && sauver(p, m, 'con', 5 + montant, W('robustesse'))) m.pv = 1
  if (m.pv === 0) {
    finConcentrationMonstre(p, m, false)
    m.etats = {}
    m.intention = null
    noter(p, { genre: 'chute', cible: m.id, ...msg('journal.vaincu', { c: C(m) }) })
    finirCharmes(p, m)
    // Animate Trees : les arbres ne tiennent que tant que le tréant est debout.
    const { arbres } = profilDe(m)
    const tombes = arbres ? tenusDe(p, m, arbres.profil) : []
    for (const x of tombes) Object.assign(x, { pv: 0, etats: {}, intention: null })
    if (tombes.length) noter(p, { genre: 'chute', cible: m.id, ...msg('journal.arbres.tombent', { c: C(m), liste: `c:${tombes.map((x) => x.id).join(',')}` }) })
    const { explosion } = profilDe(m)
    if (explosion && m.rang === 'avant') {
      noter(p, { genre: 'info', auteur: m.id, ...msg('journal.explose', { c: C(m) }) })
      for (const x of p.heros.filter((y) => debout(y) && y.rang === 'avant')) subir(p, m, x, explosion, 0)
    }
    // Bénédiction du Ténébreux : un ennemi qui tombe donne des PV temporaires à l'occultiste.
    for (const h of p.heros) if (h.classe === 'occultiste' && h.niveau >= 3 && debout(h)) h.temporaires = Math.max(h.temporaires, Math.max(1, h.mods[h.attaque] + h.niveau))
  } else {
    // Un coup peut rompre la concentration : sauvegarde de Constitution, DD 10 ou la moitié des dégâts.
    if (m.concentre && !sauver(p, m, 'con', Math.max(10, Math.floor(montant / 2)), W('concentration'))) finConcentrationMonstre(p, m)
    entrerEnPhase(p, m)
    // La part absorbée du même coup (une arme et du feu) rend ses PV une fois la part qui blesse comptée, phases comprises.
    if (soin > 0) absorber(p, m, soin)
    if (divisee) partager(p, m)
  }
  return montant + absorbes
}

/** Ce coup (tranchant, de foudre…) est-il de ceux qui divisent ce monstre ? Les dégâts d'une part seule du coup comptent (une arme tranchante et du feu). */
function divise(m: Monstre, brut: number, type: TypeDegats, plus: { montant: number; type: TypeDegats }[], coup?: TypeCoup): boolean {
  const d = profilDe(m).divise
  if (!d) return false
  const types: string[] = d.types
  return (brut > 0 && (types.includes(type) || (!!coup && types.includes(coup)))) || plus.some((x) => x.montant > 0 && types.includes(x.type))
}

/**
 * Division (Split) : le monstre debout, avec au moins `seuil` PV, se partage en deux. Chacun a la moitié des PV (arrondie vers le bas) et une taille
 * de moins, donc `fois` divisions au plus. Le double arrive sur le même rang, comme un renfort : il n'agit qu'à la manche suivante. Il n'y a jamais plus de `MONSTRES_MAX` monstres debout.
 */
function partager(p: Partie, m: Monstre) {
  const d = profilDe(m).divise
  if (!d || !debout(m) || m.pv < Math.max(1, d.seuil) || (m.divisions ?? 0) >= d.fois) return
  if (p.monstres.filter(debout).length >= MONSTRES_MAX) {
    noter(p, { genre: 'info', cible: m.id, ...msg('journal.divise.plein', { c: C(m) }) })
    return
  }
  const moitie = Math.floor(m.pv / 2)
  m.pv = moitie
  m.divisions = (m.divisions ?? 0) + 1
  const double: Monstre = { ...creerMonstre(`m${p.monstres.length}`, m.profil, PROFILS[m.profil].nom), pv: moitie, pvMax: m.pvMax, rang: m.rang, arrivee: p.manche, divisions: m.divisions, ...(m.phase ? { phase: m.phase } : {}) }
  p.monstres.push(double)
  numeroter(p, m.profil)
  for (const e of p.journal) if (e.cle) e.texte = texteFrancais(p, { cle: e.cle, params: e.params })
  noter(p, { genre: 'info', cible: m.id, ...msg('journal.divise', { c: C(m), a: m.pv, b: moitie, d: C(double) }) })
}

/** Le monstre regagne les PV d'un élément qu'il absorbe, sans dépasser son maximum. */
function absorber(p: Partie, m: Monstre, soin: number) {
  if (!debout(m)) return
  const gain = Math.min(soin, m.pvMax - m.pv)
  m.pv += gain
  noter(p, { genre: 'soin', cible: m.id, montant: gain, ...msg('journal.absorbe', { c: C(m), n: gain }) })
}

/**
 * Commence chaque phase que les PV du monstre viennent de franchir, dans l'ordre. Le seuil se compare aux PV après le coup,
 * avant les PV rendus : un coup qui passe deux seuils les ouvre tous les deux. Une phase ne revient jamais.
 */
function entrerEnPhase(p: Partie, m: Monstre) {
  const phases = profilDe(m).phases
  if (!phases) return
  const pv = m.pv
  while ((m.phase ?? 0) < phases.length && pv <= phases[m.phase ?? 0].sous * m.pvMax) {
    const f = phases[m.phase ?? 0]
    m.phase = (m.phase ?? 0) + 1
    noter(p, { genre: 'info', cible: m.id, ...msg(`journal.phase.${f.id}`, { c: C(m) }) })
    const gain = Math.min(Math.floor((f.soin ?? 0) * m.pvMax), m.pvMax - m.pv)
    if (gain > 0) {
      m.pv += gain
      noter(p, { genre: 'soin', cible: m.id, montant: gain, ...msg('journal.soin', { c: C(m), n: gain }) })
    }
    if (f.invoque) invoquer(p, f.invoque)
  }
}

/** Un monstre neuf, avec les états de départ de son profil. Sert à la création du combat et aux invocations. */
function creerMonstre(id: string, profil: string, nom: string): Monstre {
  const pr = PROFILS[profil]
  return { camp: 'monstres', id, profil, nom, pv: pr.pv, pvMax: pr.pv, ca: pr.ca, rang: pr.rang, etats: pr.invisible ? { invisible: { jusqua: null, ...(pr.invisible === 'debut' && { fragile: true }) } } : {}, intention: null, epuisees: [], usages: {}, opportunite: true, volontes: pr.legendaire?.volontes ?? 0, brule: false }
}

/** Les monstres d'un même profil portent un numéro dès qu'il y en a deux, vaincus compris. */
function numeroter(p: Partie, profil: string) {
  const memes = p.monstres.filter((x) => x.profil === profil)
  memes.forEach((x, i) => { x.nom = memes.length > 1 ? `${PROFILS[profil].nom} ${i + 1}` : PROFILS[profil].nom })
}

/**
 * Des monstres rejoignent le combat, dans la limite de `MONSTRES_MAX` monstres debout. Ils arrivent sur le rang de leur profil,
 * n'agissent pas cette manche-ci (`arrivee`) et ne tirent aucune carte du destin. Les lignes de journal déjà écrites reprennent le nom actuel.
 */
function invoquer(p: Partie, { profil, nombre }: { profil: string; nombre: number }, maitre?: Monstre): Monstre[] {
  const place = Math.max(0, MONSTRES_MAX - p.monstres.filter(debout).length)
  const arrives = Math.min(nombre, place)
  // Un monstre venu par une capacité (`maitre`) écrit son propre message.
  if (!arrives) {
    if (!maitre) noter(p, { genre: 'info', ...msg('journal.invoque.aucun') })
    return []
  }
  const neufs = Array.from({ length: arrives }, (_, i) => ({ ...creerMonstre(`m${p.monstres.length + i}`, profil, PROFILS[profil].nom), arrivee: p.manche, ...(maitre && { maitre: maitre.id }) }))
  p.monstres.push(...neufs)
  numeroter(p, profil)
  for (const e of p.journal) if (e.cle) e.texte = texteFrancais(p, { cle: e.cle, params: e.params })
  if (!maitre) noter(p, { genre: 'info', ...msg('journal.invoque', { n: arrives, liste: `c:${neufs.map((x) => x.id).join(',')}` }) })
  return neufs
}

/** Monstres debout que ce maître tient, d'un profil (ses spectres, ses arbres). */
const tenusDe = (p: Partie, maitre: Monstre, profil: string) => p.monstres.filter((x) => x.maitre === maitre.id && x.profil === profil && debout(x))

/**
 * Membres détachés (Loathsome Limbs) : à la fin d'un tour de héros, un monstre blessé qui a subi le seuil de dégâts tranchants pendant ce tour perd un membre,
 * qui devient un monstre de son profil (il agira à la manche suivante). Un membre n'en perd pas d'autre : son profil n'a pas cette capacité.
 */
function detacherMembres(p: Partie) {
  for (const m of p.monstres) {
    const d = profilDe(m).membre
    const coup = m.tranchant ?? 0
    delete m.tranchant
    if (!d || !debout(m) || !blesse(m) || coup < d.seuil || (m.membres ?? 0) >= d.fois) continue
    const [membre] = invoquer(p, { profil: d.profil, nombre: 1 }, m)
    if (!membre) {
      noter(p, { genre: 'info', cible: m.id, ...msg('journal.membre.plein', { c: C(m) }) })
      continue
    }
    m.membres = (m.membres ?? 0) + 1
    noter(p, { genre: 'info', cible: m.id, ...msg('journal.membre', { c: C(m), d: C(membre) }) })
  }
}

/** Le héros meurt : son esprit se lève si un monstre qui en a le pouvoir le tient à portée (Create Specter : 10 pieds, un seul rang de distance, et jamais plus de `max` à la fois). Tous les héros sont humanoïdes. */
function leverEsprit(p: Partie, h: Heros) {
  const maitre = p.monstres.find((m) => present(m) && !agitPas(m) && profilDe(m).leve && auraAPortee(m.rang, h.rang, 10))
  const d = maitre && profilDe(maitre).leve
  if (!maitre || !d || tenusDe(p, maitre, d.profil).length >= d.max) return
  const [esprit] = invoquer(p, { profil: d.profil, nombre: 1 }, maitre)
  if (!esprit) return noter(p, { genre: 'info', cible: h.id, ...msg('journal.specter.plein', { c: C(maitre), c2: C(h) }) })
  noter(p, { genre: 'info', auteur: maitre.id, cible: h.id, ...msg('journal.specter', { c: C(maitre), c2: C(h), d: C(esprit) }) })
}

/**
 * Capacités que le monstre joue tout seul au début de son tour, sans coûter son attaque (mode meneur compris) : ses arbres (Animate Trees), puis le vol de vie (Consume Life).
 * Les deux sont une action ou une action bonus du SRD ; le jeu ne joue qu'une de ces capacités par tour (`bonusManche`). Vrai s'il en a joué une.
 */
function capaciteAutomatique(p: Partie, m: Monstre): boolean {
  // L'avantage du cri de guerre prend fin au début du tour suivant du monstre.
  delete m.criActif
  if (!debout(m) || agitPas(m) || m.arrivee === p.manche || m.bonusManche === p.manche) return false
  const pr = profilDe(m)
  // Cri de guerre (recharge) : le monstre se donne des PV temporaires et l'avantage, s'il y a des héros à combattre.
  if (pr.cri && !m.criEpuise && visables(p, false).length) {
    const gain = Array.from({ length: pr.cri.des }, () => Math.floor(alea(p) * 10) + 1).reduce((a, b) => a + b, 0) + pr.cri.plus
    m.criEpuise = true
    m.criActif = true
    m.temporaires = Math.max(m.temporaires ?? 0, gain)
    m.bonusManche = p.manche
    noter(p, { genre: 'info', auteur: m.id, ...msg('journal.cri', { c: C(m), n: gain }) })
    return true
  }
  // Les arbres : une seule fois, s'il y a de la place, et jamais par un arbre animé.
  if (pr.arbres && !m.maitre && !m.arbresAnimes && tenusDe(p, m, pr.arbres.profil).length < pr.arbres.nombre && p.monstres.filter(debout).length < MONSTRES_MAX) {
    const nombre = pr.arbres.nombre - tenusDe(p, m, pr.arbres.profil).length
    const arbres = invoquer(p, { profil: pr.arbres.profil, nombre }, m)
    m.arbresAnimes = true
    m.bonusManche = p.manche
    noter(p, { genre: 'info', auteur: m.id, ...msg('journal.arbres', { c: C(m), n: arbres.length, liste: `c:${arbres.map((x) => x.id).join(',')}` }) })
    return true
  }
  const vol = pr.consomme
  const victime = vol && !m.etats.silence && p.heros.find((h) => !debout(h) && !h.mort && auraAPortee(m.rang, h.rang, 5))
  if (vol && victime) {
    m.bonusManche = p.manche
    rompreFragiles(m, p)
    noter(p, { genre: 'info', auteur: m.id, cible: victime.id, ...msg('journal.consomme.tente', { c: C(m), c2: C(victime) }) })
    if (sauver(p, victime, 'con', vol.dd, W('volDeVie'))) return true
    victime.mort = true
    const gain = Math.min(Array.from({ length: vol.des }, () => Math.floor(alea(p) * vol.faces) + 1).reduce((a, b) => a + b, 0), m.pvMax - m.pv)
    m.pv += gain
    noter(p, { genre: 'soin', auteur: m.id, cible: victime.id, montant: gain, ...msg('journal.consomme', { c: C(m), c2: C(victime), n: gain }) })
    leverEsprit(p, victime)
    return true
  }
  return false
}

/**
 * Disparition (Vanish) : à la fin de la manche, un monstre blessé de plus d'un tiers qui n'a pas servi son action bonus disparaît (comme les sorts de protection, il s'en sert quand il est menacé) ;
 * il reste invisible jusqu'à sa prochaine attaque, ou tant qu'il se concentre.
 */
function disparaitre(p: Partie, m: Monstre) {
  if (!debout(m) || agitPas(m) || !profilDe(m).disparition || !blesseAuTiers(m) || m.concentre || m.etats.invisible || m.bonusManche === p.manche) return
  m.bonusManche = p.manche
  m.concentre = 'disparition'
  m.etats.invisible = { jusqua: null, fragile: true, source: m.id }
  noter(p, { genre: 'etat', auteur: m.id, ...msg('journal.disparait', { c: C(m) }) })
}

/** Dégâts que le héros a subis (ceux que ses PV temporaires ont absorbés comptent aussi) : ce que la vie drainée prend en PV maximum. */
function blesserHeros(p: Partie, h: Heros, montant: number): number {
  if (montant <= 0) return 0
  const lie = h.etats.lien?.auteur && herosDe(p, h.etats.lien.auteur)
  if (lie && lie !== h && debout(lie)) {
    montant = Math.floor(montant / 2)
    noter(p, { genre: 'info', cible: h.id, ...msg('journal.lien', { c: C(lie) }) })
    blesserHeros(p, lie, montant)
    if (montant <= 0) return 0
  }
  const subis = montant
  const absorbe = Math.min(h.temporaires, montant)
  if (absorbe) {
    h.temporaires -= absorbe
    montant -= absorbe
    noter(p, { genre: 'info', cible: h.id, ...msg('journal.temporaires.perdus', { c: C(h), n: absorbe }) })
    if (!montant) return subis
  }
  h.pv = Math.max(0, h.pv - montant)
  h.blesse = true
  if (h.pv === 0 && h.etats.sursis) {
    h.pv = 1
    delete h.etats.sursis
    noter(p, { genre: 'info', cible: h.id, ...msg('journal.echappe', { c: C(h) }) })
  }
  // Rage implacable.
  if (h.pv === 0 && h.classe === 'barbare' && h.niveau >= 11 && h.etats.rage && sauver(p, h, 'con', 10 + 5 * (h.implacable ?? 0), W('rageImplacable'))) {
    h.pv = Math.min(h.pvMax, 2 * h.niveau)
    h.implacable = (h.implacable ?? 0) + 1
  }
  noter(p, { genre: 'degats', cible: h.id, montant, ...msg('journal.degats', { c: C(h), n: montant }) })
  if (h.pv === 0) tomber(p, h)
  else if (h.concentration && !(h.classe === 'rodeur' && h.niveau >= 13 && marques(CARTES[h.concentration])) && !sauver(p, h, 'con', Math.max(10, Math.floor(montant / 2)), W('concentration'))) finConcentration(p, h)
  return subis
}

/** Le héros tombe à 0 PV : concentration et états perdus, jet de mort à refaire. */
function tomber(p: Partie, h: Heros) {
  finConcentration(p, h)
  // Un héros possédé qui tombe à 0 PV chasse le fantôme.
  finirPossession(p, h, 'journal.possession.tombe')
  // Ce qui dure jusqu'à la fin du combat ou du repos long ne s'efface pas : l'armure et l'arme rongées, la malédiction de la lycanthropie.
  const { armureRongee, armeRongee } = h.etats
  h.etats = { ...gardes(h), ...(armureRongee && { armureRongee }), ...(armeRongee && { armeRongee }), ...(h.lycanthropie && { maudit: { jusqua: null } }) }
  h.succes = 0
  h.echecs = 0
  noter(p, { genre: 'chute', cible: h.id, ...msg('journal.inconscient', { c: C(h) }) })
}

/** Vie drainée : les PV maximum du héros baissent de `n` (jamais sous 0), ses PV suivent le nouveau maximum, et à 0 PV maximum il tombe. Rend ce qui a été perdu. */
function reduirePvMax(p: Partie, h: Heros, n: number): number {
  const perte = Math.min(Math.floor(n), h.pvMax)
  if (!(perte > 0)) return 0
  const vivait = h.pv > 0
  h.pvMax -= perte
  h.pvMaxPerdus = (h.pvMaxPerdus ?? 0) + perte
  h.pv = Math.min(h.pv, h.pvMax)
  noter(p, { genre: 'info', cible: h.id, ...msg('journal.pvmax.perdus', { c: C(h), n: perte, max: h.pvMax }) })
  if (vivait && h.pv === 0) tomber(p, h)
  return perte
}

/** Part des dégâts d'un coup qui prend les PV maximum : celle de l'élément (le SRD parle des dégâts nécrotiques, acides…), ou tout. */
const partDrain = (a: AttaqueMonstre) => {
  const entier = a.des + a.plus
  return a.element?.des && entier ? Math.min(1, a.element.des / entier) : 1
}

/** Le coup qui draine a porté : PV maximum perdus, puis PV rendus au monstre si le SRD le dit. `subis` : les dégâts que le héros a subis. */
function drainer(p: Partie, h: Heros, a: AttaqueMonstre, m: Monstre, subis: number) {
  if (!a.drain || h.mort) return
  const perte = reduirePvMax(p, h, subis * partDrain(a))
  if (a.drain.rend && perte > 0 && debout(m) && m.pv < m.pvMax) {
    const gain = Math.min(perte, m.pvMax - m.pv)
    m.pv += gain
    noter(p, { genre: 'soin', auteur: m.id, cible: m.id, montant: gain, ...msg('journal.draine', { c: C(m), n: gain }) })
  }
}

// ---------- Diminuer : lenteur, affaiblissement, puanteur, lycanthropie, corrosion ----------

/** Forme corrosive : l'arme non magique du héros perd 1 point pour toucher, jusqu'à `ARME_ROUILLE_MAX`, jusqu'à la fin du combat. */
function rongerArme(p: Partie, h: Heros, m: Monstre) {
  const avant = Math.floor(h.etats.armeRongee?.valeur ?? 0)
  if (avant >= ARME_ROUILLE_MAX) return
  h.etats.armeRongee = { jusqua: null, valeur: avant + 1 }
  noter(p, { genre: 'etat', auteur: m.id, cible: h.id, ...msg(avant + 1 >= ARME_ROUILLE_MAX ? 'journal.arme.rongee.max' : 'journal.arme.rongee', { c: C(h), c2: C(m), n: avant + 1 }) })
}

/** Corrosion : l'armure du héros perd 1 point de CA, jusqu'à la fin du combat, sans passer sous 10 ; sans armure (CA de 10 ou moins), rien à ronger. */
function rongerArmure(p: Partie, h: Heros, m: Monstre) {
  if (h.ca <= 10) return
  const avant = perteDeCa(h)
  if (avant >= h.ca - 10) return noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.armure.rongee.max', { c: C(h), ca: caActuelle(h) }) })
  h.etats.armureRongee = { jusqua: null, valeur: avant + 1 }
  noter(p, { genre: 'etat', auteur: m.id, cible: h.id, ...msg('journal.armure.rongee', { c: C(h), c2: C(m), n: avant + 1, ca: caActuelle(h) }) })
}

// ---------- Rouilleur : antennes ----------

/** Armures en métal du SRD : toutes sauf la matelassée, le cuir, le cuir clouté et les peaux. */
const ARMURES_DE_METAL = ['chemise-mailles', 'ecailles', 'cuirasse', 'demi-plate', 'broigne', 'cotte-mailles', 'clibanion', 'harnois']
/** Armes sans métal (bois, corde, cuir) : les antennes ne les visent pas. Les autres armes du jeu ont une lame, une pointe ou un canon de métal. */
const ARMES_SANS_METAL = ['gourdin', 'massue', 'baton', 'fronde', 'sarbacane', 'arc-court', 'arc-long', 'arbalete-legere', 'arbalete-poing', 'arbalete-lourde', 'fouet']
const armureMagique = (h: Heros) => h.traits.some((t) => !!OBJETS[t] && placeDe(t) === 'armure')
/** Hypothèse : un héros dont la fiche ne choisit ni armure ni arme (personnage type, combat enregistré avant le ticket #240) porte celles de sa classe. */
const CLASSES_ARMURE_METAL = ['guerrier', 'paladin', 'clerc']
const CLASSES_ARME_METAL = ['guerrier', 'paladin', 'clerc', 'roublard', 'barbare']
/** Armure ou arme en métal et non magique : de quoi intéresser les antennes. */
const armureDeMetal = (h: Heros) => (h.armure ? ARMURES_DE_METAL.includes(h.armure) : h.ca > 10 && CLASSES_ARMURE_METAL.includes(h.classe)) && !armureMagique(h)
const armeDeMetal = (h: Heros) => (h.arme ? !ARMES_SANS_METAL.includes(h.arme) : CLASSES_ARME_METAL.includes(h.classe)) && !armeMagique(h)
const viseParAntennes = (h: Heros) => debout(h) && !h.etats.avale && (armureDeMetal(h) || armeDeMetal(h))

/** Antennae : sauvegarde de Dextérité ; ratée, l'armure de métal perd 1 de CA, sinon l'arme de métal perd 1 pour toucher. */
function antennes(p: Partie, m: Monstre, h: Heros, a: AttaqueMonstre) {
  noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.vise.heros', { c: C(m), a: A(m, a), c2: C(h) }) })
  if (sauver(p, h, a.sauvegarde!.carac, a.sauvegarde!.dd, A(m, a), false, undefined, true)) return
  if (armureDeMetal(h)) rongerArmure(p, h, m)
  else rongerArme(p, h, m)
}

/** Un coup d'antennes : le héros annoncé s'il est visé, sinon un autre héros au contact ; aucun, et l'antenne est perdue. */
function jouerAntennes(p: Partie, m: Monstre, h: Heros, a: AttaqueMonstre) {
  const cibles = visables(p, true).filter(viseParAntennes)
  const cible = cibles.find((x) => x.id === h.id) ?? auSort(p, cibles)
  if (cible) antennes(p, m, cible, a)
  else noter(p, { genre: 'info', auteur: m.id, ...msg('journal.antennes.perdues', { c: C(m), a: A(m, a) }) })
}

/** Antennes réflexes (réaction, une par manche) : un jet d'attaque touche le monstre, ses antennes visent l'attaquant s'il est au contact. */
function antennesReflexes(p: Partie, m: Monstre, h: Heros) {
  const a = attaquesDe(m).find((x) => x.antennes)
  if (!profilDe(m).antennesReflexes || !a || !debout(h) || !viseParAntennes(h) || !peutReagir(p, m) || !auraAPortee(m.rang, h.rang, 5)) return
  m.reagiManche = p.manche
  noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.antennes.reflexes', { c: C(m), c2: C(h) }) })
  antennes(p, m, h, a)
}

// ---------- Hydre : les têtes ----------

/** Plafond de têtes : le SRD n'en donne pas, le jeu en garde 10 au plus (hypothèse). */
export const TETES_MAX = 10
/** Têtes vivantes d'un monstre qui en a (hydre), sinon rien. Un monstre d'avant les têtes a celles de son profil. */
export const tetesDe = (m: Monstre): number | undefined => (profilDe(m).tetes === undefined ? undefined : m.tetes ?? profilDe(m).tetes)

/** Un même héros fait 25 dégâts ou plus en un tour (sa manche) : une tête meurt. La dernière tête coupée tue l'hydre. */
function perdreTete(p: Partie, m: Monstre, montant: number, h?: Heros) {
  const cle = h?.id ?? 'autre'
  const avant = m.degatsTour?.[cle] ?? 0
  m.degatsTour = { ...m.degatsTour, [cle]: avant + montant }
  if (avant >= 25 || avant + montant < 25) return
  const restantes = Math.max(0, tetesDe(m)! - 1)
  m.tetes = restantes
  m.tetesMortes = (m.tetesMortes ?? 0) + 1
  if (!restantes) {
    m.pv = 0
    noter(p, { genre: 'info', cible: m.id, ...msg('journal.tete.derniere', { c: C(m) }) })
  } else noter(p, { genre: 'info', cible: m.id, ...msg('journal.tete.perdue', { c: C(m), n: restantes }) })
}

/** Fin du tour de l'hydre : deux têtes repoussent par tête morte depuis son dernier tour, et 20 PV reviennent, sauf après du feu. */
function repousserTetes(p: Partie, m: Monstre) {
  if (profilDe(m).tetes === undefined) return
  const mortes = m.tetesMortes ?? 0
  const feu = !!m.feu
  delete m.tetesMortes
  delete m.feu
  if (!mortes) return
  if (feu) return noter(p, { genre: 'info', cible: m.id, ...msg('journal.tetes.feu', { c: C(m) }) })
  const avant = tetesDe(m)!
  m.tetes = Math.min(TETES_MAX, avant + 2 * mortes)
  const gain = Math.min(20, m.pvMax - m.pv)
  m.pv += gain
  noter(p, { genre: 'soin', cible: m.id, montant: gain, ...msg('journal.tetes.repoussent', { c: C(m), n: m.tetes - avant, t: m.tetes, pv: gain }) })
}

// ---------- Fantôme : la Possession ----------

/** Héros que ce fantôme possède en ce moment. */
const possedesPar = (p: Partie, m: Monstre) => p.heros.filter((h) => h.etats.possede?.monstre === m.id)
/** Le fantôme est caché dans un corps : banni, mais encore dans le combat. */
const possedant = (p: Partie, m: Monstre) => !!m.etats.banni && debout(m) && possedesPar(p, m).length > 0
/** Il reste un autre héros debout, non possédé, que le corps possédé pourrait frapper. */
const autreHerosDebout = (p: Partie, h: Heros) => p.heros.some((x) => x !== h && debout(x) && !x.etats.possede)

/** La Possession finit : le héros est libre (et immunisé jusqu'à la fin du combat), le fantôme réapparaît à l'avant avec ses PV d'avant. */
function finirPossession(p: Partie, h: Heros, cle: string) {
  const s = h.etats.possede
  if (!s) return
  delete h.etats.possede
  if (h.etats.entrave?.source === 'possession') delete h.etats.entrave
  const m = monstreDe(p, s.monstre!)
  if (!m) return
  ;(m.epargnes ??= []).push(`possession:${h.id}`)
  if (!debout(m)) return
  delete m.etats.banni
  m.rang = 'avant'
  noter(p, { genre: 'info', cible: m.id, ...msg(cle, { c: C(m), c2: C(h) }) })
}

/**
 * Possession : le héros fait une sauvegarde de Charisme. Réussie, il est immunisé jusqu'à la fin du combat (les 24 heures du SRD).
 * Ratée, le fantôme disparaît dans son corps : le héros garde ses cartes et son tour (un héros ne perd jamais son tour) mais reste entravé,
 * et au tour du fantôme son corps frappe un autre héros. Elle dure deux tours du fantôme au plus (`valeur` : la manche du début).
 */
function posseder(p: Partie, m: Monstre, x: Heros, a: AttaqueMonstre) {
  const cle = `possession:${x.id}`
  if (m.epargnes?.includes(cle) || x.etats.possede) return noter(p, { genre: 'info', cible: x.id, ...msg('journal.possession.immunise', { c: C(x), c2: C(m) }) })
  if (!autreHerosDebout(p, x)) return
  if (sauver(p, x, a.sauvegarde!.carac, a.sauvegarde!.dd, A(m, a))) {
    ;(m.epargnes ??= []).push(cle)
    return noter(p, { genre: 'info', cible: x.id, ...msg('journal.possession.resiste', { c: C(x), c2: C(m) }) })
  }
  x.etats.possede = { jusqua: null, monstre: m.id, valeur: p.manche }
  poserEtat(p, x, { etat: 'entrave', duree: null }, 0, 'possession')
  m.etats.banni = { jusqua: null }
  noter(p, { genre: 'etat', auteur: m.id, cible: x.id, ...msg('journal.possession.debut', { c: C(m), c2: C(x) }) })
}

/** Fin du tour d'un fantôme qui possède : au deuxième tour dans ce corps, il en sort (action bonus). */
function tourDePossession(p: Partie, m: Monstre) {
  for (const h of possedesPar(p, m)) if (p.manche - h.etats.possede!.valeur! >= 2) finirPossession(p, h, 'journal.possession.sort')
}

/** Corrosion mentale : un sort que le monstre rate subit son contre-coup, les dégâts psychiques de sa réaction (un monstre hors d'état d'agir ne réagit pas). */
function corroderEsprit(p: Partie, m: Monstre, h: Heros) {
  const n = profilDe(m).corrosionMentale
  if (!n || agitPas(m) || !debout(h)) return
  const recus = Math.floor(n * facteurDe(h, 'psychique'))
  noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.corrosion.mentale', { c: C(m), c2: C(h), n: recus }) })
  blesserHeros(p, h, recus)
}

/** Lycanthropie : le héros mordu rate sa sauvegarde et est maudit, jusqu'au repos long de la campagne ou la fin du combat libre. Une réussite l'en protège pour le combat. */
function maudireLycanthrope(p: Partie, h: Heros, a: AttaqueMonstre, m: Monstre) {
  const x = a.lycanthropie!
  const cle = `lycanthropie:${h.id}`
  if (h.lycanthropie || m.epargnes?.includes(cle)) return
  if (sauver(p, h, x.carac, x.dd, A(m, a))) {
    ;(m.epargnes ??= []).push(cle)
    return noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.lycanthropie.epargne', { c: C(h), c2: C(m) }) })
  }
  poserEtat(p, h, { etat: 'maudit', duree: null }, 0)
  if (h.etats.maudit?.jusqua !== null || !h.etats.maudit) return
  h.lycanthropie = true
  noter(p, { genre: 'etat', auteur: m.id, cible: h.id, ...msg('journal.lycanthropie', { c: C(h), c2: C(m) }) })
}

/** Puanteur : au début de la manche, chaque héros à l'avant tente de résister à celle des monstres qui sont à l'avant ; s'il échoue, il est empoisonné jusqu'à la fin de la manche. */
function puanteur(p: Partie) {
  for (const m of p.monstres) {
    const x = profilDe(m).puanteur
    if (!x || !present(m) || m.arrivee === p.manche || m.rang !== 'avant') continue
    for (const h of p.heros) {
      const cle = `puanteur:${h.id}`
      if (!debout(h) || h.rang !== 'avant' || h.etats.avale || m.epargnes?.includes(cle)) continue
      if (sauver(p, h, x.carac, x.dd, W('puanteur'), false, 'empoisonne')) {
        if (x.unique) {
          ;(m.epargnes ??= []).push(cle)
          noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.puanteur.epargne', { c: C(h), c2: C(m) }) })
        }
        continue
      }
      poserEtat(p, h, { etat: 'empoisonne', duree: 0 }, 0)
    }
  }
}

/** Le charme d'un monstre qui tombe prend fin : les états qui l'avaient pour source (le charme du vampire) sont levés. */
function finirCharmes(p: Partie, m: Monstre) {
  for (const h of p.heros) {
    for (const e of Object.keys(h.etats) as Etat[]) {
      if (e !== 'gene' || h.etats[e]!.source !== m.id) continue
      delete h.etats[e]
      noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.charme.fin', { c: C(h), c2: C(m) }) })
    }
  }
}

/** Ce héros est-il concerné par cette aura, avant même la sauvegarde ? Debout, à portée, et qui voit le monstre si l'aura l'exige. */
function sousAura(m: Monstre, a: AuraMonstre, h: Heros): boolean {
  if (!debout(h) || h.etats.avale || !auraAPortee(m.rang, h.rang, a.pieds)) return false
  if (a.vue && (h.etats.aveugle || m.etats.invisible || profilDe(m).invisible === 'toujours')) return false
  // Un héros protégé de la peur par un objet n'a pas de jet à faire.
  return !(a.genre === 'peur' && h.equipement.insensible.includes('effraye'))
}

/**
 * Auras et regards des monstres : au début de la manche (le début du tour de chaque héros), chaque héros à portée fait la sauvegarde de chaque aura des monstres debout et capables d'agir.
 * Échec : effrayé jusqu'à la fin de la manche (`peur`), ou entravé (`babil`). Réussite d'une aura `unique` : le héros n'a plus rien à craindre d'elle pour le combat.
 * Une aura de réaction (le regard) ne joue qu'une fois par manche, sur le premier héros concerné.
 */
function auras(p: Partie) {
  for (const m of p.monstres) {
    if (!present(m) || agitPas(m)) continue
    for (const a of profilDe(m).auras ?? []) {
      let reagi = false
      for (const h of p.heros) {
        const cle = `aura:${a.nom}:${h.id}`
        if (reagi || !sousAura(m, a, h) || m.epargnes?.includes(cle)) continue
        if (a.reaction) reagi = true
        if (sauver(p, h, a.carac, a.dd, A(m, a), false, a.genre === 'peur' ? 'effraye' : undefined)) {
          if (a.unique) {
            ;(m.epargnes ??= []).push(cle)
            noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.aura.epargne', { c: C(h), c2: C(m), a: A(m, a) }) })
          }
          continue
        }
        if (a.genre === 'babil') {
          // Un héros ne perd jamais son tour : comme les autres effets qui empêchent d'agir, le babillage l'entrave.
          const avant = !!h.etats.entrave
          if (!avant) poserEtat(p, h, { etat: 'entrave', duree: 0 }, 0)
          if (!avant && h.etats.entrave) noter(p, { genre: 'etat', auteur: m.id, cible: h.id, ...msg('journal.aura.babil', { c: C(h), c2: C(m), a: A(m, a) }) })
          continue
        }
        // Deux auras de peur : un seul état, deux jets ; le journal dit la peur seulement si elle prend.
        const deja = !!h.etats.effraye
        if (!deja) poserEtat(p, h, { etat: 'effraye', duree: 0 }, 0)
        if (!deja && h.etats.effraye) noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.aura.peur', { c: C(h), c2: C(m), a: A(m, a) }) })
      }
    }
  }
}

function soigner(p: Partie, h: Heros, montant: number) {
  if (h.etats.sansSoin) return noter(p, { genre: 'info', cible: h.id, ...msg('journal.soin.bloque', { c: C(h) }) })
  const gain = Math.min(h.etats.espoir ? Math.floor(montant * 1.5) : montant, h.pvMax - h.pv)
  h.pv += gain
  h.succes = 0
  h.echecs = 0
  noter(p, { genre: 'soin', cible: h.id, montant: gain, ...msg('journal.soin', { c: C(h), n: gain }) })
  // Une plaie infernale se referme au premier soin.
  if (h.etats.ronge?.finSoin) {
    delete h.etats.ronge
    noter(p, { genre: 'info', cible: h.id, ...msg('journal.plaie.close', { c: C(h) }) })
  }
}

function piocher(p: Partie, h: Heros, n: number) {
  for (let i = 0; i < n && h.main.length < MAIN_MAX; i++) {
    if (!h.pioche.length) {
      h.pioche = melanger(p, h.defausse)
      h.defausse = []
    }
    const c = h.pioche.pop()
    if (!c) return
    h.main.push(c)
  }
}

/** L'ennemi debout le plus entamé, visé quand un effet choisit seul sa cible. */
const plusBlesse = (l: Monstre[]) => [...l].sort((a, b) => a.pv - b.pv)[0] as Monstre | undefined

function attaquer(p: Partie, h: Heros, carte: Carte, cibleId: string, effort: number) {
  const a = carte.attaque!
  const melee = estMelee(h, carte)
  let cible = monstreDe(p, cibleId)!
  let balayage = a.enchaine
  let pique = false
  // Une conclusion à plusieurs attaques ne profite de l'amorce qu'une fois.
  let conclue = false
  // Monstres réactifs qui ont déjà paré pendant cette carte.
  const pareesIci = new Set<string>()
  // Carapace réfléchissante : un sort à jet d'attaque à distance qui vise le monstre (une fois par sort).
  if (a.genre === 'sort' && !melee && !carte.zone && carapace(p, h, carte, cible)) return
  for (let i = 0; i < coupsDe(h, a); i++) {
    if (!debout(h)) return
    if (!debout(cible)) {
      const autre = plusBlesse(melee ? enMelee(p.monstres) : p.monstres.filter(present))
      if (!autre) return
      cible = autre
    }
    // Redirection : une attaque contre le chef, pas un sort de zone.
    if (!carte.zone) cible = redirection(p, cible, h)
    const c = contexteHeros(p, h, a, melee, cible)
    const t = h.etats.chance ? { tirees: [20], gardee: 20 } : tirer(p, 'heros', c.mode, h)
    const bonus = c.bonus + effort * EFFORT
    let ca = caContre(p, cible, !melee && !carte.zone)
    let r = resultatPour(t.gardee, t.gardee + bonus, ca, c.critique)
    if ((r === 'touche' || r === 'critique') && protegerPorteur(p, cible)) {
      ca = caContre(p, cible, !melee && !carte.zone)
      r = resultatPour(t.gardee, t.gardee + bonus, ca, c.critique)
    }
    // Tourbillon de sable : le coup touche, le monstre ajoute à sa CA, puis change de rang ; le coup peut alors rater.
    if ((r === 'touche' || r === 'critique') && tourbillon(p, cible, h)) {
      ca = caContre(p, cible, !melee && !carte.zone) + profilDe(cible).tourbillon!.ca
      r = resultatPour(t.gardee, t.gardee + bonus, ca, c.critique)
    }
    if (devie(cible, melee, r, t.gardee + bonus, ca, pareesIci.has(cible.id))) {
      r = 'effleure'
      cible.pare = true
      pareesIci.add(cible.id)
      noter(p, { genre: 'info', auteur: cible.id, ...msg('journal.devie', { c: C(cible) }) })
      riposter(p, cible, h)
      if (!debout(h)) return
    }
    if (r === 'touche' && melee && sansDefense(cible)) r = 'critique'
    if ((r === 'rate' || r === 'effleure') && prouesse(h)) {
      r = 'touche'
      h.prouesse = true
    }
    // Images miroir : une touche détruit une image et ne blesse pas.
    const image = cible.etats.mirage
    if (image && (r === 'touche' || r === 'critique') && !carte.zone) {
      r = 'rate'
      if (!--image.valeur!) delete cible.etats.mirage
      noter(p, { genre: 'info', cible: cible.id, ...msg('journal.image', { c: C(cible) }) })
    }
    const net = r === 'touche' || r === 'critique'
    if (r === 'rate' && a.demi) r = 'effleure'
    const extra = net ? sournoise(p, h, a, c.mode, cible) : 0
    if (extra) h.sournoise = true
    const rage = net ? sauvagerie(h, a) : 0
    if (rage) h.sauvage = true
    const combo = net && !conclue ? bonusCombo(p, h, carte, cible) : 0
    const amorceur = combo ? p.heros.find((x) => x.id === cible.etats.amorce!.auteur) : undefined
    const relayeur = combo ? relayeurDe(p, h, cible) : undefined
    if (combo) {
      conclue = true
      delete cible.etats.amorce
    }
    // Attaque irrésistible : un 20 ajoute la valeur de la caractéristique.
    const vingt = t.gardee === 20 && possede(h, 'irresistible') ? [{ montant: 10 + 2 * modDe(h, a.genre), type: a.degats }] : []
    delete h.etats.chance
    delete h.etats.avantage
    delete h.etats.gene
    delete h.etats.inspire
    delete cible.etats.vise
    noter(p, {
      genre: 'attaque', auteur: h.id, cible: cible.id, resultat: r, ...(extra
        ? msg('journal.attaque.plus', { c: C(h), k: K(carte), c2: C(cible), w: W(r), plus: W(h.classe === 'barbare' ? 'frenesie' : h.classe === 'rodeur' ? 'tueur' : 'sournoise') })
        : msg('journal.attaque', { c: C(h), k: K(carte), c2: C(cible), w: W(r) })),
      destin: { ...t, bonus, total: t.gardee + bonus, contre: ca, camp: 'heros' },
    })
    if (net) relayer(p, h, carte, cible)
    const marque = cible.etats.marque
    const touchee = cible
    const geant = net ? h.etats.geant : undefined
    const chatiment = net && a.genre === 'arme' ? h.etats.chatiment : undefined
    const enduit = net && a.genre === 'arme' ? h.etats.enduit : undefined
    const lame = net && a.genre === 'arme' && h.equipement.lame ? LAMES[h.equipement.lame] : undefined
    const naturel = t.gardee === 20 && lame?.vingt && !lame.vingt.sauf?.includes(profilDe(cible).type) ? lame.vingt : undefined
    if (naturel?.valeur && !naturel.mort) vingt.push({ montant: Math.floor(naturel.valeur), type: naturel.degats ?? typeArme(h, a) })
    const perdus = blesserMonstre(p, cible, Math.max(0, degatsSelon(r, a.des + extra + rage + combo, a.mod ? modDe(h, a.genre) : 0) - malusDegats(h)), typeArme(h, a), r === 'critique', net ? [...renforts(h, a, cible, r === 'critique', melee), ...vingt] : [], h, coupPhysique(h, a), net && !melee && !carte.zone)
    if (amorceur && relayeur) {
      const pleins = [amorceur, relayeur].filter((x) => x.main.length >= MAIN_MAX)
      piocher(p, amorceur, 1)
      piocher(p, relayeur, 1)
      noter(p, { genre: 'info', auteur: h.id, cible: touchee.id, ...msg(pleins.length ? 'journal.combo.triple.plein' : 'journal.combo.triple', { c: C(h), k: K(carte), c2: C(amorceur), c3: C(relayeur), n: Math.round(combo / 3.5), ...(pleins.length && { p: `c:${pleins.map((x) => x.id).join(',')}` }) }) })
    } else if (amorceur) {
      const pleine = amorceur.main.length >= MAIN_MAX
      piocher(p, amorceur, 1)
      noter(p, { genre: 'info', auteur: h.id, cible: touchee.id, ...msg(pleine ? 'journal.combo.plein' : 'journal.combo', { c: C(h), k: K(carte), c2: C(amorceur), n: Math.round(combo / 3.5) }) })
    }
    if (a.draine && perdus && h.pv < h.pvMax) soigner(p, h, Math.max(1, Math.floor(perdus * a.draine)))
    if (naturel?.vole) h.temporaires = Math.max(h.temporaires, Math.floor(naturel.valeur))
    for (const e of naturel?.suite ?? []) poserEtat(p, cible, e, 0, undefined, false, h)
    if (naturel?.mort) frappeMortelle(p, cible, naturel, typeArme(h, a), h)
    if (lame?.acheve && debout(cible) && cible.pv <= lame.acheve.seuil && lame.acheve.contre.includes(profilDe(cible).type) && !(lame.acheve.dd && sauver(p, cible, 'sag', lame.acheve.dd, W('destruction'), true))) blesserMonstre(p, cible, cible.pv + (cible.temporaires ?? 0), 'force', true)
    if (enduit) {
      delete h.etats.enduit
      const s = enduit.epreuve
      const possibles = effetsPossibles(cible, enduit.suite ?? [])
      const evite = !!s && debout(cible) && ((possibles.length > 0 && volonte(p, cible)) || sauver(p, cible, s.carac, s.dd, W('enduite')))
      // Esquive : réussie, rien ; ratée, la moitié.
      const esquivee = !!s && esquive(cible, s.carac, !!s.moitie)
      if (s && enduit.valeur && (!evite || s.moitie)) blesserMonstre(p, cible, Math.floor(enduit.valeur * (esquivee ? (evite ? 0 : 0.5) : evite ? 0.5 : r === 'critique' ? 2 : 1)), enduit.degats!)
      if (!evite) for (const e of enduit.suite ?? []) poserEtat(p, cible, e, s?.dd ?? ddSorts(h), undefined, false, h)
    }
    if (geant) {
      delete h.etats.geant
      for (const e of geant.suite ?? []) poserEtat(p, cible, e, 0, undefined, false, h)
    }
    if (chatiment) {
      delete h.etats.chatiment
      for (const e of chatiment.suite ?? []) poserEtat(p, cible, e, ddSorts(h), chatiment.source, true, h)
    }
    // Attaques étudiées : un guerrier expérimenté apprend de ses échecs.
    if (r === 'rate' && h.classe === 'guerrier' && h.niveau >= 13) h.etats.avantage = { jusqua: p.manche }
    if (net) {
      // Proie supérieure du chasseur : la marque blesse aussi un autre ennemi, une fois par manche.
      if (h.classe === 'rodeur' && h.niveau >= 11 && marque?.auteur === h.id && !h.proie) {
        const autre = plusBlesse(p.monstres.filter((m) => present(m) && m !== cible))
        h.proie = true
        if (autre) blesserMonstre(p, autre, Math.floor(marque.valeur!), marque.degats!)
      }
      for (const e of a.surTouche ?? []) if (!dureDeja(p, cible, e)) poserEtat(p, cible, e, ddSorts(h), undefined, a.genre === 'sort', h)
      if (balayage) {
        const voisin = plusBlesse(p.monstres.filter((m) => present(m) && m.id !== cible.id && m.rang === cible.rang))
        if (voisin) blesserMonstre(p, voisin, Math.floor(balayage), a.degats, false, [], undefined, coupPhysique(h, a))
        balayage = undefined
      }
    }
    // Forme corrosive : une arme non magique qui blesse la vase au contact perd 1 point pour toucher, jusqu'à ARME_ROUILLE_MAX.
    if (net && melee && perdus > 0 && a.genre === 'arme' && profilDe(touchee).rongeArmes && !armeMagique(h)) rongerArme(p, h, touchee)
    // Frapper une créature de feu ou d'acide au contact coûte des PV, une fois par carte.
    const { epines } = profilDe(touchee)
    if (net && melee && epines && !pique) {
      pique = true
      const recus = Math.floor(epines.des * facteurDe(h, epines.degats))
      if (recus) noter(p, { genre: 'info', auteur: touchee.id, cible: h.id, ...msg('journal.contact', { c: C(h), c2: C(touchee) }) })
      blesserHeros(p, h, recus)
    }
    // Colle (Adhesive) : qui touche la mimique au corps à corps reste collé, une prise à la fois.
    const { colle } = profilDe(touchee)
    if (net && melee && colle && debout(touchee) && debout(h) && !h.etats.etreint) prendre(p, touchee, h, { genre: 'etreinte', libere: colle.dd, agrippe: true, desavLibere: true })
    // Antennes réflexes (rouilleur) : un jet d'attaque le touche, ses antennes visent l'attaquant.
    if (net && debout(touchee)) antennesReflexes(p, touchee, h)
  }
}

/** Une arme qui tue sur un 20 : la cible tombe, ou perd des PV si elle y échappe. */
function frappeMortelle(p: Partie, m: Monstre, v: NonNullable<(typeof LAMES)[string]['vingt']>, type: TypeDegats, h: Heros) {
  const { dd, seuil } = v.mort!
  if (!debout(m) || (seuil && m.pv >= seuil)) return
  if (dd ? !sauver(p, m, 'con', dd, W('volDeVie'), true) : !profilDe(m).legendaire) blesserMonstre(p, m, m.pv + (m.temporaires ?? 0), 'force', true)
  else if (v.valeur) blesserMonstre(p, m, Math.floor(v.valeur), type, true, [], h)
}

/** L'effet déjà en place dure au moins autant que le nouveau. */
function dureDeja(p: Partie, m: Monstre, e: Effet): boolean {
  // Une nouvelle amorce remplace l'ancienne, même de durée égale.
  if (e.etat === 'amorce') return false
  const actif = m.etats[e.etat]
  return !!actif && (actif.jusqua === null || (e.duree !== null && actif.jusqua >= p.manche + e.duree))
}

/** Le sort est instantané, ou son lanceur s'y concentre toujours. */
const maintenu = (h: Heros, carte: Carte) => !carte.concentration || h.concentration === carte.id

function sauvegardeDeZone(p: Partie, h: Heros, carte: Carte, cibleId: string | undefined, effort: number) {
  const s = carte.sauvegarde!
  const dd = ddSorts(h) + effort * EFFORT
  const cible = cibleId ? monstreDe(p, cibleId) : undefined
  for (const m of ciblesDeZone(p, carte, cible)) {
    // Un arbre animé tombe avec son tréant, touché juste avant par la même zone.
    if (!debout(m)) continue
    const effets = effetsPossibles(m, s.effets ?? [])
    if (s.effets && !s.des && !effets.length) {
      noter(p, { genre: 'info', cible: m.id, ...msg('journal.insensible', { c: C(m) }) })
      continue
    }
    const reussie = (effets.length > 0 && volonte(p, m)) || sauver(p, m, s.carac, dd, K(carte), estMagique(h, carte))
    const plein = Math.max(0, Math.floor(s.des) - malusDegats(h))
    // Esquive : réussie, rien ; ratée, la moitié.
    const esquivee = esquive(m, s.carac, !!s.moitie)
    blesserMonstre(p, m, esquivee ? (reussie ? 0 : Math.floor(plein / 2)) : reussie ? (s.moitie ? Math.floor(plein / 2) : 0) : plein, s.degats)
    // Une zone révèle le monstre caché.
    if (carte.zone && m.etats.invisible?.fragile) delete m.etats.invisible
    // Corrosion mentale : un sort que le monstre résiste mal retombe sur son lanceur.
    if (!reussie && estMagique(h, carte)) corroderEsprit(p, m, h)
    // La mort d'une cible peut rompre la concentration : l'effet n'a plus personne pour le maintenir.
    if (!reussie && maintenu(h, carte)) for (const e of effets) poserEtat(p, m, e, dd, carte.concentration ? h.id : undefined, estMagique(h, carte), h)
  }
}

/** Effets d'une carte sur les ennemis : à l'impact, puis à chaque manche pour un sort qui se répète. */
function frapper(p: Partie, h: Heros, carte: Carte, cible: string | undefined, effort: number) {
  if (carte.attaque) attaquer(p, h, carte, cible!, effort)
  if (carte.sauvegarde) sauvegardeDeZone(p, h, carte, cible, effort)
  if (carte.auto && carte.zone) for (const m of ciblesDeZone(p, carte, cible ? monstreDe(p, cible) : undefined)) {
    if (!debout(m)) continue
    blesserMonstre(p, m, Math.floor(carte.auto.des), carte.auto.degats)
    if (m.etats.invisible?.fragile) delete m.etats.invisible
  } else if (carte.auto) {
    const m = monstreDe(p, cible!)!
    // Carapace réfléchissante : Projectile magique.
    if (carte.id === 'projectile' && carapace(p, h, carte, m)) return
    if (carte.special === 'mot-mortel' && m.pv <= MOT_MORTEL) blesserMonstre(p, m, m.pv + (m.temporaires ?? 0), 'force', true)
    else blesserMonstre(p, m, Math.floor(carte.auto.des), carte.auto.degats)
  }
  if (carte.impose) for (const m of ciblesDeZone(p, carte, cible ? monstreDe(p, cible) : undefined)) {
    if (maintenu(h, carte)) for (const e of carte.impose) poserEtat(p, m, e, ddSorts(h), carte.concentration ? h.id : undefined, true, h)
  }
}

/** PV que la carte rend à chaque héros soigné, ou réserve à répartir. */
function pvRendus(h: Heros, { soin }: Carte): number {
  if (!soin) return 0
  return Math.max(1, Math.floor(soin.des + { niveau: h.niveau, mod: modDe(h, 'sort'), imposition: Math.floor(h.niveau * 2.5), reserve: h.niveau * 5, maitrise: maitriseDe(h), rien: 0 }[soin.plus]))
}

/** Héros que la Préservation de la vie peut encore soigner. */
const entame = (x: Heros) => !x.mort && x.pv < Math.floor(x.pvMax / 2)

function jouer(p: Partie, h: Heros, carte: Carte, cible: string | undefined, effort: number) {
  if (carte.concentration && !enMaintien(h, carte)) {
    finConcentration(p, h)
    h.concentration = carte.id
    h.concentrationRang = cible ? monstreDe(p, cible)?.rang : undefined
  }
  if (!carte.attaque) noter(p, { genre: 'info', auteur: h.id, cible, ...msg('journal.joue', { c: C(h), k: K(carte) }) })
  frapper(p, h, carte, cible, effort)
  if (carte.sauvegarde && !carte.dd) delete h.etats.intensifie
  if (profiteDeSurcharge(carte)) delete h.etats.surcharge
  // Châtiment protecteur du paladin.
  if (h.classe === 'paladin' && h.niveau >= 15 && carte.effets?.some((e) => e.etat === 'chatiment')) for (const x of p.heros.filter(debout)) poserEtat(p, x, { etat: 'abri', duree: 0 }, 0)
  if (carte.repete && !carte.concentration) h.presences = [...h.presences.filter((x) => x.carte !== carte.id && !(carte.appel && CARTES[x.carte].appel)), { carte: carte.id, niveau: 0 }]
  // Attaquer met fin à l'invisibilité et au sanctuaire.
  if (carte.attaque || carte.sauvegarde || carte.auto || carte.impose) for (const e of Object.keys(h.etats) as Etat[]) {
    const etat = h.etats[e]!
    if (!etat.fragile) continue
    delete h.etats[e]
    const lanceur = etat.source && CARTES[herosDe(p, etat.source)?.concentration ?? '']?.effets?.some((x) => x.etat === e) ? herosDe(p, etat.source)! : null
    if (lanceur) finConcentration(p, lanceur)
  }
  if (carte.purge) {
    const traite = carte.cible === 'soi' ? h : herosDe(p, cible!)!
    const { etats } = traite
    for (const e of carte.purge) delete etats[e]
    // Une malédiction levée guérit aussi la lycanthropie.
    if (carte.purge.includes('maudit')) delete traite.lycanthropie
    // Guéri du poison ou de la malédiction qui bloquait ses soins, le héros peut de nouveau être soigné.
    if (etats.sansSoin?.lie && !etats[etats.sansSoin.lie]) delete etats.sansSoin
  }
  if (carte.soin?.temporaire) {
    h.temporaires = Math.max(h.temporaires, pvRendus(h, carte) + soutenir(p, h, carte))
    noter(p, { genre: 'info', cible: h.id, ...msg('journal.temporaires.a', { c: C(h), n: h.temporaires }) })
  } else if (carte.soin?.partage) {
    let reserve = pvRendus(h, carte)
    for (const x of p.heros.filter(entame).sort((a, b) => a.pv / a.pvMax - b.pv / b.pvMax)) {
      const part = Math.min(reserve, Math.floor(x.pvMax / 2) - x.pv)
      if (part > 0) soigner(p, x, part)
      reserve -= part
    }
  } else if (carte.soin) {
    if (carte.soin.max) for (const x of p.heros) if (!x.mort) {
      const gain = Math.max(0, Math.floor(carte.soin.des) - (x.aide ?? 0))
      x.pvMax += gain
      x.aide = (x.aide ?? 0) + gain
    }
    const soignes = carte.soin.plusBlesse ? p.heros.filter((x) => !x.mort && x.pv < x.pvMax).sort((a, b) => a.pv / a.pvMax - b.pv / b.pvMax).slice(0, 1) : carte.soin.tous ? p.heros.filter((x) => !x.mort && x.pv < x.pvMax) : [carte.cible === 'soi' ? h : herosDe(p, cible!)!]
    const soutien = soutenir(p, h, carte)
    for (const x of soignes) soigner(p, x, pvRendus(h, carte) + soutien)
    if (carte.retour && debout(h) && h.pv < h.pvMax && soignes.some((x) => x !== h)) soigner(p, h, carte.retour)
  }
  if (carte.effets) for (const x of carte.effetsTous ? p.heros.filter(debout) : [carte.cible === 'soi' ? h : herosDe(p, cible!)!]) {
    for (const e of carte.effets) poserEtat(p, x, e, 0, carte.concentration ? h.id : undefined, false, h)
  }
  if (carte.effetSoi) for (const e of carte.effetSoi) poserEtat(p, h, e, 0, undefined, false, h)
  if (carte.resiste) h.resistances = [...new Set([...h.resistances, ...carte.resiste])]
  if (carte.force) h.mods.for = Math.max(h.mods.for, carte.force)
  switch (carte.special) {
    case 'fougue': h.action = true; h.sournoise = false; break
    case 'arret-temps': h.action = h.bonus = true; piocher(p, h, 3); break
    case 'pas-brumeux': h.rang = h.rang === 'avant' ? 'arriere' : 'avant'; declencherPiege(p, h); poursuivre(p, h); break
    case 'ranimer': Object.assign(herosDe(p, cible!)!, { mort: false, pv: Math.min(1, herosDe(p, cible!)!.pvMax), succes: 0, echecs: 0, action: true, bonus: true, mouvement: true }); break
    case 'stabiliser': Object.assign(herosDe(p, cible!)!, { succes: 3, echecs: 0 }); break
    case 'chance': poserEtat(p, h, { etat: 'chance', duree: 0 }, 0); break
    case 'aura': for (const x of p.heros.filter(debout)) poserEtat(p, x, { etat: 'aura', duree: null }, 0, h.id); break
    case 'recharge': h.emplacements[emplacementARendre(h, carte)]++; piocher(p, h, 1); break
    case 'visee': h.mouvement = false; poserEtat(p, h, { etat: 'avantage', duree: 0 }, 0); break
    case 'cacher': poserEtat(p, h, { etat: 'avantage', duree: 0 }, 0); poserEtat(p, h, { etat: 'esquive', duree: 0 }, 0); break
    case 'foulee': h.rang = h.rang === 'avant' ? 'arriere' : 'avant'; declencherPiege(p, h); poursuivre(p, h); piocher(p, h, 1); break
    case 'benediction': for (const x of p.heros.filter(debout)) poserEtat(p, x, { etat: 'beni', duree: null }, 0, h.id); break
    case 'defi': {
      const m = monstreDe(p, cible!)!
      if (m.intention) m.intention.cible = h.id
      noter(p, { genre: 'etat', auteur: h.id, cible: m.id, ...msg('journal.tourne', { c: C(m), c2: C(h) }) })
    }
  }
}

// ---------- Tour des monstres ----------

const auSort = <T>(p: Partie, l: T[]): T => l[Math.floor(alea(p) * l.length)]

/** L'attaque ne porte que sur les héros à portée de mêlée. */
export const auContact = (a: AttaqueMonstre) => a.type === 'melee' || !!a.proche

/** Monstre que ses alliés soigneraient : le plus entamé, s'il a perdu un tiers de ses PV. */
const aSoigner = (p: Partie) => p.monstres.filter((m) => present(m) && m.pv <= m.pvMax * 0.67).sort((a, b) => a.pv / a.pvMax - b.pv / b.pvMax)[0] as Monstre | undefined

/** Plus d'usage de ce sort ce combat : les sorts d'une même réserve comptent ensemble. */
const sansUsage = (m: Monstre, a: AttaqueMonstre, i: number): boolean =>
  !!a.fois && (a.reserve ? attaquesDe(m).reduce((t, x, j) => t + (x.reserve === a.reserve ? (m.usages[j] ?? 0) : 0), 0) : (m.usages[i] ?? 0)) >= a.fois

/** L'attaque est disponible, et servirait à quelque chose. */
function utile(p: Partie, m: Monstre, a: AttaqueMonstre, i: number, apres?: AttaqueMonstre): boolean {
  if (a.ensuite || m.epuisees.includes(i) || sansUsage(m, a, i) || (a.magie && m.etats.silence)) return false
  // Bénédiction et Pas brumeux se jouent en action bonus au début du tour (`jouerBonus`), jamais comme attaque principale.
  if (a.actionBonus || a.soutien || a.rang) return false
  if (a.zone) return zoneUtile(p, m)
  // Antennes : elles suivent la morsure et servent contre tout héros au contact ; sans métal à ronger, l'antenne se perd (le journal le dit).
  if (a.antennes) return visables(p, true).length > 0
  // Possession : un héros au contact qui ne l'a pas repoussée, et un autre héros debout que son corps pourra frapper.
  if (a.possession) return !possedesPar(p, m).length && ciblesDe(p, m, a).some((h) => autreHerosDebout(p, h))
  if (a.protege || a.leve || a.dissipe) return protectionUtile(p, m, a)
  if (a.type === 'soutien') return !!aSoigner(p)
  // Avaler ou rouer de coups ne vaut que contre un héros déjà tenu ; un monstre n'avale qu'un héros à la fois.
  if (a.type === 'melee' && a.prise?.genre === 'etreinte' && avalesPar(p, m).length && attaquesDe(m).some((x) => x.prise?.sansMorsure)) return false
  if (a.prise?.unSeul && tenusPar(p, m).length) return false
  // Le coup qui précède peut justement agripper le héros que ce coup-ci va frapper.
  if (a.siEntrave && !ciblesDe(p, m, a).length && !apres?.prise) return false
  if (a.tenu && ((!ciblesDe(p, m, a).length && !apres?.prise) || (a.prise?.genre === 'avalement' && avalesPar(p, m).length))) return false
  // Un effet sans dégâts ne se répète pas sur ceux qui le subissent déjà.
  if (a.surTouche && a.des + a.plus <= 0) return visables(p, auContact(a)).some((h) => !h.etats[a.surTouche!.etat])
  if (a.prise && a.prise.genre !== 'avalement' && a.des + a.plus <= 0) return visables(p, auContact(a)).some((h) => !h.etats[ETAT_PRISE[a.prise!.genre]])
  return true
}

/** Un monstre blessé de plus d'un tiers : le sort de protection le vise. */
const blesseAuTiers = (x: Monstre) => x.pv <= x.pvMax * 0.67

/** Effets de sort qu'une Dissipation de la magie peut retirer à un héros (les états de classe et d'équipement n'en sont pas). */
const EFFETS_DE_SORT: Etat[] = ['beni', 'foi', 'armure', 'hate', 'vol', 'mirage', 'sanctuaire', 'invisible', 'heroisme', 'espoir', 'resistance', 'isole', 'lien', 'sursis', 'libre', 'globe', 'antimagie', 'esprit', 'rempart', 'armeMagique', 'epines', 'peau', 'auraVie']

/** Héros debout et effet de sort à lui retirer : le plus récent du premier héros qui en porte un. */
function aDissiper(p: Partie): { h: Heros; etat: Etat } | undefined {
  for (const h of p.heros.filter(debout)) {
    const etat = (Object.keys(h.etats) as Etat[]).filter((e) => EFFETS_DE_SORT.includes(e)).pop()
    if (etat) return { h, etat }
  }
  return undefined
}

/** Monstre que Sanctuaire protège : l'allié debout le plus blessé qui n'est pas déjà protégé, s'il en reste un autre visable. */
function aProteger(p: Partie): Monstre | undefined {
  const exposes = p.monstres.filter((x) => present(x) && !x.etats.sanctuaire)
  return exposes.length < 2 ? undefined : exposes.filter(blesseAuTiers).sort((a, b) => a.pv / a.pvMax - b.pv / b.pvMax)[0]
}

/** Monstres (le lanceur d'abord) qui portent un état que ce sort lève : un seul, ou tous pour Calme des émotions. */
function aLever(p: Partie, m: Monstre, a: AttaqueMonstre): Monstre[] {
  const portent = [m, ...p.monstres.filter((x) => x !== m && present(x))].filter((x) => debout(x) && a.leve!.etats.some((e) => x.etats[e]))
  return a.leve!.tous ? portent : portent.slice(0, 1)
}

/** Un héros a une carte qui attaque l'esprit : dégâts psychiques, charme ou domination. */
const visentEsprit = (p: Partie) => p.heros.some((h) => [...h.main, ...h.pioche, ...h.defausse].some((c) => {
  const k = CARTES[c.carte]
  const effets = [...(k.sauvegarde?.effets ?? []), ...(k.impose ?? []), ...(k.attaque?.surTouche ?? [])]
  return k.attaque?.degats === 'psychique' || (k.sauvegarde?.degats === 'psychique' && k.sauvegarde.des > 0) || effets.some((e) => e.etat === 'fascine' || e.comme === 'fascine' || e.etat === 'domine')
}))

/** Le sort de protection du monstre sert à quelque chose : une cible, un état à lever, un effet à retirer. */
function protectionUtile(p: Partie, m: Monstre, a: AttaqueMonstre): boolean {
  if (a.dissipe) return !!aDissiper(p)
  if (a.leve) return aLever(p, m, a).length > 0
  if (a.protege === 'sanctuaire') return !!aProteger(p)
  if (a.protege === 'mirage') return !m.etats.mirage && m.pv < m.pvMax && p.heros.some(debout)
  return !m.etats.esprit && visentEsprit(p)
}

/** Un monstre qui attaque ne reste pas à l'abri de son sanctuaire (ni invisible, si c'était par un sort fragile). */
function rompreFragiles(m: Monstre, p?: Partie) {
  const cache = !!m.etats.invisible
  for (const e of Object.keys(m.etats) as Etat[]) if (m.etats[e]!.fragile) delete m.etats[e]
  // Disparition : l'invisibilité tombe avec l'attaque, la concentration aussi.
  if (m.concentre === 'disparition') {
    delete m.concentre
    // Une zone l'a peut-être déjà révélé.
    if (p && cache) noter(p, { genre: 'info', auteur: m.id, ...msg('journal.disparition.fin', { c: C(m) }) })
  }
}

/** Le monstre lance son sort de protection : les états sont posés ou levés, le journal nomme le lanceur et le sort. */
function lancerProtection(p: Partie, m: Monstre, a: AttaqueMonstre) {
  if (a.dissipe) {
    const x = aDissiper(p)
    if (!x) return
    noter(p, { genre: 'info', auteur: m.id, cible: x.h.id, ...msg('journal.dissipe', { c: C(m), a: A(m, a), c2: C(x.h), e: E(x.h, x.etat) }) })
    delete x.h.etats[x.etat]
    return
  }
  if (a.leve) {
    for (const x of aLever(p, m, a)) {
      const etats = a.leve.etats.filter((e) => x.etats[e])
      noter(p, { genre: 'info', auteur: m.id, cible: x.id, ...msg('journal.leve', { c: C(m), a: A(m, a), c2: C(x), e: etats.map((e) => E(x, e)).join(', ') }) })
      for (const e of etats) delete x.etats[e]
    }
    return
  }
  const x = a.protege === 'sanctuaire' ? aProteger(p) : m
  if (!x) return
  noter(p, { genre: 'info', auteur: m.id, cible: x.id, ...msg('journal.protege.monstre', { c: C(m), a: A(m, a), c2: C(x) }) })
  const etat: Etat = a.protege === 'sanctuaire' ? 'sanctuaire' : a.protege === 'mirage' ? 'mirage' : 'esprit'
  poserEtat(p, x, { etat, duree: null, ...(etat === 'sanctuaire' && { fragile: true }), ...(etat === 'mirage' && { valeur: 3 }) }, 0)
}

/** Une zone de ténèbres ou de nuage a un sens : aucune autre n'est active, le monstre ne se concentre pas déjà sur un autre sort, et il n'est pas seul à y perdre la vue (sauf vision lucide). */
function zoneUtile(p: Partie, m: Monstre): boolean {
  if (p.voile && voileSur(p, p.voile.rang)) return false
  if (m.concentre) return false
  if (!p.heros.some(debout)) return false
  const voitTout = attaquesDe(m).some((a) => a.zone && a.voitTout)
  // Les monstres de son rang qui frapperaient moins bien dans le noir : au plus un (lui), sauf s'il voit à travers.
  return voitTout || p.monstres.filter((x) => present(x) && x.rang === m.rang && attaquesDe(x).some((a) => a.type !== 'soutien' && a.des + a.plus > 0)).length <= 1
}

/** Le monstre ne bougerait pas : entravé, à terre, ou tenu à distance. */
const cloue = (m: Monstre) => entrave(m) || !!m.etats.aTerre || !!m.etats.souleve

/** Danger pour un monstre : une zone dangereuse sur son rang, ou un tireur à l'avant que d'autres monstres peuvent couvrir. */
function enDanger(p: Partie, m: Monstre): boolean {
  const autre: Rang = m.rang === 'avant' ? 'arriere' : 'avant'
  if (zoneDe(p, m) && !zoneDe(p, { camp: 'monstres', rang: autre })) return true
  const sansContact = !attaquesDe(m).some((a) => auContact(a) && a.des + a.plus > 0)
  return m.rang === 'avant' && (sansContact || blesse(m)) && p.monstres.some((x) => x !== m && present(x) && x.rang === 'avant')
}

/** Un monstre arrive sur un rang qui cache une fosse : il perd 2d6 PV, une seule fois. */
function piegeMonstre(p: Partie, m: Monstre) {
  if (!debout(m) || terrainDe(p).piegeMonstres !== m.rang) return
  delete p.terrain!.piegeMonstres
  const jet = Array.from({ length: PIEGE.des }, () => Math.floor(alea(p) * PIEGE.faces) + 1).reduce((a, b) => a + b, 0)
  noter(p, { genre: 'info', cible: m.id, ...msg('journal.piege.monstre', { c: C(m) }) })
  blesserMonstre(p, m, jet, PIEGE.degats)
}

/** Pose la zone de ténèbres ou de nuage sur le rang du monstre, pour deux manches, tant qu'il s'y concentre. */
function lancerVoile(p: Partie, m: Monstre, a: AttaqueMonstre) {
  finConcentrationMonstre(p, m, false)
  // Une seule zone à la fois : celle d'un autre monstre, annoncée avant, tombe avec sa concentration.
  const ancien = p.voile && monstreDe(p, p.voile.source)
  if (ancien) finConcentrationMonstre(p, ancien, false)
  delete p.voile
  m.concentre = 'voile'
  p.voile = { rang: m.rang, jusqua: p.manche + 1, source: m.id, nom: a.nom, ...(a.voitTout && { voitTout: true as const }) }
  noter(p, { genre: 'etat', auteur: m.id, ...msg('journal.voile', { c: C(m), a: A(m, a), r: R(m.rang) }) })
}

/**
 * Sorts en action bonus, au début du tour du monstre : un seul par tour, sans coûter une attaque.
 * Bénédiction (aucun allié n'est béni), Pas brumeux (en danger), zone en action bonus (le drider).
 * Sanctuaire attend la fin de la manche (`fin`), une fois les coups donnés : sinon l'allié protégé le perdrait en attaquant aussitôt.
 */
function jouerBonus(p: Partie, m: Monstre, fin = false): boolean {
  if (!debout(m) || agitPas(m) || m.arrivee === p.manche || m.etats.silence || m.bonusManche === p.manche) return false
  const attaques = attaquesDe(m)
  for (const [i, a] of attaques.entries()) {
    if (!a.actionBonus || m.epuisees.includes(i) || sansUsage(m, a, i) || (a.protege === 'sanctuaire') !== fin) continue
    if (a.soutien) {
      if (m.concentre || p.monstres.some((x) => present(x) && x.etats.beni)) continue
      const allies = [m, ...p.monstres.filter((x) => x !== m && present(x)).sort((x, y) => Number(y.rang === 'avant') - Number(x.rang === 'avant'))].slice(0, 3)
      m.usages[i] = (m.usages[i] ?? 0) + 1
      m.concentre = 'beni'
      for (const x of allies) poserEtat(p, x, { etat: 'beni', duree: null }, 0, m.id)
      noter(p, { genre: 'etat', auteur: m.id, ...msg('journal.beni', { c: C(m), a: A(m, a), c2: `c:${allies.map((x) => x.id).join(',')}` }) })
      m.bonusManche = p.manche
      return true
    }
    if (a.rang) {
      if (cloue(m) || !enDanger(p, m)) continue
      const vers: Rang = m.rang === 'avant' ? 'arriere' : 'avant'
      // Un monstre ne saute pas sur une fosse qu'il connaît ni sur un rang aussi dangereux.
      if (terrainDe(p).piegeMonstres === vers || (zoneDe(p, m) && zoneDe(p, { camp: 'monstres', rang: vers }))) continue
      m.usages[i] = (m.usages[i] ?? 0) + 1
      noter(p, { genre: 'info', auteur: m.id, ...msg('journal.sort.bonus', { c: C(m), a: A(m, a) }) })
      m.rang = vers
      // Un nouveau rang, un nouvel élan.
      delete m.elanPris
      noter(p, { genre: 'info', auteur: m.id, ...msg(vers === 'avant' ? 'journal.passe.avant' : 'journal.passe.arriere', { c: C(m) }) })
      piegeMonstre(p, m)
      m.bonusManche = p.manche
      return true
    }
    if (a.protege || a.leve || a.dissipe) {
      if (!protectionUtile(p, m, a)) continue
      m.usages[i] = (m.usages[i] ?? 0) + 1
      if (a.recharge) m.epuisees.push(i)
      lancerProtection(p, m, a)
      m.bonusManche = p.manche
      return true
    }
    if (a.zone) {
      if (!zoneUtile(p, m)) continue
      m.usages[i] = (m.usages[i] ?? 0) + 1
      if (a.recharge) m.epuisees.push(i)
      lancerVoile(p, m, a)
      m.bonusManche = p.manche
      return true
    }
    // Charme (le vampire) : un héros visable qui n'est pas déjà charmé, sauvegarde puis charme, sans coûter l'attaque du monstre.
    if (a.surTouche?.charme) {
      const cibles = visables(p, false).filter((h) => !h.etats[a.surTouche!.etat])
      if (!cibles.length) continue
      m.usages[i] = (m.usages[i] ?? 0) + 1
      if (a.recharge) m.epuisees.push(i)
      noter(p, { genre: 'info', auteur: m.id, ...msg('journal.sort.bonus', { c: C(m), a: A(m, a) }) })
      subir(p, m, auSort(p, cibles), a, 0)
      m.bonusManche = p.manche
      return true
    }
  }
  return false
}

/** État que pose une prise sur un héros. */
const ETAT_PRISE = { etreinte: 'etreint', avalement: 'avale', durable: 'ronge' } as const

/** Pouvoir qui suivrait cette attaque dans la même manche : le premier de `puis` qui est disponible. Aucun si tous sont épuisés. */
export function suiteDe(p: Partie, m: Monstre, a: AttaqueMonstre): number | undefined {
  const attaques = attaquesDe(m)
  return a.puis?.find((i) => { if (!attaques[i]) return false; const { ensuite: _, ...pouvoir } = attaques[i]; return utile(p, m, pouvoir, i, a) })
}

/** Début de manche d'un monstre : ses attaques se rechargent, l'ancienne intention s'efface. Faux s'il vient d'arriver. */
function preparer(p: Partie, m: Monstre): boolean {
  if (m.arrivee === p.manche) return false
  const attaques = attaquesDe(m)
  m.epuisees = m.epuisees.filter((i) => alea(p) >= (attaques[i].recharge ?? 1))
  // Déviation de projectile : elle revient sur un 5 ou un 6, comme une attaque à recharge.
  const detourne = profilDe(m).detourne
  if (m.detourneEpuisee && detourne && alea(p) < detourne.recharge) delete m.detourneEpuisee
  // Cri de guerre : même recharge.
  const cri = profilDe(m).cri
  if (m.criEpuise && cri && alea(p) < cri.recharge) delete m.criEpuise
  delete m.touche
  m.intention = null
  return true
}

/** Attaques que le monstre peut annoncer, avec les héros qu'elles peuvent viser (aucun pour un soutien). Une seule règle, pour l'ordinateur comme pour le meneur. */
export function choixDuMeneur(p: Partie, m: Monstre): { attaque: number; cibles: string[] }[] {
  const attaques = attaquesDe(m)
  return attaques.flatMap((a, attaque) => (utile(p, m, a, attaque) ? [{ attaque, cibles: a.type === 'soutien' ? [] : ciblesDe(p, m, a).map((h) => h.id) }] : []))
}

function annoncer(p: Partie, m: Monstre) {
  if (preparer(p, m)) choisirPourLui(p, m)
}

/** Choix de l'ordinateur, au hasard de la graine. */
function choisirPourLui(p: Partie, m: Monstre) {
  const attaques = attaquesDe(m)
  let choix = attaques.flatMap((a, i) => (utile(p, m, a, i) ? Array<number>(a.poids).fill(i) : []))
  // Abrité derrière les siens, un tireur ne va pas à la mêlée.
  if (m.rang === 'arriere' && p.monstres.some((x) => present(x) && x.rang === 'avant') && choix.some((i) => !auContact(attaques[i]))) choix = choix.filter((i) => !auContact(attaques[i]))
  // Un élan suivi d'un autre coup (l'allosaure) : il charge tant que l'élan est là, puis revient à son meilleur coup.
  const suivis = choix.filter((i) => attaques[i].si?.some((s) => s.suite !== undefined))
  if (suivis.length) {
    const charge = suivis.filter((i) => aElan(m, attaques[i]))
    choix = charge.length ? charge : choix.filter((i) => !suivis.includes(i))
  }
  if (!choix.length) return
  const attaque = auSort(p, choix)
  const { surTouche, des, plus } = attaques[attaque]
  const { prise } = attaques[attaque]
  const cibles = ciblesDe(p, m, attaques[attaque])
  if (!cibles.length) return
  const neuves = des + plus <= 0 && (surTouche || prise?.genre === 'etreinte') ? cibles.filter((h) => !h.etats[surTouche?.etat ?? 'etreint']) : []
  m.intention = { attaque, cible: auSort(p, neuves.length ? neuves : cibles).id }
}

const SURNATURELS = ['aberration', 'celeste', 'elementaire', 'fee', 'fielon', 'mort-vivant']

function contexteMonstre(p: Partie, m: Monstre, a: AttaqueMonstre, h: Heros) {
  const melee = a.type === 'melee'
  const { pour, contre } = contexteCommun(m, h, melee, p.heros.some((x) => debout(x) && x.rang === 'avant'))
  if (profilDe(m).trait === 'meute' && p.monstres.some((x) => x !== m && debout(x) && x.rang === 'avant' && !agitPas(x))) pour.push('meute')
  if (h.etats.rempart && SURNATURELS.includes(profilDe(m).type)) contre.push('protection')
  if (autoriteSur(p, m)) pour.push('aura d’autorité')
  if (m.criActif) pour.push('cri de guerre')
  if (m.aversion !== undefined) contre.push('aversion au feu')
  // « Advantage if the target is Grappled » : un héros agrippé sans être entravé (la colle de la mimique).
  if (h.etats.etreint?.agrippe && !entrave(h) && a.si?.some((s) => s.quand === 'cibleEntravee')) pour.push('cible agrippée')
  // Dans le voile, le monstre voit mal lui aussi, sauf s'il voit à travers (vision lucide du glabrezu).
  const voile = voileSur(p, m.rang)
  if (voile && !(voile.voitTout && voile.source === m.id)) contre.push('attaquant dans le voile')
  const { fureur: sang } = profilDe(m)
  if (sang === 'soi' ? m.pv <= m.pvMax / 2 : sang === 'cible' && h.pv < h.pvMax) pour.push('fureur')
  if (h.etats.temeraire) pour.push('cible téméraire')
  if (possede(h, 'cloak-of-displacement') && !h.blesse) contre.push('image décalée')
  if (possede(h, 'ring-of-elemental-command') && profilDe(m).type === 'elementaire') contre.push('maîtrise élémentaire')
  // Défense contre les attaques multiples du chasseur.
  if (h.classe === 'rodeur' && h.niveau >= 7 && m.touche === h.id) contre.push('déjà paré')
  // Insaisissable : personne n'a l'avantage contre un roublard de niveau 18.
  if (h.classe === 'roublard' && h.niveau >= 18) pour.length = 0
  return { mode: modeDe(pour, contre), pour, contre }
}

/** Avantage ou désavantage actuel d'un monstre contre sa cible annoncée. */
export function modeIntention(p: Partie, m: Monstre): Mode {
  const h = m.intention && herosDe(p, m.intention.cible)
  const a = m.intention && attaquesDe(m)[m.intention.attaque]
  return h && a && (a.type === 'melee' || a.type === 'distance') ? contexteMonstre(p, m, a, h).mode : 0
}

/** Avantage ou désavantage d'une attaque du monstre contre un héros donné (0 pour un sort ou un soutien). */
export function modeContre(p: Partie, m: Monstre, attaque: number, cible: string): Mode {
  const h = herosDe(p, cible)
  const a = attaquesDe(m)[attaque]
  return h && a && (a.type === 'melee' || a.type === 'distance') ? contexteMonstre(p, m, a, h).mode : 0
}

/** Cible que le monstre frappera vraiment, si la cible annoncée n'est plus atteignable. */
export function cibleReelle(p: Partie, m: Monstre): Heros | undefined {
  if (!m.intention) return undefined
  const a = attaquesDe(m)[m.intention.attaque]
  const possibles = ciblesDe(p, m, a)
  return possibles.find((h) => h.id === m.intention!.cible) ?? possibles[0]
}

function finTourMonstre(p: Partie, m: Monstre, aAttaque = true) {
  if (!debout(m)) return
  delete m.etats.aTerre
  if (m.aversion !== undefined && m.aversion <= p.manche) delete m.aversion
  for (const e of Object.keys(m.etats) as Etat[]) {
    const s = m.etats[e]!.sauvegarde
    if (s && sauver(p, m, s.carac, s.dd, E(m, e), s.magie)) delete m.etats[e]
  }
  // Dégâts qui durent à la fin du tour de ce monstre (le crapaud, la grenouille).
  degatsQuiDurent(p, 'fin', m)
  // Se cacher suit une attaque : un monstre égaré, ralenti, soulevé, dominé, sans sort (silence) ou qui soigne n'attaque pas.
  if (aAttaque) seCacher(p, m)
  repousserTetes(p, m)
  tourDePossession(p, m)
}

/** Fuite agile : après son attaque, le monstre tente de se cacher (action bonus : elle ne coûte aucun coup). Réussi, il est invisible jusqu'à son prochain coup. */
function seCacher(p: Partie, m: Monstre) {
  const cache = profilDe(m).cache
  if (!cache || !debout(m) || agitPas(m) || m.etats.invisible) return
  // Discrétion de l'ombre : seulement dans les ténèbres (un rang voilé).
  if (cache.tenebres && !voileSur(p, m.rang)) return
  const t = tirer(p, 'monstres')
  const total = t.gardee + cache.bonus
  const reussie = total >= cache.dd
  if (reussie) m.etats.invisible = { jusqua: null, fragile: true }
  noter(p, { genre: reussie ? 'etat' : 'info', auteur: m.id, cible: m.id, ...msg(reussie ? 'journal.cache' : 'journal.cache.rate', { c: C(m) }), destin: { ...t, bonus: cache.bonus, total, contre: cache.dd, camp: 'monstres' } })
}

/** Part des dégâts d'une énergie que le héros subit. */
const facteurDe = (h: Heros, type?: TypeDegats) => (!type ? 1 : type === 'psychique' && h.etats.esprit ? 0 : h.equipement.immunise.includes(type) ? 0 : h.resistances.includes(type) ? 0.5 : 1)

/** Dégâts d'un coup, une fois passées les protections du héros. */
function degatsMonstre(m: Monstre, h: Heros, a: AttaqueMonstre, r: Resultat, avantage: boolean, elan = false) {
  const n = Math.max(0, degatsSelon(r, a.des + (avantage ? (a.siAvantage ?? 0) : 0) + conditionsDuCoup(h, a, elan).des, a.plus) - Math.floor(m.etats.affaibli?.valeur ?? 0) - (h.etats.peau?.degats ? 0 : h.etats.peau?.valeur ?? 0))
  // La part élémentaire du coup, puis ce que chaque protection divise par deux.
  const fois = r === 'critique' ? 2 : r === 'effleure' ? 0.5 : 1
  const element = !a.element ? 0 : Math.min(n, (a.element.des ?? Infinity) * fois)
  // L'Armure d'invulnérabilité n'arrête que la part physique.
  const coup = h.etats.peau?.degats === 'arme' ? 0 : n - element
  const pare = h.etats.resistance || h.etats.rage || h.resistances.includes('arme') || (a.type === 'distance' && possede(h, 'shield-of-missile-attraction'))
  return Math.floor((pare ? coup / 2 : coup) + element * facteurDe(h, a.element?.degats))
}

function optionsReaction(p: Partie, m: Monstre, a: AttaqueMonstre, cible: Heros, naturel: number, total: number, resultat: Resultat, degats: number): Attente['options'] {
  if (degats <= 0) return []
  return p.heros.filter((h) => debout(h) && h.reaction).flatMap((h) =>
    h.main.filter((c) => {
      const carte = CARTES[c.carte]
      const r = carte.reaction
      if (r?.contresort) return false
      if (h.etats.antimagie && estMagique(h, carte)) return false
      if (r?.contre && r.contre !== a.type) return false
      if (r?.riposte && degats >= h.pv + h.temporaires) return false
      // Une riposte à l'arme demande un attaquant au contact.
      if (r?.riposte === 'arme' && (a.type !== 'melee' || !ciblesPossibles(p, h, baseDe(h)).includes(m.id))) return false
      if (!r || (r.pour !== 'tous' && (r.pour === 'soi') !== (h.id === cible.id)) || emplacementUtilise(h, carte) === null) return false
      // Une carte de CA n'est proposée que si elle change l'issue.
      return !r.ca || resultatPour(naturel, total, caContre(p, cible, a.type === 'distance') + (carteDe(h, carte).reaction!.ca as number)) !== resultat
    }).map((c) => ({ heros: h.id, uid: c.uid })),
  )
}

function conclureCoup(p: Partie, x: Attente) {
  const m = monstreDe(p, x.coup.monstre)!
  const h = herosDe(p, x.cible)!
  const a = attaqueDuCoup(m, x.coup)
  const touche = x.resultat === 'touche' || x.resultat === 'critique'
  const etaitBlesse = blesse(h)
  const subis = blesserHeros(p, h, x.degats)
  if (!x.coup.opportunite && touche) m.touche = h.id
  if (touche && (x.degats > 0 || a.prise)) {
    infliger(p, h, a, m, subis)
    // Élan : le héros touché tombe à terre.
    if (x.elan && conditionsDuCoup(h, a, true).chute && debout(h)) poserEtat(p, h, { etat: 'aTerre', duree: null }, 0)
  }
  if (h.etats.epines && a.type === 'melee' && x.degats > 0) blesserMonstre(p, m, Math.floor(h.etats.epines.valeur!), h.etats.epines.degats!)
  if (verifierFin(p)) return
  // Déchaînement : un coup de plus sur un héros qui était déjà blessé, une fois par combat.
  const deplus = !!a.dechainement && !m.dechaine && touche && x.degats > 0 && etaitBlesse && debout(m) && !x.coup.deplus && !x.coup.opportunite && !x.coup.legendaire
  if (deplus) {
    m.dechaine = true
    noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.dechaine', { c: C(m), c2: C(h) }) })
    p.file.unshift({ ...x.coup, premier: false, dernier: x.coup.dernier, deplus: true })
  }
  // Élan (l'allosaure) : la griffe qui jette le héros à terre est suivie d'une morsure contre lui, dans le même tour.
  const suiteElan = !deplus && x.elan && touche && x.degats > 0 && debout(h) && debout(m) && !x.coup.opportunite && !x.coup.legendaire ? conditionsDuCoup(h, a, true).suite : undefined
  const mord = suiteElan !== undefined && !!attaquesDe(m)[suiteElan]
  if (mord) p.file.unshift({ monstre: m.id, attaque: suiteElan!, cible: h.id, premier: false, dernier: x.coup.dernier, opportunite: false, suite: true })
  if (x.coup.dernier && !x.coup.opportunite && !deplus && !mord) finTourMonstre(p, m)
}

/** Le monstre tient, avale ou ronge le héros (voir `PriseMonstre`). */
function prendre(p: Partie, m: Monstre, h: Heros, x: PriseMonstre) {
  const duree = {
    ...(x.durables && { durables: x.durables }), ...(x.quand && { quand: x.quand }), ...(x.unTour && { unTour: x.unTour }), ...(x.finSoin && { finSoin: x.finSoin }),
  }
  if (h.etats[ETAT_PRISE[x.genre]] || (x.genre === 'avalement' && avalesPar(p, m).length)) return
  // Une attaque dont la phrase porte son propre jet (la morsure du fiélon des fosses) : une sauvegarde évite l'effet.
  if (x.epreuve && sauver(p, h, x.epreuve.carac, x.epreuve.dd, E(h, ETAT_PRISE[x.genre]))) return
  if (x.genre === 'durable') {
    h.etats.ronge = { jusqua: null, monstre: m.id, ...duree, ...(x.sauvegarde && { sauvegarde: { ...x.sauvegarde, magie: false } }) }
    noter(p, { genre: 'etat', cible: h.id, ...msg('journal.durable', { c: C(h), c2: C(m) }) })
    return
  }
  if (h.etats.libre) return noter(p, { genre: 'info', cible: h.id, ...msg('journal.libre', { c: C(h) }) })
  if (h.equipement.insensible.includes('entrave')) return noter(p, { genre: 'info', cible: h.id, ...msg('journal.protege', { c: C(h) }) })
  if (x.genre === 'etreinte') {
    if (h.etats.etreint || h.etats.avale) return
    h.etats.etreint = { jusqua: null, monstre: m.id, libere: x.libere ?? 0, ...(x.agrippe ? { agrippe: true as const } : {}), ...(x.desavLibere ? { desavantage: true as const } : {}), ...duree }
    noter(p, { genre: 'etat', cible: h.id, ...msg(x.agrippe ? 'journal.agrippe' : 'journal.etreint', { c: C(h), c2: C(m) }) })
    return
  }
  // Un seul héros avalé à la fois par monstre.
  if (h.etats.avale || avalesPar(p, m).length) return
  delete h.etats.etreint
  h.etats.avale = { jusqua: null, monstre: m.id, ...duree, ...(x.recrache && { recrache: x.recrache }) }
  noter(p, { genre: 'etat', cible: h.id, ...msg('journal.avale', { c: C(h), c2: C(m) }) })
}

/** Le héros n'est plus tenu. Un héros avalé sort à terre. */
function lacher(p: Partie, h: Heros, e: 'etreint' | 'avale', cle: string) {
  const s = h.etats[e]
  delete h.etats[e]
  noter(p, { genre: 'info', cible: h.id, ...msg(cle, { c: C(h), c2: `c:${s?.monstre}` }) })
  if (e === 'avale' && debout(h)) poserEtat(p, h, { etat: 'aTerre', duree: null }, 0)
}

/** Un monstre qui tombe, est banni ou ne peut plus agir ne tient plus personne ; un héros tombé n'est plus tenu. */
function relacher(p: Partie) {
  for (const h of p.heros) for (const e of ['etreint', 'avale'] as const) {
    const s = h.etats[e]
    if (!s) continue
    if (!debout(h)) delete h.etats[e]
    else if (!retient(monstreDe(p, s.monstre!))) lacher(p, h, e, e === 'avale' ? 'journal.sort.cadavre' : 'journal.lache')
  }
}

/** Dégâts qui durent : au début de la manche, ou à la fin du tour du monstre qui tient. Vrai si le combat est fini. */
function degatsQuiDurent(p: Partie, quand: 'debut' | 'fin', m?: Monstre): boolean {
  for (const h of p.heros) for (const e of ['etreint', 'avale', 'ronge'] as const) {
    const s = h.etats[e]
    if (!debout(h) || !s?.durables || (s.quand === 'fin') !== (quand === 'fin') || (m && s.monstre !== m.id)) continue
    const n = s.durables.reduce((t, d) => t + Math.floor(d.des * facteurDe(h, d.degats)), 0)
    noter(p, { genre: 'info', cible: h.id, ...msg(n > 0 ? 'journal.durable.degats' : 'journal.durable.resiste', { c: C(h), c2: `c:${s.monstre}`, n }) })
    blesserHeros(p, h, n)
    // Un seul passage : le monstre relâche le héros après ses dégâts.
    if (s.unTour && debout(h) && h.etats[e] === s) lacher(p, h, e === 'avale' ? 'avale' : 'etreint', e === 'avale' ? 'journal.recrache' : 'journal.lache')
    if (verifierFin(p)) return true
  }
  return false
}

/**
 * Fin du tour des héros : celui qui est agrippé et n'a pas joué son action tente de s'en libérer, une sauvegarde met fin aux
 * dégâts qui durent, et un monstre qui a perdu trop de PV à cause de sa proie la recrache s'il rate sa sauvegarde.
 */
function finTourHeros(p: Partie) {
  for (const h of p.heros) {
    if (!debout(h)) continue
    const s = h.etats.etreint
    if (s && h.action) {
      h.action = false
      noter(p, { genre: 'info', cible: h.id, ...msg('journal.libere.tente', { c: C(h), c2: `c:${s.monstre}` }) })
      if (!s.libere || sauver(p, h, h.mods.for >= h.mods.dex ? 'for' : 'dex', s.libere, E(h, 'etreint'), false, undefined, false, !!s.desavantage)) {
        delete h.etats.etreint
        noter(p, { genre: 'info', cible: h.id, ...msg('journal.libere', { c: C(h), c2: `c:${s.monstre}` }) })
      }
    }
    const r = h.etats.ronge
    if (r?.sauvegarde && sauver(p, h, r.sauvegarde.carac, r.sauvegarde.dd, E(h, 'ronge'))) {
      delete h.etats.ronge
      noter(p, { genre: 'info', cible: h.id, ...msg('journal.durable.fin', { c: C(h) }) })
    }
    // Lenteur et affaiblissement d'un souffle : une sauvegarde réussie à la fin du tour y met fin.
    for (const e of ['ralenti', 'affaibli'] as const) {
      const s = h.etats[e]?.sauvegarde
      if (!s || !debout(h) || !sauver(p, h, s.carac, s.dd, E(h, e), s.magie, e)) continue
      delete h.etats[e]
      noter(p, { genre: 'info', cible: h.id, ...msg('journal.etat.fin', { c: C(h), e: E(h, e) }) })
    }
  }
  for (const m of p.monstres) {
    const proies = avalesPar(p, m)
    const seuil = proies[0]?.etats.avale?.recrache
    if (!seuil || !debout(m) || (m.dedans ?? 0) < seuil.seuil) continue
    noter(p, { genre: 'info', cible: m.id, ...msg('journal.recrache.seuil', { c2: C(m) }) })
    if (!sauver(p, m, 'con', seuil.dd, W('recrachage'))) for (const h of proies) lacher(p, h, 'avale', 'journal.recrache')
  }
  for (const m of p.monstres) delete m.dedans
}

/** Effet d'une attaque de monstre qui a porté. */
function infliger(p: Partie, h: Heros, a: AttaqueMonstre, m: Monstre, subis = 0) {
  const s = a.surTouche
  if (a.prise && debout(h)) prendre(p, m, h, a.prise)
  drainer(p, h, a, m, subis)
  if (!debout(h)) return
  if (s?.charme && h.etats.esprit) return noter(p, { genre: 'info', cible: h.id, ...msg('journal.esprit', { c: C(h) }) })
  if (s) poserEtat(p, h, { etat: s.etat, duree: s.duree, sauvegarde: s.sauvegarde?.carac, ...(s.valeur !== undefined && { valeur: s.valeur }), ...(s.repete && a.sauvegarde && { repete: a.sauvegarde.carac }) }, s.sauvegarde?.dd ?? a.sauvegarde?.dd ?? 0, s.jusquaMort ? m.id : undefined, a.magie)
  // Un second état, posé seulement si le premier a pris (le nuage du dretch : « tant qu'il est empoisonné »).
  const b = a.aussi
  if (b && (!s || h.etats[s.etat])) poserEtat(p, h, { etat: b.etat, duree: b.duree, ...(b.valeur !== undefined && { valeur: b.valeur }), ...(b.repete && a.sauvegarde && { repete: a.sauvegarde.carac }) }, a.sauvegarde?.dd ?? 0, undefined, a.magie)
  if (a.rongeArmure) rongerArmure(p, h, m)
  if (a.lycanthropie) maudireLycanthrope(p, h, a, m)
  // Les soins sont bloqués aussi longtemps que l'état du coup : « tant qu'il est empoisonné », « tant qu'il est maudit ». Si le héros y a échappé, rien n'est bloqué.
  if (a.sansSoin && (!s || h.etats[s.etat])) {
    poserEtat(p, h, { etat: 'sansSoin', duree: s ? h.etats[s.etat]!.jusqua === null ? null : s.duree : null }, 0)
    if (s && h.etats.sansSoin) h.etats.sansSoin.lie = s.etat
  }
}

/** Un champ protège ce héros de ce sort. */
const horsMagie = (h: Heros, a: AttaqueMonstre) => !!a.magie && !!(h.etats.antimagie || (h.etats.globe && (a.niveau ?? 9) <= 5))

/** Un héros subit un souffle, un sort ou un pouvoir : sauvegarde, dégâts, puis effet. */
function subir(p: Partie, m: Monstre, x: Heros, a: AttaqueMonstre, affaibli: number) {
  if (a.possession) return posseder(p, m, x, a)
  if (horsMagie(x, a)) return noter(p, { genre: 'info', cible: x.id, ...msg('journal.sort.hors', { c: C(x) }) })
  const s = a.sauvegarde
  const ok = !!s && sauver(p, x, s.carac, s.dd, A(m, a), a.magie, a.surTouche?.etat, !a.magie)
  // Esquive totale du roublard : rien au lieu de la moitié, la moitié au lieu du plein.
  const agile = (x.classe === 'roublard' || x.classe === 'moine') && x.niveau >= 7 && s?.carac === 'dex' && !a.toutOuRien
  const entier = a.des + a.plus
  // Trop faible : à ce nombre de PV ou moins, l'effet remplace les dégâts (Slaying Bow, Death Glare, Nightmare).
  if (!ok && a.siFaible && x.pv <= a.siFaible.pv) {
    noter(p, { genre: 'info', auteur: m.id, cible: x.id, ...msg(a.siFaible.effet === 'chute' ? 'journal.faible.chute' : 'journal.faible.entrave', { c: C(x), a: A(m, a) }) })
    if (a.siFaible.effet === 'chute') blesserHeros(p, x, x.pv + x.temporaires)
    else poserEtat(p, x, { etat: 'entrave', duree: 2 }, 0)
    return
  }
  const recus = Math.max(0, entier - affaibli) * (ok ? (agile || a.toutOuRien ? 0 : 0.5) : agile ? 0.5 : 1)
  // Seule la part de cet élément profite d'une résistance.
  const part = a.element?.des && entier ? Math.min(1, a.element.des / entier) : 1
  const subis = blesserHeros(p, x, Math.floor(recus * Math.min(x.etats.isole ? 0.5 : 1, 1 - part + part * facteurDe(x, a.element?.degats))))
  if (!ok) infliger(p, x, a, m, subis)
}

/** Héros pris dans un souffle ou un pouvoir, ou seule cible d'une attaque. */
const visesPar = (p: Partie, a: AttaqueMonstre, cible: Heros) => (a.seul || a.type !== 'souffle' ? [cible] : p.heros.filter((h) => debout(h) && h.rang === cible.rang && (!h.etats.avale || h.id === cible.id)))

/** Réactions qui peuvent faire échouer un sort avant qu'il parte. */
function optionsContresort(p: Partie, a: AttaqueMonstre, cible: Heros): Attente['options'] {
  // Un sort qui n'atteindrait personne ne vaut pas une réaction.
  if (a.type !== 'soutien' && visesPar(p, a, cible).every((h) => horsMagie(h, a))) return []
  return p.heros.filter((h) => debout(h) && h.reaction).flatMap((h) => h.main.filter((c) => {
    const contre = CARTES[c.carte].reaction?.contresort
    if (!contre || emplacementUtilise(h, CARTES[c.carte]) === null || (h.etats.antimagie && estMagique(h, CARTES[c.carte]))) return false
    return contre === 'sauvegarde' || (h.id === cible.id && (a.seul || a.type === 'distance') && (a.niveau ?? 9) <= contre)
  }).map((c) => ({ heros: h.id, uid: c.uid })))
}

/** Ce que le sort coûterait à sa cible ; un effet compte pour un dixième de ses PV. */
const enjeu = (a: AttaqueMonstre, h: Heros) => Math.floor(Math.max((a.des + a.plus) * a.nombre, a.surTouche || a.type === 'soutien' ? h.pvMax / 10 : 0))

/** Le sort n'a pas lieu : le monstre a perdu son action, pas ses coups légendaires. */
function annulerSort(p: Partie, m: Monstre) {
  p.file = p.file.filter((c) => c.monstre !== m.id || c.legendaire)
  finTourMonstre(p, m, false)
}

/** Un monstre dominé ou confus frappe un des siens. */
function trahir(p: Partie, m: Monstre, prevue: AttaqueMonstre, victime?: Monstre) {
  const a = prevue.type === 'soutien' || prevue.des + prevue.plus <= 0 ? attaquesDe(m)[0] : prevue
  const autre = victime ?? plusBlesse(p.monstres.filter((x) => present(x) && x !== m))
  if (!autre) return
  noter(p, { genre: 'info', auteur: m.id, cible: autre.id, ...msg('journal.coup.part', { c: C(m), a: A(m, a), c2: C(autre) }) })
  blesserMonstre(p, autre, Math.floor(a.des + a.plus), 'arme')
}

/** Bouclier scintillant : le monstre debout le plus entamé qui n'a pas déjà la CA en plus, lui-même compris. */
const cibleBouclier = (p: Partie, m: Monstre): Monstre | undefined =>
  [m, ...p.monstres.filter((x) => x !== m)].filter((x) => present(x) && !x.etats.abri).sort((a, b) => a.pv / a.pvMax - b.pv / b.pvMax)[0]

/** Actions légendaires que ce monstre peut jouer maintenant (leur place dans `actions`) : pas reprise cette manche, condition vraie, cible à portée. */
export function actionsLegendaires(p: Partie, m: Monstre): number[] {
  const attaques = attaquesDe(m)
  return (profilDe(m).legendaire?.actions ?? []).flatMap((x, i) => {
    if (x.unParTour && m.legendairesPrises?.includes(i)) return []
    if (x.sans === 'charmeOuAgrippe' && !tenusPar(p, m).length) return []
    if (x.etat) return m.etats[x.etat] || m.etats.silence ? [] : [i]
    if (x.bouclier) return cibleBouclier(p, m) ? [i] : []
    if (x.soin && !x.sort) return m.pv < m.pvMax ? [i] : []
    const a = x.sort ?? (x.attaque === undefined ? undefined : attaques[x.attaque])
    // Un monstre réduit au silence ne lance plus de sort.
    if (m.etats.silence && a?.magie) return []
    return a && ciblesDe(p, m, a).length ? [i] : []
  })
}

/** Tire l'action de ce coup légendaire. `false` : le coup est perdu ou déjà joué (un soin). Le coup reçoit l'attaque à jouer. */
function tirerLegendaire(p: Partie, m: Monstre, coup: Coup): boolean {
  const actions = profilDe(m).legendaire?.actions
  if (!actions?.length || coup.action !== undefined) return true
  const choix = actionsLegendaires(p, m)
  if (!choix.length) return false
  const i = auSort(p, choix)
  const x = actions[i]
  coup.action = i
  if (x.unParTour) m.legendairesPrises = [...(m.legendairesPrises ?? []), i]
  if (x.soin) {
    const gain = Math.min(Math.floor(x.soin.des + x.soin.plus), m.pvMax - m.pv)
    m.pv += gain
    noter(p, { genre: 'soin', auteur: m.id, cible: m.id, montant: gain, ...msg('journal.legendaire.soin', { c: C(m), x: L(m, x), n: gain }) })
    if (!x.sort) return false
  }
  if (x.bouclier) {
    // Bouclier scintillant : le monstre le plus entamé qui n'est pas déjà protégé (lui-même compris) gagne des PV temporaires et de la CA jusqu'à la fin du prochain tour du monstre.
    const cible = cibleBouclier(p, m)
    if (!cible) return false
    cible.temporaires = Math.max(cible.temporaires ?? 0, x.bouclier.pv)
    noter(p, { genre: 'info', auteur: m.id, cible: cible.id, ...msg('journal.bouclier', { c: C(m), x: L(m, x), c2: C(cible), n: x.bouclier.pv, ca: x.bouclier.ca }) })
    poserEtat(p, cible, { etat: 'abri', duree: 1 }, 0, m.id)
    return false
  }
  if (x.etat) {
    // Le sort Invisibilité : il prend fin à l'attaque suivante du monstre.
    m.etats[x.etat] = { jusqua: null, fragile: true }
    noter(p, { genre: 'etat', auteur: m.id, cible: m.id, ...msg('journal.legendaire.action', { c: C(m), x: L(m, x) }) })
    return false
  }
  if (x.sort) coup.sort = x.sort
  else coup.attaque = x.attaque!
  // Plusieurs jets (les rayons d'un sort) : les coups suivants sont les mêmes, tirés sans nouveau tirage.
  const jets = attaqueDuCoup(m, coup)
  if (jets.type !== 'souffle' && jets.nombre > 1) p.file.unshift(...Array.from({ length: Math.floor(jets.nombre) - 1 }, () => ({ ...coup })))
  if (!x.soin) noter(p, { genre: 'info', auteur: m.id, ...msg('journal.legendaire.action', { c: C(m), x: L(m, x) }) })
  return true
}

/** Résout les coups en attente jusqu'à la fin ou jusqu'à une réaction possible. */
function derouler(p: Partie, opportunite: boolean) {
  while (p.file.length) {
    const coup = p.file.shift()!
    const m = monstreDe(p, coup.monstre)!
    if (!debout(m)) continue
    if (!coup.opportunite && !coup.legendaire) m.tourManche = p.manche
    if (!coup.opportunite && !coup.corps && agitPas(m)) {
      if (coup.premier && !coup.suite) noter(p, { genre: 'info', auteur: m.id, ...msg('journal.ne.peut.agir', { c: C(m) }) })
      if (coup.dernier) finTourMonstre(p, m)
      continue
    }
    if (coup.legendaire && !coup.opportunite && !tirerLegendaire(p, m, coup)) continue
    const a = attaqueDuCoup(m, coup)
    const egare = m.etats.confus && !coup.opportunite && !coup.passe ? alea(p) : 1
    // Berserk : le monstre déchaîné frappe n'importe laquelle des créatures qu'il voit, ses alliés compris.
    const hasard = m.furieux && !coup.opportunite && !coup.passe && a.type !== 'soutien' ? auSort<Heros | Monstre>(p, [...visables(p, auContact(a)), ...p.monstres.filter((x) => x !== m && present(x))]) : undefined
    const trahit = m.etats.domine || (egare >= 0.5 && egare < 0.7) || hasard?.camp === 'monstres'
    if (trahit || egare < 0.5 || (m.etats.souleve && auContact(a)) || (m.etats.ralenti && (!coup.premier || coup.suite) && !coup.opportunite)) {
      if (trahit) trahir(p, m, a, hasard?.camp === 'monstres' ? hasard : undefined)
      else noter(p, { genre: 'info', auteur: m.id, ...msg(m.etats.souleve ? 'journal.ne.peut.atteindre' : m.etats.confus ? 'journal.erre' : 'journal.trop.lent', { c: C(m) }) })
      if (verifierFin(p)) return
      if (coup.dernier) finTourMonstre(p, m, false)
      continue
    }
    // Déchaîné, le monstre frappe le héros que le sort a désigné, et non celui qu'il avait annoncé.
    // Le corps d'un héros possédé frappe celui que le fantôme a choisi, ou un autre héros debout s'il est tombé entre-temps.
    const victime = coup.corps ? herosDe(p, coup.cible) : undefined
    const corps = coup.corps ? (victime && debout(victime) && !victime.etats.possede ? victime : p.heros.find((x) => debout(x) && !x.etats.possede)) : undefined
    let h = coup.corps ? corps : coup.opportunite ? herosDe(p, coup.cible) : hasard?.camp === 'heros' ? hasard : coup.legendaire ? auSort(p, ciblesDe(p, m, a)) : cibleReelle(p, m)
    // Avaler ou rouer de coups : seulement un héros que ce monstre tient, celui de l'enchaînement si c'est lui, sinon un autre.
    if ((a.tenu || a.siEntrave) && h) {
      const tenus = ciblesDe(p, m, a)
      h = tenus.find((x) => x.id === h!.id) ?? tenus[0]
    }
    if (!h) {
      if ((a.tenu || a.siEntrave) && coup.dernier) finTourMonstre(p, m)
      continue
    }
    if (coup.suite && !coup.passe) noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.enchaine', { c: C(m), a: A(m, a) }) })
    // Antennes du rouilleur : le héros annoncé, ou un autre au contact qui porte du métal ; sinon l'antenne est perdue.
    if (a.antennes) {
      jouerAntennes(p, m, h, a)
      if (verifierFin(p)) return
      if (coup.dernier) finTourMonstre(p, m)
      continue
    }
    if (a.magie && coup.premier && !coup.passe) {
      if (m.etats.silence) {
        noter(p, { genre: 'info', auteur: m.id, ...msg('journal.silence', { c: C(m), a: A(m, a) }) })
        annulerSort(p, m)
        continue
      }
      const options = optionsContresort(p, a, h)
      if (options.length) {
        p.attente = { coup, cible: h.id, naturel: 0, total: 0, avantage: false, resultat: 'touche', degats: enjeu(a, h), options, sort: true }
        p.phase = 'reaction'
        return
      }
    }
    if (coup.premier && a.fois && !coup.opportunite) m.usages[coup.attaque] = (m.usages[coup.attaque] ?? 0) + 1
    // Ténèbres, nuage : le sort remplace l'attaque, il voile le rang du monstre.
    if (a.zone) {
      if (a.recharge && !coup.legendaire) m.epuisees.push(coup.attaque)
      lancerVoile(p, m, a)
      finTourMonstre(p, m, false)
      continue
    }
    if (a.protege || a.leve || a.dissipe) {
      if (a.recharge && !coup.legendaire) m.epuisees.push(coup.attaque)
      lancerProtection(p, m, a)
      finTourMonstre(p, m, false)
      continue
    }
    if (a.type === 'soutien') {
      const x = aSoigner(p) ?? m
      const gain = Math.min(Math.floor(a.des + a.plus), x.pvMax - x.pv)
      x.pv += gain
      noter(p, { genre: 'soin', auteur: m.id, cible: x.id, montant: gain, ...msg('journal.soigne', { c: C(m), a: A(m, a), c2: C(x), n: gain }) })
      finTourMonstre(p, m, false)
      continue
    }
    if (a.type === 'souffle') {
      if (!coup.legendaire) m.epuisees.push(coup.attaque)
      rompreFragiles(m, p)
      noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...(a.seul ? msg('journal.vise.heros', { c: C(m), a: A(m, a), c2: C(h) }) : msg('journal.vise.rang', { c: C(m), a: A(m, a), r: R(h.rang) })) })
      for (const x of visesPar(p, a, h)) subir(p, m, x, a, m.etats.affaibli?.valeur ?? 0)
      if (verifierFin(p)) return
      // Un sort légendaire ne finit pas le tour du monstre : ses états et ses dégâts durables passent une seule fois par manche.
      if (!coup.legendaire) finTourMonstre(p, m)
      continue
    }
    if (horsMagie(h, a)) {
      noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.attaque.rate', { a: A(m, a), c: C(h) }) })
      if (coup.dernier) finTourMonstre(p, m)
      continue
    }
    const c = contexteMonstre(p, m, a, h)
    // Élan : le premier coup de mêlée du monstre, sauf un coup au passage.
    const elan = !coup.opportunite && aElan(m, a)
    if (elan) noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.elan', { c: C(m), c2: C(h) }) })
    if (a.type === 'melee' && !coup.opportunite) m.elanPris = true
    const t = tirer(p, 'monstres', c.mode)
    const bonus = a.bonus - (m.etats.maudit ? 2 : 0) + (m.etats.beni ? 2 : 0)
    const total = t.gardee + bonus
    const ca = caContre(p, h, a.type === 'distance') + (a.type === 'distance' && possede(h, 'arrow-catching-shield') ? 2 : 0)
    let resultat = resultatPour(t.gardee, total, ca)
    if (resultat === 'critique' && possede(h, 'adamantine-armor')) resultat = 'touche'
    delete m.etats.gene
    delete h.etats.vise
    rompreFragiles(m, p)
    noter(p, {
      genre: 'attaque', auteur: m.id, cible: h.id, resultat, ...msg(coup.opportunite ? 'journal.monstre.opportunite' : coup.legendaire ? 'journal.monstre.legendaire' : 'journal.monstre', { c: C(m), a: A(m, a), c2: C(h), w: W(resultat) }),
      destin: { ...t, bonus, total, contre: ca, camp: 'monstres' },
    })
    const mirage = h.etats.mirage
    if (mirage && resultat !== 'rate') {
      resultat = 'rate'
      if (!--mirage.valeur!) delete h.etats.mirage
      noter(p, { genre: 'info', cible: h.id, ...msg('journal.image', { c: C(h) }) })
    }
    const degats = degatsMonstre(m, h, a, resultat, c.mode > 0, elan)
    const options = optionsReaction(p, m, a, h, t.gardee, total, resultat, degats)
    const attente: Attente = { coup, cible: h.id, naturel: t.gardee, total, avantage: c.mode > 0, resultat, degats, options, ...(elan && { elan }) }
    if (options.length) {
      p.attente = attente
      p.phase = 'reaction'
      return
    }
    conclureCoup(p, attente)
    if (p.phase !== 'heros') return
  }
  if (!opportunite) {
    finManche(p)
    if (p.phase === 'heros') {
      for (const m of [...p.monstres]) { jouerBonus(p, m, true); disparaitre(p, m) }
      debutManche(p)
    }
  }
}

/** Dégâts qu'une réaction retire au coup. */
function pvEpargnes(h: Heros, r: NonNullable<Carte['reaction']>): number {
  const plus = r.plus === 'maitrise' ? maitriseDe(h) : r.plus === 'deviation' ? h.mods.dex + h.niveau : r.plus ? h.mods[r.plus] : 0
  return r.reduction ? Math.max(0, Math.floor(r.reduction + plus)) : 0
}

/** Issue du coup en attente si ce héros joue cette carte de réaction. */
export function issueReaction(p: Partie, x: Attente, h: Heros, carte: Carte): { resultat: Resultat; degats: number } {
  const r = carteDe(h, carte).reaction!
  let { resultat, degats } = x
  if (r.contresort) return { resultat, degats: 0 }
  if (r.ca) {
    const m = monstreDe(p, x.coup.monstre)!
    const cible = herosDe(p, x.cible)!
    resultat = resultatPour(x.naturel, x.total, caContre(p, cible, attaqueDuCoup(m, x.coup).type === 'distance') + (r.ca as number))
    degats = degatsMonstre(m, cible, attaqueDuCoup(m, x.coup), resultat, x.avantage, x.elan)
  }
  if (r.moitie) degats = Math.floor(degats / 2)
  if (r.reduction) {
    degats = Math.max(0, degats - pvEpargnes(h, r))
  }
  return { resultat, degats }
}

/** Monstre qui peut contrer un sort maintenant : il sait Contresort, agit, n'est pas réduit au silence, a sa réaction et un usage de reste. */
const peutContrer = (p: Partie, m: Monstre) => {
  const c = profilDe(m).contresort
  // Le Bouclier et le Contresort du SRD (« Protective Magic ») se jouent avec la même réaction : une parade déjà faite cette manche l'a prise.
  return !!c && present(m) && !agitPas(m) && !m.etats.silence && m.contreManche !== p.manche && !(profilDe(m).bouclier && m.pare) && (!c.fois || (m.contres ?? 0) < c.fois)
}

/** Nom du sort du monstre dans le journal : Contresort n'est pas une attaque, mais se traduit comme elle. */
const CONTRESORT = { nom: 'Contresort' }

/**
 * Un héros lance un sort qui coûte un emplacement : le premier monstre qui peut le contrer essaie, une fois par manche.
 * Le héros fait une sauvegarde de Constitution contre le DD du monstre ; ratée, le sort est contré (vrai).
 */
function contrerParMonstre(p: Partie, h: Heros, carte: Carte): boolean {
  const m = p.monstres.find((x) => peutContrer(p, x))
  if (!m) return false
  m.contres = (m.contres ?? 0) + 1
  m.contreManche = p.manche
  if (profilDe(m).bouclier) m.pare = true
  noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.contresort', { c: C(m), a: A(m, CONTRESORT), k: K(carte), c2: C(h) }) })
  if (sauver(p, h, 'con', profilDe(m).contresort!.dd, A(m, CONTRESORT), true)) return false
  noter(p, { genre: 'info', auteur: m.id, cible: h.id, ...msg('journal.contresort.echec', { c: C(h), k: K(carte) }) })
  return true
}

/** Réponse à un sort annoncé : contré, il n'a pas lieu et reste disponible ; sinon il part. */
function contrer(p: Partie, a: Extract<Action, { type: 'reagir' | 'laisser' }>, x: Attente) {
  const m = monstreDe(p, x.coup.monstre)!
  let echoue = false
  if (a.type === 'reagir') {
    const h = herosDe(p, a.heros)!
    const enJeu = h.main.find((c) => c.uid === a.uid)!
    const carte = CARTES[enJeu.carte]
    h.reaction = false
    retirer(p, h, enJeu.uid, carte)
    noter(p, { genre: 'info', auteur: h.id, cible: m.id, ...msg(a.auto ? 'journal.reaction.auto' : 'journal.reaction', { c: C(h), k: K(carte) }) })
    echoue = carte.reaction!.contresort !== 'sauvegarde' || !(volonte(p, m) || sauver(p, m, 'con', ddSorts(tenant(h, carte)), K(carte), true))
    if (echoue) noter(p, { genre: 'info', cible: m.id, ...msg('journal.sort.echoue', { a: A(m, attaqueDuCoup(m, x.coup)), c: C(m) }) })
  }
  if (echoue) annulerSort(p, m)
  else p.file.unshift({ ...x.coup, passe: true })
  derouler(p, false)
}

function reagir(p: Partie, a: Extract<Action, { type: 'reagir' | 'laisser' }>) {
  const x = p.attente!
  p.attente = null
  p.phase = 'heros'
  if (x.sort) return contrer(p, a, x)
  let riposte: (() => void) | undefined
  if (a.type === 'reagir') {
    const h = herosDe(p, a.heros)!
    const cible = herosDe(p, x.cible)!
    const enJeu = h.main.find((c) => c.uid === a.uid)!
    const carte = CARTES[enJeu.carte]
    const r = carteDe(h, carte).reaction!
    if (r.riposte) riposte = () => {
      const m = monstreDe(p, x.coup.monstre)!
      if (!debout(m) || !debout(h)) return
      if (r.riposte === 'arme') {
        const arme = baseDe(h)
        const base = carteDe(h, arme)
        return enTenant(h, arme, () => attaquer(p, h, { ...base, attaque: { ...base.attaque!, nombre: 1 } }, m.id, 0))
      }
      const { carac, des, degats } = r.riposte!
      const reussie = !!carac && sauver(p, m, carac, ddSorts(tenant(h, carte)), K(carte), true)
      blesserMonstre(p, m, Math.floor(carac && esquive(m, carac, true) ? (reussie ? 0 : des / 2) : reussie ? des / 2 : des), degats)
    }
    Object.assign(x, issueReaction(p, x, h, carte))
    h.reaction = false
    retirer(p, h, enJeu.uid, carte)
    noter(p, { genre: 'info', auteur: h.id, cible: cible.id, ...msg(a.auto ? 'journal.reaction.auto' : 'journal.reaction', { c: C(h), k: K(carte) }) })
    if (r.ca) {
      if (r.persiste) poserEtat(p, cible, { etat: 'bouclier', duree: 0 }, 0)
      noter(p, { genre: 'info', cible: cible.id, ...msg('journal.coup.devient', { w: W(x.resultat) }) })
    }
    if (r.reduction || r.moitie) noter(p, { genre: 'info', cible: cible.id, ...(x.degats ? msg('journal.reduits', { n: x.degats }) : msg('journal.pare')) })
  }
  conclureCoup(p, x)
  if (p.phase === 'heros' && riposte) {
    riposte()
    verifierFin(p)
  }
  if (p.phase === 'heros') derouler(p, x.coup.opportunite)
}

/** Retire une carte de la main et dépense son emplacement. */
function retirer(p: Partie, h: Heros, uid: string, carte: Carte, choix?: number) {
  const i = h.main.findIndex((c) => c.uid === uid)
  const e = emplacementUtilise(h, carte, choix)
  // Un sort qui se maintient reste en main.
  // Un parchemin ou un sort inné ne sert qu'une fois : il part avec la concentration.
  if (carte.objet && carte.maintien && !enMaintien(h, carte)) h.consommes.push(carte.objet)
  if (!carte.maintien) {
    const [c] = h.main.splice(i, 1)
    if (carte.objet) h.consommes.push(carte.objet)
    if (!carte.unique) h.defausse.push(c)
  }
  if (e !== null && e < 0 && h.offertes && !enMaintien(h, carte)) h.offertes = h.offertes.filter((id) => id !== carte.id)
  if (e === null || e < 0) return
  if (e < 4 && possede(h, 'rappel') && alea(p) < 0.25) noter(p, { genre: 'info', auteur: h.id, ...msg('journal.rappel', { c: C(h) }) })
  else h.emplacements[e]--
}

// ---------- Manches ----------

/** Ennemis qu'un sort durable peut encore prendre : une zone reste sur son rang tant qu'il y a quelqu'un. */
function aPortee(p: Partie, carte: Carte, rang?: Rang): Monstre[] {
  const l = p.monstres.filter((m) => present(m) && vise(carte, m))
  const la = l.filter((m) => m.rang === rang)
  return la.length ? la : l
}

/** Un héros arrive sur le rang qui cache une fosse : il perd 2d6 PV, une seule fois, et le piège disparaît. */
function declencherPiege(p: Partie, h: Heros) {
  if (!debout(h) || terrainDe(p).piege !== h.rang) return
  delete p.terrain!.piege
  const jet = Array.from({ length: PIEGE.des }, () => Math.floor(alea(p) * PIEGE.faces) + 1).reduce((a, b) => a + b, 0)
  const n = Math.floor(jet * facteurDe(h, PIEGE.degats))
  noter(p, { genre: 'info', cible: h.id, ...(n > 0 ? msg('journal.piege.heros', { c: C(h), n }) : msg('journal.piege.heros.rien', { c: C(h) })) })
  blesserHeros(p, h, n)
}

/**
 * Tant qu'une fosse cache le rang des monstres, un monstre qui n'est pas dessus peut s'y rendre : à l'avant, un monstre
 * de l'arrière qui frappe au contact ; à l'arrière, un monstre de l'avant qui a perdu la moitié de ses PV. Sans fosse, les monstres ne bougent pas.
 */
function deplacerMonstre(p: Partie, m: Monstre): boolean {
  const rang = terrainDe(p).piegeMonstres
  if (!rang || !present(m) || agitPas(m) || m.rang === rang) return false
  const veut = rang === 'avant' ? attaquesDe(m).some(auContact) : m.pv <= m.pvMax / 2
  if (!veut) return false
  m.rang = rang
  // Un nouveau rang, un nouvel élan.
  delete m.elanPris
  noter(p, { genre: 'info', auteur: m.id, ...msg(rang === 'avant' ? 'journal.passe.avant' : 'journal.passe.arriere', { c: C(m) }) })
  delete p.terrain!.piegeMonstres
  const jet = Array.from({ length: PIEGE.des }, () => Math.floor(alea(p) * PIEGE.faces) + 1).reduce((a, b) => a + b, 0)
  noter(p, { genre: 'info', cible: m.id, ...msg('journal.piege.monstre', { c: C(m) }) })
  blesserMonstre(p, m, jet, PIEGE.degats)
  return true
}

/**
 * Un héros fouille un rang du groupe. La carte est toujours piochée, piège ou non, et le journal ne dit que « rien trouvé » :
 * le joueur ne sait pas si le piège est ailleurs ou si le jet a échoué.
 */
function fouiller(p: Partie, h: Heros, rang: Rang) {
  const nom = W(rang === 'avant' ? 'lavant' : 'larriere')
  const t = tirer(p, 'heros', 0, h)
  if (t.gardee + h.mods[FOUILLE.carac] >= FOUILLE.seuil && terrainDe(p).piege === rang) {
    delete p.terrain!.piege
    noter(p, { genre: 'info', auteur: h.id, ...msg('journal.fouille.trouve', { c: C(h), w: nom }) })
  } else {
    noter(p, { genre: 'info', auteur: h.id, ...msg('journal.fouille.rien', { c: C(h), w: nom }) })
  }
}

/** Fin de manche : chaque combattant debout sur un rang dangereux en subit les dégâts, héros d'abord. */
function finManche(p: Partie) {
  if (p.phase !== 'heros' || !terrainDe(p).danger) return
  const jet = (z: { des: number; faces: number }) => Array.from({ length: z.des }, () => Math.floor(alea(p) * z.faces) + 1).reduce((a, b) => a + b, 0)
  for (const h of p.heros) {
    const z = zoneDe(p, h)
    if (!z || !debout(h)) continue
    const n = Math.floor(jet(z) * facteurDe(h, z.degats))
    noter(p, { genre: 'info', cible: h.id, ...(n > 0 ? msg('journal.zone.degats', { z: Z(z.id), c: C(h), n }) : msg('journal.zone.resiste', { z: Z(z.id), c: C(h) })) })
    blesserHeros(p, h, n)
    if (verifierFin(p)) return
  }
  // Une copie de la liste : un renfort invoqué par ce coup n'a pas subi la zone de cette manche.
  for (const m of [...p.monstres]) {
    const z = zoneDe(p, m)
    if (!z || !present(m)) continue
    const n = jet(z)
    noter(p, { genre: 'info', cible: m.id, ...msg('journal.zone.degats', { z: Z(z.id), c: C(m), n }) })
    blesserMonstre(p, m, n, z.degats)
    if (verifierFin(p)) return
  }
  // Une zone mobile passe à l'autre rang après ses dégâts, pour la manche suivante.
  const bouge = deplacerZone(p.terrain!)
  if (bouge) noter(p, { genre: 'info', ...msg(`journal.zone.passe.${bouge.camp}.${bouge.vers}`, { z: Z(bouge.id) }) })
}

/** Don et objets qui donnent une carte de plus à la première manche. */
const EVEILLES = ['vigilant', 'ioun-stone-awareness', 'rod-of-alertness', 'sentinel-shield']

function debutManche(p: Partie) {
  p.manche++
  p.phase = 'heros'
  noter(p, { genre: 'manche', ...msg('journal.manche', { n: p.manche }) })
  // Aversion au feu : elle prend fin avec le tour du monstre, même s'il n'a pas attaqué.
  for (const m of p.monstres) if (m.aversion !== undefined && m.aversion < p.manche) delete m.aversion
  for (const c of [...p.heros, ...p.monstres]) {
    for (const e of Object.keys(c.etats) as Etat[]) {
      const j = c.etats[e]!.jusqua
      if (j !== null && j < p.manche) delete c.etats[e]
    }
  }
  // Ténèbres et nuage : la zone tombe à la fin de sa durée ; un monstre qui ne peut plus agir perd sa concentration.
  const voilee = p.voile && monstreDe(p, p.voile.source)
  if (p.voile && voilee && !voileSur(p, p.voile.rang)) {
    const sort = attaquesDe(voilee).find((a) => a.zone)
    if (sort && p.manche > p.voile.jusqua) noter(p, { genre: 'info', auteur: voilee.id, ...msg('journal.voile.fin', { c: C(voilee), a: A(voilee, sort) }) })
    finConcentrationMonstre(p, voilee, p.manche <= p.voile.jusqua)
    delete p.voile
  }
  for (const m of p.monstres) if (m.concentre && debout(m) && agitPas(m)) finConcentrationMonstre(p, m)
  // Dégâts qui durent (agrippés, avalés, rongés) : ils frappent avant que les héros jouent.
  relacher(p)
  if (degatsQuiDurent(p, 'debut')) return
  for (const h of p.heros) {
    if (h.etats.heroisme) h.temporaires = Math.max(h.temporaires, h.etats.heroisme.valeur!)
    if (!debout(h) && !h.mort && p.heros.some((x) => debout(x) && x.etats.auraVie)) soigner(p, h, 1)
    if (!debout(h)) destinee(p, h)
    // Un héros inconscient garde ses actions : il peut agir si un soin le relève pendant la manche.
    h.action = h.bonus = h.mouvement = !h.mort
    // Ralenti : plus de réaction jusqu'à la fin de l'état.
    h.reaction = !h.mort && !h.etats.ralenti
    h.sournoise = h.proie = h.sauvage = h.prouesse = h.blesse = false
    if (!debout(h)) continue
    // Survivant : un guerrier de niveau 18 se remet tant qu'il est sous la moitié de ses PV.
    if (h.classe === 'guerrier' && h.niveau >= 18 && h.pv <= h.pvMax / 2 && p.manche > 1) soigner(p, h, Math.max(1, 5 + h.mods.con))
    if (h.etats.aTerre) {
      delete h.etats.aTerre
      h.mouvement = false
      noter(p, { genre: 'info', cible: h.id, ...msg('journal.releve', { c: C(h) }) })
    }
    piocher(p, h, p.manche === 1 ? 6 + Number(EVEILLES.some((x) => possede(h, x))) : 2)
  }
  puanteur(p)
  auras(p)
  for (const h of p.heros) {
    if (!debout(h)) continue
    const sorts = [...(h.concentration && CARTES[h.concentration].repete ? [{ carte: h.concentration, niveau: h.concentrationNiveau }] : []), ...h.presences]
    for (const s of sorts) {
      const carte = carteLancee(h, CARTES[s.carte], s.niveau)
      const cible = carte.cible === 'ennemi' ? plusBlesse(aPortee(p, carte, carte.zone && s.carte === h.concentration ? h.concentrationRang : undefined)) : undefined
      if (carte.cible === 'ennemi' && !cible) continue
      // Sort intensifié et Surcharge attendent le prochain sort joué : un sort qui se répète n'en profite pas.
      const { intensifie, surcharge } = h.etats
      delete h.etats.intensifie
      delete h.etats.surcharge
      enTenant(h, CARTES[s.carte], () => frapper(p, h, carte, cible?.id, 0))
      Object.assign(h.etats, { ...(intensifie && { intensifie }), ...(surcharge && { surcharge }) })
      if (verifierFin(p)) return
    }
  }
  // Les sorts qui se répètent comptent pour un tour : leurs coups tranchants détachent un membre comme les autres.
  detacherMembres(p)
  for (const m of [...p.monstres]) {
    // Invoqué pendant ce début de manche : il annoncera son intention à la manche suivante.
    if (m.arrivee === p.manche) continue
    if (present(m) && m.etats.ronge) {
      blesserMonstre(p, m, Math.floor(m.etats.ronge.valeur!), m.etats.ronge.degats!)
      if (verifierFin(p)) return
    }
    m.opportunite = true
    // Têtes réactives : une attaque d'opportunité de plus par tête au-delà de la première.
    const tetes = tetesDe(m)
    if (tetes && tetes > 1) m.opportunites = tetes - 1
    else delete m.opportunites
    delete m.degatsTour
    m.pare = false
    const regeneration = Math.max(profilDe(m).regeneration ?? 0, ...phasesCommencees(m).map((f) => f.regeneration ?? 0))
    if (debout(m) && regeneration && !m.brule && m.pv < m.pvMax) {
      const gain = Math.min(regeneration, m.pvMax - m.pv)
      m.pv += gain
      noter(p, { genre: 'soin', cible: m.id, montant: gain, ...msg('journal.regenere', { c: C(m), n: gain }) })
    }
    m.brule = false
    // Berserk : sous la moitié de ses PV, une chance sur six de se déchaîner ; il se calme dès qu'il remonte au-dessus.
    if (debout(m) && profilDe(m).berserk) {
      if (!blesse(m)) delete m.furieux
      else if (!m.furieux && alea(p) < 1 / 6) {
        m.furieux = true
        noter(p, { genre: 'info', auteur: m.id, ...msg('journal.furieux', { c: C(m) }) })
      }
    }
    if (debout(m) && deplacerMonstre(p, m) && verifierFin(p)) return
    if (!debout(m)) continue
    if (p.meneur) preparer(p, m)
    else annoncer(p, m)
  }
  // Mode meneur : les monstres qui peuvent agir attendent son choix.
  if (p.meneur) {
    const attente = p.monstres.filter((m) => debout(m) && m.arrivee !== p.manche && !agitPas(m) && choixDuMeneur(p, m).length).map((m) => m.id)
    if (attente.length) p.attenteMeneur = attente
  }
}

/** Sort de concentration qui se répète, avec l'emplacement dépensé au départ. */
function carteLancee(h: Heros, carte: Carte, niveau: number): Carte {
  const emplacements = h.emplacements.map((_, i) => Number(i === niveau - 1))
  const { surcharge: _, ...etats } = h.etats
  return carteDe({ ...h, emplacements, etats }, carte, niveau)
}

/** Un héros à 0 PV tire une carte du destin entre la vie et la mort. */
function destinee(p: Partie, h: Heros) {
  if (h.mort || h.succes >= 3) return
  const t = tirer(p, 'heros', 0, h)
  const v = t.gardee
  // Sans PV maximum, un 20 ne relève personne : il compte comme une réussite.
  const releve = v === 20 && h.pvMax > 0
  if (releve) h.pv = 1
  else if (v >= 10 || possede(h, 'periapt-of-wound-closure')) h.succes++
  else h.echecs += v === 1 ? 2 : 1
  if (h.echecs >= 3) h.mort = true
  const suite = releve ? msg('journal.mourant.releve', { c: C(h) }) : h.mort ? msg('journal.mourant.meurt', { c: C(h) }) : h.succes >= 3 ? msg('journal.mourant.stable', { c: C(h) }) : msg('journal.mourant.lutte', { c: C(h), succes: h.succes, echecs: h.echecs })
  if (releve) h.succes = h.echecs = 0
  noter(p, { genre: 'sauvegarde', cible: h.id, resultat: v >= 10 || possede(h, 'periapt-of-wound-closure') ? 'reussie' : 'manquee', ...suite, destin: { ...t, bonus: 0, total: v, contre: 10, camp: 'heros' } })
  if (h.mort) leverEsprit(p, h)
}

/** Protections permanentes : résistance à un élément du druide, de l'ensorceleur et de l'occultiste. */
const gardes = (f: Pick<Fiche, 'classe' | 'niveau'>): Heros['etats'] => ((f.classe === 'druide' || f.classe === 'occultiste') && f.niveau >= 10) || (f.classe === 'ensorceleur' && f.niveau >= 6) ? { isole: { jusqua: null } } : {}

export function nouvellePartie(fiches: Fiche[], monstres: string[], graine: number, terrain: Terrain = {}, meneur = false): Partie {
  if (!fiches.some((f) => f.pv > 0)) throw new Error('Aucun héros en état de combattre.')
  if (!monstres.length) throw new Error('Aucun monstre dans la rencontre.')
  const p: Partie = { invocations: true, graine: graine | 0, terrain: structuredClone(terrain), ...(meneur && { meneur: true as const }), manche: 0, phase: 'heros', heros: [], monstres: [], destin: { heros: [], monstres: [] }, file: [], attente: null, journal: [] }
  const presents = fiches.filter((f) => f.pv > 0)
  const paquets = paquetsDuGroupe(presents)
  const deBase = presents.map((f) => new Set(f.cartesPlus?.length ? paquetDe({ ...f, cartesPlus: [] }).map((c) => c.id) : []))
  p.heros = presents.map((f, i) => {
    let n = 0
    // Les PV maximum perdus en campagne (vie drainée) pèsent encore : le héros joue avec le maximum réduit.
    const perdus = Math.min(f.pvMaxPerdus ?? 0, Math.max(0, f.pvMax - 1))
    const equipement = equipementDe(f)
    const paquet = paquets[i].flatMap((c) => Array.from({ length: c.copies }, () => ({ uid: `${f.id}-${n++}`, carte: c.id })))
    // Les cartes gagnées en campagne ouvrent le combat en main, en plus de la pioche : elles n'épaississent pas le paquet de départ.
    // Un sort gagné se lance une fois par combat sans emplacement.
    const offertes = (f.cartesPlus ?? []).filter((id) => CARTES[id].emplacement > 0 && !deBase[i].has(id))
    const gagnee = (c: { carte: string }) => !!f.cartesPlus?.includes(c.carte) && !deBase[i].has(c.carte)
    return {
      camp: 'heros', id: f.id, classe: f.classe, nom: f.nom, niveau: f.niveau, pv: Math.min(f.pv, f.pvMax - perdus), pvMax: f.pvMax - perdus, ...(perdus && { pvMaxPerdus: perdus }), ...(f.lycanthropie && { lycanthropie: true as const }), ca: f.ca, mods: modsPortes(f.mods, f), attaque: f.attaque, rang: INFOS[f.classe].rang,
      traits: [...traitsDe(f), ...new Set(f.objets ?? [])], resistances: [...new Set([...(f.espece ? ESPECES[f.espece].resistances ?? [] : []), ...equipement.resistances])],
      ...(f.arme && { arme: f.arme }), ...(f.armure && { armure: f.armure }), ...(f.bouclier && { bouclier: true }), equipement, consommes: [], evasion: f.objets?.includes('ring-of-evasion') ? 3 : 0,
      // Endurance de l'orc : une chute évitée par combat.
      etats: { ...gardes(f), ...(f.espece === 'orc' && { sursis: { jusqua: null } }), ...(f.lycanthropie && { maudit: { jusqua: null } }) },
      emplacements: [...f.emplacements], main: paquet.filter(gagnee), pioche: melanger(p, paquet.filter((c) => !gagnee(c))), defausse: [], action: true, bonus: true, reaction: true, mouvement: true,
      sournoise: false, concentration: null, concentrationNiveau: 0, presences: [], temporaires: 0, inflexible: f.classe === 'guerrier' ? Number(f.niveau >= 9) + Number(f.niveau >= 13) + Number(f.niveau >= 17) : 0, succes: 0, echecs: 0, mort: false,
      ...(offertes.length && { offertes }),
    }
  })
  const total: Record<string, number> = {}
  const vus: Record<string, number> = {}
  for (const id of monstres) total[id] = (total[id] ?? 0) + 1
  p.monstres = monstres.map((id, i) => {
    const pr = PROFILS[id]
    vus[id] = (vus[id] ?? 0) + 1
    return creerMonstre(`m${i}`, id, total[id] > 1 ? `${pr.nom} ${vus[id]}` : pr.nom)
  })
  p.destin = { heros: melanger(p, VINGT), monstres: melanger(p, VINGT) }
  debutManche(p)
  return p
}

/** Applique une action et renvoie le nouvel état. Lève une erreur si elle est interdite. */
export function agir(avant: Partie, a: Action): Partie {
  const p = agirBrut(avant, a)
  // Un monstre qui vient de tomber ne tient plus personne.
  if (p.phase !== 'victoire' && p.phase !== 'defaite') relacher(p)
  return p
}

function agirBrut(avant: Partie, a: Action): Partie {
  const raison = refus(avant, a)
  if (raison) throw new Error(raison)
  const p = structuredClone(avant)
  if (a.type === 'meneur') {
    const m = monstreDe(p, a.monstre)!
    if (a.auto) choisirPourLui(p, m)
    // Un soutien n'a pas de cible : l'intention garde un héros visable, comme pour l'ordinateur.
    else m.intention = { attaque: a.attaque!, cible: a.cible ?? visables(p, false)[0].id }
    p.attenteMeneur = p.attenteMeneur!.filter((id) => id !== m.id)
    if (!p.attenteMeneur.length) delete p.attenteMeneur
    return p
  }
  if (a.type === 'reagir' || a.type === 'laisser') {
    reagir(p, a)
    return p
  }
  if (a.type === 'fin') {
    finTourHeros(p)
    relacher(p)
    // Un sort en action bonus peut tuer (la fosse de Pas brumeux) : la fin du combat est alors à vérifier.
    // Les capacités automatiques (arbres, vol de vie) passent avant les sorts en action bonus ; une copie de la liste, car elles font venir des monstres.
    if ([...p.monstres].map((m) => capaciteAutomatique(p, m) || jouerBonus(p, m)).some(Boolean) && verifierFin(p)) return p
    // Un fantôme caché dans un corps : son tour, c'est le corps qui frappe un autre héros, avec son attaque au contact.
    const corps = new Set<string>()
    for (const m of p.monstres) {
      if (!possedant(p, m)) continue
      const contact = attaquesDe(m).findIndex((a) => a.type === 'melee')
      // Le corps possédé va où il veut : tout autre héros debout, à l'avant comme à l'arrière.
      const victimes = p.heros.filter((h) => debout(h) && !h.etats.possede)
      // Sans attaque au contact, ou sans personne à frapper, le corps ne frappe pas mais le tour compte quand même : la possession finit à temps.
      if (contact < 0 || !victimes.length) { tourDePossession(p, m); continue }
      m.intention = { attaque: contact, cible: auSort(p, victimes).id }
      corps.add(m.id)
    }
    p.file = p.monstres.filter((m) => debout(m) && m.intention).flatMap((m): Coup[] => {
      const { legendaire } = profilDe(m)
      const attaques = attaquesDe(m)
      const principale = attaques[m.intention!.attaque]
      const n = principale.nombre
      // Attaque et pouvoir dans la même manche : le premier pouvoir enchaîné qui est disponible suit le dernier coup.
      const suite = suiteDe(p, m, principale)
      delete m.legendairesPrises
      const legendes = Array.from({ length: agitPas(m) ? 0 : (legendaire?.coups ?? 0) }, (): Coup => ({ monstre: m.id, attaque: 0, cible: m.intention!.cible, premier: false, dernier: false, opportunite: false, legendaire: true }))
      const pris = corps.has(m.id) ? { corps: true as const } : {}
      const coups = Array.from({ length: n }, (_, i): Coup => ({ monstre: m.id, attaque: m.intention!.attaque, cible: m.intention!.cible, premier: i === 0, dernier: i === n - 1 && suite === undefined, opportunite: false, ...pris }))
      // Rouilleur : la morsure, puis ses antennes deux fois (`suiteFois`).
      const fois = suite === undefined ? 0 : principale.suiteFois ?? 1
      for (let k = 0; k < fois; k++) coups.push({ monstre: m.id, attaque: suite!, cible: m.intention!.cible, premier: true, dernier: k === fois - 1, opportunite: false, suite: true })
      return coups.concat(legendes)
    })
    derouler(p, false)
    return p
  }
  const h = herosDe(p, a.heros)!
  if (a.type === 'esquive') {
    h.action = false
    poserEtat(p, h, { etat: 'esquive', duree: 0 }, 0)
  } else if (a.type === 'fouiller') {
    h.action = false
    fouiller(p, h, a.rang)
  } else if (a.type === 'rang') {
    h.mouvement = false
    const recule = h.rang === 'avant'
    h.rang = recule ? 'arriere' : 'avant'
    noter(p, { genre: 'info', auteur: h.id, ...msg(recule ? 'journal.passe.arriere' : 'journal.passe.avant', { c: C(h) }) })
    declencherPiege(p, h)
    if (verifierFin(p)) return p
    // Le coup au passage est celui du monstre qui menaçait le héros avant qu'il bouge : choisi avant la poursuite.
    const m = recule && debout(h) && !possede(h, 'voyage') ? menace(p) : undefined
    poursuivre(p, h)
    if (m) {
      if (m.opportunite) m.opportunite = false
      else m.opportunites = (m.opportunites ?? 1) - 1
      p.file = [{ monstre: m.id, attaque: attaquesDe(m).findIndex((x) => x.type === 'melee'), cible: h.id, premier: true, dernier: true, opportunite: true }]
      derouler(p, true)
    }
  } else {
    const choix = a.type === 'carte' ? a.emplacement : undefined
    const base = a.type === 'carte' ? CARTES[h.main.find((c) => c.uid === a.uid)!.carte] : baseDe(h)
    const carte = carteDe(h, base, choix)
    const depense = emplacementUtilise(h, base, choix) ?? -1
    const maintien = enMaintien(h, base)
    if (carte.type === 'action') h.action = false
    if (carte.type === 'bonus') h.bonus = false
    const emplacementsAvant = [...h.emplacements]
    if (a.type === 'carte') retirer(p, h, a.uid, base, choix)
    for (const u of a.effort ?? []) h.defausse.push(...h.main.splice(h.main.findIndex((c) => c.uid === u), 1))
    // Contresort d'un monstre : le sort n'a aucun effet et l'action est perdue, mais l'emplacement reste.
    if (a.type === 'carte' && depense >= 0 && !maintien && carte.emplacement > 0 && contrerParMonstre(p, h, carte)) {
      h.emplacements = emplacementsAvant
      verifierFin(p)
      return p
    }
    enTenant(h, base, () => jouer(p, h, carte, a.cible, a.effort?.length ?? 0))
    // Fin du tour du héros : les membres détachés par ses coups.
    detacherMembres(p)
    // Un héros tombé pendant sa propre action n'a plus de concentration.
    if (h.concentration === carte.id && !maintien) h.concentrationNiveau = depense + 1
    const presence = h.presences.find((x) => x.carte === carte.id)
    if (presence) presence.niveau = depense + 1
    verifierFin(p)
  }
  return p
}

/** Monstre qui frapperait un héros quittant l'avant. */
export const menace = (p: Partie) => p.monstres.find((m) => debout(m) && m.arrivee !== p.manche && m.rang === 'avant' && (m.opportunite || (m.opportunites ?? 0) > 0) && !agitPas(m) && !m.etats.souleve && !m.etats.tenu && attaquesDe(m).some((x) => x.type === 'melee'))

/** Reporte PV et emplacements restants sur les fiches. */
export function reporter(p: Partie, fiches: Fiche[]): Fiche[] {
  return fiches.map((f) => {
    const h = herosDe(p, f.id)
    if (!h) return f
    const objets = [...(f.objets ?? [])]
    for (const id of h.consommes) if (objets.includes(id)) objets.splice(objets.indexOf(id), 1)
    // La vie drainée reste sur la fiche jusqu'au prochain repos long ; la fiche garde son vrai maximum.
    const { pvMaxPerdus: _avant, lycanthropie: _lycanthropie, ...sans } = f
    // Un héros garde au moins 1 PV maximum sur sa fiche : à 0, il ne pourrait plus ni combattre ni se relever avant un repos long.
    const perdus = Math.min(h.pvMaxPerdus ?? 0, Math.max(0, f.pvMax - 1))
    return { ...sans, pv: Math.min(h.pv, f.pvMax - perdus), ...(perdus && { pvMaxPerdus: perdus }), ...(h.lycanthropie && { lycanthropie: true as const }), emplacements: [...h.emplacements], ...(f.objets && { objets }) }
  })
}

export const texteAttaque = (a: AttaqueMonstre) => `${a.nombre > 1 ? `${a.nombre} × ` : ''}${Math.floor(a.des + a.plus)}`
