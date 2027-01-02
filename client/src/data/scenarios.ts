import type { Scenario, DomainId, PairId } from '../types'
import { loadGenerated } from '../lib/storage'
import { extraAr, extraEnFr } from './extraScenarios'
import { replies, withReplies } from './replies'
import { arReplies } from './arReplies'
import { closers } from './closers'
import { thanks } from './thanks'
import { levelAr, levelEnFr } from './levelScenarios'

export const domains: { id: DomainId; icon: string; name: string; detail: string }[] = [
  { id: 'medical', icon: '✚', name: 'Medical', detail: 'Consultations, emergencies and patient care' },
  { id: 'legal', icon: '⚖', name: 'Legal', detail: 'Police interviews, hearings and statements' },
  { id: 'community', icon: '◎', name: 'Community', detail: 'Social services, education and immigration' },
  { id: 'hse', icon: '⛑', name: 'HSE & Industrial', detail: 'Safety briefings, incidents and risk assessments' },
]

const base = { pair: 'EN-FR' as const, sourceLang: 'en-GB', targetLang: 'fr-FR' }

const baseEnFr: Scenario[] = [
  {
    ...base, id: 'med-chest-pain', domain: 'medical', level: 'Beginner',
    title: 'Chest pain at the GP surgery',
    context: 'A doctor sees a patient who has had chest pain for two days. Interpret consecutively for the French-speaking patient and the doctor.',
    segments: [
      { speaker: 'Doctor', text: 'Good morning. What brings you in today?',
        reference: "Bonjour. Qu'est-ce qui vous amène aujourd'hui ?", terms: [] },
      { speaker: 'Doctor', text: 'Can you describe the pain? Is it sharp, or more of a pressure in the chest?',
        reference: "Pouvez-vous décrire la douleur ? Est-elle aiguë, ou plutôt une pression dans la poitrine ?",
        terms: [{ source: 'sharp', target: 'aiguë' }, { source: 'pressure', target: 'pression' }, { source: 'chest', target: 'poitrine' }] },
      { speaker: 'Doctor', text: 'Does the pain spread to your arm or your jaw? Do you feel short of breath?',
        reference: "La douleur irradie-t-elle vers le bras ou la mâchoire ? Avez-vous le souffle court ?",
        terms: [{ source: 'jaw', target: 'mâchoire' }, { source: 'short of breath', target: 'souffle court', note: 'ou « essoufflé »' }] },
      { speaker: 'Doctor', text: 'I am going to take your blood pressure and arrange an ECG. Are you allergic to any medication?',
        reference: "Je vais prendre votre tension et faire réaliser un électrocardiogramme. Êtes-vous allergique à certains médicaments ?",
        terms: [{ source: 'blood pressure', target: 'tension' }, { source: 'ECG', target: 'électrocardiogramme', note: 'ou ECG' }, { source: 'allergic', target: 'allergique' }] },
    ],
  },
  {
    ...base, id: 'legal-witness', domain: 'legal', level: 'Intermediate',
    title: 'Police interview: witness statement',
    context: 'A police officer interviews a witness to a road incident. Keep first-person speech and preserve the register of the officer.',
    segments: [
      { speaker: 'Officer', text: 'Before we begin, I must remind you that you are not under arrest and you are free to leave at any time.',
        reference: "Avant de commencer, je dois vous rappeler que vous n'êtes pas en état d'arrestation et que vous êtes libre de partir à tout moment.",
        terms: [{ source: 'under arrest', target: "en état d'arrestation" }, { source: 'free to leave', target: 'libre de partir' }] },
      { speaker: 'Officer', text: 'Please tell me in your own words what you saw on the evening of the fourteenth.',
        reference: "Veuillez me raconter avec vos propres mots ce que vous avez vu le soir du quatorze.", terms: [{ source: 'in your own words', target: 'avec vos propres mots' }] },
      { speaker: 'Officer', text: 'Did you see the driver of the vehicle? Can you describe him and say whether he appeared to be under the influence of alcohol?',
        reference: "Avez-vous vu le conducteur du véhicule ? Pouvez-vous le décrire et dire s'il semblait être sous l'emprise de l'alcool ?",
        terms: [{ source: 'driver', target: 'conducteur' }, { source: 'under the influence', target: "sous l'emprise" }] },
      { speaker: 'Officer', text: 'You may be called to give evidence in court. Do you understand that this statement will be read back to you and that you will be asked to sign it?',
        reference: "Vous pourriez être appelé à témoigner devant le tribunal. Comprenez-vous que cette déclaration vous sera relue et qu'il vous sera demandé de la signer ?",
        terms: [{ source: 'give evidence', target: 'témoigner' }, { source: 'statement', target: 'déclaration' }, { source: 'court', target: 'tribunal' }] },
    ],
  },
  {
    ...base, id: 'comm-housing', domain: 'community', level: 'Beginner',
    title: 'Housing benefit appointment',
    context: 'A social worker helps a newly arrived client apply for housing benefit.',
    segments: [
      { speaker: 'Social worker', text: 'Welcome. Today we will complete your application for housing benefit.',
        reference: "Bienvenue. Aujourd'hui, nous allons remplir votre demande d'aide au logement.", terms: [{ source: 'housing benefit', target: 'aide au logement', note: 'ou « allocation logement »' }] },
      { speaker: 'Social worker', text: 'I need to see proof of identity, your tenancy agreement and your last three payslips.',
        reference: "J'ai besoin de voir une pièce d'identité, votre contrat de location et vos trois dernières fiches de paie.",
        terms: [{ source: 'proof of identity', target: "pièce d'identité" }, { source: 'tenancy agreement', target: 'contrat de location', note: 'ou « bail »' }, { source: 'payslips', target: 'fiches de paie', note: 'ou « bulletins de salaire »' }] },
      { speaker: 'Social worker', text: 'If your income changes, you must inform us within one month, otherwise the payments may be stopped.',
        reference: "Si vos revenus changent, vous devez nous en informer dans un délai d'un mois, sinon les versements pourraient être suspendus.",
        terms: [{ source: 'income', target: 'revenus' }, { source: 'payments', target: 'versements', note: 'ou « paiements »' }] },
    ],
  },
  {
    ...base, id: 'hse-toolbox', domain: 'hse', level: 'Advanced',
    title: 'Site safety briefing',
    context: 'A site supervisor delivers a toolbox talk before work at height begins. Interpret with the urgency the supervisor conveys.',
    segments: [
      { speaker: 'Supervisor', text: 'Good morning. My name is David Miller, and I am the safety supervisor on this site. Before anyone on site starts working, they must wear a hard hat, high-visibility clothing and safety boots, and keep them on at all times.',
        reference: "Bonjour. Je m'appelle David Miller, et je suis le superviseur sécurité sur ce chantier. Avant de commencer à travailler sur le chantier, chacun doit porter un casque, des vêtements haute visibilité et des chaussures de sécurité, et les garder à tout moment.",
        terms: [{ source: 'hard hat', target: 'casque' }, { source: 'high-visibility', target: 'haute visibilité' }, { source: 'safety boots', target: 'chaussures de sécurité' }] },
      { speaker: 'Supervisor', text: 'You can collect a pair from the site store before you start. Anyone working at height must use a harness clipped to an approved anchor point. No exceptions.',
        reference: "Vous pouvez en retirer une paire au magasin du chantier avant de commencer. Toute personne travaillant en hauteur doit utiliser un harnais fixé à un point d'ancrage homologué. Aucune exception.",
        terms: [{ source: 'at height', target: 'en hauteur' }, { source: 'harness', target: 'harnais' }, { source: 'anchor point', target: "point d'ancrage" }] },
      { speaker: 'Supervisor', text: 'Yes, the company provides the harness, and I check the anchor points before each shift. If you see a hazard, stop work immediately and report it. A near miss must be logged before the end of the shift.',
        reference: "Oui, l'entreprise fournit le harnais, et je vérifie les points d'ancrage avant chaque poste. Si vous repérez un danger, arrêtez immédiatement le travail et signalez-le. Tout presqu'accident doit être consigné avant la fin du poste.",
        terms: [{ source: 'hazard', target: 'danger', note: 'ou « risque »' }, { source: 'near miss', target: "presqu'accident", note: 'ou « quasi-accident »' }, { source: 'shift', target: 'poste', note: 'ou « service »' }] },
      { speaker: 'Supervisor', text: 'If your supervisor is not there, report it to the site safety officer. In case of fire, raise the alarm, use the nearest emergency exit and go to the assembly point. Do not use the lifts.',
        reference: "Si votre chef n'est pas là, signalez-le au responsable de la sécurité du chantier. En cas d'incendie, déclenchez l'alarme, utilisez la sortie de secours la plus proche et rendez-vous au point de rassemblement. N'utilisez pas les ascenseurs.",
        terms: [{ source: 'raise the alarm', target: "déclenchez l'alarme" }, { source: 'emergency exit', target: 'sortie de secours' }, { source: 'assembly point', target: 'point de rassemblement' }] },
    ],
  },
]

// ---- Arabic renderings (one entry per segment, terms aligned with the EN-FR term order) ----
const baseAr: Record<string, { text: string; terms: string[] }[]> = {
  'med-chest-pain': [
    { text: 'صباح الخير. ما الذي أتى بك اليوم؟', terms: [] },
    { text: 'هل يمكنك وصف الألم؟ هل هو حاد، أم أنه أشبه بضغط في الصدر؟', terms: ['حاد', 'ضغط', 'الصدر'] },
    { text: 'هل ينتشر الألم إلى ذراعك أو فكك؟ هل تشعر بضيق في التنفس؟', terms: ['فك', 'ضيق في التنفس'] },
    { text: 'سأقيس ضغط دمك وأجري تخطيطاً للقلب. هل لديك حساسية من أي دواء؟', terms: ['ضغط الدم', "تخطيط", 'حساسية'] },
  ],
  'legal-witness': [
    { text: 'قبل أن نبدأ، يجب أن أذكّرك بأنك لست قيد الاعتقال وأنك حر في المغادرة في أي وقت.', terms: ['قيد الاعتقال', 'حر في المغادرة'] },
    { text: 'من فضلك أخبرني بكلماتك الخاصة بما رأيته مساء الرابع عشر.', terms: ['بكلماتك الخاصة'] },
    { text: 'هل رأيت سائق المركبة؟ هل يمكنك وصفه والقول ما إذا كان يبدو تحت تأثير الكحول؟', terms: ['سائق', 'تحت تأثير'] },
    { text: 'قد يُطلب منك الإدلاء بشهادتك أمام المحكمة. هل تفهم أن هذه الإفادة ستُقرأ عليك وأنه سيُطلب منك التوقيع عليها؟', terms: ['شهادة', 'الإفادة', 'المحكمة'] },
  ],
  'comm-housing': [
    { text: 'مرحباً بك. سنستكمل اليوم طلبك للحصول على إعانة السكن.', terms: ['إعانة السكن'] },
    { text: 'أحتاج إلى الاطلاع على إثبات الهوية وعقد الإيجار وآخر ثلاث قسائم راتب.', terms: ['إثبات الهوية', 'عقد الإيجار', 'قسائم'] },
    { text: 'إذا تغيّر دخلك فعليك إبلاغنا خلال شهر واحد، وإلا فقد تُوقَف الدفعات.', terms: ['دخل', 'الدفعات'] },
  ],
  'hse-toolbox': [
    { text: 'صباح الخير. اسمي ديفيد ميلر، وأنا مشرف السلامة في هذا الموقع. قبل أن يبدأ أي شخص العمل في الموقع، يجب عليه ارتداء خوذة وملابس عالية الوضوح وأحذية السلامة، وإبقاؤها عليه في جميع الأوقات.', terms: ['خوذة', 'عالية الوضوح', 'أحذية السلامة'] },
    { text: 'يمكنكم استلام زوج منها من مخزن الموقع قبل بدء العمل. كل من يعمل على ارتفاع يجب أن يستخدم حزام أمان مثبتاً بنقطة تثبيت معتمدة. لا استثناءات.', terms: ['على ارتفاع', 'حزام', 'نقطة تثبيت'] },
    { text: 'نعم، توفر الشركة حزام الأمان، وأنا أفحص نقاط التثبيت قبل كل وردية. إذا رأيت خطراً فأوقف العمل فوراً وأبلغ عنه. يجب تسجيل أي حادث وشيك قبل نهاية الوردية.', terms: ['خطر', 'حادث وشيك', 'الوردية'] },
    { text: 'إذا لم يكن مسؤولك موجوداً، فأبلغ مسؤول السلامة في الموقع. في حالة الحريق، أطلق الإنذار، واستخدم أقرب مخرج طوارئ، وتوجه إلى نقطة التجمع. لا تستخدم المصاعد.', terms: ['الإنذار', 'مخرج طوارئ', 'نقطة التجمع'] },
  ],
}

const enFr: Scenario[] = [...baseEnFr, ...extraEnFr, ...levelEnFr]
const ar = { ...baseAr, ...extraAr, ...levelAr }

function derive(pair: PairId, suffix: string, sourceLang: string, label: string): Scenario[] {
  return enFr.map((sc) => {
    const fr = pair === 'FR-AR'
    const segs: Scenario['segments'] = sc.segments.map((g, i) => {
      const a = ar[sc.id][i]
      return {
        ...g,
        text: fr ? g.reference : g.text,
        reference: a.text,
        terms: g.terms.map((t, k) => ({ source: fr ? t.target : t.source, target: a.terms[k] })),
      }
    })
    // The Arabic-speaking party answers after every line; the interpreter renders it into English or French.
    const out: Scenario['segments'] = []
    segs.forEach((g, i) => {
      out.push(g)
      ;(replies[sc.id] ?? []).forEach((rp, k) => {
        if (rp.after !== i) return
        const a = arReplies[sc.id][k]
        out.push({
          speaker: rp.seg.speaker, back: true, text: a.text,
          reference: (fr ? a.fr : a.en) ?? (fr ? rp.seg.text : rp.seg.reference),
          terms: rp.seg.terms.map((t, j) => ({ source: a.terms[j], target: fr ? t.source : t.target })),
        })
      })
    })
    const c = closers[sc.id]
    if (c) out.push({ speaker: sc.segments[0].speaker, text: fr ? c.fr : c.en, reference: c.ar, terms: c.terms.map(([en, f, a]) => ({ source: fr ? f : en, target: a })) })
    const th = thanks[sc.id]
    if (c && th) out.push({ speaker: (replies[sc.id] ?? [])[0]?.seg.speaker ?? 'Other party', back: true, text: th.ar, reference: fr ? th.fr : th.en, terms: [] })
    return {
      ...sc, id: sc.id + suffix, pair, sourceLang, targetLang: 'ar-SA',
      context: sc.context.replace(/Interpret consecutively for the French-speaking patient and the doctor\./, 'Interpret consecutively between doctor and patient.').replace(/French/g, 'Arabic') + ' ' + label + ` The other party also speaks, in Arabic: interpret into ${fr ? 'French' : 'English'} for them.`,
      segments: out,
    }
  })
}

export const pairs: { id: PairId; label: string }[] = [
  { id: 'EN-FR', label: 'EN → FR' },
  { id: 'EN-AR', label: 'EN → AR' },
  { id: 'FR-AR', label: 'FR → AR' },
]

export const scenarios: Scenario[] = [
  ...enFr.map(withReplies),
  ...derive('EN-AR', '-ar', 'en-GB', 'Source language: English. Target: Arabic.'),
  ...derive('FR-AR', '-fr-ar', 'fr-FR', 'Source language: French. Target: Arabic.'),
]

export const isRtl = (lang: string) => lang.startsWith('ar')
export const pairLangs: Record<PairId, { sourceLang: string; targetLang: string }> = {
  'EN-FR': { sourceLang: 'en-GB', targetLang: 'fr-FR' },
  'EN-AR': { sourceLang: 'en-GB', targetLang: 'ar-SA' },
  'FR-AR': { sourceLang: 'fr-FR', targetLang: 'ar-SA' },
}

export const getScenario = (id: string) => [...scenarios, ...loadGenerated()].find((s) => s.id === id)
export const domainName = (id: DomainId) => domains.find((d) => d.id === id)?.name ?? id
