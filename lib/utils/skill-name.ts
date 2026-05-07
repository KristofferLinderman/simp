import path from 'node:path'

const SKILL_NAME_RE = /^[a-zA-Z0-9][a-zA-Z0-9-_]*$/

export function assertValidSkillName (name: string): void {
  if (!SKILL_NAME_RE.test(name)) {
    throw new Error(
      `Invalid skill name "${name}". Use letters, digits, "-" or "_" only, and start with a letter or digit.`
    )
  }
}

export function resolveInsideRegistry (registryPath: string, name: string): string {
  assertValidSkillName(name)
  const target = path.resolve(registryPath, name)
  const rel = path.relative(registryPath, target)
  if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`Skill name "${name}" escapes the registry.`)
  }
  return target
}
