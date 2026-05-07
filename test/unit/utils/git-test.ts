import { describe, it, expect, vi, afterEach } from 'vitest'

vi.mock('node:child_process', () => ({
  execSync: vi.fn(),
}))

import { execSync } from 'node:child_process'
import { getGitUserName } from '../../../lib/utils/git.js'

describe('getGitUserName', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should return trimmed git user name', () => {
    vi.mocked(execSync).mockReturnValue('  Jane Doe  \n')
    expect(getGitUserName()).toBe('Jane Doe')
  })

  it('should return empty string when git fails', () => {
    vi.mocked(execSync).mockImplementation(() => {
      throw new Error('git not found')
    })
    expect(getGitUserName()).toBe('')
  })
})
