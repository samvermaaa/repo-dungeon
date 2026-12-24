// Asks git how often each file changed. Git only prints its log here.
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOME = dirname(fileURLToPath(import.meta.url));
// A project's own git settings can name programs to start, or fetch missing pieces. Switch all of that off.
const SAFE = ['-c', 'core.fsmonitor=false', '-c', 'log.showSignature=false', '-c', 'core.hooksPath=', '-c', 'protocol.allow=never', '--no-pager', '--no-optional-locks'];
const ENV = { GIT_TERMINAL_PROMPT: '0', GIT_NO_LAZY_FETCH: '1', GIT_OPTIONAL_LOCKS: '0', NoDefaultCurrentDirectoryInExePath: '1' };

/** @returns {Map<string, number>|null} commits per file, with paths as seen from `root`. null when there is no history. */
export function changesOf(root, limit = 3000) {
  let text;
  try {
    // Windows looks for programs in the working folder first, so never start from inside the project.
    text = execFileSync('git', [...SAFE, '-C', resolve(root), 'log', '-z', '--format=', '--name-only', '--relative', '--no-renames', '--no-show-signature', '--no-ext-diff', '--no-textconv', '-n', String(limit), '--', '.'],
      { cwd: HOME, env: { ...process.env, ...ENV }, encoding: 'utf8', timeout: 15000, maxBuffer: 2 ** 27, stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true });
  } catch { return null; }
  const count = new Map();
  for (const name of text.split('\0')) { const path = name.trim(); if (path) count.set(path, (count.get(path) ?? 0) + 1); }
  return count.size ? count : null;
}
