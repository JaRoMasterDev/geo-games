// Country, region and play-area definitions.
//
// Countries are the 193 UN member states, the two UN observer states and two
// widely recognised partially-recognised states (Kosovo, Taiwan). Regions
// follow the UN M49 geoscheme. Ids are ISO 3166-1 numeric codes, which is what
// the Natural Earth map data is keyed by (Kosovo has no numeric code, so it
// gets a synthetic one).

export type RegionId =
  | "north-central-america"
  | "caribbean"
  | "south-america"
  | "northern-europe"
  | "western-europe"
  | "eastern-europe"
  | "southern-europe"
  | "western-asia"
  | "central-asia"
  | "southern-asia"
  | "eastern-asia"
  | "south-eastern-asia"
  | "northern-africa"
  | "western-africa"
  | "central-africa"
  | "eastern-africa"
  | "southern-africa"
  | "oceania";

export type GroupId =
  | "north-america"
  | "south-america"
  | "europe"
  | "asia"
  | "africa"
  | "oceania"
  | "world";

export type Country = {
  id: string;
  iso2: string;
  name: string;
  region: RegionId;
};

export const KOSOVO_ID = "983";

type Row = [id: string, iso2: string, name: string];

const ROWS: Record<RegionId, Row[]> = {
  "north-central-america": [
    ["084", "BZ", "Belize"],
    ["124", "CA", "Canada"],
    ["188", "CR", "Costa Rica"],
    ["222", "SV", "El Salvador"],
    ["320", "GT", "Guatemala"],
    ["340", "HN", "Honduras"],
    ["484", "MX", "Mexico"],
    ["558", "NI", "Nicaragua"],
    ["591", "PA", "Panama"],
    ["840", "US", "United States"],
  ],
  caribbean: [
    ["028", "AG", "Antigua and Barbuda"],
    ["044", "BS", "Bahamas"],
    ["052", "BB", "Barbados"],
    ["192", "CU", "Cuba"],
    ["212", "DM", "Dominica"],
    ["214", "DO", "Dominican Republic"],
    ["308", "GD", "Grenada"],
    ["332", "HT", "Haiti"],
    ["388", "JM", "Jamaica"],
    ["659", "KN", "Saint Kitts and Nevis"],
    ["662", "LC", "Saint Lucia"],
    ["670", "VC", "Saint Vincent and the Grenadines"],
    ["780", "TT", "Trinidad and Tobago"],
  ],
  "south-america": [
    ["032", "AR", "Argentina"],
    ["068", "BO", "Bolivia"],
    ["076", "BR", "Brazil"],
    ["152", "CL", "Chile"],
    ["170", "CO", "Colombia"],
    ["218", "EC", "Ecuador"],
    ["328", "GY", "Guyana"],
    ["600", "PY", "Paraguay"],
    ["604", "PE", "Peru"],
    ["740", "SR", "Suriname"],
    ["858", "UY", "Uruguay"],
    ["862", "VE", "Venezuela"],
  ],
  "northern-europe": [
    ["208", "DK", "Denmark"],
    ["233", "EE", "Estonia"],
    ["246", "FI", "Finland"],
    ["352", "IS", "Iceland"],
    ["372", "IE", "Ireland"],
    ["428", "LV", "Latvia"],
    ["440", "LT", "Lithuania"],
    ["578", "NO", "Norway"],
    ["752", "SE", "Sweden"],
    ["826", "GB", "United Kingdom"],
  ],
  "western-europe": [
    ["040", "AT", "Austria"],
    ["056", "BE", "Belgium"],
    ["250", "FR", "France"],
    ["276", "DE", "Germany"],
    ["438", "LI", "Liechtenstein"],
    ["442", "LU", "Luxembourg"],
    ["492", "MC", "Monaco"],
    ["528", "NL", "Netherlands"],
    ["756", "CH", "Switzerland"],
  ],
  "eastern-europe": [
    ["112", "BY", "Belarus"],
    ["100", "BG", "Bulgaria"],
    ["203", "CZ", "Czechia"],
    ["348", "HU", "Hungary"],
    ["498", "MD", "Moldova"],
    ["616", "PL", "Poland"],
    ["642", "RO", "Romania"],
    ["643", "RU", "Russia"],
    ["703", "SK", "Slovakia"],
    ["804", "UA", "Ukraine"],
  ],
  "southern-europe": [
    ["008", "AL", "Albania"],
    ["020", "AD", "Andorra"],
    ["070", "BA", "Bosnia and Herzegovina"],
    ["191", "HR", "Croatia"],
    ["300", "GR", "Greece"],
    ["380", "IT", "Italy"],
    [KOSOVO_ID, "XK", "Kosovo"],
    ["470", "MT", "Malta"],
    ["499", "ME", "Montenegro"],
    ["807", "MK", "North Macedonia"],
    ["620", "PT", "Portugal"],
    ["674", "SM", "San Marino"],
    ["688", "RS", "Serbia"],
    ["705", "SI", "Slovenia"],
    ["724", "ES", "Spain"],
    ["336", "VA", "Vatican City"],
  ],
  "western-asia": [
    ["051", "AM", "Armenia"],
    ["031", "AZ", "Azerbaijan"],
    ["048", "BH", "Bahrain"],
    ["196", "CY", "Cyprus"],
    ["268", "GE", "Georgia"],
    ["368", "IQ", "Iraq"],
    ["376", "IL", "Israel"],
    ["400", "JO", "Jordan"],
    ["414", "KW", "Kuwait"],
    ["422", "LB", "Lebanon"],
    ["512", "OM", "Oman"],
    ["275", "PS", "Palestine"],
    ["634", "QA", "Qatar"],
    ["682", "SA", "Saudi Arabia"],
    ["760", "SY", "Syria"],
    ["792", "TR", "Turkey"],
    ["784", "AE", "United Arab Emirates"],
    ["887", "YE", "Yemen"],
  ],
  "central-asia": [
    ["398", "KZ", "Kazakhstan"],
    ["417", "KG", "Kyrgyzstan"],
    ["762", "TJ", "Tajikistan"],
    ["795", "TM", "Turkmenistan"],
    ["860", "UZ", "Uzbekistan"],
  ],
  "southern-asia": [
    ["004", "AF", "Afghanistan"],
    ["050", "BD", "Bangladesh"],
    ["064", "BT", "Bhutan"],
    ["356", "IN", "India"],
    ["364", "IR", "Iran"],
    ["462", "MV", "Maldives"],
    ["524", "NP", "Nepal"],
    ["586", "PK", "Pakistan"],
    ["144", "LK", "Sri Lanka"],
  ],
  "eastern-asia": [
    ["156", "CN", "China"],
    ["392", "JP", "Japan"],
    ["496", "MN", "Mongolia"],
    ["408", "KP", "North Korea"],
    ["410", "KR", "South Korea"],
    ["158", "TW", "Taiwan"],
  ],
  "south-eastern-asia": [
    ["096", "BN", "Brunei"],
    ["116", "KH", "Cambodia"],
    ["360", "ID", "Indonesia"],
    ["418", "LA", "Laos"],
    ["458", "MY", "Malaysia"],
    ["104", "MM", "Myanmar"],
    ["608", "PH", "Philippines"],
    ["702", "SG", "Singapore"],
    ["764", "TH", "Thailand"],
    ["626", "TL", "Timor-Leste"],
    ["704", "VN", "Vietnam"],
  ],
  "northern-africa": [
    ["012", "DZ", "Algeria"],
    ["818", "EG", "Egypt"],
    ["434", "LY", "Libya"],
    ["504", "MA", "Morocco"],
    ["729", "SD", "Sudan"],
    ["788", "TN", "Tunisia"],
  ],
  "western-africa": [
    ["204", "BJ", "Benin"],
    ["854", "BF", "Burkina Faso"],
    ["132", "CV", "Cabo Verde"],
    ["384", "CI", "Côte d’Ivoire"],
    ["270", "GM", "Gambia"],
    ["288", "GH", "Ghana"],
    ["324", "GN", "Guinea"],
    ["624", "GW", "Guinea-Bissau"],
    ["430", "LR", "Liberia"],
    ["466", "ML", "Mali"],
    ["478", "MR", "Mauritania"],
    ["562", "NE", "Niger"],
    ["566", "NG", "Nigeria"],
    ["686", "SN", "Senegal"],
    ["694", "SL", "Sierra Leone"],
    ["768", "TG", "Togo"],
  ],
  "central-africa": [
    ["024", "AO", "Angola"],
    ["120", "CM", "Cameroon"],
    ["140", "CF", "Central African Republic"],
    ["148", "TD", "Chad"],
    ["178", "CG", "Republic of the Congo"],
    ["180", "CD", "DR Congo"],
    ["226", "GQ", "Equatorial Guinea"],
    ["266", "GA", "Gabon"],
    ["678", "ST", "São Tomé and Príncipe"],
  ],
  "eastern-africa": [
    ["108", "BI", "Burundi"],
    ["174", "KM", "Comoros"],
    ["262", "DJ", "Djibouti"],
    ["232", "ER", "Eritrea"],
    ["231", "ET", "Ethiopia"],
    ["404", "KE", "Kenya"],
    ["450", "MG", "Madagascar"],
    ["454", "MW", "Malawi"],
    ["480", "MU", "Mauritius"],
    ["508", "MZ", "Mozambique"],
    ["646", "RW", "Rwanda"],
    ["690", "SC", "Seychelles"],
    ["706", "SO", "Somalia"],
    ["728", "SS", "South Sudan"],
    ["834", "TZ", "Tanzania"],
    ["800", "UG", "Uganda"],
    ["894", "ZM", "Zambia"],
    ["716", "ZW", "Zimbabwe"],
  ],
  "southern-africa": [
    ["072", "BW", "Botswana"],
    ["748", "SZ", "Eswatini"],
    ["426", "LS", "Lesotho"],
    ["516", "NA", "Namibia"],
    ["710", "ZA", "South Africa"],
  ],
  oceania: [
    ["036", "AU", "Australia"],
    ["242", "FJ", "Fiji"],
    ["296", "KI", "Kiribati"],
    ["584", "MH", "Marshall Islands"],
    ["583", "FM", "Micronesia"],
    ["520", "NR", "Nauru"],
    ["554", "NZ", "New Zealand"],
    ["585", "PW", "Palau"],
    ["598", "PG", "Papua New Guinea"],
    ["882", "WS", "Samoa"],
    ["090", "SB", "Solomon Islands"],
    ["776", "TO", "Tonga"],
    ["798", "TV", "Tuvalu"],
    ["548", "VU", "Vanuatu"],
  ],
};

export const REGION_NAMES: Record<RegionId, string> = {
  "north-central-america": "North & Central America",
  caribbean: "Caribbean",
  "south-america": "South America",
  "northern-europe": "Northern Europe",
  "western-europe": "Western Europe",
  "eastern-europe": "Eastern Europe",
  "southern-europe": "Southern Europe",
  "western-asia": "Western Asia",
  "central-asia": "Central Asia",
  "southern-asia": "Southern Asia",
  "eastern-asia": "Eastern Asia",
  "south-eastern-asia": "South-Eastern Asia",
  "northern-africa": "Northern Africa",
  "western-africa": "Western Africa",
  "central-africa": "Central Africa",
  "eastern-africa": "Eastern Africa",
  "southern-africa": "Southern Africa",
  oceania: "Oceania",
};

export const COUNTRIES: Country[] = (
  Object.entries(ROWS) as [RegionId, Row[]][]
).flatMap(([region, rows]) =>
  rows.map(([id, iso2, name]) => ({ id, iso2, name, region })),
);

export const COUNTRY_BY_ID: ReadonlyMap<string, Country> = new Map(
  COUNTRIES.map((c) => [c.id, c]),
);

// ---------------------------------------------------------------------------
// Play areas
// ---------------------------------------------------------------------------

/** [west, south, east, north] in degrees. East may exceed 180 to cross the antimeridian. */
export type Bounds = [number, number, number, number];

export type Area = {
  slug: string;
  name: string;
  blurb: string;
  group: GroupId;
  regions: RegionId[];
  /** Map window. `null` means the whole world. */
  bounds: Bounds | null;
  /** Marks areas that combine every region of their group. */
  combined?: boolean;
};

export const GROUPS: { id: GroupId; name: string }[] = [
  { id: "north-america", name: "North America" },
  { id: "south-america", name: "South America" },
  { id: "europe", name: "Europe" },
  { id: "asia", name: "Asia" },
  { id: "africa", name: "Africa" },
  { id: "oceania", name: "Oceania" },
  { id: "world", name: "Everything" },
];

const ALL_REGIONS = Object.keys(ROWS) as RegionId[];

export const AREAS: Area[] = [
  {
    slug: "north-central-america",
    name: "North & Central America",
    blurb: "The mainland, from the Arctic down to Panama.",
    group: "north-america",
    regions: ["north-central-america"],
    bounds: [-150, 7, -62, 70],
  },
  {
    slug: "caribbean",
    name: "Caribbean",
    blurb: "The island nations of the Caribbean Sea.",
    group: "north-america",
    regions: ["caribbean"],
    bounds: [-85.5, 9.5, -58.5, 27.5],
  },
  {
    slug: "north-america",
    name: "All of North America",
    blurb: "Mainland and islands together.",
    group: "north-america",
    regions: ["north-central-america", "caribbean"],
    bounds: [-150, 7, -58, 70],
    combined: true,
  },
  {
    slug: "south-america",
    name: "South America",
    blurb: "Twelve countries from the Caribbean coast to Cape Horn.",
    group: "south-america",
    regions: ["south-america"],
    bounds: [-82, -56, -34, 13],
  },
  {
    slug: "northern-europe",
    name: "Northern Europe",
    blurb: "The Nordics, the Baltics and the British Isles.",
    group: "europe",
    regions: ["northern-europe"],
    bounds: [-25, 49.5, 32, 71.5],
  },
  {
    slug: "western-europe",
    name: "Western Europe",
    blurb: "France, Germany and their neighbours.",
    group: "europe",
    regions: ["western-europe"],
    bounds: [-5.5, 42, 17.5, 55.2],
  },
  {
    slug: "eastern-europe",
    name: "Eastern Europe",
    blurb: "From Poland across to Russia.",
    group: "europe",
    regions: ["eastern-europe"],
    bounds: [12, 41, 62, 68],
  },
  {
    slug: "southern-europe",
    name: "Southern Europe",
    blurb: "Iberia, Italy, the Balkans and the microstates.",
    group: "europe",
    regions: ["southern-europe"],
    bounds: [-10, 34.5, 29.5, 47.5],
  },
  {
    slug: "europe",
    name: "All of Europe",
    blurb: "Every European country on one map.",
    group: "europe",
    regions: [
      "northern-europe",
      "western-europe",
      "eastern-europe",
      "southern-europe",
    ],
    bounds: [-25, 34, 58, 71.5],
    combined: true,
  },
  {
    slug: "western-asia",
    name: "Western Asia",
    blurb: "The Middle East and the Caucasus.",
    group: "asia",
    regions: ["western-asia"],
    bounds: [25, 12, 63, 43.5],
  },
  {
    slug: "central-asia",
    name: "Central Asia",
    blurb: "The five “stans” between the Caspian and China.",
    group: "asia",
    regions: ["central-asia"],
    bounds: [46, 35, 88, 56],
  },
  {
    slug: "southern-asia",
    name: "Southern Asia",
    blurb: "From Iran to Bangladesh, down to the Maldives.",
    group: "asia",
    regions: ["southern-asia"],
    bounds: [44, -1.5, 98, 39],
  },
  {
    slug: "eastern-asia",
    name: "Eastern Asia",
    blurb: "China, Japan, the Koreas, Mongolia and Taiwan.",
    group: "asia",
    regions: ["eastern-asia"],
    bounds: [73, 17, 146, 54],
  },
  {
    slug: "south-eastern-asia",
    name: "South-Eastern Asia",
    blurb: "Mainland Indochina and the great archipelagos.",
    group: "asia",
    regions: ["south-eastern-asia"],
    bounds: [92, -11.5, 142, 29],
  },
  {
    slug: "asia",
    name: "All of Asia",
    blurb: "Every Asian country on one map.",
    group: "asia",
    regions: [
      "western-asia",
      "central-asia",
      "southern-asia",
      "eastern-asia",
      "south-eastern-asia",
    ],
    bounds: [26, -11, 146, 56],
    combined: true,
  },
  {
    slug: "northern-africa",
    name: "Northern Africa",
    blurb: "The Mediterranean coast and the Sahara.",
    group: "africa",
    regions: ["northern-africa"],
    bounds: [-17.5, 8, 39, 38],
  },
  {
    slug: "western-africa",
    name: "Western Africa",
    blurb: "Sixteen countries around the Gulf of Guinea and the Sahel.",
    group: "africa",
    regions: ["western-africa"],
    bounds: [-26, 3.5, 16.5, 28],
  },
  {
    slug: "central-africa",
    name: "Central Africa",
    blurb: "The Congo basin and its neighbours.",
    group: "africa",
    regions: ["central-africa"],
    bounds: [5, -18.5, 32, 24],
  },
  {
    slug: "eastern-africa",
    name: "Eastern Africa",
    blurb: "The Horn, the Great Lakes and the Indian Ocean islands.",
    group: "africa",
    regions: ["eastern-africa"],
    bounds: [21, -27, 64, 19],
  },
  {
    slug: "southern-africa",
    name: "Southern Africa",
    blurb: "Five countries at the tip of the continent.",
    group: "africa",
    regions: ["southern-africa"],
    bounds: [11, -35.5, 33.5, -16.5],
  },
  {
    slug: "africa",
    name: "All of Africa",
    blurb: "All 54 African countries on one map.",
    group: "africa",
    regions: [
      "northern-africa",
      "western-africa",
      "central-africa",
      "eastern-africa",
      "southern-africa",
    ],
    bounds: [-26, -35.5, 64, 38],
    combined: true,
  },
  {
    slug: "oceania",
    name: "Oceania",
    blurb: "Australia, New Zealand and the Pacific island nations.",
    group: "oceania",
    regions: ["oceania"],
    bounds: [112, -48, 212, 21],
  },
  {
    slug: "world",
    name: "The World",
    blurb: "Every country on one sheet.",
    group: "world",
    regions: ALL_REGIONS,
    bounds: null,
    combined: true,
  },
];

export const AREA_BY_SLUG: ReadonlyMap<string, Area> = new Map(
  AREAS.map((a) => [a.slug, a]),
);

export function countriesOf(area: Area): Country[] {
  const regions = new Set(area.regions);
  return COUNTRIES.filter((c) => regions.has(c.region));
}

/** Friendlier names for the non-sovereign territories people are likely to click. */
export const TERRITORY_NAMES: Record<string, string> = {
  "W. Sahara": "Western Sahara",
  "Fr. Polynesia": "French Polynesia",
  "Falkland Is.": "Falkland Islands",
  "Faeroe Is.": "Faroe Islands",
  "Cayman Is.": "Cayman Islands",
  "Cook Is.": "Cook Islands",
  "Turks and Caicos Is.": "Turks and Caicos Islands",
  "British Virgin Is.": "British Virgin Islands",
  "U.S. Virgin Is.": "U.S. Virgin Islands",
  "N. Mariana Is.": "Northern Mariana Islands",
  "Wallis and Futuna Is.": "Wallis and Futuna",
  "St-Martin": "Saint-Martin",
  "St-Barthélemy": "Saint-Barthélemy",
  "St. Pierre and Miquelon": "Saint-Pierre and Miquelon",
  "Fr. S. Antarctic Lands": "French Southern Lands",
  "S. Geo. and the Is.": "South Georgia",
  "Br. Indian Ocean Ter.": "British Indian Ocean Territory",
  "Pitcairn Is.": "Pitcairn Islands",
  "Heard I. and McDonald Is.": "Heard and McDonald Islands",
  "Siachen Glacier": "Siachen Glacier (disputed)",
};
