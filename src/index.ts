/** A person or service account identified by the application. */
export interface Principal {
  id: string
  name?: string
  kind?: "person" | "service" | "guest"
}

/** Self-reported metadata. Never use these fields to authorize an action. */
export interface Agent {
  harness?: string
  model?: string
  session?: { harness?: string; thread?: string }
}

export interface Attribution {
  principal: Principal
  client?: string
  agent?: Agent
}

export interface Action<Name extends string = string> extends Attribution {
  action: Name
  subject: string
  at: number
}

export function formatAuthor(account: string, agent?: string | null): string {
  return agent ? `${agent} (${account})` : account
}

/** Resolve a declared harness against the authenticated client, preserving the route. */
export function agentIdentity(client: string, harness?: string | null, sameClient = false) {
  const name = harness?.trim() || client
  const via = sameClient || name.toLowerCase() === client.trim().toLowerCase() ? null : client
  return { name, via }
}

/** Return a navigable link. A bare thread id does not identify a host. */
export function sessionLink(thread?: string | null): string | null {
  if (!thread?.isWellFormed() || /\p{Cc}/u.test(thread)) return null
  const prefix = "t3-thread://v2/"
  if (!thread.startsWith(prefix)) {
    const url = URL.parse(thread)
    if (!url || url.username || url.password) return null
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null
  }
  const parts = thread.slice(prefix.length)
  const slash = parts.indexOf("/")
  if (slash < 1 || slash === parts.length - 1) return null
  const environment = parts.slice(0, slash)
  const id = parts.slice(slash + 1)
  if ([environment, id].some(part => part === "." || part === "..")) return thread
  return `https://app.t3.codes/threads/${encodeURIComponent(environment)}/${encodeURIComponent(id)}`
}

export interface ActionInput extends Attribution {
  subject: string
  /** Server time in Unix milliseconds. Defaults to the instant the action is recorded. */
  at?: number
}

function isBareId(thread: string): boolean {
  if (!/^[\w.:/-]+$/.test(thread)) return false
  if (/^(?:https?|t3-thread|file|ftp|javascript|vbscript|data|blob|about|mailto|tel):/i.test(thread)) return false
  return !thread.includes(":/") && thread.split("/").every(part => part && part !== "." && part !== "..")
}

function snapshot(agent: Agent, includeThread: boolean): Agent {
  const { harness, model, session } = agent
  const value = includeThread ? session?.thread : undefined
  const thread = typeof value === "string" && (isBareId(value) || sessionLink(value)) ? value : undefined
  return {
    ...(harness && { harness }),
    ...(model && { model }),
    ...((thread || session?.harness) && {
      session: {
        ...(session?.harness && { harness: session.harness }),
        ...(thread && { thread }),
      },
    }),
  }
}

/** Build one recorder per action. Catalog values can hold application labels or other metadata. */
export function defineActions<Name extends string>(catalog: Record<Name, unknown>) {
  const entries = Object.keys(catalog).map(action => {
    function record({ principal, subject, at = Date.now(), client, agent }: ActionInput): Action {
      const { id, name, kind } = principal
      if (!id.trim() || !subject.trim() || !action.trim()) throw new TypeError("An action needs a principal, subject and name")
      if (!Number.isSafeInteger(at)) throw new TypeError("Expected Unix milliseconds")
      return {
        action, subject, at,
        principal: { id, ...(name && { name }), ...(kind && { kind }) },
        ...(client && { client }),
        ...(agent && { agent: snapshot(agent, true) }),
      }
    }
    return [action, record]
  })
  return Object.fromEntries(entries) as { [K in Name]: (input: ActionInput) => Action<K> }
}

/** Expose a private thread only to its authenticated principal. */
export function forReader<Name extends string>(event: Action<Name>, readerId?: string | null): Action<Name> {
  const { principal, agent } = event
  const view = { ...event, principal: { ...principal } }
  if (agent) view.agent = snapshot(agent, !!readerId && readerId === principal.id && principal.kind !== "guest")
  return view
}

/** Environment variable that carries an actor between processes. */
export const ACTOR_ENV = "WHOACTED_ACTOR"
/** HTTP header that carries an actor between services. */
export const ACTOR_HEADER = "Whoacted-Actor"

/** An unverified claim about who is acting. A routing hint, never identity. */
export interface Actor {
  kind?: NonNullable<Principal["kind"]>
  harness?: string
  model?: string
  /** What started the work, such as `webhook`. */
  origin?: string
}

const actorFields = ["kind", "harness", "model", "origin"] as const
const actorKinds = ["person", "service", "guest"]
const maxActorLength = 256

function actorField(key: string, value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 64 || !isBareId(value)) return undefined
  return key !== "kind" || actorKinds.includes(value) ? value : undefined
}

/** Encode an actor as `kind=service; harness=claude-code; origin=babysitter`. Invalid or unknown fields are dropped. */
export function encodeActor(actor: Actor): string | undefined {
  const parts = actorFields.flatMap(key => {
    const value = actorField(key, actor[key])
    return value ? [`${key}=${value}`] : []
  })
  const value = parts.join("; ")
  return value && value.length <= maxActorLength ? value : undefined
}

/** Parse the `WHOACTED_ACTOR` environment value or `Whoacted-Actor` header. Returns `undefined` for anything else. */
export function readActor(value: unknown): Actor | undefined {
  if (typeof value !== "string" || value.length > maxActorLength) return undefined
  const actor: Record<string, string> = {}
  const seen = new Set<string>()
  for (const part of value.split(";")) {
    if (!part.trim()) continue
    const [key, field, ...rest] = part.split("=").map(item => item.trim())
    if (rest.length || !key || seen.has(key)) return undefined
    const checked = actorField(key, field)
    if (!checked) return undefined
    seen.add(key)
    if ((actorFields as readonly string[]).includes(key)) actor[key] = checked
  }
  return Object.keys(actor).length ? actor as Actor : undefined
}
