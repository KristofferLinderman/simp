import os from 'node:os'
import path from 'node:path'
import { describe, it, expect } from 'vitest'

import { getConfigDir, getConfigPath, getDefaultInstallPath, getRegistryPath } from '../../../lib/utils/paths.js'

describe('paths', () => {
  it('getRegistryPath should resolve to a registry directory from cwd', () => {
    const regPath = getRegistryPath()
    expect(regPath).toContain('registry')
    expect(path.isAbsolute(regPath)).toBe(true)
    expect(regPath).toContain('skill-installer-management-protocol')
  })

  it('getConfigDir should be under ~/.config/skill-manager', () => {
    const configDir = getConfigDir()
    expect(configDir).toBe(path.join(os.homedir(), '.config', 'skill-manager'))
  })

  it('getConfigPath should point to config.json', () => {
    const configPath = getConfigPath()
    expect(configPath).toBe(path.join(os.homedir(), '.config', 'skill-manager', 'config.json'))
  })

  it('getDefaultInstallPath should be under ~/.claude/skills', () => {
    const installPath = getDefaultInstallPath()
    expect(installPath).toBe(path.join(os.homedir(), '.claude', 'skills'))
  })
})
