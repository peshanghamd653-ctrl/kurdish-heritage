// The site's languages, and the few texts the page's scripts write themselves. The page's own texts are in en.js,
// ckb.js and ar.js (built into each language's page); a text in the data files is either a plain string (the same in
// every language) or { en, ckb, ar }, read with tx(). Shared by the build and the browser.
export const LANGS = {
  en: { name: 'English', short: 'EN', dir: 'ltr', path: '' },
  ckb: { name: 'کوردی', short: 'کوردی', dir: 'rtl', path: 'ckb/' },
  ar: { name: 'العربية', short: 'عربي', dir: 'rtl', path: 'ar/' },
};

// A text in the visitor's language: v[lang] when v is { en, ckb, ar }, falling back to English; any other value as it is
export const tx = (v, lang) => (v && typeof v === 'object' && !Array.isArray(v) && 'en' in v ? v[lang] ?? v.en : v);

// In the browser: the page's language (<html lang>), and its texts below
export const pageLang = () => (document.documentElement.lang in LANGS ? document.documentElement.lang : 'en');
export const ui = () => UI[pageLang()];

export const UI = {
  en: {
    playMotion: 'Play motion', pauseMotion: 'Pause motion',
    songsSoon: 'Songs coming soon.', cantFind: src => `Can't find ${src}`, play: 'Play', pause: 'Pause',
    skip: 'Skip', again: 'Watch again',
    parts: { Rojava: 'Rojava', Bakur: 'Bakur', Bashur: 'Bashur', Rojhalat: 'Rojhalat' },
  },
  ckb: {
    playMotion: 'جووڵە لێبدە', pauseMotion: 'جووڵە ڕابگرە',
    songsSoon: 'گۆرانییەکان بەم زووانە.', cantFind: src => `${src} نەدۆزرایەوە`, play: 'لێدان', pause: 'وەستان',
    skip: 'بازدان', again: 'دووبارە سەیری بکە',
    parts: { Rojava: 'ڕۆژاوا', Bakur: 'باکوور', Bashur: 'باشوور', Rojhalat: 'ڕۆژهەڵات' },
  },
  ar: {
    playMotion: 'تشغيل الحركة', pauseMotion: 'إيقاف الحركة',
    songsSoon: 'الأغاني قريباً.', cantFind: src => `تعذّر العثور على ${src}`, play: 'تشغيل', pause: 'إيقاف مؤقت',
    skip: 'تخطٍّ', again: 'شاهد مجدداً',
    parts: { Rojava: 'روج آفا', Bakur: 'باكور', Bashur: 'باشور', Rojhalat: 'روجهلات' },
  },
};
