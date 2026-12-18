import { toArray, toRecord } from '@sim/utils/object'
import { ErrorExtractorId } from '@/tools/error-extractors'
import type {
  FamulorListAssistantsParams,
  FamulorListAssistantsResponse,
} from '@/tools/famulor/types'
import { FAMULOR_ASSISTANT_PROPERTIES, FAMULOR_PAGINATION_OUTPUT } from '@/tools/famulor/types'
import {
  FAMULOR_AUTH_PARAMS,
  FAMULOR_OAUTH,
  FAMULOR_PAGINATION_PARAMS,
  famulorHeaders,
  famulorUrl,
  mapAssistant,
  mapPagination,
  paginationQuery,
  unwrapData,
} from '@/tools/famulor/utils'
import type { ToolConfig } from '@/tools/types'

export const famulorListAssistantsTool: ToolConfig<
  FamulorListAssistantsParams,
  FamulorListAssistantsResponse
> = {
  id: 'famulor_list_assistants',
  name: 'Famulor List Assistants',
  description: 'List the voice assistants in the Famulor workspace, newest first.',
  version: '1.0.0',
  effect: 'read',
  oauth: FAMULOR_OAUTH,
  errorExtractor: ErrorExtractorId.NESTED_ERROR_OBJECT,
  params: {
    ...FAMULOR_AUTH_PARAMS,
    ...FAMULOR_PAGINATION_PARAMS,
  },
  request: {
    url: (params) => famulorUrl(params, '/assistants', paginationQuery(params)),
    method: 'GET',
    headers: (params) => famulorHeaders(params.accessToken),
  },
  transformResponse: async (response) => {
    const payload = toRecord(await response.json())
    return {
      success: true,
      output: {
        assistants: toArray(unwrapData(payload)).map(mapAssistant),
        pagination: mapPagination(payload.meta),
      },
    }
  },
  outputs: {
    assistants: {
      type: 'array',
      description: 'Assistants on this page',
      items: { type: 'object', properties: FAMULOR_ASSISTANT_PROPERTIES },
    },
    pagination: FAMULOR_PAGINATION_OUTPUT,
  },
}
