(() => {
  const MSG = '[data-test="chatUserMessageText"], [data-test="messageContent"]';
  const seen = new WeakSet();
  const startedAt = Date.now();
  let cfg = DEFAULTS, hits = {}, last = {}, timer;

  const clean = t => t.replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/\u200c/g, ' ')
    .replace(/[!؟?,،🌹🙏❤️]/gu, '').replace(/\s+/g, ' ').trim();
  const isDot = t => /^[.\u06D4•·∙●‧・．*+-]+$/.test(t);
  const matches = (rule, text) => rule.phrases.split(/[,،\n]/).map(clean).filter(Boolean)
    .some(p => isDot(p) ? isDot(text) : p === text);

  chrome.storage.local.get(DEFAULTS, v => { cfg = v; });
  chrome.storage.onChanged.addListener(changes => {
    if (Object.keys(changes).every(k => k === 'lang' || k === 'theme')) return;
    clearTimeout(timer);
    hits = {}; last = {};
    chrome.storage.local.get(DEFAULTS, v => { cfg = v; });
  });

  function beep() {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1);
  }

  function send(text) {
    const input = document.querySelector('#message-input');
    const button = document.querySelector('[data-test="sendMessageButton"]');
    if (!input || !button) return alert('کادر چت پیدا نشد؛ گپ عمومی را باز کن.');
    if (input.value.trim()) return alert('در کادر چت متن نوشته‌ای؛ خودت پیام بفرست.');
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    setter.call(input, text);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    setTimeout(() => button.click(), 500);
  }

  function trigger(rule) {
    if (cfg.sound) beep();
    if (window.Notification && Notification.permission === 'granted') new Notification('تشخیص داده شد: ' + rule.reply);
    if (!cfg.autoSend) return;
    clearTimeout(timer);
    const delay = cfg.delayMin + Math.random() * Math.max(0, cfg.delayMax - cfg.delayMin);
    timer = setTimeout(() => send(rule.reply), delay * 1000);
  }

  new MutationObserver(() => {
    document.querySelectorAll(MSG).forEach(el => {
      if (seen.has(el)) return;
      seen.add(el);
      const now = Date.now();
      if (!cfg.enabled || now - startedAt < 20000) return;
      // فهرست خالی (گلوله بدون متن) هم نقطه حساب می‌شود
      const text = clean(el.textContent) || (el.querySelector('li') ? '.' : '');
      const i = cfg.rules.findIndex(r => r.on && r.reply && matches(r, text));
      if (i < 0) return;
      hits[i] = (hits[i] || []).filter(t => now - t < cfg.windowSec * 1000);
      hits[i].push(now);
      if (hits[i].length >= cfg.threshold && now - (last[i] || 0) > cfg.cooldownMin * 60000) {
        last[i] = now;
        hits[i] = [];
        trigger(cfg.rules[i]);
      }
    });
  }).observe(document.body, { childList: true, subtree: true });

  if (window.Notification) Notification.requestPermission();
})();

// نشانگر وضعیت گوشه صفحه
(() => {
  const badge = document.createElement('div');
  badge.dir = 'rtl';
  badge.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99999;padding:6px 10px;border-radius:8px;color:#fff;font:12px Tahoma;pointer-events:none;white-space:pre';
  document.body.append(badge);
  let enabled = true, en = true;
  const load = () => chrome.storage.local.get({ enabled: true, lang: 'en' }, v => { enabled = v.enabled; en = v.lang === 'en'; });
  load();
  chrome.storage.onChanged.addListener(load);
  setInterval(() => {
    badge.dir = en ? 'ltr' : 'rtl';
    const list = document.querySelectorAll('[data-test="chatUserMessageText"], [data-test="messageContent"]');
    const input = document.querySelector('#message-input');
    const ok = enabled && list.length && input;
    const lastText = list.length ? (list[list.length - 1].textContent.trim().slice(0, 30) || (list[list.length - 1].querySelector('li') ? '• (dot)' : '---')) : '---';
    badge.style.background = !enabled ? '#666' : ok ? '#17803d' : '#b45309';
    badge.textContent = (enabled ? (en ? 'Buddy on' : 'دستیار فعال') : (en ? 'Buddy off' : 'دستیار خاموش'))
      + (en ? '\nMessages seen: ' : '\nپیام‌های دیده‌شده: ') + list.length
      + (en ? '\nLast: ' : '\nآخرین پیام: ') + lastText
      + (en ? '\nChat box: ' : '\nکادر چت: ') + (input ? (en ? 'found' : 'پیدا شد') : (en ? 'not found' : 'پیدا نشد'));
  }, 2000);
})();
