#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mode=${1:---install}
case "$mode" in
  --install|--start|--scratch-worktree|--test|--review) ;;
  *) echo "Unknown setup option: $mode" >&2; exit 2 ;;
esac

dev=dev/regional-viewer
scratch=scratch/vertical-builds
docs="$(dirname "$PWD")/satisfactorymap-scratch"
for branch in "$dev" "$scratch"; do
  spec="+refs/heads/$branch:refs/remotes/origin/$branch"
  if ! git config --get-all remote.origin.fetch | grep -Fxq "$spec"; then
    git config --add remote.origin.fetch "$spec"
  fi
done
git fetch --no-tags origin "$dev" "$scratch"
if [[ ! -e "$docs" ]]; then
  if git show-ref --quiet --verify "refs/heads/$scratch"; then
    git worktree add "$docs" "$scratch"
  else
    git worktree add --track -b "$scratch" "$docs" "origin/$scratch"
  fi
fi
if [[ $(git -C "$docs" rev-parse --path-format=absolute --git-common-dir) != "$(git rev-parse --path-format=absolute --git-common-dir)" ||
      $(git -C "$docs" branch --show-current) != "$scratch" ||
      -n $(git -C "$docs" status --porcelain) ]]; then
  echo "Check $docs. Scratch must be a clean sibling worktree." >&2
  exit 1
fi
git -C "$docs" merge --ff-only "origin/$scratch"
if [[ $(git -C "$docs" rev-parse HEAD) != "$(git rev-parse "origin/$scratch")" ]]; then
  echo "Scratch has local commits. Review before syncing." >&2
  exit 1
fi
git config --local alias.sync-scratch '!bash tools/codex-cloud.sh --scratch-worktree'
git config --local "branch.$dev.gh-merge-base" "$dev"
[[ "$mode" != --scratch-worktree ]] || exit 0

# Keep feature branches, detached revisions and user changes intact.
current=$(git branch --show-current)
if [[ "$current" == "$dev" && -z $(git status --porcelain) ]]; then
  git merge --ff-only "origin/$dev"
elif [[ "$current" != "$dev" ]]; then
  echo "Building current checkout (${current:-detached}). Target PRs at $dev."
fi

cache="$(dirname "$PWD")/.satisfactorymap-tools"
if [[ -x "$cache/cargo/bin/rustup" ]]; then
  export CARGO_HOME="$cache/cargo" RUSTUP_HOME="$cache/rustup"
  export WASM_PACK_CACHE="$cache/wasm-pack-cache"
  export PATH="$cache/bin:$CARGO_HOME/bin:$PATH"
else
  export PATH="$HOME/.cargo/bin:$PATH"
fi
if ! command -v rustup >/dev/null; then
  curl --proto '=https' --tlsv1.2 -fsSL https://sh.rustup.rs | sh -s -- -y --profile minimal --no-modify-path
fi
export RUSTUP_TOOLCHAIN=stable
rustup run stable rustc --version || rustup toolchain install stable --profile minimal
rustup target list --installed | grep -qx wasm32-unknown-unknown || rustup target add wasm32-unknown-unknown
if ! wasm-pack --version 2>/dev/null | grep -qx 'wasm-pack 0.15.0'; then
  cargo install wasm-pack --version '=0.15.0' --locked
fi
node --version
[[ -x .venv/bin/python ]] || python3 -m venv .venv
export PATH="$PWD/.venv/bin:$PATH"
python -m pip install --disable-pip-version-check -r requirements-build.txt playwright
if ! command -v chromium && ! command -v chromium-browser && ! command -v google-chrome; then
  python -m playwright install chromium
  export VIEWER_BUNDLED_CHROMIUM=1
fi
export VIEWER_SWIFTSHADER="${VIEWER_SWIFTSHADER:-1}"
python tools/fetch_test_saves.py
if [[ ! -f game_data/generated/map_highres.png ]]; then
  archive=$(mktemp "$PWD/game-data.XXXXXXXX.zip")
  trap 'rm -f "$archive"' EXIT
  curl -fsSL -o "$archive" https://github.com/valentinps/satisfactorymap/releases/download/game-data-v3/game_data.zip
  echo "686bac80b43c57044048b9fb95be2d0347d2eb2556cb2564e0c9fed3442fe1d0  $archive" | sha256sum -c -
  python game_data/package_game_data.py unpack "$archive"
fi
stamp=dist/.regional-revision
if [[ "$mode" != --start || ! -s dist/pkg/sav_wasm_bg.wasm || ! -f "$stamp" ||
      $(cat "$stamp") != "$(git rev-parse HEAD)" || -n $(git status --porcelain) ]]; then
  python tools/build_site.py
  if [[ -z $(git status --porcelain) ]]; then git rev-parse HEAD > "$stamp"; fi
fi
python tools/check_regional_assets.py
# The interactive site may already own port 8791.
if [[ "$mode" == --test || "$mode" == --review ]]; then
  port=$(python -c 'import socket
with socket.socket() as sock:
    sock.bind(("127.0.0.1", 0))
    print(sock.getsockname()[1])')
fi
if [[ "$mode" == --test ]]; then
  node tools/check_regional_wire.mjs
  node tools/height_view_clamp_test.js
  (cd rust_parser && cargo test --release -p sav_core --test regional_scene)
  mkdir -p ui_shots
  python tools/ui_behaviour.py --serve --port "$port" --suite 3d renderer hooks --capture ui_shots/regional.png
elif [[ "$mode" == --review ]]; then
  python tools/ui_behaviour.py --serve --port "$port" --suite 3d --review
fi
