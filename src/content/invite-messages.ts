import type { PatientLanguage } from "@/lib/domain/types";

/** Draft translations; a native speaker checks each before launch. */
export const INVITE_LANGUAGES: { code: PatientLanguage; label: string; dir: "ltr" | "rtl" }[] = [
  { code: "en", label: "English", dir: "ltr" },
  { code: "de", label: "Deutsch", dir: "ltr" },
  { code: "es", label: "Español", dir: "ltr" },
  { code: "fr", label: "Français", dir: "ltr" },
  { code: "ar", label: "العربية", dir: "rtl" },
  { code: "tr", label: "Türkçe", dir: "ltr" },
];

const TEMPLATES: Record<PatientLanguage, { greeting: string; anonymous: string; body: string }> = {
  en: {
    greeting: "Hi {name},",
    anonymous: "Hi,",
    body: "this is {clinic}. Your 12-month recovery guide is ready in the GRAFT app: day-by-day care tips and guided progress photos. Join with your personal link: {link}",
  },
  de: {
    greeting: "Hallo {name},",
    anonymous: "Hallo,",
    body: "hier ist {clinic}. Ihr 12-monatiger Genesungsbegleiter ist in der GRAFT-App bereit: tägliche Pflegehinweise und geführte Fortschrittsfotos. Mit Ihrem persönlichen Link beitreten: {link}",
  },
  es: {
    greeting: "Hola {name},",
    anonymous: "Hola,",
    body: "te escribimos de {clinic}. Tu guía de recuperación de 12 meses ya está lista en la app GRAFT: consejos de cuidado día a día y fotos de progreso guiadas. Únete con tu enlace personal: {link}",
  },
  fr: {
    greeting: "Bonjour {name},",
    anonymous: "Bonjour,",
    body: "ici {clinic}. Votre guide de récupération sur 12 mois est prêt dans l'app GRAFT : conseils de soin au jour le jour et photos de suivi guidées. Rejoignez-nous avec votre lien personnel : {link}",
  },
  ar: {
    greeting: "مرحباً {name}،",
    anonymous: "مرحباً،",
    body: "معك {clinic}. دليل التعافي لمدة 12 شهراً جاهز في تطبيق GRAFT: نصائح رعاية يوماً بيوم وصور متابعة موجّهة. انضم عبر رابطك الشخصي: {link}",
  },
  tr: {
    greeting: "Merhaba {name},",
    anonymous: "Merhaba,",
    body: "size {clinic} olarak yazıyoruz. 12 aylık iyileşme rehberiniz GRAFT uygulamasında hazır: gün gün bakım önerileri ve yönlendirmeli ilerleme fotoğrafları. Kişisel bağlantınızla katılın: {link}",
  },
};

export function inviteMessage(lang: PatientLanguage, vars: { name?: string; clinic: string; link: string }): string {
  const t = TEMPLATES[lang];
  const name = vars.name?.trim();
  const greeting = name ? t.greeting.replace("{name}", name) : t.anonymous;
  return `${greeting} ${t.body.replace("{clinic}", vars.clinic).replace("{link}", vars.link)}`;
}
