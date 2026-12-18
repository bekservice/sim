import { ErrorExtractorId } from '@/tools/error-extractors'
import type { FamulorCallDetailResponse, FamulorGetCallParams } from '@/tools/famulor/types'
import { FAMULOR_CALL_DETAIL_OUTPUT } from '@/tools/famulor/types'
import {
  FAMULOR_AUTH_PARAMS,
  FAMULOR_OAUTH,
  famulorHeaders,
  famulorUrl,
  mapCallDetail,
  requireId,
  unwrapData,
} from '@/tools/famulor/utils'
import type { ToolConfig } from '@/tools/types'
import { safeUrlPathSegment } from '@/tools/url-path'

export const famulorGetCallTool: ToolConfig<FamulorGetCallParams, FamulorCallDetailResponse> = {
  id: 'famulor_get_call',
  name: 'Famulor Get Call',
  description:
    'Get one Famulor call with its status, transcript, AI summary, signed recording URL, and event log.',
  version: '1.0.0',
  effect: 'read',
  oauth: FAMULOR_OAUTH,
  errorExtractor: ErrorExtractorId.NESTED_ERROR_OBJECT,
  params: {
    ...FAMULOR_AUTH_PARAMS,
    callId: {
      type: 'string',
      required: true,
      visibility: 'user-or-llm',
      description: 'Call ID, as returned by Make Call or List Calls',
    },
  },
  request: {
    url: (params) =>
      famulorUrl(
        params,
        `/calls/${safeUrlPathSegment(requireId(params.callId, 'callId'), 'callId')}`
      ),
    method: 'GET',
    headers: (params) => famulorHeaders(params.accessToken),
  },
  transformResponse: async (response) => ({
    success: true,
    output: { call: mapCallDetail(unwrapData(await response.json())) },
  }),
  outputs: {
    call: FAMULOR_CALL_DETAIL_OUTPUT,
  },
}
