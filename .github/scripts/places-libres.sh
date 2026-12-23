#!/usr/bin/env bash
# Affiche le nombre de tours de l'équipe d'agents encore permis dans la
# fenêtre glissante de 5 heures.
# Plafond : variable de dépôt AGENTS_MAX_TOURS_5H. Sans elle, aucune limite.
# Un tour compte dès qu'il démarre, sauf s'il a été ignoré ou annulé.
# Besoin : GH_TOKEN avec actions: read, GITHUB_REPOSITORY.
set -euo pipefail

max="${AGENTS_MAX_TOURS_5H:-}"
if ! [[ "$max" =~ ^[0-9]+$ ]]; then
  echo "Aucun plafond de tours." >&2
  echo 1
  exit 0
fi

depuis="$(date -u -d '5 hours ago' +%Y-%m-%dT%H:%M:%SZ)"
tours="$(gh api "repos/${GITHUB_REPOSITORY}/actions/workflows/equipe-agents.yml/runs?created=>=${depuis}&per_page=100" \
  --jq '[.workflow_runs[] | select(.conclusion != "skipped" and .conclusion != "cancelled")] | length')"

libres=$(( max - tours ))
(( libres < 0 )) && libres=0
echo "Tours depuis ${depuis} : ${tours} sur ${max}. Places libres : ${libres}." >&2
echo "$libres"
