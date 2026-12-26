import { type Color, type MeshStandardMaterial } from 'three'

/**
 * Reuse the lamp material's time-dependent emission from the campus atmosphere.
 * Analytic pools approximate the eight large floodlights without adding shadow
 * cameras or a scene-wide array of point lights. Positions use baked world metres.
 */
export function athleticLighting(m: MeshStandardMaterial, key: string, lamp: Color) {
  const windows = key === 'glass'
  const surface = key === 'ground' || key === 'paint'
  if (!windows && !surface && key !== 'metal' && key !== 'stone' && key !== 'letters') return
  m.customProgramCacheKey = () =>
    windows ? 'ecnu-athletics-glass-v1' : surface ? 'ecnu-athletics-turf-v1' : 'ecnu-athletics-seats-v1'
  m.onBeforeCompile = shader => {
    shader.uniforms.athleticLamp = { value: lamp }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAthleticsPosition;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAthleticsPosition = position;')
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <common>',
      `#include <common>
      varying vec3 vAthleticsPosition;
      uniform vec3 athleticLamp;
      float athleticsBeam(vec2 pos, vec2 center, vec2 axis){
        vec2 d=pos-center;
        vec2 p=abs(vec2(dot(d,axis),dot(d,vec2(-axis.y,axis.x))));
        vec2 delta=(p-vec2(19.5,32.0))*vec2(.022,.021);
        float f=1./(1.+dot(delta,delta));
        return f*f;
      }
      float athleticsRoom(vec3 p){
        vec3 room=floor(p*vec3(.16,.29,.16)+vec3(.2,-.08,.21));
        vec3 a=fract(room*vec3(.1097,.1937,.1339));
        a+=dot(a,a.zxy+19.19);
        return fract((a.x+a.y)*a.z);
      }
    `,
    )
    const lit = windows
      ? `
      vec3 point=vAthleticsPosition;
      float room=athleticsRoom(point);
      // The main college entrance is a continuous, several-storey glass atrium.
      bool atrium=abs(point.x-5.98)<11.7&&abs(point.z+335.20)<2.06;
      if(atrium) room=.47+.143*sin(point.x*.24)+.083*cos(point.y*.74);
      // Vary occupancy by hall and level. Curtain walls remain partly dark at night.
      totalEmissiveRadiance *= (.015+smoothstep(.23,.53,room)*(.24+.56*room));
    `
      : `
      if(athleticLamp.r>.00001) {
        vec2 p=vAthleticsPosition.xz;
        float beam=athleticsBeam(p,vec2(214.06,-349.92),vec2(.999948,.010182))
                  +athleticsBeam(p,vec2(-550.95,-210.29),vec2(.990137,-.140108));
        float factor=${surface ? '.105+.59*beam' : '.046+.29*beam'};
        vec2 lobby=(p-vec2(5.96,-331.6))*vec2(.119,.135);
        factor+=.24/(1.+dot(lobby,lobby));
        vec3 wash=vec3(.96,.97,1.)*clamp(athleticLamp.r*.37037,0.,1.);
        totalEmissiveRadiance += diffuseColor.rgb * factor * wash;
      }
    `
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n' + lit,
    )
  }
}
