/* Figures in the Navdar gallery, in order of birth.
 * story: key in life-stories.js to give the figure a life map.
 * Portraits: only an authentic, verifiable likeness (a photograph, or a portrait made in the person's lifetime).
 *   portrait: 'name.webp' in src/assets/figures/ (sized and converted at build); portraitAlt: what the image shows;
 *   portraitCredit: who made it and when, and the licence (shown under the image);
 *   portraitSource: the page the image comes from (the credit links to it).
 *   portraitKind: 'interpretation' when no likeness from the person's lifetime exists and the image is a later artwork
 *   by a real artist (a painting or a statue); it is then labelled "Artist's interpretation" on the image and in the caption.
 *   Without a portrait the gallery shows the name in calligraphy, labelled as an artistic interpretation.
 *   Never use an invented, retouched or AI-generated face.
 * name, years, role, text and portraitAlt are { en, ckb, ar } (the Sorani and Arabic are drafts by AI, for the owner to
 * review); read them with tx() from src/i18n/ui.js. portraitCredit stays as the source gives it. */
export const FIGURES = [
  {
    "story": "saladin",
    "ku": "سەلاحەدین",
    "name": {
      "en": "Saladin",
      "ckb": "سەلاحەدینی ئەییووبی",
      "ar": "صلاح الدين الأيوبي"
    },
    "portrait": "saladin.webp",
    "portraitKind": "interpretation",
    "portraitAlt": {
      "en": "Engraving of Saladin on horseback, raising his sword, with fallen crusaders at his horse's feet.",
      "ckb": "نەخشێکی سەلاحەدین بە سواری ئەسپەوە، شمشێرەکەی بەرز کردۆتەوە و خاچپەرستانی کەوتوو لە بەر پێی ئەسپەکەیەتی.",
      "ar": "نقش لصلاح الدين على صهوة جواده رافعاً سيفه، وعند قوائم الجواد صليبيون صرعى."
    },
    "portraitCredit": "Engraving by Gustave Doré, 19th century, cropped · public domain",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:Saladin_the_Victorious.jpg",
    "years": {
      "en": "c. 1137–1193",
      "ckb": "نزیکەی ١١٣٧–١١٩٣",
      "ar": "نحو ١١٣٧–١١٩٣"
    },
    "role": {
      "en": "Sultan of Egypt and Syria",
      "ckb": "سوڵتانی میسر و شام",
      "ar": "سلطان مصر والشام"
    },
    "text": {
      "en": "Born in Tikrit into a family of Kurdish origin, he founded the Ayyubid dynasty, ended the Fatimid Caliphate and recaptured Jerusalem in 1187.",
      "ckb": "لە تکریت لە بنەماڵەیەکی کورد لەدایک بوو، دەوڵەتی ئەییووبی دامەزراند، کۆتایی بە خەلافەتی فاتیمی هێنا و لە ساڵی ١١٨٧ قودسی گرتەوە.",
      "ar": "وُلد في تكريت لأسرة كردية الأصل، وأسّس الدولة الأيوبية، وأنهى الخلافة الفاطمية، واستعاد القدس عام ١١٨٧."
    }
  },
  {
    "story": "khani",
    "ku": "ئەحمەدی خانی",
    "name": {
      "en": "Ahmad Khani",
      "ckb": "ئەحمەدی خانی",
      "ar": "أحمد خاني"
    },
    "portrait": "khani.webp",
    "portraitKind": "interpretation",
    "portraitAlt": {
      "en": "Bust of Ahmad Khani in a turban and Kurdish jacket, on a plinth inscribed with his name.",
      "ckb": "پەیکەری نیوەی ئەحمەدی خانی بە جامانە و چاکەتی کوردییەوە، لەسەر بنکەیەک کە ناوەکەی لەسەر نووسراوە.",
      "ar": "تمثال نصفي لأحمد خاني بعمامة وسترة كردية، على قاعدة نُقش عليها اسمه."
    },
    "portraitCredit": "Statue in Slemani; photo Diyar Muhammed, 2015, cropped · CC BY-SA 4.0",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:Statue_of_Kurdish_poet_and_writer_Ahmadi_Xani_in_Sulaymaniyah,_Kurdistan,_Iraq.JPG",
    "years": {
      "en": "1650–1707",
      "ckb": "١٦٥٠–١٧٠٧",
      "ar": "١٦٥٠–١٧٠٧"
    },
    "role": {
      "en": "Poet and scholar",
      "ckb": "شاعیر و زانا",
      "ar": "شاعر وعالِم"
    },
    "text": {
      "en": "His Mem and Zin (1692) is the most famous work of Kurdish literature, sometimes viewed as the Kurdish national epic.",
      "ckb": "«مەم و زین»ەکەی (١٦٩٢) بەناوبانگترین بەرهەمی ئەدەبی کوردییە، و هەندێک جار وەک داستانی نەتەوەیی کورد سەیر دەکرێت.",
      "ar": "ملحمته «مم وزين» (١٦٩٢) أشهر أعمال الأدب الكردي، ويُنظر إليها أحياناً على أنها الملحمة القومية الكردية."
    }
  },
  {
    "story": "nali",
    "ku": "نالی",
    "name": {
      "en": "Nali",
      "ckb": "نالی",
      "ar": "نالي"
    },
    "portrait": "nali.webp",
    "portraitKind": "interpretation",
    "portraitAlt": {
      "en": "Bust of Nali in a turban and Kurdish jacket, on a plinth inscribed with his name.",
      "ckb": "پەیکەری نیوەی نالی بە جامانە و چاکەتی کوردییەوە، لەسەر بنکەیەک کە ناوەکەی لەسەر نووسراوە.",
      "ar": "تمثال نصفي لنالي بعمامة وسترة كردية، على قاعدة نُقش عليها اسمه."
    },
    "portraitCredit": "Statue in Slemani; photo Diyar Muhammed, 2015, cropped · CC BY-SA 4.0",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:Statue_of_Kurdish_poet_Nali_in_general_garden_of_Sulaymaniyah,_Kurdistan,_Iraq.JPG",
    "years": {
      "en": "1797/1800–1855/56",
      "ckb": "١٧٩٧/١٨٠٠–١٨٥٥/٥٦",
      "ar": "١٧٩٧/١٨٠٠–١٨٥٥/٥٦"
    },
    "role": {
      "en": "Poet, scholar and linguist",
      "ckb": "شاعیر، زانا و زمانناس",
      "ar": "شاعر وعالِم ولغوي"
    },
    "text": {
      "en": "Born in Sharazur, he was a pioneer of Central Kurdish as a literary language, writing of love, mysticism and Kurdish identity.",
      "ckb": "لە شارەزوور لەدایک بوو، پێشەنگی کوردیی ناوەندی بوو وەک زمانێکی ئەدەبی، و دەربارەی خۆشەویستی و سۆفیگەری و ناسنامەی کوردی نووسیویەتی.",
      "ar": "وُلد في شهرزور، وكان رائداً للكردية الوسطى لغةً أدبية، وكتب عن الحب والتصوف والهوية الكردية."
    }
  },
  {
    "story": "mastura",
    "ku": "مەستوورە ئەردەڵان",
    "name": {
      "en": "Mastoureh Ardalan",
      "ckb": "مەستوورە ئەردەڵان",
      "ar": "مستورة أردلان"
    },
    "portrait": "mastura-ardalan.webp",
    "portraitKind": "interpretation",
    "portraitAlt": {
      "en": "Green statue of Mastoureh Ardalan in a tasselled headdress and beads, looking down.",
      "ckb": "پەیکەرێکی سەوزی مەستوورە ئەردەڵان بە سەرپۆشێکی گوڵنگدار و مووروەوە، چاوی بۆ خوارەوەیە.",
      "ar": "تمثال أخضر لمستورة أردلان بغطاء رأس ذي شراريب وعقود من الخرز، تنظر إلى الأسفل."
    },
    "portraitCredit": "Statue in Hawler; photo Jamal Ahmadi Ayin, 2006 · CC BY-SA 4.0",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:%D9%85%D8%AC%D8%B3%D9%85%D9%87_%D9%85%D8%B3%D8%AA%D9%88%D8%B1%D9%87_%D8%A7%D8%B1%D8%AF%D9%84%D8%A7%D9%86_%D8%AF%D8%B1_%D9%BE%D8%A7%D8%B1%DA%A9_%D8%B3%D8%A7%D9%85%DB%8C_%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D8%B1%D8%AD%D9%85%D8%A7%D9%86_%D8%A7%D8%B1%D8%A8%DB%8C%D9%84_%D8%B9%D8%B1%D8%A7%D9%82.jpg",
    "years": {
      "en": "1805–1848",
      "ckb": "١٨٠٥–١٨٤٨",
      "ar": "١٨٠٥–١٨٤٨"
    },
    "role": {
      "en": "Poet and historian",
      "ckb": "شاعیر و مێژوونووس",
      "ar": "شاعرة ومؤرّخة"
    },
    "text": {
      "en": "Born in Sine, she wrote poetry, mainly in Gorani and Persian, and a history of the Ardalan dynasty.",
      "ckb": "لە سنە لەدایک بوو، شیعری نووسی، زیاتر بە گۆرانی و فارسی، و مێژوویەکی بنەماڵەی ئەردەڵانیشی نووسی.",
      "ar": "وُلدت في سنه، وكتبت الشعر بالگورانية والفارسية في الغالب، وكتبت تاريخاً للأسرة الأردلانية."
    }
  },
  {
    "story": "haji-qadir",
    "ku": "حاجی قادری کۆیی",
    "name": {
      "en": "Haji Qadir Koyi",
      "ckb": "حاجی قادری کۆیی",
      "ar": "حاجي قادر الكويي"
    },
    "portrait": "haji-qadir-koyi.webp",
    "portraitKind": "interpretation",
    "portraitAlt": {
      "en": "Bust of Haji Qadir Koyi in a turban and long coat, on a plinth inscribed with his name.",
      "ckb": "پەیکەری نیوەی حاجی قادری کۆیی بە جامانە و کەوایەکی درێژەوە، لەسەر بنکەیەک کە ناوەکەی لەسەر نووسراوە.",
      "ar": "تمثال نصفي لحاجي قادر الكويي بعمامة ومعطف طويل، على قاعدة نُقش عليها اسمه."
    },
    "portraitCredit": "Statue; photo Min.neel, 2016, cropped · CC BY-SA 4.0",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:Haji_qadir_Koyi.jpg",
    "years": {
      "en": "c. 1817–1897",
      "ckb": "نزیکەی ١٨١٧–١٨٩٧",
      "ar": "نحو ١٨١٧–١٨٩٧"
    },
    "role": {
      "en": "Poet and early nationalist thinker",
      "ckb": "شاعیر و بیرمەندێکی سەرەتای نەتەوەیی",
      "ar": "شاعر ومفكّر قومي مبكّر"
    },
    "text": {
      "en": "Born in Koya, he carried on Khani’s national message and urged Kurds to write in Kurdish and publish newspapers.",
      "ckb": "لە کۆیە لەدایک بوو، پەیامی نەتەوەیی خانی درێژە پێدا و هانی کوردی دا بە کوردی بنووسن و ڕۆژنامە دەربکەن.",
      "ar": "وُلد في كويه، وواصل رسالة خاني القومية، وحثّ الكرد على الكتابة بالكردية وإصدار الصحف."
    }
  },
  {
    "story": "mahwi",
    "ku": "مەحوی",
    "name": {
      "en": "Mahwi",
      "ckb": "مەحوی",
      "ar": "محوي"
    },
    "portrait": "mahwi.webp",
    "portraitKind": "interpretation",
    "portraitAlt": {
      "en": "Bust of Mahwi in a turban, on a plinth inscribed with his name.",
      "ckb": "پەیکەری نیوەی مەحوی بە جامانەوە، لەسەر بنکەیەک کە ناوەکەی لەسەر نووسراوە.",
      "ar": "تمثال نصفي لمحوي بعمامة، على قاعدة نُقش عليها اسمه."
    },
    "portraitCredit": "Statue in Slemani; photo Diyar Muhammed, 2015 · CC BY-SA 4.0",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:Statue_of_Kurdish_poet_Mahwi_in_Sulaymaniyah,_Kurdistan,_Iraq.JPG",
    "years": {
      "en": "1830–1906",
      "ckb": "١٨٣٠–١٩٠٦",
      "ar": "١٨٣٠–١٩٠٦"
    },
    "role": {
      "en": "Sufi poet and judge",
      "ckb": "شاعیری سۆفی و دادوەر",
      "ar": "شاعر صوفي وقاضٍ"
    },
    "text": {
      "en": "A Sufi poet and judge of Slemani whose poems turn to faith and the meaning of life.",
      "ckb": "شاعیرێکی سۆفی و دادوەرێکی سلێمانی، کە شیعرەکانی ڕوو لە باوەڕ و مانای ژیان دەکەن.",
      "ar": "شاعر صوفي وقاضٍ من السليمانية، تتّجه قصائده إلى الإيمان ومعنى الحياة."
    }
  },
  {
    "story": "mahmud",
    "ku": "شێخ مەحمودی حەفید",
    "name": {
      "en": "Sheikh Mahmud Barzanji",
      "ckb": "شێخ مەحمودی حەفید",
      "ar": "الشيخ محمود الحفيد البرزنجي"
    },
    "portrait": "sheikh-mahmud.webp",
    "portraitAlt": {
      "en": "Sheikh Mahmud standing in a dark buttoned jacket, a wide striped sash and a checked turban.",
      "ckb": "شێخ مەحمود بە پێوە ڕاوەستاوە، بە چاکەتێکی تاریکی دوگمەدار، پشتوێنێکی پانی هێڵدار و جامانەیەکی چوارخانەوە.",
      "ar": "الشيخ محمود واقفاً بسترة داكنة ذات أزرار، وحزام عريض مخطّط، وعمامة مربّعة النقش."
    },
    "portraitCredit": "Photographer unknown, 1919 · public domain",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:%C5%9Eeyh_Mahmut_Berzenci.jpg",
    "years": {
      "en": "1878–1956",
      "ckb": "١٨٧٨–١٩٥٦",
      "ar": "١٨٧٨–١٩٥٦"
    },
    "role": {
      "en": "King of Kurdistan",
      "ckb": "پاشای کوردستان",
      "ar": "ملك كردستان"
    },
    "text": {
      "en": "Leader of revolts against British rule, he proclaimed the Kingdom of Kurdistan in Slemani in 1922 and reigned as its king until 1924.",
      "ckb": "ڕابەری ڕاپەڕینەکان دژی دەسەڵاتی بەریتانیا بوو، لە ساڵی ١٩٢٢ لە سلێمانی شانشینی کوردستانی ڕاگەیاند و تا ١٩٢٤ پاشای بوو.",
      "ar": "قاد الثورات على الحكم البريطاني، وأعلن مملكة كردستان في السليمانية عام ١٩٢٢، وحكمها ملكاً حتى عام ١٩٢٤."
    }
  },
  {
    "story": "qazi",
    "ku": "قازی محەمەد",
    "name": {
      "en": "Qazi Muhammad",
      "ckb": "قازی محەمەد",
      "ar": "قاضي محمد"
    },
    "portrait": "qazi-muhammad.webp",
    "portraitAlt": {
      "en": "Qazi Muhammad seated in Kurdish clothes and a striped turban, in a hand-tinted studio photograph.",
      "ckb": "قازی محەمەد بە جلی کوردی و جامانەیەکی هێڵدارەوە دانیشتووە، لە وێنەیەکی ستۆدیۆیی کە بە دەست ڕەنگ کراوە.",
      "ar": "قاضي محمد جالساً بالزيّ الكردي وعمامة مخطّطة، في صورة استوديو ملوّنة يدوياً."
    },
    "portraitCredit": "Photographer unknown, 1940s · public domain",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:Qazi_Muhammed_wearing_Kurdish_clothes.jpg",
    "years": {
      "en": "1893–1947",
      "ckb": "١٨٩٣–١٩٤٧",
      "ar": "١٨٩٣–١٩٤٧"
    },
    "role": {
      "en": "President of the Republic of Mahabad",
      "ckb": "سەرۆکی کۆماری مەهاباد",
      "ar": "رئيس جمهورية مهاباد"
    },
    "text": {
      "en": "In Mahabad in 1946 he led the short-lived Republic of Mahabad, also called the Republic of Kurdistan. He was executed there in 1947.",
      "ckb": "لە ساڵی ١٩٤٦ لە مەهاباد سەرکردایەتیی کۆماری کورتخایەنی مەهابادی کرد، کە پێی دەوترێت کۆماری کوردستانیش. لە ساڵی ١٩٤٧ هەر لەوێ لەسێدارە درا.",
      "ar": "قاد عام ١٩٤٦ في مهاباد جمهورية مهاباد قصيرة العمر، التي تُسمّى أيضاً جمهورية كردستان. وأُعدم هناك عام ١٩٤٧."
    }
  },
  {
    "story": "barzani",
    "ku": "مستەفا بارزانی",
    "name": {
      "en": "Mustafa Barzani",
      "ckb": "مستەفا بارزانی",
      "ar": "مصطفى البارزاني"
    },
    "portrait": "mustafa-barzani.webp",
    "portraitAlt": {
      "en": "Mustafa Barzani seated in a military uniform with shoulder boards and tall boots.",
      "ckb": "مستەفا بارزانی بە جلی سەربازی، شانبەند و پۆتینی بەرزەوە دانیشتووە.",
      "ar": "مصطفى البارزاني جالساً بزيّ عسكري بشارات على الكتفين وجزمة عالية."
    },
    "portraitCredit": "Unnamed photographer in Mahabad, 1946 · public domain",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:Mustafa_Barzani.jpg",
    "years": {
      "en": "1903–1979",
      "ckb": "١٩٠٣–١٩٧٩",
      "ar": "١٩٠٣–١٩٧٩"
    },
    "role": {
      "en": "Leader of the Kurdish movement",
      "ckb": "ڕابەری بزووتنەوەی کورد",
      "ar": "قائد الحركة الكردية"
    },
    "text": {
      "en": "Born in Barzan, he commanded the army of the Republic of Kurdistan in 1946 and led the Kurdish struggle in Iraq for decades, including the September Revolution of 1961.",
      "ckb": "لە بارزان لەدایک بوو، لە ساڵی ١٩٤٦ فەرماندەی سوپای کۆماری کوردستان بوو و بۆ چەندین دەیە ڕابەرایەتیی خەباتی کورد لە عێراق کرد، لەوانە شۆڕشی ئەیلوولی ١٩٦١.",
      "ar": "وُلد في بارزان، وقاد جيش جمهورية كردستان عام ١٩٤٦، وقاد النضال الكردي في العراق عقوداً، ومن ذلك ثورة أيلول عام ١٩٦١."
    }
  },
  {
    "story": "goran",
    "ku": "گۆران",
    "name": {
      "en": "Goran",
      "ckb": "گۆران",
      "ar": "گوران"
    },
    "portrait": "goran.webp",
    "portraitAlt": {
      "en": "Goran in a suit and patterned tie, looking at the camera.",
      "ckb": "گۆران بە قاتێک و بۆینباخێکی نەخشدارەوە، سەیری کامێراکە دەکات.",
      "ar": "گوران ببدلة وربطة عنق منقوشة، ينظر إلى الكاميرا."
    },
    "portraitCredit": "Photographer and date unknown, from Maruf Khaznadar's History of Kurdish Literature · public domain",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:Abdullah_Goran.jpg",
    "years": {
      "en": "1904–1962",
      "ckb": "١٩٠٤–١٩٦٢",
      "ar": "١٩٠٤–١٩٦٢"
    },
    "role": {
      "en": "Poet",
      "ckb": "شاعیر",
      "ar": "شاعر"
    },
    "text": {
      "en": "Born in Halabja, he abandoned classical metre and became the leading Kurdish poet of the twentieth century.",
      "ckb": "لە هەڵەبجە لەدایک بوو، کێشی کلاسیکیی وەلاوە نا و بوو بە پێشەنگی شاعیرانی کورد لە سەدەی بیستەمدا.",
      "ar": "وُلد في حلبجة، وتخلّى عن الوزن الكلاسيكي، وصار أبرز شعراء الكرد في القرن العشرين."
    }
  },
  {
    "story": "hemin",
    "ku": "هێمن موکریانی",
    "name": {
      "en": "Hemin Mukriyani",
      "ckb": "هێمن موکریانی",
      "ar": "هيمن موكرياني"
    },
    "portrait": "hemin-mukriyani.webp",
    "portraitAlt": {
      "en": "Hemin in later life, grey-haired, in a suit, striped tie and sweater, smiling slightly.",
      "ckb": "هێمن لە ساڵانی دوایی تەمەنیدا، بە قژی خۆڵەمێشی، بە قات و بۆینباخی هێڵدار و فانێلەوە، کەمێک زەردەخەنە دەکات.",
      "ar": "هيمن في سنواته الأخيرة، بشعر رمادي، ببدلة وربطة عنق مخطّطة وكنزة، يبتسم قليلاً."
    },
    "portraitCredit": "Photographer and date unknown · public domain",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:Mamosta_H%C3%AAmin.jpg",
    "years": {
      "en": "1921–1986",
      "ckb": "١٩٢١–١٩٨٦",
      "ar": "١٩٢١–١٩٨٦"
    },
    "role": {
      "en": "Poet and journalist",
      "ckb": "شاعیر و ڕۆژنامەنووس",
      "ar": "شاعر وصحفي"
    },
    "text": {
      "en": "Born near Mahabad, he was named national poet of the Republic of Kurdistan in 1946, and later founded a Kurdish publishing house in Urmia.",
      "ckb": "لە نزیک مەهاباد لەدایک بوو، لە ساڵی ١٩٤٦ بە شاعیری نەتەوەیی کۆماری کوردستان ناو نرا، و دواتر لە ورمێ دەزگایەکی بڵاوکردنەوەی کوردیی دامەزراند.",
      "ar": "وُلد قرب مهاباد، وسُمّي عام ١٩٤٦ شاعراً قومياً لجمهورية كردستان، ثم أسّس داراً كردية للنشر في أورمية."
    }
  },
  {
    "story": "hazhar",
    "ku": "هەژار موکریانی",
    "name": {
      "en": "Hazhar Mukriyani",
      "ckb": "هەژار موکریانی",
      "ar": "هژار موكرياني"
    },
    "portrait": "hazhar-mukriyani.webp",
    "portraitAlt": {
      "en": "Hazhar as a young man, in a fringed, patterned Kurdish turban and a dark jacket.",
      "ckb": "هەژار لە گەنجیدا، بە جامانەیەکی نەخشداری گوڵنگدار و چاکەتێکی تاریکەوە.",
      "ar": "هژار شاباً، بعمامة كردية منقوشة ذات أهداب وسترة داكنة."
    },
    "portraitCredit": "Photographer unknown, early 1946, from his memoir Chishti Mjewer · public domain",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:Abdurrahman_Sharafkandi_In_the_early_Republic_of_Mahabad.jpg",
    "years": {
      "en": "1921–1991",
      "ckb": "١٩٢١–١٩٩١",
      "ar": "١٩٢١–١٩٩١"
    },
    "role": {
      "en": "Poet, translator and lexicographer",
      "ckb": "شاعیر، وەرگێڕ و فەرهەنگنووس",
      "ar": "شاعر ومترجم ومعجميّ"
    },
    "text": {
      "en": "Born in Mahabad, he was the Republic of Kurdistan’s poet laureate, and translated Khani’s Mem and Zin into Sorani, as well as the Sharafnama and the Qur’an.",
      "ckb": "لە مەهاباد لەدایک بوو، شاعیری کۆماری کوردستان بوو، و «مەم و زین»ی خانی بۆ سۆرانی و «شەرەفنامە» و قورئانی وەرگێڕا.",
      "ar": "وُلد في مهاباد، وكان شاعر جمهورية كردستان، وترجم «مم وزين» لخاني إلى السورانية، و«شرفنامه» والقرآن."
    }
  },
  {
    "story": "sherko",
    "ku": "شێرکۆ بێکەس",
    "name": {
      "en": "Sherko Bekas",
      "ckb": "شێرکۆ بێکەس",
      "ar": "شيركو بيكس"
    },
    "portrait": "sherko-bekes.webp",
    "portraitAlt": {
      "en": "Sherko Bekas in a light jacket and dark shirt, at an event.",
      "ckb": "شێرکۆ بێکەس بە چاکەتێکی کاڵ و کراسێکی تاریکەوە، لە بۆنەیەکدا.",
      "ar": "شيركو بيكس بسترة فاتحة وقميص داكن، في إحدى المناسبات."
    },
    "portraitCredit": "Pirehelokan, 2012, cropped · CC BY-SA 4.0",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:Xaliqi_and_Sherko.jpg",
    "years": {
      "en": "1940–2013",
      "ckb": "١٩٤٠–٢٠١٣",
      "ar": "١٩٤٠–٢٠١٣"
    },
    "role": {
      "en": "Poet",
      "ckb": "شاعیر",
      "ar": "شاعر"
    },
    "text": {
      "en": "From Slemani, one of the most celebrated Kurdish poets of his time, translated into many languages.",
      "ckb": "خەڵکی سلێمانی، یەکێک لە ناودارترین شاعیرانی کوردی سەردەمی خۆی، شیعرەکانی بۆ زۆر زمان وەرگێڕدراون.",
      "ar": "من السليمانية، وأحد أشهر الشعراء الكرد في عصره، تُرجم شعره إلى لغات كثيرة."
    }
  }
];
