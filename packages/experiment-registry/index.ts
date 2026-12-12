import studioData from '../../catalogue/studios.json';
import experimentData from '../../catalogue/experiment-index.json';
import roadmapData from '../../catalogue/roadmap.json';
import builderData from '../../catalogue/builders.json';
export type Studio = typeof studioData[number];
export type Experiment = typeof experimentData[number];
export const studios = studioData;
export const experiments = experimentData;
export const roadmap = roadmapData;
export const getExperiments = (id: number) => experiments.filter(e => e.studioId === id);
export const builders:Experiment[]=builderData;
export const getBuilders = (id: number) => builders.filter(e => e.studioId === id);
export const countLive = (id?: number) => experiments.filter(e => (id === undefined || e.studioId === id) && e.status !== 'Upcoming').length;
export function studioUrl(id: number, route = '/') {
  const here = Number(document.documentElement.dataset.app);
  if (here === id) return '#' + route;
  const studio = studios.find(s => s.id === id);
  const custom = import.meta.env['VITE_URL_' + (studio?.slug ?? 'portal').replaceAll('-', '_').toUpperCase()];
  if (custom) return custom.replace(/\/$/, '') + '/#' + route;
  if (import.meta.env.DEV) {
    const port = import.meta.env['VITE_PORT_' + (studio?.port ?? 5700)] || studio?.port || 5700;
    return new URL('/#' + route, location.protocol + '//' + location.hostname + ':' + port).href;
  }
  return (here ? '../../' : '../') + (studio ? 'studios/' + studio.slug : 'portal') + '/#' + route;
}
