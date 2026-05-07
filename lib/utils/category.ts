import { confirm, input, select } from '@inquirer/prompts'

import { info, warn } from './format.js'
import { suggestSimilar } from './fuzzy.js'
import { getCategories } from './registry.js'

async function promptNewCategoryName (): Promise<string> {
  const raw = (await input({ message: 'New category name:' })).trim()
  if (raw !== '') return raw
  warn('Category cannot be empty.')
  return promptNewCategoryName()
}

async function askForNewCategory (existing: string[]): Promise<string> {
  const raw = await promptNewCategoryName()

  const exactMatch = existing.find((c) => c.toLowerCase() === raw.toLowerCase())
  if (exactMatch) {
    info(`"${exactMatch}" already exists — using existing spelling.`)
    return exactMatch
  }

  const threshold = Math.max(2, Math.floor(raw.length * 0.3))
  const [ similar ] = suggestSimilar(raw, existing, { maxSuggestions: 1, threshold })
  if (similar) {
    const useExisting = await confirm({
      message: `"${similar}" already exists. Use it instead of creating "${raw}"?`,
      default: true,
    })
    if (useExisting) return similar
  }

  return raw
}

export async function promptForCategory (): Promise<string> {
  const existingCategories = await getCategories()

  if (existingCategories.length === 0) {
    info('No categories exist yet — you\'re creating the first one.')
    return askForNewCategory(existingCategories)
  }

  const choice = await select({
    message: 'Category:',
    choices: [
      ...existingCategories.map((c) => ({ name: c, value: c })),
      { name: '+ New category', value: '__new__' },
    ],
    loop: true,
    pageSize: 15,
  })

  if (choice !== '__new__') return choice

  return askForNewCategory(existingCategories)
}
