import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'

import { copySkillToTarget } from '../../../lib/utils/copy.js'

describe('copySkillToTarget', () => {
  let tmpDir: string
  let sourceDir: string
  let targetDir: string

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'simp-copy-test-'))
    sourceDir = path.join(tmpDir, 'source')
    targetDir = path.join(tmpDir, 'target')
    await fs.mkdir(sourceDir, { recursive: true })
  })

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true })
  })

  it('should copy files to the target directory', async () => {
    await fs.writeFile(path.join(sourceDir, 'SKILL.md'), 'content')

    await copySkillToTarget(sourceDir, targetDir)

    const content = await fs.readFile(path.join(targetDir, 'SKILL.md'), 'utf-8')
    expect(content).toBe('content')
  })

  it('should exclude manifest.json from the copy', async () => {
    await fs.writeFile(path.join(sourceDir, 'SKILL.md'), 'content')
    await fs.writeFile(path.join(sourceDir, 'manifest.json'), '{}')

    await copySkillToTarget(sourceDir, targetDir)

    const files = await fs.readdir(targetDir)
    expect(files).toContain('SKILL.md')
    expect(files).not.toContain('manifest.json')
  })

  it('should copy nested directories', async () => {
    await fs.mkdir(path.join(sourceDir, 'examples'), { recursive: true })
    await fs.writeFile(path.join(sourceDir, 'SKILL.md'), 'top')
    await fs.writeFile(path.join(sourceDir, 'examples', 'demo.md'), 'nested')

    await copySkillToTarget(sourceDir, targetDir)

    const nested = await fs.readFile(path.join(targetDir, 'examples', 'demo.md'), 'utf-8')
    expect(nested).toBe('nested')
  })

  it('should create the target directory if it does not exist', async () => {
    await fs.writeFile(path.join(sourceDir, 'SKILL.md'), 'content')
    const deepTarget = path.join(tmpDir, 'a', 'b', 'c')

    await copySkillToTarget(sourceDir, deepTarget)

    const content = await fs.readFile(path.join(deepTarget, 'SKILL.md'), 'utf-8')
    expect(content).toBe('content')
  })
})
