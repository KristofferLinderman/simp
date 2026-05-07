import esbuild from 'rollup-plugin-esbuild'

export default [
  {
    input: 'lib/cli.ts',
    plugins: [
      esbuild({ tsconfig: './tsconfig.json', target: 'es2022' }),
    ],
    output: {
      file: 'dist/simp.mjs',
      format: 'es',
      banner: '#!/usr/bin/env node',
    },
    external: [
      /^node:/,
      'fs', 'fs/promises', 'path', 'crypto', 'os', 'child_process', 'url',
      'commander', 'chalk', 'cli-table3', 'semver',
      /^@inquirer\//,
    ],
  },
]
