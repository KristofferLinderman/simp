import fs from 'node:fs/promises'
import path from 'node:path'

import {
  compareVersions,
  copySkillToTarget,
  error,
  getAllSkills,
  getInstallPath,
  hashDirectory,
  info,
  pickSkill,
  readSkillMeta,
  success,
  verifyHashes,
  warn,
  writeSkillMeta,
} from '../utils/index.js'

async function directoryHasContent (dir: string): Promise<boolean> {
  try {
    const entries = await fs.readdir(dir)
    return entries.length > 0
  } catch (err) {
    if (err instanceof Error && 'code' in err && err.code === 'ENOENT') return false
    throw err
  }
}

export const description = 'Install a skill from the Registry into your local agent directory'

export const helpText = `
Copies the skill's files (SKILL.md and any supporting files) from the Registry
into your install path (default: ~/.claude/skills/<name>/). The manifest.json
is not copied — instead a hidden .skill-meta.json is written to track the
installed version and file hashes.

If run without a name, you will be shown a searchable picker of Registry
skills that aren't already installed locally. If the name you typed
doesn't match but similar ones exist, you can pick one from a "did you
mean" prompt.

If the skill is already installed:
  - Same or newer local version: no-op
  - Older local version, unmodified: upgraded to Registry version
  - Older local version, manually edited: skipped with a warning

If a directory already exists at the target path but was not installed by
simp (no .skill-meta.json), the install is refused to avoid clobbering
hand-authored skills.

Examples:
  $ simp install
  $ simp install fix-ts-errors
`

export async function action (name?: string): Promise<void> {
  const allSkills = await getAllSkills()
  const installPath = await getInstallPath()

  let candidates = allSkills.map((s) => s.manifest.name)

  if (name === undefined) {
    const uninstalledNames = await Promise.all(allSkills.map(async (s) => {
      const meta = await readSkillMeta(path.join(installPath, s.manifest.name))
      return meta === null ? s.manifest.name : null
    }))
    candidates = uninstalledNames.filter((n): n is string => n !== null)

    if (candidates.length === 0) {
      info('All registry skills are already installed. Use `simp update` to sync outdated versions.')
      return
    }
  }

  const picked = await pickSkill({
    input: name,
    pickMessage: 'Pick a skill to install:',
    notFoundContext: 'in the registry',
    candidates,
  })
  if (picked === null) return

  const skill = allSkills.find((s) => s.manifest.name === picked)
  if (!skill) {
    error(`"${picked}" disappeared from the registry mid-install.`)
    process.exitCode = 1
    return
  }
  const targetDir = path.join(installPath, skill.manifest.name)
  const existingMeta = await readSkillMeta(targetDir)

  if (existingMeta) {
    const status = compareVersions(existingMeta.version, skill.manifest.version)

    if (status === 'up-to-date' || status === 'ahead') {
      info(`"${picked}" is already installed and up to date (v${existingMeta.version}).`)
      return
    }

    const { modified, changedFiles } = await verifyHashes(targetDir, existingMeta.sourceHashes)
    if (modified) {
      warn(`Skipping "${picked}" — local copy has been modified.`)
      warn(`Changed files: ${changedFiles.join(', ')}`)
      warn('To force update, uninstall the skill first with `simp uninstall`.')
      return
    }
  } else if (await directoryHasContent(targetDir)) {
    error(`"${targetDir}" already exists and was not installed by simp — refusing to overwrite.`)
    error('Remove the directory manually if you want simp to manage it.')
    process.exitCode = 1
    return
  }

  await copySkillToTarget(skill.dir, targetDir)

  try {
    const sourceHashes = await hashDirectory(targetDir)
    await writeSkillMeta(targetDir, {
      name: skill.manifest.name,
      version: skill.manifest.version,
      installedAt: new Date().toISOString(),
      sourceHashes,
    })
  } catch (err) {
    await fs.rm(targetDir, { recursive: true, force: true })
    throw err
  }

  success(`Installed "${picked}" v${skill.manifest.version} to ${targetDir}`)
}
