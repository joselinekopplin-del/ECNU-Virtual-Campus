import { build } from 'esbuild'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
const dir = '.tmp/audit'
mkdirSync(dir, { recursive: true })
const require = createRequire(import.meta.url)
const read = f => JSON.parse(readFileSync(f, 'utf8').replace(/^\uFEFF/, ''))
const data = read('public/data/campus.json'),
  network = read('public/data/navigation.json')
for (const item of ['bridges', 'railway']) {
  const output = resolve(dir, item + '.cjs')
  await build({
    entryPoints: ['src/scene/' + item + '/audit.ts'],
    bundle: true,
    platform: 'node',
    external: ['three'],
    format: 'cjs',
    outfile: output,
  })
  const mod = require(output)
  const stats =
    item === 'bridges'
      ? await mod.auditBridges(data, network)
      : await mod.auditRailway(data, network, read('data/source/underpasses.json'))
  writeFileSync('docs/' + item + '-audit.json', JSON.stringify(stats, null, 2) + '\n')
  console.log(item, 'OK')
}
for (const [label, file] of [
  ['athletics', 'src/scene/athletics/audit.mjs'],
  ['administration', 'src/scene/administration/audit.mjs'],
  ['landmarks', 'research/architecture/audit.mjs'],
]) {
  let p = spawnSync(process.execPath, [file], { encoding: 'utf8', windowsHide: true })
  if (p.status !== 0) {
    console.error(p.stderr.slice(-1200))
    throw Error('Audit failed: ' + label)
  }
  writeFileSync('docs/' + label + '-check.txt', p.stdout)
  console.log(label, 'OK')
}
