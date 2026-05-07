import { search, select } from '@inquirer/prompts'

import { error } from './format.js'
import { fuzzyFilter, suggestSimilar } from './fuzzy.js'
import { getAllSkills } from './registry.js'
import type { SkillInfo } from './registry.js'

export interface PickSkillOptions {
  /** Name provided on the CLI, or undefined if the user omitted it */
  input: string | undefined
  /** Prompt message when the user did not provide a name */
  pickMessage: string
  /** Suffix used in error messages, e.g. "in the registry" */
  notFoundContext?: string
  /** All names the user can pick from */
  candidates: string[]
}

/**
 * Resolve a skill name, falling back to interactive prompts when useful.
 *
 * Behavior:
 * - No input → searchable picker of all candidates
 * - Input matches exactly → returns it unchanged
 * - Input has fuzzy matches → "did you mean" select with suggestions + cancel
 * - Input has no fuzzy matches → prints error and exits
 *
 * Returns null when the user cancels, when there are no candidates, or when
 * the input has no matches. In all failure paths `process.exitCode` is set.
 */
export async function pickSkill (options: PickSkillOptions): Promise<string | null> {
  const { input, pickMessage, notFoundContext, candidates } = options

  if (candidates.length === 0) {
    const suffix = notFoundContext ? ` ${notFoundContext}` : ''
    error(`No skills available${suffix}.`)
    process.exitCode = 1
    return null
  }

  if (input === undefined) {
    return search<string>({
      message: pickMessage,
      source: (term) => fuzzyFilter(term ?? '', candidates, (c) => c)
        .map((c) => ({ name: c, value: c })),
      pageSize: 15,
    })
  }

  if (candidates.includes(input)) return input

  const suggestions = suggestSimilar(input, candidates)
  const suffix = notFoundContext ? ` ${notFoundContext}` : ''

  if (suggestions.length === 0) {
    error(`"${input}" not found${suffix}.`)
    process.exitCode = 1
    return null
  }

  error(`"${input}" not found${suffix}.`)

  const picked = await select<string | null>({
    message: 'Did you mean:',
    choices: [
      ...suggestions.map((s) => ({ name: s, value: s as string | null })),
      { name: '(cancel)', value: null },
    ],
  })

  if (picked === null) {
    process.exitCode = 1
  }

  return picked
}

/**
 * Convenience wrapper: fetches all registry skills, runs `pickSkill`, and
 * returns the resolved `SkillInfo`. Used by commands that operate on a
 * registry skill (install, edit, bump, delete, show).
 */
export async function pickRegistrySkill (options: {
  input: string | undefined
  pickMessage: string
}): Promise<SkillInfo | null> {
  const allSkills = await getAllSkills()
  const picked = await pickSkill({
    input: options.input,
    pickMessage: options.pickMessage,
    notFoundContext: 'in the registry',
    candidates: allSkills.map((s) => s.manifest.name),
  })
  if (picked === null) return null
  return allSkills.find((s) => s.manifest.name === picked) ?? null
}
