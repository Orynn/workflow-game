// L'ancien écran d'accueil est devenu un menu et cinq écrans. Pour vérifier que rien de l'ancien accueil n'a disparu,
// `vueAccueil` rend tout ensemble : le menu, « Combat libre », « Campagne », « Mes héros », « Règles » et « Options ».
import { vueCombatLibre, vueHeros, vueLectures, vueOptions } from '../src/ui/accueil'
import { vueCampagnes } from '../src/ui/campagne-carte'
import { vueMenu } from '../src/ui/menu'
import type { Reglages } from '../src/ui/stockage'

export const vueAccueil = (r: Reglages): string => [vueMenu, vueCampagnes, vueCombatLibre, vueHeros, vueLectures, vueOptions].map((vue) => vue(r)).join('\n')
