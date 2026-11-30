/* Figures in the Navdar gallery, in order of birth.
 * story: key in life-stories.js to give the figure a life map.
 * Portraits: only an authentic, verifiable likeness (a photograph, or a portrait made in the person's lifetime).
 *   portrait: 'name.webp' in src/assets/figures/ (sized and converted at build); portraitAlt: what the image shows;
 *   portraitCredit: who made it and when, and the licence (shown under the image);
 *   portraitSource: the page the image comes from (the credit links to it).
 *   portraitKind: 'interpretation' when no likeness from the person's lifetime exists and the image is a later artwork
 *   by a real artist (a painting or a statue); it is then labelled "Artist's interpretation" on the image and in the caption.
 *   Without a portrait the gallery shows the name in calligraphy, labelled as an artistic interpretation.
 *   Never use an invented, retouched or AI-generated face. */
export const FIGURES = [
  {
    "story": "saladin",
    "ku": "سەلاحەدین",
    "name": "Saladin",
    "portrait": "saladin.webp",
    "portraitKind": "interpretation",
    "portraitAlt": "Engraving of Saladin on horseback, raising his sword, with fallen crusaders at his horse's feet.",
    "portraitCredit": "Engraving by Gustave Doré, 19th century, cropped · public domain",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:Saladin_the_Victorious.jpg",
    "years": "c. 1137–1193",
    "role": "Sultan of Egypt and Syria",
    "text": "Born in Tikrit into a family of Kurdish origin, he founded the Ayyubid dynasty, ended the Fatimid Caliphate and recaptured Jerusalem in 1187."
  },
  {
    "story": "khani",
    "ku": "ئەحمەدی خانی",
    "name": "Ahmad Khani",
    "portrait": "khani.webp",
    "portraitKind": "interpretation",
    "portraitAlt": "Bust of Ahmad Khani in a turban and Kurdish jacket, on a plinth inscribed with his name.",
    "portraitCredit": "Statue in Slemani; photo Diyar Muhammed, 2015, cropped · CC BY-SA 4.0",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:Statue_of_Kurdish_poet_and_writer_Ahmadi_Xani_in_Sulaymaniyah,_Kurdistan,_Iraq.JPG",
    "years": "1650–1707",
    "role": "Poet and scholar",
    "text": "His Mem and Zin (1692) is the most famous work of Kurdish literature, sometimes viewed as the Kurdish national epic."
  },
  {
    "story": "nali",
    "ku": "نالی",
    "name": "Nali",
    "portrait": "nali.webp",
    "portraitKind": "interpretation",
    "portraitAlt": "Bust of Nali in a turban and Kurdish jacket, on a plinth inscribed with his name.",
    "portraitCredit": "Statue in Slemani; photo Diyar Muhammed, 2015, cropped · CC BY-SA 4.0",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:Statue_of_Kurdish_poet_Nali_in_general_garden_of_Sulaymaniyah,_Kurdistan,_Iraq.JPG",
    "years": "1797/1800–1855/56",
    "role": "Poet, scholar and linguist",
    "text": "Born in Sharazur, he was a pioneer of Central Kurdish as a literary language, writing of love, mysticism and Kurdish identity."
  },
  {
    "story": "mastura",
    "ku": "مەستوورە ئەردەڵان",
    "name": "Mastoureh Ardalan",
    "portrait": "mastura-ardalan.webp",
    "portraitKind": "interpretation",
    "portraitAlt": "Green statue of Mastoureh Ardalan in a tasselled headdress and beads, looking down.",
    "portraitCredit": "Statue in Hawler; photo Jamal Ahmadi Ayin, 2006 · CC BY-SA 4.0",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:%D9%85%D8%AC%D8%B3%D9%85%D9%87_%D9%85%D8%B3%D8%AA%D9%88%D8%B1%D9%87_%D8%A7%D8%B1%D8%AF%D9%84%D8%A7%D9%86_%D8%AF%D8%B1_%D9%BE%D8%A7%D8%B1%DA%A9_%D8%B3%D8%A7%D9%85%DB%8C_%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D8%B1%D8%AD%D9%85%D8%A7%D9%86_%D8%A7%D8%B1%D8%A8%DB%8C%D9%84_%D8%B9%D8%B1%D8%A7%D9%82.jpg",
    "years": "1805–1848",
    "role": "Poet and historian",
    "text": "Born in Sine, she wrote poetry, mainly in Gorani and Persian, and a history of the Ardalan dynasty."
  },
  {
    "story": "haji-qadir",
    "ku": "حاجی قادری کۆیی",
    "name": "Haji Qadir Koyi",
    "portrait": "haji-qadir-koyi.webp",
    "portraitKind": "interpretation",
    "portraitAlt": "Bust of Haji Qadir Koyi in a turban and long coat, on a plinth inscribed with his name.",
    "portraitCredit": "Statue; photo Min.neel, 2016, cropped · CC BY-SA 4.0",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:Haji_qadir_Koyi.jpg",
    "years": "c. 1817–1897",
    "role": "Poet and early nationalist thinker",
    "text": "Born in Koya, he carried on Khani’s national message and urged Kurds to write in Kurdish and publish newspapers."
  },
  {
    "story": "mahwi",
    "ku": "مەحوی",
    "name": "Mahwi",
    "portrait": "mahwi.webp",
    "portraitKind": "interpretation",
    "portraitAlt": "Bust of Mahwi in a turban, on a plinth inscribed with his name.",
    "portraitCredit": "Statue in Slemani; photo Diyar Muhammed, 2015 · CC BY-SA 4.0",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:Statue_of_Kurdish_poet_Mahwi_in_Sulaymaniyah,_Kurdistan,_Iraq.JPG",
    "years": "1830–1906",
    "role": "Sufi poet and judge",
    "text": "A Sufi poet and judge of Slemani whose poems turn to faith and the meaning of life."
  },
  {
    "ku": "شێخ مەحمودی حەفید",
    "name": "Sheikh Mahmud Barzanji",
    "portrait": "sheikh-mahmud.webp",
    "portraitAlt": "Sheikh Mahmud standing in a dark buttoned jacket, a wide striped sash and a checked turban.",
    "portraitCredit": "Photographer unknown, 1919 · public domain",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:%C5%9Eeyh_Mahmut_Berzenci.jpg",
    "years": "1878–1956",
    "role": "King of Kurdistan",
    "text": "Leader of revolts against British rule, he proclaimed the Kingdom of Kurdistan in Slemani in 1922 and reigned as its king until 1924."
  },
  {
    "story": "qazi",
    "ku": "قازی محەمەد",
    "name": "Qazi Muhammad",
    "portrait": "qazi-muhammad.webp",
    "portraitAlt": "Qazi Muhammad seated in Kurdish clothes and a striped turban, in a hand-tinted studio photograph.",
    "portraitCredit": "Photographer unknown, 1940s · public domain",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:Qazi_Muhammed_wearing_Kurdish_clothes.jpg",
    "years": "1893–1947",
    "role": "President of the Republic of Mahabad",
    "text": "In Mahabad in 1946 he led the short-lived Republic of Mahabad, also called the Republic of Kurdistan. He was executed there in 1947."
  },
  {
    "ku": "مستەفا بارزانی",
    "name": "Mustafa Barzani",
    "portrait": "mustafa-barzani.webp",
    "portraitAlt": "Mustafa Barzani seated in a military uniform with shoulder boards and tall boots.",
    "portraitCredit": "Unnamed photographer in Mahabad, 1946 · public domain",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:Mustafa_Barzani.jpg",
    "years": "1903–1979",
    "role": "Leader of the Kurdish movement",
    "text": "Born in Barzan, he commanded the army of the Republic of Kurdistan in 1946 and led the Kurdish struggle in Iraq for decades, including the September Revolution of 1961."
  },
  {
    "story": "goran",
    "ku": "گۆران",
    "name": "Goran",
    "portrait": "goran.webp",
    "portraitAlt": "Goran in a suit and patterned tie, looking at the camera.",
    "portraitCredit": "Photographer and date unknown, from Maruf Khaznadar's History of Kurdish Literature · public domain",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:Abdullah_Goran.jpg",
    "years": "1904–1962",
    "role": "Poet",
    "text": "Born in Halabja, he abandoned classical metre and became the leading Kurdish poet of the twentieth century."
  },
  {
    "ku": "شێرکۆ بێکەس",
    "name": "Sherko Bekas",
    "portrait": "sherko-bekes.webp",
    "portraitAlt": "Sherko Bekas in a light jacket and dark shirt, at an event.",
    "portraitCredit": "Pirehelokan, 2012, cropped · CC BY-SA 4.0",
    "portraitSource": "https://commons.wikimedia.org/wiki/File:Xaliqi_and_Sherko.jpg",
    "years": "1940–2013",
    "role": "Poet",
    "text": "From Slemani, one of the most celebrated Kurdish poets of his time, translated into many languages."
  }
];
