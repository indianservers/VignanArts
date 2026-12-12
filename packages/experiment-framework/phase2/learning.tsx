import { useMemo } from 'react';
import { Equation } from '../../equation-engine';
import type { Model } from '../models';

const guides:Record<string,{application:string;mistake:string}>={
 'Mechanics and motion':{application:'Motion tracking, transport and video-based measurement.',mistake:'Constant speed and constant velocity differ when the direction changes.'},
 'Forces, momentum and collisions':{application:'Impact analysis, force sensors and balancing moving systems.',mistake:'Momentum conservation in an isolated impact does not require kinetic energy conservation.'},
 'Rotational dynamics':{application:'Wheels, rotors, levers and attitude control.',mistake:'Two bodies of the same mass can have different moments of inertia when their mass is distributed differently.'},
 'Oscillations and mechanical waves':{application:'Vibration isolation, pendulum clocks and structural response.',mistake:'The drive frequency and the natural frequency describe different parts of a driven system.'},
 'Gravitation':{application:'Satellite orbit planning and gravitational field estimates.',mistake:'In a bound eccentric orbit, speed generally changes even when the orbit repeats.'},
 'Electricity and electrostatics':{application:'Capacitors, shielding and electric-field sensing.',mistake:'Electric potential is a scalar. Its spatial gradient determines the electric field.'},
 'Magnetism and electromagnetism':{application:'Induction coils, motors and charged-particle guides.',mistake:'A static magnetic field does no work on a point charge; electric fields can change kinetic energy.'},
 'Electrical circuits':{application:'Voltage dividers, filters, oscilloscopes and signal conditioning.',mistake:'Series elements share current. Ideal parallel branches share the voltage between their nodes.'},
 'Thermodynamics':{application:'Heat transfer, gas-state diagrams and ideal heat-engine comparisons.',mistake:'Gas-law temperature ratios use absolute temperature.'},
 'Modern physics':{application:'Spectroscopy, light detectors and probability models of microscopic systems.',mistake:'A measured probability or energy level does not specify a classical trajectory for an individual quantum particle.'},
 'Reflection and mirrors':{application:'Periscopes, reflectors and mirror imaging.',mistake:'Angles of incidence and reflection are measured from the surface normal.'},
 'Refraction and dispersion':{application:'Prisms, fibers and imaging through transparent materials.',mistake:'The presence of a transmitted ray depends on the incidence angle and the direction of the index change.'},
 'Lenses and image formation':{application:'Image projection, cameras and thin-lens instrument design.',mistake:'A virtual image is found by extending rays; the real rays do not converge there.'},
 'Wave optics and interference':{application:'Optical metrology, diffraction gratings and aperture analysis.',mistake:'Individual fields combine as amplitudes before their intensity is measured.'},
 'Polarization and color science':{application:'Polarizing filters, displays and optical communications.',mistake:'Display RGB values represent device channels. A display hue is not a unique wavelength.'},
 'Optical instruments':{application:'Imaging, magnification and optical resolution comparisons.',mistake:'Magnification alone does not establish spatial resolution.'},
 'Special relativity':{application:'High-speed particle timing and reference-frame measurements.',mistake:'Coordinate time depends on the chosen frame. Proper time belongs to a specific clock trajectory.'},
 'Spacetime diagrams and causality':{application:'Analyzing event order and signal paths across inertial frames.',mistake:'Only spacelike-separated events can reverse order under a change of inertial frame.'},
 'Relativistic energy and momentum':{application:'Particle collision accounting and high-speed motion.',mistake:'At high speeds the Newtonian expression for kinetic energy underestimates relativistic kinetic energy.'},
 'General relativity and gravity':{application:'Gravitational timing, weak-field lensing and orbit precession.',mistake:'A spatial embedding diagram is a representation of a chosen slice, not a picture of all four spacetime dimensions.'},
 'Black holes and advanced spacetime':{application:'Geodesic analysis, strong-gravity geometry and gravitational-wave models.',mistake:'A horizon, an orbit of light, and a shadow boundary refer to different geometric quantities.'},
};
export function Phase2Learning({category,model,presets}:{category:string;model:Model;presets:{name:string;values:number[]}[]}){
 const guide=guides[category];
 const results=useMemo(()=>{
  if(presets.length<2)return null;
  const first=model.frame(presets[0].values,0,[]).metrics,second=model.frame(presets[1].values,0,[]).metrics;
  const changed=first.flatMap(([label,value])=>{
   const next=second.find(([candidate])=>candidate===label)?.[1];
   return next&&next!==value?[{label,value,next}]:[];
  }).slice(0,3);
  return changed.length?changed:null;
 },[model,presets]);
 return <div className="phase2-lesson">
  <h3>Model and assumptions</h3><p>{model.explanation}</p>
  <h3>Run a controlled comparison</h3>
  <ol><li>Pause playback and use Reset parameters.</li><li>Read the baseline measurements at the beginning of the timeline.</li><li>Apply {presets[1]?presets[1].name:'a different valid configuration'} and compare the values at the same simulation time.</li></ol>
  {results&&<><h3>Expected initial readings</h3><dl>{results.map(r=><div key={r.label}><dt>{r.label}</dt><dd>{r.value} → {r.next}</dd></div>)}</dl></>}
  <details><summary>Formula and variable units</summary><Equation formula={model.formula}/><dl>{model.parameters.map(p=><div key={p.label}><dt>{p.label}</dt><dd>{p.unit||'dimensionless'}</dd></div>)}</dl></details>
  {guide&&<><h3>Applications</h3><p>{guide.application}</p><h3>Common misconception</h3><p>{guide.mistake}</p></>}
 </div>;
}
