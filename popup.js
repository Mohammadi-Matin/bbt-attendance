const $ = id => document.getElementById(id);
const checks = ['enabled', 'autoSend', 'sound'];
const numbers = ['threshold', 'windowSec', 'cooldownMin', 'delayMin', 'delayMax'];

const T = {
  en: { title: 'Class Buddy', enabled: 'Extension on', autoSend: 'Auto send (off = alert only)', sound: 'Alert sound',
    timing: 'Timing', threshold: 'Messages needed', windowSec: 'Within (seconds)', cooldownMin: 'Cooldown (minutes)',
    delayMin: 'Min delay (seconds)', delayMax: 'Max delay (seconds)', add: '+ New message', save: 'Save settings',
    saved: 'Saved ✓', on: 'Active', phrases: 'If they write', reply: 'Send', del: 'Delete' },
  fa: { title: 'دستیار کلاس', enabled: 'افزونه فعال', autoSend: 'ارسال خودکار (خاموش = فقط هشدار)', sound: 'صدای هشدار',
    timing: 'زمان‌بندی', threshold: 'حداقل تعداد پیام', windowSec: 'در بازه (ثانیه)', cooldownMin: 'فاصله تا بعدی (دقیقه)',
    delayMin: 'کمترین مکث (ثانیه)', delayMax: 'بیشترین مکث (ثانیه)', add: '+ پیام جدید', save: 'ذخیره تنظیمات',
    saved: T[lang].saved, on: 'فعال', phrases: 'اگر نوشتند', reply: 'بفرست', del: 'حذف' }
};
let lang = 'en', theme = 'dark';

function paint() {
  const root = document.documentElement;
  root.lang = lang;
  root.dir = lang === 'fa' ? 'rtl' : 'ltr';
  root.dataset.theme = theme;
  document.querySelectorAll('[data-t]').forEach(el => el.textContent = T[lang][el.dataset.t]);
  $('lang').textContent = lang === 'en' ? 'فا' : 'EN';
  $('theme').textContent = theme === 'dark' ? '☀' : '☾';
}

function addRule(rule = { on: true, phrases: '', reply: '' }) {
  const box = document.createElement('div');
  box.className = 'rule notch';
  box.innerHTML = `<label><span data-t="on"></span><input type="checkbox" class="on"></label>
    <label><span data-t="phrases"></span><input class="phrases" placeholder="a, b, c"></label>
    <label><span data-t="reply"></span><input class="reply"></label>
    <button data-t="del"></button>`;
  box.querySelector('.on').checked = rule.on;
  box.querySelector('.phrases').value = rule.phrases;
  box.querySelector('.reply').value = rule.reply;
  box.querySelector('button').onclick = () => box.remove();
  $('rules').append(box);
  paint();
}

chrome.storage.local.get(DEFAULTS, cfg => {
  checks.forEach(k => $(k).checked = cfg[k]);
  numbers.forEach(k => $(k).value = cfg[k]);
  lang = cfg.lang;
  theme = cfg.theme;
  cfg.rules.forEach(r => addRule(r));
  paint();
});

$('lang').onclick = () => { lang = lang === 'en' ? 'fa' : 'en'; $('status').textContent = ''; paint(); chrome.storage.local.set({ lang }); };
$('theme').onclick = () => { theme = theme === 'dark' ? 'light' : 'dark'; paint(); chrome.storage.local.set({ theme }); };
$('add').onclick = () => addRule();
$('save').onclick = () => {
  const cfg = {};
  checks.forEach(k => cfg[k] = $(k).checked);
  numbers.forEach(k => cfg[k] = Math.max(Number($(k).min), Number($(k).value) || DEFAULTS[k]));
  cfg.rules = [...document.querySelectorAll('.rule')].map(box => ({
    on: box.querySelector('.on').checked,
    phrases: box.querySelector('.phrases').value.trim(),
    reply: box.querySelector('.reply').value.trim()
  })).filter(r => r.phrases && r.reply);
  chrome.storage.local.set(cfg, () => $('status').textContent = 'ذخیره شد ✓');
};
