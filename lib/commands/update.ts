import fs from 'node:fs/promises'
import path from 'node:path'

import type { Dirent } from 'node:fs'
import {
  type SkillInfo,
  type SkillMeta,
  compareVersions,
  copySkillToTarget,
  getAllSkills,
  getInstallPath,
  hashDirectory,
  info,
  readSkillMeta,
  success,
  verifyHashes,
  warn,
  writeSkillMeta,
} from '../utils/index.js'

export const description = 'Sync all installed skills with the latest Registry versions'

export const helpText = `
Scans your install path for every installed skill and updates any that are
behind the Registry version.

Locally-modified skills are skipped (detected via SHA-256 hashes stored in
.skill-meta.json at install time). Modified skills are listed so you can
review them. To force an update, \`simp uninstall <name>\` first, then
\`simp install <name>\`.

Example:
  $ simp update
`

type OutdatedSkill = {
  skillDir: string
  meta: SkillMeta
  registrySkill: SkillInfo
}

type ScanResult =
  | { kind: 'missing' }
  | { kind: 'scanned', outdated: OutdatedSkill[] }

async function readInstallDir (installPath: string): Promise<Dirent[] | null> {
  try {
    return await fs.readdir(installPath, { withFileTypes: true })
  } catch (err) {
    if (err instanceof Error && 'code' in err && err.code === 'ENOENT') return null
    throw err
  }
}

async function findOutdatedSkills (installPath: string): Promise<ScanResult> {
  const entries = await readInstallDir(installPath)
  if (entries === null) return { kind: 'missing' }

  const directories = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(installPath, entry.name))

  const allSkills = await getAllSkills()
  const skillsByName = new Map(allSkills.map((s) => [ s.manifest.name, s ]))

  const candidates = await Promise.all(
    directories.map(async (skillDir) => {
      const meta = await readSkillMeta(skillDir)
      if (!meta) return null
      const registrySkill = skillsByName.get(meta.name)
      if (!registrySkill) return null
      if (compareVersions(meta.version, registrySkill.manifest.version) !== 'outdated') return null
      return { skillDir, meta, registrySkill }
    })
  )

  return {
    kind: 'scanned',
    outdated: candidates.filter((c): c is OutdatedSkill => c !== null),
  }
}

type UpdateResult = { updated: boolean, meta: SkillMeta, changedFiles: string[] }

async function tryUpdateSkill (outdated: OutdatedSkill): Promise<UpdateResult> {
  const { skillDir, meta, registrySkill } = outdated
  const { modified, changedFiles } = await verifyHashes(skillDir, meta.sourceHashes)
  if (modified) return { updated: false, meta, changedFiles }

  await copySkillToTarget(registrySkill.dir, skillDir)
  const sourceHashes = await hashDirectory(skillDir)
  await writeSkillMeta(skillDir, {
    name: meta.name,
    version: registrySkill.manifest.version,
    installedAt: new Date().toISOString(),
    sourceHashes,
  })
  return { updated: true, meta, changedFiles: [] }
}

export async function action (): Promise<void> {
  const installPath = await getInstallPath()
  const scan = await findOutdatedSkills(installPath)

  if (scan.kind === 'missing') {
    info('No installed skills found.')
    return
  }

  if (scan.outdated.length === 0) {
    info('All installed skills are up to date.')
    return
  }

  const results = await Promise.all(scan.outdated.map(tryUpdateSkill))
  const updatedCount = results.filter((r) => r.updated).length
  const skipped = results.filter((r) => !r.updated)

  if (updatedCount > 0) {
    success(`Updated ${updatedCount} skill${updatedCount > 1 ? 's' : ''}.`)
  }

  if (skipped.length > 0) {
    warn(`Skipped ${skipped.length} locally modified skill${skipped.length > 1 ? 's' : ''}:`)
    for (const { meta, changedFiles } of skipped) {
      warn(`  - ${meta.name} (changed: ${changedFiles.join(', ')})`)
    }
    warn('To force update, uninstall the skill first with `simp uninstall`.')
  }
}
