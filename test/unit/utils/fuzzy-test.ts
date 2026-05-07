import { describe, it, expect } from 'vitest'

import { fuzzyFilter, fuzzyMatch, levenshtein, suggestSimilar } from '../../../lib/utils/fuzzy.js'

describe('levenshtein', () => {
  it('should return 0 for identical strings', () => {
    expect(levenshtein('abc', 'abc')).toBe(0)
  })

  it('should return the length of the other string when one is empty', () => {
    expect(levenshtein('', 'abc')).toBe(3)
    expect(levenshtein('abc', '')).toBe(3)
  })

  it('should return correct distance for single character difference', () => {
    expect(levenshtein('cat', 'bat')).toBe(1)
  })

  it('should return correct distance for insertions', () => {
    expect(levenshtein('cat', 'cats')).toBe(1)
  })

  it('should return correct distance for deletions', () => {
    expect(levenshtein('cats', 'cat')).toBe(1)
  })

  it('should handle completely different strings', () => {
    expect(levenshtein('abc', 'xyz')).toBe(3)
  })
})

describe('fuzzyMatch', () => {
  it('should match empty input against anything', () => {
    expect(fuzzyMatch('', 'anything')).toBe(true)
  })

  it('should match exact substrings', () => {
    expect(fuzzyMatch('test', 'my-test-skill')).toBe(true)
  })

  it('should match subsequences (fzf-style)', () => {
    expect(fuzzyMatch('fte', 'fix-ts-errors')).toBe(true)
    expect(fuzzyMatch('fts', 'fix-ts-errors')).toBe(true)
  })

  it('should be case-insensitive', () => {
    expect(fuzzyMatch('FIX', 'fix-ts-errors')).toBe(true)
  })

  it('should reject when chars are out of order', () => {
    expect(fuzzyMatch('etf', 'fix-ts-errors')).toBe(false)
  })

  it('should reject when chars are missing', () => {
    expect(fuzzyMatch('xyz', 'fix-ts-errors')).toBe(false)
  })
})

describe('fuzzyFilter', () => {
  const items = [
    { name: 'fix-ts-errors' },
    { name: 'add-tests' },
    { name: 'lint-fix' },
  ]

  it('should return all items for empty input', () => {
    expect(fuzzyFilter('', items, (i) => i.name)).toEqual(items)
  })

  it('should filter by subsequence match', () => {
    const result = fuzzyFilter('fix', items, (i) => i.name)
    expect(result).toHaveLength(2)
    expect(result.map((i) => i.name)).toEqual([ 'fix-ts-errors', 'lint-fix' ])
  })
})

describe('suggestSimilar', () => {
  const candidates = [ 'fix-ts-errors', 'add-tests', 'refactor-imports', 'lint-fix' ]

  it('should suggest close matches', () => {
    const suggestions = suggestSimilar('fix-ts-erors', candidates)
    expect(suggestions).toContain('fix-ts-errors')
  })

  it('should return empty array for completely unrelated input', () => {
    const suggestions = suggestSimilar('zzzzzzzzzzzzzzzzzzz', candidates)
    expect(suggestions).toEqual([])
  })

  it('should limit results to maxSuggestions', () => {
    const suggestions = suggestSimilar('fix', candidates, { maxSuggestions: 2 })
    expect(suggestions.length).toBeLessThanOrEqual(2)
  })

  it('should sort by distance (closest first)', () => {
    const suggestions = suggestSimilar('lint-fi', candidates)
    expect(suggestions[0]).toBe('lint-fix')
  })
})
