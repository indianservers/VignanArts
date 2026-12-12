import type {Model, ViewHandle} from '../models';
import {cyan, D, gold, green, L, lab, M, model, P, select, violet, white, type Bank, type Point} from '../combined/tools';
import {renderPreview} from './music-preview';
import {earlyReflections} from './weather-music-room';
import {fundamentalMusic} from './weather-music-fundamentals';
import {weatherMusicProduction} from './weather-music-production';
import {listeningMusic} from './weather-music-listening';

export const weatherMusicMiddle: Bank = {};

const wallColors = [white, cyan, gold, violet, green];
const walls = ['Direct', 'Left wall', 'Right wall', 'Near wall', 'Far wall'];
const dim = '#4f6385';
const tau = 2 * Math.PI;
const parameters = [
 P('Room length', 4, 11, .1, 7.5, 'm'),
 P('Room width', 3, 8, .1, 5.4, 'm'),
 P('Listener along length', .34, .94, .01, .72, '× length'),
 P('Wall pressure reflection', 0, 1, .01, .62),
 P('Source across width', .12, .88, .01, .36, '× width'),
 select('Selected path', walls, 1),
];
const spaceBetween = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

const earlyReflectionModel = model(
 parameters,
 String.raw`t_i=d_i/c,\qquad G_i=r_i/d_i,\qquad r_i=1\ \text{for the direct path}`,
 'Move the speaker or listener and select a wall to unfold its reflection. The dashed extension points to the mirrored speaker. The arrival strip compares the direct sound with the four first wall bounces. The audio starts with the dry click and repeats it with the modeled reflections at their physical delays. The plan view uses a fixed sound speed and one pressure reflection coefficient for all four walls.',
 ([length, width, listenerFraction, reflection, sourceFraction, selected], time) => {
  const {source, listener, paths} = earlyReflections(length, width, listenerFraction, reflection, sourceFraction);
  const direct = paths[0], active = paths[selected];
  const relative = (path: typeof active) => path.gain / direct.gain;
  const project = ([x, y]: Point): Point => [-.24 + .60 * x / length + .12 * y / width, .02 + .43 * y / width - .08 * x / length];
  const speaker = project(source), ear = project(listener);
  const outline: Point[] = [[0, 0], [length, 0], [length, width], [0, width], [0, 0]];
  const trackY = -.74, arrivalY = -.48;
  const slot = (i: number) => -.8 + i * .39;
  const maxTime = Math.max(...paths.map(path => path.seconds)) * 1.08;
  const xTime = (seconds: number) => -.82 + 1.64 * seconds / maxTime;
  const wall = [
   [] as Point[], [[0, 0], [0, width]], [[length, 0], [length, width]],
   [[0, 0], [length, 0]], [[0, width], [length, width]]
  ] as Point[][];
  const reflectedLength = active.bounce ? spaceBetween(source, active.bounce) + spaceBetween(active.bounce, listener) : direct.distance;
  const unfolded = active.bounce ? Array.from({length: 8}, (_, index) => {
   const from = index / 8, to = from + .064;
   const bounce = active.bounce!, image = active.image;
   const point = (u: number): Point => [bounce[0] + u * (image[0] - bounce[0]), bounce[1] + u * (image[1] - bounce[1])];
   return L([project(point(from)), project(point(to))], wallColors[selected], 1.4);
  }) : [];
  const activeTime = Math.min(maxTime, (time % 2.5) * maxTime / 1.75);
  const handles: ViewHandle[] = [
   {label:'move listener',parameter:2,at:ear,min:project([.34 * length, listener[1]]),max:project([.94 * length, listener[1]])},
   {label:'move source',parameter:4,at:speaker,min:project([source[0], .12 * width]),max:project([source[0], .88 * width])},
   {label:'unfold selected path',parameter:5,at:[slot(selected),trackY],min:[slot(0),trackY],max:[slot(4),trackY]},
  ];
  return {
   lines: [
    {...L(outline.map(project), dim, 2), fill:'#19263f'},
    ...(selected ? [L(wall[selected].map(project), wallColors[selected], 4)] : []),
    L([speaker, ear], white, selected ? 1.5 : 3),
    ...paths.slice(1).map((path, i) => L([speaker, project(path.bounce!), ear],
     selected === i + 1 ? wallColors[i + 1] : '#53678e', selected === i + 1 ? 2.75 : .9)),
    ...unfolded,
    L([[-.82,arrivalY],[.82,arrivalY]], dim, 1.4),
    ...paths.map((path, i) => {
     const x = xTime(path.seconds), h = .23 * relative(path);
     return L([[x,arrivalY],[x,arrivalY+h]], wallColors[i], selected === i ? 3.2 : 1.8);
    }),
    L([[xTime(activeTime),arrivalY-.025],[xTime(activeTime),arrivalY+.25]], '#bfc7ee', 1),
    L([[slot(0),trackY],[slot(4),trackY]], dim)
   ],
   dots: [
    D(...speaker,5,gold,'Source'), D(...ear,5,cyan,'Listener'),
    ...(active.bounce ? [D(...project(active.bounce),4,wallColors[selected]),D(...project(active.image),5,wallColors[selected],'Image')] : []),
    D(-.79,.58,3,white,'First reflections'), D(-.81,-.21,3,white,'Arrival time'),
    ...walls.map((wallName,i) => D(slot(i),trackY,2.5,wallColors[i],wallName.replace(' wall',''))),
   ],
   handles,
   metrics: [
    ['Selected path', active.label], M('Selected path length', active.distance, 'm'), M('Arrival after emission', active.seconds * 1000,'ms'),
    M('Delay relative to direct', (active.seconds-direct.seconds) * 1000,'ms'), M('Pressure relative to direct', relative(active)),
    M('Path length construction error', Math.abs(reflectedLength-active.distance),'m')
   ],
   data: paths.map(path => ({label:path.label+' relative pressure at arrival (ms)',points:[[1000*path.seconds,relative(path)]]}))
  };
 }
);

lab(weatherMusicMiddle, 'Early reflections by image sources', {
 ...earlyReflectionModel,
 audition: ([length, width, listener, reflection, source]) => {
  const {paths} = earlyReflections(length,width,listener,reflection,source);
  const direct = paths[0];
  const previewImpulse = (t:number) => {
   if(t < 0 || t > .007) return 0;
   return Math.min(1,t/.0004)*Math.exp(-700*t)*
    (Math.sin(tau*1230*t)+.6*Math.sin(tau*2190*t)+.33*Math.sin(tau*3620*t));
  };
  return renderPreview(1.82,t => [.10,.54, .98, 1.42].reduce((total,start,i) => {
   const arrivals = i < 2 ? [direct] : paths;
   return total + .25 * arrivals.reduce((tone,path) =>
    tone+path.gain/direct.gain*previewImpulse(t-start-(path.seconds-direct.seconds)),0);
  },0));
 }
});

type BenchRail = { parameter:number; label:string; min:Point; max:Point; ticks?:boolean; color?:string };
function addRails(bank: Bank, slug: string, rails: BenchRail[]) {
 const original = bank[slug];
 const frame: Model['frame'] = (values, time, interaction) => {
  const scene = original.frame(values, time, interaction);
  const newHandles = rails.map(({parameter,label,min,max}) => {
   const input = original.parameters[parameter];
   const u = (values[parameter] - input.min) / (input.max - input.min);
   return {parameter,label,min,max,at: [min[0] + u * (max[0] - min[0]), min[1] + u * (max[1] - min[1])] as Point};
  });
  return {
   ...scene,
   handles: [...(scene.handles ?? []), ...newHandles],
   lines: [...scene.lines, ...rails.map(rail => L([rail.min,rail.max], rail.color ?? dim, 1.35))],
   dots: [...scene.dots, ...rails.flatMap((rail,i) => {
    const options = original.parameters[rail.parameter].choices;
    if (!rail.ticks || !options) return [D(...newHandles[i].at, 3.6, rail.color ?? gold)];
    return options.map((option,j) => {
     const t = j / (options.length - 1);
     return D(rail.min[0] + (rail.max[0] - rail.min[0]) * t, rail.min[1] + (rail.max[1] - rail.min[1]) * t,
      j === values[rail.parameter] ? 4.1 : 2.2, rail.color ?? gold, option);
    });
   })]
  };
 };
 weatherMusicMiddle[slug] = {...original, frame};
}

addRails(fundamentalMusic, 'voice-leading-distance', [
 {parameter:1,label:'move the destination inversion',min:[.88,-.40],max:[.88,.41],color:violet},
]);
addRails(fundamentalMusic, 'ring-modulation-products', [
 {parameter:1,label:'tune the carrier oscillator',min:[-.60,.54],max:[.02,.54],color:violet},
]);
addRails(weatherMusicProduction, 'metric-modulation', [
 {parameter:1,label:'choose the note that keeps its duration',min:[-.87,-.75],max:[.58,-.75],ticks:true,color:gold},
]);
addRails(weatherMusicProduction, 'triad-quality-comparison', [
 {parameter:0,label:'change the interval stack',min:[-.84,.63],max:[.56,.63],ticks:true,color:cyan},
]);
addRails(weatherMusicProduction, 'modal-interchange', [
 {parameter:2,label:'move from the diatonic to the borrowed chord',min:[-.64,-.61],max:[.39,-.61],ticks:true,color:gold},
]);
addRails(listeningMusic, 'pitch-class-circle', [
 {parameter:1,label:'step backward or forward in semitones',min:[-.80,-.88],max:[.80,-.88],color:gold},
]);
