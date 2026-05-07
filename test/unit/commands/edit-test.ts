import { EventEmitter } from 'node:events'
import path from 'node:path'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('node:child_process', () => ({
  spawn: vi.fn(),
}))

vi.mock('@inquirer/prompts', () => ({
  input: vi.fn(),
  search: vi.fn(),
  select: vi.fn(),
  confirm: vi.fn(),
}))

import { spawn } from 'node:child_process'
import { select } from '@inquirer/prompts'
import { action as edit } from '../../../lib/commands/edit.js'
import * as registryModule from '../../../lib/utils/registry.js'
import * as editorModule from '../../../lib/utils/editor.js'

const mySkill = {
  manifest: {
    name: 'my-skill',
    version: '1.0.0',
    author: 'Test',
    category: 'Testing',
    description: 'test',
    entrypoint: 'SKILL.md',
  },
  dir: '/fake/registry/my-skill',
}

function mockChild (exitCode: number | null) {
  const emitter = new EventEmitter() as EventEmitter & { stdio: unknown }
  setImmediate(() => emitter.emit('exit', exitCode))
  return emitter
}

describe('edit command', () => {
  let originalVisual: string | undefined
  let originalEditor: string | undefined

  beforeEach(() => {
    vi.spyOn(registryModule, 'getAllSkills').mockResolvedValue([ mySkill ])
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
    originalVisual = process.env.VISUAL
    originalEditor = process.env.EDITOR
    process.env.VISUAL = 'test-editor'
    delete process.env.EDITOR
  })

  afterEach(() => {
    vi.restoreAllMocks()
    if (originalVisual === undefined) delete process.env.VISUAL
    else process.env.VISUAL = originalVisual
    if (originalEditor === undefined) delete process.env.EDITOR
    else process.env.EDITOR = originalEditor
  })

  it('should open the skill directory when no --manifest flag', async () => {
    vi.mocked(spawn).mockReturnValue(mockChild(0) as unknown as ReturnType<typeof spawn>)

    await edit('my-skill', {})

    expect(spawn).toHaveBeenCalledWith(
      expect.any(String),
      [ '/fake/registry/my-skill' ],
      { stdio: 'inherit' }
    )
  })

  it('should open manifest.json when --manifest flag is set', async () => {
    vi.mocked(spawn).mockReturnValue(mockChild(0) as unknown as ReturnType<typeof spawn>)

    await edit('my-skill', { manifest: true })

    expect(spawn).toHaveBeenCalledWith(
      expect.any(String),
      [ path.join('/fake/registry/my-skill', 'manifest.json') ],
      { stdio: 'inherit' }
    )
  })

  it('should cancel when user declines did-you-mean suggestion', async () => {
    vi.mocked(select).mockResolvedValueOnce(null)

    await edit('my-skil', {})

    expect(process.exitCode).toBe(1)
    expect(spawn).not.toHaveBeenCalled()
    process.exitCode = undefined
  })

  it('should set exit code when editor exits non-zero', async () => {
    vi.mocked(spawn).mockReturnValue(mockChild(1) as unknown as ReturnType<typeof spawn>)

    await edit('my-skill', {})

    expect(process.exitCode).toBe(1)
    process.exitCode = undefined
  })

  it('should prefer $VISUAL over $EDITOR', async () => {
    process.env.VISUAL = 'visual-editor'
    process.env.EDITOR = 'env-editor'
    vi.mocked(spawn).mockReturnValue(mockChild(0) as unknown as ReturnType<typeof spawn>)

    await edit('my-skill', {})

    expect(spawn).toHaveBeenCalledWith(
      'visual-editor',
      [ '/fake/registry/my-skill' ],
      { stdio: 'inherit' }
    )
  })

  it('should fall back to $EDITOR when $VISUAL is unset', async () => {
    delete process.env.VISUAL
    process.env.EDITOR = 'env-editor'
    vi.mocked(spawn).mockReturnValue(mockChild(0) as unknown as ReturnType<typeof spawn>)

    await edit('my-skill', {})

    expect(spawn).toHaveBeenCalledWith(
      'env-editor',
      [ '/fake/registry/my-skill' ],
      { stdio: 'inherit' }
    )
  })

  it('should prompt with detected editors when neither env var is set', async () => {
    delete process.env.VISUAL
    delete process.env.EDITOR
    vi.spyOn(editorModule, 'detectInstalledEditors').mockReturnValue([ 'vim', 'nano' ])
    vi.spyOn(editorModule, 'getOsOpener').mockReturnValue('open')
    vi.mocked(select).mockResolvedValueOnce('editor:vim')
    vi.mocked(spawn).mockReturnValue(mockChild(0) as unknown as ReturnType<typeof spawn>)

    await edit('my-skill', {})

    const choices = vi.mocked(select).mock.calls[0][0].choices
    expect(choices).toEqual(expect.arrayContaining([
      expect.objectContaining({ value: 'editor:vim' }),
      expect.objectContaining({ value: 'editor:nano' }),
      expect.objectContaining({ value: 'opener:open' }),
      expect.objectContaining({ value: 'cancel' }),
    ]))
    expect(spawn).toHaveBeenCalledWith(
      'vim',
      [ '/fake/registry/my-skill' ],
      { stdio: 'inherit' }
    )
  })

  it('should use OS opener when user picks reveal in file manager', async () => {
    delete process.env.VISUAL
    delete process.env.EDITOR
    vi.spyOn(editorModule, 'detectInstalledEditors').mockReturnValue([])
    vi.spyOn(editorModule, 'getOsOpener').mockReturnValue('xdg-open')
    vi.mocked(select).mockResolvedValueOnce('opener:xdg-open')
    vi.mocked(spawn).mockReturnValue(mockChild(0) as unknown as ReturnType<typeof spawn>)

    await edit('my-skill', {})

    expect(spawn).toHaveBeenCalledWith(
      'xdg-open',
      [ '/fake/registry/my-skill' ],
      { stdio: 'inherit' }
    )
  })

  it('should not spawn anything when user cancels the fallback picker', async () => {
    delete process.env.VISUAL
    delete process.env.EDITOR
    vi.spyOn(editorModule, 'detectInstalledEditors').mockReturnValue([ 'vim' ])
    vi.spyOn(editorModule, 'getOsOpener').mockReturnValue('open')
    vi.mocked(select).mockResolvedValueOnce('cancel')

    await edit('my-skill', {})

    expect(spawn).not.toHaveBeenCalled()
  })
})
