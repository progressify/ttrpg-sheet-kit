const { Plugin, Notice, TFile, SuggestModal, parseYaml, moment } = require('obsidian');

const BLOCK_LANG = 'ttrpgsk-counters';
// Reserved keys: block/group options, never counters.
const RESERVED = ['label', 'name', 'layout', 'mod'];
const LAYOUTS = {
  vertical: 'vertical',
  verticale: 'vertical',
  horizontal: 'horizontal',
  orizzontale: 'horizontal',
};

// ---------------------------------------------------------------------------
// Translations
// ---------------------------------------------------------------------------

const fence = (lines) => '```' + BLOCK_LANG + '\n' + lines.join('\n') + '\n```';

const STRINGS = {
  en: {
    insertBlock: 'Insert block…',
    insertPrefix: 'Insert: ',
    menuItem: 'Insert TTRPG Sheet Kit block…',
    placeholder: 'Choose a block to insert…',
    notFound: (key) => `TTRPG Sheet Kit: cannot find "${key}" in the file.`,
    notAMap: 'the block must contain key: value pairs',
    decrease: 'Decrease',
    increase: 'Increase',
    editHint: 'Click to type a value: 25, +5, -17 (=-2 for a negative value)',
    resetCommand: 'Reset…',
    resetPlaceholder: 'Choose what to reset…',
    resetCount: (n) => (n === 1 ? '1 value' : `${n} values`),
    resetTooltip: (on, to) => `Resets on ${on.map((n) => `"${n}"`).join(', ')} → ${to}`,
    resetDone: (name, n) => `Reset "${name}": ${n === 1 ? '1 value' : `${n} values`} restored`,
    resetNothing: (name) => `Reset "${name}": every value is already at its reset point.`,
    resetErrors: {
      invalid: 'reset needs both "on" and "to", e.g. reset: { on: long, to: max }',
      noMax: 'reset to "max" needs a max',
      noMin: 'reset to "min" needs a min (min: null has none)',
      tagsTo: 'for tags, reset "to" must be none or a list, e.g. to: none',
      emptyOn: 'reset "on" needs at least one name, e.g. on: [scene, episode]',
    },
    addTag: 'Add a label',
    addTagPlaceholder: 'New label…',
    tagsErrors: {
      notList: 'options and value must be lists, e.g. value: [Poisoned]',
      notFlow: 'write options and value in brackets on one line, e.g. value: [Poisoned], to make them clickable',
    },
    descriptionsError: 'descriptions must be a map, one "Label: text" per line',
    barErrors: {
      color: (v) => `unknown colour "${v}": use red, orange, yellow, green, cyan, blue, purple, pink or a #hex code`,
      threshold: (v) => `invalid threshold "${v}": use a percentage (25%) or a number`,
      colors: 'colors must be a map, e.g. colors: { 50%: yellow, 25%: red }',
    },
    undoCommand: 'Undo last change',
    undoButton: 'Undo',
    undone: (n) => `Undone: ${n === 1 ? '1 value' : `${n} values`} restored.`,
    undoConflict: 'Cannot undo: those values were changed in the meantime.',
    columnsTitle: 'Title',
    columnsSample: ['- first item', '- second item', '- third item'],
    templates: {
      vertical: {
        name: 'Vertical counters',
        desc: 'One counter per row, with −/+',
        lines: ['label: Title             # optional', 'gold: 10', 'arrows: 18', 'hit_dice: 2/3            # value/maximum'],
      },
      horizontal: {
        name: 'Horizontal counters',
        desc: 'Counters side by side, label on top (e.g. coins)',
        lines: ['layout: horizontal', 'platinum: 0', 'gold: 0', 'silver: 0', 'copper: 0'],
      },
      abilities: {
        name: 'D&D ability scores',
        desc: 'STR, DEX, CON, INT, WIS, CHA with modifier',
        lines: [
          'layout: horizontal',
          'mod: true                # show the modifier, e.g. 14 → (+2)',
          'STR: 10',
          'DEX: 10',
          'CON: 10',
          'INT: 10',
          'WIS: 10',
          'CHA: 10',
        ],
      },
      track: {
        name: 'Checkbox track',
        desc: 'Boxes to tick (stress, spell slots, daily uses)',
        lines: [
          'stress: { label: Stress, type: track, max: 3, value: 0 }',
          'slot_1: { label: 1st level slots, type: track, max: 4, value: 0, reset: { on: long, to: min } }',
        ],
      },
      clock: {
        name: 'Clocks',
        desc: 'Segmented circles for projects, threats and countdowns',
        lines: [
          'layout: horizontal',
          'heist: { label: Heist plan, type: clock, max: 6, value: 2 }   # max = segments',
          'alert: { label: Guards alerted, type: clock, max: 4, value: 1, color: red }',
        ],
      },
      bar: {
        name: 'Bars (HP, XP)',
        desc: 'Coloured bars that change colour as they run low',
        lines: [
          'hp:',
          '  label: Hit points',
          '  type: bar',
          '  value: 24/30            # value/maximum: a bar needs a max',
          '  colors: { 50%: yellow, 25%: red }   # at or below 50%: yellow, at or below 25%: red',
          '  reset: { on: long, to: max }',
          'xp:',
          '  label: Experience',
          '  type: bar',
          '  value: 300/900',
          '  step: 50                # Shift+click = 250',
          '  color: green            # base colour (default: the theme accent)',
        ],
      },
      detailed: {
        name: 'Counter with every option',
        desc: 'Example with label, min, max, step and mod',
        lines: [
          'hp:',
          '  label: Hit points      # displayed name',
          '  value: 24',
          '  max: 30                # optional',
          '  min: 0                 # default 0, null = no minimum',
          '  step: 1                # Shift+click = step × 5',
          '  # type: track          # boxes instead of −/+ (needs max)',
          '  # mod: true            # D&D-style modifier',
          '  reset: { on: long, to: max }   # Reset… → long: back to max. Name moments as you like: session, scene…',
        ],
      },
      groups: {
        name: 'Several groups in one block',
        desc: 'Groups with their own title and layout',
        lines: [
          'coins:',
          '  label: Coins',
          '  layout: horizontal',
          '  items:',
          '    gold: 0',
          '    silver: 0',
          'resources:',
          '  label: Resources',
          '  items:',
          '    potions: 2',
          '    stress: { type: track, max: 3, value: 0 }',
        ],
      },
      conditions: {
        name: 'D&D conditions',
        desc: 'Clickable conditions (Poisoned, Prone…) with a short rule each, ＋ adds your own',
        lines: [
          'conditions:',
          '  label: Conditions',
          '  type: tags',
          '  options: [Blinded, Charmed, Deafened, Exhaustion, Frightened, Grappled, Incapacitated, Invisible, Paralyzed, Petrified, Poisoned, Prone, Restrained, Stunned, Unconscious]',
          '  value: []             # active ones, e.g. [Poisoned, Prone]',
          '  # reset: { on: long, to: none }   # clear them all with Reset…',
          '  descriptions:         # hover a label, or long-press it on mobile',
          '    Blinded: Can\'t see; fails checks that need sight. Attacks against you have advantage, yours have disadvantage.',
          '    Charmed: Can\'t attack the charmer or target it with harmful effects; the charmer has advantage on social checks with you.',
          '    Deafened: Can\'t hear; fails checks that need hearing.',
          '    Exhaustion: Cumulative levels of penalties; a long rest removes one level.',
          '    Frightened: Disadvantage on checks and attacks while the source of fear is in sight; can\'t move closer to it.',
          '    Grappled: Speed 0. Ends if the grappler is incapacitated or you are moved out of its reach.',
          '    Incapacitated: Can\'t take actions or reactions.',
          '    Invisible: Can\'t be seen without magic. Your attacks have advantage, attacks against you have disadvantage.',
          '    Paralyzed: Incapacitated, can\'t move or speak; fails Str and Dex saves. Attacks against you have advantage, hits within 5 ft are critical.',
          '    Petrified: Turned to stone; incapacitated and unaware. Resistance to all damage, immune to poison and disease.',
          '    Poisoned: Disadvantage on attack rolls and ability checks.',
          '    Prone: Can only crawl; standing up costs half your speed. Your attacks have disadvantage; attacks within 5 ft have advantage, farther ones disadvantage.',
          '    Restrained: Speed 0. Your attacks and Dex saves have disadvantage; attacks against you have advantage.',
          '    Stunned: Incapacitated, can\'t move, speaks falteringly; fails Str and Dex saves. Attacks against you have advantage.',
          '    Unconscious: Incapacitated and prone, drops what it holds, unaware; fails Str and Dex saves. Attacks have advantage, hits within 5 ft are critical.',
        ],
      },
      columns: {
        name: 'Columns callout',
        desc: 'Text in two columns (wraps the selected text)',
      },
    },
  },
  it: {
    insertBlock: 'Inserisci blocco…',
    insertPrefix: 'Inserisci: ',
    menuItem: 'Inserisci blocco TTRPG Sheet Kit…',
    placeholder: 'Scegli il blocco da inserire…',
    notFound: (key) => `TTRPG Sheet Kit: non riesco a trovare "${key}" nel file.`,
    notAMap: 'il blocco deve contenere coppie chiave: valore',
    decrease: 'Diminuisci',
    increase: 'Aumenta',
    editHint: 'Clicca per scrivere un valore: 25, +5, -17 (=-2 per un valore negativo)',
    resetCommand: 'Reset…',
    resetPlaceholder: 'Scegli cosa ripristinare…',
    resetCount: (n) => (n === 1 ? '1 valore' : `${n} valori`),
    resetTooltip: (on, to) => `Si ripristina con ${on.map((n) => `"${n}"`).join(', ')} → ${to}`,
    resetDone: (name, n) => `Reset "${name}": ${n === 1 ? '1 valore ripristinato' : `${n} valori ripristinati`}`,
    resetNothing: (name) => `Reset "${name}": tutti i valori sono già al punto di reset.`,
    resetErrors: {
      invalid: 'reset richiede sia "on" sia "to", es. reset: { on: long, to: max }',
      noMax: 'il reset a "max" richiede un max',
      noMin: 'il reset a "min" richiede un min (min: null non ne ha)',
      tagsTo: 'per le etichette, il "to" del reset deve essere none o una lista, es. to: none',
      emptyOn: 'l\'"on" del reset richiede almeno un nome, es. on: [scena, episodio]',
    },
    addTag: 'Aggiungi un\'etichetta',
    addTagPlaceholder: 'Nuova etichetta…',
    tagsErrors: {
      notList: 'options e value devono essere liste, es. value: [Avvelenato]',
      notFlow: 'scrivi options e value tra parentesi quadre su una riga, es. value: [Avvelenato], per renderle cliccabili',
    },
    descriptionsError: 'descriptions deve essere una mappa, una riga "Etichetta: testo" per ciascuna',
    barErrors: {
      color: (v) => `colore sconosciuto "${v}": usa red, orange, yellow, green, cyan, blue, purple, pink o un codice #esadecimale`,
      threshold: (v) => `soglia non valida "${v}": usa una percentuale (25%) o un numero`,
      colors: 'colors deve essere una mappa, es. colors: { 50%: yellow, 25%: red }',
    },
    undoCommand: 'Annulla ultima modifica',
    undoButton: 'Annulla',
    undone: (n) => `Annullato: ${n === 1 ? '1 valore ripristinato' : `${n} valori ripristinati`}.`,
    undoConflict: 'Impossibile annullare: quei valori sono stati cambiati nel frattempo.',
    columnsTitle: 'Titolo',
    columnsSample: ['- prima voce', '- seconda voce', '- terza voce'],
    templates: {
      vertical: {
        name: 'Contatori in verticale',
        desc: 'Un contatore per riga, con −/+',
        lines: ['label: Titolo            # facoltativo', 'oro: 10', 'frecce: 18', 'punti_fato: 2/3          # valore/massimo'],
      },
      horizontal: {
        name: 'Contatori in orizzontale',
        desc: 'Contatori affiancati, etichetta sopra (es. monete)',
        lines: ['layout: horizontal', 'platino: 0', 'oro: 0', 'argento: 0', 'bronzo: 0'],
      },
      abilities: {
        name: 'Caratteristiche D&D',
        desc: 'FOR, DES, COS, INT, SAG, CAR con modificatore',
        lines: [
          'layout: horizontal',
          'mod: true                # mostra il modificatore, es. 14 → (+2)',
          'FOR: 10',
          'DES: 10',
          'COS: 10',
          'INT: 10',
          'SAG: 10',
          'CAR: 10',
        ],
      },
      track: {
        name: 'Traccia di caselle',
        desc: 'Caselle da spuntare (stress, slot, usi giornalieri)',
        lines: [
          'stress: { label: Stress, type: track, max: 3, value: 0 }',
          'slot_1: { label: Slot 1° livello, type: track, max: 4, value: 0, reset: { on: long, to: min } }',
        ],
      },
      clock: {
        name: 'Orologi',
        desc: 'Cerchi a spicchi per progetti, minacce e conti alla rovescia',
        lines: [
          'layout: horizontal',
          'colpo: { label: Piano del colpo, type: clock, max: 6, value: 2 }   # max = spicchi',
          'allarme: { label: Guardie in allerta, type: clock, max: 4, value: 1, color: red }',
        ],
      },
      bar: {
        name: 'Barre (PF, PE)',
        desc: 'Barre colorate che cambiano colore quando calano',
        lines: [
          'pf:',
          '  label: Punti ferita',
          '  type: bar',
          '  value: 24/30            # valore/massimo: una barra richiede un max',
          '  colors: { 50%: yellow, 25%: red }   # dal 50% in giù gialla, dal 25% in giù rossa',
          '  reset: { on: long, to: max }',
          'pe:',
          '  label: Esperienza',
          '  type: bar',
          '  value: 300/900',
          '  step: 50                # Shift+clic = 250',
          '  color: green            # colore di base (predefinito: l\'accento del tema)',
        ],
      },
      detailed: {
        name: 'Contatore con tutte le opzioni',
        desc: 'Esempio con label, min, max, step e mod',
        lines: [
          'pf:',
          '  label: Punti ferita    # nome mostrato',
          '  value: 24',
          '  max: 30                # facoltativo',
          '  min: 0                 # default 0, null = nessun minimo',
          '  step: 1                # Shift+clic = step × 5',
          '  # type: track          # caselle invece di −/+ (serve max)',
          '  # mod: true            # modificatore stile D&D',
          '  reset: { on: long, to: max }   # Reset… → long: torna al massimo. Dai ai momenti i nomi che vuoi: sessione, scena…',
        ],
      },
      groups: {
        name: 'Più gruppi in un blocco',
        desc: 'Gruppi con titolo e layout propri',
        lines: [
          'soldi:',
          '  label: Soldi',
          '  layout: horizontal',
          '  items:',
          '    oro: 0',
          '    argento: 0',
          'risorse:',
          '  label: Risorse',
          '  items:',
          '    pozioni: 2',
          '    stress: { type: track, max: 3, value: 0 }',
        ],
      },
      conditions: {
        name: 'Condizioni D&D',
        desc: 'Condizioni cliccabili (Avvelenato, Prono…) con una breve regola ciascuna, ＋ ne aggiunge altre',
        lines: [
          'condizioni:',
          '  label: Condizioni',
          '  type: tags',
          '  options: [Accecato, Affascinato, Afferrato, Assordato, Avvelenato, Incapacitato, Indebolimento, Invisibile, Paralizzato, Pietrificato, Privo di sensi, Prono, Spaventato, Stordito, Trattenuto]',
          '  value: []             # quelle attive, es. [Avvelenato, Prono]',
          '  # reset: { on: long, to: none }   # le toglie tutte con Reset…',
          '  descriptions:         # passa sopra un\'etichetta, o tienila premuta su mobile',
          '    Accecato: Non vede; fallisce le prove che richiedono la vista. Gli attacchi contro di lui hanno vantaggio, i suoi svantaggio.',
          '    Affascinato: Non può attaccare chi lo ha affascinato né colpirlo con effetti dannosi; quest\'ultimo ha vantaggio nelle prove sociali con lui.',
          '    Afferrato: Velocità 0. Termina se chi lo afferra è incapacitato o se viene portato fuori dalla sua portata.',
          '    Assordato: Non sente; fallisce le prove che richiedono l\'udito.',
          '    Avvelenato: Svantaggio ai tiri per colpire e alle prove di caratteristica.',
          '    Incapacitato: Non può compiere azioni né reazioni.',
          '    Indebolimento: Livelli di penalità cumulativi; un riposo lungo ne toglie uno.',
          '    Invisibile: Non può essere visto senza magia. I suoi attacchi hanno vantaggio, quelli contro di lui svantaggio.',
          '    Paralizzato: Incapacitato, non può muoversi né parlare; fallisce i TS di Forza e Destrezza. Gli attacchi contro di lui hanno vantaggio, i colpi entro 1,5 m sono critici.',
          '    Pietrificato: Trasformato in pietra; incapacitato e ignaro di ciò che lo circonda. Resistenza a tutti i danni, immune a veleno e malattie.',
          '    Privo di sensi: Incapacitato e prono, lascia cadere ciò che tiene, ignaro; fallisce i TS di Forza e Destrezza. Gli attacchi hanno vantaggio, i colpi entro 1,5 m sono critici.',
          '    Prono: Può solo strisciare; rialzarsi costa metà velocità. I suoi attacchi hanno svantaggio; contro di lui, vantaggio entro 1,5 m e svantaggio oltre.',
          '    Spaventato: Svantaggio a prove e attacchi finché vede la fonte della paura; non può avvicinarsi a essa.',
          '    Stordito: Incapacitato, non può muoversi, parla a fatica; fallisce i TS di Forza e Destrezza. Gli attacchi contro di lui hanno vantaggio.',
          '    Trattenuto: Velocità 0. I suoi attacchi e i TS di Destrezza hanno svantaggio; gli attacchi contro di lui hanno vantaggio.',
        ],
      },
      columns: {
        name: 'Callout a colonne',
        desc: 'Testo su due colonne (avvolge il testo selezionato)',
      },
    },
  },
};

// Obsidian sets moment's locale to the app language.
function getStrings() {
  const locale = (moment && moment.locale && moment.locale()) || 'en';
  return locale.startsWith('it') ? STRINGS.it : STRINGS.en;
}

// Command ids stay the same in every language, so hotkeys survive a language change.
const TEMPLATE_IDS = ['vertical', 'horizontal', 'abilities', 'track', 'clock', 'bar', 'conditions', 'detailed', 'groups', 'columns'];

function buildTemplates(t) {
  return TEMPLATE_IDS.map((id) => {
    const tpl = t.templates[id];
    return {
      id: `insert-${id}`,
      name: tpl.name,
      desc: tpl.desc,
      text: tpl.lines ? fence(tpl.lines) : null,
      columns: id === 'columns',
    };
  });
}

// ---------------------------------------------------------------------------
// Block parsing
// ---------------------------------------------------------------------------

// Accepts 7, "7", "2/3". Returns { value, max } or null.
function parseValue(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw)) return { value: raw, max: null };
  if (typeof raw !== 'string') return null;
  const m = raw.trim().match(/^(-?\d+)(?:\s*\/\s*(-?\d+))?$/);
  if (!m) return null;
  return { value: Number(m[1]), max: m[2] !== undefined ? Number(m[2]) : null };
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function normalizeItem(key, raw, groupMod) {
  const item = {
    key,
    label: key,
    value: 0,
    min: 0,
    max: null,
    step: 1,
    type: 'number',
    mod: !!groupMod,
  };

  if (isPlainObject(raw) && raw.type === 'tags') return normalizeTags(item, raw);

  if (isPlainObject(raw)) {
    const parsed = parseValue(raw.value ?? 0);
    if (!parsed) return null;
    item.label = String(raw.label ?? raw.name ?? key);
    item.value = parsed.value;
    item.max = raw.max !== undefined ? Number(raw.max) : parsed.max;
    if (raw.min !== undefined) item.min = raw.min === null ? null : Number(raw.min);
    if (raw.step !== undefined) item.step = Number(raw.step) || 1;
    if (raw.type === 'track' || raw.type === 'bar' || raw.type === 'clock') item.type = raw.type;
    if (raw.mod !== undefined) item.mod = !!raw.mod;
    if (raw.reset !== undefined) parseReset(item, raw.reset);
    if (item.type === 'bar' || item.type === 'clock') parseBarColors(item, raw);
  } else {
    const parsed = parseValue(raw);
    if (!parsed) return null;
    item.value = parsed.value;
    item.max = parsed.max;
  }

  if (item.type === 'track' && !(item.max > 0)) item.type = 'number';
  // A clock needs 1 to CLOCK_MAX segments (thinner ones can't be clicked).
  if (item.type === 'clock' && !(item.max >= 1 && item.max <= CLOCK_MAX && Number.isInteger(item.max))) item.type = 'number';
  // A bar needs a max above its min to know how full it is.
  if (item.type === 'bar' && !(item.max !== null && item.max > (item.min ?? 0))) item.type = 'number';
  return item;
}

const CLOCK_MAX = 12;

// SVG path of segment i of n in a 100×100 clock, clockwise from 12 o'clock.
function clockSlicePath(i, n) {
  const r = 46;
  const point = (k) => {
    const a = (2 * Math.PI * k) / n - Math.PI / 2;
    return `${(50 + r * Math.cos(a)).toFixed(3)} ${(50 + r * Math.sin(a)).toFixed(3)}`;
  };
  return `M 50 50 L ${point(i)} A ${r} ${r} 0 0 1 ${point(i + 1)} Z`;
}

// Colour names follow Obsidian's palette, so they suit light and dark themes.
const BAR_COLORS = ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple', 'pink'];

// "red" → var(--color-red), "#c33" → "#c33", anything else → null.
function parseColor(raw) {
  const s = String(raw ?? '').trim().toLowerCase();
  if (BAR_COLORS.includes(s)) return `var(--color-${s})`;
  if (/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(s)) return s;
  return null;
}

// color: <base colour>, colors: { 50%: yellow, 25%: red } (thresholds in % or as numbers).
// Sets item.color, item.thresholds and, for a bad entry, item.barError = { key, arg }.
function parseBarColors(item, raw) {
  item.color = null;
  item.thresholds = [];
  if (raw.color !== undefined && raw.color !== null) {
    item.color = parseColor(raw.color);
    if (!item.color) item.barError = { key: 'color', arg: String(raw.color) };
  }
  if (raw.colors === undefined || raw.colors === null) return;
  if (!isPlainObject(raw.colors)) {
    item.barError = { key: 'colors' };
    return;
  }
  for (const [at, name] of Object.entries(raw.colors)) {
    const m = String(at).trim().match(/^(-?\d+(?:\.\d+)?)\s*(%?)$/);
    const color = parseColor(name);
    if (!m) item.barError = { key: 'threshold', arg: String(at) };
    else if (!color) item.barError = { key: 'color', arg: String(name) };
    else item.thresholds.push({ at: Number(m[1]), percent: m[2] === '%', color });
  }
}

// How full a bar is, 0–100.
function barPercent(item) {
  const min = item.min ?? 0;
  return Math.min(100, Math.max(0, ((item.value - min) / (item.max - min)) * 100));
}

// The colour of the lowest threshold the value is at or below, else the base colour
// (null = the theme accent).
function barColor(item) {
  const min = item.min ?? 0;
  let best = null;
  for (const th of item.thresholds || []) {
    const at = th.percent ? min + ((item.max - min) * th.at) / 100 : th.at;
    if (item.value <= at && (!best || at < best.at)) best = { at, color: th.color };
  }
  return best ? best.color : item.color;
}

// Tags (e.g. conditions): options: [..] are the labels, value: [..] the active ones.
// Sets item.tagsError ('notList') when either is not a list.
function normalizeTags(item, raw) {
  item.type = 'tags';
  item.label = String(raw.label ?? raw.name ?? item.key);
  const isList = (v) => v === undefined || v === null || Array.isArray(v);
  if (!isList(raw.options) || !isList(raw.value)) item.tagsError = 'notList';
  const strings = (v) => (Array.isArray(v) ? v.filter((x) => x !== null).map((x) => String(x).trim()) : []);
  item.value = [...new Set(strings(raw.value))];
  // Active labels missing from options are still shown.
  item.options = [...new Set([...strings(raw.options), ...item.value])];
  // descriptions: { Label: short text } shown on hover or long-press.
  item.descriptions = {};
  if (isPlainObject(raw.descriptions)) {
    for (const [name, text] of Object.entries(raw.descriptions)) {
      // Only plain text: empty entries (null) and nested maps are skipped.
      if ((typeof text === 'string' || typeof text === 'number') && String(text).trim()) item.descriptions[String(name).trim()] = String(text).trim();
    }
  } else if (raw.descriptions !== undefined && raw.descriptions !== null) {
    item.descriptionsError = true;
  }
  if (raw.reset !== undefined) parseReset(item, raw.reset);
  return item;
}

// reset: { on: <moment>, to: max | min | <number> }, or for tags
// { on: <moment>, to: none | [labels] }. Both fields are required.
// Sets item.reset, or item.resetError with a key of STRINGS.*.resetErrors.
function parseReset(item, raw) {
  let on = isPlainObject(raw) ? raw.on : undefined;
  const to = isPlainObject(raw) ? raw.to : undefined;
  if (on === undefined || on === null || (!Array.isArray(on) && String(on).trim() === '') || to === undefined || to === null) {
    item.resetError = 'invalid';
    return;
  }
  // "on" is one reset name or a list of them: on: long, on: [scene, episode]
  on = [...new Set((Array.isArray(on) ? on : [on]).filter((n) => n !== null).map((n) => String(n).trim()).filter(Boolean))];
  if (!on.length) {
    item.resetError = 'emptyOn';
  } else if (item.type === 'tags') {
    if (to === 'none') item.reset = { on, to: [] };
    else if (Array.isArray(to)) item.reset = { on, to: to.map((x) => String(x).trim()) };
    else item.resetError = 'tagsTo';
  } else if (to === 'max' && item.max === null) {
    item.resetError = 'noMax';
  } else if (to === 'min' && item.min === null) {
    item.resetError = 'noMin';
  } else if (to !== 'max' && to !== 'min' && !Number.isFinite(Number(to))) {
    item.resetError = 'invalid';
  } else {
    item.reset = { on, to: to === 'max' || to === 'min' ? to : Number(to) };
  }
}

// Whether a counter with reset names `on` (a list) responds to the reset `name`.
// The long rest also resets what resets on a short rest.
function resetMatches(on, name) {
  return on.some((n) => n === name || (name === 'long' && n === 'short'));
}

function resetTarget(item) {
  if (item.type === 'tags') return item.reset.to;
  if (item.reset.to === 'max') return item.max;
  if (item.reset.to === 'min') return item.min;
  return clamp(item.reset.to, item.min, item.max);
}

function itemPath(group, item) {
  return group.key ? [group.key, 'items', item.key] : [item.key];
}

function normalizeItems(obj, mod) {
  const items = [];
  for (const [key, raw] of Object.entries(obj)) {
    const item = normalizeItem(key, raw, mod);
    if (item) items.push(item);
  }
  return items;
}

function isGroup(v) {
  return isPlainObject(v) && isPlainObject(v.items);
}

// Two shapes:
//  - counters directly in the block  -> a single group
//  - groups with `items:`            -> several groups
function parseBlock(source, t) {
  const data = parseYaml(source);
  if (!isPlainObject(data)) throw new Error(t.notAMap);

  const blockLabel = data.label ?? data.name ?? null;
  const blockLayout = LAYOUTS[data.layout] ?? 'vertical';
  const blockMod = !!data.mod;
  const keys = Object.keys(data).filter((k) => !RESERVED.includes(k));

  if (keys.some((k) => isGroup(data[k]))) {
    return keys
      .filter((k) => isGroup(data[k]))
      .map((k) => {
        const g = data[k];
        const mod = g.mod !== undefined ? !!g.mod : blockMod;
        return {
          key: k,
          label: g.label ?? g.name ?? null,
          layout: LAYOUTS[g.layout] ?? blockLayout,
          items: normalizeItems(g.items, mod),
        };
      });
  }

  const flat = {};
  for (const k of keys) flat[k] = data[k];
  return [{ key: null, label: blockLabel, layout: blockLayout, items: normalizeItems(flat, blockMod) }];
}

// ---------------------------------------------------------------------------
// Editing the block text line by line, so YAML formatting and comments
// are preserved
// ---------------------------------------------------------------------------

function indentOf(line) {
  return line.match(/^\s*/)[0].length;
}

function isSkippable(line) {
  const t = line.trim();
  return t === '' || t.startsWith('#');
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Finds the direct child `key:` of the node starting after `start`,
// indented deeper than `parentIndent`. Returns the line index or -1.
function findChild(lines, start, parentIndent, key) {
  const re = new RegExp(`^\\s*(["']?)${escapeRegex(key)}\\1\\s*:`);
  let childIndent = null;
  for (let i = start; i < lines.length; i++) {
    if (isSkippable(lines[i])) continue;
    const ind = indentOf(lines[i]);
    if (ind <= parentIndent) return -1;
    if (childIndent === null) childIndent = ind;
    if (ind === childIndent && re.test(lines[i])) return i;
  }
  return -1;
}

// Finds the number to change for the counter at `path`.
// Returns { line, start, end, value } or null.
// Line of the counter at `path`: { idx, parentIndent } or null.
function findItemLine(lines, path) {
  let idx = -1;
  let parentIndent = -1;
  let start = 0;
  for (const key of path) {
    idx = findChild(lines, start, parentIndent, key);
    if (idx < 0) return null;
    parentIndent = indentOf(lines[idx]);
    start = idx + 1;
  }
  return { idx, parentIndent };
}

function findValueToken(lines, path) {
  const found = findItemLine(lines, path);
  if (!found) return null;
  const { idx, parentIndent } = found;

  const line = lines[idx];
  const colon = line.indexOf(':', indentOf(line));
  const restStart = colon + 1;
  const rest = line.slice(restStart);

  // gold: 7   |   current: 2/3   |   gold: "7"
  let m = rest.match(/^(\s*["']?)(-?\d+)/);
  if (m) {
    const s = restStart + m[1].length;
    return { line: idx, start: s, end: s + m[2].length, value: Number(m[2]) };
  }

  // gold: { label: "Gold", value: 7 }
  if (rest.trim().startsWith('{')) {
    m = rest.match(/^(.*?\bvalue\s*:\s*["']?)(-?\d+)/);
    if (!m) return null;
    const s = restStart + m[1].length;
    return { line: idx, start: s, end: s + m[2].length, value: Number(m[2]) };
  }

  // gold:
  //   label: Gold
  //   value: 7
  if (rest.trim() === '' || rest.trim().startsWith('#')) {
    const v = findChild(lines, idx + 1, parentIndent, 'value');
    if (v < 0) return null;
    const vl = lines[v];
    m = vl.match(/^(\s*["']?value["']?\s*:\s*["']?)(-?\d+)/);
    if (!m) return null;
    return { line: v, start: m[1].length, end: m[1].length + m[2].length, value: Number(m[2]) };
  }

  return null;
}

// Index of the "]" closing the flow list that opens at `open`, or -1.
function closingBracket(text, open) {
  let quote = null;
  for (let i = open + 1; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === ']') {
      return i;
    }
  }
  return -1;
}

// Finds the flow list `key: [ ... ]` of the counter at `path`, written either
// in its flow map (`x: { value: [a] }`) or on its own line (`  value: [a]`).
// Returns { line, start, end, list } (end is after "]") or null.
function findListToken(lines, path, key) {
  const found = findItemLine(lines, path);
  if (!found) return null;
  const re = new RegExp(`(^|[{,\\s])(["']?)${escapeRegex(key)}\\2\\s*:\\s*\\[`);
  const pick = (lineIdx, from) => {
    const text = lines[lineIdx];
    const m = re.exec(text.slice(from));
    if (!m) return null;
    const open = from + m.index + m[0].length - 1;
    const close = closingBracket(text, open);
    if (close < 0) return null;
    let list;
    try {
      list = parseYaml(`v: ${text.slice(open, close + 1)}`).v;
    } catch {
      return null;
    }
    if (!Array.isArray(list)) return null;
    return { line: lineIdx, start: open, end: close + 1, list: list.map((x) => String(x)) };
  };

  const line = lines[found.idx];
  const rest = line.slice(line.indexOf(':', indentOf(line)) + 1);
  if (rest.trim().startsWith('{')) return pick(found.idx, line.indexOf(':', indentOf(line)) + 1);
  if (rest.trim() !== '' && !rest.trim().startsWith('#')) return null;
  const child = findChild(lines, found.idx + 1, found.parentIndent, key);
  return child < 0 ? null : pick(child, 0);
}

// Writes a list as YAML flow: [Poisoned, "Hex: cursed"].
function formatList(list) {
  const plain = /^[^\s,:#[\]{}"'&*!|>%@`-][^,:#[\]{}]*$/;
  const reserved = /^(true|false|null|yes|no|on|off|~|-?\d+(\.\d+)?)$/i;
  const item = (x) => (plain.test(x) && !reserved.test(x) && x === x.trim() ? x : JSON.stringify(x));
  return `[${list.map(item).join(', ')}]`;
}

function sameList(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

// Applies `compute({ options, value })` to a tags counter; the result may
// change either list. Returns { lines, from, to } or null if a list is not
// written as a [flow list].
function applyTags(lines, path, compute) {
  const opt = findListToken(lines, path, 'options');
  const val = findListToken(lines, path, 'value');
  if (!opt || !val) return null;
  const from = { options: opt.list, value: val.list };
  const to = compute(from);
  const out = lines.slice();
  // Replace the later token first so the earlier one's offsets stay valid.
  const edits = [];
  if (!sameList(from.options, to.options)) edits.push([opt, to.options]);
  if (!sameList(from.value, to.value)) edits.push([val, to.value]);
  edits.sort((a, b) => b[0].line - a[0].line || b[0].start - a[0].start);
  for (const [tok, list] of edits) {
    const l = out[tok.line];
    out[tok.line] = l.slice(0, tok.start) + formatList(list) + l.slice(tok.end);
  }
  return { lines: out, from, to };
}

// Applies `compute(currentValue)` to the counter.
// Returns { lines, from, to }, or null if the counter was not found.
function applyToBlock(lines, path, compute) {
  const tok = findValueToken(lines, path);
  if (!tok) return null;
  const next = compute(tok.value);
  const out = lines.slice();
  if (next !== tok.value) {
    const l = out[tok.line];
    out[tok.line] = l.slice(0, tok.start) + String(next) + l.slice(tok.end);
  }
  return { lines: out, from: tok.value, to: next };
}

// Same as applyToBlock, returning only the new lines (or null).
function updateBlockLines(lines, path, compute) {
  const r = applyToBlock(lines, path, compute);
  return r && r.lines;
}

const FENCE_RE = /^([> \t]*)(`{3,}|~{3,})\s*([\w-]+)?/;

// Every counters block in the file, in order: { open, close, prefix, index }.
// Handles blocks inside callouts/blockquotes ("> " prefix).
function findBlocks(lines) {
  const blocks = [];
  for (let open = 0; open < lines.length; open++) {
    const m = lines[open].match(FENCE_RE);
    if (!m || m[3] !== BLOCK_LANG) continue;
    const prefix = m[1];
    for (let close = open + 1; close < lines.length; close++) {
      const body = lines[close].startsWith(prefix) ? lines[close].slice(prefix.length) : lines[close];
      if (body.trim().startsWith(m[2]) && body.trim().replace(/[`~]/g, '') === '') {
        blocks.push({ open, close, prefix, index: blocks.length });
        open = close;
        break;
      }
    }
  }
  return blocks;
}

function blockBody(lines, block) {
  return lines.slice(block.open + 1, block.close).map((l) => (l.startsWith(block.prefix) ? l.slice(block.prefix.length) : l));
}

// Writes back a body with the same number of lines.
function writeBody(lines, block, body) {
  lines.splice(block.open + 1, body.length, ...body.map((l) => block.prefix + l));
}

// Locates the block in the file: first via the lines Obsidian reports,
// then, if they don't match, by searching for a block with the same content.
function locateBlock(lines, info, source) {
  const same = (b) => blockBody(lines, b).join('\n').trim() === source.trim();
  const blocks = findBlocks(lines);
  if (info) {
    const b = blocks.find((x) => x.open === info.lineStart);
    if (b && same(b)) return b;
  }
  return blocks.find(same) || null;
}

// Every counter with a valid reset in the file: { block, path, item }.
function collectResets(lines, t) {
  const out = [];
  for (const block of findBlocks(lines)) {
    let groups;
    try {
      groups = parseBlock(blockBody(lines, block).join('\n'), t);
    } catch {
      continue;
    }
    for (const group of groups) {
      for (const item of group.items) {
        if (item.reset) out.push({ block: block.index, path: itemPath(group, item), item });
      }
    }
  }
  return out;
}

// Reset moments found in the file, with how many counters each one resets.
function countResets(entries) {
  const names = new Map();
  for (const e of entries) for (const n of e.item.reset.on) names.set(n, 0);
  // "long" is listed only when the note uses it, but then also counts "short".
  for (const name of names.keys()) {
    names.set(name, entries.filter((e) => resetMatches(e.item.reset.on, name)).length);
  }
  return names;
}

// Applies the reset `name` to the file lines.
// Returns { lines, changes: [{ block, path, label, from, to, kind? }] }:
// numbers for counters and tracks, { options, value } lists for kind 'tags'.
function applyReset(lines, name, t) {
  const out = lines.slice();
  const blocks = findBlocks(out);
  const changes = [];
  for (const e of collectResets(out, t)) {
    if (!resetMatches(e.item.reset.on, name)) continue;
    const block = blocks[e.block];
    const target = resetTarget(e.item);
    const body = blockBody(out, block);
    let r;
    if (e.item.type === 'tags') {
      r = applyTags(body, e.path, (cur) => ({ options: [...new Set([...cur.options, ...target])], value: target }));
      if (!r || (sameList(r.from.value, r.to.value) && sameList(r.from.options, r.to.options))) continue;
    } else {
      r = applyToBlock(body, e.path, () => target);
      if (!r || r.from === r.to) continue;
    }
    writeBody(out, block, r.lines);
    const change = { block: e.block, path: e.path, label: e.item.label, from: r.from, to: r.to };
    if (e.item.type === 'tags') change.kind = 'tags';
    changes.push(change);
  }
  return { lines: out, changes };
}

// Puts back the `from` values of `changes`, newest first. Returns the new
// lines, or null if any counter no longer holds the value we wrote.
function applyUndo(lines, changes) {
  const out = lines.slice();
  const blocks = findBlocks(out);
  const holds = (body, c) => {
    if (c.kind === 'tags') {
      const opt = findListToken(body, c.path, 'options');
      const val = findListToken(body, c.path, 'value');
      return opt && val && sameList(opt.list, c.to.options) && sameList(val.list, c.to.value);
    }
    const tok = findValueToken(body, c.path);
    return tok && tok.value === c.to;
  };
  for (const c of changes) {
    const block = blocks[c.block];
    if (!block || !holds(blockBody(out, block), c)) return null;
  }
  for (const c of [...changes].reverse()) {
    const block = blocks[c.block];
    const body = blockBody(out, block);
    const r = c.kind === 'tags' ? applyTags(body, c.path, () => c.from) : applyToBlock(body, c.path, () => c.from);
    writeBody(out, block, r.lines);
  }
  return out;
}

// Short text for a change in notices: "37" or "Poisoned, Prone" ("—" if empty).
function describeValue(v) {
  if (v && typeof v === 'object') return v.value.length ? v.value.join(', ') : '—';
  return String(v);
}

// Text typed in a counter: "25" sets it, "+5" / "-17" add or subtract,
// "=-2" sets a negative value. Returns compute(current) or null if invalid.
function parseInput(text) {
  const s = text.trim();
  let m = s.match(/^=\s*(-?\d+)$/);
  if (m) {
    const v = Number(m[1]);
    return () => v;
  }
  m = s.match(/^([+-])\s*(\d+)$/);
  if (m) {
    const d = Number(m[2]) * (m[1] === '-' ? -1 : 1);
    return (cur) => cur + d;
  }
  m = s.match(/^\d+$/);
  if (m) {
    const v = Number(s);
    return () => v;
  }
  return null;
}

function clamp(v, min, max) {
  if (min !== null && min !== undefined && v < min) v = min;
  if (max !== null && max !== undefined && v > max) v = max;
  return v;
}

function formatMod(v) {
  const m = Math.floor((v - 10) / 2);
  return m >= 0 ? `+${m}` : `${m}`;
}

// ---------------------------------------------------------------------------
// Inserting templates
// ---------------------------------------------------------------------------

function columnsCallout(selection, t) {
  const body = selection.trim() === '' ? t.columnsSample : selection.split('\n');
  const lines = body.map((l) => (l === '' ? '>' : '> ' + l));
  // [!ttrpgsk-columns|3] = three columns, [!ttrpgsk-columns|plain] = no border and title
  return [`> [!ttrpgsk-columns] ${t.columnsTitle}`, ...lines].join('\n');
}

function insertTemplate(editor, tpl, t) {
  const text = tpl.columns ? columnsCallout(editor.getSelection(), t) : tpl.text;
  const from = editor.getCursor('from');
  const lineText = editor.getLine(from.line);
  // Blocks must start on their own line
  const before = from.ch > 0 && lineText.slice(0, from.ch).trim() !== '' ? '\n\n' : '';
  editor.replaceSelection(before + text + '\n');
}

class TemplateModal extends SuggestModal {
  constructor(app, editor, templates, t) {
    super(app);
    this.editor = editor;
    this.templates = templates;
    this.t = t;
    this.setPlaceholder(t.placeholder);
  }

  getSuggestions(query) {
    const q = query.toLowerCase();
    return this.templates.filter((tpl) => (tpl.name + ' ' + tpl.desc).toLowerCase().includes(q));
  }

  renderSuggestion(tpl, el) {
    el.createDiv({ text: tpl.name });
    el.createEl('small', { text: tpl.desc, cls: 'tsk-suggest-desc' });
  }

  onChooseSuggestion(tpl) {
    insertTemplate(this.editor, tpl, this.t);
  }
}

class ResetModal extends SuggestModal {
  constructor(plugin, file, names) {
    super(plugin.app);
    this.plugin = plugin;
    this.file = file;
    this.names = names;
    this.setPlaceholder(plugin.t.resetPlaceholder);
  }

  getSuggestions(query) {
    const q = query.toLowerCase();
    return [...this.names.entries()].filter(([name]) => name.toLowerCase().includes(q)).map(([name, count]) => ({ name, count }));
  }

  renderSuggestion(s, el) {
    el.createDiv({ text: s.name });
    el.createEl('small', { text: this.plugin.t.resetCount(s.count), cls: 'tsk-suggest-desc' });
  }

  onChooseSuggestion(s) {
    this.plugin.runReset(this.file, s.name);
  }
}

// ---------------------------------------------------------------------------
// Plugin
// ---------------------------------------------------------------------------

// Undo entries kept in memory (all notes together); lost when Obsidian closes.
const HISTORY_LIMIT = 100;
const NOTICE_MS = 10000;

class TtrpgSheetKitPlugin extends Plugin {
  onload() {
    this.t = getStrings();
    this.templates = buildTemplates(this.t);
    // [{ path, changes: [{ block, path, label, from, to }] }], oldest first
    this.history = [];
    // note path -> Map(reset moment -> number of counters)
    this.resetIndex = new Map();

    this.registerMarkdownCodeBlockProcessor(BLOCK_LANG, (source, el, ctx) => this.render(source, el, ctx));

    // One command that lists every template, plus one per template
    // (so each can get its own hotkey).
    this.addCommand({
      id: 'insert-block',
      name: this.t.insertBlock,
      editorCallback: (editor) => this.openTemplates(editor),
    });
    for (const tpl of this.templates) {
      this.addCommand({
        id: tpl.id,
        name: this.t.insertPrefix + tpl.name,
        editorCallback: (editor) => insertTemplate(editor, tpl, this.t),
      });
    }

    // Listed only when the open note has counters with a reset.
    this.addCommand({
      id: 'reset',
      name: this.t.resetCommand,
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveFile();
        const names = file && this.resetIndex.get(file.path);
        if (!names || names.size === 0) return false;
        if (!checking) new ResetModal(this, file, names).open();
        return true;
      },
    });

    // Listed only when there is something to undo in the open note.
    this.addCommand({
      id: 'undo',
      name: this.t.undoCommand,
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveFile();
        const entry = file && this.lastEntry(file.path);
        if (!entry) return false;
        if (!checking) this.undo(file, entry);
        return true;
      },
    });

    this.registerEvent(
      this.app.workspace.on('editor-menu', (menu, editor) => {
        menu.addItem((item) =>
          item
            .setTitle(this.t.menuItem)
            .setIcon('plus-square')
            .onClick(() => this.openTemplates(editor))
        );
      })
    );

    // Keep the reset index of the open note up to date.
    this.registerEvent(this.app.workspace.on('file-open', (file) => this.indexResets(file)));
    this.registerEvent(
      this.app.vault.on('modify', (file) => {
        if (file === this.app.workspace.getActiveFile()) this.indexResets(file);
      })
    );
    this.registerEvent(
      this.app.vault.on('rename', (file, oldPath) => {
        for (const entry of this.history) if (entry.path === oldPath) entry.path = file.path;
        if (this.resetIndex.has(oldPath)) {
          this.resetIndex.set(file.path, this.resetIndex.get(oldPath));
          this.resetIndex.delete(oldPath);
        }
      })
    );
    this.registerEvent(
      this.app.vault.on('delete', (file) => {
        this.history = this.history.filter((e) => e.path !== file.path);
        this.resetIndex.delete(file.path);
      })
    );
    this.app.workspace.onLayoutReady(() => this.indexResets(this.app.workspace.getActiveFile()));
  }

  openTemplates(editor) {
    new TemplateModal(this.app, editor, this.templates, this.t).open();
  }

  async indexResets(file) {
    if (!(file instanceof TFile) || file.extension !== 'md') return;
    const data = await this.app.vault.cachedRead(file);
    this.resetIndex.set(file.path, countResets(collectResets(data.split('\n'), this.t)));
  }

  // --- history -------------------------------------------------------------

  record(file, changes) {
    if (changes.length === 0) return null;
    const entry = { path: file.path, changes };
    this.history.push(entry);
    if (this.history.length > HISTORY_LIMIT) this.history.shift();
    return entry;
  }

  lastEntry(path) {
    for (let i = this.history.length - 1; i >= 0; i--) if (this.history[i].path === path) return this.history[i];
    return null;
  }

  async undo(file, entry) {
    let lines = null;
    await this.app.vault.process(file, (data) => {
      lines = applyUndo(data.split('\n'), entry.changes);
      return lines ? lines.join('\n') : data;
    });
    // Either way the entry can't be undone again.
    this.history = this.history.filter((e) => e !== entry);
    new Notice(lines ? this.t.undone(entry.changes.length) : this.t.undoConflict);
  }

  // --- reset ---------------------------------------------------------------

  async runReset(file, name) {
    let changes = [];
    await this.app.vault.process(file, (data) => {
      const r = applyReset(data.split('\n'), name, this.t);
      changes = r.changes;
      return changes.length ? r.lines.join('\n') : data;
    });
    if (changes.length === 0) {
      new Notice(this.t.resetNothing(name));
      return;
    }
    const entry = this.record(file, changes);
    const summary = changes
      .slice(0, 4)
      .map((c) => `${c.label} ${describeValue(c.from)}→${describeValue(c.to)}`)
      .join(' · ');
    let notice;
    const content = createFragment((f) => {
      f.createDiv({ text: this.t.resetDone(name, changes.length) });
      f.createDiv({ cls: 'tsk-notice-detail', text: summary + (changes.length > 4 ? ' · …' : '') });
      const btn = f.createEl('button', { cls: 'tsk-notice-undo', text: this.t.undoButton });
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        notice.hide();
        this.undo(file, entry);
      });
    });
    notice = new Notice(content, NOTICE_MS);
  }

  // --- rendering -----------------------------------------------------------

  render(source, el, ctx) {
    let groups;
    try {
      groups = parseBlock(source, this.t);
    } catch (e) {
      el.createEl('pre', { cls: 'tsk-error', text: `${BLOCK_LANG}: ${e.message}` });
      return;
    }

    const sourceLines = source.split('\n');
    const root = el.createDiv({ cls: 'tsk-counters' });
    for (const group of groups) {
      const g = root.createDiv({ cls: `tsk-group tsk-layout-${group.layout}` });
      if (group.items.some((i) => i.mod)) g.addClass('tsk-has-mod');
      if (group.label) g.createDiv({ cls: 'tsk-group-title', text: String(group.label) });
      const list = g.createDiv({ cls: 'tsk-items' });
      for (const item of group.items) {
        const path = itemPath(group, item);
        // Tags can only be rewritten when both lists are [flow lists].
        if (item.type === 'tags' && !item.tagsError) {
          if (!findListToken(sourceLines, path, 'options') || !findListToken(sourceLines, path, 'value')) item.tagsError = 'notFlow';
        }
        this.renderItem(list, item, (compute) => this.change(el, source, ctx, path, item, compute));
      }
    }
  }

  renderItem(parent, item, change) {
    const row = parent.createDiv({ cls: `tsk-item tsk-type-${item.type}` });
    const label = row.createDiv({ cls: 'tsk-label', text: item.label });
    if (item.reset) {
      const to = Array.isArray(item.reset.to) ? item.reset.to.join(', ') || 'none' : item.reset.to;
      label.createSpan({ cls: 'tsk-reset-icon', text: '↺', attr: { 'aria-label': this.t.resetTooltip(item.reset.on, to) } });
    }

    if (item.type === 'tags') {
      const tags = row.createDiv({ cls: 'tsk-tags' });
      const editable = !item.tagsError;
      for (const name of item.options) {
        const active = item.value.includes(name);
        const tag = tags.createEl('button', { cls: 'tsk-tag' + (active ? ' is-active' : ''), text: name, attr: { 'aria-pressed': String(active) } });
        const desc = item.descriptions[name];
        if (desc) {
          // Hover shows the tooltip; long-press (needed on mobile) shows it below the labels.
          tag.addClass('has-desc');
          tag.setAttribute('aria-label', `${name}: ${desc}`);
          bindLongPress(tag, () => this.showTagDescription(row, name, desc));
        }
        if (!editable) tag.disabled = true;
        else
          bindClick(tag, () =>
            change((cur) => ({
              options: cur.options,
              value: cur.value.includes(name) ? cur.value.filter((x) => x !== name) : [...cur.value, name],
            }))
          );
      }
      if (editable) {
        const add = tags.createEl('button', { cls: 'tsk-tag tsk-tag-add', text: '＋', attr: { 'aria-label': this.t.addTag } });
        bindClick(add, () => this.startAddTag(tags, add, change));
      }
    } else if (item.type === 'track') {
      const track = row.createDiv({ cls: 'tsk-track' });
      for (let i = 0; i < item.max; i++) {
        const box = track.createEl('button', {
          cls: 'tsk-box' + (i < item.value ? ' is-filled' : ''),
          attr: { 'aria-label': `${item.label} ${i + 1}` },
        });
        bindClick(box, () => change((cur) => (cur === i + 1 ? i : i + 1)));
      }
    } else if (item.type === 'clock') {
      // Segments clockwise from 12; click one like a track box. The count sits below.
      const wrap = row.createDiv({ cls: 'tsk-clock' });
      const svg = wrap.createSvg('svg', { cls: 'tsk-clock-face', attr: { viewBox: '0 0 100 100', role: 'group', 'aria-label': `${item.label} ${item.value}/${item.max}` } });
      const color = barColor(item);
      if (color) svg.style.setProperty('--tsk-clock-color', color);
      for (let i = 0; i < item.max; i++) {
        const attr = { 'aria-label': `${item.label} ${i + 1}`, role: 'button' };
        const slice =
          item.max === 1
            ? svg.createSvg('circle', { attr: { ...attr, cx: 50, cy: 50, r: 46 } })
            : svg.createSvg('path', { attr: { ...attr, d: clockSlicePath(i, item.max) } });
        slice.addClass('tsk-clock-slice');
        if (i < item.value) slice.addClass('is-filled');
        bindClick(slice, () => change((cur) => (cur === i + 1 ? i : i + 1)));
      }
      wrap.createDiv({ cls: 'tsk-clock-count', text: `${item.value}/${item.max}` });
    } else if (item.type === 'bar') {
      // −/+ next to the label, the bar below with the value written on it.
      const controls = row.createDiv({ cls: 'tsk-controls' });
      this.renderStepButtons(controls, item, change);
      const bar = row.createDiv({ cls: 'tsk-bar is-editable', attr: { 'aria-label': this.t.editHint } });
      const color = barColor(item);
      if (color) bar.style.setProperty('--tsk-bar-color', color);
      bar.createDiv({ cls: 'tsk-bar-fill' }).style.width = `${barPercent(item)}%`;
      bar.createSpan({ cls: 'tsk-bar-text', text: `${item.value} / ${item.max}` });
      bindClick(bar, () => this.startEdit(bar, item, change));
    } else {
      const controls = row.createDiv({ cls: 'tsk-controls' });
      this.renderStepButtons(controls, item, change, () => {
        const value = controls.createDiv({ cls: 'tsk-value is-editable', attr: { 'aria-label': this.t.editHint } });
        value.createSpan({ cls: 'tsk-number', text: String(item.value) });
        if (item.max !== null) value.createSpan({ cls: 'tsk-max', text: `/${item.max}` });
        if (item.mod) value.createSpan({ cls: 'tsk-mod', text: `(${formatMod(item.value)})` });
        bindClick(value, () => this.startEdit(value, item, change));
      });
    }

    if (item.tagsError) row.createDiv({ cls: 'tsk-warning', text: this.t.tagsErrors[item.tagsError] });
    if (item.descriptionsError) row.createDiv({ cls: 'tsk-warning', text: this.t.descriptionsError });
    if (item.resetError) row.createDiv({ cls: 'tsk-warning', text: this.t.resetErrors[item.resetError] });
    if (item.barError) {
      const msg = this.t.barErrors[item.barError.key];
      row.createDiv({ cls: 'tsk-warning', text: typeof msg === 'function' ? msg(item.barError.arg) : msg });
    }
  }

  // − [whatever renderMiddle adds] +, with Shift+click = step × 5.
  renderStepButtons(controls, item, change, renderMiddle) {
    const minus = controls.createEl('button', { cls: 'tsk-btn tsk-minus', text: '−', attr: { 'aria-label': this.t.decrease } });
    if (renderMiddle) renderMiddle();
    const plus = controls.createEl('button', { cls: 'tsk-btn tsk-plus', text: '+', attr: { 'aria-label': this.t.increase } });
    bindClick(minus, (e) => change((cur) => cur - item.step * (e.shiftKey ? 5 : 1)));
    bindClick(plus, (e) => change((cur) => cur + item.step * (e.shiftKey ? 5 : 1)));
  }

  // Shows a tag's description under the labels (one at a time per counter);
  // long-pressing the same tag again, or tapping the text, hides it.
  showTagDescription(row, name, desc) {
    const old = row.querySelector('.tsk-tag-desc');
    const same = old && old.dataset.tag === name;
    if (old) old.remove();
    if (same) return;
    const box = createDiv({ cls: 'tsk-tag-desc', attr: { role: 'note', 'data-tag': name } });
    box.createEl('strong', { text: name });
    box.appendText(` ${desc}`);
    row.querySelector('.tsk-tags').insertAdjacentElement('afterend', box);
    bindClick(box, () => box.remove());
  }

  // Replaces the ＋ tag with a text field: Enter adds and activates the label,
  // Esc or clicking away cancels.
  startAddTag(tags, addBtn, change) {
    if (tags.hasClass('is-adding')) return;
    tags.addClass('is-adding');
    const input = tags.createEl('input', { cls: 'tsk-input tsk-tag-input', type: 'text', attr: { placeholder: this.t.addTagPlaceholder } });
    let done = false;
    const close = () => {
      if (done) return;
      done = true;
      input.remove();
      tags.removeClass('is-adding');
    };
    for (const ev of ['mousedown', 'click']) input.addEventListener(ev, (e) => e.stopPropagation());
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        e.preventDefault();
        const name = input.value.trim();
        if (!name) {
          close();
          return;
        }
        close();
        change((cur) => ({
          options: cur.options.includes(name) ? cur.options : [...cur.options, name],
          value: cur.value.includes(name) ? cur.value : [...cur.value, name],
        }));
      } else if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
    });
    input.addEventListener('blur', close);
    input.focus();
  }

  // Turns the number into a text field: Enter saves, Esc or clicking away cancels.
  startEdit(valueEl, item, change) {
    if (valueEl.hasClass('is-editing')) return;
    valueEl.addClass('is-editing');
    const input = valueEl.createEl('input', { cls: 'tsk-input', type: 'text', value: String(item.value) });
    let done = false;
    const close = () => {
      if (done) return;
      done = true;
      input.remove();
      valueEl.removeClass('is-editing');
    };
    // Let the field take the cursor; keep keys away from the editor and hotkeys.
    for (const ev of ['mousedown', 'click']) input.addEventListener(ev, (e) => e.stopPropagation());
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        e.preventDefault();
        const compute = parseInput(input.value);
        if (!compute) {
          input.addClass('is-invalid');
          return;
        }
        close();
        change(compute);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        close();
      } else {
        input.removeClass('is-invalid');
      }
    });
    input.addEventListener('blur', close);
    input.focus();
    input.select();
  }

  async change(el, source, ctx, path, item, compute) {
    const file = this.app.vault.getAbstractFileByPath(ctx.sourcePath);
    if (!(file instanceof TFile)) return;
    const info = ctx.getSectionInfo(el);
    let failed = false;
    let changed = null;

    await this.app.vault.process(file, (data) => {
      const lines = data.split('\n');
      const block = locateBlock(lines, info, source);
      if (!block) {
        failed = true;
        return data;
      }
      const body = blockBody(lines, block);
      const tags = item.type === 'tags';
      const r = tags ? applyTags(body, path, compute) : applyToBlock(body, path, (cur) => clamp(compute(cur), item.min, item.max));
      if (!r) {
        failed = true;
        return data;
      }
      const same = tags ? sameList(r.from.value, r.to.value) && sameList(r.from.options, r.to.options) : r.from === r.to;
      if (same) return data;
      writeBody(lines, block, r.lines);
      changed = { block: block.index, path, label: item.label, from: r.from, to: r.to };
      if (tags) changed.kind = 'tags';
      return lines.join('\n');
    });

    if (failed) new Notice(this.t.notFound(path[path.length - 1]));
    if (changed) this.record(file, [changed]);
  }
}

// Keeps a click in Live Preview from moving the cursor into the block
// (which would reveal the source) instead of pressing the button.
// Calls handler after the pointer is held still on el for `ms`, and swallows
// the click that follows, so a long-press doesn't also toggle the tag.
// Register it before bindClick: capture listeners on the target run first.
function bindLongPress(el, handler, ms = 500) {
  let timer = null;
  let fired = false;
  let start = null;
  const cancel = () => {
    if (timer) window.clearTimeout(timer);
    timer = null;
  };
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    fired = false;
    start = [e.clientX, e.clientY];
    cancel();
    timer = window.setTimeout(() => {
      timer = null;
      fired = true;
      handler();
    }, ms);
  });
  el.addEventListener('pointermove', (e) => {
    if (timer && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 10) cancel();
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, cancel);
  // No system menu or text selection on mobile long-press.
  el.addEventListener('contextmenu', (e) => {
    if (fired || timer) e.preventDefault();
  });
  el.addEventListener(
    'click',
    (e) => {
      if (!fired) return;
      fired = false;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true
  );
}

function bindClick(btn, handler) {
  btn.addEventListener('mousedown', (e) => {
    e.preventDefault();
    e.stopPropagation();
  });
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    handler(e);
  });
}

module.exports = TtrpgSheetKitPlugin;
// Exposed for the tests in tests/.
module.exports._internals = {
  parseValue,
  normalizeItem,
  parseBlock,
  findValueToken,
  updateBlockLines,
  findBlocks,
  locateBlock,
  collectResets,
  countResets,
  applyReset,
  applyUndo,
  applyTags,
  findListToken,
  formatList,
  parseInput,
  formatMod,
  parseColor,
  barPercent,
  barColor,
  clockSlicePath,
  columnsCallout,
  buildTemplates,
  STRINGS,
};
