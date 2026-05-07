import fs from 'node:fs/promises'
import path from 'node:path'

import { isValidSemver } from './version.js'

export interface Manifest {
  name: string
  version: string
  author: string
  category: string
  description: string
  entrypoint: string
}

const REQUIRED_FIELDS: (keyof Manifest)[] = [
  'name',
  'version',
  'author',
  'category',
  'description',
  'entrypoint',
]

export function validateManifest (data: unknown): data is Manifest {
  if (typeof data !== 'object' || data === null) {
    return false
  }

  const record = data as Record<string, unknown>

  for (const field of REQUIRED_FIELDS) {
    if (typeof record[field] !== 'string' || record[field] === '') {
      return false
    }
  }

  if (!isValidSemver(record.version as string)) {
    return false
  }

  return true
}

export async function readManifest (skillDir: string): Promise<Manifest> {
  const manifestPath = path.join(skillDir, 'manifest.json')
  const raw = await fs.readFile(manifestPath, 'utf-8')
  const parsed = JSON.parse(raw)

  if (!validateManifest(parsed)) {
    throw new Error(`Invalid manifest.json in ${skillDir}`)
  }

  return parsed
}

export async function writeManifest (skillDir: string, manifest: Manifest): Promise<void> {
  const manifestPath = path.join(skillDir, 'manifest.json')
  await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf-8')
}
