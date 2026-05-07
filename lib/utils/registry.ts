import fs from 'node:fs/promises'
import path from 'node:path'

import { warn } from './format.js'
import type { Manifest } from './manifest.js'
import { readManifest } from './manifest.js'
import { getRegistryPath } from './paths.js'
import { readSkillMeta } from './skill-meta.js'
import { compareVersions } from './version.js'
import type { VersionStatus } from './version.js'

export interface SkillInfo {
  manifest: Manifest
  dir: string
}

export type InstallStatus = 'not-installed' | 'installed' | 'outdated'

export interface SkillListEntry {
  manifest: Manifest
  status: InstallStatus
  installedVersion: string | null
}

async function tryReadManifest (skillDir: string): Promise<Manifest | null> {
  try {
    return await readManifest(skillDir)
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      warn(`Skipping "${skillDir}": ${(err as Error).message}`)
    }
    return null
  }
}

export async function getAllSkills (registryPath?: string): Promise<SkillInfo[]> {
  const regPath = registryPath ?? getRegistryPath()
  const entries = await fs.readdir(regPath, { withFileTypes: true })

  const dirs = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(regPath, entry.name))

  const results = await Promise.all(
    dirs.map(async (dir) => {
      const manifest = await tryReadManifest(dir)
      return manifest ? { manifest, dir } : null
    })
  )

  const skills = results.filter((s): s is SkillInfo => s !== null)
  return skills.sort((a, b) => a.manifest.name.localeCompare(b.manifest.name))
}

export async function resolveSkill (
  name: string,
  registryPath?: string
): Promise<SkillInfo | null> {
  const skills = await getAllSkills(registryPath)
  return skills.find((s) => s.manifest.name === name) ?? null
}

export async function skillExists (
  name: string,
  registryPath?: string
): Promise<boolean> {
  const regPath = registryPath ?? getRegistryPath()
  const skillDir = path.join(regPath, name)
  try {
    const stat = await fs.stat(skillDir)
    return stat.isDirectory()
  } catch {
    return false
  }
}

export async function getCategories (registryPath?: string): Promise<string[]> {
  const skills = await getAllSkills(registryPath)
  const categories = new Set(skills.map((s) => s.manifest.category))
  return [ ...categories ].sort()
}

function buildListEntry (
  skill: SkillInfo,
  installedVersion: string | null
): SkillListEntry {
  if (installedVersion === null) {
    return { manifest: skill.manifest, status: 'not-installed', installedVersion: null }
  }

  const versionStatus: VersionStatus = compareVersions(installedVersion, skill.manifest.version)
  return {
    manifest: skill.manifest,
    status: versionStatus === 'outdated' ? 'outdated' : 'installed',
    installedVersion,
  }
}

function sortByCategoryThenName (entries: SkillListEntry[]): SkillListEntry[] {
  return [ ...entries ].sort((a, b) => {
    const byCategory = a.manifest.category.localeCompare(b.manifest.category)
    if (byCategory !== 0) return byCategory
    return a.manifest.name.localeCompare(b.manifest.name)
  })
}

export async function getSkillListEntries (
  registryPath?: string,
  installPath?: string
): Promise<SkillListEntry[]> {
  const skills = await getAllSkills(registryPath)

  if (!installPath) {
    return sortByCategoryThenName(skills.map((skill) => buildListEntry(skill, null)))
  }

  const installedVersions = await Promise.all(
    skills.map(async (skill) => {
      const meta = await readSkillMeta(path.join(installPath, skill.manifest.name))
      return meta?.version ?? null
    })
  )

  return sortByCategoryThenName(
    skills.map((skill, i) => buildListEntry(skill, installedVersions[i]))
  )
}
