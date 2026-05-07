import path from 'node:path'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

import { action as list } from '../../../lib/commands/list.js'
import * as configModule from '../../../lib/utils/config.js'
import * as registryModule from '../../../lib/utils/registry.js'

describe('list command', () => {
  let logSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(configModule, 'getInstallPath').mockResolvedValue('/nonexistent/install/path')
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should show message when registry is empty', async () => {
    vi.spyOn(registryModule, 'getSkillListEntries').mockResolvedValue([])
    await list()
    expect(logSpy).toHaveBeenCalledWith('No skills found in registry.')
  })

  it('should display a table with skills', async () => {
    vi.spyOn(registryModule, 'getSkillListEntries').mockResolvedValue([
      {
        manifest: {
          name: 'sample-skill',
          version: '1.2.0',
          author: 'Test Author',
          category: 'Testing',
          description: 'A sample skill',
          entrypoint: 'SKILL.md',
        },
        status: 'not-installed',
        installedVersion: null,
      },
    ])

    await list()
    expect(logSpy).toHaveBeenCalled()
    const output = logSpy.mock.calls[0][0]
    expect(output).toContain('sample-skill')
    expect(output).toContain('Testing')
    expect(output).toContain('Test Author')
  })
})
