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
      {title:"Repérez un commerce", body:"Cherchez par ville ou par activité. Vérifiez si la fiche indique un site web."},
      {title:"Essayez le site", body:"Sur votre téléphone, essayez de réserver et notez les étapes compliquées."},
      {title:"Contactez le propriétaire", body:"Présentez votre idée et demandez si la personne souhaite voir une maquette."},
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
      {title:"Busca un negocio", body:"Busca por ciudad o sector y comprueba si hay un sitio web en la ficha."},
      {title:"Revisa la página", body:"Intenta reservar desde el móvil y apunta lo que te cuesta encontrar."},
      {title:"Contacta al propietario", body:"Sugiere una mejora y pregunta si quiere ver un boceto."},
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
      {title:"Tìm cửa hàng", body:"Tìm theo thành phố hoặc ngành nghề và kiểm tra liên kết trang web."},
      {title:"Xem trang web", body:"Thử đặt lịch trên điện thoại và ghi lại những bước bất tiện."},
      {title:"Liên hệ chủ cửa hàng", body:"Chia sẻ ý tưởng và hỏi xem họ có muốn xem bản phác thảo không."},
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
      {title:"कारोबार खोजें", body:"शहर या काम के आधार पर खोजें और देखें कि वेबसाइट दर्ज है या नहीं।"},
      {title:"वेबसाइट देखें", body:"फ़ोन पर बुकिंग करके देखें और मुश्किल कदमों को नोट करें।"},
      {title:"मालिक से बात करें", body:"अपना सुझाव दें और पूछें कि क्या वे नमूना देखना चाहेंगे।"},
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
      {title:"ค้นหาธุรกิจ",body:"ค้นหาตามเมืองหรือประเภทธุรกิจ แล้วดูว่ามีเว็บไซต์ระบุไว้หรือไม่"},
      {title:"ดูเว็บไซต์",body:"ลองจองผ่านมือถือและจดขั้นตอนที่ยุ่งยาก"},
      {title:"ติดต่อเจ้าของ",body:"เสนอแนวคิดและถามว่าอยากดูแบบร่างหรือไม่"},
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
    titleA: "Your next client",
    titleB: "is out there.",
    lede: "Explore local businesses around the world, see what their customers need, and pitch a website worth building.",
    stepsTitle: "From map pin to proposal",
    stepsLede: "Three steps between spotting a local business and sending an idea worth opening.",
    steps: [
      { title: "Find a business", body: "Search a city or use your location. Filter by trade and see which listings already have a website." },
      { title: "Review the website", body: "Try one customer task on your phone. Note what slows people down and sketch what would make it easier." },
      { title: "Reach out to the owner", body: "Write a short, personal introduction. Ask if they would like to see your idea before you send a proposal." },
    ],
    pitchTitle: "What would help their customers?",
    pitchLede: "Two everyday starting points. One has a website. The other has no site listed.",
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
  uk: {
    tagline: "UK edition · Web design client finder",
    titleA: "Your next client",
    titleB: "is close to home.",
    lede: "From Soho barbers to Brighton bakeries, find local businesses and pitch a website their customers will love using.",
    stepsTitle: "A proper start, in three steps",
    stepsLede: "Spot a local business, see what its website is missing, and write a note the owner will actually read.",
    steps: [
      { title: "Find a local gem", body: "Search a town or use your location. Filter by trade and see which listings have a website listed." },
      { title: "Give the site a once-over", body: "Try one customer job on your phone. Note what gets in the way, then sketch the page that gets it done." },
      { title: "Send a friendly hello", body: "Keep it personal and brief. Ask whether the owner would like to see your idea before sending a proposal." },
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
    titleA: "Your next client",
    titleB: "is closer than you think.",
    lede: "From Brooklyn slice shops to LA studios, find local businesses and pitch a website that pulls its weight.",
    stepsTitle: "Three steps. Zero guesswork.",
    stepsLede: "Find a local business, test its website like a customer, and send the owner an idea they can picture.",
    steps: [
      { title: "Find a business", body: "Search a city or use your location. Filter by category and see which listings already have a website." },
      { title: "Take the site for a spin", body: "Try one customer task on your phone. Note what slows you down and sketch a homepage that fixes it." },
      { title: "Make the ask", body: "Write a short, friendly intro. Ask if the owner wants to see your idea before you send a proposal." },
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
    lede: "Entdecke lokale Betriebe, prüfe ihre Websites und pitch ihnen eine bessere Idee.",
    stepsTitle: "Vom Kartenpunkt zum Angebot",
    stepsLede: "Drei Schritte von der ersten Idee bis zur Nachricht, die ein Inhaber wirklich lesen möchte.",
    steps: [
      { title: "Betrieb finden", body: "Suche in einer Stadt oder in deiner Nähe. Filtere nach Branche und sieh nach, ob eine Website angegeben ist." },
      { title: "Website prüfen", body: "Probiere eine Kundenaufgabe am Handy aus. Notiere, was bremst, und skizziere, was es leichter macht." },
      { title: "Inhaber ansprechen", body: "Schreib eine kurze, persönliche Nachricht. Frag, ob Interesse an deinem Entwurf besteht, bevor du ein Angebot schickst." },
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
      {t("Explore the map", "Karte öffnen")}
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
            <Link href="/sign-in" className="atlas-secondary">{t("Create an account", "Konto erstellen")}</Link>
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
          <span className="brand-mark" aria-hidden="true"><span className="brand-dot" /></span>
          <strong>nearby.</strong>
        </div>
        <p>{c.footerTagline}</p>
        <nav aria-label={t("Footer links", "Fußzeilen-Links")}>
          <Link href="/map">{t("Explore", "Entdecken")}</Link>
          <Link href="/#how-it-works">{t("How it works", "So geht’s")}</Link>
          <Link href="/sign-in">{t("Sign in", "Anmelden")}</Link>
        </nav>
      </footer>
    </div>
  );
}
