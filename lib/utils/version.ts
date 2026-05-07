import semver from 'semver'

export type VersionStatus = 'up-to-date' | 'outdated' | 'ahead'

export function compareVersions (installed: string, registry: string): VersionStatus {
  const cmp = semver.compare(installed, registry)
  if (cmp === 0) return 'up-to-date'
  if (cmp < 0) return 'outdated'
  return 'ahead'
}

export function bumpVersion (current: string, level: 'major' | 'minor' | 'patch'): string {
  const bumped = semver.inc(current, level)
  if (!bumped) {
    throw new Error(`Failed to bump version "${current}" by "${level}"`)
  }
  return bumped
}

export function isValidSemver (version: string): boolean {
  return semver.valid(version) !== null
}
