# Whoacted 0.1

Each successful change has its own attribution. A draft can be started by one session, edited by another and published by a person. Keep all three records. Retrying the same committed write should return its existing result.

## Record

| Field | Source and meaning |
| --- | --- |
| `action` | Required application-defined name for the operation that committed. |
| `subject` | Required stable identifier of the affected object. |
| `at` | Required server time in integer milliseconds since the Unix epoch, UTC. |
| `principal.id` | Required account or guest identifier assigned by the application, scoped to its identity domain. |
| `principal.name`, `principal.kind` | Optional display name and one of `person`, `guest`, `service`. |
| `client` | Connected application identified by the server, when known. |
| `agent.harness`, `agent.model` | Executing tool and exact model reported for this action. |
| `agent.session.harness`, `agent.session.thread` | Host application and its private conversation link or identifier, when available. |

Omit unknown fields. Omit `agent` for direct human actions. A server that knows an agent acted can store an empty agent object when no metadata is available. Represent unattended jobs with their actual service principal. Keep human sponsorship and any explicit approval as separate evidence in the application. Never infer consent from account access.

## Boundaries

1. Authenticate and authorize each operation independently. Assign its principal from the request context. A resource owner, a previous writer or a name supplied by a model cannot establish identity.
2. Store the action with the mutation, including edits, replies, resolutions, restores and deletes. Preserve earlier records when ownership changes. Distinguish missing historical attribution from a known human write.
3. Treat claims about the harness, model and session as unverified. Validate field types and lengths. Accept only navigation links without secrets, or bare identifiers made of letters, digits and `. _ - : /`. Never copy prompts, credentials, transcripts or local paths into attribution.
4. Check resource access first. Keep session links private to the authenticated principal by default. Omit them from public exports, logs and notifications. The destination must enforce its own access rules.
5. Present the agent first, then the responsible account, as in `Codex (Ana)`. Make time and known origin available. Group agent actions only when their session and principal are known to match. Two hidden links cannot establish a match.

A T3 Code link uses `t3-thread://v2/<environment>/<thread>`. The environment ends at the first slash. Treat the remaining thread identifier as opaque and encode each identifier as a single path segment for web navigation. Preserve native links with dot segments to avoid browser path normalization.

## Carrier

A process can pass its actor to another process with the environment variable `WHOACTED_ACTOR` or the HTTP header `Whoacted-Actor`. The value is `field=value` pairs separated by `; `, for example `kind=service; harness=claude-code; origin=babysitter`. Fields are `kind` (`person`, `service` or `guest`), `harness`, `model` and `origin`. A value is at most 64 characters of letters, digits and `. _ - : /` that is a bare identifier, not a URL or a path. The whole carrier is at most 256 characters. A reader drops unknown fields and ignores a carrier that is malformed, repeats a field or breaks these limits. Session links never travel in the carrier.

The carrier is an unverified claim and a routing hint, such as telling unattended jobs from interactive sessions. It is never identity. Assign the principal from the authenticated request as in Boundaries.
