import { error, info } from './format.js'
import { suggestSimilar } from './fuzzy.js'

/**
 * Non-interactive error reporter for validation of fixed sets (e.g., bump
 * levels, config keys). For skill-name resolution with interactive
 * "did you mean" prompts, use `pickSkill` / `pickRegistrySkill` instead.
 */
export interface NotFoundOptions {
  label: string
  input: string
  candidates: string[]
  context?: string
}

export function reportNotFound (options: NotFoundOptions): void {
  const { label, input, candidates, context } = options
  const suffix = context ? ` ${context}` : ''
  error(`${label} "${input}" not found${suffix}.`)

  const suggestions = suggestSimilar(input, candidates)
  if (suggestions.length > 0) {
    info(`Did you mean: ${suggestions.join(', ')}?`)
  }

  process.exitCode = 1
}
