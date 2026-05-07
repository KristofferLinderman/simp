import { warn } from './format.js'
import { getPackageRegistryPath, resolveRegistry } from './paths.js'
import type { RegistrySource } from './paths.js'

export function describeRegistrySource (source: RegistrySource): string {
  switch (source) {
    case 'env':
      return 'SIMP_REGISTRY env var'
    case 'cwd':
      return 'current working directory'
    case 'package':
      return 'linked package location'
    default:
      return source
  }
}

export function warnIfDivergentRegistry (): void {
  const resolved = resolveRegistry()
  if (resolved.source !== 'cwd') return

  const packageRegistry = getPackageRegistryPath()
  if (resolved.path === packageRegistry) return

  warn(`Writing to registry at ${resolved.path}`)
  warn(`(simp binary is linked from ${packageRegistry} — different worktree or checkout.)`)
}
