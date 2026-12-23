#!/usr/bin/env bash
# Leaves `dist/` as the whole content of the branch `web`. Adds a commit only when something changed,
# and never rewrites the branch, so that the hosting can always follow it.
set -euo pipefail

# Vercel must not try to build this branch.
echo '{"git":{"deploymentEnabled":false}}' > dist/vercel.json

export GIT_INDEX_FILE="${RUNNER_TEMP:-/tmp}/indice-web"
rm -f "$GIT_INDEX_FILE"
git --work-tree=dist add --all
arbol=$(git write-tree)

padre=()
if git fetch --quiet origin refs/heads/web 2>/dev/null; then
  if [ "$(git rev-parse 'FETCH_HEAD^{tree}')" = "$arbol" ]; then echo 'Nothing new to publish.'; exit 0; fi
  padre=(-p "$(git rev-parse FETCH_HEAD)")
fi

export GIT_AUTHOR_NAME='github-actions[bot]' GIT_AUTHOR_EMAIL='41898282+github-actions[bot]@users.noreply.github.com'
export GIT_COMMITTER_NAME="$GIT_AUTHOR_NAME" GIT_COMMITTER_EMAIL="$GIT_AUTHOR_EMAIL"
entrega=$(git commit-tree "$arbol" "${padre[@]}" -m "web: $(git rev-parse --short HEAD)")
git push --quiet origin "$entrega:refs/heads/web"
echo "Published in the branch web: $(git ls-tree -r --name-only "$arbol" | wc -l) files."
