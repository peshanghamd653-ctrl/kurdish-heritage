// The page's texts in every language, for the build (src/components/Page.astro). The build stops if a language is
// missing a text English has, or holds one English does not, so a new text is never left untranslated by accident.
import en from './en.js';
import ckb from './ckb.js';
import ar from './ar.js';
import { LANGS } from './ui.js';

export const PAGE = { en, ckb, ar };

// a value as markup for set:html: written as it is when it starts with html:, escaped otherwise
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const h = v => (typeof v === 'string' && v.startsWith('html:') ? v.slice(5) : String(v ?? '').replace(/[&<>"]/g, c => ESC[c]));

const kind = v => (Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v);
const same = (a, b, path) => {
  if (kind(a) !== kind(b)) throw new Error(`i18n: ${path} is a ${kind(b)}, but in English a ${kind(a)}`);
  if (kind(a) === 'array' && a.length !== b.length) throw new Error(`i18n: ${path} has ${b.length} items, English has ${a.length}`);
  if (kind(a) === 'array') a.forEach((x, i) => same(x, b[i], `${path}[${i}]`));
  if (kind(a) === 'object') {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (!(k in b)) throw new Error(`i18n: ${path}.${k} is missing (English has it)`);
      if (!(k in a)) throw new Error(`i18n: ${path}.${k} is not in English`);
      same(a[k], b[k], `${path}.${k}`);
    }
  }
};
for (const lang of Object.keys(LANGS)) if (lang !== 'en') same(en, PAGE[lang], lang);
