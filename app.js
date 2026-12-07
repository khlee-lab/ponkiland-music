// Ponkiland Free Music — one shared player for the track list, credit lines that follow the track, copy buttons.
(() => {
  'use strict';
  const html = document.documentElement;
  const root = html.dataset.root || '';
  const siteUrl = html.dataset.base || new URL(root || './', location.href).href;   // the deployed address, wherever the site lives
  const T = JSON.parse(document.getElementById('i18n').textContent);
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  const rows = $$('.track');
  const player = $('.player'), seek = $('.p-seek'), pTitle = $('.p-title'), pTime = $('.p-time'), pDl = $('.p-dl'), pToggle = $('.p-toggle');
  const creditLine = $('#credit-line'), creditAll = $('#credit-all'), toastEl = $('.toast');
  const audio = new Audio();
  audio.preload = 'metadata';
  let cur = -1, seeking = false, toastTimer = 0;

  const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const credit = title => T.credit_fmt.replace('{title}', title).replace('{url}', siteUrl);
  const duration = () => (isFinite(audio.duration) && audio.duration) || +rows[cur].dataset.dur;

  creditAll.textContent = T.credit_all_fmt.replace('{url}', siteUrl);
  creditLine.textContent = credit(rows[0].dataset.title);
  $$('[data-url-fmt]').forEach(el => { el.textContent = el.dataset.urlFmt.replace('{url}', siteUrl); });   // e.g. the prompt for AI agents

  function select(i) {
    if (i === cur) return;
    if (cur >= 0) { rows[cur].classList.remove('is-current', 'is-playing'); $('.bar i', rows[cur]).style.width = '0'; }
    cur = i;
    const r = rows[i];
    audio.src = root + r.dataset.src;
    r.classList.add('is-current');
    pTitle.textContent = r.dataset.title;
    pDl.href = root + r.dataset.src; pDl.setAttribute('download', r.dataset.file);
    pTime.textContent = '0:00 / ' + fmt(+r.dataset.dur);
    seek.value = 0;
    creditLine.textContent = credit(r.dataset.title);
    player.hidden = false; document.body.classList.add('has-player');
  }

  function toggle(i) {
    if (i !== cur) { select(i); audio.play().catch(() => {}); }
    else if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  }

  function paint() {
    const playing = !audio.paused && !audio.ended;
    player.classList.toggle('is-playing', playing);
    pToggle.setAttribute('aria-label', playing ? T.pause : T.play);
    rows.forEach((r, i) => {
      const on = playing && i === cur;
      r.classList.toggle('is-playing', on);
      $('.play', r).setAttribute('aria-label', (on ? T.pause : T.play) + ': ' + r.dataset.title);
    });
  }

  audio.addEventListener('play', paint);
  audio.addEventListener('pause', paint);
  audio.addEventListener('timeupdate', () => {
    if (cur < 0) return;
    const d = duration(), p = d ? audio.currentTime / d : 0;
    $('.bar i', rows[cur]).style.width = (p * 100).toFixed(2) + '%';
    if (!seeking) seek.value = Math.round(p * 1000);
    pTime.textContent = fmt(audio.currentTime) + ' / ' + fmt(d);
  });
  audio.addEventListener('ended', () => { if (cur + 1 < rows.length) toggle(cur + 1); else paint(); });

  rows.forEach((r, i) => $('.play', r).addEventListener('click', () => toggle(i)));
  pToggle.addEventListener('click', () => toggle(cur));
  seek.addEventListener('input', () => { seeking = true; pTime.textContent = fmt(duration() * seek.value / 1000) + ' / ' + fmt(duration()); });
  seek.addEventListener('change', () => { audio.currentTime = duration() * seek.value / 1000; seeking = false; });
  $$('[data-play-first]').forEach(a => a.addEventListener('click', () => { if (cur < 0 || audio.paused) toggle(Math.max(cur, 0)); }));

  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1800);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); }
    catch (e) {   // older browsers, or a page that is not served over https
      const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    toast(T.copied);
  }
  $$('[data-credit]').forEach(b => b.addEventListener('click', () => copy(credit(rows[+b.dataset.credit].dataset.title))));
  $$('[data-copy]').forEach(b => b.addEventListener('click', () => copy($(b.dataset.copy).textContent)));
})();
