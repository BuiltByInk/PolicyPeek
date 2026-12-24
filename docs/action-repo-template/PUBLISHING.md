# Publishing to GitHub Marketplace

Steps for Elliot. Nothing here runs by itself, and the sync script never commits, tags or pushes.

This folder is the template. The published repo gets five files: `action.yml`, `README.md`, `LICENSE`, `package.json`
and `dist/index.js`. The bundle comes from `action/dist/`, so it isn't kept here twice.

## Before you start

- **Read `README.md` in this folder.** It becomes the public listing.
- **The hosted API.** The README says it is not live, and its examples use `offline: true`. If the API is live when you
  publish, remove that notice and those lines first.
- **GitHub account.** Publishing needs two-factor sign-in, and the owner of the repo has to accept the GitHub
  Marketplace Developer Agreement once. GitHub asks for this in step 5.

Run every command from the top of the PolicyPeek repo unless a step says otherwise. You need Node 22 or later, and the
`gh` CLI signed in to an account that can create repos under `BuiltByInk`.

## First release

### 1. Check the bundle

```bash
git switch main && git pull
```

```bash
(cd action && npm ci && npm run check && npm test)
```

```bash
node --test docs/action-repo-template/test/*.test.mjs
```

All of them must pass. If `npm run check` says the bundle is out of date, fix that on `main` first.

### 2. Create the repo

It must be public, or GitHub won't list it. This creates it empty and clones it next to PolicyPeek:

```bash
(cd .. && gh repo create BuiltByInk/policypeek-action --public --description "Finds the AI vendors in a repo and fails the build when their published data policy breaks your rules." --clone)
```

### 3. Fill it and push

```bash
node docs/action-repo-template/sync-from-monorepo.mjs ../policypeek-action
```

It should end with a list of five files. Then:

```bash
cd ../policypeek-action
```

```bash
git switch -c main 2>/dev/null || git switch main
```

```bash
git add -A && git status --short
```

Check that `dist/index.js` is in the list. If it isn't, a global gitignore is hiding it: run `git add -f dist/index.js`.

```bash
git commit -m "PolicyPeek action v1.0.0" && git push -u origin main
```

### 4. Try it, then tag it

In any other repo, open a pull request that adds the quick start workflow from the README, with `@main` in place of
`@v1`. Check that the step runs and the comment appears. This is the first run on a real GitHub runner, so don't skip it.

Then, in `policypeek-action`:

```bash
git tag -a v1.0.0 -m "v1.0.0" && git tag -a v1 -m "v1" "v1.0.0^{}"
```

```bash
git push origin v1.0.0 v1
```

`v1.0.0` never moves. `v1` moves to each new release, and it is what users put in their workflows.

### 5. Publish the listing

1. Open <https://github.com/BuiltByInk/policypeek-action/releases/new?tag=v1.0.0>.
2. Under **Release Action**, tick **Publish this Action to the GitHub Marketplace**. If the box is greyed out, follow the
   link beside it to accept the agreement, then come back.
3. Wait for "Everything looks good!". If the name is taken, see [Problems](#problems).
4. **Primary category:** Security. **Another category:** Code quality.
5. Check that the tag is `v1.0.0`. Title: `v1.0.0`. Release notes:

   ```text
   First release. Finds the AI vendors a repo uses, marks the ones a pull request adds, and fails the build when a
   vendor's published data policy breaks your rules. Uses the bundled catalog with `offline: true`.
   ```

6. Click **Publish release**. GitHub lists it at once, without a review.

Make a release for `v1.0.0` only, never for `v1`. If immutable releases are on, a release locks its tag, and `v1` could
no longer move.

### 6. Check it

1. Open <https://github.com/marketplace/actions/policypeek-ai-vendor-check>. GitHub makes this address from the name. If it
   differs, fix the Marketplace badge in this folder's `README.md`.
2. In the pull request from step 4, change `@main` to `@v1` and check that it still passes.

## Later releases

1. In PolicyPeek, refresh the catalog, rebuild and merge to `main`:

   ```bash
   node scripts/generate-registry-snapshot.mjs && (cd action && npm ci && npm run build)
   ```

2. Repeat step 1 of the first release, then run the sync command from step 3.
3. In `policypeek-action`, commit and tag. For `v1.0.1`:

   ```bash
   git add -A && git commit -m "PolicyPeek action v1.0.1" && git push
   ```

   ```bash
   git tag -a v1.0.1 -m "v1.0.1" && git tag -fa v1 -m "v1" "v1.0.1^{}"
   ```

   ```bash
   git push origin v1.0.1 && git push --force origin v1
   ```

   The force push moves only the `v1` tag.

4. Draft a release for `v1.0.1` with the Marketplace box ticked.

Raise the last number for fixes and catalog updates, and the middle one for new inputs. If a change can break someone's
workflow, start `v2` and leave `v1` where it is.

## Undo

- **Bad release:** move `v1` back with `git tag -fa v1 -m "v1" "v1.0.0^{}" && git push --force origin v1`, using the last
  good version.
- **Remove the listing:** edit each release and untick the Marketplace box. Keep the repo, because deleting it breaks
  every workflow that uses it.

## Problems

| What you see | What to do |
|---|---|
| The name is taken | Change `name` in both `action/action.yml` and this folder's `action.yml`, merge, sync again, and move the tags before you publish |
| The sync says `action.yml` differs | An input or text changed in `action/action.yml`. Copy it here and update the README tables |
| `'using: node22' is not supported` | The wrong `action.yml` was copied. This one uses `node24` |
| The step can't reach the API | Set `offline: true` until the hosted API is live |

The version inside the SARIF file is the CLI's (`0.1.0` now), not the release tag.
