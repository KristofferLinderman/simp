import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

import { action as config, showAction as configShow } from '../../../lib/commands/config.js'
import * as pathsModule from '../../../lib/utils/paths.js'

describe('config command', () => {
  let tmpDir: string

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'simp-configcmd-test-'))
    vi.spyOn(pathsModule, 'getConfigDir').mockReturnValue(tmpDir)
    vi.spyOn(pathsModule, 'getConfigPath').mockReturnValue(path.join(tmpDir, 'config.json'))
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await fs.rm(tmpDir, { recursive: true, force: true })
  })

  it('should set installPath', async () => {
    await config('installPath', '/custom/path')

    const raw = await fs.readFile(path.join(tmpDir, 'config.json'), 'utf-8')
    const parsed = JSON.parse(raw)
    expect(parsed.installPath).toBe('/custom/path')
  })

  it('should reject unknown config keys', async () => {
    await config('unknownKey', 'value')
    expect(process.exitCode).toBe(1)
    process.exitCode = undefined
  })

  it('should show default config when no config file exists', async () => {
    const logSpy = vi.spyOn(console, 'log')
    await configShow()
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('installPath'))
  })

  it('should show custom config after setting a value', async () => {
    await config('installPath', '/custom/path')

    const logSpy = vi.spyOn(console, 'log')
    await configShow()
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('installPath = /custom/path'))
  })
})
