import { toArray, toRecord } from '@sim/utils/object'
import { ErrorExtractorId } from '@/tools/error-extractors'
import type { FamulorListCallsParams, FamulorListCallsResponse } from '@/tools/famulor/types'
import { FAMULOR_CALL_OUTPUT, FAMULOR_PAGINATION_OUTPUT } from '@/tools/famulor/types'
import {
  FAMULOR_AUTH_PARAMS,
  FAMULOR_OAUTH,
  FAMULOR_PAGINATION_PARAMS,
  famulorHeaders,
  famulorUrl,
  mapCall,
  mapPagination,
  optionalString,
  paginationQuery,
  parseOptionalBoolean,
  unwrapData,
} from '@/tools/famulor/utils'
import type { ToolConfig } from '@/tools/types'

const CALL_STATUSES = [
  'queued',
  'ringing',
  'in_progress',
  'completed',
  'failed',
  'no_answer',
  'busy',
]
const CALL_DIRECTIONS = ['inbound', 'outbound', 'web']
const CALL_SORTS = ['created_at', 'updated_at']
const CALL_SENTIMENTS = ['positive', 'neutral', 'negative']

function enumValue(value: unknown, name: string, allowed: readonly string[]): string | undefined {
  const text = optionalString(value)
  if (text === undefined) return undefined
  if (!allowed.includes(text)) {
    throw new Error(`${name} must be one of: ${allowed.join(', ')}`)
  }
  return text
}

/** Builds the `GET /calls` query from validated filters. */
export function buildListCallsQuery(params: FamulorListCallsParams) {
  return {
    assistant_id: optionalString(params.assistantId),
    campaign_id: optionalString(params.campaignId),
    status: enumValue(params.status, 'status', CALL_STATUSES),
    direction: enumValue(params.direction, 'direction', CALL_DIRECTIONS),
    sort: enumValue(params.sort, 'sort', CALL_SORTS),
    from: optionalString(params.from),
    to: optionalString(params.to),
    sentiment: enumValue(params.sentiment, 'sentiment', CALL_SENTIMENTS),
    success: parseOptionalBoolean(params.success, 'success'),
    q: optionalString(params.q),
    ...paginationQuery(params),
  }
}

export const famulorListCallsTool: ToolConfig<FamulorListCallsParams, FamulorListCallsResponse> = {
  id: 'famulor_list_calls',
  name: 'Famulor List Calls',
  description:
    'List calls in the Famulor workspace with optional assistant, campaign, status, direction, date, sentiment, and transcript filters.',
  version: '1.0.0',
  effect: 'read',
  oauth: FAMULOR_OAUTH,
  errorExtractor: ErrorExtractorId.NESTED_ERROR_OBJECT,
  params: {
    ...FAMULOR_AUTH_PARAMS,
    assistantId: {
      type: 'string',
      required: false,
      visibility: 'user-or-llm',
      description: 'Filter by assistant ID',
    },
    campaignId: {
      type: 'string',
      required: false,
      visibility: 'user-or-llm',
      description: 'Filter by campaign ID (dialer calls)',
    },
    status: {
      type: 'string',
      required: false,
      visibility: 'user-or-llm',
      description:
        'Filter by status: queued, ringing, in_progress, completed, failed, no_answer, or busy',
    },
    direction: {
      type: 'string',
      required: false,
      visibility: 'user-or-llm',
      description: 'Filter by direction: inbound, outbound, or web',
    },
    sort: {
      type: 'string',
      required: false,
      visibility: 'user-or-llm',
      description:
        'Sort newest first by created_at (default) or updated_at. Use updated_at when polling completed calls.',
    },
    from: {
      type: 'string',
      required: false,
      visibility: 'user-or-llm',
      description: 'Only calls created at or after this ISO 8601 date or datetime',
    },
    to: {
      type: 'string',
      required: false,
      visibility: 'user-or-llm',
      description: 'Only calls created at or before this ISO 8601 date or datetime',
    },
    sentiment: {
      type: 'string',
      required: false,
      visibility: 'user-or-llm',
      description: 'Filter by post-call sentiment: positive, neutral, or negative',
    },
    success: {
      type: 'boolean',
      required: false,
      visibility: 'user-or-llm',
      description: 'Filter by post-call success verdict',
    },
    q: {
      type: 'string',
      required: false,
      visibility: 'user-or-llm',
      description: 'Case-insensitive search across call transcripts and summaries',
    },
    ...FAMULOR_PAGINATION_PARAMS,
  },
  request: {
    url: (params) => famulorUrl(params, '/calls', buildListCallsQuery(params)),
    method: 'GET',
    headers: (params) => famulorHeaders(params.accessToken),
  },
  transformResponse: async (response) => {
    const payload = toRecord(await response.json())
    return {
      success: true,
      output: {
        calls: toArray(unwrapData(payload)).map(mapCall),
        pagination: mapPagination(payload.meta),
      },
    }
  },
  outputs: {
    calls: {
      type: 'array',
      description: 'Calls on this page',
      items: FAMULOR_CALL_OUTPUT,
    },
    pagination: FAMULOR_PAGINATION_OUTPUT,
  },
}
