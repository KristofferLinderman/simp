import fs from 'node:fs/promises'
import path from 'node:path'

export interface SkillMeta {
  name: string
  version: string
  installedAt: string
  sourceHashes: Record<string, string>
}

function isValidSkillMeta (data: unknown): data is SkillMeta {
  if (typeof data !== 'object' || data === null) return false
  const record = data as Record<string, unknown>

  if (typeof record.name !== 'string') return false
  if (typeof record.version !== 'string') return false
  if (typeof record.installedAt !== 'string') return false

  if (typeof record.sourceHashes !== 'object' || record.sourceHashes === null) return false
  for (const value of Object.values(record.sourceHashes)) {
    if (typeof value !== 'string') return false
  }

  return true
}

export async function readSkillMeta (skillDir: string): Promise<SkillMeta | null> {
  const metaPath = path.join(skillDir, '.skill-meta.json')
  try {
    const raw = await fs.readFile(metaPath, 'utf-8')
    const parsed = JSON.parse(raw)
    if (!isValidSkillMeta(parsed)) return null
    return parsed
  } catch {
    return null
  }
}

export async function writeSkillMeta (skillDir: string, meta: SkillMeta): Promise<void> {
  const metaPath = path.join(skillDir, '.skill-meta.json')
  await fs.writeFile(metaPath, `${JSON.stringify(meta, null, 2)}\n`, 'utf-8')
}
