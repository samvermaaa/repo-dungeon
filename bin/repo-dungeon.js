#!/usr/bin/env node
import { readFileSync, statSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { openBrowser } from '../src/open.js';
import { startServer } from '../src/server.js';
import { openSession } from '../src/session.js';

const PORT = 5110, TRIES = 20, HERE = fileURLToPath(new URL('..', import.meta.url));
const HELP = `Turns a code project into a dungeon you can play in your browser.

  repo-dungeon [folder]   play a project (the folder you are in, if you name none)
  repo-dungeon --demo     play the game's own code

  --port <number>   use this port (otherwise ${PORT}, or the next free one)
  --no-open         do not open the browser
  --version         show the version
  --help            show this

It only reads your project, and nothing leaves your computer.`;

const stop = message => { console.error(message); process.exit(1); };

let parsed;
try { parsed = parseArgs({ allowPositionals: true, options: { port: { type: 'string' }, demo: { type: 'boolean' }, 'no-open': { type: 'boolean' }, help: { type: 'boolean', short: 'h' }, version: { type: 'boolean', short: 'v' } } }); } catch (e) { stop(e.message.split('. ')[0]); }
const { values, positionals } = parsed;
if (values.help) { console.log(HELP); process.exit(0); }
if (values.version) { console.log(JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version); process.exit(0); }

const root = values.demo ? HERE : positionals[0] ?? process.cwd(), port = Number(values.port ?? PORT);
if (!Number.isInteger(port) || port < 0 || port > 65535) stop(`--port needs a number from 0 to 65535, not "${values.port}"`);
if (!statSync(root, { throwIfNoEntry: false })?.isDirectory()) stop(`There is no folder called ${root}`);

// a big project takes a few seconds, so show that something is happening
let shown = Date.now();
const live = process.stdout.isTTY, onFile = files => { if (live && Date.now() - shown > 200) { shown = Date.now(); process.stdout.write(`\rReading ${files} files...`); } };
const session = openSession(root, { onFile, name: values.demo ? 'repo-dungeon' : undefined }), { dungeon } = session;
if (live) process.stdout.write('\r\x1b[K');
if (dungeon.tooSmall) stop(`${dungeon.name} has too little code for a dungeon. It needs at least 3 code files.\nTo see the game anyway, add --demo`);

/** Without --port, a port that is taken just means trying the next one. */
async function start(at) {
  try { return await startServer({ session, port: at }); } catch (e) {
    const taken = e.code === 'EADDRINUSE' || e.code === 'EACCES';
    if (taken && values.port === undefined && at < PORT + TRIES) return start(at + 1);
    return stop(taken ? `Port ${at} is already in use. Try another one, for example --port ${at + 1}` : `The game could not start: ${e.message}`);
  }
}
const { url } = await start(port);
console.log(`${dungeon.name}: ${dungeon.rooms.length} rooms. Play at ${url}  (Ctrl+C to stop)`);
if (live && !values['no-open']) openBrowser(url);
