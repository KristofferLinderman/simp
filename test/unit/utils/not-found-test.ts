import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

import { reportNotFound } from '../../../lib/utils/not-found.js'

describe('reportNotFound', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>
  let logSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
    process.exitCode = undefined
  })

  it('sets exit code to 1', () => {
    reportNotFound({ label: 'Skill', input: 'foo', candidates: [] })
    expect(process.exitCode).toBe(1)
  })

  it('prints error with label, input, and context', () => {
    reportNotFound({
      label: 'Skill',
      input: 'foo',
      candidates: [],
      context: 'in the registry',
    })
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('Skill "foo" not found in the registry.'))
  })

  it('omits context when not provided', () => {
    reportNotFound({ label: 'Config key', input: 'xyz', candidates: [] })
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('Config key "xyz" not found.'))
  })

  it('suggests similar candidates when available', () => {
    reportNotFound({
      label: 'Skill',
      input: 'fix-ts-erors',
      candidates: [ 'fix-ts-errors', 'add-tests' ],
    })
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('Did you mean: fix-ts-errors?'))
  })

  it('does not print suggestions when none are close enough', () => {
    reportNotFound({
      label: 'Skill',
      input: 'zzzzzzzzzzz',
      candidates: [ 'fix-ts-errors', 'add-tests' ],
    })
    expect(logSpy).not.toHaveBeenCalled()
  })

  it('suggests among empty candidates without crashing', () => {
    reportNotFound({ label: 'Skill', input: 'foo', candidates: [] })
    expect(logSpy).not.toHaveBeenCalled()
  })
})
