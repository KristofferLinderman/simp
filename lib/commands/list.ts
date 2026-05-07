/* eslint-disable no-console */
import { createSkillTable, getInstallPath, getSkillListEntries } from '../utils/index.js'

export const description = 'Show all Registry skills with install status'

export const helpText = `
Displays a table with every skill in the Registry alongside:
  - Name, Category, Author, Description, Version
  - Status: Installed / Outdated / Not installed

"Outdated" means the Registry version is newer than what's installed locally.
Use \`simp update\` to sync outdated skills.

Example:
  $ simp list
`

export async function action (): Promise<void> {
  const installPath = await getInstallPath()
  const entries = await getSkillListEntries(undefined, installPath)

  if (entries.length === 0) {
    console.log('No skills found in registry.')
    return
  }

  console.log(createSkillTable(entries))
}
