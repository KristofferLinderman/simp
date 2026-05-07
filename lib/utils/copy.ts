import fs from 'node:fs/promises'
import path from 'node:path'

export async function copySkillToTarget (
  sourceDir: string,
  targetDir: string
): Promise<void> {
  await fs.mkdir(targetDir, { recursive: true })

  await fs.cp(sourceDir, targetDir, {
    recursive: true,
    force: true,
    filter: (source) => path.basename(source) !== 'manifest.json',
  })
}
