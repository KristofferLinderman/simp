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
import { action as uninstall } from '../../../lib/commands/uninstall.js'
import * as configModule from '../../../lib/utils/config.js'

async function writeInstalledSkill (installPath: string, name: string): Promise<string> {
  const skillDir = path.join(installPath, name)
  await fs.mkdir(skillDir, { recursive: true })
  await fs.writeFile(path.join(skillDir, 'SKILL.md'), 'test')
  await fs.writeFile(
    path.join(skillDir, '.skill-meta.json'),
    JSON.stringify({
      name,
      version: '1.0.0',
      installedAt: new Date().toISOString(),
      sourceHashes: {},
    })
  )
  return skillDir
}

describe('uninstall command', () => {
  let tmpDir: string

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'simp-uninstall-test-'))
    vi.spyOn(configModule, 'getInstallPath').mockResolvedValue(tmpDir)
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(confirm).mockResolvedValue(true)
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await fs.rm(tmpDir, { recursive: true, force: true })
  })

  it('should remove a simp-managed skill', async () => {
    const skillDir = await writeInstalledSkill(tmpDir, 'test-skill')

    await uninstall('test-skill')

    await expect(fs.stat(skillDir)).rejects.toThrow()
  })

  it('should refuse to remove a directory not managed by simp', async () => {
    const unmanagedDir = path.join(tmpDir, 'manual-skill')
    await fs.mkdir(unmanagedDir, { recursive: true })
    await fs.writeFile(path.join(unmanagedDir, 'SKILL.md'), 'test')

    await uninstall('manual-skill')

    expect(process.exitCode).toBe(1)
    await expect(fs.stat(unmanagedDir)).resolves.toBeDefined()
    process.exitCode = undefined
  })

  it('should exit when no simp-managed skills exist', async () => {
    await uninstall('nonexistent')
    expect(process.exitCode).toBe(1)
    process.exitCode = undefined
  })

  it('should leave the skill in place when confirmation is declined', async () => {
    const skillDir = await writeInstalledSkill(tmpDir, 'test-skill')
    vi.mocked(confirm).mockResolvedValue(false)

    await uninstall('test-skill')

    await expect(fs.stat(skillDir)).resolves.toBeDefined()
  })
})
