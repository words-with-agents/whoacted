# whoacted

Show who made each change, even when two agents work through the same account.

| Time (UTC) | Action | Author | Origin |
| --- | --- | --- | --- |
| 09:12 | Started a draft | Codex (Ana) | T3 Code, session A |
| 09:16 | Updated the draft | Claude Code (Ana) | Terminal |
| 09:21 | Published | Ana | Web |

The server supplies the account, connected client and time. The agent reports its harness, model and session on every write. Attribution alone says nothing about approval.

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

Validate untrusted input at your API boundary. The recorder selects known fields and drops unusable thread links. Use `forReader` on the server after checking access to the resource. It hides the link from other readers. Apply any additional restrictions on account names, models and host labels before sending the response. `sessionLink` checks syntax only. Restrict destinations to hosts your application trusts.

If your CLI uses [Readerly](https://github.com/words-with-agents/readerly), use its detection results as hints. A wrapper thread ID alone cannot identify a T3 Code environment. Ask the host for the complete link or omit it.

Read the [specification](SPEC.md) to implement the same contract in another language. The [agent guide](skills/whoacted/SKILL.md) covers handoffs and voice commands.

## Develop

Run `npm ci`, `npm run lint`, `npm run build`, `npm run typecheck` and `npm test` with Node 24.
