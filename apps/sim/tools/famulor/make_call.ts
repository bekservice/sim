import { ErrorExtractorId } from '@/tools/error-extractors'
import type { FamulorCallResponse, FamulorMakeCallParams } from '@/tools/famulor/types'
import { FAMULOR_CALL_OUTPUT } from '@/tools/famulor/types'
import {
  FAMULOR_AUTH_PARAMS,
  FAMULOR_OAUTH,
  famulorHeaders,
  famulorUrl,
  mapCall,
  normalizeE164,
  optionalString,
  parseCallVariables,
  parseOptionalJsonObject,
  requireId,
  unwrapData,
} from '@/tools/famulor/utils'
import type { ToolConfig } from '@/tools/types'

/** Builds the `POST /calls` body, validating the destination and JSON inputs. */
export function buildMakeCallBody(params: FamulorMakeCallParams): Record<string, unknown> {
  const phoneNumberId = optionalString(params.phoneNumberId)
  const lead = parseOptionalJsonObject(params.lead, 'lead')
  const variables = parseCallVariables(params.variables)
  return {
    assistant_id: requireId(params.assistantId, 'assistantId'),
    to_number: normalizeE164(params.toNumber),
    ...(phoneNumberId ? { phone_number_id: phoneNumberId } : {}),
    ...(lead ? { lead } : {}),
    ...(variables ? { variables } : {}),
  }
}

export const famulorMakeCallTool: ToolConfig<FamulorMakeCallParams, FamulorCallResponse> = {
  id: 'famulor_make_call',
  name: 'Famulor Make Call',
  description:
    'Place an outbound phone call with a Famulor voice assistant. Returns the queued call immediately; use Get Call to read its result.',
  version: '1.0.0',
  effect: 'write',
  oauth: FAMULOR_OAUTH,
  errorExtractor: ErrorExtractorId.NESTED_ERROR_OBJECT,
  params: {
    ...FAMULOR_AUTH_PARAMS,
    assistantId: {
      type: 'string',
      required: true,
      visibility: 'user-or-llm',
      description: 'ID of the active assistant that runs the call',
    },
    toNumber: {
      type: 'string',
      required: true,
      visibility: 'user-or-llm',
      description: 'Destination phone number in E.164 format, for example +4915123456789',
    },
    phoneNumberId: {
      type: 'string',
      required: false,
      visibility: 'user-or-llm',
      description:
        'Optional caller ID: the ID of one of your phone numbers. Defaults to the number assigned to the assistant.',
    },
    lead: {
      type: 'json',
      required: false,
      visibility: 'user-or-llm',
      description: 'Optional contact context as a JSON object, for example {"name": "Jane Doe"}',
    },
    variables: {
      type: 'json',
      required: false,
      visibility: 'user-or-llm',
      description:
        'Optional per-call variables as a JSON object with lowercase snake_case keys and string, number, or boolean values',
    },
  },
  request: {
    url: (params) => famulorUrl(params, '/calls'),
    method: 'POST',
    headers: (params) => famulorHeaders(params.accessToken, true),
    body: (params) => buildMakeCallBody(params),
  },
  transformResponse: async (response) => ({
    success: true,
    output: { call: mapCall(unwrapData(await response.json())) },
  }),
  outputs: {
    call: FAMULOR_CALL_OUTPUT,
  },
}
