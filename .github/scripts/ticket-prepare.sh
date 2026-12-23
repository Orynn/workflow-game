#!/usr/bin/env bash
# Affiche le numéro du plus ancien ticket « agents-prepare » ouvert et pas encore
# donné à l'équipe, ou rien. Ne compte que les tickets du propriétaire et de Claude.
# Besoin : GH_TOKEN, GITHUB_REPOSITORY.
set -euo pipefail

export PROPRIETAIRE="${GITHUB_REPOSITORY%%/*}"
gh api "repos/${GITHUB_REPOSITORY}/issues?state=open&labels=agents-prepare&sort=created&direction=asc&per_page=100" \
  --jq '[.[] | select(.pull_request == null and (.user.login == env.PROPRIETAIRE or .user.login == "claude[bot]"))
    | select(any(.labels[].name; . == "agents" or . == "agents-en-attente" or . == "agents-echec") | not) | .number] | first // empty'
