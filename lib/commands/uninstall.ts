import fs from 'node:fs/promises'
import path from 'node:path'
import { confirm } from '@inquirer/prompts'

import {
  error,
  getInstallPath,
  info,
  pickSkill,
  readSkillMeta,
  success,
  warn,
} from '../utils/index.js'

export const description = 'Remove an installed skill from your local agent directory'

export const helpText = `
Removes the skill's directory from your install path. Does NOT affect the
Registry — the skill can be reinstalled later via \`simp install <name>\`.

Only lists and acts on skills that were installed via \`simp install\`
(identified by the hidden .skill-meta.json file). Skills you placed in
the install directory manually are left alone.

If run without a name, you will be shown a searchable picker of installed
skills.

Examples:
  $ simp uninstall
  $ simp uninstall fix-ts-errors
`

async function listSimpManagedSkills (installPath: string): Promise<string[]> {
  let entries
  try {
    entries = await fs.readdir(installPath, { withFileTypes: true })
  } catch {
    return []
  }

  const directories = entries.filter((e) => e.isDirectory())
  const managed = await Promise.all(directories.map(async (dir) => {
    const meta = await readSkillMeta(path.join(installPath, dir.name))
    return meta === null ? null : dir.name
  }))
  return managed.filter((n): n is string => n !== null)
}

export async function action (name?: string): Promise<void> {
  const installPath = await getInstallPath()
  const managedSkills = await listSimpManagedSkills(installPath)

  const picked = await pickSkill({
    input: name,
    pickMessage: 'Pick a skill to uninstall:',
    notFoundContext: 'among skills installed by simp',
    candidates: managedSkills,
  })
  if (picked === null) return

  const targetDir = path.join(installPath, picked)
  const meta = await readSkillMeta(targetDir)

  if (meta === null) {
    error(`"${picked}" was not installed by simp — refusing to delete it.`)
    error(`Remove the directory manually if intended: ${targetDir}`)
    process.exitCode = 1
    return
  }

  warn(`This will remove "${picked}" from ${targetDir}.`)
  const shouldUninstall = await confirm({
    message: 'Continue?',
    default: false,
  })
  if (!shouldUninstall) {
    info('Cancelled.')
    return
  }

  await fs.rm(targetDir, { recursive: true, force: true })
  success(`Uninstalled "${picked}" from ${targetDir}`)
}
