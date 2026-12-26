// Choisir et cadrer une image : décodage du fichier, aperçu carré (zoom et déplacement au doigt, à la souris, au clavier), puis réduction.
// Tout reste dans la page : `createImageBitmap` et `canvas`, aucune adresse réseau, aucun envoi.
import { bornerCadrage, CADRAGE_DEPART, cadre, COTE, deplacer, erreurFichier, poser, enlever, reduire, ZOOM_MAX, zoomer, cle, stockageDurable, type Cadrage, type ErreurImage, type Genre } from './images'
import { interieurZoneImage, vueCadrage } from './zone-image'
import { t, type Cle, type Langue } from './textes'

/** Lit le fichier : types vérifiés d'après son contenu, puis décodé par le navigateur (GIF : première image). */
export async function decoder(fichier: File): Promise<{ bitmap: ImageBitmap } | { erreur: ErreurImage | 'image.err.abime' }> {
  try {
    const debut = new Uint8Array(await fichier.slice(0, 512).arrayBuffer())
    const erreur = erreurFichier(fichier.size, debut)
    if (erreur) return { erreur }
    return { bitmap: await createImageBitmap(fichier) }
  } catch {
    return { erreur: 'image.err.abime' }
  }
}

/** Dessine le carré choisi en `COTE` × `COTE` et le réduit à 40 Ko au plus ; les données cachées (lieu, appareil) ne survivent pas au redessin. */
export function rendre(bitmap: ImageBitmap, c: Cadrage): string | null {
  const toile = document.createElement('canvas')
  toile.width = toile.height = COTE
  const ctx = toile.getContext('2d')
  if (!ctx) return null
  ctx.imageSmoothingQuality = 'high'
  const { sx, sy, cote } = cadre(bitmap.width, bitmap.height, c)
  return reduire((type, qualite) => {
    ctx.clearRect(0, 0, COTE, COTE)
    // Le JPEG n'a pas de transparence : un fond uni évite un fond noir.
    if (type === 'image/jpeg') {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, COTE, COTE)
    }
    ctx.drawImage(bitmap, sx, sy, cote, cote, 0, 0, COTE, COTE)
    return toile.toDataURL(type, qualite)
  })
}

const PAS_CLAVIER = 16
const PAS_ZOOM = 0.25

/**
 * Montre le cadrage dans `zone`, à la place de son contenu. Rend l'adresse de l'image réduite si le joueur valide, `null` s'il annule ou si le dialogue se ferme, `false` si l'image ne peut pas être réduite.
 * `focus` : pose le focus (la page garde un seul endroit pour cela).
 */
export function cadrer(zone: HTMLElement, bitmap: ImageBitmap, l: Langue, focus: (el: HTMLElement | null) => void): Promise<string | null | false> {
  zone.innerHTML = vueCadrage(l)
  const apercu = zone.querySelector<HTMLElement>('.cadrage-apercu')!
  const toile = apercu.querySelector('canvas')!
  const ctx = toile.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  const curseur = zone.querySelector<HTMLInputElement>('[data-cadrage=zoom]')!
  curseur.max = String(ZOOM_MAX)
  let c = bornerCadrage(CADRAGE_DEPART)
  const dessiner = () => {
    const { sx, sy, cote } = cadre(bitmap.width, bitmap.height, c)
    ctx.clearRect(0, 0, COTE, COTE)
    ctx.drawImage(bitmap, sx, sy, cote, cote, 0, 0, COTE, COTE)
    curseur.value = String(c.zoom)
  }
  const bouger = (dx: number, dy: number) => { c = deplacer(bitmap.width, bitmap.height, c, dx, dy, apercu.clientWidth || COTE); dessiner() }
  const changerZoom = (z: number) => { c = zoomer(bitmap.width, bitmap.height, c, z); dessiner() }
  dessiner()
  // Sur un téléphone, la fenêtre est plus haute que l'écran : le cadrage et ses boutons y viennent en entier. (Après le focus, qui fait aussi défiler.)
  requestAnimationFrame(() => zone.scrollIntoView?.({ block: 'nearest' }))

  // Doigt et souris : l'image suit le pointeur. Deux doigts : leur écart règle le zoom.
  const doigts = new Map<number, { x: number; y: number }>()
  const ecart = () => { const [p, q] = [...doigts.values()]; return Math.hypot(p.x - q.x, p.y - q.y) }
  apercu.addEventListener('pointerdown', (e) => {
    if (doigts.size < 2) doigts.set(e.pointerId, { x: e.clientX, y: e.clientY })
    try { apercu.setPointerCapture(e.pointerId) } catch { /* pointeur déjà relâché */ }
    e.preventDefault()
  })
  apercu.addEventListener('pointermove', (e) => {
    const avant = doigts.get(e.pointerId)
    if (!avant) return
    const large = doigts.size === 2 ? ecart() : 0
    doigts.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (large) changerZoom(c.zoom * ecart() / large)
    else bouger(e.clientX - avant.x, e.clientY - avant.y)
  })
  for (const fin of ['pointerup', 'pointercancel']) apercu.addEventListener(fin, (e) => { doigts.delete((e as PointerEvent).pointerId) })
  // Clavier : flèches pour déplacer, + et − pour le zoom. Les touches avec Ctrl, Alt ou Méta restent au navigateur.
  apercu.addEventListener('keydown', (e) => {
    // Échap monte jusqu'à `zone`, qui n'annule que le cadrage.
    if (e.key === 'Escape') return
    e.stopPropagation()
    if (e.ctrlKey || e.altKey || e.metaKey) return
    const pas = e.shiftKey ? PAS_CLAVIER * 4 : PAS_CLAVIER
    const gestes: Record<string, () => void> = {
      ArrowLeft: () => bouger(pas, 0), ArrowRight: () => bouger(-pas, 0), ArrowUp: () => bouger(0, pas), ArrowDown: () => bouger(0, -pas),
      '+': () => changerZoom(c.zoom + PAS_ZOOM), '=': () => changerZoom(c.zoom + PAS_ZOOM), '-': () => changerZoom(c.zoom - PAS_ZOOM), _: () => changerZoom(c.zoom - PAS_ZOOM),
    }
    const geste = gestes[e.key]
    if (geste) { geste(); e.preventDefault() }
  })
  curseur.addEventListener('input', () => changerZoom(Number(curseur.value)))
  // Entrée sur le curseur ne doit pas valider la fiche qui l'entoure.
  curseur.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault() })
  zone.querySelector('[data-cadrage=plus]')!.addEventListener('click', () => changerZoom(c.zoom + PAS_ZOOM))
  zone.querySelector('[data-cadrage=moins]')!.addEventListener('click', () => changerZoom(c.zoom - PAS_ZOOM))
  focus(apercu)

  return new Promise((fini) => {
    let attend = true
    const sortir = (adresse: string | null | false) => {
      if (!attend) return
      attend = false
      bitmap.close?.()
      fini(adresse)
    }
    zone.querySelector('[data-cadrage=annuler]')!.addEventListener('click', () => sortir(null))
    // Échap n'annule que le cadrage : la fiche autour garde ce qui a été saisi.
    zone.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !attend) return
      e.preventDefault()
      e.stopPropagation()
      sortir(null)
    })
    zone.querySelector('[data-cadrage=valider]')!.addEventListener('click', () => sortir(rendre(bitmap, c) ?? false))
    // Un dialogue fermé pendant le cadrage : on n'attend plus rien.
    zone.closest('dialog')?.addEventListener('close', () => sortir(null), { once: true })
  })
}

/** Le texte d'état du bloc, lu par les lecteurs d'écran. */
export function dire(zone: HTMLElement, texte: string) {
  const statut = zone.querySelector('.statut-image')
  if (!statut) return
  // Une zone `role="status"` qui vient d'être créée n'annonce pas son premier texte : on le pose un instant après.
  statut.textContent = ''
  setTimeout(() => { statut.textContent = texte }, 60)
}

/** Refait le bloc d'image d'après la table des images. */
export function rafraichir(zone: HTMLElement, l: Langue) {
  const { genre, id, icone } = zone.dataset
  zone.innerHTML = interieurZoneImage(genre as Genre, id!, icone!, l)
}

/**
 * Tout le parcours après le choix d'un fichier : lecture, cadrage, réduction, enregistrement. `zone` doit rester dans la page.
 * L'ancienne image reste en cas d'erreur ou d'annulation. Le focus revient ensuite sur le bouton « Choisir » ou « Changer ».
 */
export async function traiter(zone: HTMLElement, fichier: File, l: Langue, focus: (el: HTMLElement | null) => void): Promise<void> {
  const { genre, id } = zone.dataset as { genre: Genre; id: string }
  const retour = () => focus(zone.querySelector<HTMLElement>('[data-a="image-choisir"]'))
  // Un seul choix à la fois sur ce bloc.
  if (zone.dataset.occupe) return
  zone.dataset.occupe = '1'
  try {
    await parcours(zone, fichier, l, focus, genre, id, retour)
  } finally {
    delete zone.dataset.occupe
  }
}

async function parcours(zone: HTMLElement, fichier: File, l: Langue, focus: (el: HTMLElement | null) => void, genre: Genre, id: string, retour: () => void): Promise<void> {
  dire(zone, t(l, 'image.lecture'))
  const lu = await decoder(fichier)
  // Dialogue fermé pendant la lecture : rien à montrer.
  const ferme = !zone.isConnected || zone.closest('dialog')?.open === false
  if (ferme) return void ('bitmap' in lu && lu.bitmap.close?.())
  if ('erreur' in lu) {
    dire(zone, t(l, lu.erreur as Cle))
    return retour()
  }
  const adresse = await cadrer(zone, lu.bitmap, l, focus)
  if (!zone.isConnected) return
  rafraichir(zone, l)
  if (adresse === null || adresse === false) {
    // Annulé, ou rendu impossible : rien n'a changé.
    dire(zone, t(l, adresse === false ? 'image.err.rendu' : 'image.annulee'))
    return retour()
  }
  const garde = await poser(cle(genre, id), adresse)
  if (!zone.isConnected) return
  rafraichir(zone, l)
  dire(zone, t(l, garde && stockageDurable() ? 'image.ok' : 'image.okSession'))
  retour()
}

/** « Enlever l'image » : l'icône revient. */
export async function retirer(zone: HTMLElement, l: Langue, focus: (el: HTMLElement | null) => void) {
  const { genre, id } = zone.dataset as { genre: Genre; id: string }
  await enlever(cle(genre, id))
  if (!zone.isConnected) return
  rafraichir(zone, l)
  dire(zone, t(l, 'image.retiree'))
  focus(zone.querySelector<HTMLElement>('[data-a="image-choisir"]'))
}
