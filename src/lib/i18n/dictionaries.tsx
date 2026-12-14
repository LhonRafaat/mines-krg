// UI strings in English and Central Kurdish (Sorani).
//
// The Kurdish text is a first draft and must be reviewed by a native speaker before public
// launch — the safety wording in particular, together with IKMAA's risk-education
// directorate (see data/curated/safety.json → pending_verification).
//
// `safetyText` translates the data-driven safety content (data/release/safety.json) keyed by
// its English text: if the English is edited, the old translation stops matching and the
// page falls back to English instead of showing a stale translation.

import type { ReactNode } from "react";
import type { Locale } from "./config";

type Header = { metaTitle: string; eyebrow: string; title: string; intro: ReactNode };

type Pages = {
  map: { metaTitle: string; srTitle: string };
  hazards: Header & { entrySuffix: string };
  sources: Omit<Header, "intro"> & { intro: (count: number, release: ReactNode) => ReactNode };
  casualties: Header;
  clearance: Header;
  history: Header;
  about: Header;
  safety: { metaTitle: string; metaDescription: string };
};
export type PageKey = keyof Pages;

export type Dictionary = {
  lang: Locale;
  dir: "ltr" | "rtl";
  site: { title: string; titleTemplate: string; description: string; name: string; region: string; homeAria: string; skip: string };
  nav: { map: string; hazards: string; history: string; clearance: string; casualties: string; sources: string; safety: string; mainAria: string; menu: string; close: string };
  switcher: { to: Locale; label: string; aria: string };
  /** `body` + the 182 link + `after`; Kurdish puts the number before "IKMAA" so right-to-left text keeps its order. */
  safetyStrip: { lead: string; body: string; after: string; whatToDo: string };
  mapButton: string;
  /** Shown under translated page introductions when the rest of the page is English. Empty in English. */
  englishOnly: string;
  footer: {
    name: string;
    about: ReactNode;
    warning: ReactNode;
    explore: string;
    interactiveMap: string;
    hazardCatalogue: string;
    data: string;
    sources: string;
    methodology: string;
    api: string;
    release: string;
    built: string;
  };
  home: { title: string; intro: string; exploreMap: string; ifYouFind: string };
  pages: Pages;
  safety: {
    eyebrow: string;
    title: string;
    reportIt: string;
    lastChecked: string;
    asFoundTitle: string;
    asFoundText: (call: ReactNode) => ReactNode;
    catalogueEntry: string;
    never: string;
    mapWord: string;
    mapNote: (map: ReactNode) => ReactNode;
    pendingTitle: string;
    pendingIntro: string;
    extraPending: string[];
  };
  safetyText: Record<string, string>;
};

const strong = (children: ReactNode) => <strong className="font-semibold text-ink">{children}</strong>;

const en: Dictionary = {
  lang: "en",
  dir: "ltr",
  site: {
    title: "Landmine Atlas — Kurdistan Region of Iraq",
    titleTemplate: "%s · Landmine Atlas — Kurdistan Region of Iraq",
    description:
      "An independent, source-attributed research archive of landmine and explosive-ordnance contamination, history, clearance and humanitarian impact in the Kurdistan Region of Iraq.",
    name: "Landmine Atlas",
    region: "Kurdistan Region of Iraq",
    homeAria: "Landmine Atlas — Kurdistan Region of Iraq, home",
    skip: "Skip to content",
  },
  nav: { map: "Map", hazards: "Hazards", history: "History", clearance: "Clearance", casualties: "Casualties", sources: "Sources", safety: "Safety", mainAria: "Main", menu: "Menu", close: "Close" },
  switcher: { to: "ckb", label: "کوردی", aria: "کوردی — Switch to Kurdish" },
  safetyStrip: { lead: "Found something suspicious?", body: "Do not touch it. Move away and call IKMAA's free hotline", after: ".", whatToDo: "What to do" },
  mapButton: "Open the map",
  englishOnly: "",
  footer: {
    name: "Landmine Atlas — Kurdistan Region of Iraq",
    about: (
      <>
        An independent public research archive. It is {strong("not")} an official site of the Iraqi Kurdistan Mine Action Agency (IKMAA) or any
        government. Every figure links to its source; where sources disagree, both are shown.
      </>
    ),
    warning: <>{strong("Never use this site to decide that land is safe.")} Maps show recorded information only, generalised to district level.</>,
    explore: "Explore",
    interactiveMap: "Interactive map",
    hazardCatalogue: "Hazard catalogue",
    data: "Data",
    sources: "Sources & discrepancies",
    methodology: "Methodology",
    api: "Open data API",
    release: "Data release",
    built: "built",
  },
  home: {
    title: "Explosive contamination in the Kurdistan Region of Iraq",
    intro:
      "Four decades of war left the mountains and borderlands of the Kurdistan Region among the most heavily mined places on earth. This archive maps what is recorded today, where it came from, how it is being cleared, and who it harms — with every figure traced to its source.",
    exploreMap: "Explore the map",
    ifYouFind: "What to do if you find a mine",
  },
  pages: {
    map: { metaTitle: "Map", srTitle: "Map of recorded explosive contamination in the Kurdistan Region of Iraq" },
    hazards: {
      metaTitle: "Hazards",
      eyebrow: "Hazard catalogue",
      title: "Mines and explosive hazards documented in the Kurdistan Region",
      intro:
        "Each entry is included only because a cited source documents it in the Kurdistan Region — in a 1991–92 field survey, in IKMAA's clearance records, or in its casualty records. Counts are attached automatically from the official tables.",
      entrySuffix: "hazard catalogue",
    },
    sources: {
      metaTitle: "Sources",
      eyebrow: "Sources and provenance",
      title: "Where every figure comes from",
      intro: (count, release) => (
        <>
          {count} sources, grouped by type. Each entry says what the source provides, how precise and current it is, whether it is suitable for
          public display, and its limitations. Downloadable documents are hashed (SHA-256) when retrieved so any extraction can be checked
          against the same file. This page describes data release {release}.
        </>
      ),
    },
    casualties: {
      metaTitle: "Casualties",
      eyebrow: "Human impact",
      title: "People killed and injured",
      intro:
        "Behind every hazardous area are people who cannot safely graze animals, gather herbs or farm their land. These are the casualties recorded by IKMAA. They are counted by district; no names, exact dates or incident locations are published here.",
    },
    clearance: {
      metaTitle: "Clearance",
      eyebrow: "Clearance and recovery",
      title: "From contamination to clearance",
      intro:
        "How much land is being cleared, by whom, and what is found. Every figure carries its reporting period. Figures for different years and from different organisations are shown side by side — not added together — unless the source does so.",
    },
    history: {
      metaTitle: "History",
      eyebrow: "History",
      title: "How the Kurdistan Region became one of the most mined places on earth",
      intro:
        "Sixty years of conflict, told through the sources that document it. Each event states how well it is documented and what is not known. Where no reliable geography exists, the map shows whole districts named in the sources — never invented boundaries.",
    },
    about: {
      metaTitle: "Methodology",
      eyebrow: "Methodology",
      title: "How this archive works",
      intro:
        "The Landmine Atlas is an independent research archive. It is not an official site of the Iraqi Kurdistan Mine Action Agency (IKMAA), the Kurdistan Regional Government or the Government of Iraq, and it does not replace their information. Its rules are simple: every figure has a source, conflicting sources are shown side by side, and nothing is published that could make anyone less safe.",
    },
    safety: {
      metaTitle: "Safety — what to do if you find a mine",
      metaDescription: "If you see a mine or suspicious object in the Kurdistan Region: do not touch it, move away, warn others and call IKMAA's free hotline 182.",
    },
  },
  safety: {
    eyebrow: "Public safety",
    title: "If you see a mine or anything suspicious",
    reportIt: "Report it — free call",
    lastChecked: "Last checked",
    asFoundTitle: "What they can look like where people find them",
    asFoundText: (call) => (
      <>
        Mines and unexploded munitions rarely look like museum pieces. They are half-buried, dusty, rusted, overgrown or broken, and can be
        mistaken for a stone, a tin lid or scrap metal. If you see anything like these — or anything you are not sure about — stop, do not go
        closer, go back the way you came and call {call}.
      </>
    ),
    catalogueEntry: "catalogue entry",
    never: "Never",
    mapWord: "map",
    mapNote: (map) => (
      <>
        The {map} shows only what has been recorded, summarised by district. Land shown without recorded hazards may still be contaminated —
        especially near borders, former front lines and military positions.
      </>
    ),
    pendingTitle: "Not yet verified for this page",
    pendingIntro: "We only publish contact details confirmed by an official source. These are still being checked:",
    extraPending: [],
  },
  safetyText: {},
};

const ckb: Dictionary = {
  lang: "ckb",
  dir: "rtl",
  site: {
    title: "ئەتڵەسی مینەکان — هەرێمی کوردستانی عێراق",
    titleTemplate: "%s · ئەتڵەسی مینەکان",
    description:
      "ئەرشیفێکی توێژینەوەی سەربەخۆ و پشتبەستوو بە سەرچاوە دەربارەی پیسبوون بە مین و تەقەمەنی، مێژووەکەی، پاککردنەوە و کاریگەرییە مرۆییەکانی لە هەرێمی کوردستانی عێراق.",
    name: "ئەتڵەسی مینەکان",
    region: "هەرێمی کوردستانی عێراق",
    homeAria: "ئەتڵەسی مینەکان — هەرێمی کوردستانی عێراق، پەڕەی سەرەکی",
    skip: "بازدان بۆ ناوەڕۆک",
  },
  nav: { map: "نەخشە", hazards: "مەترسییەکان", history: "مێژوو", clearance: "پاککردنەوە", casualties: "قوربانییەکان", sources: "سەرچاوەکان", safety: "سەلامەتی", mainAria: "سەرەکی", menu: "لیست", close: "داخستن" },
  switcher: { to: "en", label: "English", aria: "English — گۆڕین بۆ ئینگلیزی" },
  safetyStrip: { lead: "شتێکی گوماناویت بینی؟", body: "دەستی لێ مەدە. لێی دوور بکەوەرەوە و پەیوەندی بکە بە", after: "، هێڵی بێبەرامبەری IKMAA.", whatToDo: "چی بکەیت" },
  mapButton: "نەخشەکە بکەرەوە",
  englishOnly: "تێبینی: ناوەڕۆکی وردی ئەم پەڕەیە هێشتا تەنها بە ئینگلیزی بەردەستە.",
  footer: {
    name: "ئەتڵەسی مینەکان — هەرێمی کوردستانی عێراق",
    about: (
      <>
        ئەرشیفێکی توێژینەوەی گشتی و سەربەخۆیە. ماڵپەڕێکی فەرمیی دەزگای کاروباری مینی هەرێمی کوردستان (IKMAA) یان هیچ حکومەتێک {strong("نییە")}.
        هەموو ژمارەیەک بە سەرچاوەکەیەوە بەستراوە؛ کاتێک سەرچاوەکان یەک ناگرنەوە، هەردووکیان نیشان دەدرێن.
      </>
    ),
    warning: <>{strong("هەرگیز ئەم ماڵپەڕە بەکارمەهێنە بۆ ئەوەی بڕیار بدەیت کە زەوییەک سەلامەتە.")} نەخشەکان تەنها زانیاریی تۆمارکراو نیشان دەدەن، بە گشتی و لەسەر ئاستی قەزا.</>,
    explore: "گەڕان",
    interactiveMap: "نەخشەی کارلێک",
    hazardCatalogue: "کاتەلۆگی مەترسییەکان",
    data: "داتا",
    sources: "سەرچاوەکان و ناکۆکییەکان",
    methodology: "میتۆدۆلۆژی",
    api: "API ـی داتای کراوە",
    release: "وەشانی داتا",
    built: "دروستکراوە لە",
  },
  home: {
    title: "پیسبوون بە تەقەمەنی لە هەرێمی کوردستانی عێراق",
    intro:
      "چوار دەیە جەنگ، چیا و ناوچە سنوورییەکانی هەرێمی کوردستانی کردە یەکێک لە پڕمینترین شوێنەکانی سەر زەوی. ئەم ئەرشیفە ئەوە نیشان دەدات کە ئەمڕۆ تۆمار کراوە، لە کوێوە هاتووە، چۆن پاک دەکرێتەوە و زیان بە کێ دەگەیەنێت — و هەموو ژمارەیەکیش بۆ سەرچاوەکەی دەگەڕێنرێتەوە.",
    exploreMap: "سەیری نەخشەکە بکە",
    ifYouFind: "ئەگەر مینێکت بینی چی بکەیت",
  },
  pages: {
    map: { metaTitle: "نەخشە", srTitle: "نەخشەی پیسبوونی تەقەمەنیی تۆمارکراو لە هەرێمی کوردستانی عێراق" },
    hazards: {
      metaTitle: "مەترسییەکان",
      eyebrow: "کاتەلۆگی مەترسییەکان",
      title: "مین و مەترسییە تەقەمەنییە تۆمارکراوەکان لە هەرێمی کوردستان",
      intro:
        "هەر تۆمارێک تەنها لەبەر ئەوە لێرەیە کە سەرچاوەیەکی ئاماژەپێکراو بوونی لە هەرێمی کوردستان تۆمار کردووە — لە ڕووپێوییەکی مەیدانیی 1991–92، لە تۆمارەکانی پاککردنەوەی IKMAA، یان لە تۆمارەکانی قوربانییەکانیدا. ژمارەکان بە شێوەیەکی خۆکار لە خشتە فەرمییەکانەوە وەردەگیرێن.",
      entrySuffix: "کاتەلۆگی مەترسییەکان",
    },
    sources: {
      metaTitle: "سەرچاوەکان",
      eyebrow: "سەرچاوەکان و ڕەچەڵەک",
      title: "هەر ژمارەیەک لە کوێوە هاتووە",
      intro: (count, release) => (
        <>
          {count} سەرچاوە، بەپێی جۆر پۆلێن کراون. هەر تۆمارێک ڕوونی دەکاتەوە سەرچاوەکە چی دەخاتە ڕوو، چەند ورد و نوێیە، ئایا بۆ نیشاندانی گشتی
          گونجاوە، و سنووردارییەکانی چین. بەڵگەنامە داگیراوەکان لە کاتی وەرگرتندا هاش (SHA-256) دەکرێن، بۆ ئەوەی هەر دەرهێنانێک لەگەڵ هەمان فایلدا
          بەراورد بکرێت. ئەم پەڕەیە وەشانی داتای {release} وەسف دەکات.
        </>
      ),
    },
    casualties: {
      metaTitle: "قوربانییەکان",
      eyebrow: "کاریگەریی مرۆیی",
      title: "ئەو کەسانەی کوژران و بریندار بوون",
      intro:
        "لە پشت هەر ناوچەیەکی مەترسیدارەوە خەڵکانێک هەن کە ناتوانن بە سەلامەتی ئاژەڵ بلەوەڕێنن، گیا کۆ بکەنەوە یان زەوییەکانیان بکێڵن. ئەمانە ئەو قوربانییانەن کە IKMAA تۆماری کردوون. بەپێی قەزا ژمێردراون؛ هیچ ناو، بەرواری ورد یان شوێنی ڕووداوێک لێرە بڵاو ناکرێتەوە.",
    },
    clearance: {
      metaTitle: "پاککردنەوە",
      eyebrow: "پاککردنەوە و ئاوەدانکردنەوە",
      title: "لە پیسبوونەوە بۆ پاککردنەوە",
      intro:
        "چەند زەوی پاک دەکرێتەوە، لەلایەن کێوە، و چی دەدۆزرێتەوە. هەر ژمارەیەک ماوەی ڕاپۆرتەکەی لەگەڵدایە. ژمارەکانی ساڵە جیاوازەکان و ڕێکخراوە جیاوازەکان لە تەنیشت یەکەوە نیشان دەدرێن — نەک کۆ بکرێنەوە — مەگەر سەرچاوەکە خۆی وا بکات.",
    },
    history: {
      metaTitle: "مێژوو",
      eyebrow: "مێژوو",
      title: "چۆن هەرێمی کوردستان بوو بە یەکێک لە پڕمینترین شوێنەکانی سەر زەوی",
      intro:
        "شەست ساڵ ململانێ، لە ڕێگەی ئەو سەرچاوانەوە کە تۆماریان کردووە. هەر ڕووداوێک ڕوونی دەکاتەوە چەند باش تۆمار کراوە و چی نەزانراوە. لە شوێنێکدا جوگرافیای متمانەپێکراو نەبێت، نەخشەکە تەنها ئەو قەزایانە بە تەواوی نیشان دەدات کە لە سەرچاوەکاندا ناویان هاتووە — هەرگیز سنووری دروستکراو نا.",
    },
    about: {
      metaTitle: "میتۆدۆلۆژی",
      eyebrow: "میتۆدۆلۆژی",
      title: "ئەم ئەرشیفە چۆن کار دەکات",
      intro:
        "ئەتڵەسی مینەکان ئەرشیفێکی توێژینەوەی سەربەخۆیە. ماڵپەڕی فەرمیی دەزگای کاروباری مینی هەرێمی کوردستان (IKMAA)، حکومەتی هەرێمی کوردستان یان حکومەتی عێراق نییە، و جێگەی زانیارییەکانی ئەوان ناگرێتەوە. یاساکانی سادەن: هەموو ژمارەیەک سەرچاوەی هەیە، سەرچاوە ناکۆکەکان لە تەنیشت یەکەوە نیشان دەدرێن، و هیچ شتێک بڵاو ناکرێتەوە کە سەلامەتیی کەسێک بخاتە مەترسییەوە.",
    },
    safety: {
      metaTitle: "سەلامەتی — ئەگەر مینێکت بینی چی بکەیت",
      metaDescription:
        "ئەگەر مین یان شتێکی گوماناویت لە هەرێمی کوردستان بینی: دەستی لێ مەدە، دوور بکەوەرەوە، ئاگاداری خەڵکی تر بکەرەوە و پەیوەندی بکە بە هێڵی بێبەرامبەری IKMAA ـەوە: 182.",
    },
  },
  safety: {
    eyebrow: "سەلامەتیی گشتی",
    title: "ئەگەر مینێک یان هەر شتێکی گوماناویت بینی",
    reportIt: "ڕاپۆرتی بدە — پەیوەندیی بێبەرامبەر",
    lastChecked: "دوایین پشکنین",
    asFoundTitle: "ئەم شتانە لەو شوێنانەی خەڵک دەیانبینێت چۆن دەردەکەون",
    asFoundText: (call) => (
      <>
        مین و تەقەمەنییە نەتەقیوەکان بە دەگمەن وەک پارچەی مۆزەخانە دەردەکەون. زۆرجار نیوەیان لەژێر خاکدایە، تۆزاوی، ژەنگاوی یان شکاون، یان گیایان
        بەسەردا ڕواوە، و لەوانەیە لەگەڵ بەرد، سەرە قوتوو یان پارچە ئاسندا تێکەڵ بکرێن. ئەگەر شتێکی وەک ئەمانەت بینی — یان هەر شتێک کە دڵنیا نیت
        لێی — بوەستە، نزیکتر مەبەرەوە، بەو ڕێگایەدا بگەڕێوە کە پێیدا هاتوویت و پەیوەندی بکە بە {call}.
      </>
    ),
    catalogueEntry: "تۆماری کاتەلۆگ",
    never: "هەرگیز",
    mapWord: "نەخشەکە",
    mapNote: (map) => (
      <>
        {map} تەنها ئەوە نیشان دەدات کە تۆمار کراوە، بە پوختی و بەپێی قەزا. ئەو زەوییانەی هیچ مەترسییەکی تۆمارکراویان لەسەر نییە لەوانەیە هێشتا
        پیس بن — بەتایبەتی لە نزیک سنوورەکان، هێڵەکانی پێشووی بەرەی جەنگ و بنکە سەربازییەکان.
      </>
    ),
    pendingTitle: "هێشتا بۆ ئەم پەڕەیە پشتڕاست نەکراوەتەوە",
    pendingIntro: "تەنها ئەو زانیارییانەی پەیوەندی بڵاو دەکەینەوە کە سەرچاوەیەکی فەرمی پشتڕاستی کردبنەوە. ئەمانە هێشتا لە پشکنیندان:",
    extraPending: ["وەرگێڕانی کوردیی ئەم ماڵپەڕە — هێشتا لەلایەن وەرگێڕێکی پسپۆڕەوە پێداچوونەوەی بۆ نەکراوە."],
  },
  safetyText: {
    // key messages
    "Do not touch it": "دەستی لێ مەدە",
    "Never touch, move, pick up, kick or throw anything you think could be a mine or explosive item — even if it looks old, rusty, broken or harmless.":
      "هەرگیز دەست مەدە لە هیچ شتێک کە پێت وایە مین یان تەقەمەنی بێت، مەیجووڵێنە، هەڵی مەگرە، شەقی لێ مەدە و فڕێی مەدە — تەنانەت ئەگەر کۆن، ژەنگاوی، شکاو یان بێزیان دەرکەوێت.",
    "Do not go closer": "لێی نزیک مەبەرەوە",
    "Do not approach it to look more closely or to take a photo. Where there is one mine there are usually more.":
      "بۆ ئەوەی باشتر سەیری بکەیت یان وێنەی بگریت لێی نزیک مەبەرەوە. لە شوێنێک کە مینێک هەبێت، زۆرجار مینی تریش هەن.",
    "Move away safely": "بە سەلامەتی دوور بکەوەرەوە",
    "Stay calm. If you can, go back exactly the way you came, stepping only where you have already stepped. If you think you are inside a minefield and are not sure of your steps, stop, stay still and call for help.":
      "ئارام بە. ئەگەر دەتوانیت، ڕێک بەو ڕێگایەدا بگەڕێوە کە پێیدا هاتوویت و تەنها پێ بنێ بەو شوێنانەدا کە پێشتر پێت لێ ناون. ئەگەر پێت وایە لەناو کێڵگەی میندایت و دڵنیا نیت لە هەنگاوەکانت، بوەستە، مەجووڵێ و داوای یارمەتی بکە.",
    "Warn others": "ئاگاداری خەڵکی تر بکەرەوە",
    "If it is safe to do so, warn people nearby and keep children and animals away. Remember the place by nearby landmarks — do not mark it by going back.":
      "ئەگەر مەترسیی نەبوو، ئاگاداری خەڵکی دەوروبەر بکەرەوە و منداڵان و ئاژەڵان دوور بخەرەوە. شوێنەکە بە نیشانە دیارەکانی دەوروبەری لەبیر بکە — بۆ نیشانەکردنی مەگەڕێوە بۆ لای.",
    "Report it": "ڕاپۆرتی بدە",
    "Call IKMAA's free hotline 182 and describe where it is. In a medical emergency, get help immediately.":
      "پەیوەندی بکە بە هێڵی بێبەرامبەری IKMAA ـەوە (182) و بڵێ لە کوێیە. لە باری فریاکەوتنی پزیشکیدا، دەستبەجێ داوای یارمەتی بکە.",
    // contacts
    "IKMAA free emergency hotline": "هێڵی فریاکەوتنی بێبەرامبەری IKMAA",
    "Report landmines, unexploded ordnance or any suspicious object to the Iraqi Kurdistan Mine Action Agency.":
      "ڕاپۆرتی مین، تەقەمەنیی نەتەقیو یان هەر شتێکی گوماناوی بدە بە دەزگای کاروباری مینی هەرێمی کوردستان.",
    "IKMAA website": "ماڵپەڕی IKMAA",
    // signs
    "Places that may be dangerous": "ئەو شوێنانەی لەوانەیە مەترسیدار بن",
    "Areas marked with warning signs, painted rocks, red markers or fences — never cross them or remove them.":
      "ئەو ناوچانەی بە تابلۆی ئاگادارکردنەوە، بەردی بۆیاخکراو، نیشانەی سوور یان پەرژین دیاری کراون — هەرگیز پێیاندا تێمەپەڕە و لایان مەبە.",
    "Former military positions, trenches, bunkers and front lines, including along the borders with Iran and Türkiye and along the former 'Green Line'.":
      "بنکە سەربازییە کۆنەکان، سەنگەر و مەتەرێز و هێڵەکانی بەرەی جەنگ، لەوانە لە درێژایی سنوورەکانی ئێران و تورکیا و درێژایی «هێڵی سەوز»ـی پێشوو.",
    "Abandoned or damaged buildings in areas affected by the 2014–2017 conflict.":
      "بینا جێهێڵراو یان زیانلێکەوتووەکان لەو ناوچانەی کە شەڕی 2014–2017 کاریگەریی لەسەریان هەبووە.",
    "Unused land near villages, overgrown paths and pastures that local people avoid.":
      "زەویی بەکارنەهاتوو لە نزیک گوندەکان، ڕێگا گیاگرتووەکان و ئەو لەوەڕگایانەی خەڵکی ناوچەکە خۆیانی لێ دەپارێزن.",
    "Most victims recorded by IKMAA are men working outdoors — shepherds and people collecting wild herbs — in contaminated mountain areas.":
      "زۆربەی ئەو قوربانییانەی IKMAA تۆماری کردوون پیاون کە لە دەرەوە کار دەکەن — شوان و ئەو کەسانەی گیای کێوی کۆ دەکەنەوە — لە ناوچە شاخاوییە پیسبووەکاندا.",
    // never
    "Do not go closer to identify an object. Photographs on this site help you recognise danger from a distance — they can never tell you an object is safe.":
      "بۆ ناسینەوەی شتێک لێی نزیک مەبەرەوە. وێنەکانی ئەم ماڵپەڕە یارمەتیت دەدەن مەترسی لە دوورەوە بناسیتەوە — هەرگیز ناتوانن پێت بڵێن کە شتێک سەلامەتە.",
    "Do not burn vegetation or light fires to clear suspicious land.": "بۆ پاککردنەوەی زەویی گوماناوی، گیا و ڕووەک مەسووتێنە و ئاگر مەکەرەوە.",
    "Do not collect scrap metal from former battle areas.": "لە ناوچەکانی شەڕی پێشوودا ئاسنی کۆن کۆ مەکەرەوە.",
    "Do not rely on a map to decide that land is safe. An area shown without recorded hazards may still be contaminated.":
      "پشت بە نەخشە مەبەستە بۆ ئەوەی بڕیار بدەیت زەوییەک سەلامەتە. ناوچەیەک کە هیچ مەترسییەکی تۆمارکراوی لەسەر نیشان نەدرابێت لەوانەیە هێشتا پیس بێت.",
    // pending verification
    "Wording of the key safety messages — to be reviewed by IKMAA's Directorate of Explosive Ordnance Risk Education before public launch.":
      "دەقی پەیامە سەرەکییەکانی سەلامەتی — پێش بڵاوکردنەوەی گشتی، بەڕێوەبەرایەتیی هۆشیارکردنەوە لە مەترسیی تەقەمەنییەکانی IKMAA پێیدا دەچێتەوە.",
    "General emergency numbers (police, ambulance, civil defence) for the Kurdistan Region — no official source confirmed at the time of writing; to be confirmed with IKMAA/KRG before publication.":
      "ژمارە گشتییەکانی فریاکەوتن (پۆلیس، ئەمبولانس، بەرگریی شارستانی) لە هەرێمی کوردستان — لە کاتی نووسیندا هیچ سەرچاوەیەکی فەرمی پشتڕاستی نەکردوونەتەوە؛ پێش بڵاوکردنەوە لەگەڵ IKMAA و حکومەتی هەرێم پشتڕاست دەکرێنەوە.",
    "Federal Iraq (DMA) reporting channel for areas outside IKMAA's responsibility.":
      "کەناڵی ڕاپۆرتدانی عێراقی فیدراڵ (DMA) بۆ ئەو ناوچانەی لە دەرەوەی بەرپرسیارێتیی IKMAA ـن.",
  },
};

export const dictionaries: Record<Locale, Dictionary> = { en, ckb };
