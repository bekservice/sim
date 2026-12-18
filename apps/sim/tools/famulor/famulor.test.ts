import { jsonResponse } from '@sim/testing/helpers/http'
import { describe, expect, it } from 'vitest'
import { famulorGetAssistantTool } from '@/tools/famulor/get_assistant'
import { famulorGetCallTool } from '@/tools/famulor/get_call'
import { famulorListAssistantsTool } from '@/tools/famulor/list_assistants'
import { buildListCallsQuery, famulorListCallsTool } from '@/tools/famulor/list_calls'
import { famulorListCampaignsTool } from '@/tools/famulor/list_campaigns'
import { famulorListPhoneNumbersTool } from '@/tools/famulor/list_phone_numbers'
import { buildMakeCallBody, famulorMakeCallTool } from '@/tools/famulor/make_call'
import type { FamulorAuthParams } from '@/tools/famulor/types'
import {
  famulorHeaders,
  famulorUrl,
  mapTranscript,
  normalizeE164,
  normalizeFamulorDomain,
  parseCallVariables,
} from '@/tools/famulor/utils'
import type { ToolConfig, ToolResponse } from '@/tools/types'

const auth: FamulorAuthParams = { accessToken: 'fam_test_key' }

function url<P extends FamulorAuthParams, R extends ToolResponse>(
  tool: ToolConfig<P, R>,
  params: P
) {
  const { url } = tool.request
  return typeof url === 'function' ? url(params) : url
}

function body<P extends FamulorAuthParams, R extends ToolResponse>(
  tool: ToolConfig<P, R>,
  params: P
) {
  return tool.request.body?.(params)
}

async function transform<P, T extends ToolResponse>(
  tool: ToolConfig<P, T>,
  payload: unknown,
  params: P
): Promise<T> {
  if (!tool.transformResponse) throw new Error('missing transform')
  return (await tool.transformResponse(jsonResponse(payload), params)) as unknown as T
}

describe('Famulor host handling', () => {
  it.each([
    [undefined, 'app.famulor.io'],
    ['', 'app.famulor.io'],
    ['  ', 'app.famulor.io'],
    ['app.famulor.io', 'app.famulor.io'],
    ['https://app.famulor.io', 'app.famulor.io'],
    ['https://APP.famulor.io/', 'app.famulor.io'],
    ['https://voice.example.com/api/v1', 'voice.example.com'],
    ['voice.example.com/api/v1/', 'voice.example.com'],
  ])('normalizes %j to %s', (input, expected) => {
    expect(normalizeFamulorDomain(input)).toBe(expected)
  })

  it.each([
    'http://app.famulor.io',
    'https://user:pass@app.famulor.io',
    'https://app.famulor.io/other',
    'https://app.famulor.io/?x=1',
    'https://app.famulor.io:8443',
    '127.0.0.1',
    'localhost',
    'app.famulor.de',
    'tenant.famulor.de',
    'evil.com/api/v1/../../x',
    'not a host',
  ])('refuses %j', (input) => {
    expect(() => normalizeFamulorDomain(input)).toThrow()
  })

  it('builds URLs on the hosted platform by default and on a white-label host when bound', () => {
    expect(famulorUrl({}, '/assistants')).toBe('https://app.famulor.io/api/v1/assistants')
    expect(
      famulorUrl({ domain: 'https://voice.example.com' }, '/calls', { limit: 5, q: ' ' })
    ).toBe('https://voice.example.com/api/v1/calls?limit=5')
  })
})

describe('Famulor auth headers', () => {
  it('sends the API key as a bearer token without a workspace header', () => {
    expect(famulorHeaders('fam_abc')).toEqual({
      Authorization: 'Bearer fam_abc',
      Accept: 'application/json',
    })
    expect(famulorHeaders('fam_abc', true)['Content-Type']).toBe('application/json')
  })

  it('fails when no credential is selected', () => {
    expect(() => famulorHeaders(undefined)).toThrow('Select a Famulor credential')
    expect(() => famulorHeaders('  ')).toThrow('Select a Famulor credential')
  })

  it('declares the saved-credential policy with the host pinned to the credential', () => {
    for (const tool of [
      famulorListAssistantsTool,
      famulorGetAssistantTool,
      famulorMakeCallTool,
      famulorListCallsTool,
      famulorGetCallTool,
      famulorListCampaignsTool,
      famulorListPhoneNumbersTool,
    ]) {
      expect(tool.oauth).toMatchObject({
        required: true,
        provider: 'famulor',
        credentialKind: 'service-account',
        authoritativeParams: ['domain'],
      })
      expect(tool.params.accessToken.visibility).toBe('hidden')
      expect(tool.params.domain.visibility).toBe('hidden')
    }
  })
})

describe('E.164 handling', () => {
  it.each([
    ['+4915123456789', '+4915123456789'],
    [' +49 151 2345-6789 ', '+4915123456789'],
    ['+49 (0)30 123456', '+49030123456'],
    ['004915123456789', '+4915123456789'],
    ['+1.516.518.7918', '+15165187918'],
  ])('normalizes %j', (input, expected) => {
    expect(normalizeE164(input)).toBe(expected)
  })

  it.each(['015123456789', '4915123456789', '+0123', '+49', 'abc', '', '+49 151 CALL'])(
    'rejects %j',
    (input) => {
      expect(() => normalizeE164(input)).toThrow('E.164')
    }
  )

  it('rejects missing values', () => {
    expect(() => normalizeE164(undefined)).toThrow('required')
  })
})

describe('famulor_list_assistants', () => {
  it('builds a GET URL with pagination and bearer headers', () => {
    const params = { ...auth, limit: '10', offset: 20 }
    expect(url(famulorListAssistantsTool, params)).toBe(
      'https://app.famulor.io/api/v1/assistants?limit=10&offset=20'
    )
    expect(famulorListAssistantsTool.request.method).toBe('GET')
    expect(famulorListAssistantsTool.request.headers(params).Authorization).toBe(
      'Bearer fam_test_key'
    )
  })

  it('omits pagination when not given and rejects out-of-range values', () => {
    expect(url(famulorListAssistantsTool, auth)).toBe('https://app.famulor.io/api/v1/assistants')
    expect(() => url(famulorListAssistantsTool, { ...auth, limit: 500 })).toThrow(
      'between 1 and 200'
    )
    expect(() => url(famulorListAssistantsTool, { ...auth, offset: -1 })).toThrow('at least 0')
    expect(() => url(famulorListAssistantsTool, { ...auth, limit: 'abc' })).toThrow('integer')
  })

  it('maps the list envelope', async () => {
    const result = await transform(
      famulorListAssistantsTool,
      {
        data: [
          {
            id: 'a1',
            name: 'Support',
            is_active: true,
            mode: 'pipeline',
            primary_language: 'de',
            first_message: null,
            system_prompt: 'Hallo',
            outbound_phone_number_id: 'p1',
            tags: ['sales', 3],
            created_at: '2026-10-08T20:05:33.676918+00:00',
          },
        ],
        meta: { pagination: { limit: 50, offset: 0, total: 17 } },
      },
      auth
    )
    expect(result.success).toBe(true)
    expect(result.output.assistants).toHaveLength(1)
    expect(result.output.assistants[0]).toMatchObject({
      id: 'a1',
      name: 'Support',
      isActive: true,
      primaryLanguage: 'de',
      firstMessage: null,
      outboundPhoneNumberId: 'p1',
      tags: ['sales'],
      variables: [],
      webhookUrl: null,
      updatedAt: null,
    })
    expect(result.output.pagination).toEqual({ limit: 50, offset: 0, total: 17 })
  })

  it('fails on a response without the data envelope', async () => {
    await expect(transform(famulorListAssistantsTool, { items: [] }, auth)).rejects.toThrow(
      'data field'
    )
  })
})

describe('famulor_get_assistant', () => {
  it('encodes the assistant ID as one path segment', () => {
    expect(url(famulorGetAssistantTool, { ...auth, assistantId: ' a1 ' })).toBe(
      'https://app.famulor.io/api/v1/assistants/a1'
    )
    expect(() => url(famulorGetAssistantTool, { ...auth, assistantId: '../me' })).toThrow()
    expect(() => url(famulorGetAssistantTool, { ...auth, assistantId: '' })).toThrow('required')
  })

  it('maps the assistant', async () => {
    const result = await transform(
      famulorGetAssistantTool,
      { data: { id: 'a1', name: 'Support', is_active: false, variables: [{ name: 'x' }] } },
      { ...auth, assistantId: 'a1' }
    )
    expect(result.output.assistant).toMatchObject({
      id: 'a1',
      isActive: false,
      variables: [{ name: 'x' }],
    })
  })
})

describe('famulor_make_call', () => {
  it('posts to /calls with JSON headers', () => {
    expect(
      url(famulorMakeCallTool, { ...auth, assistantId: 'a1', toNumber: '+4915112345678' })
    ).toBe('https://app.famulor.io/api/v1/calls')
    expect(famulorMakeCallTool.request.method).toBe('POST')
    expect(famulorMakeCallTool.effect).toBe('write')
    expect(
      famulorMakeCallTool.request.headers({
        ...auth,
        assistantId: 'a1',
        toNumber: '+4915112345678',
      })['Content-Type']
    ).toBe('application/json')
  })

  it('builds the minimal body with a normalized number', () => {
    expect(
      buildMakeCallBody({ ...auth, assistantId: 'a1', toNumber: '+49 151 1234 5678' })
    ).toEqual({ assistant_id: 'a1', to_number: '+4915112345678' })
  })

  it('includes optional caller ID, lead, and variables parsed from JSON strings', () => {
    expect(
      body(famulorMakeCallTool, {
        ...auth,
        assistantId: 'a1',
        toNumber: '+4915112345678',
        phoneNumberId: 'p1',
        lead: '{"name":"Jane Doe"}',
        variables: { appointment_day: 'Friday', attempts: 2, vip: true },
      })
    ).toEqual({
      assistant_id: 'a1',
      to_number: '+4915112345678',
      phone_number_id: 'p1',
      lead: { name: 'Jane Doe' },
      variables: { appointment_day: 'Friday', attempts: 2, vip: true },
    })
  })

  it('omits blank optional inputs', () => {
    expect(
      buildMakeCallBody({
        ...auth,
        assistantId: 'a1',
        toNumber: '+4915112345678',
        phoneNumberId: '  ',
        lead: '',
        variables: '   ',
      })
    ).toEqual({ assistant_id: 'a1', to_number: '+4915112345678' })
  })

  it('rejects invalid input before placing a call', () => {
    expect(() =>
      buildMakeCallBody({ ...auth, assistantId: 'a1', toNumber: '0151 12345678' })
    ).toThrow('E.164')
    expect(() =>
      buildMakeCallBody({ ...auth, assistantId: '', toNumber: '+4915112345678' })
    ).toThrow('assistantId is required')
    expect(() =>
      buildMakeCallBody({ ...auth, assistantId: 'a1', toNumber: '+4915112345678', lead: '{bad' })
    ).toThrow('lead must be valid JSON')
    expect(() =>
      buildMakeCallBody({ ...auth, assistantId: 'a1', toNumber: '+4915112345678', lead: '[1]' })
    ).toThrow('lead must be a JSON object')
  })

  it('validates variable names and value types', () => {
    expect(parseCallVariables(undefined)).toBeUndefined()
    expect(() => parseCallVariables({ Name: 'x' })).toThrow('snake_case')
    expect(() => parseCallVariables(JSON.parse('{"__proto__":"x"}'))).toThrow()
    expect(() => parseCallVariables({ nested: { a: 1 } })).toThrow('string, number, or boolean')
    expect(() => parseCallVariables({ long: 'x'.repeat(2001) })).toThrow('2000')
  })

  it('maps the queued call', async () => {
    const result = await transform(
      famulorMakeCallTool,
      {
        data: {
          id: 'c1',
          assistant_id: 'a1',
          phone_number_id: 'p1',
          direction: 'outbound',
          from_number: '+4930123456',
          to_number: '+4915123456789',
          status: 'queued',
          started_at: null,
          transcript: null,
          summary: null,
          metadata: {},
        },
      },
      { ...auth, assistantId: 'a1', toNumber: '+4915123456789' }
    )
    expect(result.output.call).toMatchObject({
      id: 'c1',
      status: 'queued',
      startedAt: null,
      transcript: [],
      summary: null,
      failure: null,
    })
  })
})

describe('famulor_list_calls', () => {
  it('maps filters to snake_case query parameters', () => {
    const params = {
      ...auth,
      assistantId: 'a1',
      campaignId: 'ca1',
      status: 'completed',
      direction: 'outbound',
      sort: 'updated_at',
      from: '2026-12-01',
      to: '2026-12-31',
      sentiment: 'negative',
      success: 'false',
      q: 'invoice',
      limit: 25,
      offset: 50,
    }
    const parsed = new URL(url(famulorListCallsTool, params))
    expect(parsed.origin + parsed.pathname).toBe('https://app.famulor.io/api/v1/calls')
    expect(Object.fromEntries(parsed.searchParams)).toEqual({
      assistant_id: 'a1',
      campaign_id: 'ca1',
      status: 'completed',
      direction: 'outbound',
      sort: 'updated_at',
      from: '2026-12-01',
      to: '2026-12-31',
      sentiment: 'negative',
      success: 'false',
      q: 'invoice',
      limit: '25',
      offset: '50',
    })
    expect(famulorListCallsTool.request.method).toBe('GET')
  })

  it('rejects unknown enum values and bad booleans', () => {
    expect(() => buildListCallsQuery({ ...auth, status: 'done' })).toThrow('status must be one of')
    expect(() => buildListCallsQuery({ ...auth, direction: 'sms' })).toThrow('direction')
    expect(() => buildListCallsQuery({ ...auth, success: 'maybe' })).toThrow('true or false')
  })

  it('maps calls, transcripts, and failures', async () => {
    const result = await transform(
      famulorListCallsTool,
      {
        data: [
          {
            id: 'c1',
            direction: 'outbound',
            status: 'completed',
            duration_sec: 18,
            transcript: {
              items: [
                { type: 'message', role: 'assistant', content: ['Hello'] },
                { type: 'message', role: 'user', content: ['Hi', 'there'] },
                { type: 'function_call', name: 'book', arguments: '{"day":"Fri"}' },
                {
                  type: 'function_call_output',
                  name: 'book',
                  output: '{"ok":true}',
                  is_error: false,
                },
              ],
            },
            summary: 'Booked',
            sentiment: 'neutral',
            success: null,
          },
          {
            id: 'c2',
            direction: 'outbound',
            status: 'failed',
            transcript: null,
            failure: {
              domain: 'billing',
              code: 'budget_service_unavailable',
              message: 'Temporary platform issue.',
              retryable: true,
              action: 'retry_later',
            },
          },
        ],
        meta: { pagination: { limit: 50, offset: 0, total: 2 } },
      },
      auth
    )
    expect(result.output.calls[0].transcript).toEqual([
      { type: 'message', role: 'assistant', text: 'Hello', name: null, isError: null },
      { type: 'message', role: 'user', text: 'Hi\nthere', name: null, isError: null },
      { type: 'function_call', role: null, text: '{"day":"Fri"}', name: 'book', isError: null },
      {
        type: 'function_call_output',
        role: null,
        text: '{"ok":true}',
        name: 'book',
        isError: false,
      },
    ])
    expect(result.output.calls[1]).toMatchObject({
      status: 'failed',
      transcript: [],
      failure: { code: 'budget_service_unavailable', retryable: true },
    })
    expect(result.output.pagination.total).toBe(2)
  })

  it('returns an empty list for an empty page', async () => {
    const result = await transform(famulorListCallsTool, { data: [], meta: {} }, auth)
    expect(result.output.calls).toEqual([])
    expect(result.output.pagination).toEqual({ limit: null, offset: null, total: null })
  })
})

describe('famulor_get_call', () => {
  it('builds the detail URL and guards the ID', () => {
    expect(url(famulorGetCallTool, { ...auth, callId: 'c1' })).toBe(
      'https://app.famulor.io/api/v1/calls/c1'
    )
    expect(() => url(famulorGetCallTool, { ...auth, callId: 'c1/../../me' })).toThrow()
  })

  it('maps detail fields including recording and events', async () => {
    const result = await transform(
      famulorGetCallTool,
      {
        data: {
          id: 'c1',
          status: 'completed',
          direction: 'outbound',
          structured_transcript: 'ai: Hi\nhuman: Hello',
          recording_url: 'https://storage.example.com/rec',
          evaluation: null,
          analysis: { sentiment: 'neutral' },
          contact: { id: 'l1', phone: '+15165187918' },
          events: [{ id: 'e1', type: 'room_started', payload: { a: 1 }, created_at: 't' }],
        },
      },
      { ...auth, callId: 'c1' }
    )
    expect(result.output.call).toMatchObject({
      id: 'c1',
      structuredTranscript: 'ai: Hi\nhuman: Hello',
      recordingUrl: 'https://storage.example.com/rec',
      evaluation: null,
      analysis: { sentiment: 'neutral' },
      contact: { id: 'l1' },
      events: [{ id: 'e1', type: 'room_started', payload: { a: 1 }, createdAt: 't' }],
    })
  })

  it('maps missing detail fields to null or empty', async () => {
    const result = await transform(
      famulorGetCallTool,
      { data: { id: 'c1', status: 'queued' } },
      { ...auth, callId: 'c1' }
    )
    expect(result.output.call).toMatchObject({
      structuredTranscript: null,
      recordingUrl: null,
      analysis: null,
      contact: null,
      events: [],
    })
  })
})

describe('famulor_list_campaigns', () => {
  it('filters by status and paginates', () => {
    expect(url(famulorListCampaignsTool, { ...auth, status: 'running', limit: 5 })).toBe(
      'https://app.famulor.io/api/v1/campaigns?status=running&limit=5'
    )
    expect(() => url(famulorListCampaignsTool, { ...auth, status: 'stopped' })).toThrow(
      'status must be one of'
    )
  })

  it('maps campaigns', async () => {
    const result = await transform(
      famulorListCampaignsTool,
      {
        data: [
          {
            id: 'ca1',
            name: 'July outreach',
            status: 'draft',
            channel: 'phone_call',
            assistant_id: null,
            concurrency: 3,
            retry_max: 2,
            retry_delay_minutes: 60,
            calling_windows: { mon: [['09:00', '20:00']] },
            timezone: 'Europe/Berlin',
          },
        ],
        meta: { pagination: { limit: 50, offset: 0, total: 6 } },
      },
      auth
    )
    expect(result.output.campaigns[0]).toMatchObject({
      id: 'ca1',
      status: 'draft',
      assistantId: null,
      retryDelayMinutes: 60,
      callingWindows: { mon: [['09:00', '20:00']] },
      startedAt: null,
    })
    expect(result.output.pagination.total).toBe(6)
  })
})

describe('famulor_list_phone_numbers', () => {
  it('filters and uppercases the country', () => {
    expect(
      url(famulorListPhoneNumbersTool, {
        ...auth,
        assistantId: 'a1',
        status: 'active',
        country: 'de',
      })
    ).toBe('https://app.famulor.io/api/v1/phone-numbers?assistant_id=a1&status=active&country=DE')
    expect(() => url(famulorListPhoneNumbersTool, { ...auth, country: 'DEU' })).toThrow('ISO-2')
    expect(() => url(famulorListPhoneNumbersTool, { ...auth, status: 'deleted' })).toThrow(
      'status must be one of'
    )
  })

  it('maps phone numbers', async () => {
    const result = await transform(
      famulorListPhoneNumbersTool,
      {
        data: [
          {
            id: 'p1',
            number: '+4930123456',
            assistant_id: 'a1',
            direction_inbound: true,
            direction_outbound: true,
            source: 'platform',
            country_iso: 'DE',
            status: 'active',
            sms_capable: false,
            label: null,
          },
        ],
        meta: { pagination: { limit: 50, offset: 0, total: 1 } },
      },
      auth
    )
    expect(result.output.phoneNumbers[0]).toMatchObject({
      id: 'p1',
      number: '+4930123456',
      directionInbound: true,
      smsCapable: false,
      label: null,
    })
  })
})

describe('transcript mapping', () => {
  it('handles string content and missing transcripts', () => {
    expect(mapTranscript(null)).toEqual([])
    expect(mapTranscript({ items: [{ type: 'message', role: 'user', content: 'Hi' }] })).toEqual([
      { type: 'message', role: 'user', text: 'Hi', name: null, isError: null },
    ])
  })
})
