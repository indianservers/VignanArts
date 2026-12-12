import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '../design-system/style.css';
import { App } from './shell';
export function mount(id: number) {
  document.documentElement.dataset.app = String(id);
  createRoot(document.getElementById('root')!).render(<App id={id}/>);
}
