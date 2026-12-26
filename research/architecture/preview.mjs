/**
 * Stand-alone reconstruction QA. Renders in a new headless WebGL 2 process.
 * The app does not read these temporary diagnostic views.
 * node research/architecture/preview.mjs library near
 */
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { readFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
const output = resolve('research/architecture/qa')
mkdirSync(output, {recursive:true})
const kind = process.argv[2] || 'library'
const level = process.argv[3] || 'near'
const L = level === 'far' ? 0 : 1
const scale = Number(process.argv[4] || 1)
const night = process.argv[6] === 'night'
const selected = (process.argv[5] || '').split(',').filter(Boolean)
const ctx = JSON.parse(readFileSync('research/architecture/inputs.json','utf8'))[kind]
ctx.lod = L
const screens = {
  union: [
    [[-82,32,134],[0,9,-8],44],
    [[-58,4,79],[-5,6,28],49],
    [[-116,16,-8],[-17,5,-12],54],
    [[-7,148,53],[-7,4,-7],57],
    [[101,39,-63],[4,6,-3],49],
    [[-99,10,-98],[-50,6,-31],50],
  ],
  xiayu: [
    [[-76,6,22],[-24,6,-1],37],
    [[-44,2,11],[-24,5,5],49],
    [[-42,28,-78],[-3,7,-3],44],
    [[-26,59,69],[1,7,1],41],
    [[62,27,-41],[3,6,-1],45],
    [[-64,3,-15],[-25,4,-6],42],
  ],
  library: [
    [[43,6,169],[44,19,-23],30],
    [[-93,68,90],[25,16,-27],42],
    [[46,2,47],[43,9,-20],55],
    [[154,42,-172],[54,12,-46],36],
    [[64,155,-4],[36,12,-48],56],
  ],
  physics: [
    [[-3,4,106],[-6,8,12],38],
    [[78,34,102],[-3,8,5],38],
    [[-119,46,55],[-6,7,0],39],
    [[3,2,44],[3,6,17],48],
    [[40,105,-62],[-8,8,-4],47],
  ],
  optics: [
    [[-97,5,61],[-41,10,13],44],
    [[-31,43,113],[-1,10,3],42],
    [[-85,1.9,29],[-58,6,14],50],
    [[95,43,-106],[3,10,-10],43],
    [[35,122,58],[-3,7,-5],47],
  ],
  southgate: [
    [[0,1.65,35],[0,1,0],36],
    [[71,24,59],[2,2,1],48],
    [[3,44,119],[1,2,1],37],
    [[16,1.68,-8],[4,1,4],57],
  ],
  westgate: [
    [[0,1.67,-34],[0,5,-65],35],
    [[20,5,-41],[0,5,-65],36],
    [[0,3,16],[0,3.5,-14],37],
    [[24,34,39],[0,2,-29],49],
    [[-9,2,-82],[0,6,-65],46],
  ]
}
const entry = `
import * as T from 'three'
import {Craft} from './src/scene/landmarks/craft.ts'
import {axis} from './src/scene/landmarks/plan.ts'
import {build${kind[0].toUpperCase()+kind.slice(1)}} from './src/scene/landmarks/${kind}.ts'
const kind = '${kind}', ctx = ${JSON.stringify(ctx)}
const r = new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
r.setPixelRatio(1)
r.setSize(innerWidth,innerHeight)
r.shadowMap.enabled = true
r.shadowMap.type = T.PCFShadowMap
r.outputColorSpace=T.SRGBColorSpace
r.toneMapping=T.ACESFilmicToneMapping
r.toneMappingExposure = 1.05
document.body.append(r.domElement)
const s=new T.Scene();s.background=new T.Color(0xbad4ea)
const cam=new T.PerspectiveCamera(45,innerWidth/innerHeight,.25,1500)
const c=new Craft(kind,ctx);build${kind[0].toUpperCase()+kind.slice(1)}(c)
const root=c.finish()
s.add(root)
const zero = new T.Vector3(ctx.center[0],0,ctx.center[1])
const world = a => new T.Vector3(...a).applyAxisAngle(new T.Vector3(0,1,0),-axis(kind,ctx)).add(zero)
const light = new T.DirectionalLight(0xffeed5,2.47)
light.position.copy(world(kind === 'xiayu' || kind === 'union' ? [-90,130,74] : [90,132,108]))
light.target.position.copy(world([10,0,-28]))
light.castShadow=true
Object.assign(light.shadow.camera, {left:-113,right:113,top:115,bottom:-115,near:1,far:400})
light.shadow.mapSize.set(2048,2048)
light.shadow.normalBias=0.032
light.shadow.bias=-0.00013
light.shadow.camera.updateProjectionMatrix()
s.add(light,light.target,new T.HemisphereLight(0xdbe9ff,0xbcb9aa,1.24))
const floor = new T.Mesh(new T.PlaneGeometry(800,800),new T.MeshStandardMaterial({color:0xbdbab3,roughness:.95}))
floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;floor.position.copy(world([0,.067,0]));s.add(floor)
if (${night}) {
 s.background=new T.Color(0x192940)
 light.intensity=0.385
 s.children.filter(o=>o.isHemisphereLight).forEach(o=>o.intensity=.23)
 root.children.forEach(({material:m})=>{
   if(m.userData.window || m.userData.lamp){
     m.emissive.setHex(m.userData.lamp?0xffdf9b:0xffd795).multiplyScalar(m.userData.lamp?2.7:.37)
   }
 })
}
window.testFrame = (p,t,f) => {
cam.position.copy(world(p));cam.lookAt(world(t));cam.fov=f;cam.updateProjectionMatrix()
r.render(s,cam)
return {calls:r.info.render.calls, triangles:r.info.render.triangles, error:r.getContext().getError()}
}
`
const result = await build({stdin:{contents:entry,resolveDir:process.cwd(),loader:'ts'},bundle:true,format:'iife',write:false,platform:'browser',target:'es2022'})
const browser = await chromium.launch({headless:true,channel:'msedge',args:['--enable-gpu','--enable-webgl']})
try {
  const p = await browser.newPage({viewport:{width:Math.round(1040*scale),height:Math.round(645*scale)}})
  p.on('pageerror',err => console.log('PAGE ERROR',err.message))
  p.on('console',m=>{if(m.type()==='error')console.log('ERROR',m.text())})
  await p.setContent('<style>html,body{margin:0;overflow:hidden}</style>')
  await p.addScriptTag({content:result.outputFiles[0].text})
  for(const [i,v] of screens[kind].entries()) {
    if(selected.length&&!selected.includes(String(i))) continue
    const info=await p.evaluate(v=>window.testFrame(...v),v)
    if(info.error)throw new Error('WebGL error '+info.error)
    if(i===0)console.log(kind,level,info)
    await p.screenshot({path:output+'/'+kind+'-'+level+'-'+i+(night?'-night':'')+'.jpg',type:'jpeg',quality:95})
  }
} finally { await browser.close() }
