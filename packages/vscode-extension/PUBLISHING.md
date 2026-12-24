# Publishing

Nothing here runs by itself. `npm run package:dry-run` only builds and checks a local `.vsix`.

Once, by hand:

1. Create the `policypeek` publisher at <https://marketplace.visualstudio.com/manage>. If the name is taken, change
   `publisher` in `package.json`.
2. For Cursor and Windsurf, create an <https://open-vsx.org> account, sign its publisher agreement, then run
   `npx ovsx create-namespace policypeek`.

For each release:

1. Refresh the catalog: `node scripts/generate-registry-snapshot.mjs` from the top of the repo.
2. Raise `version` in `package.json` and add it to `CHANGELOG.md`.
3. Run `npm test`, then `npm run package:dry-run`.
4. Install `dist/policypeek-vscode-<version>.vsix` in each editor with "Install from VSIX" and try it.
5. Upload that same file: `npx vsce publish --packagePath <file>` and `npx ovsx publish <file>`.
