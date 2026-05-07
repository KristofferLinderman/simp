import fs from 'node:fs/promises'
import path from 'node:path'
import { input, search } from '@inquirer/prompts'

import {
  type Manifest,
  copySkillToTarget,
  error,
  fuzzyFilter,
  getAllSkills,
  getGitUserName,
  getInstallPath,
  getRegistryPath,
  promptForCategory,
  resolveInsideRegistry,
  success,
  warn,
  warnIfDivergentRegistry,
  writeManifest,
} from '../utils/index.js'

export const description = 'Copy an existing skill from your install path into the Registry'

export const helpText = `
Useful for onboarding skills that were written before SIMP existed or were
authored ad-hoc in a personal skills directory.

Scans your configured install path (default: ~/.claude/skills/) for skill
directories, lists them interactively, and lets you pick one to import.
Skills already present in the Registry are shown but disabled.

The skill name defaults to the folder name. The entrypoint is auto-detected
by checking for SKILL.md, instructions.md, README.md, or the first .md file.
You will be prompted for any missing metadata (author, category, description).

Example:
  $ simp import
`

async function detectEntrypoint (dir: string): Promise<string> {
  const preferred = [ 'SKILL.md', 'instructions.md', 'README.md' ]

  const exists = await Promise.all(preferred.map(async (candidate) => {
    try {
      await fs.access(path.join(dir, candidate))
      return candidate
    } catch {
      return null
    }
  }))

  const found = exists.find((c): c is string => c !== null)
  if (found) return found

  const files = await fs.readdir(dir)
  const mdFile = files.find((f) => f.endsWith('.md'))
  if (mdFile) return mdFile
  warn('No .md file found in skill directory; defaulting entrypoint to SKILL.md — update the manifest if needed.')
  return 'SKILL.md'
}

export async function action (): Promise<void> {
  warnIfDivergentRegistry()
  const installPath = await getInstallPath()

  try {
    await fs.access(installPath)
  } catch {
    error(`Install path "${installPath}" does not exist.`)
    error('Configure it via `simp config set installPath <path>`.')
    process.exitCode = 1
    return
  }

  const entries = await fs.readdir(installPath, { withFileTypes: true })
  const skillDirs = entries.filter((e) => e.isDirectory()).map((e) => e.name)

  if (skillDirs.length === 0) {
    error(`No skills found in ${installPath}.`)
    process.exitCode = 1
    return
  }

  const registrySkills = await getAllSkills()
  const registryNames = new Set(registrySkills.map((s) => s.manifest.name))

  const choices = skillDirs.map((name) => {
    const alreadyImported = registryNames.has(name)
    return {
      name: alreadyImported ? `${name} (already in Registry)` : name,
      value: name,
      disabled: alreadyImported ? 'already imported' : false,
    }
  })

  const available = choices.filter((c) => !c.disabled)
  if (available.length === 0) {
    error('All skills in your install path are already in the Registry.')
    process.exitCode = 1
    return
  }

  const selectedDir = await search({
    message: 'Pick a skill to import (type to filter):',
    source: (term) => fuzzyFilter(term ?? '', choices, (c) => c.value),
    pageSize: 15,
  })

  const resolvedPath = path.join(installPath, selectedDir)

  const name = await input({
    message: 'Skill name:',
    default: selectedDir,
  })

  if (registryNames.has(name)) {
    error(`Skill "${name}" already exists in the Registry.`)
    process.exitCode = 1
    return
  }

  const registryPath = getRegistryPath()
  let targetDir: string
  try {
    targetDir = resolveInsideRegistry(registryPath, name)
  } catch (err) {
    error((err as Error).message)
    process.exitCode = 1
    return
  }

  const defaultAuthor = getGitUserName()

  const author = await input({
    message: 'Author:',
    default: defaultAuthor || undefined,
  })

  const category = await promptForCategory()

  const skillDescription = await input({
    message: 'Description (one-liner):',
  })

  const entrypoint = await detectEntrypoint(resolvedPath)

  await copySkillToTarget(resolvedPath, targetDir)

  const manifest: Manifest = {
    name,
    version: '1.0.0',
    author,
    category,
    description: skillDescription,
    entrypoint,
  }

  await writeManifest(targetDir, manifest)

  success(`Imported "${name}" from ${resolvedPath} to ${targetDir}`)
}
