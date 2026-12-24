import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import { openCommand } from '../src/open.js';

const URL_ = 'http://127.0.0.1:5110/';

test('the browser is opened by the system itself, never by a program lying around in the project', () => {
  const [win, args] = openCommand(URL_, 'win32', { SystemRoot: 'C:\\Windows' });
  assert.equal(win, 'C:\\Windows\\System32\\rundll32.exe');
  assert.deepEqual(args, ['url.dll,FileProtocolHandler', URL_]);
  assert.deepEqual(openCommand(URL_, 'darwin', {}), ['/usr/bin/open', [URL_]]);
  assert.deepEqual(openCommand(URL_, 'linux', {}), ['xdg-open', [URL_]]);
  if (process.platform !== 'linux') { const [here] = openCommand(URL_); assert.ok(isAbsolute(here) && existsSync(here), here); }
});
