import {builders,experiments,studios,studioUrl} from '../experiment-registry';
import {downloadText} from '../export-engine';
import './toolkit.css';

const status=['Available','Beta','Experimental','Upcoming'];
export const releaseRows=studios.map(studio=>{
 const entries=experiments.filter(e=>e.studioId===studio.id);
 return {studio:studio.name,slug:studio.slug,studioId:studio.id,planned:entries.length,builders:builders.filter(e=>e.studioId===studio.id&&e.status!=='Upcoming').length,
  ...Object.fromEntries(status.map(s=>[s,entries.filter(e=>e.status===s).length]))};
});
export default function ReleaseDashboard(){
 const counts=status.map(s=>experiments.filter(e=>e.status===s).length);
 return <div className="release-toolkit"><h1>Implementation status</h1><p>{experiments.length} catalogue entries across {studios.length} studios.</p><div className="panel release-editor"><dl>{status.map((s,i)=><div key={s}><dt>{s}</dt><dd>{counts[i]}</dd></div>)}</dl><div className="release-table"><table><thead><tr><th>Studio</th><th>Planned</th>{status.map(s=><th key={s}>{s}</th>)}<th>Builders</th></tr></thead><tbody>{releaseRows.map(row=><tr key={row.slug}><th><a href={studioUrl(row.studioId)}>{row.studio}</a></th><td>{row.planned}</td>{status.map(s=><td key={s}>{(row as Record<string,unknown>)[s] as number}</td>)}<td>{row.builders}</td></tr>)}</tbody></table></div><div><button onClick={()=>downloadText('aimer-catalogue-status.json',JSON.stringify(releaseRows,null,2),'application/json')}>Export catalogue status</button></div></div></div>;
}
