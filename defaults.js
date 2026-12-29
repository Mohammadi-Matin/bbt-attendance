const PLUS = { on: true, phrases: '+، مثبت', reply: '+' };
const DEFAULTS = {
  lang: 'en', theme: 'dark', plusAdded: false, enabled: true, autoSend: true, sound: true,
  lastN: 10, threshold: 5, windowSec: 60, cooldownMin: 10, delayMin: 8, delayMax: 25,
  rules: [
    { on: true, phrases: '.', reply: '.' }, PLUS,
    { on: true, phrases: 'سلام، سلام استاد، درود', reply: 'سلام' },
    { on: true, phrases: 'خسته نباشید، خسته نباشید استاد', reply: 'خسته نباشید استاد' }
  ]
};
function upgrade(cfg) {
  if (!cfg.plusAdded && !cfg.rules.some(r => r.phrases.includes('+'))) cfg.rules = [...cfg.rules, PLUS];
  cfg.plusAdded = true;
  return cfg;
}
