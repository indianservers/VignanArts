import { spawn } from 'node:child_process';
import path from 'node:path';
import { readFileSync } from 'node:fs';
const [command, ...requested] = process.argv.slice(2);
const studios = JSON.parse(readFileSync('catalogue/studios.json', 'utf8'));
const apps = new Map([['portal', 'portal'], ...studios.map(s => [s.slug, 'studios/' + s.slug])]);
const selected = requested.length ? requested.map(s => apps.has(s) ? s : s + '-studio') : command === 'dev' ? ['portal'] : [...apps.keys()];
if (!['dev', 'build'].includes(command) || selected.some(s => !apps.has(s))) throw Error('Specify dev or build and valid studio names.');
async function run(name) {
  const args = [path.resolve('node_modules/vite/bin/vite.js'), ...(command === 'build' ? ['build'] : [])];
  const child = spawn(process.execPath, args, { cwd: apps.get(name), stdio: 'inherit' });
  const stop = () => child.kill();
  process.once('SIGINT', stop);
  const code = await new Promise((resolve, reject) => { child.once('error', reject); child.once('exit', resolve); });
  process.off('SIGINT', stop);
  if (code) process.exitCode = 1;
}
if (command === 'dev') await Promise.all(selected.map(run));
else {
  const concurrency = Number(process.env.AIMER_BUILD_JOBS || 2);
  if (!Number.isInteger(concurrency) || concurrency < 1) throw Error('AIMER_BUILD_JOBS must be a positive integer');
  for (let i=0;i<selected.length;i+=concurrency) await Promise.all(selected.slice(i,i+concurrency).map(run));
}
