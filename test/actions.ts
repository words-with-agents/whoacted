import { defineActions, forReader, type Action } from "whoacted"

const actions = defineActions({ "comment.created": {}, "draft.updated": "Updated" })
const event = actions["draft.updated"]({ principal: { id: "p" }, subject: "d" })
const visible: Action<"draft.updated"> = forReader(event)
void visible
// @ts-expect-error unknown action
void actions["draft.removed"]
// @ts-expect-error the authenticated account is required
actions["comment.created"]({ subject: "c", agent: { harness: "Codex" } })
