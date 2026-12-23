#!/usr/bin/env bash
# Écrit dans .contexte/ ce que le client simulé peut lire : la PR livrée et les
# tickets du propriétaire ou de Claude, sans aucun commentaire.
# Usage : contexte-client.sh <numéro de PR>. Besoin : GH_TOKEN, GITHUB_REPOSITORY.
set -euo pipefail

pr="$1"
[[ "$pr" =~ ^[0-9]+$ ]] || { echo "Numéro de PR attendu, reçu : $pr" >&2; exit 1; }
export PROPRIETAIRE="${GITHUB_REPOSITORY%%/*}"
sur='(.user.login == env.PROPRIETAIRE or .user.login == "claude[bot]")'

mkdir -p .contexte
gh api "repos/${GITHUB_REPOSITORY}/pulls/${pr}" \
  --jq "if .merged and .head.repo.full_name == .base.repo.full_name and ${sur} then \"# \\(.title)\\n\\n\\(.body // \"\")\" else error(\"PR non fusionnée, ou venue d'ailleurs\") end" > .contexte/pr.md
gh api "repos/${GITHUB_REPOSITORY}/issues?state=all&per_page=100" --paginate \
  --jq ".[] | select(.pull_request == null and ${sur}) | \"- #\\(.number) (\\(if .state == \"open\" then \"ouvert\" else \"fermé\" end)) \\(.title)\"" > .contexte/tickets.md
echo "PR #${pr} et $(wc -l < .contexte/tickets.md) tickets préparés." >&2
