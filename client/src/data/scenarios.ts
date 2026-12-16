import type { Scenario, DomainId } from '../types'

export const domains: { id: DomainId; icon: string; name: string; detail: string }[] = [
  { id: 'medical', icon: '✚', name: 'Medical', detail: 'Consultations, emergencies and patient care' },
  { id: 'legal', icon: '⚖', name: 'Legal', detail: 'Police interviews, hearings and statements' },
  { id: 'community', icon: '◎', name: 'Community', detail: 'Social services, education and immigration' },
  { id: 'hse', icon: '⛑', name: 'HSE & Industrial', detail: 'Safety briefings, incidents and risk assessments' },
]

const base = { pair: 'EN-FR' as const, sourceLang: 'en-GB', targetLang: 'fr-FR' }

export const scenarios: Scenario[] = [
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
        reference: "Je vais prendre votre tension et organiser un électrocardiogramme. Êtes-vous allergique à un médicament ?",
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
        reference: "Bienvenue. Aujourd'hui, nous allons remplir votre demande d'allocation logement.", terms: [{ source: 'housing benefit', target: 'allocation logement', note: 'ou « aide au logement »' }] },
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
      { speaker: 'Supervisor', text: 'Everyone must wear a hard hat, high-visibility clothing and safety boots at all times on site.',
        reference: "Tout le monde doit porter un casque, des vêtements haute visibilité et des chaussures de sécurité à tout moment sur le chantier.",
        terms: [{ source: 'hard hat', target: 'casque' }, { source: 'high-visibility', target: 'haute visibilité' }, { source: 'safety boots', target: 'chaussures de sécurité' }] },
      { speaker: 'Supervisor', text: 'Anyone working at height must use a harness clipped to an approved anchor point. No exceptions.',
        reference: "Toute personne travaillant en hauteur doit utiliser un harnais fixé à un point d'ancrage homologué. Aucune exception.",
        terms: [{ source: 'at height', target: 'en hauteur' }, { source: 'harness', target: 'harnais' }, { source: 'anchor point', target: "point d'ancrage" }] },
      { speaker: 'Supervisor', text: 'If you see a hazard, stop work immediately and report it. A near miss must be logged before the end of the shift.',
        reference: "Si vous repérez un danger, arrêtez immédiatement le travail et signalez-le. Un presque-accident doit être consigné avant la fin du poste.",
        terms: [{ source: 'hazard', target: 'danger', note: 'ou « risque »' }, { source: 'near miss', target: 'presque-accident', note: 'ou « quasi-accident »' }, { source: 'shift', target: 'poste', note: 'ou « service »' }] },
      { speaker: 'Supervisor', text: 'In case of fire, raise the alarm, use the nearest emergency exit and go to the assembly point. Do not use the lifts.',
        reference: "En cas d'incendie, déclenchez l'alarme, utilisez la sortie de secours la plus proche et rendez-vous au point de rassemblement. N'utilisez pas les ascenseurs.",
        terms: [{ source: 'raise the alarm', target: "déclencher l'alarme" }, { source: 'emergency exit', target: 'sortie de secours' }, { source: 'assembly point', target: 'point de rassemblement' }] },
    ],
  },
]

export const getScenario = (id: string) => scenarios.find((s) => s.id === id)
export const domainName = (id: DomainId) => domains.find((d) => d.id === id)?.name ?? id
