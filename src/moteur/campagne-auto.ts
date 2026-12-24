// Joue une campagne entière avec le joueur automatique : pour l'équilibrage et les tests.
import { agir, nouvellePartie } from './combat'
import { choisir } from './ia'
import { abandonnerCombat, choisirChemin, choisirObjet, combatDe, finirCombat, passer, porteursDe, prendreButin, rejouerEtape, reposCourt, reposLongCampagne, vivants, type Campagne } from './campagne'

export interface OptionsAuto {
  /** Chemin pris aux étapes de 1 à 7 : 0 pour « modérée », 1 pour « élevée ». */
  chemin: 0 | 1
  /** Repos dès qu'un héros vivant passe sous la moitié de ses PV, ou qu'un héros est mort. */
  reposer?: boolean
}

/** Le groupe se repose : un repos long si un héros est mort, sinon un court. */
function reposer(c: Campagne): Campagne {
  const faible = vivants(c).some((f) => f.pv < f.pvMax / 2)
  if (c.morts.length && c.repos.long > 0) return reposLongCampagne(c)
  if (faible && c.repos.courts > 0) return reposCourt(c)
  if (faible && c.repos.long > 0) return reposLongCampagne(c)
  return c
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

/** Joue la campagne jusqu'à sa fin et la rend. */
export function jouerCampagne(depart: Campagne, options: OptionsAuto): Campagne {
  let c = depart
  for (let tour = 0; c.moment !== 'fin'; tour++) {
    if (tour > 200) throw new Error('campagne sans fin')
    if (c.moment === 'chemin') {
      if (options.reposer !== false) c = reposer(c)
      c = choisirChemin(c, c.chemins.length > 1 ? options.chemin : 0)
    } else if (c.moment === 'combat') c = jouerCombat(c)
    else if (c.moment === 'butin') {
      const objet = c.butin!.objets.find((o) => porteursDe(c, o).length)
      c = objet ? prendreButin(choisirObjet(c, objet), objet, porteursDe(c, objet)[0].id) : passer(c)
    } else if (c.moment === 'niveau') c = passer(c)
    else if (c.moment === 'defaite') c = rejouerEtape(c)
  }
  return c
}
