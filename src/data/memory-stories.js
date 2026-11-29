/* Records for the Memory chapter, opened in the same map dialog as the life maps (src/scripts/life-map.js).
 *
 * Rules for this file (as in life-stories.js, and stricter, because these are atrocities)
 * - Every statement must come from the record's `sources`. Do not add what the sources do not say.
 * - Nothing graphic: no descriptions of bodies or wounds, no images of the dead. Facts, places, dates and numbers.
 * - Never a victim's name: none has been verified for this site.
 * - certainty: 'documented' | 'approximate' | 'disputed'; anything not 'documented' needs a `note`.
 * - places: at = [latitude, longitude] from OpenStreetMap, matched by name inside the area the source gives.
 *   approx: true, with a note, when the marker can only stand near the real site.
 * - even: true puts the chapters at even steps on the timeline (the record spans 1987–2024, mostly 1988).
 * - area (chapter, optional): the places a stage is documented at; the map draws a soft glow around them,
 *   labelled as an approximate area, never as a border.
 * - places: site: true for camps, collection points, complexes and graves: shown only once the record reaches
 *   them. Every other place is a village or town, a light from the start that dims, its name kept, once its
 *   chapter has passed.
 * - marks: documented places that are not chapter places, lit (or shown) from `chapter` on, with their facts.
 * - lines: documented transfers of people, drawn from `chapter` on: { from, to, chapter, label }.
 * - names: true on a chapter brings every remembered place back up in a pale glow (the last chapter).
 * - media (optional): { src, size: [width, height], alt, caption, credit } for a licensed image in public/memory/;
 *   size lets the panel keep the picture's space before it loads.
 */
const HRW = 'https://www.hrw.org/reports/1993/iraqanfal/';

export const MEMORY_STORIES = {
  anfal: {
    name: 'Anfal and Helebce', ku: 'ئەنفال و هەڵەبجە', kind: 'memory', even: true,
    years: '1987–1988', role: 'The destruction of the Kurdish villages of Iraq, and the chemical attack on Halabja',
    intro: 'In 1988 the Iraqi regime destroyed the Kurdish countryside in eight military stages it called Anfal. Human Rights Watch documented the campaign as genocide.',
    sources: [
      { label: 'Human Rights Watch, Genocide in Iraq (1993): Introduction', url: `${HRW}ANFALINT.htm` },
      { label: 'HRW 1993: First Anfal and Halabja', url: `${HRW}ANFAL3.htm` },
      { label: 'HRW 1993: Second Anfal', url: `${HRW}ANFAL4.htm` },
      { label: 'HRW 1993: Third Anfal', url: `${HRW}ANFAL5.htm` },
      { label: 'HRW 1993: Fourth Anfal', url: `${HRW}ANFAL6.htm` },
      { label: 'HRW 1993: Fifth to Seventh Anfal', url: `${HRW}ANFAL7.htm` },
      { label: 'HRW 1993: The camps', url: `${HRW}ANFAL8.htm` },
      { label: 'HRW 1993: Final Anfal', url: `${HRW}ANFAL10.htm` },
      { label: 'HRW 1993: The amnesty', url: `${HRW}ANFAL11.htm` },
      { label: 'HRW 1993: Known chemical attacks (Appendix C)', url: `${HRW}APPENDIXC.htm` },
      { label: 'HRW 1993: Sample disappearances (Appendix D)', url: `${HRW}APPENDIXD.htm` },
      { label: 'The National, 23 December 2024', url: 'https://www.thenationalnews.com/news/2024/12/23/iraq-unearths-remains-of-kurds-in-saddam-hussein-era-mass-grave' },
      { label: 'RFE/RL, 24 June 2007', url: 'https://www.rferl.org/a/1077300.html' },
      { label: 'Place locations: OpenStreetMap', url: 'https://www.openstreetmap.org/copyright' },
    ],
    places: {
      sergalou: { name: 'Sergalou', ku: 'سەرگەڵو', at: [35.9588, 45.462] },
      shanakhseh: { name: 'Shanakhseh', ku: 'شاناخسێ', at: [35.9778, 45.5221] },
      halabja: { name: 'Helebce (Halabja)', ku: 'هەڵەبجە', at: [35.1792, 45.9874] },
      'qara-dagh': { name: 'Qara Dagh', ku: 'قەرەداغ', at: [35.3099, 45.3915] },
      'sayw-senan': { name: 'Sayw Senan', ku: 'سێوسێنان', at: [35.2173, 45.5016] },
      jafaran: { name: 'Ja’faran', ku: 'جافەران', at: [35.3166, 45.3334] },
      tazashar: { name: 'Tazashar', ku: 'تازەشار', at: [35.0898, 44.8405] },
      'qader-karam': { site: true, name: 'Qader Karam', ku: 'قادرکەرەم', at: [35.185, 44.9331], approx: true, note: 'The marker stands at the Qader Karam dam, beside the town.' },
      leilan: { site: true, name: 'Leilan', ku: 'لەیلان', at: [35.3171, 44.512] },
      chamchamal: { site: true, name: 'Chamchamal', ku: 'چەمچەماڵ', at: [35.5311, 44.8272] },
      goktapa: { name: 'Goktapa', at: [35.9322, 44.4311] },
      askar: { name: 'Askar', at: [35.8271, 44.9125] },
      taqtaq: { site: true, name: 'Taqtaq', ku: 'تەقتەق', at: [35.6623, 44.7716] },
      topzawa: { site: true, name: 'Topzawa', at: [35.3996, 44.2785], approx: true, note: 'HRW places the camp, an army base, on the highway south-west of Kirkuk; the marker stands at the village of that name.' },
      dibs: { site: true, name: 'Dibs', at: [35.6369, 44.1003], approx: true, note: 'The marker stands at the centre of the Dibs district.' },
      'nugra-salman': { site: true, name: 'Nugra Salman', at: [30.5046, 44.5394], zoom: 6, approx: true, note: 'The prison lay in the desert; the marker stands at the town of al-Salman.' },
      balisan: { name: 'Balisan valley', at: [36.3965, 44.5485] },
      'sheikh-wasan': { name: 'Sheikh Wasan', ku: 'شێخ وەسان', at: [36.4325, 44.557] },
      malakan: { name: 'Malakan', ku: 'مەلەکان', at: [36.4599, 44.5919] },
      zewa: { name: 'Zewa Shkan', at: [37.1618, 43.6245], approx: true, note: 'OpenStreetMap names a village Zewa at this place by the Turkish border, where HRW puts Zewa Shkan.' },
      birjinni: { name: 'Birjinni', at: [37.0099, 42.8569] },
      tuka: { name: 'Tuka', at: [37.1093, 42.8911] },
      dohuk: { site: true, name: 'Dohuk', ku: 'دهۆک', at: [36.8543, 42.9925], approx: true, note: 'The fort stood on the eastern edge of the town.' },
      salamiyeh: { site: true, name: 'Salamiyeh', at: [36.1428, 43.315] },
      sumoud: { site: true, name: 'Sumoud (today Rizgary)', ku: 'ڕزگاری', at: [34.661, 45.2352] },
      benaslawa: { site: true, name: 'Benaslawa', ku: 'بنەسڵاوە', at: [36.1521, 44.1121] },
      samawah: { site: true, name: 'Samawa desert', at: [31.3079, 45.2827], zoom: 6, approx: true, note: 'The sites are not published; the marker stands at Samawah.' },
    },
    marks: [
      { place: 'shanakhseh', chapter: 2, text: 'Chemical attack, 22 March 1988: up to 28 dead.' },
      { place: 'sheikh-wasan', chapter: 1, text: 'Chemical attack, 16 April 1987, with Balisan: 225 to 400 dead.' },
      { place: 'malakan', chapter: 1, text: 'Chemical attacks, 27 May 1987 and 31 July 1988.' },
      { place: 'zewa', chapter: 1, text: 'Chemical attacks, 15 April 1987 and 24 August 1988.' },
      { place: 'sayw-senan', chapter: 4, text: 'Chemical attack, 22 March 1988: 78 to 87 dead.' },
      { place: 'jafaran', chapter: 4, text: 'Chemical attacks, May 1987 and 24 March 1988.' },
      { place: 'askar', chapter: 6, text: 'Chemical attack, 3 May 1988: 9 dead.' },
      { place: 'tuka', chapter: 9, text: 'Chemical attack, 25 August 1988, with Barkavreh: 14 or 15 dead.' },
      { place: 'qader-karam', chapter: 5, text: 'Collection point, Third Anfal.' },
      { place: 'leilan', chapter: 5, text: 'Collection point, Third Anfal.' },
      { place: 'chamchamal', chapter: 5, text: 'People were taken from here to Topzawa; after the amnesty, the Shoresh complex.' },
      { place: 'taqtaq', chapter: 6, text: 'People were taken from here to Topzawa.' },
      { place: 'dibs', chapter: 7, text: 'Prison for women and children.' },
      { place: 'nugra-salman', chapter: 7, text: 'Desert prison for the elderly.' },
      { place: 'dohuk', chapter: 9, text: 'The fort at Nizarkeh, Dohuk.' },
      { place: 'salamiyeh', chapter: 9, text: 'Prison for women and children from Badinan.' },
      { place: 'benaslawa', chapter: 10, text: 'Resettlement complex for survivors from the Lesser Zab valley.' },
    ],
    lines: [
      { from: 'qader-karam', to: 'topzawa', chapter: 5, label: 'Collection point to Topzawa' },
      { from: 'leilan', to: 'topzawa', chapter: 5, label: 'Collection point to Topzawa' },
      { from: 'chamchamal', to: 'topzawa', chapter: 5, label: 'Chamchamal to Topzawa' },
      { from: 'taqtaq', to: 'topzawa', chapter: 6, label: 'Taqtaq to Topzawa' },
      { from: 'topzawa', to: 'dibs', chapter: 7, label: 'Women and children, to Dibs' },
      { from: 'topzawa', to: 'nugra-salman', chapter: 7, label: 'Most of the elderly, to Nugra Salman' },
      { from: 'dohuk', to: 'salamiyeh', chapter: 9, label: 'Women and children, from the fort at Dohuk to Salamiyeh' },
      { from: 'qader-karam', to: 'chamchamal', chapter: 10, label: 'Northern Germian to Shoresh, Chamchamal' },
      { from: 'goktapa', to: 'benaslawa', chapter: 10, label: 'The Lesser Zab valley to Benaslawa' },
    ],
    chapters: [
      { when: 'Before 1988', place: null, type: 'The villages', title: 'Valleys full of villages',
        text: 'Until 1988, dozens of small farming villages lay in the green, fertile valleys of Qara Dagh alone. Each light on this map is a place named in Human Rights Watch’s record of what happened next.',
        certainty: 'documented', src: 2 },
      { when: 'April–May 1987', place: null, type: 'Before Anfal', title: 'The first chemical attacks',
        text: 'On 15 April 1987, Iraqi aircraft dropped poison gas on the headquarters of the two main Kurdish parties: the PUK’s, in the twin villages of Sergalou and Bergalou, and the KDP’s, at Zewa Shkan. The next day, the villages of Sheikh Wasan and Balisan were gassed. That spring, more than 700 villages were burned and bulldozed.',
        certainty: 'documented', src: 0 },
      { when: '23 Feb – 19 Mar 1988', place: 'sergalou', area: ['sergalou', 'shanakhseh'], type: 'First Anfal', title: 'The siege of the Jafati valley',
        text: 'Anfal began with a siege of the Jafati valley, where the PUK had its headquarters, in Sergalou and Bergalou. For almost four weeks, the villages of the valley were attacked again and again with chemical weapons.',
        certainty: 'documented', src: 1 },
      { when: '16 March 1988', place: 'halabja', type: 'Halabja', title: 'Helebce',
        text: 'Halabja was a busy Kurdish town near the Iranian border; villagers displaced by the war had swollen its 40,000 people to 60,000 or more. After Iranian forces and Kurdish peshmerga entered it, Iraqi aircraft attacked the town on 16 March: from mid-morning with bombs, in the afternoon with chemical weapons. Between 3,200 and 5,000 of its people died. Those who could fled toward Iran.',
        certainty: 'documented', note: 'More than 3,200 of the dead were named by survivors to Human Rights Watch; other estimates are higher. The regime did not count Halabja as part of Anfal.', src: 1,
        media: { src: '/memory/halabja-monument.webp', size: [1200, 900], alt: 'The Halabja Monument: a tall, tapering tower with a sculpted crown, against a clear sky', caption: 'The Halabja Monument and Peace Museum, 2018', credit: 'Photo: Aya sh.yusuf, CC BY-SA 4.0, Wikimedia Commons' } },
      { when: '22 Mar – 1 Apr 1988', place: 'qara-dagh', area: ['qara-dagh', 'sayw-senan', 'jafaran'], type: 'Second Anfal', title: 'Qara Dagh',
        text: 'Then the army turned to Qara Dagh. Its villages were attacked with chemical weapons; at Sayw Senan, 78 to 87 people died on the first day. Families fled into Germian, or toward Silêmanî.',
        certainty: 'documented', src: 2 },
      { when: '7–20 April 1988', place: 'tazashar', area: ['tazashar', 'qader-karam'], type: 'Third Anfal', title: 'Germian',
        text: 'Germian, the flat “warm country”, was the political heartland of the PUK, and its farming villages gave the party most of its fighters. At Tazashar, 15 to 25 people died in a chemical attack. People were gathered at collection points such as Qader Karam and Leilan and trucked to Topzawa. In Human Rights Watch’s sample, more people disappeared from Germian than in any other stage.',
        certainty: 'documented', src: 3 },
      { when: '3–8 May 1988', place: 'goktapa', area: ['goktapa', 'askar', 'taqtaq'], type: 'Fourth Anfal', title: 'The valley of the Lesser Zab',
        text: 'On 3 May, chemical weapons struck the villages of Goktapa and Askar, by the Lesser Zab: 154 to 300 people died at Goktapa, nine at Askar. People from the valley and from Taqtaq were taken to Topzawa.',
        certainty: 'documented', src: 9 },
      { when: 'During Anfal', place: 'topzawa', type: 'The camps', title: 'Topzawa, Dibs, Nugra Salman',
        text: 'Villagers trucked away from their burning villages were taken to Topzawa, an army base outside Kirkuk. Men and women were separated as soon as they arrived; many of the men and boys taken from there were never seen again. Women and children were moved to a prison at Dibs. Most of the elderly, 6,000 to 8,000 people, were driven south to the desert prison of Nugra Salman, where hundreds of them died.',
        certainty: 'approximate', note: 'HRW does not date the camps; they were in use through the campaign.', src: 6 },
      { when: '15 May – 26 Aug 1988', place: 'balisan', area: ['balisan', 'sheikh-wasan', 'malakan'], type: 'Fifth to seventh Anfal', title: 'The mountain valleys',
        text: 'The last PUK forces held out in the steep valleys south of Rawanduz: Balisan, Smaquli and their neighbours. Three successive operations were needed to take them; through the summer, they were attacked again and again with chemical weapons.',
        certainty: 'documented', src: 5 },
      { when: '25 Aug – 6 Sep 1988', place: 'birjinni', area: ['zewa', 'birjinni', 'tuka'], type: 'Final Anfal', title: 'Badinan',
        text: 'On the morning of 25 August, chemical weapons struck more than thirty villages of Badinan at the same time. The 36 Kurdish villages in Human Rights Watch’s sample alone lost 632 of their men and boys; Christian and Yezidi villages were not spared. Women and children were held in the fort at Dohuk, then moved to a prison at Salamiyeh, south of Mosul.',
        certainty: 'documented', src: 7,
        media: { src: '/memory/akre-mural.webp', size: [1200, 798], alt: 'A mural on a cracked wall: pale figures of women and children walking with bundles across a blue ground', caption: 'A mural of the Anfal refugees, Akre, 2017', credit: 'Photo: Levi Clancy, CC BY-SA 4.0, Wikimedia Commons' } },
      { when: '6 September 1988', place: 'sumoud', type: 'Amnesty', title: 'What was left',
        text: 'On 6 September 1988 the regime declared a general amnesty. The survivors were dumped in more than a dozen resettlement complexes: Sumoud outside Kalar, Shoresh outside Chamchamal, Benaslawa south of Erbil. Some 2,000 villages had been destroyed. At least 50,000 people had been killed, and possibly twice as many.',
        certainty: 'documented', note: 'The death toll is HRW’s most conservative estimate; later estimates reach 180,000.', src: 8,
        media: { src: '/memory/rizgary-sumud.webp', size: [1200, 800], alt: 'A dirt street between low concrete and mud-brick houses, under power lines, on a grey day', caption: 'Rizgary, built as the Sumoud complex for Anfal survivors, 2011', credit: 'Photo: Adam Jones, CC BY-SA 3.0, Wikimedia Commons' } },
      { when: '24 June 2007', place: null, type: 'Justice', title: 'A verdict of genocide',
        text: 'On 24 June 2007, an Iraqi court sentenced Ali Hassan al-Majid, who directed Anfal, to death for genocide, crimes against humanity and war crimes.',
        certainty: 'documented', src: 12 },
      { when: '2019–2024', place: 'samawah', type: 'Mass graves', title: 'Found in the desert',
        text: 'In the desert of Al Muthanna, in the south of Iraq, graves of Anfal victims are still being found. The 172 bodies recovered from one of them, in the Samawa desert, are being identified and returned to their families, to be buried at the Anfal cemetery in Chamchamal. In December 2024 another grave, of women and children, was opened at Tel Al Sheikhiya.',
        certainty: 'documented', src: 11,
        media: { src: '/memory/anfal-belongings.webp', size: [1200, 800], alt: 'A wristwatch, beads and a few small objects laid out on white cotton in a box', caption: 'Belongings recovered from Anfal graves, shown at a conference on Iraq’s mass graves, Erbil, 2011', credit: 'Photo: Adam Jones, CC BY-SA 3.0, Wikimedia Commons' } },
      { when: 'Today', place: null, names: true, type: 'Remembrance', title: 'They were here',
        text: 'Sergalou. Helebce. Sayw Senan. Tazashar. Goktapa. Askar. Sheikh Wasan. Balisan. Malakan. Zewa Shkan. Birjinni. Tuka. And some 2,000 villages more, whose names this map cannot yet show. They had families, homes and fields. They were here. We remember.',
        certainty: 'documented', src: 0 },
    ],
  },
};
