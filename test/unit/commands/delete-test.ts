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

import { confirm } from '@inquirer/prompts'
import { action as deleteSkill } from '../../../lib/commands/delete.js'
import * as configModule from '../../../lib/utils/config.js'
import * as registryModule from '../../../lib/utils/registry.js'

async function writeSkill (dir: string, name: string): Promise<string> {
  const skillDir = path.join(dir, name)
  await fs.mkdir(skillDir, { recursive: true })
  await fs.writeFile(path.join(skillDir, 'SKILL.md'), 'test')
  return skillDir
}

async function writeSkillMetaFile (dir: string, name: string): Promise<void> {
  await fs.writeFile(
    path.join(dir, '.skill-meta.json'),
    JSON.stringify({
      name,
      version: '1.0.0',
      installedAt: new Date().toISOString(),
      sourceHashes: {},
    })
  )
}

describe('delete command', () => {
  let registryDir: string
  let installDir: string

  beforeEach(async () => {
    registryDir = await fs.mkdtemp(path.join(os.tmpdir(), 'simp-delete-reg-'))
    installDir = await fs.mkdtemp(path.join(os.tmpdir(), 'simp-delete-inst-'))
    vi.spyOn(configModule, 'getInstallPath').mockResolvedValue(installDir)
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await fs.rm(registryDir, { recursive: true, force: true })
    await fs.rm(installDir, { recursive: true, force: true })
  })

  it('should delete a registry-only skill after confirmation', async () => {
    const registrySkillDir = await writeSkill(registryDir, 'my-skill')

    vi.spyOn(registryModule, 'getAllSkills').mockResolvedValue([
      {
        manifest: {
          name: 'my-skill',
          version: '1.0.0',
          author: 'Test',
          category: 'Testing',
          description: 'test',
          entrypoint: 'SKILL.md',
        },
        dir: registrySkillDir,
      },
    ])
    vi.mocked(confirm).mockResolvedValueOnce(true)

    await deleteSkill('my-skill')

    await expect(fs.stat(registrySkillDir)).rejects.toThrow()
  })

  it('should also uninstall local copy when installed via simp', async () => {
    const registrySkillDir = await writeSkill(registryDir, 'my-skill')
    const localSkillDir = await writeSkill(installDir, 'my-skill')
    await writeSkillMetaFile(localSkillDir, 'my-skill')

    vi.spyOn(registryModule, 'getAllSkills').mockResolvedValue([
      {
        manifest: {
          name: 'my-skill',
          version: '1.0.0',
          author: 'Test',
          category: 'Testing',
          description: 'test',
          entrypoint: 'SKILL.md',
        },
        dir: registrySkillDir,
      },
    ])
    vi.mocked(confirm).mockResolvedValueOnce(true)

    await deleteSkill('my-skill')

    await expect(fs.stat(registrySkillDir)).rejects.toThrow()
    await expect(fs.stat(localSkillDir)).rejects.toThrow()
  })

  it('should cancel when user declines confirmation', async () => {
    const registrySkillDir = await writeSkill(registryDir, 'my-skill')

    vi.spyOn(registryModule, 'getAllSkills').mockResolvedValue([
      {
        manifest: {
          name: 'my-skill',
          version: '1.0.0',
          author: 'Test',
          category: 'Testing',
          description: 'test',
          entrypoint: 'SKILL.md',
        },
        dir: registrySkillDir,
      },
    ])
    vi.mocked(confirm).mockResolvedValueOnce(false)

    await deleteSkill('my-skill')

    await expect(fs.stat(registrySkillDir)).resolves.toBeDefined()
  })
})
