const $ = id => document.getElementById(id);
const intro = $('intro'), loop = $('loop'), stage = $('stage'), reader = $('reader'), sheet = $('sheet'), cover = $('cover');
const pageContent = $('page-content');
let seconds = 0;
const enter = () => stage.classList.add('in');
let usingVideo = false;
function videoFallback() {
  if (usingVideo) return;
  usingVideo = true;
  document.documentElement.classList.add('video');
  enter();
  let cur = intro;
  loop.poster = 'https://soft-frangollo-0d6e42.netlify.app/assets/poster.jpg';
  const play = () => { if (cur.paused) cur.play().catch(() => {}); };
  intro.onended = () => { cur = loop; play(); };
  loop.addEventListener('playing', () => { intro.style.visibility = 'hidden'; }, { once: true });
  intro.preload = loop.preload = 'auto';
  loop.style.zIndex = 0; intro.style.zIndex = 1; play();
  ['touchend', 'click', 'visibilitychange'].forEach(n => document.addEventListener(n, play));
  (function tick() {
    seconds = cur === loop ? 4 + loop.currentTime : intro.currentTime;
    requestAnimationFrame(tick);
  })();
}
function split(buf) {
  const b = new Uint8Array(buf), at = [];
  for (let i = 0; i + 3 < b.length; i++) {
    if (!b[i] && !b[i + 1] && b[i + 2] === 1 && (b[i + 3] & 31) === 9) {
      at.push(i && !b[i - 1] ? i - 1 : i); i += 3;
    }
  }
  return at.map((s, k) => b.subarray(s, at[k + 1] ?? b.length));
}
function isKey(u) {
  for (let i = 0; i + 3 < u.length; i++) if (!u[i] && !u[i + 1] && u[i + 2] === 1) {
    const t = u[i + 3] & 31; if (t === 5) return true; if (t === 1) return false;
  }
  return false;
}
function codecOf(u) {
  for (let i = 0; i + 6 < u.length; i++) if (!u[i] && !u[i + 1] && u[i + 2] === 1 && (u[i + 3] & 31) === 7)
    return 'avc1.' + [4, 5, 6].map(k => u[i + k].toString(16).padStart(2, '0')).join('');
}
async function canvasPlayer() {
  if (!('VideoDecoder' in window)) throw Error('no WebCodecs');
  const get = async n => { const r = await fetch(`assets/${n}.h264`); if (!r.ok) throw Error(n); return split(await r.arrayBuffer()); };
  const later = get('loop'); later.catch(() => {});
  const first = await get('intro'); let rest = null; later.then(f => rest = f, videoFallback);
  const ctx = $('film').getContext('2d'), queue = []; let fed = 0, shown = -1, last = null, dead = false;
  const stop = () => { dead = true; queue.forEach(f => f.close()); videoFallback(); };
  const dec = new VideoDecoder({ output: f => queue.push(f), error: stop });
  dec.configure({ codec: codecOf(first[0]), optimizeForLatency: true });
  setTimeout(() => { if (shown < 0 && !dead) stop(); }, 6000);
  requestAnimationFrame(function tick(now) {
    if (dead) return;
    while (fed - shown <= 10) {
      const n = fed - first.length, unit = fed < first.length ? first[fed] : rest && rest[n % rest.length];
      if (!unit) break;
      dec.decode(new EncodedVideoChunk({ type: isKey(unit) ? 'key' : 'delta', timestamp: fed++, data: unit }));
    }
    const dt = last === null ? 0 : Math.min(now - last, 100) / 1000; last = now;
    if (queue.length) {
      if (shown >= 0) seconds += dt;
      let frame = null;
      while (queue.length && queue[0].timestamp <= seconds * 30) { if (frame) frame.close(); frame = queue.shift(); }
      if (frame) { ctx.drawImage(frame, 0, 0, 1080, 1920); shown = frame.timestamp; frame.close(); }
    }
    if (seconds > 3) enter();
    requestAnimationFrame(tick);
  });
}
videoFallback();
(function sway() {
  const p = seconds / 11 * 2 * Math.PI;
  cover.style.translate = `0 ${Math.sin(p * 2) * 2}px`;
  requestAnimationFrame(sway);
})();
const pages = [
  { title: true, paragraphs: [LETTER.paragraphs[0], LETTER.paragraphs[1]] },
  { title: false, paragraphs: [LETTER.paragraphs[2], LETTER.paragraphs[3], LETTER.paragraphs[4], LETTER.closing], closing: true }
];
let currentPage = 0;
function renderPage() {
  pageContent.replaceChildren();
  const page = pages[currentPage];
  if (page.title) {
    const h = document.createElement('h1'); h.textContent = LETTER.title; pageContent.append(h);
  }
  page.paragraphs.forEach((text, index) => {
    const p = document.createElement('p'); p.textContent = text;
    if (page.closing && index === page.paragraphs.length - 1) p.className = 'closing';
    pageContent.append(p);
  });
  $('page-number').textContent = `${String(currentPage + 1).padStart(2, '0')} / 02`;
  $('prev').disabled = currentPage === 0;
  $('next').innerHTML = currentPage === 0 ? 'continue <span aria-hidden="true">→</span>' : 'back to the beginning <span aria-hidden="true">↶</span>';
  $('page-dots').setAttribute('aria-label', `Page ${currentPage + 1} of 2`);
  [...$('page-dots').children].forEach((dot, i) => dot.classList.toggle('active', i === currentPage));
  fit();
}
function fit() {
  if (!pageContent.children.length) return;
  let low = 14, high = 19;
  for (let i = 0; i < 12; i++) {
    const mid = (low + high) / 2;
    pageContent.style.fontSize = `${mid}px`;
    if (pageContent.scrollHeight <= pageContent.clientHeight + 1) low = mid; else high = mid;
  }
  pageContent.style.fontSize = `${low}px`;
}
renderPage();
document.fonts?.ready?.then(fit);
addEventListener('resize', fit);
window.visualViewport?.addEventListener('resize', fit);
cover.addEventListener('click', () => {
  if (!stage.classList.contains('in')) return;
  currentPage = 0; renderPage();
  stage.classList.add('gone'); reader.classList.add('show'); reader.setAttribute('aria-hidden', 'false');
  document.body.classList.add('reading');
  sheet.focus({ preventScroll: true });
});
$('next').addEventListener('click', () => {
  if (currentPage === 0) { currentPage = 1; renderPage(); }
  else { currentPage = 0; renderPage(); }
});
$('prev').addEventListener('click', () => { if (currentPage > 0) { currentPage = 0; renderPage(); } });
$('replay').addEventListener('click', () => {
  reader.classList.remove('show'); reader.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('reading'); stage.classList.remove('gone');
});