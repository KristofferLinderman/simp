export function levenshtein (a: string, b: string): number {
  const m = a.length
  const n = b.length
  const dp: number[][] = Array.from({ length: m + 1 }, (_row, i) =>
    Array.from({ length: n + 1 }, (_col, j) => (i === 0 ? j : j === 0 ? i : 0))
  )

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
    }
  }

  return dp[m][n]
}

export function fuzzyMatch (input: string, candidate: string): boolean {
  if (input === '') return true
  const needle = input.toLowerCase()
  const haystack = candidate.toLowerCase()
  let i = 0
  for (const char of haystack) {
    if (char === needle[i]) i += 1
    if (i === needle.length) return true
  }
  return i === needle.length
}

export function fuzzyFilter<T> (
  input: string,
  items: T[],
  getSearchString: (item: T) => string
): T[] {
  if (input === '') return items
  return items.filter((item) => fuzzyMatch(input, getSearchString(item)))
}

export function suggestSimilar (
  input: string,
  candidates: string[],
  options: { maxSuggestions?: number, threshold?: number } = {}
): string[] {
  const { maxSuggestions = 3 } = options
  const threshold = options.threshold ?? Math.max(3, Math.floor(input.length * 0.4))

  return candidates
    .map((name) => ({ name, distance: levenshtein(input.toLowerCase(), name.toLowerCase()) }))
    .filter(({ distance }) => distance <= threshold)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, maxSuggestions)
    .map(({ name }) => name)
}
