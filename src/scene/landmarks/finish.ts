/** Small, deterministic finish details for externally lit PBR materials. */
import type { MeshStandardMaterial } from 'three'

/**
 * WeatherSystem still controls the global colour and strength of night lamps.
 * Per-pane coefficients keep the entire drum from glowing as a single lamp.
 * They are generated once per quad, never resampled across frames.
 */
export function shadeGlazing(material: MeshStandardMaterial) {
  material.userData.window = true
  material.customProgramCacheKey = () => 'ecnu-glazing-2'
  material.onBeforeCompile = shader => {
    shader.vertexShader =
      `
      attribute float roomLight;
      varying vec2 vRoom;
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vRoom = vec2(roomLight, position.y);
    `,
      )
    shader.fragmentShader =
      'varying vec2 vRoom;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      float louverPx = fwidth(vRoom.y) * 7.25;
      float weave = abs(fract(vRoom.y * 7.25) - .5);
      float blinds = (1. - smoothstep(.045, .133 + louverPx, weave)) * (1. - smoothstep(.06, .69, louverPx));
      vec3 lampTint = mix(vec3(.71, .83, 1.03), vec3(1.07, .95, .77), fract(vRoom.x * 6.61));
      totalEmissiveRadiance *= lampTint * vRoom.x * (1. - .36 * blinds);
      diffuseColor.rgb *= (1. - .045 * blinds) * mix(.80, 1., smoothstep(.1, 3.4, vRoom.y));
    `,
      )
  }
}

/** Fine mineral grain fades out before the individual grains project below a pixel. */
export function shadeStone(
  material: MeshStandardMaterial,
  gate?: { x: number; z: number; c: number; s: number; west: boolean },
) {
  material.customProgramCacheKey = () => (gate ? 'ecnu-gate-stone-3' : 'ecnu-stone-2')
  if (gate) material.userData.window = true
  material.onBeforeCompile = shader => {
    shader.vertexShader =
      'varying vec3 vMasonry;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vMasonry = position;
    `,
      )
    shader.fragmentShader =
      `
      varying vec3 vMasonry;
      float masonryHash(vec3 p) {
        p = fract(p * vec3(.1031, .1030, .0973));
        p += dot(p, p.zyx + 31.32);
        return fract((p.x + p.z) * p.y);
      }
    ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float pixelSize = length(fwidth(vMasonry));
      float relief = (masonryHash(floor(vMasonry * 28.)) - .5) * (1. - smoothstep(.022, .096, pixelSize));
      diffuseColor.rgb *= (1. + .104 * relief) * mix(.81, 1., smoothstep(0., 1.64, vMasonry.y));
    `,
      )
    if (gate) {
      // Low uplights beneath the carved gate, driven by the same night factor
      // as the campus windows. No point-light shadow maps are allocated.
      shader.uniforms.gateAxis = { value: [gate.x, gate.z, gate.c, gate.s] }
      shader.uniforms.gateWest = { value: gate.west ? 1 : 0 }
      shader.fragmentShader =
        'uniform vec4 gateAxis; uniform float gateWest;\n' +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `
        #include <emissivemap_fragment>
        vec2 g = vMasonry.xz - gateAxis.xy;
        float gx = abs(dot(g, gateAxis.zw));
        float gz = dot(g, vec2(-gateAxis.w,gateAxis.z));
        float gy = max(0.,vMasonry.y);
        float tablet = (1.-smoothstep(mix(14., 6.7, gateWest), mix(15., 7.1, gateWest), gx))
          * (1.-smoothstep(.95, 2.4, abs(gz)));
        float archMask = gateWest*(1.-smoothstep(1.6, 2.8, abs(gz + 65.)));
        float dx = min(abs(gx-3.225),abs(gx-8.775));
        float beam = exp(-dx*dx/(.33+.063*gy*gy))*(1.-smoothstep(6.,9.,gy));
        float flood = (.49 + beam*1.83 + smoothstep(5.,8.,gy)*.78) * archMask;
        float spot = 1.56*tablet*(.81+.19*cos(gx*2.28));
        totalEmissiveRadiance *= diffuseColor.rgb * vec3(1.18,.98,.81) * (flood + spot);
      `,
        )
    }
  }
}

/** Lettering catches the entrance lighting without turning the plaque into a lightbox. */
export function shadeLettering(material: MeshStandardMaterial) {
  material.userData.window = true
  material.customProgramCacheKey = () => 'ecnu-lettering-1'
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
      #include <emissivemap_fragment>
      totalEmissiveRadiance *= diffuseColor.rgb * 1.06;
    `,
    )
  }
}
