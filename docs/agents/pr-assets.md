# Visual evidence for a pull request

Use this for screenshots, GIFs and exports that belong to a PR discussion. Keep files that users need to install a skill with the skill itself.

1. Render from the version under review. In a temporary folder, collect only the files intended for public viewing. Inspect them for private material, including notes and document metadata.
2. From the repository root, set `pr` to the PR number and `assets` to the absolute path of that folder. Create a commit containing just those files with a temporary index. The commit has no parent. The checkout and its staged changes stay intact.

   ```sh
   (
     set -eu
     : "${pr:?Set the PR number}" "${assets:?Set the assets directory}"
     tmp=$(mktemp -d)
     export GIT_INDEX_FILE="$tmp/index"
     trap 'rm -f "$GIT_INDEX_FILE"; rmdir "$tmp"' EXIT
     git --work-tree="$assets" add -f --all -- .
     node tests/private-data.mjs --cached
     git ls-files
     git commit-tree "$(git write-tree)" -m "Visuals for PR #$pr"
   )
   ```

3. Check the file list. Set `sha` to the printed commit ID. Publish it to a dedicated Git ref. Verify the remote ID and open each linked file before finishing the PR.

   ```sh
   git push origin "$sha:refs/pr-assets/$pr"
   git ls-remote origin "refs/pr-assets/$pr"
   ```

4. Embed images with `![Description](https://raw.githubusercontent.com/arthurbm/skills/SHA/FILE)`. Link PDFs the same way without the leading exclamation mark. Replace `SHA` with the full commit ID and `FILE` with the encoded relative path. Link the [file collection](https://github.com/arthurbm/skills/tree/489bb7345d4704389971fc7089bc7a58bdd18786) using the new commit ID in place of the example from PR #14.

Keep the ref after merging. Deleting the feature branch leaves it intact. To replace the files, create a new commit using the previous asset commit as its parent (`git commit-tree TREE -p OLD_SHA` after fetching that ref). Update the links. Delete the ref only when the maintainer explicitly wants to retire the assets. Removing it can break old links.
