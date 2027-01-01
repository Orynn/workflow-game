/**
 * Messages du moteur : une clé, des paramètres, et le gabarit français qui donne le texte de référence.
 * Le moteur écrit toujours le français (`texte`, refus) à partir de cette table ; l'interface retrouve la clé pour traduire à l'affichage.
 *
 * Gabarit : `{nom}` est remplacé par la valeur ; `{n#singulier|pluriel}` choisit selon le nombre `n`.
 * Une valeur qui désigne une donnée du jeu est écrite avec un préfixe, pour être traduite à l'affichage :
 * `c:` combattant, `k:` carte, `e:` état, `a:` attaque de monstre, `l:` action légendaire, `z:` zone, `r:` rang, `w:` mot de la table `MOTS`.
 */
import type { Etat, Message, Monstre, Rang } from './types'

type Valeurs = Record<string, string | number>

export const C = (c: { id: string }) => `c:${c.id}`
export const K = (c: { id: string; nom: string }) => `k:${c.id}|${c.nom}`
export const E = (c: { camp: string }, e: Etat) => `e:${e}@${c.camp}`
export const A = (m: Pick<Monstre, 'profil'>, a: { nom: string }) => `a:${m.profil}|${a.nom}`
/** Action légendaire d'un monstre, par son nom français. */
export const L = (m: Pick<Monstre, 'profil'>, x: { nom: string }) => `l:${m.profil}|${x.nom}`
export const Z = (id: string) => `z:${id}`
export const R = (rang: Rang) => `r:${rang}`
export const W = (mot: keyof typeof MOTS) => `w:${mot}`

/** Mots qui reviennent dans les phrases, en français. */
export const MOTS = {
  critique: 'coup critique', touche: 'touche', effleure: 'effleure', rate: 'raté',
  frenesie: 'frénésie', tueur: 'tueur de colosses', sournoise: 'attaque sournoise',
  robustesse: 'robustesse', recrachage: 'recrachage', rageImplacable: 'rage implacable', concentration: 'concentration', destruction: 'destruction', volDeVie: 'vol de vie', enduite: 'arme enduite',
  lavant: 'l’avant', larriere: 'l’arrière', puanteur: 'puanteur',
  redirection: 'Redirection', deviation: 'Déviation de projectile', carapace: 'Carapace réfléchissante',
} as const

export const msg = (cle: string, params?: Valeurs): Message => (params ? { cle, params } : { cle })

/** Gabarits français. La clé de chaque message du moteur y figure, et rien d'autre. */
export const GABARITS: Record<string, string> = {
  // Journal
  'journal.manche': 'Manche {n}',
  'journal.chance': 'Chance : {c} remplace un 1.',
  'journal.sauvegarde.reussie': '{c} résiste ({contre}).',
  'journal.sauvegarde.manquee': '{c} ne résiste pas ({contre}).',
  'journal.evasion': 'Anneau d’évasion : {c} réussit quand même.',
  'journal.inflexible': 'Inflexible : {c} retente, avec +{n}.',
  'journal.volonte.encore': 'Volonté légendaire : {c} refuse l’effet (encore {n}).',
  'journal.volonte.derniere': 'Volonté légendaire : {c} refuse l’effet (c’était la dernière).',
  'journal.libre': '{c} est libre de ses mouvements.',
  'journal.protege': '{c} en est protégé par un objet.',
  'journal.poison': '{c} est immunisé contre le poison.',
  'journal.insensible': '{c} est insensible à cet effet.',
  'journal.etat': '{c} : {e}.',
  'journal.amorce.faille': '{c} a une faille ouverte.',
  'journal.amorce.brasier': '{c} est embrasé.',
  'journal.amorce.sacre': '{c} porte une marque sacrée.',
  'journal.amorce.desequilibre': '{c} est déséquilibré.',
  'journal.amorce.resonance': '{c} vibre en résonance.',
  'journal.amorce.spores': '{c} est couvert de spores.',
  'journal.combo': 'Combo ! {c} conclut avec {k} : {n} dés de dégâts en plus, et {c2} pioche une carte.',
  'journal.combo.plein': 'Combo ! {c} conclut avec {k} : {n} dés de dégâts en plus ({c2} a déjà sa main pleine).',
  'journal.combo.soutien': 'Combo de soutien ! {c} joue {k} : {n} dés en plus, et {c2} pioche une carte.',
  'journal.combo.soutien.plein': 'Combo de soutien ! {c} joue {k} : {n} dés en plus ({c2} a déjà sa main pleine).',
  'journal.relais.faille': 'La faille ouverte sur {c} est relayée par {c2}.',
  'journal.relais.brasier': 'Le brasier sur {c} est relayé par {c2}.',
  'journal.relais.sacre': 'La marque sacrée sur {c} est relayée par {c2}.',
  'journal.combo.triple': 'Combo à trois ! {c} conclut avec {k} : {n} dés de dégâts en plus, et {c2} et {c3} piochent une carte.',
  'journal.combo.triple.plein': 'Combo à trois ! {c} conclut avec {k} : {n} dés de dégâts en plus (main pleine, pas de pioche : {p}).',
  'journal.concentration': '{c} perd sa concentration sur {k}.',
  'journal.revient': '{c} revient dans le combat.',
  'journal.victoire': 'Victoire : plus un ennemi debout.',
  'journal.defaite': 'Défaite : plus un héros debout.',
  'journal.immunise': '{c} est immunisé.',
  'journal.absorbe': '{c} absorbe le coup et regagne {n} PV.',
  'journal.cache': '{c} se cache.',
  'journal.cache.rate': '{c} tente de se cacher, sans y arriver.',
  'journal.degats': '{c} perd {n} PV.',
  'journal.vaincu': '{c} est vaincu.',
  'journal.explose': '{c} explose.',
  'journal.lien': 'Lien de protection : {c} prend la moitié du coup.',
  'journal.temporaires.perdus': '{c} perd {n} PV temporaires.',
  'journal.echappe': '{c} échappe à la mort.',
  'journal.inconscient': '{c} tombe inconscient.',
  'journal.soin': '{c} récupère {n} PV.',
  'journal.devie': '{c} dévie le coup.',
  'journal.redirige': '{c} échange sa place avec {c2} ({a}) : {c2} reçoit le coup de {c3}.',
  'journal.devie.tir': '{c} détourne le tir de {c2} ({a}) : {n} dégâts en moins.',
  'journal.devie.force': '{c} renvoie la force du tir sur {c2} ({a}) : {n} dégâts.',
  'journal.devie.evite': '{c2} évite la force renvoyée par {c} ({a}).',
  'journal.carapace': '{c} est protégé par sa {a} : {k} de {c2} ne fait rien.',
  'journal.carapace.renvoi': '{c} renvoie {k} de {c2} par sa {a} : {c2} subit {n} dégâts.',
  'journal.attaque': '{c}, {k} sur {c2} : {w}.',
  'journal.attaque.plus': '{c}, {k} sur {c2} : {w}, {plus}.',
  'journal.contact': '{c} se blesse au contact de {c2}.',
  'journal.joue': '{c} joue {k}.',
  'journal.temporaires.a': '{c} a {n} PV temporaires.',
  'journal.tourne': '{c} se tourne vers {c2}.',
  'journal.esprit': 'L’esprit de {c} reste fermé.',
  'journal.sort.hors': 'Le sort n’atteint pas {c}.',
  'journal.coup.part': '{c}, {a} : le coup part sur {c2}.',
  'journal.ne.peut.agir': '{c} ne peut pas agir.',
  'journal.ne.peut.atteindre': '{c} ne peut atteindre personne.',
  'journal.erre': '{c} erre sans frapper.',
  'journal.trop.lent': '{c} est trop lent pour frapper encore.',
  'journal.silence': '{c}, réduit au silence, ne peut pas lancer {a}.',
  'journal.soigne': '{c}, {a} : {c2} récupère {n} PV.',
  'journal.vise.heros': '{c} : {a} sur {c2}.',
  'journal.vise.rang': '{c} : {a} sur le rang {r}.',
  'journal.attaque.rate': '{a} n’atteint pas {c}.',
  'journal.monstre': '{c}, {a} sur {c2} : {w}.',
  'journal.monstre.opportunite': '{c}, attaque d’opportunité, {a} sur {c2} : {w}.',
  'journal.monstre.legendaire': '{c}, action légendaire, {a} sur {c2} : {w}.',
  'journal.legendaire.action': '{c}, action légendaire : {x}.',
  'journal.legendaire.soin': '{c}, action légendaire : {x}, regagne {n} PV.',
  'journal.image': 'Le coup détruit une image de {c}.',
  'journal.reaction.auto': 'Réaction automatique de {c} : {k}.',
  'journal.reaction': '{c} réagit : {k}.',
  'journal.sort.echoue': '{a} : le sort de {c} échoue.',
  'journal.beni': '{c} lance {a} : {c2} reçoivent +2 aux attaques et aux sauvegardes.',
  'journal.protege.monstre': '{c} lance {a} sur {c2}.',
  'journal.leve': '{c} lance {a} : {c2} s’en libère ({e}).',
  'journal.dissipe': '{c} lance {a} : {c2} perd un effet de sort ({e}).',
  'journal.sort.bonus': '{c} lance {a} (action bonus).',
  'journal.voile': '{c} lance {a} : le rang {r} des monstres devient difficile à voir, les attaques y ont un désavantage.',
  'journal.voile.fin': '{c} : {a} se dissipe.',
  'journal.concentration.monstre': '{c} perd sa concentration sur {a}.',
  'journal.contresort': '{c} lance {a} contre {k} de {c2}.',
  'journal.contresort.echec': '{k} de {c} n’a aucun effet : l’action est perdue, mais l’emplacement est gardé.',
  'journal.coup.devient': 'Le coup devient : {w}.',
  'journal.reduits': 'Dégâts réduits à {n}.',
  'journal.pare': 'Coup entièrement paré.',
  'journal.rappel': 'Rappel de sort : {c} garde son emplacement.',
  'journal.piege.heros': 'Piège ! {c} tombe dans une fosse cachée et subit {n} dégâts. Le piège est utilisé.',
  'journal.piege.heros.rien': 'Piège ! {c} tombe dans une fosse cachée mais n’a rien. Le piège est utilisé.',
  'journal.piege.monstre': 'Piège ! {c} tombe dans une fosse cachée. Le piège est utilisé.',
  'journal.passe.avant': '{c} passe à l’avant.',
  'journal.elan': '{c} fonce sur {c2}, avec son élan.',
  'journal.enchaine': '{c} enchaîne avec {a}.',
  'journal.dechaine': '{c} se déchaîne : un coup de plus sur {c2}.',
  'journal.furieux': '{c} devient fou furieux : il frappe n’importe qui.',
  'journal.etreint': '{c2} agrippe {c} : entravé.',
  'journal.agrippe': '{c2} agrippe {c} : il ne peut plus lui échapper sans effort.',
  'journal.avale': '{c2} avale {c}, qui est entravé et à l’abri des autres coups.',
  'journal.durable': '{c2} ronge {c} : des dégâts à chaque manche.',
  'journal.durable.degats': '{c} subit {n} dégâts de {c2}.',
  'journal.durable.resiste': '{c} résiste aux dégâts de {c2}.',
  'journal.durable.fin': 'Les dégâts qui durent sur {c} cessent.',
  'journal.pvmax.perdus': 'Les PV maximum de {c} baissent de {n} : {max}.',
  'journal.draine': '{c} regagne {n} PV : il a bu la vie de sa victime.',
  'journal.soin.bloque': 'Le soin ne rend rien à {c} : ses soins sont bloqués.',
  'journal.etat.fin': '{c} : {e} prend fin.',
  'journal.aura.peur': '{c2} effraie {c} ({a}).',
  'journal.aura.babil': '{c2} égare {c} ({a}) : {c} est entravé jusqu’à la fin de la manche.',
  'journal.aura.epargne': '{c} ne craint plus {c2} ({a}) : cela n’aura plus d’effet sur lui pendant ce combat.',
  'journal.charme.fin': 'Le charme de {c2} sur {c} prend fin.',
  'journal.puanteur.epargne': '{c} ne sent plus la puanteur de {c2} : elle n’aura plus d’effet sur lui pendant ce combat.',
  'journal.lycanthropie': '{c} est maudit par la lycanthropie de {c2} : −2 aux attaques et aux sauvegardes jusqu’au prochain repos long de la campagne, ou jusqu’à la fin du combat libre.',
  'journal.lycanthropie.epargne': '{c} résiste à la malédiction de {c2} et n’a plus rien à craindre de sa lycanthropie pendant ce combat.',
  'journal.armure.rongee': 'L’armure de {c} est rongée par {c2} : CA −{n}, soit {ca}, jusqu’à la fin du combat.',
  'journal.armure.rongee.max': 'L’armure de {c} ne peut pas être plus rongée : CA {ca}.',
  'journal.arme.rongee': 'L’arme de {c} se ronge contre {c2} : −{n} pour toucher jusqu’à la fin du combat.',
  'journal.arme.rongee.max': 'L’arme de {c} est rongée au plus : −{n} pour toucher jusqu’à la fin du combat, elle ne se détruit pas.',
  'journal.corrosion.mentale': '{c} réagit : {c2} subit la corrosion mentale, {n} dégâts psychiques.',
  'journal.plaie.close': 'Le soin referme la plaie de {c} : ses dégâts cessent.',
  'journal.libere.tente': '{c} tente de se libérer de {c2}.',
  'journal.libere': '{c} se libère de {c2}.',
  'journal.lache': '{c2} ne peut plus tenir {c} : il est libre.',
  'journal.recrache': '{c2} recrache {c}, qui tombe à terre.',
  'journal.sort.cadavre': '{c} sort du corps de {c2}, à terre.',
  'journal.recrache.seuil': '{c2} a trop souffert de ce qui est dans son ventre.',
  'journal.faible.chute': '{c} est trop faible : {a} le fait tomber à 0 PV.',
  'journal.faible.entrave': '{c} est trop faible : {a} le laisse inerte, entravé.',
  'journal.riposte': '{c} riposte contre {c2}.',
  'journal.passe.arriere': '{c} passe à l’arrière.',
  'journal.fouille.trouve': '{c} fouille {w} : une fosse cachée ! Elle est désamorcée, personne n’est blessé.',
  'journal.fouille.rien': '{c} fouille {w} : rien trouvé.',
  'journal.zone.degats': '{z} : {c} subit {n} dégâts.',
  'journal.zone.resiste': '{z} : {c} y résiste.',
  'journal.zone.passe.heros.avant': '{z} : la zone passe à l’avant du groupe.',
  'journal.zone.passe.heros.arriere': '{z} : la zone passe à l’arrière du groupe.',
  'journal.zone.passe.monstres.avant': '{z} : la zone passe à l’avant des monstres.',
  'journal.zone.passe.monstres.arriere': '{z} : la zone passe à l’arrière des monstres.',
  'journal.releve': '{c} se relève et perd son déplacement.',
  'journal.regenere': '{c} régénère {n} PV.',
  'journal.phase.furie': '{c} entre en furie.',
  'journal.phase.phylactere': '{c} puise dans son phylactère.',
  'journal.phase.brume': '{c} prend sa forme de brume.',
  'journal.phase.releve': '{c} relève les morts.',
  'journal.phase.sarcophages': 'Des sarcophages s’ouvrent autour de {c}.',
  'journal.phase.blizzard': '{c} déchaîne un blizzard.',
  'journal.phase.fureur': '{c} entre dans une fureur ardente.',
  'journal.phase.givre': '{c} se couvre de givre.',
  'journal.phase.danse': '{c} entame la danse des lames.',
  'journal.phase.embrasement': '{c} s’embrase.',
  'journal.phase.forge': '{c} rallume son cœur de forge.',
  'journal.phase.chaudron': '{c} agite son chaudron : des grenouilles en jaillissent.',
  'journal.invoque': '{n} {n#renfort arrive|renforts arrivent} : {liste}.',
  'journal.invoque.aucun': 'Il n’y a plus de place : aucun renfort n’arrive.',
  'journal.divise': '{c} se divise : {a} PV pour {c}, {b} PV pour {d}, qui agira à la manche suivante.',
  'journal.divise.plein': 'Il n’y a plus de place : {c} ne se divise pas.',
  'journal.mourant.releve': '{c} se relève avec 1 PV.',
  'journal.mourant.meurt': '{c} meurt.',
  'journal.mourant.stable': '{c} est stable.',
  'journal.mourant.lutte': '{c} lutte ({succes} succès, {echecs} {echecs#échec|échecs}).',

  // Raisons de refus
  'refus.inconscient': '{c} est inconscient.',
  'refus.reaction': 'Une réaction se joue quand un coup porte.',
  'refus.antimagie': 'Le champ antimagie étouffe ses sorts.',
  'refus.sans.sorts': 'Aucun ennemi ne lance de sorts.',
  'refus.sans.niveau': 'Aucun ennemi ne lance de sort de niveau 1 à 5.',
  'refus.sans.esprit': 'Aucun ennemi n’attaque l’esprit.',
  'refus.action': 'Action déjà utilisée cette manche.',
  'refus.bonus': 'Action bonus déjà utilisée cette manche.',
  'refus.emplacement': 'Plus d’emplacement de sort de niveau {n}.',
  'refus.fougue': 'L’action est encore disponible.',
  'refus.visee': 'Le déplacement est déjà utilisé.',
  'refus.cacher': 'Il faut être à l’arrière pour se cacher.',
  'refus.recharge.niveau': 'Aucun emplacement de niveau {n} à récupérer.',
  'refus.recharge.pleins': 'Aucun emplacement à récupérer : ils sont pleins.',
  'refus.soin.moitie': 'Aucun héros sous la moitié de ses PV.',
  'refus.personne.blesse': 'Personne n’est blessé.',
  'refus.pv.pleins': '{c} a déjà tous ses PV.',
  'refus.profite': '{c} en profite déjà.',
  'refus.renvoi': 'Aucun mort-vivant à repousser.',
  'refus.seuil': 'Aucun ennemi à {n} PV ou moins.',
  'refus.dernier': 'Inutile contre le dernier ennemi : il reviendrait aussitôt.',
  'refus.melee': 'Il faut être à l’avant pour frapper en mêlée.',
  'refus.ranimer': 'Aucun héros n’est mort.',
  'refus.stabiliser': 'Aucun héros à stabiliser.',
  'refus.purge': 'Personne n’a besoin d’être libéré.',
  'refus.cible.aucune': 'Aucune cible possible.',
  'refus.termine': 'Le combat est terminé.',
  'refus.reaction.impossible': 'Cette réaction n’est pas possible.',
  'refus.reaction.attente': 'Une réaction est en attente.',
  'refus.coup.aucun': 'Aucun coup en attente.',
  'refus.meneur.attente': 'Le meneur n’a pas encore choisi.',
  'refus.meneur.monstre': 'Ce monstre n’attend pas le choix du meneur.',
  'refus.meneur.attaque': 'Cette attaque n’est pas possible.',
  'refus.meneur.cible': 'Cette cible n’est pas possible.',
  'refus.heros.inconnu': 'Héros inconnu.',
  'refus.deplacement': 'Déplacement déjà utilisé cette manche.',
  'refus.rang.inconnu': 'Rang inconnu.',
  'refus.carte.absente': 'Cette carte n’est pas dans la main.',
  'refus.hors.portee': 'Cible hors d’atteinte.',
  'refus.sanctuaire': 'Un sanctuaire protège {c} : visez un autre monstre, ou attendez qu’il attaque.',
  'refus.emplacement.indisponible': 'Cet emplacement de sort n’est pas disponible.',
  'refus.effort.non': 'Cette carte n’accepte pas d’effort.',
  'refus.effort.max': 'Pas plus de {n} cartes d’effort.',
  'refus.effort.double': 'Carte d’effort en double.',
  'refus.effort.invalide': 'Carte d’effort invalide.',
  // Posé par l'écran quand on touche une figure qui n'est pas une cible de la carte choisie.
  'refus.cible.figure': 'Cette cible est hors d’atteinte.',

  // Remarques de l'import, motifs de feuille illisible : voir `src/import/messages.ts`.
}

/**
 * Remplit un gabarit. `{n#un|plusieurs}` choisit selon le nombre `n` : en français, 0 et 1 sont au singulier ; en anglais, seul 1 l'est.
 * Une valeur absente laisse la marque telle quelle, pour que l'oubli se voie.
 */
export function formater(gabarit: string, valeurs: Valeurs = {}, langue: 'fr' | 'en' = 'fr'): string {
  return gabarit
    .replace(/\{(\w+)#([^|}]*)\|([^}]*)\}/g, (m, k: string, un: string, plusieurs: string) => {
      const n = Number(valeurs[k])
      return k in valeurs ? ((langue === 'fr' ? n <= 1 : n === 1) ? un : plusieurs) : m
    })
    .replace(/\{(\w+)\}/g, (m, k: string) => (k in valeurs ? String(valeurs[k]) : m))
}

/** Les marques `{nom}` et `{n#…|…}` d'un gabarit : deux langues doivent les employer toutes les deux. */
export const marquesDe = (gabarit: string) => [...new Set([...gabarit.matchAll(/\{(\w+)(?:#[^|}]*\|[^}]*)?\}/g)].map((m) => m[1]))].sort()
