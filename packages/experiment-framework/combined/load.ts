export async function loadCombined(studioId:number,slug:string){
 return (await import('./models')).combinedModels[studioId]?.[slug];
}
