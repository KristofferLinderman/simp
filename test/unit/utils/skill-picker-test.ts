import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@inquirer/prompts', () => ({
  search: vi.fn(),
  select: vi.fn(),
}))

import { search, select } from '@inquirer/prompts'
import { pickSkill, pickRegistrySkill } from '../../../lib/utils/skill-picker.js'
import * as registryModule from '../../../lib/utils/registry.js'

describe('pickSkill', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
    process.exitCode = undefined
  })

  it('should return input when it matches a candidate exactly', async () => {
    const result = await pickSkill({
      input: 'my-skill',
      pickMessage: 'Pick:',
      candidates: [ 'my-skill', 'other-skill' ],
    })
    expect(result).toBe('my-skill')
    expect(search).not.toHaveBeenCalled()
    expect(select).not.toHaveBeenCalled()
  })

  it('should show search picker when no input provided', async () => {
    vi.mocked(search).mockResolvedValueOnce('picked-skill')

    const result = await pickSkill({
      input: undefined,
      pickMessage: 'Pick a skill:',
      candidates: [ 'picked-skill', 'other' ],
    })

    expect(result).toBe('picked-skill')
    expect(search).toHaveBeenCalled()
  })

  it('should show did-you-mean select for fuzzy matches', async () => {
    vi.mocked(select).mockResolvedValueOnce('my-skill')

    const result = await pickSkill({
      input: 'my-skil',
      pickMessage: 'Pick:',
      candidates: [ 'my-skill', 'other-skill' ],
    })

    expect(result).toBe('my-skill')
    expect(select).toHaveBeenCalled()
  })

  it('should return null when user cancels did-you-mean', async () => {
    vi.mocked(select).mockResolvedValueOnce(null)

    const result = await pickSkill({
      input: 'my-skil',
      pickMessage: 'Pick:',
      candidates: [ 'my-skill' ],
    })

    expect(result).toBeNull()
    expect(process.exitCode).toBe(1)
  })

  it('should return null and set exit code when no candidates', async () => {
    const result = await pickSkill({
      input: 'anything',
      pickMessage: 'Pick:',
      candidates: [],
    })

    expect(result).toBeNull()
    expect(process.exitCode).toBe(1)
  })

  it('should return null when input has no fuzzy matches', async () => {
    const result = await pickSkill({
      input: 'zzzzzzzzzzzzz',
      pickMessage: 'Pick:',
      candidates: [ 'my-skill', 'other-skill' ],
    })

    expect(result).toBeNull()
    expect(process.exitCode).toBe(1)
  })

  it('should include context in error messages', async () => {
    const errorSpy = vi.spyOn(console, 'error')

    await pickSkill({
      input: 'zzzzzzzzzzzzz',
      pickMessage: 'Pick:',
      notFoundContext: 'in the registry',
      candidates: [ 'my-skill' ],
    })

    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('in the registry'))
  })
})

describe('pickRegistrySkill', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
    process.exitCode = undefined
  })

  it('should return SkillInfo for exact match', async () => {
    vi.spyOn(registryModule, 'getAllSkills').mockResolvedValue([
      {
        manifest: {
          name: 'test-skill',
          version: '1.0.0',
          author: 'Test',
          category: 'Testing',
          description: 'test',
          entrypoint: 'SKILL.md',
        },
        dir: '/fake/dir',
      },
    ])

    const result = await pickRegistrySkill({
      input: 'test-skill',
      pickMessage: 'Pick:',
    })

    expect(result).not.toBeNull()
    expect(result?.manifest.name).toBe('test-skill')
    expect(result?.dir).toBe('/fake/dir')
  })

  it('should return null when no skills in registry', async () => {
    vi.spyOn(registryModule, 'getAllSkills').mockResolvedValue([])

    const result = await pickRegistrySkill({
      input: 'anything',
      pickMessage: 'Pick:',
    })

    expect(result).toBeNull()
    expect(process.exitCode).toBe(1)
  })
})
