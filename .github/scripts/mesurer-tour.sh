#!/usr/bin/env bash
# Affiche la consommation d'un tour : étapes, durée, tokens, outils et refus.
# Usage : mesurer-tour.sh <fichier d'exécution de l'action Claude>.
# Le journal est public : seuls des nombres, des noms d'outils et le premier mot des commandes refusées sortent.
set -euo pipefail
[ -f "${1:-}" ] || { echo "Aucune mesure : pas de fichier d'exécution."; exit 0; }
jq '
  def outils: [.[].message.content | arrays | .[] | select(.type == "tool_use") | .name]
    | group_by(.) | map({key: .[0], value: length}) | from_entries;
  [.[] | select(.type == "assistant")] as $a
  | ([.[] | select(.type == "result")] | last) as $r
  | {
      etapes: $r.num_turns, duree_ms: $r.duration_ms, cout_usd: $r.total_cost_usd,
      tokens: ($r.usage // {} | {input_tokens, output_tokens, cache_read_input_tokens, cache_creation_input_tokens}),
      par_modele: $r.modelUsage,
      messages: {equipe: ([$a[] | select(.parent_tool_use_id == null) | .message.id] | unique | length),
                 relecteur: ([$a[] | select(.parent_tool_use_id != null) | .message.id] | unique | length)},
      outils_equipe: ([$a[] | select(.parent_tool_use_id == null)] | outils),
      outils_relecteur: ([$a[] | select(.parent_tool_use_id != null)] | outils),
      refus: [($r.permission_denials // [])[] | [.tool_name, (.tool_input.command? // "" | tostring | split(" ")[0] | .[0:30])] | join(" ")]
    }' "$1"
