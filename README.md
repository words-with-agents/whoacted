[![whoacted. A byline for every change.](https://raw.githubusercontent.com/words-with-agents/whoacted/main/docs/banner.svg)](https://words-with-agents.github.io/whoacted/)

<!-- automd:comark-badges packages=whoacted -->

[![npm version](https://comark-ui.onmax.me/badge.svg?source=npm-version&package=whoacted&label=whoacted&icon=npm)](https://www.npmjs.com/package/whoacted)
[![npm downloads](https://comark-ui.onmax.me/badge.svg?source=npm-downloads&package=whoacted&period=month&icon=npm)](https://www.npmjs.com/package/whoacted)
[![CI](https://comark-ui.onmax.me/badge.svg?source=github-actions&repository=words-with-agents%2Fwhoacted&workflow=ci.yml&icon=github)](https://github.com/words-with-agents/whoacted/actions/workflows/ci.yml)
[![license: MIT](https://comark-ui.onmax.me/badge.svg?label=license&value=MIT)](./LICENSE)

<!-- /automd -->

[![Documentation](https://comark-ui.onmax.me/badge.svg?label=docs&value=whoacted)](https://words-with-agents.github.io/whoacted/)

Record who made each change when people and agents share an account. The server supplies the account, client and time. The agent reports its harness, model and session on every write.

[Quick start](https://words-with-agents.github.io/whoacted/#record) · [Session privacy](https://words-with-agents.github.io/whoacted/#privacy) · [API](https://words-with-agents.github.io/whoacted/#api) · [Specification](SPEC.md)

## Record a change

Install with `npm install whoacted`. This ESM package has no runtime dependencies.

```ts
import { defineActions, forReader, formatAuthor, sessionLink } from "whoacted"

const record = defineActions({
  "draft.started": {},
  "draft.updated": {},
  "comment.created": {},
})

const event = record["draft.started"]({
  subject: "draft-42",
  principal: { id: "p1", name: "Ana" },
  client: "Gateway",
  agent: {
    harness: "Codex",
    model: "example-model",
    session: { harness: "T3 Code", thread: "t3-thread://v2/env/thread" },
  },
})

const view = forReader(event, "p1")
const account = view.principal.name ?? view.principal.id
formatAuthor(account, view.agent?.harness) // Codex (Ana)
sessionLink(view.agent?.session?.thread) // https://app.t3.codes/threads/env/thread
forReader(event).agent?.session?.thread // undefined
```

Record the event alongside the change in the same transaction. Pass `at` when the database already assigned a timestamp. Supply a fresh input for every action. Use `agentIdentity(client, harness)` to retain a distinct connected client as `via`. Pass `true` as its third argument if your client registry recognizes both names as aliases.

Validate untrusted input at your API boundary. The recorder selects known fields. It keeps a thread that is a usable link or a bare identifier such as `claude:abc`, and drops anything else. Use `forReader` on the server after checking access to the resource. It hides the link from other readers. Apply any additional restrictions on account names, models and host labels before sending the response. `sessionLink` checks syntax only and returns `null` for a bare identifier, which names no host. Restrict destinations to hosts your application trusts.

If your CLI uses [Readerly](https://github.com/words-with-agents/readerly), use its detection results as hints. A wrapper thread ID alone cannot identify a T3 Code environment. Ask the host for the complete link or omit it.

Read the [specification](SPEC.md) to implement the same contract in another language. The [agent guide](skills/whoacted/SKILL.md) covers handoffs and voice commands.

## Develop

Run `npm ci`, `npm run lint`, `npm run build`, `npm run typecheck` and `npm test` with Node 24.
