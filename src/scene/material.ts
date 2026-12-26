import * as T from 'three'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import { asset } from '../data'
import { WeatherSystem } from './atmosphere'
export async function campusMaterial(r: T.WebGLRenderer, weather: WeatherSystem) {
  const loader = new KTX2Loader().setTranscoderPath(asset('lib/basis/')).setWorkerLimit(2).detectSupport(r)
  const [ground, structure, land] = await Promise.all([
    loader.loadAsync(asset('textures/ground.ktx2')),
    loader.loadAsync(asset('textures/structure.ktx2')),
    new T.TextureLoader().loadAsync(asset('textures/land.webp')),
  ])
  for (let t of [ground, structure]) {
    t.colorSpace = T.NoColorSpace
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.anisotropy = Math.min(r.capabilities.getMaxAnisotropy(), 4)
    t.needsUpdate = true
  }
  land.colorSpace = T.NoColorSpace
  land.flipY = false
  land.needsUpdate = true
  loader.dispose()
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.84,
    metalness: 0.032,
    side: T.FrontSide,
  })
  mat.name = 'ECNU / layered exterior'
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, {
      groundMap: { value: ground },
      buildingMap: { value: structure },
      landMap: { value: land },
      uRain: weather.uniforms.rain,
      uSeason: weather.uniforms.season,
      uNight: weather.uniforms.night,
    })
    s.vertexShader =
      `
varying vec3 wPos;
varying vec3 wNorm;
varying vec2 surf;
` +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 wPos=(modelMatrix*vec4(position,1.)).xyz;
 wNorm=normalize(mat3(modelMatrix)*normal);
 surf=uv;
 vColor.rgb=pow(max(vColor.rgb,vec3(.0001)),vec3(2.2));
 `,
      )
    s.fragmentShader =
      `
varying vec3 wPos;
varying vec3 wNorm;
varying vec2 surf;
uniform float uNight,uRain,uSeason;
uniform sampler2D groundMap,buildingMap,landMap;
float lines(float x, float w) {
 float d=abs(fract(x+.5)-.5);
 float pixel=max(.0001,fwidth(x));
 return (1.-smoothstep(w*.3,w+pixel,d))*(1.-smoothstep(.22,.62,pixel));
}
` +
      s.fragmentShader.replace(
        '#include <metalnessmap_fragment>',
        `
 #include <metalnessmap_fragment>
 float surface=floor(surf.x+.5);
 float var=surf.y;
 float distCam=length(vViewPosition);
 vec2 mXZ=wPos.xz;
 vec3 scan=texture2D(landMap,mXZ/2048.+.5).rgb;
 float shade=scan.r;
 if(max(abs(wPos.x),abs(wPos.z))>1022.)shade=1.;
 // Local ground material, matched to the metre-scale paving and planting plan.
 if(surface==6.){
   vec3 grass=vec3(.327,.393,.156);
   if(uSeason<.5)grass=vec3(.239,.356,.128);
   else if(uSeason<1.5)grass=vec3(.156,.259,.093);
   else if(uSeason<2.5)grass=vec3(.326,.292,.124);
   else grass=vec3(.327,.316,.221);
   float root=texture2D(groundMap,mXZ*.118).r;
   float fleck=texture2D(groundMap,mXZ*.67).r;
   float grainMask=texture2D(groundMap,mat2(.71,.7,-.7,.71)*mXZ*.016).r;
   float big=texture2D(buildingMap,mXZ*.0043).b;
   grass*=.995+.49*(root-.5)+.41*(grainMask-.5)+.32*(fleck-.5)+.39*(big-.5);
   grass*=1.0-.24*scan.g+.09*scan.b;
   grass*=1.-.04*step(.5,fract((wPos.x*.95-wPos.z*.312)*.135))*scan.b;
   diffuseColor.rgb=grass*pow(shade,1.61);
   roughnessFactor=.94;
 }else if(surface==7.){
   float blend=texture2D(groundMap,mXZ*.205).g;
   float stones=texture2D(groundMap,mXZ*1.3).g;
   diffuseColor.rgb*=mix(.87,1.10,blend)*(.75+.50*stones)*shade;
   roughnessFactor=.91-uRain*.57;
 }else if(surface==8.||surface==9.||surface==12.){
   vec2 tile=mat2(.95,.312,-.312,.95)*mXZ*(surface==9.?1.12:1.98);
   float seam=max(lines(tile.x+step(.5,fract(tile.y*.5))*.5,.011),lines(tile.y,.013));
   float bit=texture2D(groundMap,tile*.227).b;
   diffuseColor.rgb*=(.84+.33*bit)*(1.-seam*.18)*shade;
   roughnessFactor=.81-uRain*.53;
 }else if(surface==1.){
   float curtains=mod(floor(var*17.),4.);
   float glow=smoothstep(.44,.61,var)*uNight;
   float shades=lines(wPos.y*6.,.144)*.11;
   diffuseColor.rgb*=.92-shades;
   diffuseColor.rgb*=mix(.71,1.,smoothstep(.02,5.,wPos.y));
   metalnessFactor=.44;roughnessFactor=.175+curtains*.022;
   vec3 viewRay=normalize(wPos-cameraPosition);
   float skyPart=smoothstep(-.31,.42,reflect(viewRay,wNorm).y);
   totalEmissiveRadiance+=vec3(.026,.043,.057)*skyPart*(1.-uNight);
   totalEmissiveRadiance+=vec3(1.,.663,.348)*glow*(.68+curtains*.19)*(1.-shades*1.95);
 }else if(surface==10.){
   totalEmissiveRadiance+=vec3(1.,.72,.395)*uNight*3.8;
 }else if(surface==5.){
   roughnessFactor=.41;metalnessFactor=.34;
 }else if(surface==16.){
   vec2 tile=vec2(dot(wPos.xz,vec2(wNorm.z,-wNorm.x))*.80,wPos.y*1.34);
   float seam=max(lines(tile.x,.011),lines(tile.y,.018));
   diffuseColor.rgb*=(.92+.17*texture2D(buildingMap,tile*.11).g)*(1.-seam*.25)*mix(.78,1.,smoothstep(0.,3.,wPos.y));
   roughnessFactor=.62;
 }else if(surface==2.||surface==3.||surface==4.||surface==15.){
   vec2 base=vec2(dot(wPos.xz,vec2(wNorm.z,-wNorm.x)),wPos.y);
   if(abs(wNorm.y)>.5)base=mXZ;
   vec3 grain=texture2D(buildingMap,base*vec2(.258,.37)).rgb;
   float textureFactor=surface==2.?grain.r:grain.g;
   float edge=surface==4.?max(lines(base.x/3.,.004),lines(base.y/3.,.004)):0.;
   if(surface==15.)edge=max(lines(base.x*1.7+step(.5,fract(base.y*1.2))*.5,.012),lines(base.y*2.4,.022));
   diffuseColor.rgb*=(.82+.36*textureFactor)*(1.-.15*edge);
   if(surface!=4.)diffuseColor.rgb*=mix(.71+.21*shade,1.,smoothstep(0.,3.,wPos.y));
   roughnessFactor=surface==4.?.91:.79;
 }else if(surface==13.){
   diffuseColor.rgb*=.85;
   if(abs(wNorm.y)<.2&&wPos.y>=1.){
     vec2 unit=vec2(dot(wNorm.zx*wPos.xz,vec2(1.,-1.))*.347,wPos.y/3.66);
     float strip=smoothstep(.24,.36,abs(fract(unit.x)-.5));
     diffuseColor.rgb*=1.-(.88-strip)*.084*(1.-smoothstep(410.,1130.,distCam));
   }
 }else if(surface==14.)diffuseColor.rgb*=shade;
 if(uRain>.5&&surface!=1.){
   diffuseColor.rgb*=.87;
   roughnessFactor*=.84;
 }
 `,
      )
  }
  mat.customProgramCacheKey = () => 'ECNU-layers-3'
  return mat
}
