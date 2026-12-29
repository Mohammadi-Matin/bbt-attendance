const TEXT = {
  en: { title: 'Watching your class', lastN: 'Check last N messages', enabled: 'Extension on', autoSend: 'Auto send (off = alert only)', sound: 'Alert sound',
    main: 'Main settings', messages: 'Messages', threshold: 'Messages needed', windowSec: 'Within (seconds)',
    cooldownMin: 'Cooldown (minutes)', delayMin: 'Min delay (seconds)', delayMax: 'Max delay (seconds)',
    on: 'Active', phrases: 'If they write', reply: 'Send', advanced: 'Custom settings for this message',
    hint: 'Empty = main setting. N is never below messages needed.', del: 'Delete', add: '+ New message', save: 'Save settings', saved: 'Saved ✓' },
  fa: { title: 'حواسم به کلاسه', lastN: 'بررسی n پیام اخیر', enabled: 'افزونه فعال', autoSend: 'ارسال خودکار (خاموش = فقط هشدار)', sound: 'صدای هشدار',
    main: 'تنظیمات اصلی', messages: 'پیام‌ها', threshold: 'حداقل تعداد پیام', windowSec: 'در بازه (ثانیه)',
    cooldownMin: 'فاصله تا بعدی (دقیقه)', delayMin: 'کمترین مکث (ثانیه)', delayMax: 'بیشترین مکث (ثانیه)',
    on: 'فعال', phrases: 'اگر نوشتند', reply: 'بفرست', advanced: 'تنظیمات جزئی این پیام',
    hint: 'خالی = تنظیم اصلی. n هیچ‌وقت کمتر از تعداد لازم نمی‌شود.', del: 'حذف', add: '+ پیام جدید', save: 'ذخیره تنظیمات', saved: 'ذخیره شد ✓' }
};
const CHECKS = ['enabled', 'autoSend', 'sound'];
const NUMBERS = { lastN: 1, threshold: 1, windowSec: 5, cooldownMin: 0, delayMin: 0, delayMax: 0 };
const $ = s => document.querySelector(s);
let lang = 'en', theme = 'dark';

const row = (key, input) => `<label><span data-t="${key}"></span>${input}</label>`;
const tile = (k, min, attr) => `<label class="tile"><span data-t="${k}"></span><input type="number" ${attr} min="${min}"></label>`;
$('#switches').innerHTML = CHECKS.map(k => row(k, `<input type="checkbox" id="${k}">`)).join('');
$('#main').innerHTML = Object.entries(NUMBERS).map(([k, min]) => tile(k, min, `id="${k}"`)).join('');

function paint() {
  const root = document.documentElement;
  root.lang = lang;
  root.dir = lang === 'fa' ? 'rtl' : 'ltr';
  root.dataset.theme = theme;
  document.querySelectorAll('[data-t]').forEach(el => el.textContent = TEXT[lang][el.dataset.t]);
  $('#lang').textContent = lang === 'en' ? 'فا' : 'EN';
  $('#theme').textContent = theme === 'dark' ? '☀' : '☾';
}

function addRule(rule = { on: true, phrases: '', reply: '' }) {
  const box = document.createElement('div');
  box.className = 'card rule';
  const fresh = !rule.phrases;
  box.innerHTML = '<div class="head"><button class="open"><b class="chip" dir="auto"></b><span class="sum" dir="auto"></span></button><input type="checkbox" class="on"></div><div class="body">'
    + row('phrases', '<input class="text phrases" dir="auto">')
    + row('reply', '<input class="text reply" dir="auto">')
    + '<details><summary data-t="advanced"></summary><small data-t="hint"></small><div class="grid">'
    + Object.entries(NUMBERS).map(([k, min]) => tile(k, min, `class="${k}"`)).join('')
    + '</div></details><button class="del" data-t="del"></button></div>';
  const head = () => {
    box.querySelector('.chip').textContent = box.querySelector('.reply').value || '?';
    box.querySelector('.sum').textContent = box.querySelector('.phrases').value;
  };
  box.querySelector('.on').checked = rule.on;
  box.querySelector('.phrases').value = rule.phrases;
  box.querySelector('.reply').value = rule.reply;
  Object.keys(NUMBERS).forEach(k => box.querySelector('.' + k).value = rule[k] ?? '');
  box.querySelector('.del').onclick = () => box.remove();
  box.querySelector('.open').onclick = () => box.classList.toggle('expanded');
  box.oninput = head;
  box.classList.toggle('expanded', fresh);
  head();
  $('#rules').append(box);
  paint();
}

chrome.storage.local.get(DEFAULTS, stored => {
  const cfg = upgrade(stored);
  lang = cfg.lang;
  theme = cfg.theme;
  CHECKS.forEach(k => $('#' + k).checked = cfg[k]);
  Object.keys(NUMBERS).forEach(k => $('#' + k).value = cfg[k]);
  cfg.rules.forEach(r => addRule(r));
  paint();
});

$('#lang').onclick = () => { lang = lang === 'en' ? 'fa' : 'en'; $('#status').textContent = ''; paint(); chrome.storage.local.set({ lang }); };
$('#theme').onclick = () => {
  theme = theme === 'dark' ? 'light' : 'dark';
  chrome.storage.local.set({ theme });
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return paint();
  // دایره‌ای از مرکز دکمه تا دورترین گوشه صفحه
  const b = $('#theme').getBoundingClientRect();
  const x = b.left + b.width / 2, y = b.top + b.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const root = document.documentElement;
  root.classList.add('switching');
  const transition = document.startViewTransition(paint);
  transition.ready.then(() => root.animate(
    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
    { duration: 650, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' }
  ));
  transition.finished.finally(() => root.classList.remove('switching'));
};
$('#add').onclick = () => addRule();
$('#save').onclick = () => {
  const cfg = { plusAdded: true };
  CHECKS.forEach(k => cfg[k] = $('#' + k).checked);
  Object.entries(NUMBERS).forEach(([k, min]) => {
    const v = $('#' + k).value;
    cfg[k] = v === '' ? DEFAULTS[k] : Math.max(min, Number(v));
  });
  cfg.rules = [...document.querySelectorAll('.rule')].map(box => {
    const rule = {
      on: box.querySelector('.on').checked,
      phrases: box.querySelector('.phrases').value.trim(),
      reply: box.querySelector('.reply').value.trim()
    };
    Object.entries(NUMBERS).forEach(([k, min]) => {
      const v = box.querySelector('.' + k).value;
      if (v !== '') rule[k] = Math.max(min, Number(v));
    });
    return rule;
  }).filter(r => r.phrases && r.reply);
  chrome.storage.local.set(cfg, () => $('#status').textContent = TEXT[lang].saved);
};
