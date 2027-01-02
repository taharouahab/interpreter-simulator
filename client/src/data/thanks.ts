import { levelThanks } from './levelScenarios'
/** The other party's short thanks after the requester's closing line. */
export const thanks: Record<string, { en: string; fr: string; ar: string }> = {
  ...levelThanks,
  'med-chest-pain': { en: "Thank you, doctor, see you at the next appointment.", fr: "Merci, docteur, au prochain rendez-vous.", ar: "شكراً يا دكتور، إلى اللقاء في الموعد القادم." },
  'legal-witness': { en: "Thank you, officer.", fr: "Merci, monsieur l'agent.", ar: "شكراً لك يا حضرة الضابط." },
  'comm-housing': { en: "Thank you very much. See you at the next appointment.", fr: "Merci beaucoup. Au prochain rendez-vous.", ar: "شكراً جزيلاً. إلى اللقاء في الموعد القادم." },
  'hse-toolbox': { en: "Thank you, supervisor.", fr: "Merci, chef.", ar: "شكراً، حضرة المشرف." },
  'med-discharge': { en: "Thank you, doctor.", fr: "Merci, docteur.", ar: "شكراً يا دكتور." },
  'legal-theft': { en: "Thank you, officer.", fr: "Merci, monsieur l'agent.", ar: "شكراً لك يا حضرة الضابط." },
  'comm-school': { en: "Thank you very much.", fr: "Merci beaucoup.", ar: "شكراً جزيلاً." },
  'hse-spill': { en: "Thank you, I understand.", fr: "Merci, j'ai compris.", ar: "شكراً، فهمت." },
}
