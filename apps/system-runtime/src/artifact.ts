import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(__dirname, '../../..')
const manifest = resolve(__dirname, 'artifact.json')
const packages = [
  'contracts', 'core-client', 'runtime-application', 'runtime-bridge',
  'runtime-contracts', 'runtime-infrastructure', 'runtime-services', 'universal-adapter',
]

function digest(): string {
  const files = ['pnpm-lock.yaml']
  for (const dir of ['apps/system-runtime', ...packages.map(name => 'packages/' + name)]) {
    files.push(dir + '/package.json')
    const dist = dir + '/dist/'
    for (const file of readdirSync(resolve(root, dist), { recursive: true, encoding: 'utf8' })) {
      if (file.endsWith('.js')) files.push(dist + file)
    }
  }
  const hash = createHash('sha256')
  for (const file of files.sort()) {
    const content = readFileSync(resolve(root, file))
    hash.update(JSON.stringify([file, content.length])).update(content)
  }
  return hash.digest('hex')
}

export function readArtifact() {
  if (!existsSync(manifest)) {
    if (process.env.RENDER_GIT_COMMIT) throw new Error('Missing Runtime artifact')
    return undefined
  }
  const { revision, sha256 } = JSON.parse(readFileSync(manifest, 'utf8'))
  if (!/^[a-f0-9]{40}$/.test(revision) || digest() !== sha256 ||
      (process.env.RENDER_GIT_COMMIT && revision !== process.env.RENDER_GIT_COMMIT)) {
    throw new Error('Runtime artifact mismatch')
  }
  return { revision, sha256 }
}

if (require.main === module) {
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
  if (git('status', '--porcelain')) throw new Error('Clean checkout required')
  const revision = git('rev-parse', 'HEAD')
  writeFileSync(manifest, JSON.stringify({ revision, sha256: digest() }))
  console.log(readArtifact())
}
