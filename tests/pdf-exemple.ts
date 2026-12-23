import type { Champs } from '../src/import/feuille'

/** Fabrique un PDF minimal à champs remplis. Sans `formulaire`, les champs ne sont reliés qu'aux pages, comme dans l'export D&D Beyond. */
export function pdfExemple(champs: Champs, { formulaire = false } = {}): Blob {
  const noms = Object.keys(champs)
  const texte = (s: string) => `<FEFF${[...s].flatMap((c) => c.split('')).map((c) => c.charCodeAt(0).toString(16).padStart(4, '0')).join('')}>`
  const refs = noms.map((_, i) => `${i + 4} 0 R`).join(' ')
  const objets = [
    `<< /Type /Catalog /Pages 2 0 R ${formulaire ? `/AcroForm << /Fields [${refs}] >>` : ''} >>`,
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Annots [${refs}] >>`,
    ...noms.map((n, i) => `<< /Type /Annot /Subtype /Widget /FT /Tx /Rect [10 ${i * 10} 200 ${i * 10 + 9}] /T ${texte(n)} /V ${texte(champs[n])} >>`),
  ]
  let corps = '%PDF-1.4\n'
  const positions = objets.map((o, i) => {
    const debut = corps.length
    corps += `${i + 1} 0 obj\n${o}\nendobj\n`
    return debut
  })
  const table = corps.length
  corps += `xref\n0 ${objets.length + 1}\n0000000000 65535 f \n${positions.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objets.length + 1} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF`
  return new Blob([corps], { type: 'application/pdf' })
}

/** Personnage inventé, avec les noms de champs de l'export D&D Beyond. */
export const ORSOLA: Champs = {
  CharacterName: 'Orsola Vent-d’Est', 'PLAYER NAME': 'Table 3', 'CLASS  LEVEL': 'Cleric 3 (Life Domain)', RACE: 'Dwarf', BACKGROUND: 'Sage',
  STR: '14', STRmod: '+2', DEX: '10', 'DEXmod ': '+0', CON: '15', CONmod: '+2', INT: '8', INTmod: '-1', WIS: '17', WISmod: '+3', CHA: '12', CHamod: '+1',
  AC: '18', MaxHP: '27', CurrentHP: '19', ProfBonus: '+2', 'Wpn Name': 'Mace', 'Wpn Name 2': 'Sacred Flame', 'Wpn Name 3': 'Unarmed Strike',
  spellHeader0: '=== CANTRIPS ===', spellName0: 'Sacred Flame', spellName1: 'Cure Wounds', spellName2: 'Bless [R]', spellName3: 'Augury', 'Eq Name0': 'Chain Mail',
}
