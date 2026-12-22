import { BASES, CARTES, cartesDe } from '../moteur/cartes'
import { accepteEffort, apercu, bonusAttaque, caActuelle, cibleReelle, ciblesPossibles, ddSorts, debout, EFFORT, EFFORT_MAX, menace, modeIntention, NOMS_ETATS, profilDe, refusCarte, texteAttaque } from '../moteur/combat'
import { INFOS } from '../moteur/fiches'
import type { Carte, Combattant, Etat, Evenement, Heros, Monstre, Partie, Rang } from '../moteur/types'
import { esc, icone, pourcent, signe } from './html'

export const BASE = 'base'

export interface VueCombat {
  partie: Partie
  actif: string
  /** uid de la carte choisie, ou BASE. */
  choisie: string | null
  effort: string[]
  /** Événement rejoué en ce moment ; null quand le joueur a la main. */
  scene: Evenement | null
  message: string
  examine: string | null
  rapide: boolean
  /** Héros dont les réactions sont automatiques. */
  auto: string[]
}

const TYPES = { action: 'Action', bonus: 'Action bonus', reaction: 'Réaction', libre: 'Libre' }
const RESULTATS = { critique: 'Critique', touche: 'Touché', effleure: 'Effleuré', rate: 'Raté', reussie: 'Résiste', manquee: 'Échec' }

export function carteChoisie(v: VueCombat): Carte | null {
  const h = v.partie.heros.find((x) => x.id === v.actif)
  if (!h || !v.choisie) return null
  if (v.choisie === BASE) return BASES[h.classe]
  const c = h.main.find((x) => x.uid === v.choisie)
  return c ? CARTES[c.carte] : null
}

const etats = (c: Combattant) => (Object.keys(c.etats) as Etat[]).map((e) => `<span class="etat">${NOMS_ETATS[e]}</span>`).join('')

const barre = (pv: number, max: number) => `<span class="barre"><i style="width:${(pv / max) * 100}%"></i></span>`

function figure(v: VueCombat, c: Heros | Monstre, cibles: string[], carte: Carte | null): string {
  const p = v.partie
  const pv = v.scene?.pvs[c.id] ?? c.pv
  const heros = c.camp === 'heros'
  const cible = cibles.includes(c.id)
  const s = v.scene
  const effet = s?.cible === c.id && s.montant ? `<span class="chiffre ${s.genre}">${s.genre === 'soin' ? '+' : '−'}${s.montant}</span>` : ''
  let bas = ''
  if (heros) bas = c.mort ? '<span class="annonce">mort</span>' : pv === 0 ? `<span class="annonce">${c.succes >= 3 ? 'stable' : `inconscient, ${c.succes} succès, ${c.echecs} échec${c.echecs > 1 ? 's' : ''}`}</span>` : ''
  else if (cible && carte && accepteEffort(carte) || cible && carte?.auto) {
    const a = apercu(p, p.heros.find((h) => h.id === v.actif)!, carte!, c as Monstre, v.effort.length)
    const motifs = [...a.pour.map((x) => `avantage : ${x}`), ...a.contre.map((x) => `désavantage : ${x}`)].join(', ')
    bas = `<span class="chances"><span><b>${pourcent(a.touche)}</b>${a.degats ? ` : ${a.degats} PV` : ''}</span>${a.effleure > 0.005 && a.moitie ? `<small>${pourcent(a.effleure)} : ${a.moitie} PV</small>` : ''}${a.nombre > 1 ? `<small>${a.nombre} attaques</small>` : ''}${motifs ? `<small>${motifs}</small>` : ''}</span>`
  } else if (!heros && pv > 0 && c.intention && (v.scene || p.phase === 'heros' || p.phase === 'reaction')) {
    const a = profilDe(c).attaques[c.intention.attaque]
    const h = cibleReelle(p, c)
    const mode = modeIntention(p, c)
    const fuit = c.etats.endormi || c.etats.effraye
    bas = fuit ? '<span class="annonce">n’agira pas</span>' : `<span class="annonce">${icone(a.icone)}<span>${texteAttaque(a)} sur ${a.type === 'souffle' ? `l’${h?.rang === 'avant' ? 'avant' : 'arrière'}` : esc(h?.nom ?? '')}${mode ? `, ${mode > 0 ? 'avantage' : 'désavantage'}` : ''}</span></span>`
  }
  const nomIcone = heros ? INFOS[c.classe].icone : profilDe(c).icone
  return `<button class="figure ${heros ? c.classe : 'monstre'}" data-a="figure" data-id="${c.id}" data-cle="fig-${c.id}" data-cible="${cible}" data-tombe="${pv === 0}" data-actif="${heros && c.id === v.actif}" data-frappe="${s?.auteur === c.id}" data-touche="${s?.cible === c.id && s.genre === 'degats'}" aria-label="${esc(`${c.nom}, ${pv} PV sur ${c.pvMax}, classe d’armure ${caActuelle(c)}${cible ? ', cible possible' : ''}`)}">
    <span class="dessin">${icone(pv === 0 ? 'death-skull' : nomIcone)}<span class="ca">${icone('round-shield')}<b>${caActuelle(c)}</b></span>${effet}</span>
    <span class="infos"><strong>${esc(c.nom)}</strong><span class="vie">${barre(pv, c.pvMax)}<span class="pv">${pv}/${c.pvMax}</span></span>${bas}<span class="etats">${etats(c)}</span></span>
  </button>`
}

function rang(v: VueCombat, camp: 'heros' | 'monstres', r: Rang, cibles: string[], carte: Carte | null): string {
  const l = (v.partie[camp] as (Heros | Monstre)[]).filter((c) => c.rang === r)
  return `<div class="rang ${camp} ${r}" role="group" aria-label="${camp === 'heros' ? 'Héros' : 'Monstres'}, ${r === 'avant' ? 'avant' : 'arrière'}"><span class="nom-rang">${r === 'avant' ? 'Avant' : 'Arrière'}</span><div>${l.map((c) => figure(v, c, cibles, carte)).join('')}</div></div>`
}

/** Les 20 cartes du destin : pleines si elles restent dans la pioche. */
function destin(nom: string, pioche: number[]) {
  const reste = pioche.length || 20
  const hautes = pioche.length ? pioche.filter((x) => x > 10).length : 10
  return `<div class="pioche"><span>${nom} : ${reste} cartes, dont ${hautes} au-dessus de 10</span><span class="crans" aria-hidden="true">${Array.from({ length: 20 }, (_, i) => `<i data-reste="${!pioche.length || pioche.includes(i + 1)}" title="${i + 1}"></i>`).join('')}</span></div>`
}

function scene(v: VueCombat): string {
  const p = v.partie
  if (v.scene) {
    const e = v.scene
    const d = e.destin
    return `<div class="scene" data-res="${e.resultat ?? ''}">
      ${d ? `<div class="tirage">${d.tirees.map((x, i) => `<span class="carte-destin" data-perdue="${d.tirees.length > 1 && i !== d.tirees.indexOf(d.gardee)}">${x}</span>`).join('')}</div>
        <p class="verdict">${e.resultat ? RESULTATS[e.resultat] : ''}</p><p class="calcul">${d.gardee} ${d.bonus < 0 ? '−' : '+'} ${Math.abs(d.bonus)} = ${d.total} contre ${d.contre}</p>` : ''}
      <p>${esc(e.texte)}</p><button class="secondaire" data-a="passer" data-cle="passer">Passer</button></div>`
  }
  if (p.phase === 'reaction') {
    const x = p.attente!
    const m = p.monstres.find((y) => y.id === x.coup.monstre)!
    const h = p.heros.find((y) => y.id === x.cible)!
    const vues = new Set<string>()
    const options = x.options.filter((o) => {
      const k = o.heros + p.heros.find((y) => y.id === o.heros)!.main.find((c) => c.uid === o.uid)!.carte
      return !vues.has(k) && vues.add(k)
    })
    return `<div class="scene reagir"><h2>Réagir ?</h2><p>${esc(m.nom)} ${x.resultat === 'effleure' ? 'effleure' : x.resultat === 'critique' ? 'porte un coup critique à' : 'touche'} ${esc(h.nom)} : <strong>${x.degats} dégâts</strong> (il reste ${h.pv} PV).</p>
      ${options.map((o) => {
        const qui = p.heros.find((y) => y.id === o.heros)!
        const c = CARTES[qui.main.find((y) => y.uid === o.uid)!.carte]
        return `<button class="option ${qui.classe}" data-a="reagir" data-id="${o.heros}" data-uid="${o.uid}" data-cle="reagir-${o.uid}">${icone(c.icone)}<span><strong>${c.nom}</strong> (${esc(qui.nom)})<small>${c.texte}${c.emplacement ? ` Coûte un sort de niveau ${c.emplacement}.` : ''}</small></span></button>`
      }).join('')}
      <button class="secondaire" data-a="laisser" data-cle="laisser">Encaisser le coup</button>
      ${[...new Set(x.options.map((o) => o.heros))].filter((id) => !v.auto.includes(id)).map((id) => `<button class="lien" data-a="auto" data-id="${id}" data-cle="auto-${id}">Activer les réactions automatiques de ${esc(p.heros.find((y) => y.id === id)!.nom)}</button>`).join('')}</div>`
  }
  if (p.phase === 'victoire' || p.phase === 'defaite') {
    const gagne = p.phase === 'victoire'
    const morts = p.heros.filter((h) => h.mort).map((h) => h.nom)
    return `<div class="scene fin"><h2>${gagne ? 'Victoire' : 'Défaite'}</h2><p>${gagne ? `Le combat a duré ${p.manche} manche${p.manche > 1 ? 's' : ''}.` : 'Plus aucun héros n’est debout.'} PV et sorts restants sont reportés sur les fiches.${morts.length ? ` ${esc(morts.join(', '))} : mort au combat, au meneur de décider de la suite.` : ''}</p>
      <button class="principal" data-a="quitter" data-cle="quitter-fin">Retour au groupe</button><button class="secondaire" data-a="rejouer" data-cle="rejouer">Rejouer ce combat</button></div>`
  }
  const m = v.examine && p.monstres.find((x) => x.id === v.examine)
  if (m) {
    const pr = profilDe(m)
    return `<div class="scene examen"><h2>${esc(m.nom)}</h2><p>${pr.description}</p><ul>${pr.attaques.map((a) => `<li>${a.nom} : ${texteAttaque(a)} dégâts, ${a.sauvegarde ? `sauvegarde ${a.sauvegarde.dd}, tout un rang` : `${signe(a.bonus)} pour toucher, ${a.type === 'melee' ? 'mêlée' : 'distance'}`}</li>`).join('')}</ul></div>`
  }
  const carte = carteChoisie(v)
  const texte = v.message || (carte ? (carte.cible === 'ennemi' ? 'Choisissez un ennemi en surbrillance.' : carte.cible === 'allie' ? 'Choisissez un héros en surbrillance.' : 'Confirmez sur la carte.') : 'Les monstres ont annoncé leurs coups. Jouez vos héros dans l’ordre que vous voulez.')
  return `<div class="scene repos"><p class="manche">Manche ${p.manche}</p><p role="status">${esc(texte)}</p></div>`
}

function carteHtml(v: VueCombat, h: Heros, uid: string, c: Carte): string {
  const p = v.partie
  const refus = refusCarte(p, h, c)
  const choisie = v.choisie === uid
  const selection = carteChoisie(v)
  const sacrifiee = v.effort.includes(uid)
  const offre = uid !== BASE && !choisie && selection && accepteEffort(selection)
  const cout = c.emplacement ? `Sort niv. ${c.emplacement}` : ''
  return `<li class="carte ${h.classe}" data-choisie="${choisie}" data-effort="${sacrifiee}" data-bloquee="${!!refus}">
    <button class="face" data-a="carte" data-uid="${uid}" data-cle="carte-${uid}" aria-pressed="${choisie}" ${refus ? `data-refus="${esc(refus)}"` : ''}>
      <span class="ruban"><span>${TYPES[c.type]}</span><span>${cout}</span></span>
      <span class="vignette">${icone(c.icone)}</span>
      <strong>${c.nom}</strong>
      <span class="texte">${c.texte}${c.concentration ? ' Concentration.' : ''}${c.unique ? ' Une fois par combat.' : ''}</span>
    </button>
    ${choisie && c.cible !== 'ennemi' && c.cible !== 'allie' ? `<button class="pose principal" data-a="jouer" data-cle="jouer">Jouer</button>` : ''}
    ${offre ? `<button class="pose" data-a="effort" data-uid="${uid}" data-cle="effort-${uid}" aria-pressed="${sacrifiee}" ${sacrifiee || v.effort.length < EFFORT_MAX ? '' : 'disabled'}>${sacrifiee ? `Sacrifiée, +${EFFORT}` : `Sacrifier, +${EFFORT}`}</button>` : ''}
  </li>`
}

const jeton = (nom: string, reste: boolean) => `<li data-reste="${reste}">${nom}<span class="sr">${reste ? ' disponible' : ' utilisé'}</span></li>`

function pupitre(v: VueCombat): string {
  const p = v.partie
  const h = p.heros.find((x) => x.id === v.actif)!
  const i = INFOS[h.classe]
  const selection = carteChoisie(v)
  // Sur petit écran le texte des cartes est masqué : on affiche celui de la carte choisie.
  const detail = v.message || selection?.texte
  const risque = h.rang === 'avant' && menace(p)
  return `<section class="pupitre ${h.classe}" aria-label="Main de ${esc(h.nom)}">
    <div class="commandes"><div class="heros-onglets" role="group" aria-label="Héros">${p.heros.map((x) => `<button class="${x.classe}" data-a="actif" data-id="${x.id}" data-cle="onglet-${x.id}" aria-pressed="${x.id === h.id}">${esc(x.nom)}<small>${!debout(x) ? 'hors de combat' : x.action ? 'action prête' : x.bonus ? 'bonus prêt' : 'a joué'}</small></button>`).join('')}</div>
      <ul class="jetons">${jeton('Action', h.action)}${jeton('Bonus', h.bonus)}${jeton('Déplacement', h.mouvement)}${jeton('Réaction', h.reaction)}</ul>
      <div class="boutons"><button class="secondaire" data-a="esquive" data-cle="esquive" ${h.action ? '' : 'disabled'}>${icone('dodging')}Esquiver</button>
      <button class="secondaire" data-a="rang" data-cle="rang" ${h.mouvement ? '' : 'disabled'}>${icone('run')}${h.rang === 'avant' ? 'Reculer' : 'Avancer'}${risque && h.mouvement ? '<small>expose à un coup</small>' : ''}</button></div>
      <button class="principal fin" data-a="fin" data-cle="fin">Finir la manche</button></div>
    <div class="etat-heros">${cartesDe(h.classe, h.niveau).some((c) => c.reaction) ? `<button class="secondaire bascule" data-a="auto" data-id="${h.id}" data-cle="auto" aria-pressed="${v.auto.includes(h.id)}">Réactions auto : ${v.auto.includes(h.id) ? 'oui' : 'non'}</button>` : ''}<p>Attaque ${signe(bonusAttaque(h) + (h.etats.beni ? 2 : 0))}, DD ${ddSorts(h)}${i.lanceur ? `. Sorts : ${h.emplacements[0]} de niveau 1, ${h.emplacements[1]} de niveau 2` : ''}${h.concentration ? `. Concentré sur ${CARTES[h.concentration].nom}` : ''}. Pioche ${h.pioche.length}, défausse ${h.defausse.length}.</p></div>
    ${detail ? `<p class="detail">${esc(detail)}</p>` : ''}
    <ul class="main">${debout(h) ? carteHtml(v, h, BASE, BASES[h.classe]) + h.main.map((c) => carteHtml(v, h, c.uid, CARTES[c.carte])).join('') : `<li class="vide">${esc(h.nom)} est à terre. Un soin peut le relever.</li>`}</ul>
  </section>`
}

export function vueCombat(v: VueCombat): string {
  const p = v.partie
  const carte = v.scene || p.phase !== 'heros' ? null : carteChoisie(v)
  const h = p.heros.find((x) => x.id === v.actif)!
  const cibles = carte && !refusCarte(p, h, carte) ? ciblesPossibles(p, h, carte) : []
  const joue = !v.scene && p.phase === 'heros'
  return `<main class="combat" data-phase="${v.scene ? 'scene' : p.phase}">
    <header class="barre-haut">${destin('Destin du groupe', p.destin.heros)}${destin('Destin des monstres', p.destin.monstres)}
      <div class="outils"><button class="lien" data-a="vitesse" data-cle="vitesse" aria-pressed="${v.rapide}">${v.rapide ? 'Animations rapides' : 'Animations normales'}</button><button class="lien" data-a="journal" data-cle="journal">Journal</button><button class="lien" data-a="regles" data-cle="regles">Règles</button><button class="lien" data-a="abandonner" data-cle="abandonner">Quitter</button></div></header>
    <div class="plateau">
      ${rang(v, 'heros', 'arriere', cibles, carte)}${rang(v, 'heros', 'avant', cibles, carte)}
      ${scene(v)}
      ${rang(v, 'monstres', 'avant', cibles, carte)}${rang(v, 'monstres', 'arriere', cibles, carte)}
    </div>
    <div ${joue ? '' : 'inert'}>${pupitre(v)}</div>
  </main>`
}
