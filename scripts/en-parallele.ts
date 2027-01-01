// Répartit les lignes d'une mesure entre les cœurs de la machine, puis les affiche dans l'ordre.
// Chaque ligne a ses propres graines : le résultat est le même que sur un seul cœur.
import { fork } from 'node:child_process'
import { availableParallelism } from 'node:os'

// Copiés au chargement : `equilibrage.ts` retire ensuite ses drapeaux de `process.argv`.
const ARGUMENTS = process.argv.slice(2)
const ENFANT = process.env.EQUILIBRAGE_ENFANT === '1'

/** Dans un processus enfant, seul le parent affiche les en-têtes. */
export const annoncer = (texte: string) => { if (!ENFANT) console.log(texte) }

/** Calcule `calcul(0)` à `calcul(nombre - 1)`, un processus par cœur, et affiche chaque résultat dès que les précédents le sont. */
export async function enParallele(nombre: number, calcul: (i: number) => string) {
  if (ENFANT) {
    // Le programme s'arrête quand le parent coupe le lien. S'il est déjà parti, il n'y a plus personne à prévenir.
    const ignorer = () => {}
    await new Promise<void>((fin) => {
      process.on('message', (i: number) => process.send!([i, calcul(i)], ignorer))
      process.on('disconnect', fin)
      process.send!('pret', ignorer)
    })
    return
  }
  const lignes: string[] = []
  let suivante = 0, affichees = 0
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), nombre) }, () => new Promise<void>((fin, echec) => {
    const enfant = fork('node_modules/vite-node/dist/cli.mjs', ['scripts/equilibrage.ts', ...ARGUMENTS], { env: { ...process.env, EQUILIBRAGE_ENFANT: '1' } })
    enfant.on('message', (m: 'pret' | [number, string]) => {
      if (m !== 'pret') {
        lignes[m[0]] = m[1]
        while (affichees in lignes) console.log(lignes[affichees++])
      }
      if (suivante < nombre) enfant.send(suivante++)
      else enfant.disconnect()
    })
    enfant.on('error', echec)
    enfant.on('exit', (code) => code ? echec(new Error(`Une mesure s'est arrêtée (code ${code}).`)) : fin())
  })))
  if (affichees !== nombre) throw new Error(`Mesure incomplète : ${affichees} lignes sur ${nombre}.`)
}
