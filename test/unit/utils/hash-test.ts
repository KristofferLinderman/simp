import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'

import { hashFile, hashDirectory, verifyHashes } from '../../../lib/utils/hash.js'

describe('hash', () => {
  let tmpDir: string

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'simp-hash-test-'))
  })

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true })
  })

  describe('hashFile', () => {
    it('should return a sha256 hash string', async () => {
      const filePath = path.join(tmpDir, 'test.txt')
      await fs.writeFile(filePath, 'hello world')

      const hash = await hashFile(filePath)
      expect(hash).toMatch(/^sha256:[a-f0-9]{64}$/)
    })

    it('should return the same hash for the same content', async () => {
      const file1 = path.join(tmpDir, 'a.txt')
      const file2 = path.join(tmpDir, 'b.txt')
      await fs.writeFile(file1, 'same content')
      await fs.writeFile(file2, 'same content')

      expect(await hashFile(file1)).toBe(await hashFile(file2))
    })

    it('should return different hashes for different content', async () => {
      const file1 = path.join(tmpDir, 'a.txt')
      const file2 = path.join(tmpDir, 'b.txt')
      await fs.writeFile(file1, 'content a')
      await fs.writeFile(file2, 'content b')

      expect(await hashFile(file1)).not.toBe(await hashFile(file2))
    })
  })

  describe('hashDirectory', () => {
    it('should hash all files in a directory', async () => {
      await fs.writeFile(path.join(tmpDir, 'a.txt'), 'aaa')
      await fs.writeFile(path.join(tmpDir, 'b.txt'), 'bbb')

      const hashes = await hashDirectory(tmpDir)
      expect(Object.keys(hashes)).toHaveLength(2)
      expect(hashes['a.txt']).toMatch(/^sha256:/)
      expect(hashes['b.txt']).toMatch(/^sha256:/)
    })

    it('should exclude specified files', async () => {
      await fs.writeFile(path.join(tmpDir, 'a.txt'), 'aaa')
      await fs.writeFile(path.join(tmpDir, '.skill-meta.json'), '{}')

      const hashes = await hashDirectory(tmpDir)
      expect(Object.keys(hashes)).toHaveLength(1)
      expect(hashes['a.txt']).toBeDefined()
      expect(hashes['.skill-meta.json']).toBeUndefined()
    })

    it('should handle nested directories with correct relative paths', async () => {
      await fs.mkdir(path.join(tmpDir, 'sub'), { recursive: true })
      await fs.writeFile(path.join(tmpDir, 'top.txt'), 'top')
      await fs.writeFile(path.join(tmpDir, 'sub', 'nested.txt'), 'nested')

      const hashes = await hashDirectory(tmpDir)
      expect(Object.keys(hashes)).toHaveLength(2)
      expect(hashes['top.txt']).toMatch(/^sha256:/)
      expect(hashes[path.join('sub', 'nested.txt')]).toMatch(/^sha256:/)

      // Verify the nested file is actually hashable at the resolved path
      const nestedHash = await hashFile(path.join(tmpDir, 'sub', 'nested.txt'))
      expect(hashes[path.join('sub', 'nested.txt')]).toBe(nestedHash)
    })
  })

  describe('verifyHashes', () => {
    it('should report no modification when files are unchanged', async () => {
      await fs.writeFile(path.join(tmpDir, 'a.txt'), 'content')
      const originalHashes = await hashDirectory(tmpDir)

      const result = await verifyHashes(tmpDir, originalHashes)
      expect(result.modified).toBe(false)
      expect(result.changedFiles).toEqual([])
    })

    it('should detect modified files', async () => {
      await fs.writeFile(path.join(tmpDir, 'a.txt'), 'original')
      const originalHashes = await hashDirectory(tmpDir)

      await fs.writeFile(path.join(tmpDir, 'a.txt'), 'modified')

      const result = await verifyHashes(tmpDir, originalHashes)
      expect(result.modified).toBe(true)
      expect(result.changedFiles).toContain('a.txt')
    })

    it('should detect added files', async () => {
      await fs.writeFile(path.join(tmpDir, 'a.txt'), 'content')
      const originalHashes = await hashDirectory(tmpDir)

      await fs.writeFile(path.join(tmpDir, 'b.txt'), 'new file')

      const result = await verifyHashes(tmpDir, originalHashes)
      expect(result.modified).toBe(true)
      expect(result.changedFiles).toContain('b.txt')
    })

    it('should detect deleted files', async () => {
      await fs.writeFile(path.join(tmpDir, 'a.txt'), 'content')
      await fs.writeFile(path.join(tmpDir, 'b.txt'), 'content')
      const originalHashes = await hashDirectory(tmpDir)

      await fs.rm(path.join(tmpDir, 'b.txt'))

      const result = await verifyHashes(tmpDir, originalHashes)
      expect(result.modified).toBe(true)
      expect(result.changedFiles).toContain('b.txt')
    })
  })
})
