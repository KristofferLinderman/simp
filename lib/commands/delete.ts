import fs from 'node:fs/promises'
import path from 'node:path'
import { confirm } from '@inquirer/prompts'

import {
  getInstallPath,
  info,
  pickRegistrySkill,
  readSkillMeta,
  success,
  warn,
  warnIfDivergentRegistry,
} from '../utils/index.js'

export const description = 'Delete a skill from the Registry (and uninstall locally if installed)'

export const helpText = `
Removes the skill directory from the Registry. If the skill is also
installed locally via simp (identified by its .skill-meta.json), the
local copy is uninstalled too.

Destructive — prompts for confirmation before anything is deleted.
Commit the change so teammates stop seeing the skill in \`simp list\`.

If run without a name, you will be shown a searchable picker of Registry
skills.

Examples:
  $ simp delete
  $ simp delete fix-ts-errors
`

export async function action (name?: string): Promise<void> {
  warnIfDivergentRegistry()

  const skill = await pickRegistrySkill({
    input: name,
    pickMessage: 'Pick a skill to delete:',
  })
  if (!skill) return

  const installPath = await getInstallPath()
  const localDir = path.join(installPath, skill.manifest.name)
  const localMeta = await readSkillMeta(localDir)
  const hasLocalInstall = localMeta !== null

  warn(hasLocalInstall
    ? `This will delete "${skill.manifest.name}" from the registry AND uninstall the local copy.`
    : `This will delete "${skill.manifest.name}" from the registry.`)

  const shouldDelete = await confirm({
    message: 'Continue?',
    default: false,
  })
  if (!shouldDelete) {
    info('Cancelled.')
    return
  }

  await fs.rm(skill.dir, { recursive: true, force: true })
  success(`Deleted "${skill.manifest.name}" from the registry.`)

  if (hasLocalInstall) {
    await fs.rm(localDir, { recursive: true, force: true })
    success(`Uninstalled local copy from ${localDir}`)
  }
}
