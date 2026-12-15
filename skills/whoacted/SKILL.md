---
name: whoacted
description: Report the current agent, model and session when creating or changing drafts, comments, publications or other records in apps that support action attribution.
---

Include your own known metadata on every write, including the first draft, subsequent edits, replies and resolutions. Use the app's structured agent field. Keep the text of the contribution free of signatures.

```json
{
  "agent": {
    "harness": "Codex",
    "model": "example-model",
    "session": { "harness": "T3 Code", "thread": "t3-thread://v2/env/thread" }
  }
}
```

Replace the example with the current runtime's values. Use the complete link supplied by the host. Omit unknown fields. Never reuse the previous writer's session or invent a link from a local ID. If another agent takes over, it sends its own origin.

Let the server identify the account and assign the time. For a voice command, report the agent that performed the change. A speaker's name or a transcript cannot prove identity or approval. Keep recordings, prompts and credentials out of metadata.

Check the saved attribution when the app returns it. If a reader cannot see the private link, do not paste it into a public comment to compensate.
