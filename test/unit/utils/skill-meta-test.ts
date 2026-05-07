import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'

import { readSkillMeta, writeSkillMeta } from '../../../lib/utils/skill-meta.js'
import type { SkillMeta } from '../../../lib/utils/skill-meta.js'

describe('skill-meta', () => {
  let tmpDir: string

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'simp-meta-test-'))
  })

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true })
  })

  it('should return null when no meta file exists', async () => {
    const meta = await readSkillMeta(tmpDir)
    expect(meta).toBeNull()
  })

  it('should roundtrip meta data', async () => {
    const meta: SkillMeta = {
      name: 'test-skill',
      version: '1.0.0',
      installedAt: '2026-04-11T14:00:00.000Z',
      sourceHashes: {
        'SKILL.md': 'sha256:abc123',
      },
    }

    await writeSkillMeta(tmpDir, meta)
    const read = await readSkillMeta(tmpDir)
    expect(read).toEqual(meta)
  })

  it('should return null for malformed meta files', async () => {
    await fs.writeFile(
      path.join(tmpDir, '.skill-meta.json'),
      JSON.stringify({ name: 123, version: '1.0.0' })
    )
    expect(await readSkillMeta(tmpDir)).toBeNull()
  })

  it('should return null for non-object JSON', async () => {
    await fs.writeFile(
      path.join(tmpDir, '.skill-meta.json'),
      JSON.stringify('just a string')
    )
    expect(await readSkillMeta(tmpDir)).toBeNull()
  })

  it('should return null when sourceHashes contains non-string values', async () => {
    await fs.writeFile(
      path.join(tmpDir, '.skill-meta.json'),
      JSON.stringify({
        name: 'test',
        version: '1.0.0',
        installedAt: '2026-01-01T00:00:00.000Z',
        sourceHashes: { 'SKILL.md': 123 },
      })
    )
    expect(await readSkillMeta(tmpDir)).toBeNull()
  })
})
