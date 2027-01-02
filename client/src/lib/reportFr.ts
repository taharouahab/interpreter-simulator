// French wording for the report of French → Arabic calls.
const TITLES: Record<string, string> = {
  'med-chest-pain': 'Douleur thoracique chez le médecin généraliste',
  'legal-witness': 'Audition de police : déposition d’un témoin',
  'comm-housing': 'Rendez-vous pour une aide au logement',
  'hse-toolbox': 'Consignes de sécurité sur le chantier',
  'med-discharge': 'Consignes de sortie après une opération',
  'legal-theft': 'Déclaration de vol d’un sac',
  'comm-school': 'Réunion d’inscription scolaire',
  'hse-spill': 'Procédure en cas de déversement chimique',
  'med-diabetes': 'Consultation de suivi du diabète',
  'legal-bail': 'Audience de mise en liberté au tribunal',
  'comm-asylum': 'Entretien de demande d’asile',
  'hse-injury': 'Déclaration d’une blessure légère au travail',
}
/** Built-in scenarios have a French title; generated ones keep their own. */
export const frTitle = (scenarioId: string, fallback: string) => TITLES[scenarioId.replace(/-fr-ar$/, '')] ?? fallback

// Saved reports store the English wording of each check, so it is translated when shown.
const CHECKS: Record<string, string> = {
  'Greets the listener': 'Salue la personne',
  'States your name': 'Donne votre nom',
  'Says your language and that you are the interpreter': 'Annonce votre langue et votre rôle d’interprète',
  'Gives your interpreter ID': 'Donne votre identifiant d’interprète',
  'Says everything is interpreted and kept confidential': 'Précise que tout sera interprété et restera confidentiel',
  'Asks if there is anything else you can assist with': 'Demande si vous pouvez encore aider',
  'Thanks the parties': 'Remercie les interlocuteurs',
  'Says goodbye or wishes a good day': 'Dit au revoir ou souhaite une bonne journée',
}
const LANGUAGES: Record<string, string> = { English: 'Anglais', French: 'Français', Arabic: 'Arabe' }

export function frCheck(label: string): string {
  const m = /^(English|French|Arabic): (.*)$/.exec(label)
  return m ? `${LANGUAGES[m[1]]} : ${CHECKS[m[2]] ?? m[2]}` : CHECKS[label] ?? label
}
