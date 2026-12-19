[![whoacted. A byline for every change.](https://raw.githubusercontent.com/words-with-agents/whoacted/main/docs/banner.svg)](https://words-with-agents.github.io/whoacted/)

<!-- automd:comark-badges packages=whoacted -->

[![npm version](https://comark-ui.onmax.me/badge.svg?source=npm-version&package=whoacted&label=whoacted&icon=npm)](https://www.npmjs.com/package/whoacted)
[![npm downloads](https://comark-ui.onmax.me/badge.svg?source=npm-downloads&package=whoacted&period=month&icon=npm)](https://www.npmjs.com/package/whoacted)
[![CI](https://comark-ui.onmax.me/badge.svg?source=github-actions&repository=words-with-agents%2Fwhoacted&workflow=ci.yml&icon=github)](https://github.com/words-with-agents/whoacted/actions/workflows/ci.yml)
[![license: MIT](https://comark-ui.onmax.me/badge.svg?label=license&value=MIT)](./LICENSE)

<!-- /automd -->

[![Documentation](https://comark-ui.onmax.me/badge.svg?label=docs&value=whoacted)](https://words-with-agents.github.io/whoacted/)

`whoacted` attributes each change to an account and, when present, its agent, formatting an author byline. Different agents and sessions can share one account.

## Record a change

In a Node.js 24 npm project ([Quick start](https://words-with-agents.github.io/whoacted/#record)):

```sh
npm install whoacted
```

Save `example.mjs` with fake IDs:

```js [example.mjs]
import { defineActions, forReader, formatAuthor } from "whoacted"

const actions = defineActions({
  "draft.started": {},
  "draft.updated": {},
  "draft.published": {},
})
const principal = { id: "p1", name: "Ana" }
const subject = "draft-42"
const events = [
  actions["draft.started"]({ principal, subject, agent: { harness: "Codex", session: { thread: "codex:abc" } } }),
  actions["draft.updated"]({ principal, subject, agent: { harness: "Claude Code", session: { thread: "claude:abc" } } }),
  actions["draft.published"]({ principal, subject }),
]

for (const event of events) {
  const owner = forReader(event, "p1")
  const anonymous = forReader(event)
  console.log(
    formatAuthor(owner.principal.name ?? owner.principal.id, owner.agent?.harness),
    "| owner:", owner.agent?.session?.thread,
    "| anonymous:", anonymous.agent?.session?.thread,
  )
}
```

```sh
node example.mjs
```

```text [Output]
Codex (Ana) | owner: codex:abc | anonymous: undefined
Claude Code (Ana) | owner: claude:abc | anonymous: undefined
Ana | owner: undefined | anonymous: undefined
```

This ESM package has no runtime dependencies. Authenticate and authorize each write and resource before calling `forReader`, which enforces neither. Send only the requester’s view and never log real thread IDs.

Treat [Readerly](https://github.com/words-with-agents/readerly) detection as hints. A wrapper ID lacks the T3 Code environment, so ask the host for the full link or omit it.

- [Session privacy](https://words-with-agents.github.io/whoacted/#privacy), reader access
- [API](https://words-with-agents.github.io/whoacted/#api), seven functions
- [Specification](SPEC.md), shipped language-independent contract
- [Agent guide](skills/whoacted/SKILL.md), handoffs and voice commands

## Develop

In a Node.js 24 checkout, install locked dependencies. Lint `src` and `test` with warnings as errors. Build into `dist`, typecheck TypeScript tests without emitting files and run Node’s JavaScript tests.

```sh
npm ci
npm run lint
npm run build
npm run typecheck
npm test
```
