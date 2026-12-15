import { chromium, firefox, webkit } from 'playwright';

const name = process.argv[2] || 'msedge';
const native = { firefox, webkit, chromium };
export const engine = Object.hasOwn(native, name) ? native[name] : chromium;
export const options = Object.hasOwn(native, name) ? { headless:true } : { channel:name, headless:true };

export function recordBrowser(browser) {
  console.log(name, browser?.version(), new Date().toISOString());
  const start = performance.now();
  process.once('exit', () => console.log('elapsed ms', Math.round(performance.now() - start)));
}
