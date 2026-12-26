/** Offline model interchange. This exporter does not participate in the web load sequence. */
import * as T from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { loadData } from '../src/data'
import { signsMesh } from '../src/scene/models'
import { buildLandmark } from '../src/scene/landmarks'
import { buildTeaching } from '../src/scene/teaching'
import { buildEastern } from '../src/scene/eastern'
import { buildSouthern } from '../src/scene/southern'
import { buildAdministration } from '../src/scene/administration'
import { buildAthletics } from '../src/scene/athletics'
import { buildBridges } from '../src/scene/bridges'
import { buildRailway } from '../src/scene/railway'
import { treeForm } from '../src/scene/trees'
import { Batch } from './geometry.mjs'
import { building, separate } from './buildings.mjs'
const srgb = new T.Color(),
  regular = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.79 })
regular.name = 'ECNU · 色板'
const glass = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.235, metalness: 0.36 })
glass.name = 'ECNU · 玻璃'
function localize(g: T.BufferGeometry) {
  // Convert the interactive renderer's sRGB storage to linear, including its fixed spring grass.
  const color = g.getAttribute('color'),
    custom = g.getAttribute('uv')
  if (!color) return
  const cols = new Uint8Array(4 * color.count)
  for (let i = 0; i < color.count; i++) {
    if (custom && custom.getX(i) === 6) srgb.setRGB(0.239, 0.356, 0.128)
    else srgb.setRGB(color.getX(i), color.getY(i), color.getZ(i), T.SRGBColorSpace)
    cols.set([Math.round(srgb.r * 255), Math.round(srgb.g * 255), Math.round(srgb.b * 255), 255], i * 4)
  }
  g.setAttribute('color', new T.Uint8BufferAttribute(cols, 4, true))
  g.deleteAttribute('uv')
}
function basic(b) {
  const geo = new Batch()
  building(geo, b, 1, [])
  const raw = new T.BufferGeometry()
  raw.setAttribute('position', new T.Float32BufferAttribute(geo.p, 3))
  raw.setAttribute('normal', new T.Float32BufferAttribute(geo.n, 3))
  raw.setAttribute('color', new T.Uint8BufferAttribute(geo.c, 4, true))
  raw.setAttribute('uv', new T.Float32BufferAttribute(geo.uv, 2))
  const transparent = [],
    opaque = []
  for (let k = 0; k < geo.i.length; k += 3) {
    const [a, c, d] = geo.i.slice(k, k + 3)
    ;(geo.uv[2 * a] === 1 ? transparent : opaque).push(a, c, d)
  }
  raw.setIndex(opaque.concat(transparent))
  raw.addGroup(0, opaque.length, 0)
  if (transparent.length) raw.addGroup(opaque.length, transparent.length, 1)
  localize(raw)
  const m = new T.Mesh(raw, [regular, glass])
  return m
}
function rebase(root, c) {
  for (let v of root.children) {
    if (v.isMesh) v.geometry.translate(-c[0], 0, -c[1])
  }
  root.position.set(c[0], 0, c[1])
}
async function compile() {
  const data = await loadData(),
    c = data.campus,
    world = new T.Scene()
  world.name = '华东师范大学闵行校区'
  const info = {
    originWgs84: c.origin,
    axes: 'X east, Y up, Z south',
    units: 'metre',
    attribution: c.attribution,
    staticRepresentation: true,
  }
  world.userData = info
  let shapes = 0,
    total = 0
  const groups = new Map()
  function add(name, obj) {
    if (!groups.has(name)) {
      const p = new T.Group()
      p.name = name
      groups.set(name, p)
      world.add(p)
    }
    groups.get(name).add(obj)
  }
  for (const p of c.buildings) {
    if (['stand', 'gym'].includes(p.profile)) continue
    let obj
    if (p.profile === 'admin') obj = buildAdministration(p, 1)
    else if (p.profile === 'teaching') obj = buildTeaching(p, 1)
    else if (['finance', 'language', 'humanities'].includes(p.profile)) obj = buildEastern(p, 1)
    else if (['greenchem', 'coast'].includes(p.profile)) obj = buildSouthern(p, 1)
    else if (separate.includes(p.profile))
      obj = buildLandmark(p.profile, {
        center: p.center,
        rings: p.rings.map(r => r[0]),
        angle: p.angle,
        height: p.height,
        lod: 1,
      })
    else {
      obj = new T.Group()
      obj.add(basic(p))
    }
    rebase(obj, p.center)
    obj.name = p.name + ' · ' + p.id
    obj.userData = {
      id: p.id,
      name: p.name,
      anchor: p.center,
      height: p.height,
      levels: p.levels,
      basis: p.basis,
      profile: p.profile,
      source: p.source,
    }
    add(p.category, obj)
    shapes++
  }
  const plate = signsMesh(data)
  plate.name = '统一标识'
  add('场地与标识', plate)
  add('桥梁与滨水平台', buildBridges(c.decks, 1))
  add('北侧专用线', buildRailway(c.rail, 1))
  add(
    '运动场与体育馆',
    buildAthletics(
      c.fields,
      c.buildings.find(q => q.profile === 'stand'),
      c.buildings.find(q => q.profile === 'gym'),
      1,
    ),
  )
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  for (const desc of data.models.site) {
    const { scene } = await loader.loadAsync(desc.path)
    const local = new T.Group()
    local.name = desc.key
    for (let node of [...scene.children]) local.add(node)
    local.traverse(o => {
      if (o.isMesh) {
        localize(o.geometry)
        o.material = regular
      }
    })
    add('场地与公共设施', local)
  }
  const loop = r => r.map(([x, z]) => new T.Vector2(x, -z))
  const water = new T.ShapeGeometry(
    c.water.map(r => {
      let s = new T.Shape(loop(r[0]))
      s.holes = r.slice(1).map(g => new T.Path(loop(g)))
      return s
    }),
  )
  water.rotateX(-Math.PI / 2)
  water.translate(0, -0.95, 0)
  const river = new T.Mesh(
    water,
    new T.MeshStandardMaterial({ color: 0x5f9493, roughness: 0.27, metalness: 0.12, side: T.DoubleSide }),
  )
  river.name = '樱桃河及支流'
  add('场地与公共设施', river)
  // Reuse a mesh per species. Instances keep the actual projected stems, scale and orientation.
  const image = await new T.TextureLoader().loadAsync('textures/shoot.webp')
  const mask = document.createElement('canvas')
  mask.width = mask.height = 512
  const context = mask.getContext('2d')
  context.drawImage(image.image, 0, 0)
  context.fillStyle = 'white'
  context.fillRect(0, 0, 7, 7)
  const tex = new T.CanvasTexture(mask)
  tex.colorSpace = T.NoColorSpace
  for (let k = 0; k < 6; k++) {
    const trees = data.landscape.trees.filter(t => t[4] === k)
    const g = treeForm(1),
      pos = g.getAttribute('position'),
      uv = g.getAttribute('uv'),
      twig = g.getAttribute('twig')
    const cols = []
    for (let i = 0; i < pos.count; i++) {
      const isLeaf = twig.getX(i) >= 0
      let x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i)
      if (k === 5) y = y * 1.22 - 0.401
      if (k === 3) {
        x *= 1.46 - y * 1.14
        z *= 1.46 - y * 1.14
      }
      pos.setXYZ(i, x, y, z)
      const shade = twig.getY(i)
      const color = new T.Color(
        isLeaf ? [0x80a052, 0x799452, 0xf8c4cc, 0x47734c, 0x90a74a, 0x718d40][k] : 0x644c37,
      ).multiplyScalar(shade)
      cols.push(color.r, color.g, color.b)
      if (!isLeaf) uv.setXY(i, 0.004, 0.996)
    }
    g.deleteAttribute('twig')
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
    const mat = new T.MeshStandardMaterial({
      map: tex,
      vertexColors: true,
      alphaTest: 0.3,
      side: T.DoubleSide,
      roughness: 0.92,
    })
    const layer = new T.InstancedMesh(g, mat, trees.length)
    const tmp = new T.Object3D()
    for (let i = 0; i < trees.length; i++) {
      const [x, z, h, w, kind, seed] = trees[i]
      tmp.position.set(x, 0, z)
      tmp.scale.set(w, h, w * (0.907 + 0.19 * seed))
      tmp.rotation.y = seed * 11.5
      tmp.updateMatrix()
      layer.setMatrixAt(i, tmp.matrix)
    }
    layer.name = ['行道乔木', '阔叶乔木', '樱花', '针叶乔木', '银杏与小乔木', '灌木'][k]
    add('春季植被', layer)
  }
  world.updateMatrixWorld(true)
  world.traverse(obj => {
    if (!obj.isMesh) return
    const g = obj.geometry
    // Remove runtime-only shader coefficients and commit standard normalized normals.
    g.deleteAttribute('roomLight')
    if (!g.getAttribute('normal')) g.computeVertexNormals()
    g.normalizeNormals()
    if (obj.material?.isShaderMaterial) obj.material = new T.MeshStandardMaterial({ color: 0xcdcfc9 })
    total += (g.index?.count || g.attributes.position.count) / 3
  })
  const exporter = new GLTFExporter()
  const output = await exporter.parseAsync(world, {
    binary: true,
    onlyVisible: true,
    maxTextureSize: 4096,
    trs: true,
  })
  const url = URL.createObjectURL(new Blob([output], { type: 'model/gltf-binary' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'ECNU-Minhang.glb'
  a.click()
  return {
    bytes: output.byteLength,
    buildingGroups: shapes,
    stadiumGroups: 2,
    baseTriangles: total,
    plants: data.landscape.trees.length,
    ...info,
  }
}
window.freezeCampus = compile
