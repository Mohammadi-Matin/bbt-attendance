const $ = id => document.getElementById(id);
const checks = ['enabled', 'autoSend', 'sound'];
const numbers = ['threshold', 'windowSec', 'cooldownMin', 'delayMin', 'delayMax'];

function addRule(rule = { on: true, phrases: '', reply: '' }) {
  const box = document.createElement('div');
  box.className = 'rule';
  box.innerHTML = `<label>فعال <input type="checkbox" class="on"></label>
    <label>اگر نوشتند <input class="phrases" placeholder="با ، جدا کن"></label>
    <label>بفرست <input class="reply"></label>
    <button>حذف</button>`;
  box.querySelector('.on').checked = rule.on;
  box.querySelector('.phrases').value = rule.phrases;
  box.querySelector('.reply').value = rule.reply;
  box.querySelector('button').onclick = () => box.remove();
  $('rules').append(box);
}

chrome.storage.local.get(DEFAULTS, cfg => {
  checks.forEach(k => $(k).checked = cfg[k]);
  numbers.forEach(k => $(k).value = cfg[k]);
  cfg.rules.forEach(addRule);
});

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
