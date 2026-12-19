---
name: whoacted
description: Attach agent origin to each write in apps that accept whoacted metadata.
---

Send your own known fields on every write. Omit unknowns. Never reuse another session’s link.

```json
{
  "agent": {
    "harness": "Codex",
    "model": "example-model",
    "session": { "harness": "T3 Code", "thread": "t3-thread://v2/env/thread" }
  }
}
```

Keep links private. For voice commands, name the executing agent. The server verifies identity and approval.

When you start another process or call a service as an unattended job, pass `WHOACTED_ACTOR` or the `Whoacted-Actor` header, built with `encodeActor({ kind: "service", harness, origin })`. It is an unverified routing hint. It never carries a session link.
