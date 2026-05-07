import { Command } from 'commander'

import { info } from './utils/index.js'
import {
  bump,
  config,
  create,
  deleteSkill,
  edit,
  importSkill,
  install,
  list,
  show,
  uninstall,
  update,
} from './commands/index.js'

const program = new Command()

program
  .name('simp')
  .description('Skill Installer and Management Protocol — share AI skills across the team')
  .version('1.0.0')
  .addHelpText('after', `
SIMP manages a shared Registry of AI skills (committed to a repo) and
installs them into your local agent directory (default: ~/.claude/skills/).

Typical workflow:
  simp list                         See what's in the Registry and what's installed
  simp install [name]               Install a Registry skill locally
  simp create                       Scaffold a new Registry skill (fully interactive)
  simp bump [name]                  Bump a skill's version after editing it
  simp update                       Pull the latest Registry versions into your local skills
`)

program.command('list')
  .description(list.description)
  .addHelpText('after', list.helpText)
  .action(list.action)

program.command('show')
  .description(show.description)
  .argument('[name]', 'skill name; if omitted, you pick from a searchable list')
  .addHelpText('after', show.helpText)
  .action(show.action)

program.command('install')
  .description(install.description)
  .argument('[name]', 'skill name; if omitted, you pick from a searchable list')
  .addHelpText('after', install.helpText)
  .action(install.action)

program.command('uninstall')
  .description(uninstall.description)
  .argument('[name]', 'installed skill name; if omitted, you pick from a list')
  .addHelpText('after', uninstall.helpText)
  .action(uninstall.action)

program.command('create')
  .description(create.description)
  .addHelpText('after', create.helpText)
  .action(create.action)

program.command('delete')
  .description(deleteSkill.description)
  .argument('[name]', 'skill name; if omitted, you pick from a searchable list')
  .addHelpText('after', deleteSkill.helpText)
  .action(deleteSkill.action)

program.command('import')
  .description(importSkill.description)
  .addHelpText('after', importSkill.helpText)
  .action(importSkill.action)

program.command('update')
  .description(update.description)
  .addHelpText('after', update.helpText)
  .action(update.action)

program.command('edit')
  .description(edit.description)
  .argument('[name]', 'skill name; if omitted, you pick from a searchable list')
  .option('--manifest', 'Open manifest.json instead of the skill directory')
  .addHelpText('after', edit.helpText)
  .action(edit.action)

program.command('bump')
  .description(bump.description)
  .argument('[name]', 'skill name; if omitted, you pick from a searchable list')
  .argument('[level]', 'bump level: major, minor, or patch', 'patch')
  .addHelpText('after', bump.helpText)
  .action(bump.action)

const configCmd = program.command('config')
  .description(config.description)
  .addHelpText('after', config.helpText)

configCmd.command('show')
  .description(config.showDescription)
  .addHelpText('after', config.showHelpText)
  .action(config.showAction)

configCmd.command('set')
  .description(config.setDescription)
  .argument('<key>', 'config key (currently supported: installPath)')
  .argument('<value>', 'new value')
  .addHelpText('after', config.setHelpText)
  .action(config.action)

process.on('uncaughtException', (err) => {
  if (err instanceof Error && err.name === 'ExitPromptError') {
    info('\nCancelled.')
    process.exitCode = 0
    return
  }
  throw err
})

program.parse()
