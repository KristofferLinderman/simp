import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

function findPackageRoot (startDir: string): string {
  let dir = startDir
  while (dir !== path.dirname(dir)) {
    if (fs.existsSync(path.join(dir, 'package.json'))) {
      return dir
    }
    dir = path.dirname(dir)
  }
  return startDir
}

function findMonorepoRoot (startDir: string): string | null {
  let dir = startDir
  while (dir !== path.dirname(dir)) {
    if (fs.existsSync(path.join(dir, 'pnpm-workspace.yaml'))) {
      return dir
    }
    dir = path.dirname(dir)
  }
  return null
}

const packageRoot = findPackageRoot(__dirname)

export type RegistrySource = 'env' | 'cwd' | 'package'

export interface ResolvedRegistry {
  path: string
  source: RegistrySource
}

export function resolveRegistry (): ResolvedRegistry {
  if (process.env.SIMP_REGISTRY) {
    return { path: process.env.SIMP_REGISTRY, source: 'env' }
  }

  const cwdRoot = findMonorepoRoot(process.cwd())
  if (cwdRoot) {
    const cwdRegistry = path.join(cwdRoot, 'simp', 'registry')
    if (fs.existsSync(cwdRegistry)) {
      return { path: cwdRegistry, source: 'cwd' }
    }
  }

  return { path: path.join(packageRoot, 'registry'), source: 'package' }
}

export function getRegistryPath (): string {
  return resolveRegistry().path
}

export function getPackageRegistryPath (): string {
  return path.join(packageRoot, 'registry')
}

export function getConfigDir (): string {
  return path.join(os.homedir(), '.config', 'skill-manager')
}

export function getConfigPath (): string {
  return path.join(getConfigDir(), 'config.json')
}

export function getDefaultInstallPath (): string {
  return path.join(os.homedir(), '.claude', 'skills')
}

export function expandHome (p: string): string {
  if (p === '~') return os.homedir()
  if (p.startsWith('~/')) return path.join(os.homedir(), p.slice(2))
  return p
}
