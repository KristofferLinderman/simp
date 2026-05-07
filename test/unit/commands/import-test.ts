import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

import { action as importSkill } from '../../../lib/commands/import.js'
import * as configModule from '../../../lib/utils/config.js'
import * as registryModule from '../../../lib/utils/registry.js'
import * as pathsModule from '../../../lib/utils/paths.js'
import * as gitModule from '../../../lib/utils/git.js'

vi.mock('@inquirer/prompts', () => ({
  input: vi.fn(),
  select: vi.fn(),
  search: vi.fn(),
}))

import { input, search, select } from '@inquirer/prompts'

describe('import command', () => {
  let tmpDir: string
  let installDir: string
  let registryDir: string

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'simp-import-test-'))
    installDir = path.join(tmpDir, 'install')
    registryDir = path.join(tmpDir, 'registry')
    await fs.mkdir(installDir, { recursive: true })
    await fs.mkdir(registryDir, { recursive: true })

    vi.spyOn(configModule, 'getInstallPath').mockResolvedValue(installDir)
    vi.spyOn(pathsModule, 'getRegistryPath').mockReturnValue(registryDir)
    vi.spyOn(registryModule, 'getAllSkills').mockResolvedValue([])
    vi.spyOn(registryModule, 'getCategories').mockResolvedValue([])
    vi.spyOn(gitModule, 'getGitUserName').mockReturnValue('Git User')
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await fs.rm(tmpDir, { recursive: true, force: true })
  })

  it('should import a selected skill from the install path', async () => {
    const sourceDir = path.join(installDir, 'existing-skill')
    await fs.mkdir(sourceDir, { recursive: true })
    await fs.writeFile(path.join(sourceDir, 'SKILL.md'), '# My Skill')
    await fs.writeFile(path.join(sourceDir, 'reference.md'), '# Reference')

    vi.mocked(search).mockResolvedValueOnce('existing-skill')
    vi.mocked(input)
      .mockResolvedValueOnce('imported-skill')
      .mockResolvedValueOnce('Test Author')
      .mockResolvedValueOnce('Testing')
      .mockResolvedValueOnce('An imported skill')

    await importSkill()

    const importedDir = path.join(registryDir, 'imported-skill')
    const files = await fs.readdir(importedDir)
    expect(files).toContain('SKILL.md')
    expect(files).toContain('reference.md')
    expect(files).toContain('manifest.json')

    const manifest = JSON.parse(
      await fs.readFile(path.join(importedDir, 'manifest.json'), 'utf-8')
    )
    expect(manifest.name).toBe('imported-skill')
    expect(manifest.version).toBe('1.0.0')
    expect(manifest.entrypoint).toBe('SKILL.md')
  })

  it('should error when install path is empty', async () => {
    await importSkill()
    expect(process.exitCode).toBe(1)
    process.exitCode = undefined
  })

  it('should error when all skills are already in the Registry', async () => {
    await fs.mkdir(path.join(installDir, 'existing'), { recursive: true })

    vi.spyOn(registryModule, 'getAllSkills').mockResolvedValue([
      {
        manifest: {
          name: 'existing',
          version: '1.0.0',
          author: 'Test',
          category: 'Testing',
          description: 'test',
          entrypoint: 'SKILL.md',
        },
        dir: '/fake',
      },
    ])

    await importSkill()
    expect(process.exitCode).toBe(1)
    process.exitCode = undefined
  })

  it('should error when install path does not exist', async () => {
    vi.spyOn(configModule, 'getInstallPath').mockResolvedValue('/nonexistent/path/simp-test')

    await importSkill()
    expect(process.exitCode).toBe(1)
    process.exitCode = undefined
  })
})
