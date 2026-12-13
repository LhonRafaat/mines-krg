// Short display names for map units, using the spellings found in IKMAA's tables
// (the COD-AB spelling is shown alongside in panels and tables).

export const SHORT_LABEL: Record<string, string> = {
  amedi: "Amedi",
  duhok: "Duhok",
  sumail: "Semel",
  zakho: "Zakho",
  aqra: "Akre",
  shikhan: "Shekhan",
  "rawanduz-zibar": "Soran · Choman · Mergasur",
  erbil: "Erbil",
  koysinjaq: "Koya",
  makhmour: "Makhmur",
  shaqlawa: "Shaqlawa",
  sulaymaniyah: "Slemani",
  chamchamal: "Chamchamal",
  derbendikhan: "Darbandikhan",
  dokan: "Dukan",
  halabcha: "Halabja",
  kalar: "Kalar",
  panjwin: "Penjwin",
  pshdar: "Pshdar",
  rania: "Ranya",
  sharbazher: "Sharbazher",
  kifri: "Kifri",
  khanaqin: "Khanaqin",
  dibis: "Dibis",
  kirkuk: "Kirkuk",
  hamdaniya: "Hamdaniya",
  mosul: "Mosul (Bashiqa)",
  tilkaef: "Tilkaif",
};

export const shortLabel = (id: string) => SHORT_LABEL[id] ?? id;

export const GOVERNORATE_FILTERS = [
  { id: "all", label: "All areas" },
  { id: "Duhok", label: "Duhok governorate" },
  { id: "Erbil", label: "Erbil governorate" },
  { id: "Al-Sulaymaniyah", label: "Sulaymaniyah governorate (incl. Halabja)" },
  { id: "outside", label: "IKMAA-reported areas outside these governorates" },
] as const;

export const ZONE_CONFLICT: Record<string, string> = {
  "turkiye-border-districts": "Border mining before 1980 (generalised)",
  "iran-border-districts": "Iran–Iraq War, 1980–1988 (generalised)",
  "zakho-1990": "1990 mine-laying facing Türkiye (generalised)",
  "green-line-localities": "1991–2003 'Green Line' (generalised)",
  "gray-area-2017": "ISIS conflict, 2014–2017 ('Gray Area')",
};
