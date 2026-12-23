#!/usr/bin/env bash
# Écrit dans .contexte/ ce que le client simulé peut lire : la PR livrée ou un ticket,
# et la liste des tickets du propriétaire ou de Claude, sans aucun commentaire.
# Usage : contexte-client.sh pr <numéro> (écrit pr.md) ou contexte-client.sh ticket <numéro> (écrit ticket.md). Besoin : GH_TOKEN, GITHUB_REPOSITORY.
set -euo pipefail

quoi="$1"
n="$2"
[[ "$quoi" =~ ^(pr|ticket)$ && "$n" =~ ^[0-9]+$ ]] || { echo "« pr » ou « ticket » et un numéro attendus, reçu : $quoi $n" >&2; exit 1; }
export PROPRIETAIRE="${GITHUB_REPOSITORY%%/*}"
sur='(.user.login == env.PROPRIETAIRE or .user.login == "claude[bot]")'

mkdir -p .contexte
if [ "$quoi" = pr ]; then
  gh api "repos/${GITHUB_REPOSITORY}/pulls/${n}" \
    --jq "if .merged and .head.repo.full_name == .base.repo.full_name and ${sur} then \"# \\(.title)\\n\\n\\(.body // \"\")\" else error(\"PR non fusionnée, ou venue d'ailleurs\") end" > .contexte/pr.md
else
  gh api "repos/${GITHUB_REPOSITORY}/issues/${n}" \
    --jq "if .pull_request == null and ${sur} then \"# \\(.title)\\n\\n\\(.body // \"\")\" else error(\"ce n'est pas un ticket du propriétaire ou de Claude\") end" > .contexte/ticket.md
fi
gh api "repos/${GITHUB_REPOSITORY}/issues?state=all&per_page=100" --paginate \
  --jq ".[] | select(.pull_request == null and ${sur}) | \"- #\\(.number) (\\(if .state == \"open\" then \"ouvert\" else \"fermé\" end)) \\(.title)\"" > .contexte/tickets.md
echo "${quoi} #${n} et $(wc -l < .contexte/tickets.md) tickets préparés." >&2
