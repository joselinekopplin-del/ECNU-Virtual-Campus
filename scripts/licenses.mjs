import { readFileSync, writeFileSync } from 'node:fs'
let text = 'ECNU Virtual Campus — bundled third-party notices\n'
for (const [name, p] of [
  ['Three.js', 'three/LICENSE'],
  ['Lucide', 'lucide/LICENSE'],
  ['meshoptimizer', 'meshoptimizer/LICENSE.md'],
  ['Basis Universal (Binomial, LLC) — Apache License 2.0', '@gpu-tex-enc/basis/LICENSE'],
]) {
  text += '\n\n' + name + '\n' + '='.repeat(35) + '\n\n' + readFileSync('node_modules/' + p, 'utf8')
}
text += '\n\nCC0 texture sources\n'
for (const p of JSON.parse(readFileSync('data/materials/manifest.json', 'utf8')))
  text += p.asset + ' — ' + p.layer + ' · ' + p.license + '\n'
writeFileSync('public/third-party.txt', text)
