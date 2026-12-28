// Le SRD et le lecteur de PDF pèsent plus des deux tiers du jeu : rien de ce qui sert au démarrage ne doit les importer.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'

/** Les fichiers chargés au démarrage : ceux que `main.ts` importe, de proche en proche, sans les `import()` ni les types. */
function auDemarrage(fichier: string, vus = new Set<string>()): Set<string> {
  if (vus.has(fichier)) return vus
  vus.add(fichier)
  if (!fichier.endsWith('.ts')) return vus
  for (const [, chemin] of readFileSync(fichier, 'utf8').matchAll(/^(?:import|export)\s(?!type\b)(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]/gm)) {
    if (!chemin.startsWith('.')) vus.add(chemin)
    else {
      const base = join(dirname(fichier), chemin)
      auDemarrage(existsSync(`${base}.ts`) ? `${base}.ts` : base, vus)
    }
  }
  return vus
}

describe('ce que le jeu charge au démarrage', () => {
  const charges = [...auDemarrage('src/ui/main.ts')]
  it('suit bien les imports', () => {
    expect(charges).toContain('src/moteur/combat.ts')
    expect(charges).toContain('src/donnees/monstres.json')
  })
  it('ni le texte du SRD, ni le lecteur de PDF', () => {
    expect(charges.filter((x) => /srd-texte|pdf/.test(x))).toEqual([])
    expect(charges).not.toContain('src/ui/srd.ts')
  })
})
