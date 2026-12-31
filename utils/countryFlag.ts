// Country / city detection for result cards. Flags are served from public/images/flags (320px PNGs
// from flagcdn.com) so they pass the site's CSP and export to PNG without cross-origin problems.

export const DEFAULT_COUNTRY = 'pk';

/** [ISO-2 code, display name, extra words that identify the country in a team name or city]. */
const COUNTRY_DATA: Array<[string, string, string[]?]> = [
  ['pk', 'Pakistan', ['pak']],
  ['tr', 'Türkiye', ['turkey', 'istanbul', 'ankara', 'spor kulubu']],
  ['ir', 'Iran', ['tehran']],
  ['sa', 'Saudi Arabia', ['saudi', 'ksa', 'riyadh', 'jeddah', 'dammam', 'jubail']],
  ['iq', 'Iraq', ['baghdad']],
  ['ma', 'Morocco', ['casablanca']],
  ['ca', 'Canada', ['toronto']],
  ['cn', 'China', ['beijing']],
  ['au', 'Australia', ['sydney', 'melbourne']],
  ['nz', 'New Zealand', ['auckland']],
  ['ph', 'Philippines', ['philippine', 'manila']],
  ['jp', 'Japan', ['tokyo']],
  ['us', 'United States', ['usa', 'united states of america', 'america', 'new york', 'new jersey']],
  ['gb', 'United Kingdom', ['uk', 'great britain', 'england', 'scotland', 'wales', 'london']],
  ['ae', 'United Arab Emirates', ['uae', 'emirates', 'dubai', 'abu dhabi', 'sharjah']],
  ['co', 'Colombia', ['bogota']],
  ['sn', 'Senegal', ['dakar']],
  ['pt', 'Portugal', ['lisbon']],
  ['ru', 'Russia', ['russian federation', 'moscow']],
  ['sy', 'Syria', ['damascus']],
  ['kr', 'South Korea', ['korea', 'republic of korea', 'seoul']],
  ['bd', 'Bangladesh', ['dhaka']],
  ['my', 'Malaysia', ['kuala lumpur']],
  ['np', 'Nepal', ['kathmandu']],
  ['ly', 'Libya', ['tripoli']],
  ['gr', 'Greece', ['athens']],
  ['se', 'Sweden', ['stockholm']],
  ['mx', 'Mexico'],
  ['zw', 'Zimbabwe', ['harare']],
  ['af', 'Afghanistan', ['kabul']],
  ['in', 'India', ['delhi', 'mumbai']],
  ['lk', 'Sri Lanka', ['colombo']],
  ['id', 'Indonesia', ['jakarta']],
  ['th', 'Thailand', ['bangkok']],
  ['vn', 'Vietnam'],
  ['sg', 'Singapore'],
  ['kw', 'Kuwait'],
  ['qa', 'Qatar', ['doha']],
  ['bh', 'Bahrain'],
  ['om', 'Oman', ['muscat']],
  ['ye', 'Yemen'],
  ['jo', 'Jordan', ['amman']],
  ['lb', 'Lebanon', ['beirut']],
  ['ps', 'Palestine'],
  ['eg', 'Egypt', ['cairo']],
  ['dz', 'Algeria'],
  ['tn', 'Tunisia'],
  ['ng', 'Nigeria', ['lagos']],
  ['ke', 'Kenya', ['nairobi']],
  ['gh', 'Ghana'],
  ['za', 'South Africa'],
  ['et', 'Ethiopia'],
  ['sd', 'Sudan'],
  ['fr', 'France', ['paris']],
  ['de', 'Germany', ['berlin']],
  ['es', 'Spain', ['madrid', 'barcelona']],
  ['it', 'Italy', ['rome', 'milan']],
  ['nl', 'Netherlands', ['holland', 'amsterdam']],
  ['be', 'Belgium', ['brussels']],
  ['ch', 'Switzerland'],
  ['at', 'Austria', ['vienna']],
  ['pl', 'Poland'],
  ['ua', 'Ukraine'],
  ['ro', 'Romania'],
  ['bg', 'Bulgaria'],
  ['hr', 'Croatia'],
  ['rs', 'Serbia'],
  ['no', 'Norway', ['oslo']],
  ['dk', 'Denmark', ['copenhagen']],
  ['fi', 'Finland', ['helsinki']],
  ['ie', 'Ireland', ['dublin']],
  ['br', 'Brazil', ['brasil']],
  ['ar', 'Argentina'],
  ['cl', 'Chile'],
  ['pe', 'Peru'],
  ['ec', 'Ecuador'],
  ['ve', 'Venezuela'],
  ['uz', 'Uzbekistan', ['tashkent']],
  ['kz', 'Kazakhstan'],
  ['kg', 'Kyrgyzstan'],
  ['tj', 'Tajikistan'],
  ['tm', 'Turkmenistan'],
  ['az', 'Azerbaijan', ['baku']],
  ['ge', 'Georgia'],
  ['hk', 'Hong Kong'],
  ['tw', 'Taiwan', ['chinese taipei']],
  ['mv', 'Maldives'],
  ['bt', 'Bhutan'],
  ['mm', 'Myanmar'],
  ['kh', 'Cambodia'],
];

/** Pakistani cities, with the spellings seen in registered team names. First match wins. */
const PK_CITIES: Array<[string, string[]?]> = [
  ['Karachi'],
  ['Lahore'],
  ['Islamabad'],
  ['Rawalpindi', ['pindi']],
  ['Faisalabad'],
  ['Multan'],
  ['Peshawar'],
  ['Quetta'],
  ['Gujranwala'],
  ['Kabirwala', ['kbw']],
  ['Mian Channu', ['mianchannu', 'mian channun']],
  ['Mianwali', ['minawali']],
  ['Sargodha', ['sarghoda']],
  ['Sialkot'],
  ['Bahawalpur'],
  ['Bahawalnagar'],
  ['Hyderabad'],
  ['Sukkur'],
  ['Larkana'],
  ['Nawabshah'],
  ['Mirpur Khas'],
  ['Mirpur'],
  ['Muzaffarabad'],
  ['Muzaffargarh'],
  ['Gujrat'],
  ['Kasur', ['kasoor', 'qasoor', 'qasur']],
  ['Mandi Bahauddin'],
  ['Khushab'],
  ['Burewala'],
  ['Mailsi'],
  ['Vehari'],
  ['Khanewal'],
  ['Sahiwal'],
  ['Okara'],
  ['Pakpattan'],
  ['Bhakkar'],
  ['Layyah'],
  ['Lodhran'],
  ['Jhang'],
  ['Chiniot'],
  ['Toba Tek Singh'],
  ['Sheikhupura'],
  ['Hafizabad'],
  ['Jhelum'],
  ['Chakwal'],
  ['Attock'],
  ['Kamra'],
  ['Wah Cantt', ['wah']],
  ['Taxila'],
  ['Murree'],
  ['Dera Ghazi Khan', ['dg khan', 'd g khan']],
  ['Dera Ismail Khan', ['di khan', 'd i khan']],
  ['Rahim Yar Khan'],
  ['Swat', ['mingora']],
  ['Mardan'],
  ['Abbottabad'],
  ['Mansehra'],
  ['Haripur'],
  ['Nowshera'],
  ['Swabi'],
  ['Kohat'],
  ['Bannu'],
  ['Gilgit'],
  ['Skardu'],
  ['Hunza'],
  ['Gwadar'],
  ['Sanawan'],
  ['Chashma'],
];

export const COUNTRIES = COUNTRY_DATA.map(([code, name]) => ({ code, name })).sort((a, b) =>
  a.code === DEFAULT_COUNTRY ? -1 : b.code === DEFAULT_COUNTRY ? 1 : a.name.localeCompare(b.name)
);

const COUNTRY_NAMES = new Map(COUNTRY_DATA.map(([code, name]) => [code, name]));

/** Lower case, no accents, single spaces, padded so whole words can be found with includes(). */
const normalize = (value: unknown): string =>
  ` ${String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()} `;

const hasWord = (haystack: string, word: string) => haystack.includes(normalize(word));

const findCity = (text: string) =>
  PK_CITIES.find(([name, spellings = []]) => [name, ...spellings].some((w) => hasWord(text, w)))?.[0];

/** The usual spelling of a city written on its own ("Qasoor" -> "Kasur"); any other text is only trimmed. */
export const canonicalCity = (value: unknown): string => {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  const known = PK_CITIES.find(([name, spellings = []]) => [name, ...spellings].some((w) => normalize(w) === normalize(text)));
  return known?.[0] ?? text;
};

const findCountry = (text: string) =>
  COUNTRY_DATA.find(([, name, words = []]) => [name, ...words].some((w) => hasWord(text, w)))?.[0];

export interface CountrySource {
  country?: unknown;
  city?: unknown;
  team?: unknown;
}

export const countryName = (code: string): string => COUNTRY_NAMES.get(code) || '';

/** A code that has a flag file, else Pakistan. */
export const safeCountryCode = (code: unknown): string => {
  const value = String(code ?? '').trim().toLowerCase();
  return COUNTRY_NAMES.has(value) ? value : DEFAULT_COUNTRY;
};

/**
 * Country of an entry: the registration's country field, then a Pakistani city or a country named in
 * the city, then in the team name. `matched` is false when nothing was found and Pakistan is assumed.
 */
export const detectCountry = ({ country, city, team }: CountrySource): { code: string; matched: boolean } => {
  const field = normalize(country);
  const fieldCode = COUNTRY_NAMES.has(field.trim()) ? field.trim() : findCountry(field);
  if (fieldCode) return { code: fieldCode, matched: true };

  for (const text of [normalize(city), normalize(team)]) {
    if (findCity(text)) return { code: DEFAULT_COUNTRY, matched: true };
    const code = findCountry(text);
    if (code) return { code, matched: true };
  }
  return { code: DEFAULT_COUNTRY, matched: false };
};

/** City to show for a team: a Pakistani city in its name, else the foreign country it names, else ''. */
export const detectCity = (source: CountrySource): string => {
  const explicit = String(source.city ?? '').trim();
  if (explicit) return explicit;
  const inTeam = findCity(normalize(source.team));
  if (inTeam) return inTeam;
  const { code } = detectCountry(source);
  return code === DEFAULT_COUNTRY ? '' : countryName(code);
};

export const flagUrl = (code: unknown): string => `/images/flags/${safeCountryCode(code)}.png`;
