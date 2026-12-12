export function download(file: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = file;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
export function downloadText(file: string, content: string, type = 'text/plain') {
  download(file, new Blob([content], { type }));
}
export function downloadCanvas(file: string, canvas: HTMLCanvasElement) {
  canvas.toBlob(blob => { if (blob) download(file, blob); }, 'image/png');
}
export function exportName(value: string, fallback: string) {
  return value.trim().replace(/[^\p{L}\p{N}_.-]+/gu,'-').replace(/^[.]+|[.]+$/g,'').slice(0,88)||fallback;
}
export function escapeXml(value: string) {
  const entities:Record<string,string>={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'};
  return value.replace(/[&<>"']/g,c=>entities[c]);
}
