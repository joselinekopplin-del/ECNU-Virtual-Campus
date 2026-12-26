/**
 * Authoring snapshots: preserve the real-time geometry and the local typeface
 * in embedded PNG sign atlases. No network requests, scene, camera or lights.
 * Usage (from project root):
 *   node research/architecture/export.mjs
 *   node research/architecture/export.mjs library westgate
 */
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { NodeIO } from '@gltf-transform/core'
import { dedup, weld } from '@gltf-transform/functions'

const source = 'research/architecture/inputs.json'
const destination = 'models/landmarks'
const ctx = JSON.parse(readFileSync(source, 'utf8').replace(/^\uFEFF/,''))
const label = {
  library:'图书馆', physics:'物理楼', optics:'光学大楼', southgate:'东川路南门', westgate:'光华门',
  union:'大学生活动中心', xiayu:'夏雨厅',
}
const requested = process.argv.slice(2)
const keys = requested.length ? requested : Object.keys(ctx)
if(keys.some(k => !Object.hasOwn(ctx,k))) throw new Error('Expected: '+Object.keys(ctx).join(', '))
mkdirSync(destination, {recursive:true})
const manifestFile = resolve(destination,'manifest.json')
const manifest = existsSync(manifestFile)
  ? JSON.parse(readFileSync(manifestFile,'utf8'))
  : {format:'glTF 2.0', units:'m', longitude:121.44953, latitude:31.03291, projection:'WGS84 / local azimuthal equidistant',
     axes:['east','up','south'], origin:'Campus projected origin. Root node translated to the landmark pivot. Vertices are local to its pivot.',
     scope:'Static geometry, PBR vertex colours and embedded PNG lettering. Time-dependent shaders are browser only.',
     osm:'© OpenStreetMap contributors, ODbL 1.0. https://www.openstreetmap.org/copyright',
     references:'../../docs/LANDMARKS.md', records:{}}
const bundle = await build({
  stdin:{resolveDir:process.cwd(),loader:'ts',contents:`
    import * as T from 'three'
    import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
    import { buildLandmark } from './src/scene/landmarks/index.ts'
    const exporter = new GLTFExporter()
    const b64 = data => {
      const bytes = new Uint8Array(data)
      let out=''
      for(let i=0;i<bytes.length;i+=0x6000) out+=btoa(String.fromCharCode(...bytes.subarray(i,i+0x6000)))
      return out
    }
    window.exportOne = async ({kind,ctx,name}) => {
      const root = buildLandmark(kind,{...ctx,lod:1})
      const center = new T.Vector3(ctx.center[0],0,ctx.center[1])
      const labels = root.userData.signs
      const bounds = new T.Box3().setFromObject(root)
      const count = root.children.reduce((sum,m)=>sum+m.geometry.index.count/3,0)
      root.name = name+' · '+kind
      root.userData = {
        landmark:kind,displayName:name,source:ctx.source||[],
        originWgs84:[121.44953,31.03291],axes:'X east, Y up, Z south',unit:'metre',
        campusPosition:center.toArray(),signText:labels.map(s=>s.text),
        attribution:'© OpenStreetMap contributors. Geometry reconstructed from OSM outlines and visual inspection.'
      }
      for(const mesh of root.children){
        mesh.geometry.translate(-center.x,0,-center.z)
        mesh.geometry.deleteAttribute('roomLight')
        mesh.material.userData={}
        mesh.material.emissive.setHex(0x000000)
        mesh.material.needsUpdate=true
        mesh.geometry.computeBoundingBox()
        mesh.geometry.computeBoundingSphere()
      }
      root.position.copy(center)
      const scene = new T.Scene()
      scene.name='ECNU Minhang Campus'
      scene.add(root)
      scene.updateMatrixWorld(true)
      const data = await exporter.parseAsync(scene,{binary:true,onlyVisible:true,trs:true,truncateDrawRange:true,maxTextureSize:2048})
      const out = {binary:b64(data),counts:{triangles:count,meshCount:root.children.length,signs:labels.map(s=>s.text)},
                   bounds:[bounds.min.toArray(),bounds.max.toArray()]}
      for(const m of root.children){m.geometry.dispose();m.material.map?.dispose();m.material.dispose()}
      return out
    }
  `},
  bundle:true,platform:'browser',format:'iife',target:'es2022',write:false,
})
const browser = await chromium.launch({headless:true, channel:process.env.ECNU_BROWSER || 'msedge'})
try {
  const tab = await browser.newPage({viewport:{width:32,height:32}})
  tab.on('pageerror', err=>console.error(err.message))
  await tab.setContent('<meta charset="utf-8"><title>GLB export</title>')
  await tab.addScriptTag({content:bundle.outputFiles[0].text})
  const io = new NodeIO()
  for (const kind of keys) {
    const name=label[kind]
    const output = await tab.evaluate(args=>window.exportOne(args),{kind,ctx:ctx[kind],name})
    const doc = await io.readBinary(Buffer.from(output.binary,'base64'))
    await doc.transform(dedup(),weld())
    const scene=doc.getRoot()
    const meshes=scene.listMeshes()
    const images=scene.listTextures()
    const counts=output.counts
    if(images.length!==1 || images[0].getMimeType()!=='image/png') throw new Error(kind+': missing local sign atlas')
    if(meshes.length!==counts.meshCount) throw new Error(kind+': mesh count mismatch')
    const tri=meshes.flatMap(m=>m.listPrimitives()).reduce((s,p)=>s+p.getIndices().getCount()/3,0)
    if(tri!==counts.triangles) throw new Error(kind+': triangle count mismatch '+tri+' != '+counts.triangles)
    const glb=await io.writeBinary(doc)
    const bytes=glb.length
    const file=kind+'.glb'
    writeFileSync(resolve(destination,file),glb)
    const read=await io.read(resolve(destination,file))
    if(read.getRoot().listMeshes().length!==meshes.length) throw new Error(kind+': invalid GLB round trip')
    const position=[ctx[kind].center[0],0,ctx[kind].center[1]]
    const bounds=output.bounds.map(pt=>pt.map(n=>+n.toFixed(4)))
    manifest.records[kind]={file,name,position,bounds,triangles:tri,meshes:meshes.length,bytes,
      materials:scene.listMaterials().map(m=>m.getName()),signs:counts.signs,embeddedPng:images[0].getSize()}
    console.log(kind,tri,'triangles,',meshes.length,'meshes,',(bytes/1048576).toFixed(2),'MiB')
  }
  writeFileSync(manifestFile,JSON.stringify(manifest,null,2)+'\n','utf8')
} finally {await browser.close()}
