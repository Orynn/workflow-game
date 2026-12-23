import { describe, expect, it } from 'vitest'
import { ARTICLES, ARTICLES_EN, articleDe, dansLeJeu, recherche, vueCompte, vueResultats, vueSrd } from '../src/ui/srd'

const de = (srd: string) => ARTICLES.find((a) => a.id === articleDe(srd))!
const MOTS_FR = ['Consulter', 'Chercher', 'Partie', 'Toutes', 'Fermer', 'Retour', 'Montrer les', 'Dans le jeu', 'Texte officiel', 'Langue du SRD', 'En français', 'Jouable', 'fidèle au SRD', 'version simplifiée', 'Rien ']
const remise = () => Object.assign(recherche, { texte: '', partie: '', tout: false, pile: [], langue: 'fr', lecture: null })
const sansFrancais = (html: string) => { for (const m of MOTS_FR) expect(html, m).not.toContain(m) }

describe('interface du SRD dans la langue choisie', () => {
  it('la recherche en anglais n’a aucun mot français d’interface', () => {
    Object.assign(recherche, { texte: 'fireball', langue: 'en' })
    const html = vueSrd()
    for (const x of ['Browse the SRD', 'Search', 'Part', 'All', 'Close', 'SRD language', 'fireball, prone…', 'Official English text', '23 articles']) expect(html).toContain(x)
    sansFrancais(html.replace('>Français<', '><'))
    remise()
  })

  it('« Show the N others » et le pluriel, dans les deux langues', () => {
    Object.assign(recherche, { texte: '', langue: 'en' })
    expect(vueResultats()).toMatch(/>Show the \d+ others</)
    Object.assign(recherche, { texte: 'fireball' })
    expect(vueCompte()).toBe('23 articles')
    Object.assign(recherche, { texte: 'fireball', partie: 'Sorts' })
    expect(vueCompte()).toBe('2 articles')
    recherche.texte = 'delayed blast'
    expect(vueCompte()).toBe('1 article')
    Object.assign(recherche, { texte: de('Delayed Blast Fireball').nom, langue: 'fr' })
    expect(vueCompte()).toBe('1 article')
    remise()
  })

  it('le repli est dit dans la langue choisie, dans les deux sens', () => {
    Object.assign(recherche, { texte: 'boule de feu', langue: 'en' })
    expect(vueCompte()).toMatch(/^Nothing in English\. \d+ articles? in French:$/)
    Object.assign(recherche, { texte: 'heavily obscured', langue: 'fr' })
    expect(vueCompte()).toMatch(/^Rien en français\. \d+ articles? en anglais :$/)
    Object.assign(recherche, { texte: 'xyzzy', langue: 'en' })
    expect(vueCompte()).toBe('Nothing matches, in English or in French. Try a single word, or all the parts.')
    recherche.langue = 'fr'
    expect(vueCompte()).toContain('Rien ne correspond')
    remise()
  })

  it('un article lu par repli garde l’interface de la langue choisie', () => {
    Object.assign(recherche, { langue: 'en', pile: ['sorts-boule-de-feu'], lecture: 'fr' })
    const html = vueSrd()
    expect(html).toContain('>Boule de feu</h2>')
    for (const x of ['Back to search', 'In English: <span lang="en">Fireball</span>', 'Official French text, laid out for the game.', 'In the game', '>Close<', 'SRD language']) expect(html).toContain(x)
    Object.assign(recherche, { langue: 'fr', pile: ['sorts-boule-de-feu'], lecture: 'en' })
    const fr = vueSrd()
    for (const x of ['>Fireball</h2>', 'Retour à la recherche', 'Texte officiel anglais, mis en page pour le jeu.', 'En français : <span lang="fr">Boule de feu</span>']) expect(fr).toContain(x)
    remise()
  })

  it('le retour vers un article cité est dit dans la langue choisie', () => {
    Object.assign(recherche, { langue: 'en', pile: ['sorts-boule-de-feu', 'glossaire-a-terre'], lecture: null })
    expect(vueSrd()).toContain('Back: <span lang="en">Fireball</span>')
    Object.assign(recherche, { langue: 'fr' })
    expect(vueSrd()).toContain('Retour : <span lang="fr">Boule de feu</span>')
    remise()
  })

  it('en français, les textes restent mot pour mot', () => {
    Object.assign(recherche, { texte: 'gobelin', partie: 'Monstres' })
    const html = vueSrd()
    for (const x of ['>Consulter le SRD<', 'Chercher<input', 'placeholder="boule de feu, à terre…"', 'Partie<select', '>Toutes<', '>Fermer<', 'aria-label="Langue du SRD"', 'Texte officiel français, mis en page pour le jeu.']) expect(html).toContain(x)
    Object.assign(recherche, { texte: '', partie: '' })
    expect(vueResultats()).toMatch(/>Montrer les \d+ autres</)
    remise()
  })

  it('« Dans le jeu » : phrases fixes traduites, noms de cartes et d’objets du jeu inchangés', () => {
    expect(dansLeJeu(de('Fireball'), 'en')[0]).toMatch(/^Playable, faithful to the SRD\. Card “Boule de feu”: /)
    expect(dansLeJeu(de('Fireball'))[0]).toMatch(/^Jouable, fidèle au SRD\. Carte « Boule de feu » : /)
    expect(dansLeJeu(de('Alarm'), 'en')[0]).toBe('No card: too long to cast during a combat.')
    expect(dansLeJeu(de('Alarm'))[0]).toBe('Pas de carte : trop long à lancer pendant un combat.')
    const lame = dansLeJeu(de('Flame Tongue'), 'en').join()
    expect(lame).toContain('“Langue de feu”')
    expect(lame).not.toContain('« ')
    const monstre = dansLeJeu(de('Goblin Warrior'), 'en')
    expect(monstre).toHaveLength(2)
    for (const x of monstre) expect(x).toMatch(/^“.+”, (faithful to the SRD|in a simplified version: some of its abilities are not played)\.$/)
  })

  it('le résumé « N versions » est traduit', () => {
    const plusieurs = ARTICLES.find((a) => dansLeJeu(a).length > 3)
    if (!plusieurs) return
    Object.assign(recherche, { langue: 'en', pile: [plusieurs.id], lecture: null })
    expect(vueSrd()).toMatch(/In the game: \d+ versions/)
    recherche.langue = 'fr'
    expect(vueSrd()).toMatch(/Dans le jeu : \d+ versions/)
    remise()
  })

  it('un objet simplifié dit sa version simplifiée en anglais', () => {
    const simple = ARTICLES.find((a) => a.partie === 'Objets magiques' && dansLeJeu(a).some((x) => x.includes('version simplifiée')))!
    expect(simple).toBeTruthy()
    const en = dansLeJeu(simple, 'en').join()
    expect(en).toContain('in a simplified version: ')
    expect(en).not.toContain('version simplifiée')
  })

  it('un article sans équivalent dans l’autre langue n’a pas de ligne « En … »', () => {
    const seul = ARTICLES.find((a) => !ARTICLES_EN.some((b) => b.id === a.id))
    if (!seul) return
    Object.assign(recherche, { langue: 'en', pile: [seul.id], lecture: 'fr' })
    expect(vueSrd()).not.toContain('In English')
    remise()
  })
})
