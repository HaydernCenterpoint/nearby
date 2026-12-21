"use client";

import Link from "next/link";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import {
  ArrowRight, Browser, Check, Globe, GlobeX, MagnifyingGlass, PaperPlaneTilt, Sparkle,
  type Icon,
} from "@phosphor-icons/react";
import { EDITIONS, type Edition } from "@/lib/editions";
import { AtlasScene } from "./atlas-scene";
import { SceneArtwork } from "./landscapes";
import { PitchArtwork } from "./pitch-artwork";
import { EditionFlag, useEdition } from "./edition";

type Step = { title: string; body: string };
type Example = { badge: string; icon: Icon; title: string; body: string; chips: [string, string] };
type LandingCopy = {
  tagline: string;
  titleA: string;
  titleB: string;
  lede: string;
  stepsTitle: string;
  stepsLede: string;
  steps: [Step, Step, Step];
  pitchTitle: string;
  pitchLede: string;
  examples: [Example, Example];
  passportTitle: string;
  passportLede: string;
  endTitle: string;
  endLede: string;
  footerTagline: string;
  ticker: string[];
};

const stepIcons: Icon[] = [MagnifyingGlass, Browser, PaperPlaneTilt];
const copy: Record<Edition, LandingCopy> = {
  fr: {
    tagline: "Création web pour les commerces locaux", titleA: "Votre prochain client", titleB: "est tout près.",
    lede: "Repérez les commerces de votre quartier, examinez leur site et proposez une amélioration utile à leurs clients.",
    stepsTitle: "De la carte à la proposition", stepsLede: "Partez d’un besoin concret.",
    steps: [
      {title:"Trouvez un commerce", body:"Cherchez une ville, utilisez votre position ou explorez la carte. Vérifiez si un site est indiqué."},
      {title:"Créez une démo avec l’IA", body:"Ajoutez votre observation. OpenAI propose une page d’accueil adaptée à ce commerce."},
      {title:"Contactez le propriétaire", body:"Ouvrez la démo, personnalisez le message et envoyez le lien depuis votre messagerie."},
    ],
    pitchTitle:"Que recherchent les clients ?", pitchLede:"Deux exemples pour engager la conversation.",
    examples:[
      {badge:"Site indiqué", icon:Globe, title:"Réserver en un geste", body:"Si l’agenda du salon est difficile à trouver, montrez comment y accéder en un geste.", chips:["Réservation","Tarifs clairs"]},
      {badge:"Aucun site indiqué", icon:GlobeX, title:"La carte du café sur mobile", body:"Vérifiez si le café a déjà un site. Sinon, proposez une page avec la carte, les horaires et l’itinéraire.", chips:["Menu","Accès"]},
    ],
    passportTitle:"Choisissez votre paysage", passportLede:"Changez de langue et de décor sans perdre votre recherche.",
    endTitle:"Commencez dans votre quartier.", endLede:"Découvrez les commerces que vous pourriez aider.", footerTagline:"Commerces locaux, idées nouvelles.",
    ticker:["Paris","Bordeaux","Lyon","Nice","Marseille","Lille"],
  },
  es: {
    tagline: "Diseño web para negocios locales", titleA: "Tu próximo cliente", titleB: "está cerca.",
    lede: "Descubre negocios locales, revisa sus sitios web y propón una página que ayude a sus clientes.",
    stepsTitle: "Del mapa a la propuesta", stepsLede: "Empieza por una necesidad concreta.",
    steps: [
      {title:"Encuentra un negocio", body:"Busca una ciudad, usa tu ubicación o explora el mapa. Comprueba si hay una web en la ficha."},
      {title:"Crea una demo con IA", body:"Añade tu observación. OpenAI propone una página de inicio adaptada al negocio."},
      {title:"Contacta al propietario", body:"Abre la demo, personaliza el mensaje y envía el enlace desde tu correo."},
    ],
    pitchTitle: "¿Qué necesitan sus clientes?", pitchLede: "Dos formas de empezar la conversación.",
    examples: [
      {badge:"Con sitio web", icon:Globe, title:"Reservas sencillas", body:"Si cuesta encontrar el calendario de la peluquería, muestra cómo llegar en un toque.", chips:["Reservas","Precios claros"]},
      {badge:"Sin web en la ficha", icon:GlobeX, title:"La carta en el móvil", body:"Comprueba si la cafetería tiene web. Si no, propón una página con carta, horario y ubicación.", chips:["Carta","Cómo llegar"]},
    ],
    passportTitle:"Elige tu paisaje", passportLede:"Cambia el idioma y la ilustración sin perder tu búsqueda.",
    endTitle:"Empieza en tu barrio.", endLede:"Encuentra negocios a los que puedas ayudar.", footerTagline:"Negocios locales, nuevas ideas.",
    ticker:["Madrid","Sevilla","Granada","Valencia","Bilbao","Barcelona"],
  },
  vn: {
    tagline:"Thiết kế web cho doanh nghiệp địa phương", titleA:"Khách hàng mới", titleB:"ở gần bạn.",
    lede:"Khám phá các cửa hàng, xem trang web của họ và đề xuất cách giúp khách hàng dễ tìm thông tin hơn.",
    stepsTitle:"Từ bản đồ đến đề xuất", stepsLede:"Bắt đầu bằng một nhu cầu cụ thể.",
    steps:[
      {title:"Tìm doanh nghiệp", body:"Tìm thành phố, dùng vị trí của bạn hoặc khám phá bản đồ. Kiểm tra xem có trang web chưa."},
      {title:"Tạo bản demo bằng AI", body:"Thêm nhận xét của bạn. OpenAI đề xuất trang chủ phù hợp với doanh nghiệp."},
      {title:"Liên hệ chủ doanh nghiệp", body:"Mở bản demo, cá nhân hóa lời nhắn và gửi liên kết bằng ứng dụng email."},
    ],
    pitchTitle:"Khách hàng cần gì?", pitchLede:"Hai ví dụ để bắt đầu cuộc trò chuyện.",
    examples:[
      {badge:"Có trang web", icon:Globe, title:"Đặt lịch dễ dàng", body:"Nếu khó tìm lịch của tiệm tóc, hãy đề xuất cách đặt chỉ với một lần chạm.", chips:["Đặt lịch","Bảng giá"]},
      {badge:"Chưa ghi trang web", icon:GlobeX, title:"Thực đơn trong tầm tay", body:"Kiểm tra xem quán cà phê đã có trang web chưa. Nếu chưa, hãy phác thảo thực đơn, giờ mở cửa và chỉ đường.", chips:["Thực đơn","Chỉ đường"]},
    ],
    passportTitle:"Chọn phong cảnh", passportLede:"Đổi ngôn ngữ và phong cảnh mà vẫn giữ nguyên tìm kiếm.",
    endTitle:"Bắt đầu từ khu phố của bạn.", endLede:"Tìm những cửa hàng bạn có thể hỗ trợ.", footerTagline:"Cửa hàng địa phương, ý tưởng mới.",
    ticker:["Hà Nội","Đà Nẵng","Hội An","Huế","Đà Lạt","Sài Gòn"],
  },
  in: {
    tagline:"स्थानीय कारोबार के लिए वेब डिज़ाइन", titleA:"आपका अगला ग्राहक", titleB:"आस-पास ही है।",
    lede:"स्थानीय कारोबार खोजें, उनकी वेबसाइट देखें और ग्राहकों के लिए उसे बेहतर बनाने का सुझाव दें।",
    stepsTitle:"नक्शे से प्रस्ताव तक", stepsLede:"शुरुआत एक छोटी ज़रूरत से करें।",
    steps:[
      {title:"कारोबार खोजें", body:"शहर खोजें, अपनी जगह इस्तेमाल करें या नक्शा देखें। जाँचें कि वेबसाइट दर्ज है या नहीं।"},
      {title:"AI से डेमो बनाएँ", body:"अपनी टिप्पणी जोड़ें। OpenAI इस कारोबार के लिए होमपेज का सुझाव बनाएगा।"},
      {title:"मालिक से संपर्क करें", body:"डेमो खोलें, संदेश अपने हिसाब से बदलें और ईमेल ऐप से लिंक भेजें।"},
    ],
    pitchTitle:"ग्राहकों को क्या चाहिए?", pitchLede:"बात शुरू करने के दो उदाहरण।",
    examples:[
      {badge:"वेबसाइट दर्ज है",icon:Globe,title:"आसान बुकिंग",body:"अगर सैलून का कैलेंडर ढूँढ़ना मुश्किल है, तो एक टैप में बुकिंग का तरीका दिखाएँ।",chips:["बुकिंग","साफ़ कीमतें"]},
      {badge:"वेबसाइट दर्ज नहीं है",icon:GlobeX,title:"मेन्यू तक आसान पहुँच",body:"पहले जाँचें कि कैफ़े की वेबसाइट है या नहीं। फिर मेन्यू, समय और रास्ते वाला पेज सुझाएँ।",chips:["मेन्यू","रास्ता"]},
    ],
    passportTitle:"अपना दृश्य चुनें",passportLede:"खोज को बदले बिना भाषा और दृश्य बदलें।",
    endTitle:"अपने इलाके से शुरू करें।",endLede:"ऐसे कारोबार ढूँढ़ें जिनकी आप मदद कर सकते हैं।",footerTagline:"स्थानीय कारोबार, नए विचार।",
    ticker:["दिल्ली","मुंबई","उदयपुर","जयपुर","पुणे","कोलकाता"],
  },
  th: {
    tagline:"ออกแบบเว็บไซต์สำหรับธุรกิจท้องถิ่น",titleA:"ลูกค้ารายต่อไป",titleB:"อยู่ใกล้คุณ",
    lede:"ค้นหาธุรกิจในท้องถิ่น ดูเว็บไซต์ และเสนอแนวทางที่ช่วยให้ลูกค้าใช้งานได้ง่ายขึ้น",
    stepsTitle:"จากแผนที่สู่ข้อเสนอ",stepsLede:"เริ่มต้นจากสิ่งที่ลูกค้าต้องการ",
    steps:[
      {title:"ค้นหาธุรกิจ",body:"ค้นหาเมือง ใช้ตำแหน่งของคุณ หรือสำรวจแผนที่ แล้วดูว่ามีเว็บไซต์ระบุไว้หรือไม่"},
      {title:"สร้างเดโมด้วย AI",body:"เพิ่มข้อสังเกตของคุณ OpenAI จะเสนอหน้าแรกที่เหมาะกับธุรกิจนี้"},
      {title:"ติดต่อเจ้าของ",body:"เปิดเดโม ปรับข้อความ แล้วส่งลิงก์ผ่านแอปอีเมลของคุณ"},
    ],
    pitchTitle:"ลูกค้าต้องการอะไร",pitchLede:"สองตัวอย่างสำหรับเริ่มบทสนทนา",
    examples:[
      {badge:"มีเว็บไซต์",icon:Globe,title:"จองคิวง่ายขึ้น",body:"ถ้าหาปฏิทินร้านตัดผมยาก ลองแสดงวิธีจองด้วยการแตะเพียงครั้งเดียว",chips:["จองคิว","ราคาชัดเจน"]},
      {badge:"ไม่ระบุเว็บไซต์",icon:GlobeX,title:"เปิดดูเมนูได้ทันที",body:"ตรวจสอบก่อนว่าร้านกาแฟมีเว็บไซต์หรือยัง หากยังไม่มี ลองร่างหน้าเมนู เวลาเปิด และเส้นทาง",chips:["เมนู","เส้นทาง"]},
    ],
    passportTitle:"เลือกทิวทัศน์",passportLede:"เปลี่ยนภาษาและภาพโดยไม่กระทบผลการค้นหา",
    endTitle:"เริ่มจากย่านของคุณ",endLede:"ค้นหาธุรกิจที่คุณช่วยได้",footerTagline:"ธุรกิจท้องถิ่น แนวคิดใหม่",
    ticker:["เชียงใหม่","กรุงเทพฯ","ภูเก็ต","กระบี่","เชียงราย","อยุธยา"],
  },
  world: {
    tagline: "Web design · Client discovery",
    titleA: "Help a local business",
    titleB: "take the next step.",
    lede: "Search small businesses right around you with no login, or install the Nearby plugin so your AI agent ranks the best local leads and drafts outreach.",
    stepsTitle: "From local discovery to a real conversation",
    stepsLede: "Find a business worth helping, generate a tailored demo with OpenAI, then make it easy for the owner to say yes to a chat.",
    steps: [
      { title: "Find a business", body: "Search any city, use your location, or explore the map. See what the listing has and what might be missing." },
      { title: "Generate a demo with AI", body: "Add what you noticed. OpenAI turns the listing into a clear homepage concept with a useful next step." },
      { title: "Contact the owner", body: "Open the demo, personalize the note, and send the preview link from your email app." },
    ],
    pitchTitle: "A useful starting point for every kind of local business",
    pitchLede: "Generate a specific idea from what is already known. The owner can see the value before committing to a project.",
    examples: [
      { badge: "Website listed", icon: Globe, title: "Make the good thing easier to find", body: "Try booking a haircut on your phone. If the calendar is five taps away, show how it could take one.", chips: ["Book in one tap", "Clear prices"] },
      { badge: "No website listed", icon: GlobeX, title: "Give the first click somewhere to land", body: "Check whether the café already has a page. If not, sketch one with the menu, opening hours and directions in reach.", chips: ["Menu up front", "Hours and directions"] },
    ],
    passportTitle: "Choose your landscape",
    passportLede: "Pick a destination and the whole page changes with it: language, palette, type, motion and local time.",
    endTitle: "Your next client is on the map.",
    endLede: "Open Nearby and start with the street you know best.",
    footerTagline: "Local businesses, fresh ideas.",
    ticker: ["Paris", "Kyoto", "New York", "London", "Berlin", "Everywhere in between"],
  },
  ua: {
    tagline: "Вебдизайн для локального бізнесу",
    titleA: "Допоможіть місцевому бізнесу",
    titleB: "зробити наступний крок.",
    lede: "Знаходьте бізнес поруч, створюйте демо сайту з AI та надсилайте власнику ідею, яку легко побачити.",
    stepsTitle: "Від карти до розмови",
    stepsLede: "Три прості кроки до корисної пропозиції.",
    steps: [
      { title: "Знайдіть бізнес", body: "Шукайте місто або категорію й переглядайте місця поруч. Перевірте, чи є у бізнесу сайт." },
      { title: "Створіть демо з AI", body: "Додайте спостереження, і Nearby підготує домашню сторінку на основі відомих фактів." },
      { title: "Напишіть власнику", body: "Персоналізуйте повідомлення та надішліть посилання зі своєї пошти." },
    ],
    pitchTitle: "Ідея, яку власник одразу побачить",
    pitchLede: "Почніть з малого корисного кроку для реального бізнесу.",
    examples: [
      { badge: "Сайт уже є", icon: Globe, title: "Зробіть хороший сайт простішим", body: "Спробуйте забронювати послугу з телефона. Якщо це складно, покажіть швидший шлях для клієнта.", chips: ["Бронювання в один дотик", "Зрозумілі ціни"] },
      { badge: "Сайту немає", icon: GlobeX, title: "Дайте бізнесу місце в інтернеті", body: "Перевірте, чи справді немає сайту, і запропонуйте просту сторінку з меню, графіком і маршрутом.", chips: ["Меню на головній", "Графік і маршрут"] },
    ],
    passportTitle: "Оберіть свій краєвид",
    passportLede: "Кожен напрямок змінює мову, кольори, сцени та ритм сторінки.",
    endTitle: "Ваш наступний клієнт — поруч.",
    endLede: "Відкрийте Nearby і почніть із вулиці, яку знаєте найкраще.",
    footerTagline: "Локальний бізнес, свіжі ідеї.",
    ticker: ["Київ", "Львів", "Одеса", "Харків", "Карпати", "Дніпро"],
  },
  uk: {
    tagline: "UK edition · Web design client finder",
    titleA: "Help a local business",
    titleB: "stand out online.",
    lede: "Discover independent shops from Soho to Brighton with no login, or install the Nearby plugin so your AI agent picks the strongest local leads.",
    stepsTitle: "A proper start, in three steps",
    stepsLede: "Spot a local business, make a demo that fits it, and write a note the owner will actually read.",
    steps: [
      { title: "Find a local gem", body: "Search a town, use your location, or explore the map. Filter by trade and see what the listing has." },
      { title: "Make a demo with AI", body: "Add your observation. OpenAI drafts a tailored homepage concept built only from known details." },
      { title: "Send a friendly hello", body: "Open the preview and send the owner a short note with the link from your email app." },
    ],
    pitchTitle: "What would help their customers?",
    pitchLede: "Two very British starting points: a barber with a website that could do more, and a café with no site at all.",
    examples: [
      { badge: "Website listed", icon: Globe, title: "Make booking a doddle", body: "Try booking a trim on your phone. If it takes five taps to find the diary, show how it could take one.", chips: ["Book in one tap", "Prices up front"] },
      { badge: "No website listed", icon: GlobeX, title: "Give the café a proper front door", body: "Check whether they already have a page. If not, sketch one with the menu, opening hours and directions close at hand.", chips: ["Menu up front", "Hours and directions"] },
    ],
    passportTitle: "Change the postcode. Change the whole mood.",
    passportLede: "Choose an edition and the entire page follows: language, colours, type, motion and local time.",
    endTitle: "Your next client is just down the road.",
    endLede: "Open Nearby and start with your high street.",
    footerTagline: "Local businesses, bright ideas.",
    ticker: ["London", "Manchester", "Bristol", "Edinburgh", "Brighton", "Cardiff", "Belfast"],
  },
  us: {
    tagline: "US edition · Web design client finder",
    titleA: "Help a local business",
    titleB: "level up online.",
    lede: "Explore independent businesses around your block with no login, or install the Nearby plugin so your AI agent finds and ranks the best leads.",
    stepsTitle: "Three steps. Zero guesswork.",
    stepsLede: "Find a local business, make a homepage concept that fits, and give the owner an easy next step.",
    steps: [
      { title: "Find a business", body: "Search a city, use your location, or explore the map. Filter by category and see what is listed." },
      { title: "Generate a demo with AI", body: "Add what you noticed. OpenAI drafts a specific homepage concept from the business details." },
      { title: "Make the ask", body: "Open the demo and email the owner a short note with the preview link." },
    ],
    pitchTitle: "What would help their customers?",
    pitchLede: "Two main-street starting points: a barbershop with a site that could pull its weight, and a coffee shop without one.",
    examples: [
      { badge: "Website listed", icon: Globe, title: "Make booking the easy part", body: "Try booking a cut on your phone. If it takes five taps to find the calendar, show how it could take one.", chips: ["Book in one tap", "Clear prices"] },
      { badge: "No website listed", icon: GlobeX, title: "Give the coffee shop a storefront online", body: "Check whether the café has a site elsewhere. If not, sketch one with the menu, hours and directions right up front.", chips: ["Menu up front", "Hours and directions"] },
    ],
    passportTitle: "Choose your landscape",
    passportLede: "Pick a destination and the whole site switches gears: language, palette, type, motion and local time.",
    endTitle: "Your next client is across the street.",
    endLede: "Open Nearby and start with your own block.",
    footerTagline: "Local businesses, big ideas.",
    ticker: ["New York", "Chicago", "Austin", "Los Angeles", "Nashville", "Seattle", "Miami"],
  },
  de: {
    tagline: "Deutschland-Ausgabe · Webdesign-Kunden finden",
    titleA: "Finde deinen",
    titleB: "nächsten Webauftrag.",
    lede: "Entdecke lokale Betriebe ganz ohne Login oder installiere das Nearby-Plugin, damit dein KI-Agent die besten Kontakte in deiner Nähe vorschlägt.",
    stepsTitle: "Vom Kartenpunkt zum Angebot",
    stepsLede: "Drei Schritte von der ersten Idee bis zur Nachricht, die ein Inhaber wirklich lesen möchte.",
    steps: [
      { title: "Betrieb finden", body: "Suche in einer Stadt, nutze deinen Standort oder erkunde die Karte. Sieh nach, was der Eintrag schon hat." },
      { title: "Entwurf mit KI erstellen", body: "Ergänze deine Beobachtung. OpenAI entwirft eine passende Startseite aus den bekannten Angaben." },
      { title: "Inhaber ansprechen", body: "Öffne den Entwurf, passe deine Nachricht an und sende den Link aus deinem E-Mail-Programm." },
    ],
    pitchTitle: "Was hilft der Kundschaft?",
    pitchLede: "Zwei typische Ausgangslagen: Ein Friseur hat eine Website, die mehr leisten könnte. Das Café hat noch keine.",
    examples: [
      { badge: "Website angegeben", icon: Globe, title: "Buchen so leicht wie möglich machen", body: "Buche einen Termin am Handy. Brauchst du fünf Klicks bis zum Kalender, zeige, wie es mit einem geht.", chips: ["In einem Tap buchen", "Preise auf einen Blick"] },
      { badge: "Keine Website angegeben", icon: GlobeX, title: "Der erste Klick braucht ein Zuhause", body: "Prüfe, ob das Café schon eine Seite hat. Falls nicht, entwirf eine mit Karte, Öffnungszeiten und Anfahrt.", chips: ["Karte ganz vorn", "Zeiten und Anfahrt"] },
    ],
    passportTitle: "Ein Klick. Ein ganz anderes Land.",
    passportLede: "Wähle eine Ausgabe und die ganze Seite wechselt: Sprache, Farben, Schrift, Bewegung und Ortszeit.",
    endTitle: "Dein nächster Kunde ist gleich um die Ecke.",
    endLede: "Öffne Nearby und starte in der Straße, die du am besten kennst.",
    footerTagline: "Lokale Betriebe, frische Ideen.",
    ticker: ["Berlin", "Hamburg", "München", "Köln", "Leipzig", "Frankfurt", "Stuttgart", "Düsseldorf"],
  },
};

export function Landing({ children }: { children: ReactNode }) {
  const { t, edition, info, change } = useEdition();
  const c = copy[edition];
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = root.current;
    if (!stage) return;
    stage.classList.add("reveal-ready");
    const items = Array.from(stage.querySelectorAll<HTMLElement>(".reveal"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      items.forEach((item) => item.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  const action = (
    <Link href="/map" className="atlas-action">
      {t("Find a business", "Betrieb finden")}
      <ArrowRight size={20} weight="bold" aria-hidden="true" />
    </Link>
  );

  return (
    <div className="atlas-stage vivid-stage" ref={root}>
      <section className="atlas-hero vivid-hero panorama">
        {children}
        <div className="atlas-intro" key={edition}>
          <p className="atlas-edition-tag">
            <span className="edition-tag-code">{info.code}</span>
            <span>{c.tagline}</span>
          </p>
          <h1>
            <span className="hero-line"><span>{c.titleA}</span></span>
            <span className="hero-line hero-line-accent"><span>{c.titleB}</span></span>
          </h1>
          <p className="atlas-lede">{c.lede}</p>
          <div className="atlas-links">
            {action}
            <Link href="/connect" className="atlas-secondary">{t("Install AI plugin", "KI-Plugin installieren")}</Link>
          </div>
        </div>
        <AtlasScene />
      </section>

      <section id="how-it-works" className="atlas-section" aria-labelledby="steps-title">
        <div className="section-head reveal">
          <h2 id="steps-title">{c.stepsTitle}</h2>
          <p>{c.stepsLede}</p>
        </div>
        <ol className="steps-track">
          {c.steps.map((step, i) => {
            const StepIcon = stepIcons[i];
            return (
              <li key={i} className="step-card reveal" style={{ "--i": i } as CSSProperties}>
                <div className="step-top">
                  <span className="step-num">0{i + 1}</span>
                  <span className="step-icon"><StepIcon size={24} weight="duotone" aria-hidden="true" /></span>
                </div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="examples pitch-section" aria-labelledby="pitch-title">
        <div className="section-head reveal">
          <h2 id="pitch-title">{c.pitchTitle}</h2>
          <p>{c.pitchLede}</p>
        </div>
        <div className="pitch-grid">
          {c.examples.map((example, i) => {
            const BadgeIcon = example.icon;
            return (
              <article key={i} className={`pitch-card pitch-card-${i === 0 ? "listed" : "missing"} reveal`}>
                <div className="pitch-visual">
                  <PitchArtwork kind={i === 0 ? "booking" : "cafe"} />
                  <span className="pitch-badge"><BadgeIcon size={16} weight="bold" aria-hidden="true" />{example.badge}</span>
                  <span className="pitch-chip chip-a"><Sparkle size={14} weight="fill" aria-hidden="true" />{example.chips[0]}</span>
                  <span className="pitch-chip chip-b"><Check size={14} weight="bold" aria-hidden="true" />{example.chips[1]}</span>
                </div>
                <div className="pitch-copy">
                  <h3>{example.title}</h3>
                  <p>{example.body}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="passport-section" aria-labelledby="editions-title">
        <div className="section-head reveal">
          <h2 id="editions-title">{c.passportTitle}</h2>
          <p>{c.passportLede}</p>
        </div>
        <div className="passport-strip reveal" role="group" aria-label={t("Choose an edition", "Wähle eine Ausgabe")}>
          {EDITIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="passport-card"
              data-card={item.id}
              aria-pressed={item.id === edition}
              onClick={() => change(item.id)}
            >
              <SceneArtwork className="passport-art" edition={item.id} scene="dawn" />
              <span className="passport-card-top">
                <EditionFlag edition={item.id} />
                {item.id === edition && (
                  <span className="passport-current"><Check size={13} weight="bold" aria-hidden="true" /><span className="passport-current-label">{t("Current", "Aktiv")}</span></span>
                )}
              </span>
              <span className="passport-name">{item.name}</span>
              <span className="passport-place">{item.place}</span>
              <span className="passport-swatch" aria-hidden="true">
                {item.swatch.map((color) => <i key={color} style={{ background: color }} />)}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="atlas-end">
        <div className="end-art" aria-hidden="true">
          <span className="end-ring end-ring-a" /><span className="end-ring end-ring-b" />
          <span className="end-blob" /><span className="end-star" />
        </div>
        <div className="end-inner">
          <div className="end-copy reveal">
            <h2>{c.endTitle}</h2>
            <p>{c.endLede}</p>
            {action}
          </div>
        </div>
        <div className="atlas-ticker" aria-hidden="true">
          <div className="atlas-ticker-track">
            {[0, 1].map((group) => (
              <div className="atlas-ticker-group" key={group}>
                {c.ticker.map((city) => (
                  <span key={city}><Sparkle size={14} weight="fill" aria-hidden="true" />{city}</span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="atlas-footer">
        <div className="footer-brand">
          <img src="/nearby-logo.webp" alt="" width={28} height={28} className="size-7 rounded-[7px] object-contain" />
          <strong>nearby.</strong>
        </div>
        <p>{c.footerTagline}</p>
        <nav aria-label={t("Footer links", "Fußzeilen-Links")}>
          <Link href="/map">{t("Explore", "Entdecken")}</Link>
          <Link href="/library">{t("Library", "Bibliothek")}</Link>
          <Link href="/analyze">{t("Analyze", "Analysieren")}</Link>
          <Link href="/connect">{t("AI plugin", "KI-Plugin")}</Link>
          <Link href="/#how-it-works">{t("How it works", "So geht’s")}</Link>
          <Link href="/privacy">{t("Privacy", "Datenschutz")}</Link>
          <Link href="/terms">{t("Terms", "Nutzungsbedingungen")}</Link>
        </nav>
      </footer>
    </div>
  );
}
