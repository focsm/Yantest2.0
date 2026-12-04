import { session } from './api.js';

export async function demoResetAndReload() {
  const { demoReset } = await import('./demoBackend.js');
  demoReset();
  session.clear();
  window.location.hash = '#/login';
  window.location.reload();
}
