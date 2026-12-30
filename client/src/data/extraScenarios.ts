import type { Scenario } from '../types'

const base = { pair: 'EN-FR' as const, sourceLang: 'en-GB', targetLang: 'fr-FR' }

export const extraEnFr: Scenario[] = [
  {
    ...base, id: "med-discharge", domain: "medical", level: "Advanced",
    title: "Discharge instructions after surgery",
    context: "A surgeon explains discharge instructions to a patient after an appendectomy. Keep every number, duration and warning sign exact.",
    segments: [
      { speaker: "Surgeon", text: "The operation went well. The stitches will dissolve by themselves, so you do not need to have them removed.",
        reference: "L'opération s'est bien passée. Les points de suture se résorberont d'eux-mêmes, vous n'aurez donc pas besoin de les faire retirer.",
        terms: [{ source: "stitches", target: "points de suture" }, { source: "dissolve", target: "résorberont" }] },
      { speaker: "Surgeon", text: "Keep the wound clean and dry for forty-eight hours, and do not lift anything heavier than five kilograms for six weeks.",
        reference: "Gardez la plaie propre et sèche pendant quarante-huit heures, et ne soulevez aucune charge de plus de cinq kilos pendant six semaines.",
        terms: [{ source: "wound", target: "plaie" }, { source: "forty-eight hours", target: "quarante-huit heures" }, { source: "five kilograms", target: "cinq kilos" }] },
      { speaker: "Surgeon", text: "Wait the full six weeks before you lift heavy boxes at work. Take one tablet of paracetamol every six hours if you are in pain, but stop and call us immediately if you develop a fever above thirty-eight degrees or if the wound becomes red or swollen.",
        reference: "Attendez six semaines complètes avant de soulever des cartons lourds au travail. Prenez un comprimé de paracétamol toutes les six heures en cas de douleur, mais arrêtez et appelez-nous immédiatement si vous avez une fièvre supérieure à trente-huit degrés ou si la plaie devient rouge ou gonflée.",
        terms: [{ source: "tablet", target: "comprimé" }, { source: "fever", target: "fièvre" }, { source: "swollen", target: "gonflée" }] },
      { speaker: "Surgeon", text: "Yes, you can take paracetamol with your blood pressure medicine, at the dose I have just given you. You can shower after two days, but no baths or swimming until your follow-up appointment, which is booked for the fourteenth of January.",
        reference: "Oui, vous pouvez prendre du paracétamol avec votre traitement contre l'hypertension, à la dose que je viens de vous indiquer. Vous pourrez prendre une douche après deux jours, mais pas de bain ni de piscine avant votre rendez-vous de contrôle, fixé au quatorze janvier.",
        terms: [{ source: "shower", target: "douche" }, { source: "follow-up appointment", target: "rendez-vous de contrôle" }, { source: "fourteenth of January", target: "quatorze janvier" }] },
    ],
  },
  {
    ...base, id: "legal-theft", domain: "legal", level: "Beginner",
    title: "Reporting a stolen bag",
    context: "A police officer takes a report from a member of the public whose bag was stolen on a bus.",
    segments: [
      { speaker: "Officer", text: "Good afternoon. I will take your report about the stolen bag. First, can I have your full name and date of birth?",
        reference: "Bonjour. Je vais enregistrer votre déclaration concernant le sac volé. Tout d'abord, puis-je avoir votre nom complet et votre date de naissance ?",
        terms: [{ source: "report", target: "déclaration" }, { source: "date of birth", target: "date de naissance" }] },
      { speaker: "Officer", text: "Where and when did you last see the bag, and what was inside it?",
        reference: "Où et quand avez-vous vu votre sac pour la dernière fois, et que contenait-il ?",
        terms: [{ source: "bag", target: "sac" }] },
      { speaker: "Officer", text: "Was anything valuable in the bag, such as a phone, a wallet or bank cards? If so, please contact your bank immediately to block them.",
        reference: "Y avait-il des objets de valeur dans le sac, comme un téléphone, un portefeuille ou des cartes bancaires ? Si oui, veuillez contacter immédiatement votre banque pour les bloquer.",
        terms: [{ source: "wallet", target: "portefeuille" }, { source: "bank cards", target: "cartes bancaires" }, { source: "block", target: "bloquer" }] },
      { speaker: "Officer", text: "I will give you a reference number. Keep it safe, because you will need it for your insurance claim.",
        reference: "Je vais vous donner un numéro de référence. Conservez-le précieusement, car vous en aurez besoin pour votre demande d'indemnisation auprès de l'assurance.",
        terms: [{ source: "reference number", target: "numéro de référence" }, { source: "insurance claim", target: "demande d'indemnisation" }] },
    ],
  },
  {
    ...base, id: "comm-school", domain: "community", level: "Intermediate",
    title: "School enrolment meeting",
    context: "A school administrator enrols a newly arrived family's daughter and explains how the school works.",
    segments: [
      { speaker: "Administrator", text: "Thank you for coming. To enrol your daughter, we need her birth certificate, proof of address and her vaccination record.",
        reference: "Merci de votre présence. Pour inscrire votre fille, nous avons besoin de son acte de naissance, d'un justificatif de domicile et de son carnet de vaccination.",
        terms: [{ source: "birth certificate", target: "acte de naissance" }, { source: "proof of address", target: "justificatif de domicile" }, { source: "vaccination record", target: "carnet de vaccination" }] },
      { speaker: "Administrator", text: "She will start next Monday, and classes begin at eight thirty. Parents must inform the school before nine if a child is absent.",
        reference: "Elle commencera lundi prochain, et les cours débutent à huit heures trente. Les parents doivent prévenir l'école avant neuf heures si un enfant est absent.",
        terms: [{ source: "classes", target: "cours" }, { source: "absent", target: "absent" }] },
      { speaker: "Administrator", text: "Your daughter will be assessed in her first week, and if she needs extra support with the language, the school will arrange additional lessons free of charge.",
        reference: "Votre fille sera évaluée durant sa première semaine, et si elle a besoin d'un soutien supplémentaire en langue, l'école organisera des cours supplémentaires gratuits.",
        terms: [{ source: "extra support", target: "soutien supplémentaire" }, { source: "free of charge", target: "gratuits" }] },
      { speaker: "Administrator", text: "Yes, the extra lessons are completely free of charge. There is also a parents' meeting on the first Thursday of every month.",
        reference: "Oui, ces cours supplémentaires sont entièrement gratuits. Une réunion de parents a également lieu le premier jeudi de chaque mois.",
        terms: [{ source: "free of charge", target: "gratuits" }, { source: "parents' meeting", target: "réunion de parents" }] },

    ],
  },
  {
    ...base, id: "hse-spill", domain: "hse", level: "Intermediate",
    title: "Chemical spill procedure",
    context: "A safety officer trains new warehouse staff on what to do when a chemical spill occurs.",
    segments: [
      { speaker: "Safety officer", text: "If you spill a chemical, do not try to clean it up on your own. Warn the people around you and keep them away from the area.",
        reference: "Si vous renversez un produit chimique, n'essayez pas de le nettoyer seul. Prévenez les personnes autour de vous et éloignez-les de la zone.",
        terms: [{ source: "spill", target: "renversez" }, { source: "chemical", target: "produit chimique" }] },
      { speaker: "Safety officer", text: "If it gets on your skin or in your eyes, rinse with running water for at least fifteen minutes and call for help. Check the safety data sheet to identify the substance, and put on gloves, goggles and a respirator before approaching.",
        reference: "En cas de contact avec la peau ou les yeux, rincez à l'eau courante pendant au moins quinze minutes et appelez à l'aide. Consultez la fiche de données de sécurité pour identifier la substance, et mettez des gants, des lunettes de protection et un respirateur avant de vous approcher.",
        terms: [{ source: "safety data sheet", target: "fiche de données de sécurité" }, { source: "goggles", target: "lunettes de protection" }, { source: "respirator", target: "respirateur" }] },
      { speaker: "Safety officer", text: "The data sheets are in the red folder by the entrance, and the store supplies the goggles. Contain the spill with absorbent pads, never with water, and place the used pads in the labelled hazardous waste bin.",
        reference: "Les fiches de données sont dans le classeur rouge près de l'entrée, et le magasin fournit les lunettes. Contenez le déversement avec des tampons absorbants, jamais avec de l'eau, et placez les tampons usagés dans le bac à déchets dangereux étiqueté.",
        terms: [{ source: "absorbent pads", target: "tampons absorbants" }, { source: "hazardous waste", target: "déchets dangereux" }] },
      { speaker: "Safety officer", text: "The hazardous waste bin is next to the chemical store. Once the area is safe, report the incident to your supervisor and complete an incident form before the end of your shift.",
        reference: "La poubelle pour les déchets dangereux se trouve à côté du local des produits chimiques. Une fois la zone sécurisée, signalez l'incident à votre responsable et remplissez un formulaire d'incident avant la fin de votre poste.",
        terms: [{ source: "supervisor", target: "responsable" }, { source: "incident form", target: "formulaire d'incident" }, { source: "shift", target: "poste" }] },
    ],
  },
]

export const extraAr: Record<string, { text: string; terms: string[] }[]> = {
  "med-discharge": [
    { text: "مرت العملية بشكل جيد. ستذوب الغرز من تلقاء نفسها، لذلك لا تحتاج إلى إزالتها.", terms: ["الغرز", "ستذوب"] },
    { text: "حافظ على الجرح نظيفاً وجافاً لمدة ثماني وأربعين ساعة، ولا تحمل أي شيء يزيد وزنه على خمسة كيلوغرامات لمدة ستة أسابيع.", terms: ["الجرح", "ثماني وأربعين ساعة", "خمسة كيلوغرامات"] },
    { text: "انتظر ستة أسابيع كاملة قبل رفع الصناديق الثقيلة في العمل. تناول قرصاً من الباراسيتامول كل ست ساعات عند الشعور بالألم، لكن توقف واتصل بنا فوراً إذا أصبت بحمى تزيد على ثمانٍ وثلاثين درجة أو إذا أصبح الجرح أحمر أو متورماً.", terms: ["قرص", "حمى", "متورم"] },
    { text: "نعم، يمكنك تناول الباراسيتامول مع دواء ضغط الدم، بالجرعة التي ذكرتها لك. يمكنك الاستحمام بالدش بعد يومين، لكن تجنّب الاستحمام في حوض الاستحمام والسباحة إلى حين موعد المراجعة الطبية المحدد في الرابع عشر من يناير.", terms: ["الدش", "موعد المراجعة", "الرابع عشر من يناير"] },
  ],
  "legal-theft": [
    { text: "مساء الخير. سأسجل بلاغك بشأن الحقيبة المسروقة. أولاً، هل يمكنني الحصول على اسمك الكامل وتاريخ ميلادك؟", terms: ["بلاغ", "تاريخ ميلاد"] },
    { text: "أين ومتى رأيت حقيبتك آخر مرة، وماذا كان بداخلها؟", terms: ["حقيبة"] },
    { text: "هل كان في الحقيبة أي شيء ثمين، مثل هاتف أو محفظة أو بطاقات مصرفية؟ إذا كان الأمر كذلك، يُرجى الاتصال بمصرفك فوراً لتعطيل البطاقات.", terms: ["محفظة", "بطاقات مصرفية", "تعطيل"] },
    { text: "سأعطيك رقمًا مرجعيًا. احتفظ به جيداً، لأنك ستحتاج إليه لتقديم مطالبة لدى شركة التأمين.", terms: ["مرجعي", "مطالبة"] },
  ],
  "comm-school": [
    { text: "شكراً لحضورك. لتسجيل ابنتك نحتاج إلى شهادة ميلادها وإثبات العنوان وسجل التطعيم الخاص بها.", terms: ["شهادة ميلاد", "إثبات العنوان", "سجل التطعيم"] },
    { text: "ستبدأ ابنتك الدراسة يوم الاثنين القادم، وتبدأ الدروس في الساعة الثامنة والنصف. يجب على أولياء الأمور إبلاغ المدرسة قبل الساعة التاسعة إذا تغيّب طفل.", terms: ["الدروس", "تغيب"] },
    { text: "ستُقيَّم ابنتك خلال أسبوعها الأول، وإذا احتاجت إلى دعم إضافي في اللغة، فستنظم المدرسة دروساً إضافية مجانية.", terms: ["دعم إضافي", "مجانية"] },
    { text: "نعم، الدروس الإضافية مجانية تماماً. كما يُعقد اجتماع لأولياء الأمور في أول يوم خميس من كل شهر.", terms: ["مجانية", "اجتماع لأولياء الأمور"] },
  ],
  "hse-spill": [
    { text: "إذا سكبت مادة كيميائية، فلا تحاول تنظيفها بمفردك. حذّر الأشخاص من حولك وأبعدهم عن المنطقة.", terms: ["سكب", "كيميائية"] },
    { text: "إذا لامست المادة جلدك أو عينيك، فاغسلها بالماء الجاري لمدة خمس عشرة دقيقة على الأقل واطلب المساعدة. راجع صحيفة بيانات السلامة لتحديد المادة، وارتدِ القفازات ونظارات الوقاية وجهاز تنفّس قبل الاقتراب.", terms: ["صحيفة بيانات السلامة", "نظارات الوقاية", "جهاز تنفس"] },
    { text: "أوراق بيانات السلامة في الملف الأحمر بجانب المدخل، والمخزن يوفر النظارات الواقية. احتوِ التسرب باستخدام وسادات ماصة، وليس بالماء أبداً، وضع الوسادات المستعملة في حاوية النفايات الخطرة المخصصة والموسومة.", terms: ["وسادات ماصة", "النفايات الخطرة"] },
    { text: "حاوية النفايات الخطرة موجودة بجانب مخزن المواد الكيميائية. بعد تأمين المنطقة، أبلغ مشرفك بالحادث واملأ نموذج الحادث قبل نهاية ورديتك.", terms: ["مشرف", "نموذج الحادث", "وردية"] },
  ],
}
