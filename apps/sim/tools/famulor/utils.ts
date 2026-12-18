import { toBooleanOrNull, toNumberOrNull, toStringOrNull } from '@sim/utils/coerce'
import { isRecordLike, toArray, toRecord, toRecordOrNull } from '@sim/utils/object'
import type {
  FamulorAssistant,
  FamulorAuthParams,
  FamulorCall,
  FamulorCallDetail,
  FamulorCampaign,
  FamulorPagination,
  FamulorPhoneNumber,
  FamulorTranscriptEntry,
} from '@/tools/famulor/types'
import type { ToolConfig } from '@/tools/types'

/** Hosted Famulor Platform API. White-label tenants serve the same paths on their own domain. */
const FAMULOR_DEFAULT_DOMAIN = 'app.famulor.io'

export const FAMULOR_AUTH_PARAMS = {
  accessToken: {
    type: 'string',
    required: true,
    visibility: 'hidden',
    description: 'Famulor API key resolved from the selected credential',
  },
  domain: {
    type: 'string',
    required: false,
    visibility: 'hidden',
    description: 'Famulor API host bound to the selected credential (defaults to app.famulor.io)',
  },
} as const satisfies ToolConfig['params']

export const FAMULOR_OAUTH = {
  required: true,
  provider: 'famulor',
  credentialKind: 'service-account',
  authoritativeParams: ['domain'],
} as const

const HOSTNAME_PATTERN =
  /^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/
const IPV4_PATTERN = /^\d{1,3}(?:\.\d{1,3}){3}$/

/**
 * Normalizes the Famulor host stored on a credential (`app.famulor.io`, `https://voice.example.com`,
 * or `https://voice.example.com/api/v1`) to a bare lowercase hostname. Blank means the hosted
 * platform. Anything that could steer the request to another path, carry credentials, use plain
 * HTTP, or target an IP address or local host is refused.
 */
export function normalizeFamulorDomain(value: unknown): string {
  if (value === undefined || value === null) return FAMULOR_DEFAULT_DOMAIN
  if (typeof value !== 'string') throw new Error('Famulor API host must be a string')
  const typed = value.trim()
  if (!typed) return FAMULOR_DEFAULT_DOMAIN
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(typed) && !/^https:\/\//i.test(typed)) {
    throw new Error('Famulor API host must use HTTPS')
  }
  let url: URL
  try {
    url = new URL(/^https:\/\//i.test(typed) ? typed : `https://${typed}`)
  } catch {
    throw new Error('Famulor API host must be a valid hostname or HTTPS URL')
  }
  const path = url.pathname.replace(/\/+$/, '')
  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.port ||
    (path !== '' && path !== '/api/v1')
  ) {
    throw new Error(
      'Famulor API host must be a bare host or HTTPS URL, optionally ending in /api/v1'
    )
  }
  const host = url.hostname.toLowerCase()
  if (
    !HOSTNAME_PATTERN.test(host) ||
    IPV4_PATTERN.test(host) ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    throw new Error('Famulor API host must be a public hostname, such as app.famulor.io')
  }
  if (host === 'famulor.de' || host.endsWith('.famulor.de')) {
    throw new Error('Use app.famulor.io or your Famulor white-label domain, not famulor.de')
  }
  return host
}

type QueryValue = string | number | boolean | null | undefined

/** Builds an absolute `/api/v1` URL on the credential's host, skipping blank query values. */
export function famulorUrl(
  params: Pick<FamulorAuthParams, 'domain'>,
  path: string,
  query: Record<string, QueryValue> = {}
): string {
  const url = new URL(`https://${normalizeFamulorDomain(params.domain)}/api/v1${path}`)
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue
    const text = typeof value === 'string' ? value.trim() : String(value)
    if (text === '') continue
    url.searchParams.set(key, text)
  }
  return url.toString()
}

/** Famulor authenticates with a `fam_...` API key sent as a bearer token. */
export function famulorHeaders(
  accessToken: string | undefined,
  hasBody = false
): Record<string, string> {
  if (!accessToken?.trim()) {
    throw new Error('Select a Famulor credential to run this tool')
  }
  return {
    Authorization: `Bearer ${accessToken.trim()}`,
    Accept: 'application/json',
    ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
  }
}

const E164_PATTERN = /^\+[1-9]\d{6,14}$/

/**
 * Normalizes a destination phone number to E.164. Spaces, dashes, dots, parentheses, and a
 * leading `00` international prefix are accepted and removed; anything else is refused before
 * a call is placed.
 */
export function normalizeE164(value: unknown, name = 'toNumber'): string {
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new Error(`${name} is required and must be a phone number in E.164 format`)
  }
  let text = String(value)
    .trim()
    .replace(/[\s\-().]/g, '')
  if (text.startsWith('00')) text = `+${text.slice(2)}`
  if (!E164_PATTERN.test(text)) {
    throw new Error(
      `${name} must be in E.164 format with a country code, for example +4915123456789`
    )
  }
  return text
}

/** Requires a non-blank identifier. */
export function requireId(value: unknown, name: string): string {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${name} is required`)
  }
  return value.trim()
}

/** Parses an optional JSON object given as an object or a JSON string. */
export function parseOptionalJsonObject(
  value: unknown,
  name: string
): Record<string, unknown> | undefined {
  if (value === undefined || value === null) return undefined
  let parsed: unknown = value
  if (typeof value === 'string') {
    if (!value.trim()) return undefined
    try {
      parsed = JSON.parse(value)
    } catch {
      throw new Error(`${name} must be valid JSON`)
    }
  }
  if (!isRecordLike(parsed) || Array.isArray(parsed)) {
    throw new Error(`${name} must be a JSON object`)
  }
  return parsed
}

const VARIABLE_NAME_PATTERN = /^[a-z][a-z0-9_]{0,63}$/
const RESERVED_VARIABLE_NAMES = new Set(['constructor', 'prototype', '__proto__'])

/** Validates per-call `variables`: lowercase snake_case names with string, number, or boolean values. */
export function parseCallVariables(
  value: unknown
): Record<string, string | number | boolean> | undefined {
  const parsed = parseOptionalJsonObject(value, 'variables')
  if (!parsed) return undefined
  const variables: Record<string, string | number | boolean> = {}
  for (const [key, entry] of Object.entries(parsed)) {
    if (!VARIABLE_NAME_PATTERN.test(key) || RESERVED_VARIABLE_NAMES.has(key)) {
      throw new Error(
        `variables key "${key}" must be lowercase snake_case, start with a letter, and be at most 64 characters`
      )
    }
    if (typeof entry === 'string') {
      if (entry.length > 2000) throw new Error(`variables.${key} must be at most 2000 characters`)
      variables[key] = entry
    } else if (typeof entry === 'number' && Number.isFinite(entry)) {
      variables[key] = entry
    } else if (typeof entry === 'boolean') {
      variables[key] = entry
    } else {
      throw new Error(`variables.${key} must be a string, number, or boolean`)
    }
  }
  return variables
}

/** Parses an optional integer within bounds, accepting numeric strings from block fields. */
function parseOptionalInteger(
  value: unknown,
  name: string,
  bounds: { min: number; max?: number }
): number | undefined {
  if (value === undefined || value === null || value === '') return undefined
  const parsed = typeof value === 'string' ? Number(value.trim()) : value
  if (typeof parsed !== 'number' || !Number.isInteger(parsed)) {
    throw new Error(`${name} must be an integer`)
  }
  if (parsed < bounds.min || (bounds.max !== undefined && parsed > bounds.max)) {
    throw new Error(
      bounds.max === undefined
        ? `${name} must be at least ${bounds.min}`
        : `${name} must be between ${bounds.min} and ${bounds.max}`
    )
  }
  return parsed
}

/** Parses an optional boolean, accepting the strings `true` and `false`. */
export function parseOptionalBoolean(value: unknown, name: string): boolean | undefined {
  if (value === undefined || value === null || value === '') return undefined
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const text = value.trim().toLowerCase()
    if (text === 'true') return true
    if (text === 'false') return false
  }
  throw new Error(`${name} must be true or false`)
}

/** Returns the trimmed string, or undefined when blank. */
export function optionalString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const text = value.trim()
  return text ? text : undefined
}

/** Reads `meta.pagination` from a list envelope. */
export function mapPagination(meta: unknown): FamulorPagination {
  const pagination = toRecord(toRecord(meta).pagination)
  return {
    limit: toNumberOrNull(pagination.limit),
    offset: toNumberOrNull(pagination.offset),
    total: toNumberOrNull(pagination.total),
  }
}

/** Unwraps the `{ data }` success envelope, failing on an unexpected shape. */
export function unwrapData(payload: unknown): unknown {
  const record = toRecord(payload)
  if (!('data' in record)) {
    throw new Error('Famulor response did not include a data field')
  }
  return record.data
}

export function mapAssistant(value: unknown): FamulorAssistant {
  const a = toRecord(value)
  return {
    id: toStringOrNull(a.id) ?? '',
    name: toStringOrNull(a.name),
    isActive: toBooleanOrNull(a.is_active),
    mode: toStringOrNull(a.mode),
    primaryLanguage: toStringOrNull(a.primary_language) ?? toStringOrNull(a.stt_language),
    firstMessage: toStringOrNull(a.first_message),
    systemPrompt: toStringOrNull(a.system_prompt),
    llmProvider: toStringOrNull(a.llm_provider),
    llmModel: toStringOrNull(a.llm_model),
    ttsProvider: toStringOrNull(a.tts_provider),
    ttsVoice: toStringOrNull(a.tts_voice),
    outboundPhoneNumberId: toStringOrNull(a.outbound_phone_number_id),
    knowledgebaseId: toStringOrNull(a.knowledgebase_id),
    webhookUrl: toStringOrNull(a.webhook_url),
    recordingEnabled: toBooleanOrNull(a.recording_enabled),
    maxCallDurationSec: toNumberOrNull(a.max_call_duration_sec),
    tags: toArray(a.tags).filter((tag): tag is string => typeof tag === 'string'),
    variables: toArray(a.variables),
    createdAt: toStringOrNull(a.created_at),
    updatedAt: toStringOrNull(a.updated_at),
  }
}

function transcriptText(content: unknown): string | null {
  if (typeof content === 'string') return content
  if (Array.isArray(content)) {
    const parts = content.filter((part): part is string => typeof part === 'string')
    return parts.length ? parts.join('\n') : null
  }
  return null
}

/** Flattens `transcript.items` (messages and tool calls) into readable entries. */
export function mapTranscript(transcript: unknown): FamulorTranscriptEntry[] {
  const items = toArray(toRecord(transcript).items)
  return items.map((raw) => {
    const item = toRecord(raw)
    const type = toStringOrNull(item.type) ?? 'unknown'
    let text: string | null = null
    if (type === 'message') text = transcriptText(item.content)
    else if (type === 'function_call') text = toStringOrNull(item.arguments)
    else if (type === 'function_call_output') text = toStringOrNull(item.output)
    return {
      type,
      role: toStringOrNull(item.role),
      text,
      name: toStringOrNull(item.name),
      isError: toBooleanOrNull(item.is_error),
    }
  })
}

export function mapCall(value: unknown): FamulorCall {
  const c = toRecord(value)
  const failure = toRecordOrNull(c.failure)
  return {
    id: toStringOrNull(c.id) ?? '',
    assistantId: toStringOrNull(c.assistant_id),
    phoneNumberId: toStringOrNull(c.phone_number_id),
    direction: toStringOrNull(c.direction),
    fromNumber: toStringOrNull(c.from_number),
    toNumber: toStringOrNull(c.to_number),
    status: toStringOrNull(c.status),
    startedAt: toStringOrNull(c.started_at),
    answeredAt: toStringOrNull(c.answered_at),
    endedAt: toStringOrNull(c.ended_at),
    durationSec: toNumberOrNull(c.duration_sec),
    summary: toStringOrNull(c.summary),
    sentiment: toStringOrNull(c.sentiment),
    success: toBooleanOrNull(c.success),
    amdResult: toStringOrNull(c.amd_result),
    leadId: toStringOrNull(c.lead_id),
    failure: failure
      ? {
          domain: toStringOrNull(failure.domain),
          code: toStringOrNull(failure.code),
          message: toStringOrNull(failure.message),
          retryable: toBooleanOrNull(failure.retryable),
          action: toStringOrNull(failure.action),
        }
      : null,
    transcript: mapTranscript(c.transcript),
    metadata: toRecordOrNull(c.metadata),
    createdAt: toStringOrNull(c.created_at),
    updatedAt: toStringOrNull(c.updated_at),
  }
}

export function mapCallDetail(value: unknown): FamulorCallDetail {
  const c = toRecord(value)
  return {
    ...mapCall(value),
    structuredTranscript: toStringOrNull(c.structured_transcript),
    recordingUrl: toStringOrNull(c.recording_url),
    evaluation: c.evaluation ?? null,
    analysis: toRecordOrNull(c.analysis),
    contact: toRecordOrNull(c.contact),
    events: toArray(c.events).map((raw) => {
      const event = toRecord(raw)
      return {
        id: toStringOrNull(event.id),
        type: toStringOrNull(event.type),
        payload: toRecordOrNull(event.payload),
        createdAt: toStringOrNull(event.created_at),
      }
    }),
  }
}

export function mapCampaign(value: unknown): FamulorCampaign {
  const c = toRecord(value)
  return {
    id: toStringOrNull(c.id) ?? '',
    name: toStringOrNull(c.name),
    status: toStringOrNull(c.status),
    channel: toStringOrNull(c.channel),
    assistantId: toStringOrNull(c.assistant_id),
    concurrency: toNumberOrNull(c.concurrency),
    retryMax: toNumberOrNull(c.retry_max),
    retryDelayMinutes: toNumberOrNull(c.retry_delay_minutes),
    timezone: toStringOrNull(c.timezone),
    callingWindows: toRecordOrNull(c.calling_windows),
    scheduledStartAt: toStringOrNull(c.scheduled_start_at),
    startedAt: toStringOrNull(c.started_at),
    completedAt: toStringOrNull(c.completed_at),
    createdAt: toStringOrNull(c.created_at),
    updatedAt: toStringOrNull(c.updated_at),
  }
}

export function mapPhoneNumber(value: unknown): FamulorPhoneNumber {
  const p = toRecord(value)
  return {
    id: toStringOrNull(p.id) ?? '',
    number: toStringOrNull(p.number),
    label: toStringOrNull(p.label),
    assistantId: toStringOrNull(p.assistant_id),
    directionInbound: toBooleanOrNull(p.direction_inbound),
    directionOutbound: toBooleanOrNull(p.direction_outbound),
    source: toStringOrNull(p.source),
    countryIso: toStringOrNull(p.country_iso),
    numberType: toStringOrNull(p.number_type),
    status: toStringOrNull(p.status),
    smsCapable: toBooleanOrNull(p.sms_capable),
    createdAt: toStringOrNull(p.created_at),
    updatedAt: toStringOrNull(p.updated_at),
  }
}

export const FAMULOR_PAGINATION_PARAMS = {
  limit: {
    type: 'number',
    required: false,
    visibility: 'user-or-llm',
    description: 'Page size, 1 to 200 (default 50)',
  },
  offset: {
    type: 'number',
    required: false,
    visibility: 'user-or-llm',
    description: 'Number of items to skip (default 0)',
  },
} as const satisfies ToolConfig['params']

/** Validated `limit` and `offset` query values. */
export function paginationQuery(params: { limit?: unknown; offset?: unknown }) {
  return {
    limit: parseOptionalInteger(params.limit, 'limit', { min: 1, max: 200 }),
    offset: parseOptionalInteger(params.offset, 'offset', { min: 0 }),
  }
}
