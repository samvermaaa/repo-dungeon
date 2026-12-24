// Looks inside one code file: its functions, ignored errors, notes and imports. It only reads text; nothing is run.
import { parse } from '@babel/parser';

// TODO: a monster for code that was copied and pasted
const NOTE = /(?:^|[^\w])(?:TODO|FIXME)(?![\w])(?:\([^)]*\))?:?[ \t]*([^\r\n]*)/;
const MAX_NOTE = 120, MAX_NAME = 60;
const tidyNote = text => text.replace(/\s*(\*\/|-->)\s*$/, '').trim().slice(0, MAX_NOTE);
const EMPTY = () => ({ functions: [], silent: [], notes: [], imports: [] });

/** Notes in a comment that starts on `line`. */
function notesIn(comment, line) {
  return comment.split('\n').flatMap((row, i) => { const m = row.match(NOTE); return m ? [{ line: line + i, text: tidyNote(m[1]) }] : []; });
}
/** For languages without a reader here: look after anything that starts a comment. */
const roughNotes = text => text.split('\n').flatMap((row, i) => { const at = row.search(/\/\/|\/\*|^\s*\*|#|--|<!--|;;/); return at < 0 ? [] : notesIn(row.slice(at), i + 1); });

// ---------------------------------------------------------------- JavaScript and TypeScript
const isFunction = n => /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression|ObjectMethod|ClassMethod|ClassPrivateMethod)$/.test(n.type);
const keyName = k => (!k ? null : k.type === 'Identifier' ? k.name : k.type === 'PrivateName' ? `#${k.id.name}` : k.type === 'StringLiteral' ? k.value : k.type === 'MemberExpression' && !k.computed ? keyName(k.property) : null);
const calledName = c => (c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed ? [calledName(c.object), keyName(c.property)].filter(Boolean).join('.') : null);

function nameOf(node, parent, file) {
  if (node.id) return node.id.name;
  if (node.key) return node.computed ? null : keyName(node.key);
  if (!parent) return null;
  if (parent.type === 'VariableDeclarator') return keyName(parent.id);
  if (parent.type === 'AssignmentExpression') return keyName(parent.left);
  if (/^(ObjectProperty|ClassProperty|ClassPrivateProperty|ClassAccessorProperty)$/.test(parent.type) && !parent.computed) return keyName(parent.key);
  if (parent.type === 'ExportDefaultDeclaration') return file;
  return null;
}

function parseScript(path, text) {
  const ts = /\.[mc]?tsx?$/.test(path), common = { sourceType: 'unambiguous', errorRecovery: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true, attachComment: false };
  const tries = ts ? [path.endsWith('x') ? ['typescript', 'jsx', 'decorators'] : ['typescript', 'decorators']] : [['jsx', 'decorators'], ['jsx', 'flow', 'decorators']];
  for (const plugins of tries) { try { return parse(text, { ...common, plugins }); } catch { /* try the next dialect */ } }
  return null;
}

function readScript(path, text) {
  const ast = parseScript(path, text), out = EMPTY();
  if (!ast) return { ...out, notes: roughNotes(text) };
  const comments = ast.comments ?? [], file = path.split('/').at(-1).replace(/\.\w+$/, '');
  const explained = n => comments.some(c => c.start >= n.start && c.end <= n.end);
  const silent = (body, line) => { if (body?.type === 'BlockStatement' && !body.body.length && !explained(body)) out.silent.push({ line }); };
  const span = n => n.loc.end.line - n.loc.start.line + 1;

  const visit = (node, parent, owner) => {
    let inside = owner;
    if (isFunction(node)) {
      let name = nameOf(node, parent, file);
      if (!name && !owner && parent?.type === 'CallExpression') { const called = parent.callee === node ? null : calledName(parent.callee); name = called ? `${called}()` : null; }
      if (name) {
        const lines = span(node);
        inside = { name: name.slice(0, MAX_NAME), line: node.loc.start.line, lines };
        if (owner) owner.lines -= lines;                      // already counted here, so not again in the function around it
        out.functions.push(inside);
      }
    }
    if (node.type === 'CatchClause') silent(node.body, node.loc.start.line);
    if (node.type === 'CallExpression' || node.type === 'OptionalCallExpression') {
      const [first] = node.arguments;
      if (keyName(node.callee.property) === 'catch' && first && isFunction(first)) silent(first.body, first.loc.start.line);
      if ((node.callee.name === 'require' || node.callee.type === 'Import') && first?.type === 'StringLiteral') out.imports.push(first.value);
    }
    if (/^(ImportDeclaration|ExportNamedDeclaration|ExportAllDeclaration)$/.test(node.type) && node.source) out.imports.push(node.source.value);
    if (node.type === 'ImportExpression' && node.source.type === 'StringLiteral') out.imports.push(node.source.value);
    for (const key in node) {
      if (key === 'loc' || key === 'extra' || key === 'errors' || key === 'comments' || key === 'tokens') continue;
      const value = node[key];
      if (Array.isArray(value)) { for (const v of value) if (v?.type) visit(v, node, inside); } else if (value?.type && value.loc) visit(value, node, inside);
    }
  };
  visit(ast.program, null, null);
  out.functions = out.functions.map(f => ({ ...f, lines: Math.max(1, f.lines) }));
  out.notes = comments.flatMap(c => notesIn(c.value, c.loc.start.line));
  return out;
}

// ---------------------------------------------------------------- Python: indentation is the structure
/** Blank out strings and comments, and mark which lines carry on from the one before. */
function pythonLines(text) {
  const rows = [{ code: '', comment: null, joined: false }];
  let depth = 0, quote = null;
  for (let i = 0; i < text.length; i++) {
    const row = rows.at(-1), c = text[i];
    if (c === '\n') { if (quote?.length === 1) quote = null; rows.push({ code: '', comment: null, joined: depth > 0 || !!quote || row.code.endsWith('\\') }); continue; }
    if (quote) {
      if (c === '\\') { if (text[i + 1] !== '\n') i++; } else if (text.startsWith(quote, i)) { i += quote.length - 1; quote = null; row.code += '"'; }
      continue;
    }
    if (c === '#') { const end = text.indexOf('\n', i); row.comment = text.slice(i, end < 0 ? undefined : end); i = end < 0 ? text.length : end - 1; continue; }
    if (c === '"' || c === "'") { quote = text.startsWith(c.repeat(3), i) ? c.repeat(3) : c; i += quote.length - 1; row.code += '"'; continue; }
    if ('([{'.includes(c)) depth++; else if (')]}'.includes(c)) depth = Math.max(0, depth - 1);
    row.code += c;
  }
  return rows;
}

function readPython(text) {
  const out = EMPTY(), rows = pythonLines(text.replace(/\r\n/g, '\n')), open = [];
  const steps = rows.map((r, i) => ({ ...r, line: i + 1, indent: r.code.match(/^\s*/)[0].replace(/\t/g, '        ').length })).filter(r => !r.joined && r.code.trim());
  const lastLine = i => { let end = steps[i].line; while (rows[end]?.joined) end++; return end; };   // include the lines a statement runs over
  steps.forEach((s, i) => {
    const before = i ? lastLine(i - 1) : 0;
    while (open.length && s.indent <= open.at(-1).indent) open.pop().end = before;
    const name = s.code.match(/^\s*(?:async\s+)?def\s+(\w+)/)?.[1];
    if (name) { const f = { name: name.slice(0, MAX_NAME), line: s.line, indent: s.indent, end: 0, owner: open.at(-1) }; open.push(f); out.functions.push(f); }
    if (/^\s*except\b[^:]*:/.test(s.code)) {
      const same = s.code.replace(/^\s*except\b[^:]*:/, '').trim(), next = steps[i + 1], quiet = x => /^(pass|\.\.\.)$/.test(x.trim());
      const alone = !same && next && next.indent > s.indent && quiet(next.code) && !(steps[i + 2]?.indent >= next.indent);
      const from = s.line - 1, to = same ? s.line : next?.line ?? s.line;
      if ((quiet(same) || alone) && !rows.slice(from, to).some(r => r.comment)) out.silent.push({ line: s.line });
    }
    const from = s.code.match(/^\s*from\s+([.\w]+)\s+import\b/)?.[1], plain = s.code.match(/^\s*import\s+([\w., ]+)/)?.[1];
    if (from) out.imports.push(from); else if (plain) out.imports.push(...plain.split(',').map(x => x.trim().split(/\s/)[0]).filter(Boolean));
  });
  const end = steps.length ? lastLine(steps.length - 1) : 0;
  for (const f of open) f.end = end;
  for (const f of out.functions) f.lines = f.end - f.line + 1;
  for (const f of [...out.functions].reverse()) if (f.owner) f.owner.lines -= f.end - f.line + 1;
  out.functions = out.functions.map(({ name, line, lines }) => ({ name, line, lines: Math.max(1, lines) }));
  out.notes = rows.flatMap((r, i) => (r.comment ? notesIn(r.comment, i + 1) : []));
  return out;
}

/**
 * @returns {{ functions: { name: string, line: number, lines: number }[], silent: { line: number }[], notes: { line: number, text: string }[], imports: string[] }}
 * A function's `lines` leaves out named functions inside it.
 */
export function readCode(path, text) {
  try {
    if (/\.([mc]?js|jsx|[mc]?tsx?)$/i.test(path)) return readScript(path, text);
    if (/\.py$/i.test(path)) return readPython(text);
    return { ...EMPTY(), notes: roughNotes(text) };
  } catch { return EMPTY(); }                                // for example, code nested too deeply to follow
}
