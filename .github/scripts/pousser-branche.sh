#!/usr/bin/env bash
# Pousse les commits du tour restés sur la machine, puis dit s'il manque encore la PR.
# Le jeton donné à l'agent expire au bout d'une heure ; celui du workflow dure autant que le job.
# Usage : pousser-branche.sh <branche>. Besoin : GH_TOKEN, GITHUB_REPOSITORY, GITHUB_OUTPUT.
set -euo pipefail
branche="${1:-}"
[[ "$branche" =~ ^claude/[A-Za-z0-9._/-]+$ ]] || { echo "Pas de branche de l'équipe : rien à pousser."; exit 0; }
[ "$(git symbolic-ref --short HEAD 2>/dev/null || true)" = "$branche" ] || { echo "La machine n'est pas sur $branche : rien à pousser."; exit 0; }

depot="https://github.com/${GITHUB_REPOSITORY}.git"
# Le jeton passe par l'environnement, jamais par la ligne de commande. Les hooks du dossier de travail sont ignorés.
git_distant() {
  git -c core.hooksPath=/dev/null -c credential.helper= \
    -c credential.helper='!f() { test "$1" = get && printf "username=x-access-token\npassword=%s\n" "$GH_TOKEN"; }; f' "$@"
}
distant="$(git_distant ls-remote "$depot" "refs/heads/$branche" | cut -f1)"
if [ "$distant" != "$(git rev-parse HEAD)" ]; then
  git_distant push "$depot" "HEAD:refs/heads/$branche"
fi

prs="$(gh api -X GET "repos/${GITHUB_REPOSITORY}/pulls" -f state=all -f head="${GITHUB_REPOSITORY%%/*}:${branche}" --jq length)"
if [ "$prs" -eq 0 ] && [ -s .pr-body.md ]; then
  echo "Le texte de la PR est prêt, mais la PR n'est pas ouverte."
  echo "ouvrir=oui" >> "$GITHUB_OUTPUT"
fi
