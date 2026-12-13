/* global document, window, caches, Audio */
const el = (id) => document.getElementById(id);
const index = 'telltale-kit-index',
  prefix = 'telltale-kit-data-',
  key = '/offline/active';
const paths = new Set([
  '/offline/',
  '/offline/kit.css',
  '/offline/kit.js',
  '/offline/worker.js',
  '/offline/app.webmanifest',
  '/offline/mark.svg',
  '/offline/lessons.json',
]);
for (let n = 1; n <= 8; n++) {
  const base = '/offline/W0' + n;
  paths.add(base + '.svg');
  for (const [grade, length] of [
    ['L', 3],
    ['M', 4],
    ['H', 5],
  ])
    for (let i = 1; i <= length; i++) paths.add(base + '-' + grade + '-' + i + '.mp3');
}
const statusText = (text) => (el('status').textContent = text);
const warn = (text) => (el('warning').textContent = text);
const net = () => (el('connection').textContent = navigator.onLine ? '已联网' : '离线使用');
window.addEventListener('online', net);
window.addEventListener('offline', net);
net();
let controller,
  installed,
  current,
  lessons = [],
  level = 'L',
  player,
  clip,
  serial = 0;
const hex = async (bytes) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (x) =>
    x.toString(16).padStart(2, '0'),
  ).join('');
async function checked(res, f) {
  if (!res?.ok || res.status !== 200 || res.redirected) throw Error('missing');
  const bytes = await res.clone().arrayBuffer();
  if (bytes.byteLength !== f.size || (await hex(bytes)) !== f.sha256) throw Error('integrity');
  return res;
}
async function manifest(pack) {
  if (
    !Array.isArray(pack.files) ||
    pack.files.length !== paths.size ||
    new Set(pack.files.map((f) => f.url)).size !== paths.size ||
    !pack.files.every(
      (f) =>
        paths.has(f.url) &&
        Number.isSafeInteger(f.size) &&
        f.size > 0 &&
        f.size < 5000000 &&
        /^[a-f0-9]{64}$/.test(f.sha256),
    ) ||
    (await hex(new TextEncoder().encode(JSON.stringify(pack.files)))).slice(0, 12) !== pack.version
  )
    throw Error('manifest');
  return pack;
}
const request = (url, signal) =>
  fetch(url, {
    credentials: 'omit',
    headers: { 'X-Telltale-Pack': '1' },
    redirect: 'error',
    cache: 'no-store',
    signal,
  });
async function pool(files, fn) {
  let cursor = 0,
    failure;
  await Promise.all(
    Array.from({ length: 5 }, async () => {
      while (!failure && cursor < files.length) {
        const file = files[cursor++];
        try {
          await fn(file);
        } catch (e) {
          failure = e;
        }
      }
    }),
  );
  if (failure) throw failure;
}
async function removeOther(keep) {
  for (const name of await caches.keys())
    if (name.startsWith(prefix) && name !== keep) await caches.delete(name);
}
async function download() {
  controller = new AbortController();
  const signal = controller.signal;
  el('stop').hidden = false;
  statusText('正在获取版本清单…');
  const pack = await manifest(await (await request('/offline/pack.json', signal)).json());
  const name = prefix + pack.version + '-' + crypto.randomUUID();
  const cache = await caches.open(name);
  const progress = el('progress');
  progress.max = pack.files.length;
  progress.hidden = false;
  progress.value = 0;
  let published = false;
  try {
    await pool(pack.files, async (f) => {
      signal.throwIfAborted();
      const res = await checked(await request(f.url, signal), f);
      await cache.put(f.url, res);
      statusText('下载与校验 ' + ++progress.value + ' / ' + progress.max);
    });
    signal.throwIfAborted();
    const pointer = await caches.open(index);
    await pointer.put(key, new Response(JSON.stringify({ ...pack, name })));
    published = true;
    await removeOther(name);
  } finally {
    if (!published) await caches.delete(name);
  }
}
async function inspect() {
  installed = undefined;
  lessons = [];
  catalog();
  const active = await caches.match(key, { cacheName: index });
  if (!active) {
    statusText('还未下载 · 联网后可准备 24 套示范课');
    return;
  }
  const pack = await manifest(await active.json());
  if (!pack.name.startsWith(prefix)) throw Error('manifest');
  installed = pack;
  const cache = await caches.open(pack.name);
  const missing = [];
  await pool(pack.files, async (f) => {
    try {
      await checked(await cache.match(f.url), f);
    } catch {
      missing.push(f.url);
    }
  });
  if (missing.length) {
    statusText('缺失或损坏 ' + missing.length + ' 个文件，请联网补下。');
    return;
  }
  lessons = await (await cache.match('/offline/lessons.json')).json();
  statusText(
    '已就绪 · ' +
      lessons.length +
      ' 套课 · ' +
      pack.files.length +
      ' 个文件完整 · 版本 ' +
      pack.version,
  );
  catalog();
}
async function run(action) {
  warn('');
  for (const id of ['install', 'clear', 'check']) el(id).disabled = true;
  try {
    await navigator.locks.request('telltale-kit', async () => {
      if (action === 'clear') {
        await caches.delete(index);
        await removeOther();
      }
      if (action === 'install') {
        try {
          await download();
        } catch {
          const cancelled = controller?.signal.aborted;
          await inspect();
          statusText(
            (cancelled ? '下载已取消。' : '下载中断或校验失败，请联网重试。') +
              el('status').textContent,
          );
          return;
        }
      }
      await inspect();
      if (action === 'clear') statusText('本机教学包已清除。');
    });
  } catch {
    statusText('本机存储无法读取。请清除后重新下载。');
  } finally {
    el('stop').hidden = el('progress').hidden = true;
    for (const id of ['install', 'clear', 'check']) el(id).disabled = false;
    el('clear').hidden = !installed && action === 'clear';
    el('check').hidden = !installed;
    el('install').textContent = installed
      ? lessons.length
        ? '更新教学包'
        : '重新补下'
      : '下载教学包';
  }
}
function node(tag, text, cls) {
  const n = document.createElement(tag);
  if (text) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}
function button(label, action, cls) {
  const b = node('button', label, cls);
  b.onclick = action;
  return b;
}
function picture(course) {
  const image = node('img');
  image.alt = course.title;
  image.src = course.image;
  image.onerror = () => warn('图片缺失，请退出本课并核对完整性。');
  return image;
}
function catalog() {
  const levels = el('levels'),
    grid = el('catalog');
  levels.replaceChildren();
  grid.replaceChildren();
  if (!lessons.length) return;
  for (const [g, title] of [
    ['L', '低段'],
    ['M', '中段'],
    ['H', '高段'],
  ]) {
    const b = button(title, () => {
      level = g;
      catalog();
    });
    b.setAttribute('aria-pressed', String(g === level));
    levels.append(b);
  }
  for (const c of lessons.filter((l) => l.id.endsWith(level))) {
    const card = node('article'),
      body = node('div');
    body.append(
      node('span', c.id, 'flag'),
      node('h2', c.title),
      node('p', c.titleEn),
      button('打开 ' + c.id, () => prepare(c)),
    );
    card.append(picture(c), body);
    grid.append(card);
  }
}
function silence() {
  serial++;
  player?.pause();
  if (clip) URL.revokeObjectURL(clip);
  clip = player = undefined;
}
function page(...children) {
  silence();
  warn('');
  el('sheet').replaceChildren(...children);
  window.scrollTo(0, 0);
}
function prepare(c) {
  current = c;
  el('home').hidden = true;
  el('lesson').hidden = false;
  el('code').textContent = c.id + '  /  ' + c.titleEn;
  const list = node('ol');
  for (const item of c.plan) list.append(node('li', item));
  page(
    node('p', '志愿者备课  /  ' + c.id, 'flag'),
    node('h2', c.title),
    node('p', c.question),
    list,
    node('p', '在展示释义前完成纸卡前测。轮换主讲和协作，可跳过作答。'),
    button('开始共读', () => read(0)),
    node('small', c.rights),
    node('p', c.paper.join(' · ')),
    button('打印教案和纸表', () => window.print(), 'light'),
    paper(c),
  );
}
function paper(c) {
  const wrapper = node('section', null, 'paper');
  wrapper.append(
    node('h2', '独立测评 · ' + c.id),
    node('p', '活动代号 __________　日期 ________　组别 ______　学习编号 ______'),
  );
  c.words.forEach((w, i) =>
    wrapper.append(node('p', i + 1 + '　' + w.en + '　　　前测 ____　　 后测 ____　　 复测 ____')),
  );
  wrapper.append(
    node('p', '复测活动与间隔天数 ____________________　辅助 / 缺测原因 ________________'),
    node('p', '以下由成人单独保管，前测后再展示。'),
  );
  c.words.forEach((w) => wrapper.append(node('p', w.en + '　' + w.zh + '　' + w.example)));
  return wrapper;
}
async function play(src, b) {
  silence();
  const token = serial;
  try {
    const cached = await caches.match(src, { cacheName: installed.name });
    const blob = await (
      await checked(
        cached,
        installed.files.find((f) => f.url === src),
      )
    ).blob();
    if (token !== serial) return;
    clip = URL.createObjectURL(blob);
    player = new Audio(clip);
    player.onended = () => {
      b.textContent = '再听一次';
      silence();
    };
    await player.play();
    b.textContent = '正在朗读…';
  } catch {
    b.textContent = '听这一句';
    warn('朗读不可用，请由成人带读，课后核对完整性并联网补下。');
  }
}
function read(i) {
  const line = current.lines[i],
    box = node('div', null, 'story'),
    right = node('div'),
    row = node('div', null, 'row');
  const b = button('听这一句', () => play(line.audio, b));
  right.append(
    node('p', '共读　' + (i + 1) + ' / ' + current.lines.length, 'flag'),
    node('p', line.en, 'en'),
    node('p', line.zh, 'zh'),
    b,
  );
  box.append(picture(current), right);
  if (i) row.append(button('上一句', () => read(i - 1), 'light'));
  row.append(
    i + 1 === current.lines.length ? button('看词卡', words) : button('下一句', () => read(i + 1)),
  );
  page(box, row);
}
function words() {
  const list = node('ol');
  for (const w of current.words) list.append(node('li', w.en + ' · ' + w.zh + '　' + w.example));
  page(
    node('h2', '五个故事词'),
    list,
    button('合作练习', () => game(0)),
    button('重读故事', () => read(0), 'light'),
  );
}
function game(i) {
  const w = current.words[i];
  const prompt = [
    w.en + ' 是什么意思？',
    '哪一个词表示「' + w.zh + '」？',
    w.example.replace(new RegExp('\\b' + w.en.replace(/[^a-z -]/gi, '') + '\\b', 'i'), '____'),
  ][i];
  const row = node('div', null, 'row'),
    hint = node('p', '', 'result');
  hint.setAttribute('role', 'status');
  for (const j of [1, 2, 0]) {
    const opt = current.words[(j + i * 2) % 3];
    row.append(
      button(i ? opt.en : opt.zh, () => {
        if (opt !== w) {
          hint.textContent = '再看看故事里的这一句。 ' + w.example;
          return;
        }
        hint.textContent = '答对了！ ' + w.en + ' · ' + w.zh + '　' + w.example;
        row.replaceChildren(
          button(i === 2 ? '完成练习' : '下一题', () => (i === 2 ? finish() : game(i + 1))),
        );
      }),
    );
  }
  page(
    node('p', '合作练习　' + (i + 1) + ' / 3', 'flag'),
    node('h2', prompt),
    row,
    hint,
    button('跳过这一题', () => (i === 2 ? finish() : game(i + 1)), 'light'),
  );
}
function finish() {
  page(
    node('h2', '故事读完了！'),
    node('p', '换一位伙伴，用一个词讲讲你记得的画面。'),
    node('p', '请成人独立完成纸表记录。小组练习不计个人成绩。'),
    button('再读一次', () => read(0)),
  );
}
el('exit').onclick = () => {
  silence();
  current = undefined;
  warn('');
  el('lesson').hidden = true;
  el('sheet').replaceChildren();
  el('home').hidden = false;
  window.scrollTo(0, 0);
};
window.addEventListener('pagehide', silence);
el('install').onclick = () => run('install');
el('clear').onclick = () => run('clear');
el('check').onclick = () => run('check');
el('stop').onclick = () => controller?.abort();
async function boot() {
  try {
    await navigator.serviceWorker.register('/offline/worker.js', { scope: '/offline/' });
    await navigator.serviceWorker.ready;
    await run('check');
  } catch {
    statusText('请通过 HTTPS 或本机预览打开，并允许使用本机存储。');
  }
}
void boot();
