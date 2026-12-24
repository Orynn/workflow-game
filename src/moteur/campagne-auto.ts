// Joue une campagne entière avec le joueur automatique : pour l'équilibrage et les tests.
import { CARTES } from './cartes'
import { agir, nouvellePartie } from './combat'
import { choisir } from './ia'
import { EVENEMENTS } from './evenements'
import { abandonnerCombat, acheter, choisirAchat, choisirCarte, choisirChemin, choisirObjet, combatDe, commencer, continuerEvenement, finirCombat, jouerEvenement, passer, porteursDe, prendreButin, prixDe, quitterBoutique, REGLES, rejouerEtape, reposCourt, reposLongCampagne, sanctuaire, vivants, type Campagne } from './campagne'

export interface OptionsAuto {
  /** Chemin pris aux étapes de 1 à 7 : 0 pour « modérée », 1 pour « élevée ». */
  chemin: 0 | 1
  /** Repos dès qu'un héros vivant passe sous la moitié de ses PV, ou qu'un héros est mort. */
  reposer?: boolean
  /** Prend l'étape sans combat quand elle est proposée, même avec le chemin « modérée » (oui par défaut). */
  sansCombat?: boolean
}

/** Le groupe se repose : un repos long si un héros est mort, sinon un court. */
function reposer(c: Campagne): Campagne {
  const faible = vivants(c).some((f) => f.pv < f.pvMax / 2)
  if (c.morts.length && c.repos.long > 0) return reposLongCampagne(c)
  if (faible && c.repos.courts > 0) return reposCourt(c)
  if (faible && c.repos.long > 0) return reposLongCampagne(c)
  return c
}

/** La carte qui fait le plus de dégâts : le joueur automatique ne sait pas bien se servir des autres. Aucune si aucune ne blesse. */
function meilleureCarte(ids: string[]): string | null {
  const degats = (id: string) => {
    const { attaque, sauvegarde } = CARTES[id]
    return (attaque ? attaque.nombre * attaque.des : 0) + (sauvegarde?.des ?? 0)
  }
  const [id] = [...ids].sort((a, b) => degats(b) - degats(a))
  return degats(id) > 0 ? id : null
}

/** Un combat joué jusqu'au bout par le joueur automatique. */
function jouerCombat(c: Campagne): Campagne {
  const { fiches, monstres, terrain, graine } = combatDe(c)
  let p = nouvellePartie(fiches, monstres, graine, terrain)
  let coups = 0
  while (p.phase === 'heros' || p.phase === 'reaction') {
    p = agir(p, choisir(p))
    if (++coups > 1e6) return abandonnerCombat(c, p.manche)
  }
  return finirCombat(c, p)
}

/** Le marchand : l'objet le plus cher que le groupe peut payer et que quelqu'un peut porter, jusqu'à ce qu'il n'y en ait plus ; puis la sortie. */
function boutique(depart: Campagne): Campagne {
  let c = depart
  for (;;) {
    const objet = [...c.boutique!.objets].sort((a, b) => prixDe(c, b) - prixDe(c, a)).find((o) => prixDe(c, o) <= c.or && porteursDe(c, o).length)
    if (!objet) return quitterBoutique(c)
    c = acheter(choisirAchat(c, objet), objet, porteursDe(c, objet)[0].id)
  }
}

/** L'événement : le choix et le héros qui ont le meilleur modificateur par rapport au DD. */
function evenement(c: Campagne): Campagne {
  const def = EVENEMENTS.find((e) => e.id === c.evenement!.id)!
  const essais = def.choix.flatMap((x, choix) => vivants(c).map((f) => ({ choix, heros: f.id, marge: f.mods[x.carac] - REGLES.dd[x.dd] })))
  const { choix, heros } = essais.sort((a, b) => b.marge - a.marge)[0]
  return continuerEvenement(jouerEvenement(c, choix, heros))
}

/** Joue la campagne jusqu'à sa fin et la rend. */
export function jouerCampagne(depart: Campagne, options: OptionsAuto): Campagne {
  let c = depart
  for (let tour = 0; c.moment !== 'fin'; tour++) {
    if (tour > 200) throw new Error('campagne sans fin')
    if (c.moment === 'ouverture') c = commencer(c)
    else if (c.moment === 'chemin') {
      if (options.reposer !== false) c = reposer(c)
      const sans = c.chemins.findIndex((x) => x.genre !== 'combat')
      c = choisirChemin(c, c.chemins.length === 1 ? 0 : sans >= 0 && (options.sansCombat !== false || options.chemin === 1) ? sans : options.chemin)
    } else if (c.moment === 'combat') c = jouerCombat(c)
    else if (c.moment === 'butin') {
      const objet = c.butin!.objets.find((o) => porteursDe(c, o).length)
      c = objet ? prendreButin(choisirObjet(c, objet), objet, porteursDe(c, objet)[0].id) : passer(c)
    } else if (c.moment === 'niveau') c = passer(c)
    else if (c.moment === 'cartes') c = choisirCarte(c, c.cartes[0].heros, meilleureCarte(c.cartes[0].propositions))
    else if (c.moment === 'marchand') c = boutique(c)
    else if (c.moment === 'sanctuaire') c = sanctuaire(c, 'repos')
    else if (c.moment === 'evenement') c = evenement(c)
    else if (c.moment === 'defaite') c = rejouerEtape(c)
  }
  return c
}
