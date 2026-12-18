import { toArray, toRecord } from '@sim/utils/object'
import { ErrorExtractorId } from '@/tools/error-extractors'
import type {
  FamulorListPhoneNumbersParams,
  FamulorListPhoneNumbersResponse,
} from '@/tools/famulor/types'
import { FAMULOR_PAGINATION_OUTPUT, FAMULOR_PHONE_NUMBER_PROPERTIES } from '@/tools/famulor/types'
import {
  FAMULOR_AUTH_PARAMS,
  FAMULOR_OAUTH,
  FAMULOR_PAGINATION_PARAMS,
  famulorHeaders,
  famulorUrl,
  mapPagination,
  mapPhoneNumber,
  optionalString,
  paginationQuery,
  unwrapData,
} from '@/tools/famulor/utils'
import type { ToolConfig } from '@/tools/types'

const PHONE_NUMBER_STATUSES = ['active', 'pending', 'released', 'suspended']

export const famulorListPhoneNumbersTool: ToolConfig<
  FamulorListPhoneNumbersParams,
  FamulorListPhoneNumbersResponse
> = {
  id: 'famulor_list_phone_numbers',
  name: 'Famulor List Phone Numbers',
  description:
    'List the phone numbers in the Famulor workspace, newest first, with optional assistant, status, and country filters.',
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
      description: 'Filter by assigned assistant ID',
    },
    status: {
      type: 'string',
      required: false,
      visibility: 'user-or-llm',
      description: 'Filter by status: active, pending, released, or suspended',
    },
    country: {
      type: 'string',
      required: false,
      visibility: 'user-or-llm',
      description: 'Filter by ISO-2 country code, for example DE',
    },
    ...FAMULOR_PAGINATION_PARAMS,
  },
  request: {
    url: (params) => {
      const status = optionalString(params.status)
      if (status !== undefined && !PHONE_NUMBER_STATUSES.includes(status)) {
        throw new Error(`status must be one of: ${PHONE_NUMBER_STATUSES.join(', ')}`)
      }
      const country = optionalString(params.country)?.toUpperCase()
      if (country !== undefined && !/^[A-Z]{2}$/.test(country)) {
        throw new Error('country must be an ISO-2 country code, for example DE')
      }
      return famulorUrl(params, '/phone-numbers', {
        assistant_id: optionalString(params.assistantId),
        status,
        country,
        ...paginationQuery(params),
      })
    },
    method: 'GET',
    headers: (params) => famulorHeaders(params.accessToken),
  },
  transformResponse: async (response) => {
    const payload = toRecord(await response.json())
    return {
      success: true,
      output: {
        phoneNumbers: toArray(unwrapData(payload)).map(mapPhoneNumber),
        pagination: mapPagination(payload.meta),
      },
    }
  },
  outputs: {
    phoneNumbers: {
      type: 'array',
      description: 'Phone numbers on this page',
      items: { type: 'object', properties: FAMULOR_PHONE_NUMBER_PROPERTIES },
    },
    pagination: FAMULOR_PAGINATION_OUTPUT,
  },
}
