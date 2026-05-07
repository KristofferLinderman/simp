import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@inquirer/prompts', () => ({
  input: vi.fn(),
  search: vi.fn(),
  select: vi.fn(),
  confirm: vi.fn(),
}))

import { search, select } from '@inquirer/prompts'
import { action as install } from '../../../lib/commands/install.js'
import * as configModule from '../../../lib/utils/config.js'
import * as registryModule from '../../../lib/utils/registry.js'
import * as skillMetaModule from '../../../lib/utils/skill-meta.js'

const fixturesRegistry = path.resolve(__dirname, '../../fixtures/registry')

const sampleSkill = {
  manifest: {
    name: 'sample-skill',
    version: '1.2.0',
    author: 'Test Author',
    category: 'Testing',
    description: 'A sample skill',
    entrypoint: 'SKILL.md',
  },
  dir: path.join(fixturesRegistry, 'sample-skill'),
}

describe('install command', () => {
  let tmpDir: string

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'simp-install-test-'))
    vi.spyOn(configModule, 'getInstallPath').mockResolvedValue(tmpDir)
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await fs.rm(tmpDir, { recursive: true, force: true })
  })

  it('should install a skill from the registry', async () => {
    vi.spyOn(registryModule, 'getAllSkills').mockResolvedValue([ sampleSkill ])

    await install('sample-skill')

    const installed = await fs.readdir(path.join(tmpDir, 'sample-skill'))
    expect(installed).toContain('SKILL.md')
    expect(installed).toContain('reference.md')
    expect(installed).toContain('.skill-meta.json')
    expect(installed).not.toContain('manifest.json')
  })

  it('should install a suggested skill when user picks from did-you-mean', async () => {
    vi.spyOn(registryModule, 'getAllSkills').mockResolvedValue([ sampleSkill ])
    vi.mocked(select).mockResolvedValueOnce('sample-skill')

    await install('sample-skil')

    const installed = await fs.readdir(path.join(tmpDir, 'sample-skill'))
    expect(installed).toContain('SKILL.md')
  })

  it('should cancel when user declines did-you-mean', async () => {
    vi.spyOn(registryModule, 'getAllSkills').mockResolvedValue([ sampleSkill ])
    vi.mocked(select).mockResolvedValueOnce(null)

    await install('sample-skil')

    expect(process.exitCode).toBe(1)
    process.exitCode = undefined
  })

  it('should show picker when no name is provided', async () => {
    vi.spyOn(registryModule, 'getAllSkills').mockResolvedValue([ sampleSkill ])
    vi.mocked(search).mockResolvedValueOnce('sample-skill')

    await install()

    const installed = await fs.readdir(path.join(tmpDir, 'sample-skill'))
    expect(installed).toContain('SKILL.md')
  })

  it('should report when all skills are already installed', async () => {
    vi.spyOn(registryModule, 'getAllSkills').mockResolvedValue([ sampleSkill ])
    vi.spyOn(skillMetaModule, 'readSkillMeta').mockResolvedValue({
      name: 'sample-skill',
      version: '1.2.0',
      installedAt: '2026-01-01T00:00:00.000Z',
      sourceHashes: {},
    })

    const logSpy = vi.spyOn(console, 'log')
    await install()

    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('already installed'))
  })

  it('should skip when already installed and up to date', async () => {
    vi.spyOn(registryModule, 'getAllSkills').mockResolvedValue([ sampleSkill ])

    const skillDir = path.join(tmpDir, 'sample-skill')
    await fs.mkdir(skillDir, { recursive: true })
    await fs.writeFile(path.join(skillDir, '.skill-meta.json'), JSON.stringify({
      name: 'sample-skill',
      version: '1.2.0',
      installedAt: '2026-01-01T00:00:00.000Z',
      sourceHashes: {},
    }))

    const logSpy = vi.spyOn(console, 'log')
    await install('sample-skill')

    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('up to date'))
  })

  it('should refuse to overwrite an existing non-simp-managed directory', async () => {
    vi.spyOn(registryModule, 'getAllSkills').mockResolvedValue([ sampleSkill ])

    const skillDir = path.join(tmpDir, 'sample-skill')
    await fs.mkdir(skillDir, { recursive: true })
    await fs.writeFile(path.join(skillDir, 'SKILL.md'), 'hand-authored content')

    const errSpy = vi.spyOn(console, 'error')
    await install('sample-skill')

    expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('refusing to overwrite'))
    expect(process.exitCode).toBe(1)
    expect(await fs.readFile(path.join(skillDir, 'SKILL.md'), 'utf-8')).toBe('hand-authored content')
    expect(await fs.readdir(skillDir)).not.toContain('.skill-meta.json')
    process.exitCode = undefined
  })

  it('should clean up the target directory when post-copy steps fail', async () => {
    vi.spyOn(registryModule, 'getAllSkills').mockResolvedValue([ sampleSkill ])
    vi.spyOn(skillMetaModule, 'writeSkillMeta').mockRejectedValue(new Error('disk full'))

    await expect(install('sample-skill')).rejects.toThrow('disk full')

    const targetDir = path.join(tmpDir, 'sample-skill')
    await expect(fs.stat(targetDir)).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('should skip when local copy has been modified', async () => {
    vi.spyOn(registryModule, 'getAllSkills').mockResolvedValue([ sampleSkill ])

    const skillDir = path.join(tmpDir, 'sample-skill')
    await fs.mkdir(skillDir, { recursive: true })
    await fs.writeFile(path.join(skillDir, 'SKILL.md'), 'modified content')
    await fs.writeFile(path.join(skillDir, '.skill-meta.json'), JSON.stringify({
      name: 'sample-skill',
      version: '1.0.0',
      installedAt: '2026-01-01T00:00:00.000Z',
      sourceHashes: { 'SKILL.md': 'sha256:stale-hash-that-wont-match' },
    }))

    const logSpy = vi.spyOn(console, 'log')
    await install('sample-skill')

    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('modified'))
  })
})
