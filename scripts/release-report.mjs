import {readFile,writeFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const read=path=>readFile(path,'utf8');
const json=async path=>JSON.parse(await read(path));
const [studios,catalogue,builders,audit,dependency,build,tests,stage]=await Promise.all([
 json('catalogue/studios.json'),json('catalogue/experiments.json'),json('catalogue/builders.json'),json('artifacts/release-browser/results.json'),
 json('artifacts/phases-09-10-dependency-final.json'),read('artifacts/phases-09-10-build.log'),read('artifacts/phases-09-10-unit.log'),read('artifacts/release-stage.log')
]);
const stages=stage.trim().split(/\r?\n/),staticStage=stages.at(-1);
const hashPaths=['catalogue/experiments.json','catalogue/builders.json','packages/application-shell/toolkit.tsx','packages/experiment-framework/release-cross.ts','packages/experiment-framework/release-config.ts','packages/experiment-framework/combined/mechanical-batch.ts','packages/experiment-framework/combined/mechanical-batch-2.ts','packages/experiment-framework/combined/mechanical-statics.ts','packages/experiment-framework/combined/mechanical-dynamics.ts','packages/experiment-framework/combined/fluid-hydraulics.ts','packages/experiment-framework/combined/fluid-dynamics.ts','packages/experiment-framework/combined/fluid-panel.ts','scripts/educational-pages.ts','scripts/vite.ts','tests/release-browser.mjs','tests/mechanical-completion-browser.mjs','artifacts/release-browser/results.json'];
const checksums=Object.fromEntries(await Promise.all(hashPaths.map(async file=>[file,createHash('sha256').update(await readFile(file)).digest('hex')])));
const statuses=['Available','Beta','Experimental','Upcoming'];
const continuation=await json('artifacts/continuation-batches.json').catch(error=>{
 if(error.code==='ENOENT')return [];
 throw error;
});
const counts=items=>Object.fromEntries(statuses.map(status=>[status.toLowerCase(),items.filter(e=>e.status===status).length]));
const sum=key=>audit.results.reduce((n,r)=>n+r[key],0);
const builds=(build.match(/built in/g)??[]).length;
const failures=Number(tests.match(/ℹ fail (\d+)/)?.[1]??-1);
const expectedWorking=catalogue.concat(builders).filter(e=>e.status!=='Upcoming').length;
if(audit.results.length!==20||sum('online')!==catalogue.length+builders.length||sum('offline')!==expectedWorking||builds!==20||failures!==0||audit.failures.length)throw Error('Release evidence is incomplete');
await stat(staticStage);
const report={
 schema:1,phases:[9,10],status:'local release candidate',productionReady:false,publiclyDeployed:false,
 planned:catalogue.length,...counts(catalogue),builderRoutes:builders.length,staticStage,
 verification:{builds,unitTests:Number(tests.match(/ℹ tests (\d+)/)?.[1]),failedUnitTests:failures,onlineRoutes:sum('online'),offlineWorkingRoutes:sum('offline'),dashboardViewportChecks:sum('viewportChecks'),staticGuides:sum('staticGuides'),browserFailures:audit.failures,knownDependencyVulnerabilities:dependency.metadata.vulnerabilities.total,independentMathematicsBuild:'passed',visualReferenceReview:'partial match'},
 studios:studios.map(studio=>{
  const entries=catalogue.filter(e=>e.studioId===studio.id),working=entries.filter(e=>e.status!=='Upcoming');
  const browser=audit.results.find(r=>r.studioId===studio.id);
  return {studio:studio.name,slug:studio.slug,planned:entries.length,studioTarget:studio.target,...counts(entries),builders:browser.builders,
   build:'passed',testResults:{onlineRoutes:browser.online,issues:browser.issues,staticGuides:browser.staticGuides,routeReadyMs:browser.routeReadyMs},
   mobile:{dashboardViewportChecks:browser.viewportChecks,playwrightWidths:[320,360,390,430,768,1024,1440,1920],screenshot:'artifacts/release-browser/'+studio.slug+'-mobile.png'},
   offline:{workingRoutesVerified:browser.offline},
   catalogueExportCapabilities:[...new Set(working.flatMap(e=>e.exports))].sort(),
   outstandingIssues:[...(entries.some(e=>e.status==='Upcoming')?['Unimplemented catalogue entries']:[]),'Mockup and real-device acceptance remain open']};
 }),
 batches:{'9A':'partial','9B':'partial','9C':'partial','9D':'partial','9E':'partial','10A':'full catalogue route audit passed','10B':'numerical checks passed; model-by-model scientific review remains open','10C':'reference review completed; refinement remains open','10D':'dashboard widths passed; device testing remains open','10E':'local guides and offline passed; production and accessibility validation remain open','10F':'local checks and static packaging passed'},
 continuation,remainingWork:'docs/KNOWN-LIMITATIONS.md',checksums
};
await writeFile('catalogue/release-progress.json',JSON.stringify(report,null,2)+'\n');
console.log('Release report recorded: '+report.beta+' Beta, '+report.upcoming+' Upcoming, '+report.verification.offlineWorkingRoutes+' offline working routes.');
