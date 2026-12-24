import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.min.mjs'
import * as worker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs'
import { FeuilleIllisible, type Champs } from './feuille'

// Le jeu tient dans un seul fichier : pdf.js trouve ici son code de lecture au lieu d'aller chercher un script à part.
;(globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = worker

const TAILLE_MAX = 30 * 1024 * 1024

/** Lit les champs remplissables d'un PDF. Rien ne quitte l'appareil. */
export async function lirePdf(fichier: Blob): Promise<Champs> {
  if (fichier.size > TAILLE_MAX) throw new FeuilleIllisible('illisible.gros')
  const data = new Uint8Array(await fichier.arrayBuffer())
  const debut = new TextDecoder('latin1').decode(data.subarray(0, 1024))
  if (!debut.includes('%PDF-')) throw new FeuilleIllisible('illisible.pasPdf')
  const tache = pdfjs.getDocument({ data, verbosity: 0, useSystemFonts: true })
  try {
    const doc = await tache.promise
    const champs: Champs = {}
    for (let n = 1; n <= doc.numPages; n++) {
      // Les annotations de page, et non le formulaire du document : l'export D&D Beyond n'a que les premières.
      for (const a of await (await doc.getPage(n)).getAnnotations()) {
        if (a.subtype !== 'Widget' || a.fieldType === 'Btn' || !a.fieldName) continue
        const valeur = [a.fieldValue].flat().filter((v) => typeof v === 'string').join(', ').trim()
        // Un même nom peut revenir d'une page à l'autre : la première valeur remplie compte.
        if (valeur && !champs[a.fieldName]) champs[a.fieldName] = valeur
      }
    }
    if (!Object.keys(champs).length) throw new FeuilleIllisible('illisible.sansChamp')
    return champs
  } catch (e) {
    if (e instanceof FeuilleIllisible) throw e
    if ((e as Error)?.name === 'PasswordException') throw new FeuilleIllisible('illisible.motDePasse')
    throw new FeuilleIllisible('illisible.abime')
  } finally {
    await tache.destroy()
  }
}
