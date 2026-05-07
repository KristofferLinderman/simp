import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

import * as registryModule from '../../../lib/utils/registry.js'

vi.mock('@inquirer/prompts', () => ({
  input: vi.fn(),
  select: vi.fn(),
  confirm: vi.fn(),
}))

import { confirm, input, select } from '@inquirer/prompts'
import { promptForCategory } from '../../../lib/utils/category.js'

describe('promptForCategory', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should return selected existing category', async () => {
    vi.spyOn(registryModule, 'getCategories').mockResolvedValue([ 'Testing', 'Refactoring' ])
    vi.mocked(select).mockResolvedValueOnce('Testing')

    const result = await promptForCategory()
    expect(result).toBe('Testing')
  })

  it('should return new category when none similar exists', async () => {
    vi.spyOn(registryModule, 'getCategories').mockResolvedValue([ 'Testing' ])
    vi.mocked(select).mockResolvedValueOnce('__new__')
    vi.mocked(input).mockResolvedValueOnce('Deployment')

    const result = await promptForCategory()
    expect(result).toBe('Deployment')
  })

  it('should use existing spelling on case-insensitive match', async () => {
    vi.spyOn(registryModule, 'getCategories').mockResolvedValue([ 'Testing' ])
    vi.mocked(select).mockResolvedValueOnce('__new__')
    vi.mocked(input).mockResolvedValueOnce('testing')

    const result = await promptForCategory()
    expect(result).toBe('Testing')
  })

  it('should suggest existing category when typo-similar', async () => {
    vi.spyOn(registryModule, 'getCategories').mockResolvedValue([ 'Testing' ])
    vi.mocked(select).mockResolvedValueOnce('__new__')
    vi.mocked(input).mockResolvedValueOnce('Testng')
    vi.mocked(confirm).mockResolvedValueOnce(true)

    const result = await promptForCategory()
    expect(result).toBe('Testing')
  })

  it('should accept new category when user declines similar suggestion', async () => {
    vi.spyOn(registryModule, 'getCategories').mockResolvedValue([ 'Testing' ])
    vi.mocked(select).mockResolvedValueOnce('__new__')
    vi.mocked(input).mockResolvedValueOnce('Tests')
    vi.mocked(confirm).mockResolvedValueOnce(false)

    const result = await promptForCategory()
    expect(result).toBe('Tests')
  })

  it('should prompt for new category when registry is empty', async () => {
    vi.spyOn(registryModule, 'getCategories').mockResolvedValue([])
    vi.mocked(input).mockResolvedValueOnce('FirstCategory')

    const result = await promptForCategory()
    expect(result).toBe('FirstCategory')
    expect(select).not.toHaveBeenCalled()
  })
})
