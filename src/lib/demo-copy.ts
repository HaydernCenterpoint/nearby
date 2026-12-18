export const DEMO_LANGUAGES = ["en", "de", "fr", "es", "vi", "hi", "th", "uk"] as const;
export type DemoLanguage = (typeof DEMO_LANGUAGES)[number];

export type DemoStrings = {
  preview: string;
  disclaimer: string;
  local: string;
  know: string;
  path: string;
  story: string;
  find: string;
  directions: string;
  ready: string;
  call: string;
  listing: string;
  back: string;
  footer: string;
};

export const DEMO_LANGUAGE_NAMES: Record<DemoLanguage, string> = {
  en: "English",
  de: "Deutsch",
  fr: "Français",
  es: "Español",
  vi: "Tiếng Việt",
  hi: "हिन्दी",
  th: "ไทย",
  uk: "Українська",
};

export const DEMO_LANGUAGE_PROMPT_NAMES: Record<DemoLanguage, string> = {
  en: "English",
  de: "German",
  fr: "French",
  es: "Spanish",
  vi: "Vietnamese",
  hi: "Hindi",
  th: "Thai",
  uk: "Ukrainian",
};

const strings: Record<DemoLanguage, DemoStrings> = {
  en: {
    preview: "preview",
    disclaimer: "Independent website concept · Not an official site",
    local: "Local business",
    know: "What to know",
    path: "A simpler path for customers.",
    story: "The local story",
    find: "Find us on the map",
    directions: "Open directions",
    ready: "Ready when you are.",
    call: "Call {phone}",
    listing: "Visit the listing",
    back: "Back to Nearby",
    footer: "A speculative concept created with Nearby · Details should be confirmed with the business.",
  },
  de: {
    preview: "Vorschau",
    disclaimer: "Unabhängiges Website-Konzept · Keine offizielle Seite",
    local: "Lokaler Betrieb",
    know: "Wissenswertes",
    path: "Einfacher für Kunden.",
    story: "Die Geschichte vor Ort",
    find: "Auf der Karte finden",
    directions: "Route öffnen",
    ready: "Jederzeit bereit.",
    call: "{phone} anrufen",
    listing: "Eintrag ansehen",
    back: "Zurück zu Nearby",
    footer: "Ein spekulatives Konzept, erstellt mit Nearby · Angaben bitte mit dem Betrieb abklären.",
  },
  fr: {
    preview: "aperçu",
    disclaimer: "Concept de site indépendant · Ce n’est pas un site officiel",
    local: "Commerce local",
    know: "À savoir",
    path: "Plus simple pour les clients.",
    story: "L’histoire locale",
    find: "Nous trouver sur la carte",
    directions: "Itinéraire",
    ready: "Prêt quand vous l’êtes.",
    call: "Appeler le {phone}",
    listing: "Voir la fiche",
    back: "Retour sur Nearby",
    footer: "Concept spéculatif créé avec Nearby · À confirmer avec le commerce.",
  },
  es: {
    preview: "vista previa",
    disclaimer: "Concepto de sitio independiente · No es un sitio oficial",
    local: "Negocio local",
    know: "Lo que hay que saber",
    path: "Más fácil para los clientes.",
    story: "La historia local",
    find: "Encuéntranos en el mapa",
    directions: "Cómo llegar",
    ready: "Listo cuando quieras.",
    call: "Llamar al {phone}",
    listing: "Ver la ficha",
    back: "Volver a Nearby",
    footer: "Concepto especulativo creado con Nearby · Confirma los datos con el negocio.",
  },
  vi: {
    preview: "xem trước",
    disclaimer: "Ý tưởng website độc lập · Không phải trang chính thức",
    local: "Doanh nghiệp địa phương",
    know: "Điều cần biết",
    path: "Đơn giản hơn cho khách hàng.",
    story: "Câu chuyện địa phương",
    find: "Tìm chúng tôi trên bản đồ",
    directions: "Mở chỉ đường",
    ready: "Sẵn sàng khi bạn cần.",
    call: "Gọi {phone}",
    listing: "Xem thông tin",
    back: "Quay lại Nearby",
    footer: "Ý tưởng mang tính phỏng đoán, tạo bằng Nearby · Vui lòng xác nhận thông tin với doanh nghiệp.",
  },
  hi: {
    preview: "पूर्वावलोकन",
    disclaimer: "स्वतंत्र वेबसाइट कॉन्सेप्ट · यह आधिकारिक साइट नहीं है",
    local: "स्थानीय व्यवसाय",
    know: "जानने योग्य बातें",
    path: "ग्राहकों के लिए आसान।",
    story: "स्थानीय कहानी",
    find: "नक्शे पर हमें ढूँढ़ें",
    directions: "रास्ता खोलें",
    ready: "जब आप तैयार हों।",
    call: "{phone} पर कॉल करें",
    listing: "लिस्टिंग देखें",
    back: "Nearby पर वापस जाएँ",
    footer: "Nearby से बनाया गया एक अनुमानित कॉन्सेप्ट · विवरण व्यवसाय से पुष्टि करें।",
  },
  th: {
    preview: "ตัวอย่าง",
    disclaimer: "แนวคิดเว็บไซต์อิสระ · ไม่ใช่เว็บไซต์ทางการ",
    local: "ธุรกิจในท้องถิ่น",
    know: "สิ่งที่ควรรู้",
    path: "ง่ายขึ้นสำหรับลูกค้า",
    story: "เรื่องราวในท้องถิ่น",
    find: "ค้นหาเราบนแผนที่",
    directions: "เปิดเส้นทาง",
    ready: "พร้อมเมื่อคุณต้องการ",
    call: "โทร {phone}",
    listing: "ดูข้อมูลธุรกิจ",
    back: "กลับไปที่ Nearby",
    footer: "แนวคิดเชิงสมมติฐานที่สร้างด้วย Nearby · โปรดยืนยันข้อมูลกับทางธุรกิจ",
  },
  uk: {
    preview: "перегляд",
    disclaimer: "Незалежна концепція сайту · Це не офіційний сайт",
    local: "Місцевий бізнес",
    know: "Що варто знати",
    path: "Простіше для клієнтів.",
    story: "Місцева історія",
    find: "Знайдіть нас на карті",
    directions: "Відкрити маршрут",
    ready: "Готово, коли ви готові.",
    call: "Зателефонувати: {phone}",
    listing: "Переглянути сторінку",
    back: "Назад до Nearby",
    footer: "Гіпотетична концепція, створена за допомогою Nearby · Уточнюйте деталі у бізнесу.",
  },
};

export function isDemoLanguage(value: unknown): value is DemoLanguage {
  return typeof value === "string" && (DEMO_LANGUAGES as readonly string[]).includes(value);
}

export function demoLanguage(language: unknown): DemoLanguage {
  return isDemoLanguage(language) ? language : "en";
}

export function demoCopy(language: unknown): DemoStrings {
  return strings[demoLanguage(language)];
}

export function editionLanguage(edition: string): DemoLanguage {
  if (edition === "world" || edition === "uk" || edition === "us") return "en";
  return edition === "vn" ? "vi" : edition === "in" ? "hi" : edition === "ua" ? "uk" : isDemoLanguage(edition) ? edition : "en";
}
