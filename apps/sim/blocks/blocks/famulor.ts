import { FamulorIcon } from '@/components/icons'
import { AuthMode, type BlockConfig, type BlockMeta, IntegrationType } from '@/blocks/types'
import {
  mapperOperation,
  parseOptionalBooleanInput,
  parseOptionalNumberInput,
} from '@/blocks/utils'

const LIST_ASSISTANTS = 'famulor_list_assistants'
const GET_ASSISTANT = 'famulor_get_assistant'
const MAKE_CALL = 'famulor_make_call'
const LIST_CALLS = 'famulor_list_calls'
const GET_CALL = 'famulor_get_call'
const LIST_CAMPAIGNS = 'famulor_list_campaigns'
const LIST_PHONE_NUMBERS = 'famulor_list_phone_numbers'

const ASSISTANT_ID_OPERATIONS = [GET_ASSISTANT, MAKE_CALL]
const PAGINATED_OPERATIONS = [LIST_ASSISTANTS, LIST_CALLS, LIST_CAMPAIGNS, LIST_PHONE_NUMBERS]

export const FamulorBlock: BlockConfig = {
  type: 'famulor',
  name: 'Famulor',
  description: 'Place and review AI voice calls with Famulor',
  authMode: AuthMode.ApiKey,
  longDescription:
    'Place outbound calls with Famulor AI voice assistants, read call status, transcripts, summaries, and recordings, and list assistants, campaigns, and phone numbers through the Famulor Platform API v1.',
  docsLink: 'https://docs.sim.ai/integrations/famulor',
  category: 'tools',
  integrationType: IntegrationType.Communication,
  bgColor: '#1FD5FA',
  icon: FamulorIcon,
  canvasPresentation: {
    defaultTitle: 'Famulor',
    sentences: {
      byOperation: {
        [LIST_ASSISTANTS]: ['List voice assistants'],
        [GET_ASSISTANT]: [{ text: 'Read assistant', field: 'assistantId', core: true }],
        [MAKE_CALL]: [
          { text: 'Call', field: 'toNumber', core: true },
          { text: 'with assistant', field: 'assistantId' },
        ],
        [LIST_CALLS]: ['List calls', { text: 'with status', field: 'callStatus' }],
        [GET_CALL]: [{ text: 'Read call', field: 'callId', core: true }],
        [LIST_CAMPAIGNS]: ['List campaigns', { text: 'with status', field: 'campaignStatus' }],
        [LIST_PHONE_NUMBERS]: ['List phone numbers'],
      },
    },
  },
  subBlocks: [
    {
      id: 'operation',
      title: 'Operation',
      type: 'dropdown',
      options: [
        { label: 'Make Call', id: 'famulor_make_call' },
        { label: 'Get Call', id: 'famulor_get_call' },
        { label: 'List Calls', id: 'famulor_list_calls' },
        { label: 'List Assistants', id: 'famulor_list_assistants' },
        { label: 'Get Assistant', id: 'famulor_get_assistant' },
        { label: 'List Campaigns', id: 'famulor_list_campaigns' },
        { label: 'List Phone Numbers', id: 'famulor_list_phone_numbers' },
      ],
      value: () => MAKE_CALL,
    },
    {
      id: 'credential',
      title: 'Famulor Account',
      type: 'oauth-input',
      serviceId: 'famulor',
      credentialKind: 'service-account',
      canonicalParamId: 'oauthCredential',
      mode: 'basic',
      placeholder: 'Select Famulor credential',
      required: true,
    },
    {
      id: 'manualCredential',
      title: 'Famulor Account',
      type: 'short-input',
      canonicalParamId: 'oauthCredential',
      mode: 'advanced',
      placeholder: 'Enter credential ID',
      required: true,
    },
    {
      id: 'assistantId',
      title: 'Assistant ID',
      type: 'short-input',
      condition: { field: 'operation', value: ASSISTANT_ID_OPERATIONS },
      placeholder: 'Assistant ID from List Assistants',
      required: true,
      canvasNoun: 'an assistant',
    },
    {
      id: 'toNumber',
      title: 'To Phone Number',
      type: 'short-input',
      condition: { field: 'operation', value: MAKE_CALL },
      placeholder: '+4915123456789',
      required: true,
      canvasNoun: 'a phone number',
    },
    {
      id: 'phoneNumberId',
      title: 'Caller ID (Phone Number ID)',
      type: 'short-input',
      condition: { field: 'operation', value: MAKE_CALL },
      placeholder: 'Defaults to the number assigned to the assistant',
      mode: 'advanced',
    },
    {
      id: 'lead',
      title: 'Contact Context (Lead)',
      type: 'code',
      language: 'json',
      condition: { field: 'operation', value: MAKE_CALL },
      placeholder: '{"name": "Jane Doe", "company": "Acme Corp"}',
      mode: 'advanced',
      wandConfig: {
        enabled: true,
        prompt:
          'Generate a JSON object with contact context for an outbound call, such as name and company. Return ONLY a JSON object.',
        placeholder: 'Describe the contact...',
        generationType: 'json-object',
      },
    },
    {
      id: 'variables',
      title: 'Call Variables',
      type: 'code',
      language: 'json',
      condition: { field: 'operation', value: MAKE_CALL },
      placeholder: '{"appointment_day": "Friday"}',
      mode: 'advanced',
      wandConfig: {
        enabled: true,
        prompt:
          'Generate a JSON object of per-call variables with lowercase snake_case keys and string, number, or boolean values. Return ONLY a JSON object.',
        placeholder: 'Describe the call variables...',
        generationType: 'json-object',
      },
    },
    {
      id: 'callId',
      title: 'Call ID',
      type: 'short-input',
      condition: { field: 'operation', value: GET_CALL },
      placeholder: 'Call ID from Make Call or List Calls',
      required: true,
      canvasNoun: 'a call',
    },
    {
      id: 'listAssistantId',
      title: 'Assistant ID',
      type: 'short-input',
      condition: { field: 'operation', value: [LIST_CALLS, LIST_PHONE_NUMBERS] },
      placeholder: 'Filter by assistant ID',
      mode: 'advanced',
    },
    {
      id: 'campaignId',
      title: 'Campaign ID',
      type: 'short-input',
      condition: { field: 'operation', value: LIST_CALLS },
      placeholder: 'Filter by campaign ID',
      mode: 'advanced',
    },
    {
      id: 'callStatus',
      title: 'Status',
      type: 'dropdown',
      condition: { field: 'operation', value: LIST_CALLS },
      options: [
        { label: 'All', id: '' },
        { label: 'Queued', id: 'queued' },
        { label: 'Ringing', id: 'ringing' },
        { label: 'In Progress', id: 'in_progress' },
        { label: 'Completed', id: 'completed' },
        { label: 'Failed', id: 'failed' },
        { label: 'No Answer', id: 'no_answer' },
        { label: 'Busy', id: 'busy' },
      ],
      mode: 'advanced',
    },
    {
      id: 'direction',
      title: 'Direction',
      type: 'dropdown',
      condition: { field: 'operation', value: LIST_CALLS },
      options: [
        { label: 'All', id: '' },
        { label: 'Inbound', id: 'inbound' },
        { label: 'Outbound', id: 'outbound' },
        { label: 'Web', id: 'web' },
      ],
      mode: 'advanced',
    },
    {
      id: 'sort',
      title: 'Sort By',
      type: 'dropdown',
      condition: { field: 'operation', value: LIST_CALLS },
      options: [
        { label: 'Created At', id: 'created_at' },
        { label: 'Updated At', id: 'updated_at' },
      ],
      mode: 'advanced',
    },
    {
      id: 'from',
      title: 'Created After',
      type: 'short-input',
      condition: { field: 'operation', value: LIST_CALLS },
      placeholder: 'ISO 8601 date or datetime, e.g. 2026-12-01',
      mode: 'advanced',
      wandConfig: {
        enabled: true,
        prompt:
          'Generate an ISO 8601 date or datetime for the start of the range. Return ONLY the date string.',
        placeholder: 'Describe the start date (e.g., "last week")...',
        generationType: 'timestamp',
      },
    },
    {
      id: 'to',
      title: 'Created Before',
      type: 'short-input',
      condition: { field: 'operation', value: LIST_CALLS },
      placeholder: 'ISO 8601 date or datetime, e.g. 2026-12-31',
      mode: 'advanced',
      wandConfig: {
        enabled: true,
        prompt:
          'Generate an ISO 8601 date or datetime for the end of the range. Return ONLY the date string.',
        placeholder: 'Describe the end date (e.g., "today")...',
        generationType: 'timestamp',
      },
    },
    {
      id: 'sentiment',
      title: 'Sentiment',
      type: 'dropdown',
      condition: { field: 'operation', value: LIST_CALLS },
      options: [
        { label: 'All', id: '' },
        { label: 'Positive', id: 'positive' },
        { label: 'Neutral', id: 'neutral' },
        { label: 'Negative', id: 'negative' },
      ],
      mode: 'advanced',
    },
    {
      id: 'success',
      title: 'Success',
      type: 'dropdown',
      condition: { field: 'operation', value: LIST_CALLS },
      options: [
        { label: 'All', id: '' },
        { label: 'Successful', id: 'true' },
        { label: 'Unsuccessful', id: 'false' },
      ],
      mode: 'advanced',
    },
    {
      id: 'q',
      title: 'Search',
      type: 'short-input',
      condition: { field: 'operation', value: LIST_CALLS },
      placeholder: 'Search transcripts and summaries',
      mode: 'advanced',
    },
    {
      id: 'campaignStatus',
      title: 'Status',
      type: 'dropdown',
      condition: { field: 'operation', value: LIST_CAMPAIGNS },
      options: [
        { label: 'All', id: '' },
        { label: 'Draft', id: 'draft' },
        { label: 'Running', id: 'running' },
        { label: 'Paused', id: 'paused' },
        { label: 'Completed', id: 'completed' },
        { label: 'Archived', id: 'archived' },
      ],
      mode: 'advanced',
    },
    {
      id: 'phoneNumberStatus',
      title: 'Status',
      type: 'dropdown',
      condition: { field: 'operation', value: LIST_PHONE_NUMBERS },
      options: [
        { label: 'All', id: '' },
        { label: 'Active', id: 'active' },
        { label: 'Pending', id: 'pending' },
        { label: 'Released', id: 'released' },
        { label: 'Suspended', id: 'suspended' },
      ],
      mode: 'advanced',
    },
    {
      id: 'country',
      title: 'Country',
      type: 'short-input',
      condition: { field: 'operation', value: LIST_PHONE_NUMBERS },
      placeholder: 'ISO-2 country code, e.g. DE',
      mode: 'advanced',
    },
    {
      id: 'limit',
      title: 'Limit',
      type: 'short-input',
      condition: { field: 'operation', value: PAGINATED_OPERATIONS },
      placeholder: 'Results per page, 1 to 200 (default 50)',
      mode: 'advanced',
    },
    {
      id: 'offset',
      title: 'Offset',
      type: 'short-input',
      condition: { field: 'operation', value: PAGINATED_OPERATIONS },
      placeholder: 'Number of results to skip (default 0)',
      mode: 'advanced',
    },
  ],
  tools: {
    access: [
      'famulor_make_call',
      'famulor_get_call',
      'famulor_list_calls',
      'famulor_list_assistants',
      'famulor_get_assistant',
      'famulor_list_campaigns',
      'famulor_list_phone_numbers',
    ],
    config: {
      tool: (params) => {
        switch (params.operation) {
          case GET_CALL:
          case LIST_CALLS:
          case LIST_ASSISTANTS:
          case GET_ASSISTANT:
          case LIST_CAMPAIGNS:
          case LIST_PHONE_NUMBERS:
            return params.operation
          default:
            return MAKE_CALL
        }
      },
      params: (params, context) => {
        const operation = mapperOperation(params, context) || MAKE_CALL
        const {
          listAssistantId,
          callStatus,
          campaignStatus,
          phoneNumberStatus,
          limit,
          offset,
          success,
          ...rest
        } = params
        const mapped: Record<string, unknown> = { ...rest }

        if (operation === LIST_CALLS || operation === LIST_PHONE_NUMBERS) {
          mapped.assistantId = listAssistantId || undefined
        }
        if (operation === LIST_CALLS) {
          mapped.status = callStatus || undefined
          mapped.success = parseOptionalBooleanInput(success)
        }
        if (operation === LIST_CAMPAIGNS) mapped.status = campaignStatus || undefined
        if (operation === LIST_PHONE_NUMBERS) mapped.status = phoneNumberStatus || undefined
        if (PAGINATED_OPERATIONS.includes(operation)) {
          mapped.limit = parseOptionalNumberInput(limit, 'Limit', {
            integer: true,
            min: 1,
            max: 200,
          })
          mapped.offset = parseOptionalNumberInput(offset, 'Offset', { integer: true, min: 0 })
        }
        return mapped
      },
    },
  },
  inputs: {
    operation: { type: 'string', description: 'Operation to perform' },
    oauthCredential: { type: 'string', description: 'Saved Famulor API-key credential ID' },
    assistantId: { type: 'string', description: 'Assistant ID' },
    toNumber: { type: 'string', description: 'Destination phone number in E.164 format' },
    phoneNumberId: { type: 'string', description: 'Caller ID phone number ID' },
    lead: { type: 'json', description: 'Contact context for the call' },
    variables: { type: 'json', description: 'Per-call variables' },
    callId: { type: 'string', description: 'Call ID' },
    listAssistantId: { type: 'string', description: 'Assistant ID filter' },
    campaignId: { type: 'string', description: 'Campaign ID filter' },
    callStatus: { type: 'string', description: 'Call status filter' },
    direction: { type: 'string', description: 'Call direction filter' },
    sort: { type: 'string', description: 'Call sort field' },
    from: { type: 'string', description: 'Only calls created at or after this time' },
    to: { type: 'string', description: 'Only calls created at or before this time' },
    sentiment: { type: 'string', description: 'Sentiment filter' },
    success: { type: 'string', description: 'Success verdict filter' },
    q: { type: 'string', description: 'Transcript and summary search' },
    campaignStatus: { type: 'string', description: 'Campaign status filter' },
    phoneNumberStatus: { type: 'string', description: 'Phone number status filter' },
    country: { type: 'string', description: 'ISO-2 country code filter' },
    limit: { type: 'number', description: 'Results per page' },
    offset: { type: 'number', description: 'Number of results to skip' },
  },
  outputs: {
    call: {
      type: 'json',
      description:
        'Call (id, assistantId, phoneNumberId, direction, fromNumber, toNumber, status, startedAt, answeredAt, endedAt, durationSec, summary, sentiment, success, amdResult, leadId, failure, transcript, metadata, createdAt, updatedAt; Get Call also returns structuredTranscript, recordingUrl, evaluation, analysis, contact, events)',
    },
    calls: { type: 'array', description: 'Calls on this page' },
    assistant: {
      type: 'json',
      description:
        'Assistant (id, name, isActive, mode, primaryLanguage, firstMessage, systemPrompt, llmProvider, llmModel, ttsProvider, ttsVoice, outboundPhoneNumberId, knowledgebaseId, webhookUrl, recordingEnabled, maxCallDurationSec, tags, variables, createdAt, updatedAt)',
    },
    assistants: { type: 'array', description: 'Assistants on this page' },
    campaigns: { type: 'array', description: 'Campaigns on this page' },
    phoneNumbers: { type: 'array', description: 'Phone numbers on this page' },
    pagination: {
      type: 'json',
      description: 'Page information (limit, offset, total)',
    },
  },
}

export const FamulorBlockMeta = {
  tags: ['messaging', 'text-to-speech', 'automation', 'sales-engagement'],
  url: 'https://famulor.io',
  templates: [
    {
      icon: FamulorIcon,
      title: 'Famulor outbound lead calls',
      prompt:
        'Build a workflow that reads new leads from a Sim table, places an outbound call to each lead with a Famulor assistant using the lead name as call context, stores the returned call ID, and later reads each call to save its summary and transcript back to the row.',
      modules: ['tables', 'workflows'],
      category: 'sales',
      tags: ['voice', 'outreach'],
      featured: true,
    },
    {
      icon: FamulorIcon,
      title: 'Famulor call follow-up email',
      prompt:
        'Create a workflow that takes a Famulor call ID, gets the call details, and if the call completed, writes a follow-up email from the AI summary and transcript with an agent and sends it to the contact.',
      modules: ['agent', 'workflows'],
      category: 'sales',
      tags: ['follow-up', 'email'],
    },
    {
      icon: FamulorIcon,
      title: 'Famulor daily call report',
      prompt:
        'Build a scheduled workflow that lists Famulor calls created yesterday, groups them by status and sentiment, and posts a daily summary with completed, failed, and missed calls to Slack.',
      modules: ['scheduled', 'workflows'],
      category: 'operations',
      tags: ['reporting'],
      alsoIntegrations: ['slack'],
    },
    {
      icon: FamulorIcon,
      title: 'Famulor negative call alerts',
      prompt:
        'Create a scheduled workflow that lists recent completed Famulor calls with negative sentiment, gets each call transcript, and sends the summary and recording link to the support team for review.',
      modules: ['scheduled', 'workflows'],
      category: 'support',
      tags: ['monitoring', 'quality'],
    },
    {
      icon: FamulorIcon,
      title: 'Famulor appointment reminder calls',
      prompt:
        "Build a scheduled workflow that reads tomorrow's appointments from Google Calendar, places a Famulor reminder call to each attendee with the appointment time passed as a call variable, and records each call ID.",
      modules: ['scheduled', 'workflows'],
      category: 'operations',
      tags: ['reminders', 'voice'],
      alsoIntegrations: ['google_calendar'],
    },
    {
      icon: FamulorIcon,
      title: 'Famulor campaign progress check',
      prompt:
        'Create a workflow that lists running Famulor campaigns, lists the calls of each campaign, and writes the number of completed, failed, and unanswered calls per campaign to a Sim table.',
      modules: ['tables', 'workflows'],
      category: 'marketing',
      tags: ['campaigns', 'reporting'],
    },
    {
      icon: FamulorIcon,
      title: 'Famulor recording archive',
      prompt:
        'Build a scheduled workflow that lists completed Famulor calls, gets each call to obtain its signed recording URL, downloads the recording into workspace files, and stores the file link with the call summary.',
      modules: ['scheduled', 'files', 'workflows'],
      category: 'operations',
      tags: ['storage'],
    },
  ],
  skills: [
    {
      name: 'place-famulor-outbound-call',
      description: 'Place an outbound call with a Famulor assistant and collect its result.',
      content:
        '# Place a Famulor Outbound Call\n\nCall a contact with a Famulor AI voice assistant and read the outcome.\n\n## Steps\n1. List assistants to find the active assistant that should run the call.\n2. Make the call with the assistant ID and the destination in E.164 format, such as +4915123456789. Pass contact context as lead and scenario inputs as variables with lowercase snake_case keys.\n3. Store the returned call ID; the call starts as queued.\n4. Get the call until its status is completed, failed, no_answer, or busy.\n5. Read the summary, transcript, and recording URL. For failed calls, check the failure guidance.\n\n## Output\nThe call ID, final status, summary, and transcript.',
    },
    {
      name: 'review-famulor-calls',
      description: 'Find and review Famulor calls with filters.',
      content:
        '# Review Famulor Calls\n\nBuild reports or follow-ups from Famulor call history.\n\n## Steps\n1. List calls filtered by assistant, campaign, status, direction, date range, sentiment, or success.\n2. Page through results with limit (up to 200) and offset, using pagination.total to know when done.\n3. Get individual calls for the full transcript, structured transcript, recording URL, and event log.\n\n## Output\nThe matching calls with status, duration, summary, and sentiment.',
    },
  ],
} as const satisfies BlockMeta
