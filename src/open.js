// Opens the game in the browser you normally use.
import { spawn } from 'node:child_process';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The system's own way to open an address, by its full path where that is known. */
export function openCommand(url, platform = process.platform, env = process.env) {
  if (platform === 'win32') return [`${env.SystemRoot ?? 'C:\\Windows'}\\System32\\rundll32.exe`, ['url.dll,FileProtocolHandler', url]];
  return platform === 'darwin' ? ['/usr/bin/open', [url]] : ['xdg-open', [url]];
}

export function openBrowser(url) {
  const [program, args] = openCommand(url);
  const child = spawn(program, args, { cwd: dirname(fileURLToPath(import.meta.url)), stdio: 'ignore', detached: true });
  child.on('error', () => { /* no browser to open here: the address is on screen as well */ });
  child.unref();
}
