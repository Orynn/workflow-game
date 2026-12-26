// Connexion directe entre deux navigateurs (WebRTC), sans serveur du jeu. L'invitation et la réponse sont deux textes
// que les joueurs s'échangent eux-mêmes (messagerie) ; un service de rendez-vous pourra les porter à leur place.
import type { Canal } from './canal'

export interface Options {
  /** Serveurs STUN ou TURN. Vide : seulement entre appareils du même réseau. */
  serveurs?: RTCIceServer[]
  /** Attente maximale des adresses de connexion, en ms. */
  attente?: number
}

const coder = (d: RTCSessionDescription | null) => btoa(JSON.stringify({ type: d!.type, sdp: d!.sdp })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

function decoder(code: string, type: 'offer' | 'answer'): RTCSessionDescriptionInit {
  let lu: { type?: unknown; sdp?: unknown } | null = null
  try {
    lu = JSON.parse(atob(code.trim().replace(/-/g, '+').replace(/_/g, '/')))
  } catch { /* refusé juste après */ }
  if (lu?.type !== type || typeof lu.sdp !== 'string') throw new Error('Code illisible.')
  return { type, sdp: lu.sdp }
}

/** Attend les adresses de cet appareil : le code les contient toutes, il n'y a rien d'autre à échanger ensuite. */
function adresses(pc: RTCPeerConnection, attente: number): Promise<void> {
  return new Promise((fini) => {
    if (pc.iceGatheringState === 'complete') return fini()
    const minuteur = setTimeout(fini, attente)
    pc.addEventListener('icegatheringstatechange', () => {
      if (pc.iceGatheringState !== 'complete') return
      clearTimeout(minuteur)
      fini()
    })
  })
}

/** Le canal, quand il est ouvert ; en erreur si la connexion échoue avant. */
function ouvrir(pc: RTCPeerConnection, tuyau: RTCDataChannel): Promise<Canal> {
  // Les textes arrivés avant que quelqu'un écoute sont gardés.
  const avance: string[] = []
  let ecouteur: Canal['surTexte'] = null
  let ferme = false
  const canal: Canal = {
    envoyer: (texte) => { if (tuyau.readyState === 'open') tuyau.send(texte) },
    // Fermer après l'envoi de ce qui attend : le dernier message dit souvent pourquoi.
    fermer: () => { tuyau.close(); setTimeout(() => pc.close(), 500) },
    get surTexte() { return ecouteur },
    set surTexte(f) {
      ecouteur = f
      if (f) for (const texte of avance.splice(0)) f(texte)
    },
    surFermeture: null,
  }
  const finir = () => {
    if (ferme) return
    ferme = true
    canal.surFermeture?.()
  }
  tuyau.addEventListener('message', (e) => {
    if (typeof e.data !== 'string') return
    if (ecouteur) ecouteur(e.data)
    else avance.push(e.data)
  })
  tuyau.addEventListener('close', () => { pc.close(); finir() })
  return new Promise((reussir, echouer) => {
    pc.addEventListener('connectionstatechange', () => {
      if (pc.connectionState !== 'failed') return
      echouer(new Error('Connexion impossible.'))
      pc.close()
      finir()
    })
    if (tuyau.readyState === 'open') reussir(canal)
    else tuyau.addEventListener('open', () => reussir(canal), { once: true })
  })
}

/** Chez l'hôte : une invitation par joueur. */
export async function inviter({ serveurs = [], attente = 4000 }: Options = {}) {
  const pc = new RTCPeerConnection({ iceServers: serveurs })
  const canal = ouvrir(pc, pc.createDataChannel('jeu'))
  canal.catch(() => {})
  await pc.setLocalDescription(await pc.createOffer())
  await adresses(pc, attente)
  return {
    invitation: coder(pc.localDescription),
    /** La réponse du joueur invité. */
    accepter: (reponse: string) => pc.setRemoteDescription(decoder(reponse, 'answer')),
    canal,
    annuler: () => pc.close(),
  }
}

/** Chez l'invité : lit l'invitation et donne la réponse à renvoyer à l'hôte. */
export async function repondre(invitation: string, { serveurs = [], attente = 4000 }: Options = {}) {
  const offre = decoder(invitation, 'offer')
  const pc = new RTCPeerConnection({ iceServers: serveurs })
  const canal = new Promise<Canal>((reussir, echouer) => {
    pc.addEventListener('datachannel', (e) => ouvrir(pc, e.channel).then(reussir, echouer), { once: true })
    pc.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'failed') echouer(new Error('Connexion impossible.')) })
  })
  canal.catch(() => {})
  await pc.setRemoteDescription(offre)
  await pc.setLocalDescription(await pc.createAnswer())
  await adresses(pc, attente)
  return { reponse: coder(pc.localDescription), canal, annuler: () => pc.close() }
}
