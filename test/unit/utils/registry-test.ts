import path from 'node:path'
import { describe, it, expect } from 'vitest'

import { getAllSkills, resolveSkill, skillExists, getCategories } from '../../../lib/utils/registry.js'

const fixturesRegistry = path.resolve(__dirname, '../../fixtures/registry')

describe('registry', () => {
  describe('getAllSkills', () => {
    it('should return all skills sorted by name', async () => {
      const skills = await getAllSkills(fixturesRegistry)
      expect(skills).toHaveLength(2)
      expect(skills[0].manifest.name).toBe('another-skill')
      expect(skills[1].manifest.name).toBe('sample-skill')
    })

    it('should include manifest data', async () => {
      const skills = await getAllSkills(fixturesRegistry)
      const sample = skills.find((s) => s.manifest.name === 'sample-skill')
      expect(sample?.manifest.version).toBe('1.2.0')
      expect(sample?.manifest.author).toBe('Test Author')
      expect(sample?.manifest.category).toBe('Testing')
    })

    it('should include directory paths', async () => {
      const skills = await getAllSkills(fixturesRegistry)
      expect(skills[0].dir).toBe(path.join(fixturesRegistry, 'another-skill'))
    })
  })

  describe('resolveSkill', () => {
    it('should find a skill by name', async () => {
      const skill = await resolveSkill('sample-skill', fixturesRegistry)
      expect(skill).not.toBeNull()
      expect(skill?.manifest.name).toBe('sample-skill')
    })

    it('should return null for unknown skills', async () => {
      const skill = await resolveSkill('nonexistent', fixturesRegistry)
      expect(skill).toBeNull()
    })
  })

  describe('skillExists', () => {
    it('should return true for existing skill directories', async () => {
      expect(await skillExists('sample-skill', fixturesRegistry)).toBe(true)
    })

    it('should return false for missing skills', async () => {
      expect(await skillExists('nonexistent', fixturesRegistry)).toBe(false)
    })
  })

  describe('getCategories', () => {
    it('should return unique sorted categories', async () => {
      const categories = await getCategories(fixturesRegistry)
      expect(categories).toEqual([ 'Refactoring', 'Testing' ])
    })
  })
})
