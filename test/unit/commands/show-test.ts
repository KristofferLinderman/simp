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

import { action as show } from '../../../lib/commands/show.js'
import * as registryModule from '../../../lib/utils/registry.js'

async function writeSkillDir (
  dir: string,
  name: string,
  content = '# Hello\n\nSkill content here.\n'
): Promise<string> {
  const skillDir = path.join(dir, name)
  await fs.mkdir(skillDir, { recursive: true })
  await fs.writeFile(path.join(skillDir, 'SKILL.md'), content)
  return skillDir
}

describe('show command', () => {
  let tmpDir: string
  let logSpy: ReturnType<typeof vi.spyOn>

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'simp-show-test-'))
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await fs.rm(tmpDir, { recursive: true, force: true })
  })

  it('should display metadata header and content', async () => {
    const skillDir = await writeSkillDir(tmpDir, 'my-skill', '# My Skill\n\nBody text.\n')

    vi.spyOn(registryModule, 'getAllSkills').mockResolvedValue([
      {
        manifest: {
          name: 'my-skill',
          version: '1.2.3',
          author: 'Jane',
          category: 'Testing',
          description: 'What it does',
          entrypoint: 'SKILL.md',
        },
        dir: skillDir,
      },
    ])

    await show('my-skill')

    const output = logSpy.mock.calls.map((call) => call[0]).join('\n')
    expect(output).toContain('my-skill')
    expect(output).toContain('1.2.3')
    expect(output).toContain('Jane')
    expect(output).toContain('Testing')
    expect(output).toContain('What it does')
    expect(output).toContain('# My Skill')
    expect(output).toContain('Body text.')
  })

  it('should error when entrypoint cannot be read', async () => {
    vi.spyOn(registryModule, 'getAllSkills').mockResolvedValue([
      {
        manifest: {
          name: 'broken-skill',
          version: '1.0.0',
          author: 'Jane',
          category: 'Testing',
          description: 'test',
          entrypoint: 'SKILL.md',
        },
        dir: path.join(tmpDir, 'nonexistent'),
      },
    ])

    await show('broken-skill')

    expect(process.exitCode).toBe(1)
    process.exitCode = undefined
  })
})
