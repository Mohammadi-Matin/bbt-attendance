(() => {
  const MSG = '[data-test="chatUserMessageText"], [data-test="messageContent"]';
  const seen = new WeakSet();
  const startedAt = Date.now();
  let cfg = upgrade({ ...DEFAULTS }), last = {}, timers = {};

  const clean = t => t.replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/\u200c/g, ' ')
    .replace(/[!؟?,،🌹🙏❤️]/gu, '').replace(/[＋➕]/g, '+').replace(/^\++$/, '+').replace(/\s+/g, ' ').trim().replace(/^\++$/, '+');
  const isDot = t => /^[.\u06D4•·∙●‧・．]+$/.test(t);
  const matches = (rule, text) => rule.phrases.split(/[,،\n]/).map(clean).filter(Boolean)
    .some(p => isDot(p) ? isDot(text) : p === text);

  chrome.storage.local.get(DEFAULTS, v => { cfg = upgrade(v); });
  chrome.storage.onChanged.addListener(changes => {
    if (Object.keys(changes).every(k => k === 'lang' || k === 'theme')) return;
    Object.values(timers).forEach(clearTimeout);
    chrome.storage.local.get(DEFAULTS, v => { cfg = upgrade(v); });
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

  const opt = (rule, k) => Number(rule[k] ?? cfg[k]);

  function trigger(rule, i) {
    if (cfg.sound) beep();
    if (window.Notification && Notification.permission === 'granted') new Notification('تشخیص داده شد: ' + rule.reply);
    if (!cfg.autoSend) return;
    clearTimeout(timers[i]);
    const min = opt(rule, 'delayMin');
    const delay = min + Math.random() * Math.max(0, opt(rule, 'delayMax') - min);
    timers[i] = setTimeout(() => send(rule.reply), delay * 1000);
  }

  const arrived = new WeakMap(); // زمان رسیدن هر پیام (0 = تاریخچه)
  let hadMessages = false, openedAt = 0;

  new MutationObserver(() => {
    const list = [...document.querySelectorAll(MSG)];
    const now = Date.now();
    // وقتی چت تازه باز می‌شود، پیام‌های موجود تاریخچه‌اند
    if (list.length && !hadMessages) openedAt = now;
    hadMessages = list.length > 0;
    const history = now - startedAt < 20000 || now - openedAt < 3000;
    const fresh = list.filter(el => !seen.has(el));
    fresh.forEach(el => { seen.add(el); arrived.set(el, history ? 0 : now); });
    if (!cfg.enabled || history || !fresh.length) return;

    const ruleOf = el => {
      // فهرست خالی (گلوله بدون متن) یعنی مثبت
      const text = clean(el.textContent) || (el.querySelector('li') ? '+' : '');
      return cfg.rules.find(r => r.on && r.reply && matches(r, text));
    };
    new Set(fresh.map(ruleOf).filter(Boolean)).forEach(rule => {
      const need = opt(rule, 'threshold');
      const n = Math.max(opt(rule, 'lastN'), need); // n هیچ‌وقت کمتر از تعداد لازم نیست
      const count = list.slice(-n).filter(el => {
        const t = arrived.get(el);
        return t && now - t < opt(rule, 'windowSec') * 1000 && ruleOf(el) === rule;
      }).length;
      const key = rule.phrases;
      if (count >= need && now - (last[key] || 0) > opt(rule, 'cooldownMin') * 60000) {
        last[key] = now;
        trigger(rule, key);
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
    const lastText = list.length ? (list[list.length - 1].textContent.trim().slice(0, 30) || (list[list.length - 1].querySelector('li') ? '+' : '---')) : '---';
    badge.style.background = !enabled ? '#666' : ok ? '#17803d' : '#b45309';
    badge.textContent = (enabled ? (en ? 'Watching your class' : 'حواسم به کلاسه') : (en ? 'Paused' : 'متوقف'))
      + (en ? '\nMessages seen: ' : '\nپیام‌های دیده‌شده: ') + list.length
      + (en ? '\nLast: ' : '\nآخرین پیام: ') + lastText
      + (en ? '\nChat box: ' : '\nکادر چت: ') + (input ? (en ? 'found' : 'پیدا شد') : (en ? 'not found' : 'پیدا نشد'));
  }, 2000);
})();
