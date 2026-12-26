/** Manually publish only the committed static assets. No checkout or force push. */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, unlinkSync, rmdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
function git(args, env = process.env, input) {
  return execFileSync('git', args, {
    cwd: root,
    env,
    input,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'inherit'],
  }).trim()
}
const ref = 'refs/heads/gh-pages'
const main = git(['rev-parse', 'HEAD'])
const remoteMain = git(['ls-remote', 'origin', 'refs/heads/main']).split(/\s/)[0]
if (main !== remoteMain) throw new Error('Push the intended main commit before publishing Pages.')
git(['cat-file', '-e', 'HEAD:dist/index.html'])
git(['cat-file', '-e', 'HEAD:dist/models/manifest.json'])
if (git(['status', '--porcelain', '--', 'dist'])) throw new Error('Uncommitted build in dist.')
const prev = git(['ls-remote', 'origin', ref]).split(/\s/)[0]
if (prev) git(['fetch', '--no-tags', 'origin', ref])
const folder = mkdtempSync(join(git(['rev-parse', '--absolute-git-dir']), 'site-index-'))
const index = join(folder, 'index')
const env = { ...process.env, GIT_INDEX_FILE: index }
try {
  git(['read-tree', 'HEAD:dist'], env)
  const marker = git(['hash-object', '-w', '--stdin'], env, '')
  git(['update-index', '--add', '--cacheinfo', '100644,' + marker + ',.nojekyll'], env)
  const tree = git(['write-tree'], env)
  if (prev && git(['rev-parse', prev + '^{tree}']) === tree) {
    console.log('Pages already has this build.')
  } else {
    const commit = git([
      'commit-tree', tree, ...(prev ? ['-p', prev] : []),
      '-m', 'Publish campus from ' + main.slice(0, 12),
    ])
    git(['push', 'origin', commit + ':' + ref])
    console.log('Published gh-pages', commit)
  }
} finally {
  try { unlinkSync(index) } catch (err) { if (err.code !== 'ENOENT') throw err }
  rmdirSync(folder)
}
