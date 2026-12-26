export * from './geometry.mjs'
import { Document, NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression } from '@gltf-transform/extensions'
import { MeshoptEncoder } from 'meshoptimizer'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
await MeshoptEncoder.ready
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
// Meshopt uses delta and entropy compression without requiring a decoder specific to this project.
export async function exportBatch(mesh, file, tagName) {
  if (!mesh.tris) return null
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < mesh.p.length; i++) {
    let v = mesh.p[i]
    if (!Number.isFinite(v)) throw Error('invalid vertex ' + file)
    let k = i % 3
    min[k] = Math.min(min[k], v)
    max[k] = Math.max(max[k], v)
  }
  const center = min.map((v, i) => Math.round((v + max[i]) * 0.5))
  let positions = new Float32Array(mesh.p.length)
  for (let i = 0; i < mesh.p.length; i++)
    positions[i] = Math.round((mesh.p[i] - center[i % 3]) * 1000) / 1000
  // Explicit vertex quantization of directions and custom surface IDs improves the meshopt stream.
  const doc = new Document(),
    buf = doc.createBuffer(),
    layer = doc.createScene('ECNU')
  function acc(type, arr, n = false) {
    return doc.createAccessor().setType(type).setArray(arr).setBuffer(buf).setNormalized(n)
  }
  const norm = Float32Array.from(mesh.n, v => Math.round(v * 1024) / 1024)
  const uv = Float32Array.from(mesh.uv, v => Math.round(v * 255) / 255)
  const ind = mesh.p.length / 3 < 65535 ? new Uint16Array(mesh.i) : new Uint32Array(mesh.i)
  const prim = doc
    .createPrimitive()
    .setIndices(acc('SCALAR', ind))
    .setAttribute('POSITION', acc('VEC3', positions))
    .setAttribute('NORMAL', acc('VEC3', norm))
    .setAttribute('COLOR_0', acc('VEC4', new Uint8Array(mesh.c), true))
    .setAttribute('TEXCOORD_0', acc('VEC2', uv))
  const mat = doc.createMaterial('Campus · ' + tagName).setRoughnessFactor(0.81)
  prim.setMaterial(mat)
  const node = doc
    .createNode(tagName)
    .setTranslation(center)
    .setMesh(doc.createMesh(tagName).addPrimitive(prim))
  layer.addChild(node)
  doc.getRoot().setDefaultScene(layer)
  doc
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE })
  const bytes = await io.writeBinary(doc)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, bytes)
  return { path: file.replace('public/', ''), tris: mesh.tris, size: bytes.length, min, max }
}
