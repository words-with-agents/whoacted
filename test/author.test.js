import assert from "node:assert/strict"
import test from "node:test"
import { ACTOR_ENV, ACTOR_HEADER, agentIdentity, defineActions, encodeActor, readActor, forReader, formatAuthor, sessionLink } from "whoacted"

test("credit the agent first and keep a distinct connected client", () => {
  assert.equal(formatAuthor("Ana"), "Ana")
  assert.equal(formatAuthor("Ana", "Codex"), "Codex (Ana)")
  assert.deepEqual(agentIdentity("Gateway", " Codex "), { name: "Codex", via: "Gateway" })
  assert.equal(agentIdentity("Codex", "codex").via, null)
  assert.equal(agentIdentity("Claude", "Claude Code", true).via, null)
  assert.equal(agentIdentity("Codex").name, "Codex")
})

test("a session must identify a safe destination", () => {
  for (const bad of [undefined, "local-id", "javascript:alert(1)", "https://a:b@example.org", "t3-thread://v2/env/", "file:///a", "t3-thread://v2//id", "https://exam\nple.org"]) {
    assert.equal(sessionLink(bad), null)
  }
  assert.equal(sessionLink("https://example.org/session"), "https://example.org/session")
  assert.equal(sessionLink("t3-thread://v2/env:1/child/a%2Fb"), "https://app.t3.codes/threads/env%3A1/child%2Fa%252Fb")
  assert.equal(sessionLink("t3-thread://v2/env/.."), "t3-thread://v2/env/..")
})

test("snapshot each write and scope private links to the authenticated principal", () => {
  const actions = defineActions({ started: {}, updated: {} })
  const principal = { id: "p", name: "Ana", email: "private" }
  const session = { harness: "T3 Code", thread: "t3-thread://v2/env/first", token: "secret" }
  const agent = { harness: "Codex", model: "model-a", session, prompt: "private" }
  const input = { principal, agent, subject: "draft", client: "Gateway", at: 123 }
  const first = actions.started(input)
  session.thread = "https://example.org/second"
  const second = actions.updated(input)
  assert.deepEqual(first, {
    action: "started", subject: "draft", at: 123, client: "Gateway",
    principal: { id: "p", name: "Ana" },
    agent: { harness: "Codex", model: "model-a", session: { harness: "T3 Code", thread: "t3-thread://v2/env/first" } },
  })
  assert.equal(forReader(second, "p").agent.session.thread, session.thread)
  for (const id of ["other", null, undefined]) {
    assert.deepEqual(forReader(first, id).agent.session, { harness: "T3 Code" })
  }
  assert.equal(forReader(first, "p").agent.session.thread, "t3-thread://v2/env/first")
  principal.kind = "guest"
  assert.equal(forReader(actions.updated(input), "p").agent.session.thread, undefined)
  principal.kind = undefined
  for (const id of ["claude:abc", "codex:019a-7f", "env/thread_1.2"]) {
    session.thread = id
    assert.equal(forReader(actions.updated(input), "p").agent.session.thread, id)
    assert.equal(forReader(actions.updated(input), "other").agent.session.thread, undefined)
    assert.equal(sessionLink(id), null)
  }
  for (const bad of [
    "file:///home/alice/.ssh/id_rsa", "file:private", "/home/alice", "C:/Users/alice", "./private", "env/../private",
    "ftp://example.org", "//example.org", "t3-thread://v2/env/", "https://", "https://a:b@example.org",
    "javascript:alert(1)", "javascript:%61lert", "JavaScript:document.cookie", "two words", "",
  ]) {
    session.thread = bad
    assert.equal(actions.updated(input).agent.session.thread, undefined, bad)
  }
})

test("editing one reader's view leaves the recorded action and other views intact", () => {
  const { edit } = defineActions({ edit: {} })
  for (const agent of [undefined, { session: { thread: "first" } }]) {
    const event = edit({ principal: { id: "p", name: "Ana" }, subject: "draft", agent })
    const view = forReader(event)
    view.principal.name = "Anonymous"
    view.subject = "Hidden"
    assert.equal(event.principal.name, "Ana")
    assert.equal(event.subject, "draft")
    const owner = forReader(event, "p")
    assert.equal(owner.principal.name, "Ana")
    assert.equal(owner.agent?.session.thread, agent?.session.thread)
  }
})

test("direct writes have no inferred agent or inherited origin", () => {
  const { write } = defineActions({ write: {} })
  const event = write({ principal: { id: "a" }, subject: "x" })
  assert.ok(Number.isSafeInteger(event.at))
  assert.equal(event.agent, undefined)
  assert.throws(() => write({ ...event, principal: { id: " " } }), TypeError)
  assert.throws(() => write({ ...event, at: NaN }), TypeError)
})

test("carry an actor between processes", () => {
  const actor = { kind: "service", harness: "claude-code", model: "m-1", origin: "babysitter" }
  const value = encodeActor(actor)
  assert.equal(value, "kind=service; harness=claude-code; model=m-1; origin=babysitter")
  assert.deepEqual(readActor(value), actor)
  assert.equal(readActor("kind=service;harness=claude-code").harness, "claude-code")
  assert.equal(encodeActor({}), undefined)
  assert.equal(ACTOR_ENV, "WHOACTED_ACTOR")
  assert.equal(ACTOR_HEADER, "Whoacted-Actor")
})

test("an environment value and a header share one parser and drop unknown fields", () => {
  const value = "kind=person; token=abc; origin=cli"
  assert.deepEqual(readActor(value), { kind: "person", origin: "cli" })
  assert.deepEqual(readActor(new Headers({ [ACTOR_HEADER]: value }).get(ACTOR_HEADER)), readActor(value))
  assert.deepEqual(readActor({ [ACTOR_ENV]: value }[ACTOR_ENV]), readActor(value))
})

test("validate the whole carrier before dropping unknown fields", () => {
  for (const extra of ["future=a; future=b", "future=", "future=/tmp/file", `future=${"a".repeat(65)}`]) {
    assert.equal(readActor(`kind=service; ${extra}`), undefined, extra)
  }
  assert.deepEqual(readActor(`kind=service; future=${"a".repeat(64)}`), { kind: "service" })
})

test("reject an actor that is long, a path, a link, malformed or has a bad kind", () => {
  const bad = [
    undefined, null, 5, {}, ["kind=service"], "", ";", "kind", "kind=", "=service", "kind=robot", "kind=Service",
    `origin=${"a".repeat(65)}`, `origin=a; ${"model=b; ".repeat(40)}`,
    "origin=/etc/passwd", "origin=../x", "origin=a/../b", "origin=~/key", "origin=C:\\x", "origin=https://example.org",
    "origin=a b", "origin=a\nb", "origin=caf\u00e9", "origin=a=b", "kind=service; kind=person", "model=a,b",
  ]
  for (const value of bad) assert.equal(readActor(value), undefined)
  assert.equal(readActor("token=abc; prompt=hi"), undefined)
  assert.equal(encodeActor({ kind: "robot", origin: "/etc" }), undefined)
  assert.equal(encodeActor({ origin: "a".repeat(65) }), undefined)
  assert.equal(encodeActor({ kind: "guest", origin: "a b", thread: "t3-thread://v2/e/t" }), "kind=guest")
})
