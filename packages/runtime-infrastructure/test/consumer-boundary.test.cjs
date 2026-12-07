const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { test } = require('node:test')

function sourceFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name)
    if (entry.isDirectory()) return sourceFiles(file)
    return /\.(?:ts|tsx|js|jsx|mjs|cjs)$/.test(entry.name) ? [file] : []
  })
}

test('Portal and SDK source imports do not directly reference privileged Runtime packages', () => {
  const root = path.resolve(__dirname, '../../..')
  const directories = [path.join(root, 'apps', 'portal', 'src'), path.join(root, 'packages', 'sdk', 'src')]
  const imports = /\b(?:from\s*|import\s*\(\s*|require\s*\(\s*|import\s*)['"]([^'"]+)['"]/g
  const forbidden = /(?:^|[\\/])(?:punto-cero-)?(?:core-client|runtime-infrastructure|runtime-bridge)(?:$|[\\/])|(?:^|[\\/])adapters[\\/].*authority|(?:^|[\\/])(?:punto-cero-)?runtime-application[\\/](?:dist[\\/])?(?:persistence|orchestration[\\/]RuntimePersistence|composition[\\/]createRuntimeConsumerEntry|application[\\/]ConsumerRuntimeEntryAdapter)/i
  const violations = []
  for (const file of directories.flatMap(sourceFiles)) {
    const contents = fs.readFileSync(file, 'utf8')
    for (const match of contents.matchAll(imports)) {
      if (forbidden.test(match[1])) violations.push(`${path.relative(root, file)}: ${match[1]}`)
    }
  }
  assert.deepEqual(violations, [])
})
