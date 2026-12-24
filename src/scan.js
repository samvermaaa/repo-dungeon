// Reads a project into a plain list of code files. Read-only: nothing here writes, runs or follows links.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, extname, join, posix, relative, resolve } from 'node:path';
import { readCode } from './code.js';
import { changesOf } from './history.js';
import { readIgnore } from './ignore.js';

const CODE = new Set(('.js .mjs .cjs .jsx .ts .mts .cts .tsx .py '                                           // read closely
  + '.go .rs .java .kt .kts .scala .swift .c .h .cc .cpp .cxx .hpp .hh .m .mm .cs .fs .rb .php .lua .dart .ex .exs .erl .hs .clj .ml .pl .r .jl .zig .nim .vue .svelte .sh .ps1 .sql').split(' '));
const SKIP = new Set(['node_modules', 'bower_components', 'vendor', 'dist', 'build', 'out', 'coverage', 'target', 'venv', '__pycache__']);
const TEST = /(^|\/)(tests?|__tests__|spec)\/|[._-](test|spec)\.\w+$|(^|\/)test_[^/]*\.py$|(^|\/)\w*[a-z0-9]Tests?\.(java|kt|cs|scala|swift|php)$/;
const MADE = /@generated\b|\bDO NOT EDIT\b|\bauto-?generated\b/i;  // written by a program, in its first lines
const PACKED = 200, HUGE = 4e6;                      // average characters per line, and file size, that no person writes

const countLines = text => (text === '' ? 0 : text.split('\n').length - (text.endsWith('\n') ? 1 : 0));

function entryOf(root, known) {
  let pkg;
  try { pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')); } catch { return null; }
  const bin = typeof pkg?.bin === 'string' ? pkg.bin : Object.values(pkg?.bin ?? {})[0];
  const started = String(pkg?.scripts?.start ?? '').match(/\bnode\s+(?:-\S+\s+)*(\S+)/)?.[1];
  for (const guess of [bin, started, pkg?.main]) {
    if (typeof guess === 'string' && known.has(posix.normalize(guess))) return posix.normalize(guess);
  }
  return null;
}

/** The folder git calls the top of this project, or the folder itself. */
function topOf(root) {
  for (let at = root; ; at = dirname(at)) { if (existsSync(join(at, '.git'))) return at; if (dirname(at) === at) return root; }
}

/**
 * @param {(files: number) => void} [onFile] called after each code file, to show progress
 * @returns {{ name: string, entry: string|null, files: { path: string, dir: string, lines: number, test: boolean, changes?: number, functions: object[], silent: object[], notes: object[], imports: string[] }[] }}
 */
export function scanProject(folder, onFile = () => {}) {
  const root = resolve(folder), files = [], top = topOf(root), prefix = relative(top, root).replaceAll('\\', '/');
  const rulesIn = (place, dir) => { try { return [readIgnore(readFileSync(join(place, '.gitignore'), 'utf8'), dir)]; } catch { return []; } };
  const under = path => (prefix ? `${prefix}/${path}` : path);
  const ignored = (rules, path, isFolder) => { for (let i = rules.length - 1; i >= 0; i--) { const say = rules[i](under(path), isFolder); if (say !== undefined) return say; } return false; };

  const walk = (place, dir, above) => {
    const rules = [...above, ...rulesIn(place, under(dir).replace(/\/$/, ''))];
    let entries;
    try { entries = readdirSync(place, { withFileTypes: true }); } catch { return; }      // a folder we may not open
    for (const e of entries) {
      const path = dir ? `${dir}/${e.name}` : e.name, full = join(place, e.name);
      if (e.isDirectory()) {
        if (!e.name.startsWith('.') && !SKIP.has(e.name) && !ignored(rules, path, true)) walk(full, path, rules);
      } else if (e.isFile() && CODE.has(extname(e.name).toLowerCase()) && !/\.min\.\w+$|\.d\.[mc]?ts$/.test(e.name) && !ignored(rules, path, false)) {
        let text;
        try { if (statSync(full).size > HUGE) continue; text = readFileSync(full, 'utf8'); } catch { continue; }
        const lines = countLines(text);
        if (lines && text.length / lines > PACKED || MADE.test(text.slice(0, 600).split('\n', 6).join('\n'))) continue;
        files.push({ path, dir: dir || '.', lines, test: TEST.test(path), ...readCode(path, text) });
        onFile(files.length);
      }
    }
  };
  const above = [];
  for (let i = 0, bits = prefix ? prefix.split('/') : []; i < bits.length; i++) above.push(...rulesIn(join(top, ...bits.slice(0, i)), bits.slice(0, i).join('/')));
  walk(root, '', above);
  files.sort((a, b) => (a.path < b.path ? -1 : 1));
  const changes = changesOf(root);
  if (changes) for (const f of files) f.changes = changes.get(f.path) ?? 0;
  return { name: basename(root), entry: entryOf(root, new Set(files.map(f => f.path))), files };
}
