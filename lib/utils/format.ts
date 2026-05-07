/* eslint-disable no-console */
import chalk from 'chalk'
import Table from 'cli-table3'

import type { InstallStatus, SkillListEntry } from './registry.js'

function statusLabel (status: InstallStatus): string {
  switch (status) {
    case 'installed':
      return chalk.green('Installed')
    case 'outdated':
      return chalk.yellow('Outdated')
    case 'not-installed':
      return chalk.dim('Not installed')
    default:
      return status
  }
}

export function createSkillTable (skills: SkillListEntry[]): string {
  const terminalWidth = process.stdout.columns ?? 120
  const descriptionWidth = Math.max(20, Math.min(60, terminalWidth - 85))

  const table = new Table({
    head: [
      chalk.bold('Name'),
      chalk.bold('Category'),
      chalk.bold('Author'),
      chalk.bold('Description'),
      chalk.bold('Version'),
      chalk.bold('Status'),
    ],
    colWidths: [ null, null, null, descriptionWidth, null, null ],
    wordWrap: true,
    wrapOnWordBoundary: true,
    style: {
      head: [],
    },
  })

  for (const entry of skills) {
    const { manifest, status, installedVersion } = entry
    const versionDisplay = status === 'outdated'
      ? `${installedVersion} -> ${manifest.version}`
      : manifest.version

    table.push([
      manifest.name,
      manifest.category,
      manifest.author,
      manifest.description,
      versionDisplay,
      statusLabel(status),
    ])
  }

  return table.toString()
}

export function success (msg: string): void {
  console.log(chalk.green(msg))
}

export function error (msg: string): void {
  console.error(chalk.red(msg))
}

export function warn (msg: string): void {
  console.log(chalk.yellow(msg))
}

export function info (msg: string): void {
  console.log(chalk.blue(msg))
}
