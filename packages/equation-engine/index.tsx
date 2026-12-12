import katex from 'katex';
import 'katex/dist/katex.min.css';
export function Equation({ formula }: { formula: string }) {
  return <div className="equation" dangerouslySetInnerHTML={{ __html: katex.renderToString(formula, { throwOnError: false }) }} />;
}
