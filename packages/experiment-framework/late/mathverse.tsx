import './late.css';
export default function Mathverse({route}:{route:string}){
 const url=new URL('mathverse'+route,location.href).href;
 return <section className="panel late-lab"><div className="action-row"><a className="button" href={url}>Open MATHVERSE workspace</a></div><iframe className="mathverse-frame" src={url} title="MATHVERSE mathematical workspace" loading="lazy"/></section>;
}
