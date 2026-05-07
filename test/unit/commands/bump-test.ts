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

import { select } from '@inquirer/prompts'
import { action as bump } from '../../../lib/commands/bump.js'
import * as registryModule from '../../../lib/utils/registry.js'

const skillManifest = {
  name: 'test-skill',
  version: '1.0.0',
  author: 'Test',
  category: 'Testing',
  description: 'test',
  entrypoint: 'SKILL.md',
}

describe('bump command', () => {
  let tmpDir: string

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'simp-bump-test-'))
    vi.spyOn(registryModule, 'getAllSkills').mockResolvedValue([
      { manifest: skillManifest, dir: tmpDir },
    ])
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await fs.rm(tmpDir, { recursive: true, force: true })
  })

  it('should bump patch version', async () => {
    await fs.writeFile(path.join(tmpDir, 'manifest.json'), JSON.stringify(skillManifest))

    await bump('test-skill', 'patch')

    const updated = JSON.parse(await fs.readFile(path.join(tmpDir, 'manifest.json'), 'utf-8'))
    expect(updated.version).toBe('1.0.1')
  })

  it('should bump minor version', async () => {
    await fs.writeFile(path.join(tmpDir, 'manifest.json'), JSON.stringify(skillManifest))

    await bump('test-skill', 'minor')

    const updated = JSON.parse(await fs.readFile(path.join(tmpDir, 'manifest.json'), 'utf-8'))
    expect(updated.version).toBe('1.1.0')
  })

  it('should cancel when user declines did-you-mean suggestion', async () => {
    vi.mocked(select).mockResolvedValueOnce(null)

    await bump('testing-skil', 'patch')

    expect(process.exitCode).toBe(1)
    process.exitCode = undefined
  })

  it('should error for invalid bump level', async () => {
    await bump('test-skill', 'invalid')
    expect(process.exitCode).toBe(1)
    process.exitCode = undefined
  })
})
