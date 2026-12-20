export function demoPhoneHref(phone: string | null | undefined) {
  const normalized = phone?.replace(/[^+\d]/g, "") ?? "";
  return normalized && /\d/.test(normalized) ? `tel:${normalized}` : null;
}

export function ownerEmailHref(options: {
  email?: string | null;
  subject: string;
  body: string;
  previewUrl: string;
}) {
  const recipient = options.email?.trim().replace(/[\r\n]/g, "") ?? "";
  const body = `${options.body.trim()}\n\nOpen the independent preview: ${options.previewUrl}`;
  return `mailto:${recipient}?subject=${encodeURIComponent(options.subject)}&body=${encodeURIComponent(body)}`;
}

function copyBySelection(value: string) {
  if (typeof document === "undefined") throw new Error("Clipboard is unavailable");
  const field = document.createElement("textarea");
  field.value = value;
  field.readOnly = true;
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  if (!copied) throw new Error("Copy was rejected");
}

export async function copyDemoLink(value: string) {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return;
    } catch {
      return copyBySelection(value);
    }
  }
  return copyBySelection(value);
}
