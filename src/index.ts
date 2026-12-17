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
  if (!agent) return event
  return { ...event, agent: snapshot(agent, !!readerId && readerId === principal.id && principal.kind !== "guest") }
}
