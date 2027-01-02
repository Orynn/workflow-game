import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { viteSingleFile } from 'vite-plugin-singlefile'

/** Les polices existent aussi en WOFF, pour des navigateurs trop anciens pour le jeu : seul le WOFF2 est gardé. */
const sansWoff: Plugin = {
  name: 'sans-woff',
  enforce: 'pre',
  transform: (code, id) => (/@fontsource.*\.css/.test(id) ? code.replace(/,\s*url\([^)]*\.woff\)\s*format\(["']woff["']\)/g, '') : undefined),
}

/**
 * Deux formes du même jeu :
 * - `dist/index.html` : un seul fichier, jouable hors ligne ;
 * - `dist-pages/` (`--mode pages`) : une page et ses fichiers, pour le web. Le SRD et le lecteur de PDF n'y sont chargés qu'à l'ouverture.
 */
export default defineConfig(({ mode }) => ({
  plugins: [sansWoff, ...(mode === 'pages' ? [] : [viteSingleFile()])],
  ...(mode === 'pages' && { base: './', build: { outDir: 'dist-pages', assetsInlineLimit: 100_000, chunkSizeWarningLimit: 2500 } }),
  // Des tests jouent des dizaines de combats entiers : la limite de 5 s par défaut échoue sur une machine chargée.
  test: { include: ['tests/**/*.test.ts'], testTimeout: 30_000 },
}))
