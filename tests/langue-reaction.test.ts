import { describe, expect, it } from 'vitest'
import { CARTES } from '../src/moteur/cartes'
import { agir, emplacementUtilise, nouvellePartie, profilDe, texteAttaque } from '../src/moteur/combat'
import { nouvelleFiche } from '../src/moteur/fiches'
import type { Partie, Resultat } from '../src/moteur/types'
import { vueReaction, type VueCombat } from '../src/ui/combat'
import { esc } from '../src/ui/html'
import { nomCarte, nomCombattant } from '../src/ui/noms'
import { texteCarte } from '../src/ui/textes-cartes'
import { CLES, dictionnaire } from '../src/ui/textes'

type L = 'fr' | 'en' | undefined

/** Un archer gobelin touche le guerrier ; guerrier et magicien ont une réaction en main. */
function partieCoup(monstre = 'gobelin-archer', nomHeros?: string, cible: 'guerrier' | 'magicien' = 'guerrier'): Partie {
  const p = nouvellePartie([nouvelleFiche('guerrier'), nouvelleFiche('magicien')], [monstre], 1)
  const mains: Record<string, string[]> = { guerrier: ['parade'], magicien: ['bouclier'] }
  for (const h of p.heros) Object.assign(h, { pioche: [], defausse: [], main: mains[h.classe].map((carte, i) => ({ uid: `${h.id}${i}`, carte })) })
  if (nomHeros) p.heros[0].nom = nomHeros
  p.monstres[0].intention = { attaque: 0, cible }
  p.destin.monstres = [15]
  const q = agir(p, { type: 'fin' })
  expect(q.phase).toBe('reaction')
  return q
}
const vue = (partie: Partie, langue: L, auto: string[] = []): VueCombat => ({ partie, actif: partie.heros[0].id, choisie: null, effort: [], scene: null, message: '', examine: null, rapide: false, auto, langue })
const avecResultat = (r: Resultat) => { const p = partieCoup(); p.attente!.resultat = r; return p }
/** Un sort du liche (la 3e attaque : boule de feu, sur un rang) lancé sur le héros d'avant ou d'arrière. */
function partieSort(attaque: number, rang: 'avant' | 'arriere' = 'avant'): Partie {
  const p = partieCoup('liche')
  p.heros[0].rang = rang
  p.attente!.coup.attaque = attaque
  p.attente!.sort = true
  return p
}
const actions = (html: string) => [...html.matchAll(/data-a="([\w-]+)"/g)].map((m) => m[1])
const attrs = (html: string, nom: string) => [...html.matchAll(new RegExp(`data-${nom}="([^"]*)"`, 'g'))].map((m) => m[1])
const marques = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort()

/** Copie de l'ancien rendu français, avant le ticket. */
function reference(v: VueCombat): string {
  const p = v.partie
  const x = p.attente!
  const m = p.monstres.find((y) => y.id === x.coup.monstre)!
  const h = p.heros.find((y) => y.id === x.cible)!
  const vues = new Set<string>()
  const options = x.options.filter((o) => {
    const k = o.heros + p.heros.find((y) => y.id === o.heros)!.main.find((c) => c.uid === o.uid)!.carte
    return !vues.has(k) && vues.add(k)
  })
  const a = profilDe(m).attaques[x.coup.attaque]
  const annonce = x.sort ? `${esc(m.nom)} lance <strong>${a.nom}</strong>${a.type === 'soutien' ? '' : ` sur ${a.type === 'souffle' && !a.seul ? `l’${h.rang === 'avant' ? 'avant' : 'arrière'}` : esc(h.nom)}${a.des + a.plus > 0 ? ` : ${texteAttaque(a)} dégâts` : ''}`}.` : ''
  return `<div class="scene reagir"><h2>Réagir ?</h2><p>${annonce || `${esc(m.nom)} ${x.resultat === 'effleure' ? 'effleure' : x.resultat === 'critique' ? 'porte un coup critique à' : 'touche'} ${esc(h.nom)} : <strong>${x.degats} dégâts</strong> (il reste ${h.pv} PV).`}</p>
      ${options.map((o, i) => {
        const qui = p.heros.find((y) => y.id === o.heros)!
        const c = CARTES[qui.main.find((y) => y.uid === o.uid)!.carte]
        return `<button class="option ${qui.classe}" data-a="reagir" data-id="${o.heros}" data-uid="${o.uid}" data-cle="reagir-${o.uid}" data-bulle="carte|${o.heros}|${o.uid}" aria-keyshortcuts="${i + 1}"><span class="num" aria-hidden="true">${i + 1}</span><span><strong>${c.nom}</strong> (${esc(qui.nom)})<small>${c.texte}${c.emplacement ? ` Coûte un sort de niveau ${emplacementUtilise(qui, c)! + 1}.` : ''}</small></span></button>`
      }).join('')}
      <button class="secondaire" data-a="laisser" data-cle="laisser" aria-keyshortcuts="L">${x.sort ? 'Laisser partir le sort' : 'Encaisser le coup'}</button>
      ${[...new Set(x.options.map((o) => o.heros))].filter((id) => !v.auto.includes(id)).map((id) => `<button class="lien" data-bulle="aide|auto" data-a="auto" data-id="${id}" data-cle="auto-${id}">Activer les réactions automatiques de ${esc(p.heros.find((y) => y.id === id)!.nom)}</button>`).join('')}</div>`
}
/** Le rendu actuel sans les icônes, pour le comparer à la copie. */
const sansIcone = (html: string) => html.replace(/<svg[\s\S]*?<\/svg>|<img[^>]*>/g, '').replace(/(<button class="option[^>]*>)<[^>]*>(?=<span>)/g, '$1')

const motsFrancais = /Réagir|touche|effleure|dégâts|Encaisser|Activer|PV|Coûte|Laisser|lance/

describe('fenêtre « Réagir ? » traduite', () => {
  it('1. anglais : titre, phrase, bouton et lien', () => {
    const h = vueReaction(vue(partieCoup(), 'en'))
    expect(h).toContain('<h2 lang="en">React?</h2>')
    expect(h).toMatch(/<p lang="en">Goblin archer hits Brunhild: <strong>\d+ damage<\/strong> \(\d+ HP left\)\.<\/p>/)
    expect(h).toContain('Take the hit')
    expect(h).toContain('Turn on automatic reactions for ')
    // hors du texte des cartes, qui reste français
    expect(h.replace(/<button class="option[\s\S]*?<\/button>/g, '')).not.toMatch(motsFrancais)
  })
  it('2. trois phrases de coup, dégâts en gras, dans les deux langues', () => {
    for (const [r, fr, en] of [['touche', 'touche', 'hits'], ['effleure', 'effleure', 'grazes'], ['critique', 'porte un coup critique à', 'lands a critical hit on']] as const) {
      const p = avecResultat(r)
      const d = p.attente!.degats
      const pv = p.heros.find((x) => x.id === p.attente!.cible)!
      expect(vueReaction(vue(p, 'fr'))).toContain(`Gobelin archer ${fr} ${pv.nom} : <strong>${d} dégâts</strong> (il reste ${pv.pv} PV).`)
      expect(vueReaction(vue(p, 'en'))).toContain(`Goblin archer ${en} ${nomCombattant(pv, 'en')}: <strong>${d} damage</strong> (${pv.pv} HP left).`)
    }
  })
  it('3. sort : sur un héros, avec et sans dégâts, sur un rang, soutien', () => {
    const liche = profilDe(partieCoup('liche').monstres[0])
    const iBoule = liche.attaques.findIndex((a) => a.nom === 'Boule de feu')
    const iDoigt = liche.attaques.findIndex((a) => a.nom === 'Doigt de mort')
    const boule = liche.attaques[iBoule]
    const degats = texteAttaque(boule)
    const avant = vueReaction(vue(partieSort(iBoule, 'avant'), 'en'))
    expect(avant).toContain(`<p lang="en">Lich casts <strong>Fireball</strong> on the front: ${degats} damage.</p>`)
    expect(avant).toContain('Let the spell through')
    expect(vueReaction(vue(partieSort(iBoule, 'arriere'), 'en'))).toContain('on the back: ')
    expect(vueReaction(vue(partieSort(iDoigt), 'en'))).toMatch(/Lich casts <strong>Finger of Death<\/strong> on Brunhild: [\d.]+ damage\./)
    expect(vueReaction(vue(partieSort(iBoule, 'avant'), 'fr'))).toContain(`Liche lance <strong>Boule de feu</strong> sur l’avant : ${degats} dégâts.`)
    // sans dégâts et soutien : le profil est modifié le temps du test
    const a = liche.attaques[iDoigt]
    const copie = { ...a }
    try {
      Object.assign(a, { des: 0, plus: 0 })
      expect(vueReaction(vue(partieSort(iDoigt), 'en'))).toContain('Lich casts <strong>Finger of Death</strong> on Brunhild.</p>')
      expect(vueReaction(vue(partieSort(iDoigt), 'fr'))).toContain('Liche lance <strong>Doigt de mort</strong> sur Brunehaut.</p>')
      a.type = 'soutien'
      expect(vueReaction(vue(partieSort(iDoigt), 'en'))).toContain('Lich casts <strong>Finger of Death</strong>.</p>')
      expect(vueReaction(vue(partieSort(iDoigt), 'fr'))).toContain('Liche lance <strong>Doigt de mort</strong>.</p>')
    } finally {
      Object.assign(a, copie)
    }
  })
  it('4. emplacement : phrase traduite, carte intacte', () => {
    const p = partieCoup('gobelin-archer', undefined, 'magicien')
    const mage = p.heros.find((x) => x.classe === 'magicien')!
    const c = CARTES.bouclier
    const n = emplacementUtilise(mage, c)! + 1
    const en = vueReaction(vue(p, 'en'))
    expect(en).toContain(`${texteCarte(c, 'en')} <span lang="en">Uses a level ${n} spell slot.</span>`)
    expect(en).toContain(`<strong lang="en">${nomCarte(c, 'en')}</strong> (${nomCombattant(mage, 'en')})`)
    expect(en).not.toContain('lang="fr"')
    expect(vueReaction(vue(p, 'fr'))).toContain(`${c.texte} <span>Coûte un sort de niveau ${n}.</span>`)
  })
  it('5. français identique à la copie de référence', () => {
    const cas: Partie[] = [partieCoup(), avecResultat('effleure'), avecResultat('critique')]
    const liche = profilDe(partieCoup('liche').monstres[0])
    for (const nom of ['Boule de feu', 'Doigt de mort']) for (const rang of ['avant', 'arriere'] as const) cas.push(partieSort(liche.attaques.findIndex((a) => a.nom === nom), rang))
    for (const p of cas) {
      const v = vue(p, 'fr')
      expect(sansIcone(vueReaction(v).replace(/ <span>(Coûte[^<]*)<\/span>/g, ' $1'))).toBe(sansIcone(reference(v)))
    }
  })
  it('6. une vue sans langue donne le français', () => {
    const p = partieCoup()
    expect(vueReaction(vue(p, undefined))).toBe(vueReaction(vue(p, 'fr')))
  })
  it('7. lang="en" en anglais, pas en français, pas sur les options', () => {
    const p = partieCoup()
    const en = vueReaction(vue(p, 'en'))
    const fr = vueReaction(vue(p, 'fr'))
    expect(fr).not.toContain('lang=')
    for (const b of en.match(/<button class="option[^>]*>/g)!) expect(b).not.toContain('lang=')
    expect(en).toMatch(/<h2 lang="en">/)
    expect(en).toMatch(/data-a="laisser" data-cle="laisser" aria-keyshortcuts="L" lang="en"/)
    expect(en).toMatch(/data-a="auto" data-id="[\w-]+" data-cle="auto-[\w-]+" lang="en"/)
  })
  it('8. mêmes data-a, data-id, data-uid, data-cle, data-bulle dans les deux langues', () => {
    const p = partieCoup()
    const fr = vueReaction(vue(p, 'fr'))
    const en = vueReaction(vue(p, 'en'))
    expect(actions(en)).toEqual(actions(fr))
    for (const k of ['id', 'uid', 'cle', 'bulle']) expect(attrs(en, k)).toEqual(attrs(fr, k))
    expect(actions(fr)).toEqual(['reagir', 'laisser', 'auto'])
    expect(attrs(fr, 'cle')).toContain('laisser')
  })
  it('9. clés combat.reagir.* dans les deux dictionnaires, mêmes marques', () => {
    const c = CLES.filter((x) => x.startsWith('combat.reagir.'))
    for (const k of ['titre', 'touche', 'effleure', 'critique', 'degats', 'sort.soutien', 'sort.cible', 'sort.cible.degats', 'rang.avant', 'rang.arriere', 'emplacement', 'encaisser', 'laisser', 'auto']) expect(c).toContain(`combat.reagir.${k}`)
    const fr = dictionnaire('fr')
    const en = dictionnaire('en')
    for (const k of c) {
      expect(en[k]).toBeTruthy()
      expect(marques(en[k])).toEqual(marques(fr[k]))
    }
  })
  it('nom de héros ou de monstre échappé', () => {
    const p = partieCoup('gobelin-archer', 'Bru<n> & Co')
    for (const l of ['fr', 'en'] as const) {
      const h = vueReaction(vue(p, l))
      expect(h).toContain(esc('Bru<n> & Co'))
      expect(h).not.toContain('Bru<n>')
    }
  })
  it('tous les héros en automatique : aucun lien', () => {
    const p = partieCoup()
    const h = vueReaction(vue(p, 'en', p.heros.map((x) => x.id)))
    expect(attrs(h, 'cle').filter((c) => c.startsWith('auto-'))).toEqual([])
    expect(h).not.toContain('automatic reactions')
  })
  it('héros à 0 PV après le coup', () => {
    const p = partieCoup()
    p.heros.find((x) => x.id === p.attente!.cible)!.pv = 0
    expect(vueReaction(vue(p, 'en'))).toContain('(0 HP left).')
    expect(vueReaction(vue(p, 'fr'))).toContain('(il reste 0 PV).')
  })
})
