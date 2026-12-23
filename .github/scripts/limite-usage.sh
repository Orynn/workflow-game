#!/usr/bin/env bash
# Réussit si le tour s'est arrêté sur une limite d'usage de l'abonnement.
# Usage : limite-usage.sh <fichier d'exécution de l'action Claude>.
# On ne lit que les vrais signaux : la transcription contient aussi des avis
# « limite non atteinte » et tout ce que l'agent a lu.
set -euo pipefail
[ -f "${1:-}" ] || exit 1
jq -e 'any(.[];
  (.type == "rate_limit_event" and .rate_limit_info.status == "rejected")
  or (.type == "assistant" and .error == "rate_limit")
  or (.type == "result" and .is_error == true
      and ([.result?, (.errors? // [])[]] | map(strings) | join(" ") | test("hit your .*limit|usage limit"; "i"))))' "$1" > /dev/null
