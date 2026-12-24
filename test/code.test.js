import test from 'node:test';
import assert from 'node:assert/strict';
import { readCode } from '../src/code.js';

const names = r => Object.fromEntries(r.functions.map(f => [f.name, f.lines]));

test('javascript: names functions of every kind, and says where they are', () => {
  const r = readCode('a.js', `function one() {
  return 1;
}
const two = async () => {
  await one();
  return 2;
};
class Box {
  open() {
    return 3;
  }
  shut = () => {
    return 4;
  };
}
export default function () {
  return 5;
}
exports.six = function () {
  return 6;
};
const kit = { seven() {
  return 7;
} };
`);
  assert.deepEqual(names(r), { one: 3, two: 4, open: 3, shut: 3, a: 3, six: 3, seven: 3 });
  assert.equal(r.functions.find(f => f.name === 'open').line, 9);
});

test('a function inside a function is counted once, a callback belongs to its owner', () => {
  const r = readCode('a.js', `function outer() {
  list.map(x => {
    return x;
  });
  function inner() {
    return 1;
  }
  return inner;
}`);
  assert.deepEqual(names(r), { outer: 6, inner: 3 });
  assert.deepEqual(names(readCode('b.js', 'server.on("request", (q, s) => {\n  s.end();\n});')), { 'server.on()': 3 });
});

test('typescript and jsx', () => {
  assert.deepEqual(names(readCode('a.ts', 'enum E { A }\nexport const f = <T,>(a: T): T => {\n  return a as T;\n};\nabstract class X { abstract y(): void; }')), { f: 3 });
  assert.deepEqual(names(readCode('a.tsx', 'export function App(): JSX.Element {\n  return <div>{1}</div>;\n}')), { App: 3 });
  assert.deepEqual(names(readCode('a.jsx', 'export const App = () => (\n  <>hi</>\n);')), { App: 3 });
});

test('errors that are caught and silently ignored', () => {
  const r = readCode('a.js', `try { a(); } catch {}
try { a(); } catch (e) {
}
try { a(); } catch { /* fine: the file is optional */ }
try { a(); } catch (e) { log(e); }
b().catch(() => {});
b().catch(() => { /* fine */ });
b().catch(e => log(e));
`);
  assert.deepEqual(r.silent.map(s => s.line), [1, 2, 6]);
});

test('notes come from comments, not from strings', () => {
  const r = readCode('a.js', '// TODO: sort by date\nconst s = "TODO: not me";\n/* line one\n * FIXME handle errors */\n// todolist is a word');
  assert.deepEqual(r.notes, [{ line: 1, text: 'sort by date' }, { line: 4, text: 'handle errors' }]);
  assert.deepEqual(readCode('a.go', 'package x\n// TODO(sam): faster\n').notes, [{ line: 2, text: 'faster' }]);
  assert.equal(readCode('a.js', `// TODO ${'x'.repeat(500)}`).notes[0].text.length <= 120, true);
  assert.equal(readCode('a.js', '// TODO').notes[0].text, '');
});

test('imports', () => {
  assert.deepEqual(readCode('a.js', "import x from './x.js'; export * from '../y'; const z = require('./z'); import('./w.js'); import 'three';").imports, ['./x.js', '../y', './z', './w.js', 'three']);
  assert.deepEqual(readCode('a.py', 'import os\nfrom .near import a\nfrom pkg.deep import (b,\n  c)\n').imports, ['os', '.near', 'pkg.deep']);
});

test('python', () => {
  const r = readCode('a.py', `# TODO: tidy
class A:
    def one(self):
        """def fake():
        TODO not a note
        """
        x = [1,
2]
        return x

    async def two(self):
        def inner():
            return 1
        try:
            pass
        except ValueError:
            pass
        except KeyError:
            pass  # expected
        except OSError: pass
        return inner

y = "except: pass"
`);
  assert.deepEqual(names(r), { one: 7, two: 9, inner: 2 });
  assert.deepEqual(r.silent.map(s => s.line), [16, 20]);
  assert.deepEqual(r.notes, [{ line: 1, text: 'tidy' }]);
});

test('code it cannot read gives an empty answer, never a crash', () => {
  for (const [p, t] of [['a.js', 'function ( {{{'], ['a.ts', '\u0000\u0001'], ['a.py', 'def (((:\n"""'], ['a.js', ''], ['a.py', ''], ['a.js', '#!/usr/bin/env node\nlet a']]) {
    const r = readCode(p, t);
    assert.ok(Array.isArray(r.functions) && Array.isArray(r.silent) && Array.isArray(r.notes) && Array.isArray(r.imports), t);
  }
  assert.deepEqual(readCode('a.js', '// TODO: still found\nfunction ( {{{').notes.length, 1);
});
