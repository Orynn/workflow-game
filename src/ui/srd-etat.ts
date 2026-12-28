// État de la consultation du SRD, à part de ses textes : le jeu le connaît dès le démarrage, sans les charger.
import type { Langue } from './textes'

/** `langue` : celle que le joueur a choisie. `pile` : les articles ouverts l'un depuis l'autre, le dernier est à l'écran. `lecture` : langue des articles ouverts, quand la recherche a trouvé dans l'autre langue. */
export const recherche = { texte: '', partie: '', tout: false, pile: [] as string[], langue: 'fr' as Langue, lecture: null as Langue | null }
export const langueLue = (): Langue => recherche.lecture ?? recherche.langue
