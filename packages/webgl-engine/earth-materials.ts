import * as T from 'three';

const noise = `
float earthHash(vec3 p) {
  p = fract(p * .3183099 + vec3(.13,.19,.23));
  p *= 17.;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float earthNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(mix(earthHash(i),earthHash(i+vec3(1,0,0)),f.x),
                 mix(earthHash(i+vec3(0,1,0)),earthHash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(earthHash(i+vec3(0,0,1)),earthHash(i+vec3(1,0,1)),f.x),
                 mix(earthHash(i+vec3(0,1,1)),earthHash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float earthRelief(vec3 p) {
  return earthNoise(p)*.57 + earthNoise(p*2.21)*.29 + earthNoise(p*5.03)*.14;
}
`;

export type EarthFinish = 'strata' | 'terrain' | 'water' | 'slab';

export function finishEarthSurface(material:T.MeshStandardMaterial, finish:EarthFinish, time:{value:number}) {
  material.customProgramCacheKey=()=>finish;
  material.onBeforeCompile=shader=>{
    shader.uniforms.earthTime=time;
    shader.vertexShader='varying vec3 earthPoint; varying vec2 earthUV;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nearthPoint = position; earthUV = uv;');
    shader.fragmentShader='varying vec3 earthPoint; varying vec2 earthUV; uniform float earthTime;\n'+noise+shader.fragmentShader;
    const diffuse = {
      strata: `
        vec3 p = earthPoint;
        float grain = earthRelief(p*vec3(55.,93.,57.));
        float bend = earthRelief(p*vec3(8.,4.,8.))*.65;
        float beds = sin(earthUV.y*58. + bend*6. + sin(earthUV.x*20.)*.74);
        float lamina = smoothstep(-.38,.54,beds);
        float fracture = smoothstep(.85,.98,sin((p.x+p.z*.62)*92. + bend*14. + p.y*16.));
        diffuseColor.rgb *= mix(.53,1.47,lamina*.59+grain*.41) * (1.-fracture*.18);
      `,
      terrain: `
        vec3 p = earthPoint;
        float grit = earthRelief(p*29.);
        float woods = earthRelief(p*vec3(14.,7.,14.));
        vec3 stone = mix(vec3(.10,.073,.050),vec3(.40,.34,.26),grit);
        vec3 vegetation = mix(vec3(.045,.075,.025),vec3(.17,.22,.060),woods);
        vec3 surface = mix(stone,vegetation,smoothstep(.35,.65,woods)*smoothstep(.27,.35,p.y));
        vec3 snow = mix(vec3(.48,.58,.68),vec3(.86,.91,.94),grit);
        diffuseColor.rgb = mix(surface,snow,smoothstep(.48,.65,p.y + (grit-.55)*.26));
      `,
      water: `
        vec3 p = earthPoint;
        float ripples = earthRelief(p*vec3(56.,14.,66.) + vec3(earthTime*.65,0.,-earthTime*.95));
        float bands = sin(p.z*117.+p.x*25.+ripples*6.-earthTime*4.);
        float shoal = smoothstep(.77,1.,earthUV.x);
        float foam = smoothstep(.71,.89,ripples*.82+bands*.19+shoal*.17);
        vec3 blue = mix(vec3(.009,.070,.15),vec3(.032,.33,.39),shoal*.76+ripples*.23);
        diffuseColor.rgb = mix(blue,vec3(.47,.80,.83),foam*.86);
      `,
      slab: `
        float grain = earthRelief(earthPoint*vec3(69.,99.,64.));
        float edge = smoothstep(.79,.98,1.-earthUV.y);
        diffuseColor.rgb *= .62+grain*.89;
        diffuseColor.rgb += edge*vec3(.095,.17,.20);
      `
    }[finish];
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n'+diffuse);
    if(finish==='water'){
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal = normalize(normal + vec3(dFdx(ripples),dFdy(ripples),0.)*.45);
      `);
    }
  };
}
