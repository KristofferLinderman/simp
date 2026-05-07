import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'

import { validateManifest, readManifest, writeManifest } from '../../../lib/utils/manifest.js'
import type { Manifest } from '../../../lib/utils/manifest.js'

describe('manifest', () => {
  describe('validateManifest', () => {
    const validManifest = {
      name: 'test-skill',
      version: '1.0.0',
      author: 'Test',
      category: 'Testing',
      description: 'A test skill',
      entrypoint: 'SKILL.md',
    }

    it('should accept a valid manifest', () => {
      expect(validateManifest(validManifest)).toBe(true)
    })

    it('should reject null', () => {
      expect(validateManifest(null)).toBe(false)
    })

    it('should reject non-objects', () => {
      expect(validateManifest('string')).toBe(false)
    })

    it('should reject missing fields', () => {
      const { name: _, ...incomplete } = validManifest
      expect(validateManifest(incomplete)).toBe(false)
    })

    it('should reject empty string fields', () => {
      expect(validateManifest({ ...validManifest, name: '' })).toBe(false)
    })

    it('should reject invalid semver', () => {
      expect(validateManifest({ ...validManifest, version: 'not-semver' })).toBe(false)
    })

    it('should accept valid semver variations', () => {
      expect(validateManifest({ ...validManifest, version: '0.0.1' })).toBe(true)
      expect(validateManifest({ ...validManifest, version: '10.20.30' })).toBe(true)
    })
  })

  describe('readManifest / writeManifest', () => {
    let tmpDir: string

    beforeEach(async () => {
      tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'simp-manifest-test-'))
    })

    afterEach(async () => {
      await fs.rm(tmpDir, { recursive: true, force: true })
    })

    it('should roundtrip a manifest', async () => {
      const manifest: Manifest = {
        name: 'test-skill',
        version: '1.0.0',
        author: 'Test',
        category: 'Testing',
        description: 'A test skill',
        entrypoint: 'SKILL.md',
      }

      await writeManifest(tmpDir, manifest)
      const read = await readManifest(tmpDir)
      expect(read).toEqual(manifest)
    })

    it('should throw on invalid manifest', async () => {
      await fs.writeFile(
        path.join(tmpDir, 'manifest.json'),
        JSON.stringify({ name: 'incomplete' })
      )

      await expect(readManifest(tmpDir)).rejects.toThrow('Invalid manifest.json')
    })

    it('should throw on missing manifest', async () => {
      await expect(readManifest(tmpDir)).rejects.toThrow()
    })
  })
})
