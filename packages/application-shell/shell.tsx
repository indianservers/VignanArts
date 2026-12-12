import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpRight, Atom, AudioLines, Beaker, Bookmark, BookOpen, Bot, Building2, ChevronRight, CircleHelp, Clock3, CloudLightning, Cog, Command, Dna, FlaskConical, FolderOpen, Grid2X2, House, Layers3, Leaf, Map, Menu, Mountain, Network, Orbit, PanelLeftClose, Pi, Search, Settings2, Shapes, ShipWheel, Sparkles, Telescope, Timer, Triangle, Waves, Wifi, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { builders, countLive, experiments, getBuilders, getExperiments, roadmap, studios, studioUrl } from '../experiment-registry';
import type { Experiment, Studio } from '../experiment-registry';
import { readLocal, writeLocal, projects } from '../local-storage';
import { offlineReady } from '../pwa-core';
import { releaseModelIds } from '../experiment-registry/workbench';
import { fuzzy } from '../search-engine';
import { Motion, Scene } from './hero';

const ProjectBackup=lazy(()=>import('./project-backup'));
const Toolkit=lazy(()=>import('./toolkit'));
const ReleaseDashboard=lazy(()=>import('./release-dashboard'));
const Workspace=lazy(()=>import('../experiment-framework/workspace'));
type Project=Awaited<ReturnType<typeof projects>>[number];
type InstallEvent=Event & {prompt:()=>Promise<unknown>};
const studioIcons: Record<string,LucideIcon>={Atom,AudioLines,Bot,Building2,CloudLightning,Cog,Dna,FlaskConical,Leaf,Mountain,Network,Orbit,Pi,Shapes,ShipWheel,Telescope,Timer,Triangle,Waves};
const routes = [
  ['Home','/',House],['All Studios','/studios',Grid2X2],['Experiments','/experiments',Beaker],['Learn','/learn',BookOpen],['Workspace','/workspace',Layers3],
  ['Favorites','/favorites',Bookmark],['Saved Projects','/saved',FolderOpen],['Recently Viewed','/recent',Clock3],
  ['Development Roadmap','/roadmap',Map],['Settings','/settings',Settings2],['About','/about',CircleHelp]
] as const;
const getRoute=()=>location.hash.slice(1) || '/';
const href=(exp:Experiment)=>studioUrl(exp.studioId,'/experiment/'+exp.slug);
function Icon({studio,size=20}:{studio?:Studio;size?:number}){
  const Mark=(studio?studioIcons[studio.icon]:Sparkles) || Beaker;
  return <Mark size={size} strokeWidth={1.8}/>;
}
function Brand({studio}:{studio?:Studio}){
  return <a className="brand" href={studioUrl(studio?.id??0)}><span className="brand-mark">{studio?<Icon studio={studio} size={22}/>:<svg width="31" height="31" viewBox="0 0 32 32" aria-hidden="true"><path d="M2 27 13 5c1-2 4-2 5 0l12 22h-7L15.6 12 8.2 27z" fill="currentColor"/><path d="M20 21c5-.3 8 2 10 6-7-2-11-3-14-1z" fill="#ac76ff"/></svg>}</span><span>{studio?.name??'AIMER'}<small>{studio?'AIMER Discovery Studios':'Discovery Studios'}</small></span></a>;
}
function prettify(path:string){return routes.find(r=>r[1]===path)?.[0]??'Experiment';}
function Section({name,description,children,action}:{name:string;description?:string;children:ReactNode;action?:ReactNode}){
  return <section className="content-section"><div className="section-head"><div><h2><Layers3 size={21}/> {name}</h2>{description&&<p>{description}</p>}</div>{action}</div>{children}</section>;
}
const earthArt: Record<string,string> = {
  'Earth Interior':'interior', Tectonics:'tectonics', Geology:'geology', Geophysics:'geophysics',
  Geomorphology:'geomorphology', 'Minerals and rocks':'minerals', 'Hazards and tectonics':'hazards',
  'Water and landscapes':'water', 'Deep time and maps':'deep-time', 'Laboratory builders':'tectonics'
};
const earthImages=import.meta.glob('../design-system/earth/*.jpg',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
function EarthArt({category}:{category:string}){
  const url=earthImages['../design-system/earth/'+earthArt[category]+'.jpg'];
  return url?<img className="earth-category-art" src={url} alt="" loading="lazy" width={336} height={224}/>:null;
}
function EarthExperimentArt({experiment}:{experiment:Experiment}){
  const index = Number(experiment.id.split('.')[1]) - 1;
  if (!/^7\.\d+$/.test(experiment.id) || index < 0 || index >= 60) return <EarthArt category={experiment.category}/>;
  return <span aria-hidden="true" className="earth-experiment-preview"
    style={{backgroundPosition:(index%10/9*100)+'% '+(Math.floor(index/10)/5*100)+'%'}}/>;
}
function ExperimentCards({items,favorites,onFavorite}:{items:Experiment[];favorites?:string[];onFavorite?:(experiment:Experiment)=>void}){
  return <div className="experiment-list">{items.map(e=>{
    const canFavorite=Boolean(onFavorite)&&e.studioId===7&&e.status!=='Upcoming';
    const card=<a className={'experiment-card'+(canFavorite?'':' panel')} key={e.id} href={href(e)}>
      {e.studioId===7&&earthArt[e.category]?<EarthExperimentArt experiment={e}/>:<span className="square"><Icon studio={studios[e.studioId-1]} size={18}/></span>}
      <span><strong>{e.name}</strong><small>{e.category} · {e.difficulty}</small></span>
      <span className={'tag '+(e.status==='Upcoming'?'upcoming':'ready')}>{e.status}</span>
      <ChevronRight className="card-arrow" size={17}/>
    </a>;
    if(!canFavorite)return card;
    const selected=Boolean(favorites?.includes(e.id));
    return <div className="panel earth-library-card" key={e.id}>{card}
      <button aria-label={(selected?'Remove favorite: ':'Favorite: ')+e.name} aria-pressed={selected} onClick={()=>onFavorite?.(e)}><Bookmark size={16}/></button>
    </div>;
  })}</div>;
}
function StudioCards({items}:{items:Studio[]}){
  return <div className="studio-grid">{items.map(s=><a className="studio-card panel" href={studioUrl(s.id)} key={s.id} style={{'--tile-color':s.color} as CSSProperties}><div className="tile-visual"><Scene id={s.id} preview/><span className="tag">Phase {s.phase} planned</span></div><div className="tile-body"><span className="square"><Icon studio={s}/></span><h3>{s.name}</h3><p>{s.description}</p><div className="tile-meta"><span>{countLive(s.id)} working · {getExperiments(s.id).length-countLive(s.id)} upcoming</span><span className="round-arrow" aria-label="Open studio"><ArrowRight size={16}/></span></div></div></a>)}</div>;
}
function Hero({studio}:{studio?:Studio}){
  return <section className={'hero '+(studio?'studio-hero':'portal-hero')}><Scene id={studio?.id??0}/><div className="hero-shade"/><div className="hero-content">
  <h1>{studio?studio.name:<><span>AIMER</span><br/>Discovery Studios</>}</h1>
  <p className="tagline">{studio?studio.description:'Discover the science behind everything.'}</p>
  {!studio&&<p className="hero-detail">Explore the forces, patterns and ideas that shape our world in 19 interactive scientific studios.</p>}
  <div className="hero-actions"><a className="button primary" href={studio?'#'+'/experiments':'#'+'/studios'}>{studio?'Start Exploring':'Explore Studios'} <ArrowRight size={15}/></a><a className="button ghost" href={studio?'#'+'/workspace':'#'+'/roadmap'}><Map size={15}/> {studio?'Open Workspace':'View Roadmap'}</a></div>
  </div></section>;
}
function DashboardLab({experiment,favorite,toggle}:{experiment:Experiment;favorite:boolean;toggle:()=>void}){
  const target=useRef<HTMLDivElement>(null);
  const [visible,setVisible]=useState(false);
  useEffect(()=>{
    const observer=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){setVisible(true);observer.disconnect();}},{rootMargin:'80px'});
    observer.observe(target.current!);
    return ()=>observer.disconnect();
  },[]);
  return <Section name="Interactive Workspace" description={experiment.name} action={<a className="button compact" href={href(experiment)}>Open full workspace <ArrowRight size={14}/></a>}><div ref={target} className="dashboard-lab">{visible&&<Suspense fallback={<div className="panel empty">Loading workspace…</div>}><Workspace experiment={experiment} favorite={favorite} toggleFavorite={toggle}/></Suspense>}</div></Section>;
}
function Roadmap({studio}:{studio?:Studio}){
  return <ol className="roadmap-list">{roadmap.map(r=><li className="panel" key={r.phase}><span className="square">{r.phase}</span><div><h3>{r.title}</h3><p>{r.summary}</p></div><span className="tag">{r.phase===1?'Foundation':studio?.phase===r.phase?'Studio expansion':'Planned'}</span></li>)}</ol>;
}
function StudioDirectory(){
  const [group,setGroup]=useState('All studios');
  const groups=['All studios',...new Set(studios.map(s=>s.group))];
  return <><div className="filter-row" aria-label="Studio category">{groups.map(g=><button aria-pressed={g===group} className={g===group?'selected':''} key={g} onClick={()=>setGroup(g)}>{g}</button>)}</div><StudioCards items={group===groups[0]?studios:studios.filter(s=>s.group===group)}/></>;
}
function Library({items,category,favorites,onFavorite}:{items:Experiment[];category?:string;favorites?:string[];onFavorite?:(experiment:Experiment)=>void}){
  const [query,setQuery]=useState(''), [status,setStatus]=useState('All'), [selected,setSelected]=useState(category??'');
  const filtered=items.filter(e=>(!selected||e.category===selected)&&(status==='All'||(status==='Working'?e.status!=='Upcoming':e.status===status))&&fuzzy([e.name,e.category,e.description,e.difficulty,e.phase,e.formulaMetadata].join(' '),query)>=0);
  return <>
    {category&&!onFavorite&&<div className="section-head"><h2>{category}</h2><a className="button" href="#/experiments">All categories</a></div>}
    <div className="library-controls">
      <label><Search size={17}/><input aria-label="Filter experiments" placeholder="Filter by experiment, category or concept" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      {onFavorite&&<select aria-label="Earth science category" value={selected} onChange={e=>setSelected(e.target.value)}>
        <option value="">All categories</option>{[...new Set(items.map(e=>e.category))].map(name=><option key={name}>{name}</option>)}
      </select>}
      <select aria-label="Availability" value={status} onChange={e=>setStatus(e.target.value)}>{['All','Working','Upcoming'].map(s=><option key={s}>{s}</option>)}</select>
    </div>
    {filtered.length?<ExperimentCards items={filtered} favorites={favorites} onFavorite={onFavorite}/>:<div className="panel empty">No experiments match this filter.</div>}
  </>;
}
function SearchDialog({close,id}:{close:()=>void;id:number}){
  const [query,setQuery]=useState(''),[current,setCurrent]=useState(false);
  const results=useMemo(()=>{
    const data=[...readLocal<Project[]>('search-projects',[]).flatMap(p=>{const entry=[...experiments,...builders].find(e=>e.id===p.experiment);return entry&&(!current||!id||entry.studioId===id)?[{key:'project-'+p.id,title:p.name,detail:'Saved project',link:'#/saved',search:entry.name}]:[];}),...(!query.startsWith('>')?[]:[{key:'toolkit',title:'Scientific Workbench',detail:'Command',link:'#/toolkit',search:'compare export classroom animate'},{key:'release',title:'Release audit',detail:'Command',link:'#/release',search:'implementation status'},{key:'saved',title:'Saved projects',detail:'Command',link:'#/saved',search:'backup restore'}]),...(!current||!id?studios:studios.filter(s=>s.id===id)).map(s=>({key:s.slug,title:s.name,detail:s.group,link:studioUrl(s.id),search:s.description+' '+s.domains.join(' ')})),...[...experiments,...builders].filter(e=>!current||!id||e.studioId===id).map(e=>({key:e.id,title:e.name,detail:e.status+' · '+studios[e.studioId-1].name,link:href(e),search:(e.code??'')+' '+e.category+' '+e.description+' '+e.difficulty+' phase '+e.phase+' '+e.formulaMetadata}))];
    const ranked=data.map(item=>({...item,score:fuzzy(item.title+' '+item.search+' '+item.detail,query.replace(/^>\s*/,''))})).filter(i=>i.score>=0&&(!query.startsWith('>')||i.detail==='Command')).sort((a,b)=>Number(a.detail==='Saved project')-Number(b.detail==='Saved project')||b.score-a.score);
    return ranked.slice(0,ranked.some(item=>item.detail==='Saved project')?11:14).concat(ranked.filter(item=>item.detail==='Saved project').slice(0,3)).filter((item,i,all)=>all.findIndex(other=>other.key===item.key)===i);
  },[current,id,query]);
  return <dialog open aria-label="Search studios and experiments" className="search-dialog" onKeyDown={e=>{if(e.key==='Escape')close();if(e.key==='Enter'&&e.target instanceof HTMLInputElement&&results.length)location.href=results[0].link;}}><div className="search-bar"><Search size={20}/><input autoFocus aria-label="Search query" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search studios and experiments…"/><button onClick={close} aria-label="Close search"><X size={18}/></button></div>{id>0&&<label className="search-scope"><input type="checkbox" checked={current} onChange={e=>setCurrent(e.target.checked)}/> Search only this studio</label>}<div className="search-results">{results.length?results.map(r=><a href={r.link} key={r.key} onClick={close}><span><strong>{r.title}</strong><small>{r.detail}</small></span><ArrowUpRight size={16}/></a>):<p>No matching results.</p>}</div></dialog>;
}
export function App({id}:{id:number}){
  const studio=studios[id-1];
  const [route,setRoute]=useState(getRoute),[search,setSearch]=useState(false),[menu,setMenu]=useState(false);
  const [path,query]=route.split('?');
  const selectedCategory=new URLSearchParams(query).get('category')??undefined;
  const [favorite,setFavorite]=useState<string[]>(()=>readLocal('favorites',[])),[recent,setRecent]=useState<string[]>(()=>readLocal('recent',[])),[visited]=useState<number[]>(()=>readLocal('visited',[]));
  const [saved,setSaved]=useState<Project[]>([]),[loaded,setLoaded]=useState<Project|null>(null);
  const [offline,setOffline]=useState(false),[install,setInstall]=useState<InstallEvent|null>(null),[motion,setMotion]=useState(()=>readLocal('motion',true));
  const [allItems]=useState(()=>studio?getExperiments(id):experiments);
  const labs=getBuilders(id);
  const experiment=path.startsWith('/experiment/')?[...allItems,...labs].find(e=>e.slug===path.split('/')[2]):undefined;
  useEffect(()=>{
    const update=()=>{setRoute(getRoute());setMenu(false);setSearch(false);window.scrollTo(0,0);};
    const shortcut=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setSearch(s=>!s);}};
    const installListener=(e:Event)=>{e.preventDefault();setInstall(e as InstallEvent);};
    const offlineChanged=()=>{if(navigator.serviceWorker?.controller)setOffline(true);};
    window.addEventListener('hashchange',update);window.addEventListener('keydown',shortcut);window.addEventListener('beforeinstallprompt',installListener);
    navigator.serviceWorker?.addEventListener('controllerchange',offlineChanged);
    void offlineReady().then(ready=>{if(ready)setOffline(true);});
    if(id)writeLocal('visited',[id,...readLocal<number[]>('visited',[]).filter(s=>s!==id)].slice(0,8));
    return()=>{window.removeEventListener('hashchange',update);window.removeEventListener('keydown',shortcut);window.removeEventListener('beforeinstallprompt',installListener);navigator.serviceWorker?.removeEventListener('controllerchange',offlineChanged);};
  },[id]);
  useEffect(()=>{
    document.title=path==='/'?(studio?.name??'AIMER Discovery Studios'):(experiment?.name??prettify(path))+' · '+(studio?.name??'AIMER Discovery Studios');
    let robots=document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if(!robots){robots=document.createElement('meta');robots.name='robots';document.head.append(robots);}
    robots.content=experiment?.status==='Upcoming'?'noindex,follow':'index,follow';
    const description=document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if(description)description.content=experiment?.description??studio?.description??'Discover the science behind everything.';
    const shareTitle=document.querySelector<HTMLMetaElement>('meta[property="og:title"]');
    if(shareTitle)shareTitle.content=document.title;
    if(experiment){setRecent(previous=>{const next=[experiment.id,...previous.filter(s=>s!==experiment.id)].slice(0,12);writeLocal('recent',next);return next;});}
    if(path==='/saved'||path==='/')void projects().then(data=>{setSaved(data);writeLocal('search-projects',data.map(({id,experiment,name})=>({id,experiment,name})));}).catch(()=>setSaved([]));
  },[path,studio,experiment]);
  const working=allItems.filter(e=>e.status!=='Upcoming'), upcoming=allItems.length-working.length;
  const releaseStudio=[10,11,13,17].includes(id);
  const dashboardUpcoming=releaseStudio?allItems.filter(e=>e.phase!==9&&e.status==='Upcoming').length:upcoming;
  const recentItems=recent.flatMap(id=>[...allItems,...labs].find(e=>e.id===id)??[]);
  const switchFavorite=(e:Experiment)=>{const next=favorite.includes(e.id)?favorite.filter(x=>x!==e.id):[e.id,...favorite];setFavorite(next);writeLocal('favorites',next);};
  const featuredCode=({1:'PHY-066',2:'CHEM-ORBITAL',3:'MEC-ASSEMBLY',4:'FLU-TUNNEL',5:'OPT-BENCH',6:'COS-MOTION',7:'EAR-DYNAMIC',8:'ECO-BUILD',9:'WTH-SANDBOX',10:'MUS-COMPOSE',11:'ILL-PLAY',12:'REL-040',13:'MAT-001',14:'BIO-CELL',15:'QTM-027',16:'ROB-BUILDER',17:'AI-NET',18:'OCN-SIM',19:'ARC-BUILDER'} as Record<number,string>)[id];
  const flagship=Boolean(featuredCode);
  const lab=studio?(labs.find(e=>e.code===featuredCode)??working.find(e=>e.code===featuredCode)??(studio.id===2?working[1]:working[0])):undefined;
  const labFirst=[3,4,6,7,8,9,18].includes(id);
  const dashboardLab=lab&&<DashboardLab experiment={lab} favorite={favorite.includes(lab.id)} toggle={()=>switchFavorite(lab)}/>;
  function page(){
    if(path==='/')return <><Hero studio={studio}/>{studio?
      <>{labFirst&&dashboardLab}<Section name={'Explore '+studio.name.replace(' Studio','')} description={working.length+' working experiments · '+dashboardUpcoming+' upcoming'} action={<a className="button compact" href="#/experiments">Experiment library <ArrowRight size={14}/></a>}><div className={'domain-grid'+(flagship?' flagship-domains':'')}>{(flagship?[...new Set(allItems.filter(e=>e.code).map(e=>e.category))]:studio.domains).map((domain,index)=><a key={domain} href={'#/experiments?category='+encodeURIComponent(domain)} className="domain-card panel">{id===7&&earthArt[domain]?<EarthArt category={domain}/>:<Scene id={studio.id} preview variant={index}/>}<span><Icon studio={studio} size={16}/>{domain}<ArrowRight size={14}/></span>{flagship&&<small>{working.filter(e=>e.category===domain).length} working</small>}</a>)}</div></Section>{!labFirst&&dashboardLab}{flagship&&<Section name="Laboratory Builders"><ExperimentCards items={labs}/></Section>}<Section name="Featured Experiments" description="Open a lab and change its scientific parameters."><ExperimentCards items={working.slice(0,flagship?6:working.length)}/></Section></>:
      <><Section name="Featured Studios" description="Start your exploration with our interactive science studios." action={<a className="button compact" href="#/studios">View All Studios <ArrowRight size={14}/></a>}><StudioCards items={[studios[0],studios[1],studios[12]]}/></Section><Section name="Explore All Studios" description={studios.length+' studios · '+working.length+' working experiments · '+upcoming+' upcoming'}><StudioDirectory/></Section><Section name="Featured Experiments"><ExperimentCards items={working.filter(e=>['1.1','5.1','13.1'].includes(e.id))}/></Section></>}
      {recentItems.length>0&&<Section name="Recently Viewed"><ExperimentCards items={recentItems.slice(0,4)}/></Section>}
      {!studio&&visited.length>0&&<Section name="Recently Visited Studios"><StudioCards items={visited.map(s=>studios[s-1]).filter(Boolean)}/></Section>}
      {favorite.length>0&&<Section name="Favorites"><ExperimentCards items={allItems.filter(e=>favorite.includes(e.id)).slice(0,4)}/></Section>}
      <div className="quick-grid">{[['Scientific Workbench','/toolkit',Layers3],['Release audit','/release',Map],['Development roadmap','/roadmap',Map],['Saved projects'+(saved.length?' · '+saved.length:''),'/saved',FolderOpen],['Learning resources','/learn',BookOpen],['Offline and installation','/settings',Wifi]].map(([label,to,Mark])=>{const Glyph=Mark as LucideIcon;return <a className="panel" href={'#'+to} key={String(to)}><Glyph size={18}/>{String(label)}<ChevronRight size={16}/></a>;})}</div></>;
    if(path==='/toolkit')return <Suspense fallback={<p>Loading Scientific Workbench…</p>}><Toolkit key={route} initialId={new URLSearchParams(query).get('model')??undefined}/></Suspense>;
    if(path==='/release')return <Suspense fallback={<p>Loading audit…</p>}><ReleaseDashboard/></Suspense>;
    if(path==='/studios')return <><h1>All Studios</h1><StudioDirectory/></>;
    if(path==='/experiments'||path==='/workspace')return <><h1>{path==='/workspace'?'Workspace':'Experiment Library'}</h1><p>{path==='/workspace'?'Choose an experiment to open its interactive workspace.':working.length+' working experiments · '+upcoming+' upcoming'}</p>{path==='/workspace'&&labs.length>0&&<Section name="Laboratory Builders"><ExperimentCards items={labs}/></Section>}<Library key={route} category={selectedCategory} items={path==='/workspace'?working:allItems} favorites={id===7?favorite:undefined} onFavorite={id===7?switchFavorite:undefined}/></>;
    if(experiment)return <><a className="back" href="#/experiments"><ArrowLeft size={15}/> Experiment library</a><div className="experiment-title"><h1>{experiment.name}</h1><span className={'tag '+(experiment.status==='Upcoming'?'upcoming':'ready')}>{experiment.status}</span></div><p>{experiment.category} · {experiment.difficulty}</p>{releaseModelIds.includes(experiment.id)&&<div className='action-row'><a className='button compact' href={'#/toolkit?model='+encodeURIComponent(experiment.id)}>Scientific Workbench</a></div>}{experiment.status==='Upcoming'?<article className="panel info"><h2>Planned for Phase {experiment.phase}</h2><p>{experiment.description}</p><h3>Scientific concept</h3><p>{experiment.name}</p><h3>Intended interaction</h3><p>{experiment.model}</p><a className="button" href="#/roadmap">View the roadmap <ArrowRight size={14}/></a></article>:<Suspense fallback={<div className="panel empty">Loading workspace…</div>}><Workspace key={experiment.id+':'+(loaded?.id??'')} experiment={experiment} initial={loaded?.experiment===experiment.id?loaded.values:undefined} initialPoints={loaded?.experiment===experiment.id?loaded.points:undefined} favorite={favorite.includes(experiment.id)} toggleFavorite={()=>switchFavorite(experiment)}/></Suspense>}</>;
    if(path==='/roadmap')return <><h1>Development Roadmap</h1><Roadmap studio={studio}/></>;
    if(path==='/favorites'||path==='/recent'){
      const list=path==='/favorites'?[...allItems,...labs].filter(e=>favorite.includes(e.id)):recentItems;
      return <><h1>{prettify(path)}</h1>{list.length?<ExperimentCards items={list}/>:<p className="panel empty">Your {path==='/favorites'?'favorite':'recently opened'} experiments will appear here. <a href="#/experiments">Browse experiments</a></p>}</>;
    }
    if(path==='/saved')return <><h1>Saved Projects</h1><Suspense fallback={null}><ProjectBackup onRestore={()=>{void projects().then(setSaved);setFavorite(readLocal('favorites',[]));}}/></Suspense>{saved.length?<div className="experiment-list">{saved.map(p=>{const e=[...experiments,...builders].find(e=>e.id===p.experiment);return e&&<a key={p.id} className="panel experiment-card" href={href(e)} onClick={()=>{setLoaded(p);}}><FolderOpen size={19}/><strong>{p.name}</strong><ChevronRight size={16}/></a>;})}</div>:<p className="panel empty">Saved experiments appear here after you save a project in its workspace. Projects are stored on this browser origin.</p>}</>;
    if(path==='/learn')return <><h1>Learn by Experimenting</h1>{import.meta.env.PROD&&<p><a href="./learn/">Read the static learning library</a></p>}<div className="panel info"><h2>Read the model, then change one input</h2><p>Each workspace explains its assumptions and reports values computed from the selected parameters. Pause at a result, record it, then change a single parameter to see how the model responds.</p><p>Use the inspector to connect what you observe to the equation. Compare simulation assumptions before interpreting results as real-world measurements.</p></div>{releaseStudio&&<Section name="Learning laboratories"><ExperimentCards items={labs}/></Section>}<ExperimentCards items={working.slice(0,6)}/></>;
    if(path==='/settings')return <><h1>Settings</h1><div className="panel info"><h2>Display preferences</h2><label className="setting"><input type="checkbox" checked={motion} onChange={e=>{setMotion(e.target.checked);writeLocal('motion',e.target.checked);}}/> Animate dashboard previews</label><h2>Offline access</h2><p>{offline?'Offline assets cached for this application.':import.meta.env.DEV?'Offline caching is available in production builds.':'The offline cache is unavailable or still being prepared.'}</p>{install&&<button onClick={()=>void install.prompt()}><ArrowDownToLine size={16}/> Install application</button>}<p>Independent studio deployments store their projects separately. Use configuration JSON to move projects between origins.</p></div></>;
    if(path==='/about')return <><h1>About {studio?.name??'AIMER Discovery Studios'}</h1><article className="panel info"><h2>Discover the science behind everything.</h2><p>AIMER Discovery Studios is a collection of interactive learning environments for scientific and engineering concepts. Each studio includes local models and describes the assumptions behind its demonstrations.</p><p>Powered by Indian Servers &amp; AIMER Society.</p></article></>;
    return <div className="panel empty"><h1>Page unavailable</h1><p>Return to the experiment library to find an activity.</p><a className="button" href="#/experiments">Browse experiments</a></div>;
  }
  return <Motion.Provider value={motion}><div className={'app '+(menu?'menu-open':'')} style={{'--studio-accent':studio?.color??'#7847ef'} as CSSProperties}>
  <a href="#main-content" className="skip" onClick={e=>{e.preventDefault();document.getElementById('main-content')?.focus();}}>Skip to content</a>
  <aside className="sidebar"><Brand studio={studio}/><nav aria-label="Main navigation">{routes.map(([name,to,Mark],i)=><a key={to} className={(path===to?'active ':'')+([5,8].includes(i)?'nav-group':'')} aria-current={path===to?'page':undefined} href={to==='/studios'&&id?studioUrl(0,'/studios'):'#'+to}><Mark size={17}/><span>{name}</span></a>)}</nav><div className="sidebar-bottom">{studio&&<a href={studioUrl(0)}><ArrowLeft size={15}/> Discovery portal</a>}</div></aside>
  <header className="topbar"><button className="menu-toggle" aria-label="Toggle navigation" aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<PanelLeftClose size={19}/>:<Menu size={19}/>}</button><span className="mobile-brand"><Brand studio={studio}/></span><button className="global-search" onClick={()=>setSearch(true)}><Search size={17}/><span>Search studios, concepts, or experiments…</span><kbd><Command size={12}/> K</kbd></button><div className="header-actions"><a href="#/about" className="icon-button" aria-label="About"><CircleHelp size={19}/></a><a href="#/settings" className="icon-button" aria-label="Settings"><Settings2 size={19}/></a><a href={studioUrl(0)} className="avatar" aria-label="Discovery portal">A</a></div></header>
  <main id="main-content" tabIndex={-1}>{path!=='/'&&<div className="breadcrumb"><a href="#/">Home</a><ChevronRight size={13}/><span>{experiment?.name??prettify(path)}</span></div>}{page()}<footer><Sparkles size={15}/> Powered by Indian Servers &amp; AIMER Society</footer></main>
  <nav className="bottom-nav" aria-label="Quick navigation">{[routes[0],routes[2],routes[4],routes[5]].map(([name,to,Mark])=><a key={to} className={path===to?'active':''} href={'#'+to}><Mark size={19}/>{name}</a>)}</nav>
  {search&&<div className="search-overlay" onClick={e=>{if(e.target===e.currentTarget)setSearch(false);}}><SearchDialog id={id} close={()=>setSearch(false)}/></div>}
  </div></Motion.Provider>;
}



