import {
  VALID_CONFIG_KEYS,
  describeRegistrySource,
  getConfig,
  info,
  isConfigKey,
  reportNotFound,
  resolveRegistry,
  setConfigValue,
  success,
} from '../utils/index.js'

export const description = 'Manage user configuration stored in ~/.config/skill-manager/config.json'

export const helpText = `
Configuration keys:
  installPath   Directory where \`simp install\` places skills.
                Default: ~/.claude/skills/
                Must be a path Claude Code (or your agent) reads from.

The config file is auto-created on first use with defaults. Edit it directly
or use the subcommands below.

Subcommands:
  set <key> <value>   Update a config value

Examples:
  $ simp config set installPath ~/my-custom-skills
  $ simp config set installPath /Users/me/.claude/skills
`

export const showDescription = 'Display current configuration'

export const showHelpText = `
Prints every config key and its current value.

Example:
  $ simp config show
`

export async function showAction (): Promise<void> {
  const config = await getConfig()

  for (const [ key, value ] of Object.entries(config)) {
    info(`${key} = ${value}`)
  }

  const registry = resolveRegistry()
  info(`registry = ${registry.path} (source: ${describeRegistrySource(registry.source)})`)
}

export const setDescription = 'Set a configuration value'

export const setHelpText = `
Available keys:
  installPath   Where \`simp install\` copies skills to. Should match the
                directory your agent reads from (e.g., ~/.claude/skills/).

Example:
  $ simp config set installPath ~/.claude/skills
`

export async function action (key: string, value: string): Promise<void> {
  if (!isConfigKey(key)) {
    reportNotFound({
      label: 'Config key',
      input: key,
      candidates: [ ...VALID_CONFIG_KEYS ],
    })
    return
  }

  await setConfigValue(key, value)
  success(`Set ${key} = ${value}`)
}
