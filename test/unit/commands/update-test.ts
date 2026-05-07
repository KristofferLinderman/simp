import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

import { action as update } from '../../../lib/commands/update.js'
import * as configModule from '../../../lib/utils/config.js'
import * as registryModule from '../../../lib/utils/registry.js'

const fixturesRegistry = path.resolve(__dirname, '../../fixtures/registry')

const sampleRegistrySkill = {
  manifest: {
    name: 'sample-skill',
    version: '1.2.0',
    author: 'Test',
    category: 'Testing',
    description: 'test',
    entrypoint: 'SKILL.md',
  },
  dir: path.join(fixturesRegistry, 'sample-skill'),
}

describe('update command', () => {
  let tmpDir: string

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'simp-update-test-'))
    vi.spyOn(configModule, 'getInstallPath').mockResolvedValue(tmpDir)
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await fs.rm(tmpDir, { recursive: true, force: true })
  })

  it('should report all up to date when no skills are installed', async () => {
    const logSpy = vi.spyOn(console, 'log')
    await update()
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('up to date'))
  })

  it('should report all up to date when versions match', async () => {
    const skillDir = path.join(tmpDir, 'sample-skill')
    await fs.mkdir(skillDir, { recursive: true })
    await fs.writeFile(path.join(skillDir, 'SKILL.md'), 'test')
    await fs.writeFile(path.join(skillDir, '.skill-meta.json'), JSON.stringify({
      name: 'sample-skill',
      version: '1.2.0',
      installedAt: '2026-01-01T00:00:00.000Z',
      sourceHashes: {},
    }))

    vi.spyOn(registryModule, 'getAllSkills').mockResolvedValue([ sampleRegistrySkill ])

    const logSpy = vi.spyOn(console, 'log')
    await update()
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('up to date'))
  })

  it('should update an outdated skill', async () => {
    const skillDir = path.join(tmpDir, 'sample-skill')
    await fs.mkdir(skillDir, { recursive: true })

    const { hashDirectory } = await import('../../../lib/utils/hash.js')
    await fs.writeFile(path.join(skillDir, 'SKILL.md'), 'old content')
    const sourceHashes = await hashDirectory(skillDir)
    await fs.writeFile(path.join(skillDir, '.skill-meta.json'), JSON.stringify({
      name: 'sample-skill',
      version: '1.0.0',
      installedAt: '2026-01-01T00:00:00.000Z',
      sourceHashes,
    }))

    vi.spyOn(registryModule, 'getAllSkills').mockResolvedValue([ sampleRegistrySkill ])

    const logSpy = vi.spyOn(console, 'log')
    await update()
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('Updated'))

    const installed = await fs.readdir(skillDir)
    expect(installed).toContain('SKILL.md')
    expect(installed).toContain('reference.md')
  })
})
