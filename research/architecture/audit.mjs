/**
 * Regression checks against the metric plans. Does not require a display.
 * Run from the project root with Node 24+. Authoring GLBs must already exist.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { Vector3, Raycaster, MeshStandardMaterial } from 'three'
import { buildLandmark, getLandmarkFootprints } from '../../src/scene/landmarks/index.ts'
import { axis } from '../../src/scene/landmarks/plan.ts'
const read = f => JSON.parse(readFileSync(f,'utf8').replace(/^\uFEFF/,''))
const root = 'research/architecture/'
const input = read(root+'inputs.json')
const masks = read(root+'solid.json')
const files = read('models/landmarks/manifest.json').records
const report={description:'Geometry checks for both reference levels. Node has no canvas. Label triangles counted separately from the renderer-specific GLB.',records:{}}
const probes = {
  westgate: [[0,1.66,-60,0,0,-1,10,false],[-6.05,1.66,-60,0,0,-1,10,false],[6.05,1.66,-60,0,0,-1,10,false],
    [3.225,1.66,-60,0,0,-1,10,true],[8.775,1.66,-60,0,0,-1,10,true],[0,1.66,5,0,0,-1,10,true]],
  southgate: [[0,1.07,8,0,0,-1,13,true],[-22,1.66,14,0,0,-1,22,false],[22,1.66,14,0,0,-1,22,false],
    [37.5,1.66,10,0,0,-1,17,true]],
  union:[[-6,5,59,0,0,-1,27,true],[-43,35,-13,0,-1,0,35,true],[28,33,-6,0,-1,0,33,true]],
  xiayu:[[-61,6,11,1,0,0,44,true],[10.4,34,8,0,-1,0,32,true],[4,5.9,-42,0,0,1,61,true]],
  library:[[0,15,26,0,0,-1,16,true],[43,7.5,25,0,0,-1,72,true]],
  physics:[[3.1,3.28,34,0,0,-1,20,true],[24,27,-16,0,-1,0,26,false]],
  optics:[[-75,1.66,12,1,0,0,19,true],[37,31,-3,0,-1,0,30,false]],
}
for(const [k,v] of Object.entries(input)){
 const solid=getLandmarkFootprints(k,v)
 assert.equal(solid.length,masks[k].length)
 for (const [j,path] of solid.entries()){
  assert.equal(path.length,masks[k][j].length)
  for(const [i,q] of path.entries()){
   const p=masks[k][j][i]
   assert(Math.hypot(p[0]-q[0],p[1]-q[1])<.0008,k+' collision geometry differs from the stored survey')
  }
 }
 const out={}
 for(const lod of [0,1]){
  const g=buildLandmark(k,{...v,lod})
  g.updateMatrixWorld(true)
  let n=0, bad=0, duplicate=0, inverted=0
  for(const mesh of g.children){
   assert(mesh.material instanceof MeshStandardMaterial)
   const buf=mesh.geometry
   const pos=buf.getAttribute('position'), normals=buf.getAttribute('normal')
   const idx=buf.index.array
   assert.equal(idx.length%3,0)
   const seen=new Set()
   for(let i=0;i<idx.length;i+=3){
    const p=[0,1,2].map(j=>new Vector3().fromBufferAttribute(pos,idx[i+j]))
    const key=p.map(v=>v.toArray().join(',')).sort().join('|')
    if(seen.has(key))duplicate++
    seen.add(key)
    const nrm=new Vector3().fromBufferAttribute(normals,idx[i])
    const face=p[1].sub(p[0]).cross(p[2].sub(p[0]))
    if(!Number.isFinite(face.length()) || face.length()<2e-10)bad++
    if(face.dot(nrm)<0)inverted++
    n++
   }
  }
  assert.equal(bad,0,k+' degenerate geometry')
  assert.equal(inverted,0,k+' reversed normal')
  assert.equal(duplicate,0,k+' duplicate faces')
  assert(n<(lod?50000:10000),k+' detail budget')
  for(const [x,y,z,dx,dy,dz,distance,yes] of probes[k]){
   const up=new Vector3(0,1,0), th=axis(k,v)
   const origin=new Vector3(x,y,z).applyAxisAngle(up,-th).add(new Vector3(v.center[0],0,v.center[1]))
   const heading=new Vector3(dx,dy,dz).applyAxisAngle(up,-th)
   const ray=new Raycaster(origin,heading,0,distance)
   const hits=ray.intersectObject(g,true)
   assert.equal(Boolean(hits.length),yes,k+' ray probe '+[x,y,z])
  }
  const labels=g.userData.signs
  const signTriangles=labels.reduce((m,item)=>m+(lod&&item.brush?4:2),0)
  const triangles=n+signTriangles
  if(lod) assert.equal(triangles,files[k].triangles,k+' GLB snapshot out of date')
  out[lod?'near':'far']={triangles,meshBatches:g.children.length+1,signTriangles,degenerate:bad,duplicates:duplicate,reversed:inverted,
    probeCount:probes[k].length}
  g.children.forEach(o=>{o.geometry.dispose();o.material.dispose()})
 }
 report.records[k]=out
 console.log(k,out.far.triangles,'far',out.near.triangles,'near')
}
writeFileSync(root+'geometry-audit.json',JSON.stringify(report,null,2)+'\n')
