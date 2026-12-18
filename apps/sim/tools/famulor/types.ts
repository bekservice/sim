import type { OutputProperty, ToolResponse } from '@/tools/types'

export interface FamulorAuthParams {
  accessToken: string
  domain?: string
}

interface FamulorPaginationParams {
  limit?: number | string
  offset?: number | string
}

export type FamulorListAssistantsParams = FamulorAuthParams & FamulorPaginationParams

export interface FamulorGetAssistantParams extends FamulorAuthParams {
  assistantId: string
}

export interface FamulorMakeCallParams extends FamulorAuthParams {
  assistantId: string
  toNumber: string
  phoneNumberId?: string
  lead?: Record<string, unknown> | string
  variables?: Record<string, unknown> | string
}

export interface FamulorListCallsParams extends FamulorAuthParams, FamulorPaginationParams {
  assistantId?: string
  campaignId?: string
  status?: string
  direction?: string
  sort?: string
  from?: string
  to?: string
  sentiment?: string
  success?: boolean | string
  q?: string
}

export interface FamulorGetCallParams extends FamulorAuthParams {
  callId: string
}

export interface FamulorListCampaignsParams extends FamulorAuthParams, FamulorPaginationParams {
  status?: string
}

export interface FamulorListPhoneNumbersParams extends FamulorAuthParams, FamulorPaginationParams {
  assistantId?: string
  status?: string
  country?: string
}

export interface FamulorPagination {
  limit: number | null
  offset: number | null
  total: number | null
}

export interface FamulorAssistant {
  id: string
  name: string | null
  isActive: boolean | null
  mode: string | null
  primaryLanguage: string | null
  firstMessage: string | null
  systemPrompt: string | null
  llmProvider: string | null
  llmModel: string | null
  ttsProvider: string | null
  ttsVoice: string | null
  outboundPhoneNumberId: string | null
  knowledgebaseId: string | null
  webhookUrl: string | null
  recordingEnabled: boolean | null
  maxCallDurationSec: number | null
  tags: string[]
  variables: unknown[]
  createdAt: string | null
  updatedAt: string | null
}

export interface FamulorTranscriptEntry {
  type: string
  role: string | null
  text: string | null
  name: string | null
  isError: boolean | null
}

interface FamulorCallFailure {
  domain: string | null
  code: string | null
  message: string | null
  retryable: boolean | null
  action: string | null
}

export interface FamulorCall {
  id: string
  assistantId: string | null
  phoneNumberId: string | null
  direction: string | null
  fromNumber: string | null
  toNumber: string | null
  status: string | null
  startedAt: string | null
  answeredAt: string | null
  endedAt: string | null
  durationSec: number | null
  summary: string | null
  sentiment: string | null
  success: boolean | null
  amdResult: string | null
  leadId: string | null
  failure: FamulorCallFailure | null
  transcript: FamulorTranscriptEntry[]
  metadata: Record<string, unknown> | null
  createdAt: string | null
  updatedAt: string | null
}

interface FamulorCallEvent {
  id: string | null
  type: string | null
  payload: Record<string, unknown> | null
  createdAt: string | null
}

export interface FamulorCallDetail extends FamulorCall {
  structuredTranscript: string | null
  recordingUrl: string | null
  evaluation: unknown
  analysis: Record<string, unknown> | null
  contact: Record<string, unknown> | null
  events: FamulorCallEvent[]
}

export interface FamulorCampaign {
  id: string
  name: string | null
  status: string | null
  channel: string | null
  assistantId: string | null
  concurrency: number | null
  retryMax: number | null
  retryDelayMinutes: number | null
  timezone: string | null
  callingWindows: Record<string, unknown> | null
  scheduledStartAt: string | null
  startedAt: string | null
  completedAt: string | null
  createdAt: string | null
  updatedAt: string | null
}

export interface FamulorPhoneNumber {
  id: string
  number: string | null
  label: string | null
  assistantId: string | null
  directionInbound: boolean | null
  directionOutbound: boolean | null
  source: string | null
  countryIso: string | null
  numberType: string | null
  status: string | null
  smsCapable: boolean | null
  createdAt: string | null
  updatedAt: string | null
}

export interface FamulorListAssistantsResponse extends ToolResponse {
  output: { assistants: FamulorAssistant[]; pagination: FamulorPagination }
}

export interface FamulorAssistantResponse extends ToolResponse {
  output: { assistant: FamulorAssistant }
}

export interface FamulorCallResponse extends ToolResponse {
  output: { call: FamulorCall }
}

export interface FamulorCallDetailResponse extends ToolResponse {
  output: { call: FamulorCallDetail }
}

export interface FamulorListCallsResponse extends ToolResponse {
  output: { calls: FamulorCall[]; pagination: FamulorPagination }
}

export interface FamulorListCampaignsResponse extends ToolResponse {
  output: { campaigns: FamulorCampaign[]; pagination: FamulorPagination }
}

export interface FamulorListPhoneNumbersResponse extends ToolResponse {
  output: { phoneNumbers: FamulorPhoneNumber[]; pagination: FamulorPagination }
}

const nullable = (type: OutputProperty['type'], description: string): OutputProperty => ({
  type,
  description,
  nullable: true,
})

export const FAMULOR_PAGINATION_OUTPUT: OutputProperty = {
  type: 'object',
  description: 'Page information: limit, offset, and total number of matches',
  properties: {
    limit: nullable('number', 'Page size used'),
    offset: nullable('number', 'Number of items skipped'),
    total: nullable('number', 'Total number of matches'),
  },
}

export const FAMULOR_ASSISTANT_PROPERTIES: Record<string, OutputProperty> = {
  id: { type: 'string', description: 'Assistant ID' },
  name: nullable('string', 'Assistant name'),
  isActive: nullable('boolean', 'Whether the assistant is active'),
  mode: nullable('string', 'Engine mode, such as pipeline or realtime'),
  primaryLanguage: nullable('string', 'Primary language code'),
  firstMessage: nullable('string', 'Greeting spoken at the start of a call'),
  systemPrompt: nullable('string', 'Assistant system prompt'),
  llmProvider: nullable('string', 'LLM provider'),
  llmModel: nullable('string', 'LLM model'),
  ttsProvider: nullable('string', 'Text-to-speech provider'),
  ttsVoice: nullable('string', 'Text-to-speech voice'),
  outboundPhoneNumberId: nullable('string', 'Phone number used for outbound calls'),
  knowledgebaseId: nullable('string', 'Attached knowledge base ID'),
  webhookUrl: nullable('string', 'Assistant webhook URL'),
  recordingEnabled: nullable('boolean', 'Whether calls are recorded'),
  maxCallDurationSec: nullable('number', 'Maximum call duration in seconds'),
  tags: { type: 'array', description: 'Assistant tags', items: { type: 'string' } },
  variables: { type: 'array', description: 'Assistant variable definitions' },
  createdAt: nullable('string', 'Creation time'),
  updatedAt: nullable('string', 'Last update time'),
}

const FAMULOR_CALL_PROPERTIES: Record<string, OutputProperty> = {
  id: { type: 'string', description: 'Call ID' },
  assistantId: nullable('string', 'Assistant that handled the call'),
  phoneNumberId: nullable('string', 'Phone number used for the call'),
  direction: nullable('string', 'inbound, outbound, or web'),
  fromNumber: nullable('string', 'Caller number'),
  toNumber: nullable('string', 'Called number'),
  status: nullable('string', 'queued, ringing, in_progress, completed, failed, no_answer, or busy'),
  startedAt: nullable('string', 'When the call started'),
  answeredAt: nullable('string', 'When the call was answered'),
  endedAt: nullable('string', 'When the call ended'),
  durationSec: nullable('number', 'Call duration in seconds'),
  summary: nullable('string', 'AI-generated post-call summary'),
  sentiment: nullable('string', 'Post-call sentiment'),
  success: nullable('boolean', 'Post-call success verdict'),
  amdResult: nullable('string', 'Answering-machine detection result'),
  leadId: nullable('string', 'Linked contact ID'),
  failure: {
    type: 'json',
    description: 'Provider-neutral failure guidance for failed calls, or null',
    nullable: true,
    properties: {
      domain: nullable('string', 'Failure domain'),
      code: nullable('string', 'Stable failure code'),
      message: nullable('string', 'Failure message'),
      retryable: nullable('boolean', 'Whether retrying may succeed'),
      action: nullable('string', 'Suggested action'),
    },
  },
  transcript: {
    type: 'array',
    description: 'Transcript entries: messages and assistant tool calls',
    items: {
      type: 'object',
      properties: {
        type: { type: 'string', description: 'message, function_call, or function_call_output' },
        role: nullable('string', 'assistant or user for messages'),
        text: nullable('string', 'Spoken text, tool arguments, or tool output'),
        name: nullable('string', 'Tool name for tool calls'),
        isError: nullable('boolean', 'Whether a tool call failed'),
      },
    },
  },
  metadata: { type: 'json', description: 'Call metadata', nullable: true },
  createdAt: nullable('string', 'Creation time'),
  updatedAt: nullable('string', 'Last update time'),
}

export const FAMULOR_CALL_OUTPUT: OutputProperty = {
  type: 'object',
  description: 'The call',
  properties: FAMULOR_CALL_PROPERTIES,
}

export const FAMULOR_CALL_DETAIL_OUTPUT: OutputProperty = {
  type: 'object',
  description: 'The call with transcript, summary, recording, and events',
  properties: {
    ...FAMULOR_CALL_PROPERTIES,
    structuredTranscript: nullable('string', 'Plain-text transcript with ai:/human: lines'),
    recordingUrl: nullable('string', 'Signed recording URL, valid for 1 hour'),
    evaluation: { type: 'json', description: 'AI post-call evaluation, or null', nullable: true },
    analysis: { type: 'json', description: 'Post-call analysis result, or null', nullable: true },
    contact: { type: 'json', description: 'Linked contact, or null', nullable: true },
    events: {
      type: 'array',
      description: 'Chronological call event log',
      items: {
        type: 'object',
        properties: {
          id: nullable('string', 'Event ID'),
          type: nullable('string', 'Event type'),
          payload: { type: 'json', description: 'Event payload', nullable: true },
          createdAt: nullable('string', 'Event time'),
        },
      },
    },
  },
}

export const FAMULOR_CAMPAIGN_PROPERTIES: Record<string, OutputProperty> = {
  id: { type: 'string', description: 'Campaign ID' },
  name: nullable('string', 'Campaign name'),
  status: nullable('string', 'draft, running, paused, completed, or archived'),
  channel: nullable('string', 'Campaign channel, such as phone_call'),
  assistantId: nullable('string', 'Assistant that runs the campaign calls'),
  concurrency: nullable('number', 'Maximum parallel calls'),
  retryMax: nullable('number', 'Maximum retry attempts per lead'),
  retryDelayMinutes: nullable('number', 'Minutes between retries'),
  timezone: nullable('string', 'IANA timezone of the calling windows'),
  callingWindows: { type: 'json', description: 'Calling windows per weekday', nullable: true },
  scheduledStartAt: nullable('string', 'Scheduled start time'),
  startedAt: nullable('string', 'When the campaign started'),
  completedAt: nullable('string', 'When the campaign completed'),
  createdAt: nullable('string', 'Creation time'),
  updatedAt: nullable('string', 'Last update time'),
}

export const FAMULOR_PHONE_NUMBER_PROPERTIES: Record<string, OutputProperty> = {
  id: { type: 'string', description: 'Phone number ID' },
  number: nullable('string', 'Phone number in E.164 format'),
  label: nullable('string', 'Display label'),
  assistantId: nullable('string', 'Assistant that answers inbound calls'),
  directionInbound: nullable('boolean', 'Whether inbound calls are enabled'),
  directionOutbound: nullable('boolean', 'Whether outbound calls are enabled'),
  source: nullable('string', 'platform or byo'),
  countryIso: nullable('string', 'ISO-2 country code'),
  numberType: nullable('string', 'Number type, such as local'),
  status: nullable('string', 'active, pending, released, or suspended'),
  smsCapable: nullable('boolean', 'Whether the number supports SMS'),
  createdAt: nullable('string', 'Creation time'),
  updatedAt: nullable('string', 'Last update time'),
}
