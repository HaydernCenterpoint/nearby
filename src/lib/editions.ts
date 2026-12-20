export const EDITIONS = [
  { id: 'world', name: 'Normal', code: 'EN', lang: 'en', locale: 'en-GB', place: 'English · Worldwide', zone: 'UTC', swatch: ['#244657','#699390','#d39473'], titles: ['Coastal harbor dawn', 'Golden viaduct', 'Moonlit bay'] },
  { id: 'uk', name: 'English (UK)', code: 'UK', lang: 'en-GB', locale: 'en-GB', place: 'London · United Kingdom', zone: 'Europe/London', swatch: ['#164f40','#8d5940','#a5af96'], titles: ['Tower Bridge & Westminster', 'Thames at sunset', 'London by night'] },
  {
    id: 'ua', name: 'Українська', code: 'UA', lang: 'uk-UA', locale: 'uk-UA', place: 'Україна · Ukraine', zone: 'Europe/Kyiv',
    swatch: ['#164a72','#d8a746','#7b8b69'],
    titles: ['Київ над Дніпром', 'Золоті бані ввечері', 'Нічний Дніпро'],
    scenes: [
      { id: 'dawn', title: 'Київ над Дніпром', zone: 'Europe/Kyiv' },
      { id: 'sunset', title: 'Золоті бані ввечері', zone: 'Europe/Kyiv' },
      { id: 'night', title: 'Нічний Дніпро', zone: 'Europe/Kyiv' },
      { id: 'golden', title: 'Світанок над Лаврою', zone: 'Europe/Kyiv' },
    ],
  },
  { id: 'fr', name: 'Français', code: 'FR', lang: 'fr-FR', locale: 'fr-FR', place: 'France · Paris', zone: 'Europe/Paris', swatch: ['#34455d','#b58376','#dec5ac'], titles: ['Paris, la Seine', 'Soir sur la tour Eiffel', 'Paris au clair de lune'] },
  { id: 'de', name: 'Deutsch', code: 'DE', lang: 'de-DE', locale: 'de-DE', place: 'Deutschland · Germany', zone: 'Europe/Berlin', swatch: ['#133f44','#725e47','#bea37c'], titles: ['Schloss Neuschwanstein', 'Abend im Allgäu', 'Bayerische Alpen bei Nacht'] },
  { id: 'es', name: 'Español', code: 'ES', lang: 'es-ES', locale: 'es-ES', place: 'España · Spain', zone: 'Europe/Madrid', swatch: ['#894f37','#bf9464','#696d49'], titles: ['Olivos de Andalucía', 'Tarde andaluza', 'Luz de luna'] },
  { id: 'us', name: 'English (US)', code: 'US', lang: 'en-US', locale: 'en-US', place: 'United States · Southwest', zone: 'America/Phoenix', swatch: ['#23386c','#9f4e38','#c59466'], titles: ['Monument Valley', 'Red rock sunset', 'Desert moon'] },
  { id: 'vn', name: 'Tiếng Việt', code: 'VN', lang: 'vi-VN', locale: 'vi-VN', place: 'Việt Nam · Vietnam', zone: 'Asia/Ho_Chi_Minh', swatch: ['#006353','#aa7565','#ddd2a1'], titles: ['Vịnh Hạ Long', 'Buồm chiều', 'Trăng non'] },
  { id: 'in', name: 'हिन्दी', code: 'IN', lang: 'hi-IN', locale: 'hi-IN', place: 'भारत · India', zone: 'Asia/Kolkata', swatch: ['#583745','#bd7864','#c59c67'], titles: ['ताज महल, आगरा', 'सुनहरी शाम', 'चाँदनी रात'] },
  { id: 'th', name: 'ไทย', code: 'TH', lang: 'th-TH', locale: 'th-TH', place: 'ประเทศไทย · Thailand', zone: 'Asia/Bangkok', swatch: ['#394642','#8f6738','#cbb176'], titles: ['เชียงใหม่', 'แสงยามเย็น', 'คืนโคมลอย'] },
] as const;

export type Edition = (typeof EDITIONS)[number]['id'];
export type Scene = { id: string; title: string; zone: string };

export function editionInfo(id: Edition) {
  return EDITIONS.find(item => item.id === id)!;
}

export function editionScenes(id: Edition): Scene[] {
  const info = editionInfo(id);
  if ('scenes' in info) return [...info.scenes];
  const { titles, zone } = info;
  return titles.map((title, index) => ({ id: ['dawn', 'sunset', 'night'][index], title, zone }));
}

export function editionForBrowser(languages: readonly string[], timeZone = ''): Edition {
  const english: Edition = /^Europe\/(London|Belfast)$/.test(timeZone) ? 'uk' : timeZone.startsWith('America/') ? 'us' : 'world';
  for (const tag of languages) {
    const [language, region = ''] = tag.toLowerCase().split('-');
    if (language === 'en') return region === 'gb' ? 'uk' : region === 'us' ? 'us' : english;
    const match = EDITIONS.find((item) => item.lang.split('-')[0] === language && !['world', 'uk', 'us'].includes(item.id));
    if (match) return match.id;
  }
  return 'world';
}
