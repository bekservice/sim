import { ErrorExtractorId } from '@/tools/error-extractors'
import type { FamulorAssistantResponse, FamulorGetAssistantParams } from '@/tools/famulor/types'
import { FAMULOR_ASSISTANT_PROPERTIES } from '@/tools/famulor/types'
import {
  FAMULOR_AUTH_PARAMS,
  FAMULOR_OAUTH,
  famulorHeaders,
  famulorUrl,
  mapAssistant,
  requireId,
  unwrapData,
} from '@/tools/famulor/utils'
import type { ToolConfig } from '@/tools/types'
import { safeUrlPathSegment } from '@/tools/url-path'

export const famulorGetAssistantTool: ToolConfig<
  FamulorGetAssistantParams,
  FamulorAssistantResponse
> = {
  id: 'famulor_get_assistant',
  name: 'Famulor Get Assistant',
  description: 'Get the configuration of one Famulor voice assistant.',
  version: '1.0.0',
  effect: 'read',
  oauth: FAMULOR_OAUTH,
  errorExtractor: ErrorExtractorId.NESTED_ERROR_OBJECT,
  params: {
    ...FAMULOR_AUTH_PARAMS,
    assistantId: {
      type: 'string',
      required: true,
      visibility: 'user-or-llm',
      description: 'Assistant ID, as returned by List Assistants',
    },
  },
  request: {
    url: (params) =>
      famulorUrl(
        params,
        `/assistants/${safeUrlPathSegment(requireId(params.assistantId, 'assistantId'), 'assistantId')}`
      ),
    method: 'GET',
    headers: (params) => famulorHeaders(params.accessToken),
  },
  transformResponse: async (response) => ({
    success: true,
    output: { assistant: mapAssistant(unwrapData(await response.json())) },
  }),
  outputs: {
    assistant: {
      type: 'object',
      description: 'The assistant',
      properties: FAMULOR_ASSISTANT_PROPERTIES,
    },
  },
}
