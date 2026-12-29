const DEFAULTS = {
  lang: 'en', theme: 'dark',
  enabled: true, autoSend: true, sound: true,
  threshold: 5, windowSec: 60, cooldownMin: 10, delayMin: 8, delayMax: 25,
  rules: [
    { on: true, phrases: '.', reply: '.' },
    { on: true, phrases: 'سلام، سلام استاد، درود', reply: 'سلام' },
    { on: true, phrases: 'خسته نباشید، خسته نباشید استاد', reply: 'خسته نباشید استاد' }
  ]
};
