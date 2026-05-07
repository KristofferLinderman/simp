import { describe, it, expect } from 'vitest'

import { compareVersions, bumpVersion, isValidSemver } from '../../../lib/utils/version.js'

describe('version', () => {
  describe('compareVersions', () => {
    it('should return up-to-date for same versions', () => {
      expect(compareVersions('1.0.0', '1.0.0')).toBe('up-to-date')
    })

    it('should return outdated when installed is behind', () => {
      expect(compareVersions('1.0.0', '1.1.0')).toBe('outdated')
      expect(compareVersions('1.0.0', '2.0.0')).toBe('outdated')
    })

    it('should return ahead when installed is ahead', () => {
      expect(compareVersions('2.0.0', '1.0.0')).toBe('ahead')
    })
  })

  describe('bumpVersion', () => {
    it('should bump patch version', () => {
      expect(bumpVersion('1.0.0', 'patch')).toBe('1.0.1')
    })

    it('should bump minor version', () => {
      expect(bumpVersion('1.0.0', 'minor')).toBe('1.1.0')
    })

    it('should bump major version', () => {
      expect(bumpVersion('1.0.0', 'major')).toBe('2.0.0')
    })

    it('should reset lower segments on bump', () => {
      expect(bumpVersion('1.2.3', 'minor')).toBe('1.3.0')
      expect(bumpVersion('1.2.3', 'major')).toBe('2.0.0')
    })

    it('should throw on invalid version', () => {
      expect(() => bumpVersion('invalid', 'patch')).toThrow()
    })
  })

  describe('isValidSemver', () => {
    it('should accept valid semver strings', () => {
      expect(isValidSemver('1.0.0')).toBe(true)
      expect(isValidSemver('0.0.1')).toBe(true)
      expect(isValidSemver('10.20.30')).toBe(true)
    })

    it('should reject invalid strings', () => {
      expect(isValidSemver('not-semver')).toBe(false)
      expect(isValidSemver('1.0')).toBe(false)
      expect(isValidSemver('')).toBe(false)
    })
  })
})
