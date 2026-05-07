import { spawn } from 'node:child_process'
import path from 'node:path'

import { select } from '@inquirer/prompts'

import {
  detectInstalledEditors,
  error,
  getOsOpener,
  info,
  pickRegistrySkill,
  warnIfDivergentRegistry,
} from '../utils/index.js'

export const description = "Open a skill's Registry directory in your editor"

export const helpText = `
Launches the editor from $VISUAL or $EDITOR on the skill directory so you can
edit SKILL.md and any supporting files. If neither is set, prompts you to pick
from editors detected on your PATH (or to reveal the folder in your file
manager). Pass --manifest to edit the skill's metadata directly.

If run without a name, you will be shown a searchable picker of Registry
skills.

After editing, remember to \`simp bump <name>\` to signal a new version to
teammates.

Examples:
  $ simp edit
  $ simp edit fix-ts-errors
  $ simp edit fix-ts-errors --manifest
`

function runEditor (command: string, args: string[], target: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, [ ...args, target ], { stdio: 'inherit' })
    child.on('error', reject)
    child.on('exit', (code) => {
      if (code === 0 || code === null) resolve()
      else reject(new Error(`Editor exited with code ${code}`))
    })
  })
}

async function chooseFallbackEditor (): Promise<{ command: string, args: string[] } | null> {
  const editors = detectInstalledEditors()
  const opener = getOsOpener()

  const choices: { name: string, value: string, description?: string }[] = []
  for (const editor of editors) {
    choices.push({ name: editor, value: `editor:${editor}` })
  }
  if (opener) {
    choices.push({
      name: `Reveal in file manager (${opener})`,
      value: `opener:${opener}`,
      description: 'Open the containing folder using your OS default',
    })
  }
  choices.push({ name: 'Cancel', value: 'cancel' })

  const picked = await select({
    message: 'No $VISUAL or $EDITOR set. Pick how to open this skill:',
    choices,
    pageSize: choices.length,
  })

  if (picked === 'cancel') return null
  if (picked.startsWith('opener:')) {
    return { command: picked.slice('opener:'.length), args: [] }
  }
  return { command: picked.slice('editor:'.length), args: [] }
}

async function resolveEditor (): Promise<{ command: string, args: string[] } | null> {
  const envEditor = (process.env.VISUAL || process.env.EDITOR || '').trim()
  if (envEditor) {
    const [ command, ...args ] = envEditor.split(/\s+/)
    return { command, args }
  }
  return chooseFallbackEditor()
}

/** Opens a specific skill's directory for editing. Used by `create` as a follow-up step. */
export async function openSkillForEditing (skillDir: string): Promise<void> {
  try {
    const editor = await resolveEditor()
    if (!editor) return
    await runEditor(editor.command, editor.args, skillDir)
  } catch (err) {
    if (err instanceof Error && (err as NodeJS.ErrnoException).code === 'ENOENT') {
      error('Editor not found on PATH. Try setting $EDITOR (e.g. `export EDITOR=vim`).')
      info(`Skill files are at: ${skillDir}`)
    } else {
      error(`Failed to open editor: ${err instanceof Error ? err.message : 'Unknown error'}`)
    }
    process.exitCode = 1
  }
}

export async function action (
  name?: string,
  options: { manifest?: boolean } = {}
): Promise<void> {
  warnIfDivergentRegistry()

  const skill = await pickRegistrySkill({
    input: name,
    pickMessage: 'Pick a skill to edit:',
  })
  if (!skill) return

  const target = options.manifest
    ? path.join(skill.dir, 'manifest.json')
    : skill.dir

  await openSkillForEditing(target)
}
