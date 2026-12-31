English · [简体中文](CONTRIBUTING.zh-CN.md)

# Contributing

Read the [README](../README.md), the [architecture notes](../docs/ARCHITECTURE.md) and the [rules scope](../docs/GAME_RULES.md) of the game you are changing first. Most of the developer docs are in Chinese. Open an issue with the steps to reproduce or the goal, then work on a small branch.

```sh
git switch main
git pull --ff-only
git switch -c george/short-description
# change the source, the tests and the related docs
npm run format:check
npm run typecheck
npm test
npm run build
git diff --check
git add <specific files>
git commit -m "Fix ..."
git push -u origin george/short-description
```

In a fresh clone the GitHub remote is `origin`. In the older development folder it is called `github`, so check with `git remote -v` first. Open a pull request against `main` and describe the problem players saw, what changed, the tests you ran and any effect on compatibility. After the merge, release by following the [deployment notes](../docs/DEPLOYMENT.md). Pushing to GitHub does not publish the site.

Keep rule fixes and large reformatting in separate pull requests. When you change saved state, account for rooms that are already in progress. When you change a private field, check what every player receives. When you change a tutorial, check it by playing the real actions, not only by replacing the text. New Chinese text can require a font subset update; see [public/fonts/README.md](../public/fonts/README.md).

Each document has one job. The README is the entry point, STATUS covers the current scope and open work, CHANGELOG covers changes, and DEPLOYMENT covers actual releases. Do not keep appending test history to the README. Record rule decisions in GAME_RULES; the code and tests remain the exact reference.

Do not commit databases, cookies, credentials, screenshots that show private information, `node_modules`, `dist` or absolute paths from your machine. Keep third-party licences. Do not add official artwork or rulebook PDFs that you have no permission to distribute.
