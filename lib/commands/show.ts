/* eslint-disable no-console */
import fs from 'node:fs/promises'
import path from 'node:path'
import chalk from 'chalk'

import { error, pickRegistrySkill } from '../utils/index.js'

export const description = "Display a skill's metadata and content"

export const helpText = `
Prints the skill's metadata (name, version, author, category, description)
followed by the full SKILL.md content. Useful for previewing a skill
before installing it.

If run without a name, you will be shown a searchable picker of Registry
skills.

Examples:
  $ simp show
  $ simp show fix-ts-errors
`

const SEPARATOR_WIDTH = 60

export async function action (name?: string): Promise<void> {
  const skill = await pickRegistrySkill({
    input: name,
    pickMessage: 'Pick a skill to show:',
  })
  if (!skill) return

  const { manifest, dir } = skill
  const entrypointPath = path.join(dir, manifest.entrypoint)

  let content: string
  try {
    content = await fs.readFile(entrypointPath, 'utf-8')
  } catch {
    error(`Could not read ${manifest.entrypoint} in ${dir}`)
    process.exitCode = 1
    return
  }

  console.log(chalk.bold(`${manifest.name} v${manifest.version}`))
  console.log(`${chalk.dim('Author:')}      ${manifest.author}`)
  console.log(`${chalk.dim('Category:')}    ${manifest.category}`)
  console.log(`${chalk.dim('Description:')} ${manifest.description}`)
  console.log()
  console.log(chalk.dim('─'.repeat(SEPARATOR_WIDTH)))
  console.log()
  console.log(content)
}
