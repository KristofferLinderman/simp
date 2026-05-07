import fs from 'node:fs/promises'
import type { Dirent } from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

export async function hashFile (filePath: string): Promise<string> {
  const content = await fs.readFile(filePath)
  const hash = crypto.createHash('sha256').update(content).digest('hex')
  return `sha256:${hash}`
}

export async function hashDirectory (
  dir: string,
  exclude: string[] = [ '.skill-meta.json' ]
): Promise<Record<string, string>> {
  const entries = await fs.readdir(dir, { recursive: true, withFileTypes: true })

  const relativePaths = entries
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const parent = entry.parentPath ?? (entry as Dirent & { path?: string }).path ?? dir
      return path.join(path.relative(dir, parent), entry.name)
    })
    .filter((relativePath) => !exclude.includes(relativePath))

  const hashedEntries = await Promise.all(
    relativePaths.map(async (relativePath) => ({
      relativePath,
      hash: await hashFile(path.join(dir, relativePath)),
    }))
  )

  return Object.fromEntries(hashedEntries.map(({ relativePath, hash }) => [ relativePath, hash ]))
}

export async function verifyHashes (
  dir: string,
  storedHashes: Record<string, string>
): Promise<{ modified: boolean, changedFiles: string[] }> {
  const currentHashes = await hashDirectory(dir)
  const allFiles = new Set([
    ...Object.keys(storedHashes),
    ...Object.keys(currentHashes),
  ])

  const changedFiles = [ ...allFiles ].filter((file) => storedHashes[file] !== currentHashes[file])

  return {
    modified: changedFiles.length > 0,
    changedFiles,
  }
}
