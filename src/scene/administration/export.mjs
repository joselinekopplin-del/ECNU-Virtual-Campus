/** Refresh the projections consumed by the Python geography builder.
 * Run from the repository root with node src/scene/administration/export.mjs.
 * --check validates the existing snapshot without writing. */
import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { build } from 'esbuild'
const { outputFiles } = await build({
  entryPoints: ['src/scene/administration/plan.ts'],
  write: false,
  bundle: true,
  platform: 'node',
  format: 'esm',
})
const plan = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
const snapshot = 'data/source/administration.json'
const read = p => JSON.parse(readFileSync(p, 'utf8'))
const file = 'public/data/campus.json'
const building = existsSync(file) ? read(file).buildings.find(p => p.id === 'w288190701') : undefined
const place = building || { center: plan.TOWER, rings: [[[]]], height: 47.2 }
const round = ring => ring.map(([x, z]) => [+x.toFixed(3), +z.toFixed(3)])
const solids = plan.getAdministrationSolids(place).map(round)
const parking = round(plan.getAdministrationParking(place))
const data = { solids, parking }
const spaces = plan.parkingSpaces()
assert.equal(new Set(spaces.map(s => s.id)).size, 90)
assert.equal(spaces.length, 90)
assert.equal(spaces.filter(s => s.accessible).length, 2)
assert(!!solids[0] && solids[0].length > 16)
if (process.argv.includes('--check')) assert.deepEqual(read(snapshot), data)
else writeFileSync(snapshot, JSON.stringify(data, null, 2) + '\n')
console.log({
  model: 'w288190701',
  solidRings: solids.length,
  parkingPoints: parking.length,
  stalls: spaces.length,
  accessible: spaces.filter(s => s.accessible).length,
  parked: plan.getAdministrationParkingObstacles(place).length,
})
