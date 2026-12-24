// The end of a run: a picture to share and a list to use.
import { drawText, fitLabel, textWidth } from './label.js';
import { scoreOf, todoOf, todoText } from './todo.js';
import { base, clock, START } from './words.js';

const W = 1440, H = 900, SCENE = 640, INK = '#1c1215';
/** Make an element. Text is only ever text: names from the project could be anything. */
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

/** Draw the result picture. `scene` is the moment the boss woke up. */
export function drawResult(canvas, g, scene, hide) {
  canvas.width = W; canvas.height = H;
  const x = canvas.getContext('2d'), s = scoreOf(g), box = (c, ...r) => { x.fillStyle = c; x.fillRect(...r); };
  const say = (text, a, b, k, color, right) => { const l = right ? a - textWidth(text) * k : a; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]]) drawText(x, text, l + i * k / 2, b + j * k / 2, INK, k); drawText(x, text, l, b, color, k); };
  const fit = (text, k, most) => { while (k > 3 && textWidth(text) * k > most) k--; return k; };
  x.imageSmoothingEnabled = false;
  box('#140f14', 0, 0, W, H);
  if (scene) x.drawImage(scene, 0, 0, 480, 214, 0, 0, W, 642);
  box(INK, 0, SCENE - 6, W, H); box('#94603d', 0, SCENE, W, 6); box('#241519', 0, SCENE + 6, W, H);
  const name = hide ? 'A BIG FILE' : fitLabel(base(s.boss.file), 30), size = fit(name, 14, 800), from = hide ? 'THE BOSS OF MY REPO' : `THE BOSS OF ${fitLabel(g.dungeon.name, 34)}`;
  say(from, 48, SCENE + 38, fit(from, 5, 800), '#f4d05f');
  say(name, 48, SCENE + 82, size, '#fffbe6');
  const facts = `${s.boss.lines.toLocaleString('en')} LINES${s.boss.changes ? `, CHANGED IN ${s.boss.changes} ${s.boss.changes === 1 ? 'COMMIT' : 'COMMITS'}` : ''}. BEATEN.`;
  say(facts, 48, SCENE + 190, fit(facts, 5, 800), '#ff7f7c');
  const rows = [['MONSTERS', `${s.beaten} OF ${s.foes}`], ...(s.wisps ? [['WISPS', `${s.found} OF ${s.wisps}`]] : [['ROOMS', `${s.seen} OF ${s.rooms}`]]), ['TIME', clock(s.time)], ['REVERTS', String(s.reverts)]];
  rows.forEach(([a, b], i) => { say(a, 930, SCENE + 42 + i * 38, 5, '#c9b08a'); say(b, W - 48, SCENE + 42 + i * 38, 5, '#fffbe6', true); });
  say('REPO DUNGEON', W - 48, SCENE + 208, 4, '#9bf8d8', true);
  return canvas;
}

const download = (blob, name) => { const a = el('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };

/**
 * Fill the end screen.
 * @param {{ scene: HTMLCanvasElement|null, demo?: boolean, again: () => Promise<string|void> }} options
 */
export function showEnd(screen, g, { scene, demo, again }) {
  const canvas = el('canvas', { className: 'result' }), hide = el('input', { type: 'checkbox' }), told = el('p', { className: 'told' }), sections = todoOf(g), { name, chapters, chapter } = g.dungeon;
  told.setAttribute('role', 'status');
  const safe = name.replace(/[^\w.-]/g, '-').slice(0, 60), label = () => { canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', hide.checked ? 'Result picture without names' : `Result picture: the boss of ${name}`); };
  const redraw = () => { drawResult(canvas, g, scene, hide.checked); label(); };
  hide.addEventListener('change', redraw);
  redraw();
  const button = (text, act, cls = '') => { const b = el('button', { type: 'button', className: cls, textContent: text }); b.addEventListener('click', async () => { try { told.textContent = (await act()) ?? ''; } catch { told.textContent = 'Your browser did not allow that. Use the save button instead.'; } }); return b; };
  const png = () => new Promise(y => canvas.toBlob(y)), text = () => todoText(name, sections), count = sections.reduce((n, s) => n + s.items.length, 0);
  const next = button(chapters > 1 && !demo ? `Next rooms (${chapter % chapters + 1} of ${chapters})` : 'Play again', again, 'main');
  screen.replaceChildren(el('div', { className: 'end' },
    canvas,
    el('div', { className: 'row' },
      button('Save picture', async () => { download(await png(), `repo-dungeon${hide.checked ? '' : `-${safe}`}.png`); return 'Picture saved'; }),
      button('Copy picture', async () => { await navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })]); return 'Picture copied'; }),
      el('label', {}, hide, ' Hide names'), next),
    ...(demo ? [el('h2', { textContent: 'Now play your own code' }), el('p', {}, 'Run this inside any project: ', el('code', { textContent: START }))] : []),
    el('h2', { textContent: demo ? `The to-do list (${count})` : `Your to-do list (${count})` }),
    el('p', { textContent: 'Everything you met on the way. Shrink one of these for real and it will be smaller next time. Shrink it by half and it becomes a statue.' }),
    el('div', { className: 'row' }, button('Copy list', async () => { await navigator.clipboard.writeText(text()); return 'List copied'; }), button('Save list', () => { download(new Blob([text()], { type: 'text/markdown' }), `to-do-${safe}.md`); return 'List saved'; })),
    told,
    ...sections.flatMap(s => [el('h3', { textContent: s.title }), el('ul', {}, ...s.items.map(i => el('li', {}, el('code', { textContent: i.where }), ` ${i.text}`)))]),
  ));
  screen.classList.add('on');
  screen.scrollTop = 0;
  next.focus({ preventScroll: true });
}
