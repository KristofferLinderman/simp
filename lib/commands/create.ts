import fs from 'node:fs/promises'
import path from 'node:path'
import { confirm, input, select } from '@inquirer/prompts'

import {
  type Manifest,
  assertValidSkillName,
  getGitUserName,
  getRegistryPath,
  promptForCategory,
  resolveInsideRegistry,
  skillExists,
  success,
  warn,
  warnIfDivergentRegistry,
  writeManifest,
} from '../utils/index.js'
import { openSkillForEditing } from './edit.js'

export const description = 'Scaffold a new skill directory in the Registry'

export const helpText = `
Prompts for the skill name and metadata, then creates registry/<name>/ with
a boilerplate SKILL.md and a manifest.json. Interactive prompts:
  - Skill name (must be unique in the Registry)
  - Author (defaults to \`git config user.name\`)
  - Category (pick an existing one or add new)
  - Description (one-liner, becomes SKILL.md frontmatter too)
  - Invocability: agent + user, agent only, or user only

After scaffolding, you'll be offered to open the skill for editing so you
can write SKILL.md right away.

The skill version starts at 1.0.0. Use \`simp bump\` to increment it later.
After creation, commit the new directory to the repo so teammates can
install it.

Example:
  $ simp create
`

type Invocability = 'both' | 'agent-only' | 'user-only'

async function validateSkillNameInput (raw: string): Promise<string | null> {
  if (raw === '') return 'Skill name cannot be empty.'
  try {
    assertValidSkillName(raw)
  } catch (err) {
    return (err as Error).message
  }
  if (await skillExists(raw)) {
    return `Skill "${raw}" already exists in the registry.`
  }
  return null
}

async function promptForSkillName (): Promise<string> {
  const raw = (await input({ message: 'Skill name:' })).trim()
  const err = await validateSkillNameInput(raw)
  if (err) {
    warn(err)
    return promptForSkillName()
  }
  return raw
}

function buildSkillFile (skillDescription: string, invocability: Invocability): string {
  const frontmatterLines = [ `description: ${JSON.stringify(skillDescription)}` ]
  if (invocability === 'agent-only') frontmatterLines.push('user-invocable: false')
  if (invocability === 'user-only') frontmatterLines.push('disable-model-invocation: true')

  return `---
${frontmatterLines.join('\n')}
---

## Instructions

Describe what this skill does and how it should behave.
`
}

export async function action (): Promise<void> {
  warnIfDivergentRegistry()
  const registryPath = getRegistryPath()

  const name = await promptForSkillName()
  const defaultAuthor = getGitUserName()

  const author = await input({
    message: 'Author:',
    default: defaultAuthor || undefined,
  })

  const category = await promptForCategory()

  const skillDescription = await input({
    message: 'Description (one-liner):',
  })

  const invocability = await select<Invocability>({
    message: 'Who can invoke this skill?',
    default: 'both',
    choices: [
      {
        name: 'Agent and user (default)',
        value: 'both',
        description: 'Claude auto-invokes when relevant, and users can run /skill-name.',
      },
      {
        name: 'Agent only',
        value: 'agent-only',
        description: 'Claude auto-invokes but the skill is hidden from the / menu.',
      },
      {
        name: 'User only',
        value: 'user-only',
        description: 'Users must invoke /skill-name explicitly; Claude will not auto-run it.',
      },
    ],
  })

  const skillDir = resolveInsideRegistry(registryPath, name)
  await fs.mkdir(skillDir, { recursive: true })

  const manifest: Manifest = {
    name,
    version: '1.0.0',
    author,
    category,
    description: skillDescription,
    entrypoint: 'SKILL.md',
  }

  await writeManifest(skillDir, manifest)
  await fs.writeFile(
    path.join(skillDir, 'SKILL.md'),
    buildSkillFile(skillDescription, invocability),
    'utf-8'
  )

  success(`Created skill "${name}" at ${skillDir}`)

  const shouldEdit = await confirm({
    message: 'Open the skill for editing now?',
    default: true,
  })
  if (shouldEdit) {
    await openSkillForEditing(skillDir)
  }
}
