import { businessType, categoryName, type Place } from "./places";

export type Draft = {
  note: string;
  idea: string;
  message?: string;
};

export function initialDraft(place: Place, german = false): Draft {
  const type = businessType(place.category);
  if (german) {
    const goal = {
      food: "die Speisekarte lesen und den Weg zu Ihnen finden",
      coffee: "die Karte lesen und Ihre Öffnungszeiten sehen",
      bakery: "saisonale Angebote ansehen und eine Abholzeit anfragen",
      beauty: "Preise vergleichen und direkt einen Termin anfragen",
      all: "Ihr Angebot, Ihre Öffnungszeiten und die Anfahrt sehen",
    };
    return { note: "", idea: `Ich könnte ${place.website ? "Ihre Startseite neu gestalten" : "eine kompakte Website erstellen"}, damit Ihre Kunden auf dem Handy ${goal[type]} können.` };
  }
  const action = place.website ? "redesign your homepage" : "build a simple one-page site";
  let benefit = "visitors can see what you offer, check your hours and get directions in one tap";
  if (type === "food" || type === "coffee") benefit = "people on their phones can read the menu, check your hours and get directions without downloading a PDF";
  if (type === "bakery") benefit = "customers can browse seasonal favorites and request a pickup time right next to each item";
  if (type === "beauty") benefit = "clients can compare services and prices, then request an appointment from the same screen";
  return { note: "", idea: `I could ${action} so ${benefit}.` };
}

export function ownerMessage(place: Place, draft: Draft, german = false) {
  if (german) return [
    `Hallo liebes Team von ${place.name},`,
    draft.note.trim() || (place.website ? "Beim Besuch Ihrer Website hatte ich eine Idee." : "In Ihrem Eintrag ist keine Website verlinkt. Haben Sie bereits eine?"),
    draft.idea.trim(),
    "Darf ich Ihnen einen ersten Entwurf schicken?",
  ].filter(Boolean).join("\n\n");
  const context = place.website
    ? "I came across your website and had an idea for it."
    : "I found your local listing and couldn’t see a website linked there. Do you already have one?";
  return [
    `Hi ${place.name} team,`,
    draft.note.trim() || context,
    draft.idea.trim(),
    "Would you like me to send over a quick mockup?",
  ].filter(Boolean).join("\n\n");
}

export function projectBrief(place: Place, draft: Draft, german = false) {
  if (german) return [
    `${place.name} · ${categoryName(place.category, true)}`,
    place.address !== "Address not provided" && place.address,
    `Eintrag: ${place.mapsUrl}`,
    place.website ? `Website: ${place.website}` : "Keine Website angegeben. Prüfe vor dem Angebot, ob bereits eine existiert.",
    place.phone && `Telefon: ${place.phone}`,
    place.email && `E-Mail: ${place.email}`,
    place.hours.length > 0 && `Öffnungszeiten: ${place.hours.join(", ")}`,
    draft.note.trim() && `Meine Beobachtung: ${draft.note.trim()}`,
    draft.idea.trim() && `Mein Vorschlag: ${draft.idea.trim()}`,
    place.website
      ? "\nPrüfe die öffentliche Website aus Kundensicht. Trenne konkrete Beobachtungen von Vorschlägen zu mobiler Bedienung, Inhalt und Kundenaktionen."
      : "\nPlane eine erste Website. Was müssen Kunden wissen und wie können sie direkt handeln?",
    "Erstelle einen eigenen responsiven Startseitenentwurf und eine kurze Nachricht mit der Frage, ob Interesse an einer Vorschau besteht. Nutze nur bestätigte Angaben und markiere offene Fragen.",
  ].filter(Boolean).join("\n");
  return [
    `${place.name} · ${place.category}`,
    place.address !== "Address not provided" && place.address,
    `Listing: ${place.mapsUrl}`,
    place.website ? `Website: ${place.website}` : "No website on this listing. Verify whether a site exists before proposing a new one.",
    place.phone && `Phone: ${place.phone}`,
    place.email && `Email: ${place.email}`,
    place.hours.length > 0 && `Listed hours: ${place.hours.join(", ")}`,
    draft.note.trim() && `My observation: ${draft.note.trim()}`,
    draft.idea.trim() && `My proposal: ${draft.idea.trim()}`,
    place.website
      ? "\nReview the public website from a customer's perspective. Identify specific improvements to mobile usability, content and the main customer action. Distinguish observed issues from suggestions."
      : "\nPlan a first website for this business. Highlight what a customer needs to know and the most useful next action.",
    "Create an original responsive homepage concept and a short message asking whether the owner would like a preview. Use verified details only and flag anything I need to confirm.",
  ].filter(Boolean).join("\n");
}
