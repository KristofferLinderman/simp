import fs from 'node:fs/promises'

import { warn } from './format.js'
import { expandHome, getConfigDir, getConfigPath, getDefaultInstallPath } from './paths.js'

export const VALID_CONFIG_KEYS = [ 'installPath' ] as const
export type ConfigKey = typeof VALID_CONFIG_KEYS[number]

export function isConfigKey (key: string): key is ConfigKey {
  return (VALID_CONFIG_KEYS as readonly string[]).includes(key)
}

export type Config = Record<ConfigKey, string>

function getDefaultConfig (): Config {
  return {
    installPath: getDefaultInstallPath(),
  }
}

export async function getConfig (): Promise<Config> {
  const configPath = getConfigPath()
  try {
    const raw = await fs.readFile(configPath, 'utf-8')
    const parsed = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return getDefaultConfig()
    }
    return {
      ...getDefaultConfig(),
      ...parsed,
    }
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      warn(`Could not read config (${(err as Error).message}), using defaults.`)
    }
    return getDefaultConfig()
  }
}

export async function getInstallPath (): Promise<string> {
  const config = await getConfig()
  return expandHome(config.installPath)
}

export async function setConfigValue (key: string, value: string): Promise<void> {
  if (!isConfigKey(key)) {
    throw new Error(`Unknown config key: ${key}`)
  }

  const configDir = getConfigDir()
  await fs.mkdir(configDir, { recursive: true })

  const config = await getConfig()
  config[key] = expandHome(value)

  const configPath = getConfigPath()
  await fs.writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`, 'utf-8')
}
