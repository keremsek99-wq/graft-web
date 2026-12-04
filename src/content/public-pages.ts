import type { PatientLanguage } from "@/lib/domain/types";

/**
 * Text of the two public pages patients and their friends open from a shared link
 * (/r/<code> referral, /i/<token> invite), in every patient language.
 * Draft translations; a native speaker checks each before launch.
 */
const en = {
  referralTitle: "Talk to {clinic}",
  referralBody: "Someone you know sent you to this clinic. Message the clinic on WhatsApp with any questions.",
  referralWhatsapp: "Message on WhatsApp",
  referralPrefill: "Hello, I'm writing with GRAFT referral code {code}.",
  referralNoReward: "No rewards or payments are made for referrals.",
  linkInvalid: "This link is no longer valid.",
  inviteTitle: "Your clinic invited you to GRAFT",
  inviteBody: "Install GRAFT on your iPhone, then tap this link again. The app opens your invite.",
  inviteOpen: "Open in GRAFT",
  invitePilot: "During the pilot, GRAFT is installed through a TestFlight invite.",
  inviteCodeHint: "If the link doesn't open, enter your clinic's 6-character code in the app.",
};

export type PublicPagesText = typeof en;

export const PUBLIC_PAGES: Record<PatientLanguage, PublicPagesText> = {
  en,
  tr: {
    referralTitle: "{clinic} ile iletişime geçin",
    referralBody: "Bir tanıdığınız sizi bu kliniğe yönlendirdi. Sorularınız için kliniğe WhatsApp'tan yazabilirsiniz.",
    referralWhatsapp: "WhatsApp'tan yaz",
    referralPrefill: "Merhaba, GRAFT referans kodu {code} ile yazıyorum.",
    referralNoReward: "Referanslar için ödül ya da ödeme yapılmaz.",
    linkInvalid: "Bu link artık geçerli değil.",
    inviteTitle: "Kliniğiniz sizi GRAFT'a davet etti",
    inviteBody: "GRAFT'ı iPhone'unuza kurun, sonra bu linke tekrar dokunun. App davetinizi açar.",
    inviteOpen: "GRAFT'ta aç",
    invitePilot: "Pilot süresince GRAFT, TestFlight daveti ile kurulur.",
    inviteCodeHint: "Link açılmazsa app'te kliniğinizin 6 karakterlik kodunu girin.",
  },
  de: {
    referralTitle: "Sprechen Sie mit {clinic}",
    referralBody: "Jemand, den Sie kennen, hat Sie an diese Klinik verwiesen. Schreiben Sie der Klinik bei Fragen auf WhatsApp.",
    referralWhatsapp: "Auf WhatsApp schreiben",
    referralPrefill: "Hallo, ich schreibe mit dem GRAFT-Empfehlungscode {code}.",
    referralNoReward: "Für Empfehlungen werden keine Prämien oder Zahlungen gewährt.",
    linkInvalid: "Dieser Link ist nicht mehr gültig.",
    inviteTitle: "Ihre Klinik hat Sie zu GRAFT eingeladen",
    inviteBody: "Installieren Sie GRAFT auf Ihrem iPhone und tippen Sie dann erneut auf diesen Link. Die App öffnet Ihre Einladung.",
    inviteOpen: "In GRAFT öffnen",
    invitePilot: "Während der Pilotphase wird GRAFT über eine TestFlight-Einladung installiert.",
    inviteCodeHint: "Falls sich der Link nicht öffnet, geben Sie in der App den 6-stelligen Code Ihrer Klinik ein.",
  },
  es: {
    referralTitle: "Habla con {clinic}",
    referralBody: "Alguien que conoces te ha recomendado esta clínica. Escribe a la clínica por WhatsApp si tienes preguntas.",
    referralWhatsapp: "Escribir por WhatsApp",
    referralPrefill: "Hola, les escribo con el código de recomendación GRAFT {code}.",
    referralNoReward: "No se ofrecen recompensas ni pagos por recomendaciones.",
    linkInvalid: "Este enlace ya no es válido.",
    inviteTitle: "Tu clínica te ha invitado a GRAFT",
    inviteBody: "Instala GRAFT en tu iPhone y vuelve a tocar este enlace. La app abrirá tu invitación.",
    inviteOpen: "Abrir en GRAFT",
    invitePilot: "Durante la fase piloto, GRAFT se instala mediante una invitación de TestFlight.",
    inviteCodeHint: "Si el enlace no se abre, introduce en la app el código de 6 caracteres de tu clínica.",
  },
  fr: {
    referralTitle: "Contactez {clinic}",
    referralBody: "Une personne que vous connaissez vous a recommandé cette clinique. Écrivez à la clinique sur WhatsApp pour toute question.",
    referralWhatsapp: "Écrire sur WhatsApp",
    referralPrefill: "Bonjour, je vous écris avec le code de parrainage GRAFT {code}.",
    referralNoReward: "Aucune récompense ni aucun paiement n'est accordé pour les recommandations.",
    linkInvalid: "Ce lien n'est plus valide.",
    inviteTitle: "Votre clinique vous invite sur GRAFT",
    inviteBody: "Installez GRAFT sur votre iPhone, puis touchez à nouveau ce lien. L'app ouvrira votre invitation.",
    inviteOpen: "Ouvrir dans GRAFT",
    invitePilot: "Pendant la phase pilote, GRAFT s'installe via une invitation TestFlight.",
    inviteCodeHint: "Si le lien ne s'ouvre pas, saisissez dans l'app le code à 6 caractères de votre clinique.",
  },
  ar: {
    referralTitle: "تواصل مع {clinic}",
    referralBody: "أرشدك شخص تعرفه إلى هذه العيادة. راسل العيادة عبر واتساب لأي استفسار.",
    referralWhatsapp: "المراسلة عبر واتساب",
    referralPrefill: "مرحبًا، أكتب إليكم برمز الإحالة {code} من GRAFT.",
    referralNoReward: "لا تُقدَّم أي مكافآت أو مدفوعات مقابل الإحالات.",
    linkInvalid: "هذا الرابط لم يعد صالحًا.",
    inviteTitle: "دعتك عيادتك إلى GRAFT",
    inviteBody: "ثبّت تطبيق GRAFT على جهاز iPhone، ثم اضغط على هذا الرابط مرة أخرى. سيفتح التطبيق دعوتك.",
    inviteOpen: "الفتح في GRAFT",
    invitePilot: "خلال المرحلة التجريبية، يُثبَّت GRAFT عبر دعوة TestFlight.",
    inviteCodeHint: "إذا لم يُفتح الرابط، أدخل رمز عيادتك المكوّن من 6 أحرف في التطبيق.",
  },
};
