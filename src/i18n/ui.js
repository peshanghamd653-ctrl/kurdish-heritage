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
    map: {
      lifeMap: 'Life map', record: 'Memory · a record', kindLife: kind => `${kind} · life map`,
      kinds: { leader: 'Leader', poet: 'Poet', scholar: 'Writer & thinker', life: 'Life' },
      play: 'Play story', pause: 'Pause story', close: 'Close life map', closeRecord: 'Close the record',
      read: 'Read the story', watch: 'Watch the film', related: 'Related lives',
      board: 'Chapters', age: n => `aged about ${n}`, showPath: 'Show the path',
      prev: 'Previous chapter', next: 'Next chapter', works: 'Works', sources: 'Sources: ',
      offline: 'The map could not load. The story still works: use the chapter buttons and the timeline.',
      drag: 'Drag the sun to travel through the life', follow: name => `Follow ${name} from here`,
      openPicture: 'Open the picture', closePicture: 'Close the picture',
      seas: { med: 'Mediterranean Sea', black: 'Black Sea', caspian: 'Caspian Sea', red: 'Red Sea', atlantic: 'Atlantic Ocean' },
      years: 'Move through the years', recordRange: 'Move through the record',
      noPlace: 'Place not recorded', approxPlace: ' · approximate location', approxArea: ' · the glow marks an approximate area',
      certainty: { documented: 'Documented', approximate: 'Approximate', disputed: 'Disputed' },
      open: name => `Open the life map of ${name}`,
    },
  },
  ckb: {
    playMotion: 'جووڵە لێبدە', pauseMotion: 'جووڵە ڕابگرە',
    songsSoon: 'گۆرانییەکان بەم زووانە.', cantFind: src => `${src} نەدۆزرایەوە`, play: 'لێدان', pause: 'وەستان',
    skip: 'بازدان', again: 'دووبارە سەیری بکە',
    parts: { Rojava: 'ڕۆژاوا', Bakur: 'باکوور', Bashur: 'باشوور', Rojhalat: 'ڕۆژهەڵات' },
    map: {
      lifeMap: 'نەخشەی ژیان', record: 'یادەوەری · تۆمارێک', kindLife: kind => `${kind} · نەخشەی ژیان`,
      kinds: { leader: 'ڕابەر', poet: 'شاعیر', scholar: 'نووسەر و بیرمەند', life: 'ژیان' },
      play: 'چیرۆکەکە لێبدە', pause: 'چیرۆکەکە ڕابگرە', close: 'داخستنی نەخشەی ژیان', closeRecord: 'داخستنی تۆمارەکە',
      read: 'خوێندنەوەی چیرۆکەکە', watch: 'سەیرکردنی فیلمەکە', related: 'ژیانە پەیوەندیدارەکان',
      board: 'بەشەکان', age: n => `تەمەنی نزیکەی ${n} ساڵ`, showPath: 'ڕێگاکەی نیشان بدە',
      prev: 'بەشی پێشوو', next: 'بەشی دواتر', works: 'بەرهەمەکان', sources: 'سەرچاوەکان: ',
      offline: 'نەخشەکە بار نەبوو. چیرۆکەکە هەر کار دەکات: دوگمەکانی بەشەکان و هێڵی کات بەکاربهێنە.',
      drag: 'خۆرەکە ڕابکێشە بۆ ئەوەی بەناو ژیانەکەدا گەشت بکەیت', follow: name => `لێرەوە بەدوای ${name}دا بڕۆ`,
      openPicture: 'کردنەوەی وێنەکە', closePicture: 'داخستنی وێنەکە',
      seas: { med: 'دەریای ناوەڕاست', black: 'دەریای ڕەش', caspian: 'دەریای قەزوین', red: 'دەریای سوور', atlantic: 'زەریای ئەتڵەسی' },
      years: 'جووڵە بەناو ساڵەکاندا', recordRange: 'جووڵە بەناو تۆمارەکەدا',
      noPlace: 'شوێن تۆمار نەکراوە', approxPlace: ' · شوێنی نزیکەیی', approxArea: ' · ڕووناکییەکە ناوچەیەکی نزیکەیی نیشان دەدات',
      certainty: { documented: 'بەڵگەدار', approximate: 'نزیکەیی', disputed: 'ناکۆک' },
      open: name => `کردنەوەی نەخشەی ژیانی ${name}`,
    },
  },
  ar: {
    playMotion: 'تشغيل الحركة', pauseMotion: 'إيقاف الحركة',
    songsSoon: 'الأغاني قريباً.', cantFind: src => `تعذّر العثور على ${src}`, play: 'تشغيل', pause: 'إيقاف مؤقت',
    skip: 'تخطٍّ', again: 'شاهد مجدداً',
    parts: { Rojava: 'روج آفا', Bakur: 'باكور', Bashur: 'باشور', Rojhalat: 'روجهلات' },
    map: {
      lifeMap: 'خريطة الحياة', record: 'الذاكرة · سجلّ', kindLife: kind => `${kind} · خريطة الحياة`,
      kinds: { leader: 'قائد', poet: 'شاعر', scholar: 'كاتب ومفكّر', life: 'حياة' },
      play: 'تشغيل القصة', pause: 'إيقاف القصة', close: 'إغلاق خريطة الحياة', closeRecord: 'إغلاق السجلّ',
      read: 'اقرأ القصة', watch: 'شاهد الفيلم', related: 'سِيَر ذات صلة',
      board: 'الفصول', age: n => `العمر نحو ${n} عاماً`, showPath: 'أظهر المسار',
      prev: 'الفصل السابق', next: 'الفصل التالي', works: 'المؤلفات', sources: 'المصادر: ',
      offline: 'تعذّر تحميل الخريطة. ولا تزال القصة تعمل: استخدم أزرار الفصول والخط الزمني.',
      drag: 'اسحب الشمس لتسافر عبر هذه الحياة', follow: name => `تابع ${name} من هنا`,
      openPicture: 'افتح الصورة', closePicture: 'أغلق الصورة',
      seas: { med: 'البحر المتوسط', black: 'البحر الأسود', caspian: 'بحر قزوين', red: 'البحر الأحمر', atlantic: 'المحيط الأطلسي' },
      years: 'التنقّل عبر السنين', recordRange: 'التنقّل عبر السجلّ',
      noPlace: 'المكان غير مسجّل', approxPlace: ' · موقع تقريبي', approxArea: ' · يشير التوهّج إلى منطقة تقريبية',
      certainty: { documented: 'موثّق', approximate: 'تقريبي', disputed: 'مختلف فيه' },
      open: name => `افتح خريطة حياة ${name}`,
    },
  },
};

// The labels of the life maps' and the record's chapters (`type` in src/data/life-stories.js and memory-stories.js),
// by their English label. A label missing here shows in English.
export const TYPES = {
  Birth: ['لەدایکبوون', 'الولادة'], Family: ['بنەماڵە', 'العائلة'], Campaign: ['هەڵمەت', 'حملة'], Power: ['دەسەڵات', 'السلطة'],
  'Turning point': ['وەرچەرخان', 'نقطة تحوّل'], Battle: ['شەڕ', 'معركة'], Event: ['ڕووداو', 'حدث'], Treaty: ['پەیماننامە', 'معاهدة'],
  'Death & burial': ['مردن و ناشتن', 'الوفاة والدفن'], Life: ['ژیان', 'الحياة'], Work: ['کار', 'العمل'], Writing: ['نووسین', 'الكتابة'],
  Teaching: ['مامۆستایی', 'التعليم'], Poetry: ['شیعر', 'الشعر'], Death: ['مردن', 'الوفاة'], Court: ['دیوان', 'البلاط'],
  Exile: ['دووری لە نیشتمان', 'المنفى'], Ideas: ['بیر', 'الأفكار'], 'Later life': ['دوایین ساڵەکان', 'السنوات الأخيرة'], Burial: ['ناشتن', 'الدفن'],
  Study: ['خوێندن', 'الدراسة'], Journey: ['گەشت', 'رحلة'], Founding: ['دامەزراندن', 'التأسيس'], Judge: ['دادوەری', 'القضاء'],
  Politics: ['سیاسەت', 'السياسة'], Republic: ['کۆمار', 'الجمهورية'], Collapse: ['ڕووخان', 'الانهيار'], Execution: ['لەسێدارەدان', 'الإعدام'],
  Prison: ['زیندان', 'السجن'], Revolt: ['ڕاپەڕین', 'ثورة'], Return: ['گەڕانەوە', 'العودة'], Honour: ['ڕێزلێنان', 'تكريم'],
  'Before Anfal': ['پێش ئەنفال', 'قبل الأنفال'], Halabja: ['هەڵەبجە', 'حلبجة'], 'First Anfal': ['ئەنفالی یەکەم', 'الأنفال الأولى'],
  'Second Anfal': ['ئەنفالی دووەم', 'الأنفال الثانية'], 'Third Anfal': ['ئەنفالی سێیەم', 'الأنفال الثالثة'], 'Fourth Anfal': ['ئەنفالی چوارەم', 'الأنفال الرابعة'],
  'Fifth to seventh Anfal': ['ئەنفالی پێنجەم تا حەوتەم', 'الأنفال من الخامسة إلى السابعة'], 'Final Anfal': ['ئەنفالی کۆتایی', 'الأنفال الأخيرة'],
  'The camps': ['کەمپەکان', 'المخيمات'], 'The villages': ['گوندەکان', 'القرى'], Amnesty: ['لێبووردن', 'العفو'],
  'Mass graves': ['گۆڕە بەکۆمەڵەکان', 'المقابر الجماعية'], Justice: ['دادپەروەری', 'العدالة'], Remembrance: ['یادکردنەوە', 'إحياء الذكرى'],
};
export const typeName = (type, lang) => (lang === 'en' ? type : TYPES[type]?.[lang === 'ckb' ? 0 : 1] ?? type);

// Digits as the page writes them: Arabic-Indic on the Sorani and Arabic pages
export const digits = (s, lang) => (lang === 'en' ? String(s) : String(s).replace(/\d/g, c => '٠١٢٣٤٥٦٧٨٩'[c]));

// A whole data structure in one language: every { en, ckb, ar } inside it replaced by its text in lang
export const localize = (v, lang) => {
  if (Array.isArray(v)) return v.map(x => localize(x, lang));
  if (!v || typeof v !== 'object') return v;
  const keys = Object.keys(v);
  if (keys.includes('en') && keys.every(k => k in LANGS)) return tx(v, lang);
  return Object.fromEntries(keys.map(k => [k, localize(v[k], lang)]));
};
