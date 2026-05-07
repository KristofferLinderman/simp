import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

import { getConfig, getInstallPath, setConfigValue } from '../../../lib/utils/config.js'
import * as pathsModule from '../../../lib/utils/paths.js'

describe('config', () => {
  let tmpDir: string

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'simp-config-test-'))
    vi.spyOn(pathsModule, 'getConfigDir').mockReturnValue(tmpDir)
    vi.spyOn(pathsModule, 'getConfigPath').mockReturnValue(path.join(tmpDir, 'config.json'))
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await fs.rm(tmpDir, { recursive: true, force: true })
  })

  describe('getConfig', () => {
    it('should return defaults when no config file exists', async () => {
      const config = await getConfig()
      expect(config.installPath).toBe(pathsModule.getDefaultInstallPath())
    })

    it('should read an existing config file', async () => {
      await fs.writeFile(
        path.join(tmpDir, 'config.json'),
        JSON.stringify({ installPath: '/custom/path' })
      )

      const config = await getConfig()
      expect(config.installPath).toBe('/custom/path')
    })

    it('should fall back to defaults when config is a non-object JSON value', async () => {
      await fs.writeFile(path.join(tmpDir, 'config.json'), JSON.stringify('just a string'))

      const config = await getConfig()
      expect(config.installPath).toBe(pathsModule.getDefaultInstallPath())
    })

    it('should fall back to defaults when config is a JSON array', async () => {
      await fs.writeFile(path.join(tmpDir, 'config.json'), JSON.stringify([ 1, 2, 3 ]))

      const config = await getConfig()
      expect(config.installPath).toBe(pathsModule.getDefaultInstallPath())
    })
  })

  describe('setConfigValue', () => {
    it('should create config file and set value', async () => {
      await setConfigValue('installPath', '/new/path')

      const raw = await fs.readFile(path.join(tmpDir, 'config.json'), 'utf-8')
      const config = JSON.parse(raw)
      expect(config.installPath).toBe('/new/path')
    })

    it('should update existing config', async () => {
      await fs.writeFile(
        path.join(tmpDir, 'config.json'),
        JSON.stringify({ installPath: '/old/path' })
      )

      await setConfigValue('installPath', '/updated/path')

      const raw = await fs.readFile(path.join(tmpDir, 'config.json'), 'utf-8')
      const config = JSON.parse(raw)
      expect(config.installPath).toBe('/updated/path')
    })

    it('should expand leading ~ when writing installPath', async () => {
      await setConfigValue('installPath', '~/my-skills')

      const raw = await fs.readFile(path.join(tmpDir, 'config.json'), 'utf-8')
      const config = JSON.parse(raw)
      expect(config.installPath).toBe(path.join(os.homedir(), 'my-skills'))
    })

    it('should throw on unknown config keys', async () => {
      await expect(setConfigValue('unknownKey', 'v')).rejects.toThrow(/unknown config key/i)
    })
  })

  describe('getInstallPath', () => {
    it('should expand leading ~ in stored installPath', async () => {
      await fs.writeFile(
        path.join(tmpDir, 'config.json'),
        JSON.stringify({ installPath: '~/legacy-skills' })
      )

      expect(await getInstallPath()).toBe(path.join(os.homedir(), 'legacy-skills'))
    })
  })
})
