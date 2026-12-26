import { describe, expect, it } from 'vitest'
import { vueRegles } from '../src/ui/regles'
import { CLES, dictionnaire, type Cle } from '../src/ui/textes'

const compte = (s: string, motif: RegExp) => (s.match(motif) ?? []).length
const marques = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort()
const titres = (html: string) => [...html.matchAll(/<h3>(.*?)<\/h3>/g)].map((m) => m[1])
const sansBalises = (html: string) => html.replace(/<[^>]+>/g, ' ')

const fr = vueRegles('fr')
const en = vueRegles('en')

describe('règles en bref : langue', () => {
  it('critère 1 : l’anglais n’a plus de français (titre, 13 titres de section, paragraphes, bouton)', () => {
    expect(en).toContain('<h2 id="titre-dialogue">Rules in brief</h2>')
    expect(en).toContain('>Close</button>')
    expect(titres(en)).toEqual(['A round', 'Game master mode', 'Fate replaces the die', 'Hit rolls', 'Sacrificing cards', 'Reactions', 'Front and back', 'Cover', 'Hazard zone', 'Hidden trap', 'Spells', 'Legendary monsters', 'Bosses with several phases', 'Combined cards', 'At 0 HP', 'Campaign', 'Playing by touch', 'Playing with the keyboard'])
    for (const mot of ['Règles', 'manche', 'héros', 'Fermer', 'Couvert', 'Une ', 'Piège']) expect(en).not.toContain(mot)
    expect(en).not.toMatch(/\brangs?\b/)
  })
  it('critère 2 : le français garde son texte (titres et extraits de chaque paragraphe)', () => {
    expect(fr).toContain('<h2 id="titre-dialogue">Règles en bref</h2>')
    expect(titres(fr)).toEqual(['Une manche', 'Mode meneur', 'Le destin remplace le dé', 'Toucher', 'Sacrifier des cartes', 'Réactions', 'Avant et arrière', 'Couvert', 'Zone dangereuse', 'Piège caché', 'Sorts', 'Monstres légendaires', 'Boss en plusieurs phases', 'Cartes combinées', 'À 0 PV', 'Campagne', 'Jouer au doigt', 'Jouer au clavier'])
    for (const x of [
      '<p>Les monstres annoncent leurs coups. Vous jouez vos héros',
      'le jeu demande confirmation avant de finir la manche.</p>',
      'la pire.</p>',
      'toucher un ennemi endormi ou paralysé est toujours un critique.</p>',
      '<p>Une attaque ou un sort choisi, vous pouvez sacrifier jusqu’à 2 autres cartes de la main : +3 chacune.</p>',
      'Le bouton « Réactions auto » laisse un héros réagir seul : il joue la carte si elle épargne au moins 5 % des PV maximum',
      '<p>Quand un monstre lance un sort, une carte comme Contresort peut l’arrêter avant qu’il parte.</p>',
      'Reculer expose à une attaque d’opportunité.</p>',
      'ou aucun.</p>',
      'rejouer le combat la remet à son rang de départ.</p>',
      'Rejouer le combat remet le même piège, caché de nouveau.</p>',
      'Fouiller un combat sans piège reste permis, mais l’action est perdue.</p>',
      '<p><strong>Piège des monstres.</strong> Un rang des monstres peut aussi cacher une fosse',
      'Rien ne vous dit où elle est avant qu’elle serve.</p>',
      'Les PV temporaires encaissent les dégâts en premier et ne se cumulent pas.</p>',
      'ses résistances et ses volontés restantes.</p>',
      'Un soin le relève aussitôt, et il peut encore agir.</p>',
      '<button class="principal" data-a="fermer">Fermer</button>',
    ]) expect(fr).toContain(x)
  })
  it('critère 3 : mêmes sections, même ordre, mêmes nombres', () => {
    expect(compte(en, /<h3>/g)).toBe(18)
    expect(compte(fr, /<h3>/g)).toBe(18)
    expect(compte(en, /<p>/g)).toBe(compte(fr, /<p>/g))
    expect(compte(en, /<strong>/g)).toBe(compte(fr, /<strong>/g))
    const nombres = (s: string) => sansBalises(s).replace(/\s+%/g, '%').match(/\d+(?:d\d+)?/g)?.join(' ')
    expect(nombres(en)).toBe(nombres(fr))
    for (const n of ['5', '3', '8', '+2', '1d6', '1d4', '2d6', '12', '10', '11', '15', '20', '7', '+3']) {
      expect(fr).toContain(n)
      expect(en).toContain(n)
    }
    expect(en).toMatch(/5%/)
    expect(en).toMatch(/3 HP/)
    expect(en).toMatch(/8%/)
    expect(en).toMatch(/5 HP/)
  })
  it('critère 4 : sans argument, le français ; une langue ne change pas l’autre', () => {
    expect(vueRegles()).toBe(fr)
    expect(en).not.toBe(fr)
  })
  it('critère 5 : les mots du SRD 5.2.1', () => {
    for (const mot of ['Armor Class (AC)', 'HP', 'Concentration', 'Opportunity Attack', 'Advantage', 'Disadvantage', 'critical hit', 'Wisdom']) expect(en).toContain(mot)
  })
  it('critère 6 : les boutons et les cartes du combat sont cités par leur nom français', () => {
    expect(en).toContain('The “Auto reactions” button lets a hero react on its own')
    expect(en).not.toContain('Réactions auto')
    expect(en).toContain('Contresort (Counterspell)')
  })
  it('critère 7 : les clés regles.* existent dans les deux dictionnaires, avec les mêmes marques', () => {
    const regles = CLES.filter((c) => c.startsWith('regles.'))
    expect(regles.length).toBe(2 + 13 + 17 + 1 + 1 + 2 + 3 + 2 + 2 + 2)
    for (const c of regles) {
      expect(dictionnaire('en')[c as Cle], c).toBeTruthy()
      expect(marques(dictionnaire('en')[c as Cle]), c).toEqual(marques(dictionnaire('fr')[c as Cle]))
    }
  })
  it('critère 8 : le conteneur porte la langue choisie', () => {
    expect(en).toContain('<div class="regles" lang="en">')
    expect(fr).toContain('<div class="regles" lang="fr">')
  })
  it('l’apostrophe typographique reste en français', () => {
    expect(fr).toContain('S’il reste une action')
    expect(en).toContain('fighter’s weapons')
    expect(sansBalises(en)).not.toContain("'")
  })
})
