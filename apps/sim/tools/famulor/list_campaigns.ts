import { toArray, toRecord } from '@sim/utils/object'
import { ErrorExtractorId } from '@/tools/error-extractors'
import type {
  FamulorListCampaignsParams,
  FamulorListCampaignsResponse,
} from '@/tools/famulor/types'
import { FAMULOR_CAMPAIGN_PROPERTIES, FAMULOR_PAGINATION_OUTPUT } from '@/tools/famulor/types'
import {
  FAMULOR_AUTH_PARAMS,
  FAMULOR_OAUTH,
  FAMULOR_PAGINATION_PARAMS,
  famulorHeaders,
  famulorUrl,
  mapCampaign,
  mapPagination,
  optionalString,
  paginationQuery,
  unwrapData,
} from '@/tools/famulor/utils'
import type { ToolConfig } from '@/tools/types'

const CAMPAIGN_STATUSES = ['draft', 'running', 'paused', 'completed', 'archived']

export const famulorListCampaignsTool: ToolConfig<
  FamulorListCampaignsParams,
  FamulorListCampaignsResponse
> = {
  id: 'famulor_list_campaigns',
  name: 'Famulor List Campaigns',
  description:
    'List outbound calling campaigns in the Famulor workspace, optionally filtered by status.',
  version: '1.0.0',
  effect: 'read',
  oauth: FAMULOR_OAUTH,
  errorExtractor: ErrorExtractorId.NESTED_ERROR_OBJECT,
  params: {
    ...FAMULOR_AUTH_PARAMS,
    status: {
      type: 'string',
      required: false,
      visibility: 'user-or-llm',
      description: 'Filter by status: draft, running, paused, completed, or archived',
    },
    ...FAMULOR_PAGINATION_PARAMS,
  },
  request: {
    url: (params) => {
      const status = optionalString(params.status)
      if (status !== undefined && !CAMPAIGN_STATUSES.includes(status)) {
        throw new Error(`status must be one of: ${CAMPAIGN_STATUSES.join(', ')}`)
      }
      return famulorUrl(params, '/campaigns', { status, ...paginationQuery(params) })
    },
    method: 'GET',
    headers: (params) => famulorHeaders(params.accessToken),
  },
  transformResponse: async (response) => {
    const payload = toRecord(await response.json())
    return {
      success: true,
      output: {
        campaigns: toArray(unwrapData(payload)).map(mapCampaign),
        pagination: mapPagination(payload.meta),
      },
    }
  },
  outputs: {
    campaigns: {
      type: 'array',
      description: 'Campaigns on this page',
      items: { type: 'object', properties: FAMULOR_CAMPAIGN_PROPERTIES },
    },
    pagination: FAMULOR_PAGINATION_OUTPUT,
  },
}
