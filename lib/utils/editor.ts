import { existsSync } from 'node:fs'
import path from 'node:path'

const KNOWN_EDITORS = [
  'nvim',
  'vim',
  'vi',
  'nano',
  'micro',
  'hx',
  'helix',
  'emacs',
  'code',
  'cursor',
  'zed',
  'subl',
  'mate',
] as const

export function detectInstalledEditors (): string[] {
  const pathDirs = (process.env.PATH || '').split(path.delimiter).filter(Boolean)
  const found: string[] = []
  for (const editor of KNOWN_EDITORS) {
    if (pathDirs.some((dir) => existsSync(path.join(dir, editor)))) {
      found.push(editor)
    }
  }
  return found
}

export function getOsOpener (): string | null {
  switch (process.platform) {
    case 'darwin': return 'open'
    case 'win32': return 'start'
    case 'linux':
    case 'freebsd':
    case 'openbsd':
      return 'xdg-open'
    default: return null
  }
}
