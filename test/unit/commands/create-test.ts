import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@inquirer/prompts', () => ({
  input: vi.fn(),
  select: vi.fn(),
  confirm: vi.fn(),
  search: vi.fn(),
}))

import { confirm, input, select } from '@inquirer/prompts'
import { action as create } from '../../../lib/commands/create.js'
import * as registryModule from '../../../lib/utils/registry.js'
import * as pathsModule from '../../../lib/utils/paths.js'
import * as gitModule from '../../../lib/utils/git.js'

describe('create command', () => {
  let tmpDir: string

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'simp-create-test-'))
    vi.spyOn(pathsModule, 'getRegistryPath').mockReturnValue(tmpDir)
    vi.spyOn(registryModule, 'skillExists').mockResolvedValue(false)
    vi.spyOn(registryModule, 'getCategories').mockResolvedValue([])
    vi.spyOn(gitModule, 'getGitUserName').mockReturnValue('Git User')
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await fs.rm(tmpDir, { recursive: true, force: true })
  })

  it('should scaffold a new skill directory with default (both) invocability', async () => {
    vi.mocked(input)
      .mockResolvedValueOnce('new-skill')          // skill name
      .mockResolvedValueOnce('Test Author')        // author
      .mockResolvedValueOnce('Testing')            // new category
      .mockResolvedValueOnce('A new test skill')   // description
    vi.mocked(select).mockResolvedValueOnce('both') // invocability
    vi.mocked(confirm).mockResolvedValueOnce(false) // decline "open for editing"

    await create()

    const skillDir = path.join(tmpDir, 'new-skill')
    const files = await fs.readdir(skillDir)
    expect(files).toContain('manifest.json')
    expect(files).toContain('SKILL.md')

    const manifest = JSON.parse(
      await fs.readFile(path.join(skillDir, 'manifest.json'), 'utf-8')
    )
    expect(manifest.name).toBe('new-skill')
    expect(manifest.version).toBe('1.0.0')

    const skillMd = await fs.readFile(path.join(skillDir, 'SKILL.md'), 'utf-8')
    expect(skillMd).toContain('description:')
    expect(skillMd).toContain('A new test skill')
    expect(skillMd).not.toContain('user-invocable')
    expect(skillMd).not.toContain('disable-model-invocation')
  })

  it('should write user-invocable: false for agent-only skills', async () => {
    vi.mocked(input)
      .mockResolvedValueOnce('agent-skill')
      .mockResolvedValueOnce('Test Author')
      .mockResolvedValueOnce('Testing')
      .mockResolvedValueOnce('Runs automatically')
    vi.mocked(select).mockResolvedValueOnce('agent-only')
    vi.mocked(confirm).mockResolvedValueOnce(false)

    await create()

    const skillMd = await fs.readFile(path.join(tmpDir, 'agent-skill', 'SKILL.md'), 'utf-8')
    expect(skillMd).toContain('user-invocable: false')
  })

  it('should write disable-model-invocation: true for user-only skills', async () => {
    vi.mocked(input)
      .mockResolvedValueOnce('manual-skill')
      .mockResolvedValueOnce('Test Author')
      .mockResolvedValueOnce('Testing')
      .mockResolvedValueOnce('Run on demand')
    vi.mocked(select).mockResolvedValueOnce('user-only')
    vi.mocked(confirm).mockResolvedValueOnce(false)

    await create()

    const skillMd = await fs.readFile(path.join(tmpDir, 'manual-skill', 'SKILL.md'), 'utf-8')
    expect(skillMd).toContain('disable-model-invocation: true')
  })

  it('should re-prompt when user enters a duplicate name', async () => {
    vi.spyOn(registryModule, 'skillExists')
      .mockResolvedValueOnce(true)   // first input — duplicate
      .mockResolvedValue(false)      // second input — unique

    vi.mocked(input)
      .mockResolvedValueOnce('existing-skill')
      .mockResolvedValueOnce('fresh-skill')
      .mockResolvedValueOnce('Test Author')
      .mockResolvedValueOnce('Testing')
      .mockResolvedValueOnce('desc')
    vi.mocked(select).mockResolvedValueOnce('both')
    vi.mocked(confirm).mockResolvedValueOnce(false)

    await create()

    const skillDir = path.join(tmpDir, 'fresh-skill')
    const files = await fs.readdir(skillDir)
    expect(files).toContain('manifest.json')
  })
})
