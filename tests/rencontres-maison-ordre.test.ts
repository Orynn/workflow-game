// Ticket #147 : copier une rencontre maison, la monter et la descendre.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enregistrerMonstresMaison } from '../src/moteur/monstres-maison'
import { BORNES, copierRencontre, deplacerRencontre, type RencontreMaison } from '../src/moteur/rencontres-maison'
import { exporter, lirePartage } from '../src/moteur/partage'
import { filtre, vueCombatLibre } from '../src/ui/accueil'
import { charger, sauver, type Reglages } from '../src/ui/stockage'
import { dictionnaire } from '../src/ui/textes'

let contenu: string | null = null
beforeEach(() => {
  contenu = null
  vi.stubGlobal('localStorage', { getItem: () => contenu, setItem: (_: string, v: string) => { contenu = v } })
})
afterEach(() => {
  enregistrerMonstresMaison([])
  filtre.texte = filtre.type = filtre.force = ''
})

const rencontre = (n: number, nom = `Rencontre ${n}`, monstres = ['gobelin']): RencontreMaison => ({ id: `maison-rencontre-${n}`, nom, monstres })
const reglages = (plus: Partial<Reglages> = {}): Reglages => ({ ...charger(), rencontre: 'libre', ...plus })
const trois = (): RencontreMaison[] => [rencontre(1, 'A'), { ...rencontre(2, 'B', ['ogre', 'gobelin', 'gobelin']), terrain: {} }, rencontre(3, 'C')]

describe('copierRencontre', () => {
  it('la copie est juste sous l’original : identifiant neuf, même troupe, même terrain non partagé', () => {
    const avant = trois()
    const apres = copierRencontre(avant, 'maison-rencontre-2', '(copie)')
    expect(apres.map((x) => x.nom)).toEqual(['A', 'B', 'B (copie)', 'C'])
    expect(apres[2].id).toBe('maison-rencontre-4')
    expect(apres[2].monstres).toEqual(['ogre', 'gobelin', 'gobelin'])
    expect(apres[2].monstres).not.toBe(apres[1].monstres)
    expect(apres[2].terrain).toEqual({})
    expect(apres[2].terrain).not.toBe(apres[1].terrain)
    expect(avant).toHaveLength(3)
  })
  it('sans terrain : pas de clé terrain', () => {
    expect('terrain' in copierRencontre(trois(), 'maison-rencontre-1', '(copie)')[1]).toBe(false)
  })
  it('« (copie) 2 », copie d’une copie, casse et accents', () => {
    let l = copierRencontre([rencontre(1, 'Éclat')], 'maison-rencontre-1', '(copie)')
    l = copierRencontre(l, 'maison-rencontre-1', '(copie)')
    expect(l.map((x) => x.nom)).toEqual(['Éclat', 'Éclat (copie) 2', 'Éclat (copie)'])
    expect(copierRencontre([rencontre(1, 'A'), rencontre(2, 'a (COPIE)')], 'maison-rencontre-1', '(copie)')[1].nom).toBe('A (copie) 2')
  })
  it('un nom de 40 caractères est coupé, le suffixe reste entier', () => {
    const copie = copierRencontre([rencontre(1, 'x'.repeat(40))], 'maison-rencontre-1', '(copie)')[1].nom
    expect(copie.length).toBeLessThanOrEqual(BORNES.nomMax)
    expect(copie.endsWith(' (copie)')).toBe(true)
  })
  it('liste pleine ou identifiant inconnu : liste inchangée ; 19 → 20 permis', () => {
    const pleine = Array.from({ length: BORNES.total }, (_, i) => rencontre(i + 1))
    expect(copierRencontre(pleine, 'maison-rencontre-1', '(copie)')).toBe(pleine)
    const l = trois()
    expect(copierRencontre(l, 'inconnu', '(copie)')).toBe(l)
    expect(copierRencontre(pleine.slice(1), 'maison-rencontre-2', '(copie)')).toHaveLength(BORNES.total)
  })
})

describe('deplacerRencontre', () => {
  it('haut, bas, extrémités, id inconnu', () => {
    const l = trois()
    expect(deplacerRencontre(l, 'maison-rencontre-3', -1).map((x) => x.nom)).toEqual(['A', 'C', 'B'])
    expect(deplacerRencontre(l, 'maison-rencontre-1', 1).map((x) => x.nom)).toEqual(['B', 'A', 'C'])
    expect(deplacerRencontre(l, 'maison-rencontre-1', -1)).toBe(l)
    expect(deplacerRencontre(l, 'maison-rencontre-3', 1)).toBe(l)
    expect(deplacerRencontre(l, 'inconnu', 1)).toBe(l)
  })
  it('une seule rencontre : rien ne bouge', () => {
    const seule = [rencontre(1)]
    expect(deplacerRencontre(seule, 'maison-rencontre-1', 1)).toBe(seule)
    expect(deplacerRencontre(seule, 'maison-rencontre-1', -1)).toBe(seule)
  })
  it('les autres champs sont intacts ; deux pas de suite ne sortent pas de la liste', () => {
    const l = trois()
    const deux = deplacerRencontre(deplacerRencontre(l, 'maison-rencontre-2', -1), 'maison-rencontre-2', -1)
    expect(deux.map((x) => x.id)).toEqual(['maison-rencontre-2', 'maison-rencontre-1', 'maison-rencontre-3'])
    expect(deux[0]).toBe(l[1])
  })
})

describe('ordre enregistré', () => {
  it('l’ordre est gardé par le navigateur et par le fichier de sauvegarde', () => {
    const ordre = deplacerRencontre(trois(), 'maison-rencontre-3', -1)
    sauver(reglages({ rencontresMaison: ordre }))
    expect(charger().rencontresMaison.map((x) => x.nom)).toEqual(['A', 'C', 'B'])
    const p = exporter({ fiches: [], cartesMaison: [], monstresMaison: [], rencontresMaison: ordre })
    const lu = lirePartage(JSON.stringify(p))
    expect(lu.ok && lu.partage.rencontresMaison.map((x) => x.nom)).toEqual(['A', 'C', 'B'])
  })
})

describe('à l’écran', () => {
  it('sept boutons par ligne, avec aria-label, dans les deux langues ; grisés aux extrémités', () => {
    for (const [langue, copier] of [['fr', 'Copier la rencontre A'], ['en', 'Copy the encounter A']] as const) {
      const v = vueCombatLibre(reglages({ langue, rencontresMaison: trois() }))
      expect(v.match(/data-a="rencontre-(charger|copier|monter|descendre|renommer|remplacer|supprimer)"/g)).toHaveLength(21)
      expect(v).toContain(`aria-label="${copier}"`)
      expect(v).toMatch(/data-cle="rencontre-monter-maison-rencontre-1" aria-label="[^"]+ — [^"]+" disabled aria-disabled="true"/)
      expect(v).toMatch(/data-cle="rencontre-descendre-maison-rencontre-3" aria-label="[^"]+ — [^"]+" disabled aria-disabled="true"/)
      expect(v).not.toMatch(/data-cle="rencontre-monter-maison-rencontre-2"[^>]*disabled/)
      expect(v).toContain('id="rencontre-copiee" role="status"')
    }
  })
  it('« Copier » est grisé à 20 rencontres, avec sa raison', () => {
    const v = vueCombatLibre(reglages({ rencontresMaison: Array.from({ length: BORNES.total }, (_, i) => rencontre(i + 1)) }))
    expect(v.match(/data-a="rencontre-copier"[^>]*disabled aria-disabled="true" aria-describedby="rencontre-etat"/g)).toHaveLength(BORNES.total)
    expect(v).toContain('id="rencontre-etat"')
  })
  it('19 rencontres : « Copier » permis', () => {
    const v = vueCombatLibre(reglages({ rencontresMaison: Array.from({ length: BORNES.total - 1 }, (_, i) => rencontre(i + 1)) }))
    expect(v).not.toMatch(/data-a="rencontre-copier"[^>]*disabled/)
  })
  it('une seule rencontre : « Monter » et « Descendre » grisés', () => {
    const v = vueCombatLibre(reglages({ rencontresMaison: [rencontre(1)] }))
    expect(v).toMatch(/data-a="rencontre-monter"[^>]*disabled/)
    expect(v).toMatch(/data-a="rencontre-descendre"[^>]*disabled/)
  })
  it('<, & et guillemets dans le nom sont échappés', () => {
    const v = vueCombatLibre(reglages({ rencontresMaison: [rencontre(1, 'A<b>&"x"')] }))
    expect(v).not.toContain('A<b>')
    expect(v).toContain('Copier la rencontre A&#60;b&#62;&#38;&#34;x&#34;')
  })
  it('les clés existent dans les deux langues', () => {
    for (const k of ['copier', 'copier.nom', 'copiee', 'monter', 'monter.nom', 'descendre', 'descendre.nom', 'haut', 'bas']) {
      expect(dictionnaire('fr')[`rencontreMaison.${k}` as never]).toBeTruthy()
      expect(dictionnaire('en')[`rencontreMaison.${k}` as never]).toBeTruthy()
    }
  })
})
