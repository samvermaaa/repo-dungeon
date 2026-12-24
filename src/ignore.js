// The rules of a .gitignore file, following git's own description of them.

function toPattern(rule) {
  let out = '', i = 0;
  const has = text => rule.startsWith(text, i);
  while (i < rule.length) {
    if (i === 0 && has('**/')) { out += '(?:.*/)?'; i += 3; }
    else if (has('/**/')) { out += '/(?:.*/)?'; i += 4; }
    else if (has('/**') && i + 3 === rule.length) { out += '/.+'; i += 3; }
    else if (rule[i] === '*') { while (rule[i] === '*') i++; out += '[^/]*'; }
    else if (rule[i] === '?') { out += '[^/]'; i++; }
    else if (rule[i] === '[' && rule.indexOf(']', i + 2) > 0) {
      const end = rule.indexOf(']', i + 2);
      out += `(?!/)[${rule.slice(i + 1, end).replace(/^!/, '^').replace(/\\/g, '\\\\')}]`;
      i = end + 1;
    } else {
      if (rule[i] === '\\' && i + 1 < rule.length) i++;
      out += rule[i++].replace(/[.*+?^${}()|[\]\\/]/, '\\$&');
    }
  }
  return out;
}

/** @returns {(path: string, isFolder: boolean) => boolean|undefined} true: skip it. false: keep it. undefined: no rule says. */
export function readIgnore(text, dir) {
  const rules = [];
  for (let line of text.split(/\r?\n/)) {
    line = line.replace(/(?<!\\) +$/, '');
    if (!line || line.startsWith('#')) continue;
    const keep = line.startsWith('!');
    if (keep) line = line.slice(1);
    const folder = line.endsWith('/');
    if (folder) line = line.slice(0, -1);
    const here = line.includes('/');
    try { rules.push({ keep, folder, test: new RegExp(`^${here ? '' : '(?:.*/)?'}${toPattern(line.replace(/^\//, ''))}$`) }); } catch { /* a rule git would not understand either */ }
  }
  rules.reverse();                                           // the last rule that fits wins
  return (path, isFolder) => {
    const local = dir ? path.slice(dir.length + 1) : path, hit = rules.find(r => (isFolder || !r.folder) && r.test.test(local));
    return hit && !hit.keep;
  };
}
