import { defineActions, encodeActor, forReader, readActor, type Action, type Actor } from "whoacted"

const actions = defineActions({ "comment.created": {}, "draft.updated": "Updated" })
const event = actions["draft.updated"]({ principal: { id: "p" }, subject: "d" })
const visible: Action<"draft.updated"> = forReader(event)
void visible
// @ts-expect-error unknown action
void actions["draft.removed"]
// @ts-expect-error the authenticated account is required
actions["comment.created"]({ subject: "c", agent: { harness: "Codex" } })

const carried: Actor | undefined = readActor(encodeActor({ kind: "service", origin: "webhook" }))
void carried
// @ts-expect-error kind is person, service or guest
encodeActor({ kind: "robot" })
