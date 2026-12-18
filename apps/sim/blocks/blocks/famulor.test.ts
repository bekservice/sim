import { describe, expect, it } from 'vitest'
import { FamulorBlock } from '@/blocks/blocks/famulor'
import { buildListCallsQuery } from '@/tools/famulor/list_calls'
import type { FamulorListCallsParams } from '@/tools/famulor/types'

function map(inputs: Record<string, unknown>, operation?: string) {
  const mapped =
    FamulorBlock.tools.config?.params?.(inputs, operation ? { operation } : undefined) ?? {}
  return { ...inputs, ...mapped }
}

describe('Famulor block', () => {
  it('exposes every operation in the dropdown and tool access list', () => {
    const operation = FamulorBlock.subBlocks.find((subBlock) => subBlock.id === 'operation')
    const ids = (operation?.options as { id: string }[]).map((option) => option.id)
    expect(ids).toEqual(FamulorBlock.tools.access)
    expect(ids).toHaveLength(7)
  })

  it('selects the tool for the chosen operation and defaults to Make Call', () => {
    const tool = FamulorBlock.tools.config?.tool
    expect(tool?.({ operation: 'famulor_get_call' })).toBe('famulor_get_call')
    expect(tool?.({ operation: 'famulor_list_phone_numbers' })).toBe('famulor_list_phone_numbers')
    expect(tool?.({})).toBe('famulor_make_call')
  })

  it('uses the saved-credential picker bound to the famulor service', () => {
    const credential = FamulorBlock.subBlocks.find((subBlock) => subBlock.id === 'credential')
    expect(credential).toMatchObject({
      type: 'oauth-input',
      serviceId: 'famulor',
      credentialKind: 'service-account',
    })
  })

  it('maps list-call filters and pagination from block fields', () => {
    const params = map({
      operation: 'famulor_list_calls',
      listAssistantId: 'a1',
      callStatus: 'completed',
      success: 'false',
      limit: '25',
      offset: '50',
    })
    expect(params).toMatchObject({ assistantId: 'a1', status: 'completed', success: false })
    expect(
      buildListCallsQuery({ ...params, accessToken: 'fam_x' } as unknown as FamulorListCallsParams)
    ).toMatchObject({
      assistant_id: 'a1',
      status: 'completed',
      success: false,
      limit: 25,
      offset: 50,
    })
  })

  it('does not leak filters from other operations into Make Call', () => {
    const params = map({
      operation: 'famulor_make_call',
      assistantId: 'a1',
      toNumber: '+4915112345678',
      listAssistantId: 'stale',
      callStatus: 'failed',
      limit: '10',
    })
    expect(params.assistantId).toBe('a1')
    expect(params.limit).toBe('10')
  })

  it('maps campaign and phone number status fields separately', () => {
    expect(map({ operation: 'famulor_list_campaigns', campaignStatus: 'running' }).status).toBe(
      'running'
    )
    expect(
      map({
        operation: 'famulor_list_phone_numbers',
        phoneNumberStatus: 'active',
        listAssistantId: 'a2',
      })
    ).toMatchObject({ status: 'active', assistantId: 'a2' })
  })

  it('rejects invalid pagination values', () => {
    expect(() => map({ operation: 'famulor_list_assistants', limit: '500' })).toThrow()
    expect(() => map({ operation: 'famulor_list_assistants', offset: '-1' })).toThrow()
  })
})
