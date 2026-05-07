import {
  bumpVersion,
  error,
  isValidSemver,
  pickRegistrySkill,
  reportNotFound,
  success,
  warnIfDivergentRegistry,
  writeManifest,
} from '../utils/index.js'

export const description = "Increment a skill's semver version in the Registry"

export const helpText = `
Bumps the version in the Registry's manifest.json. Once committed, teammates
will see the skill as "Outdated" in \`simp list\` and can upgrade via
\`simp update\`.

If run without a name, you will be shown a searchable picker of Registry
skills.

Bump levels:
  patch    1.0.0 -> 1.0.1   (default; backwards-compatible fix)
  minor    1.0.0 -> 1.1.0   (backwards-compatible addition)
  major    1.0.0 -> 2.0.0   (breaking change)

Does NOT create a git commit. Stage and commit manually after bumping.

Examples:
  $ simp bump
  $ simp bump fix-ts-errors minor
  $ simp bump fix-ts-errors major
`

const VALID_LEVELS = [ 'major', 'minor', 'patch' ] as const
type BumpLevel = typeof VALID_LEVELS[number]

export async function action (name?: string, level = 'patch'): Promise<void> {
  warnIfDivergentRegistry()

  if (!VALID_LEVELS.includes(level as BumpLevel)) {
    reportNotFound({
      label: 'Bump level',
      input: level,
      candidates: [ ...VALID_LEVELS ],
    })
    return
  }

  const skill = await pickRegistrySkill({
    input: name,
    pickMessage: 'Pick a skill to bump:',
  })
  if (!skill) return

  const { manifest, dir } = skill

  if (!isValidSemver(manifest.version)) {
    error(`Current version "${manifest.version}" is not valid semver.`)
    process.exitCode = 1
    return
  }

  const newVersion = bumpVersion(manifest.version, level as BumpLevel)
  const updatedManifest = { ...manifest, version: newVersion }

  await writeManifest(dir, updatedManifest)
  success(`${manifest.name}: ${manifest.version} -> ${newVersion}`)
}
