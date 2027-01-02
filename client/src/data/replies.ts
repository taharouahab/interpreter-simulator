import type { Scenario, Segment } from '../types'
import { closers } from './closers'
import { thanks } from './thanks'
import { levelReplies } from './levelScenarios'

/** Lines spoken by the French-speaking party. text is French, reference is the English interpretation. */
const r = (speaker: string, text: string, reference: string, terms: [string, string][]): Segment =>
  ({ speaker, back: true, text, reference, terms: terms.map(([source, target]) => ({ source, target })) })

// after: index of the English segment this reply follows, so every line is answered.
export const replies: Record<string, { after: number; seg: Segment }[]> = {
  ...levelReplies,
  'med-chest-pain': [
    { after: 0, seg: r("Patient", "Bonjour docteur. J'ai une douleur dans la poitrine depuis deux jours, surtout quand je monte les escaliers.", "Good morning, doctor. I have had a pain in my chest for two days, especially when I climb the stairs.", [["poitrine", "chest"], ["escaliers", "stairs"]]) },
    { after: 1, seg: r("Patient", "C'est plutôt une pression, comme si quelque chose m'écrasait la poitrine. Ce n'est pas une douleur vive.", "It is more of a pressure, as if something were crushing my chest. It is not a sharp pain.", [["poitrine", "chest"], ["vive", "sharp"]]) },
    { after: 2, seg: r("Patient", "Oui, la douleur descend dans le bras gauche, et j'ai parfois des vertiges.", "Yes, the pain goes down my left arm, and I sometimes feel dizzy.", [["bras gauche", "left arm"], ["vertiges", "dizzy"]]) },
    { after: 3, seg: r("Patient", "D'accord, faites l'électrocardiogramme. Je n'ai pas d'allergie connue, mais je prends un médicament pour la tension.", "All right, go ahead with the ECG. I have no known allergies, but I take a medication for my blood pressure.", [["l'électrocardiogramme", "ECG"], ["allergie", "allergies"], ["tension", "blood pressure"]]) },
  ],
  'legal-witness': [
    { after: 0, seg: r("Witness", "Je comprends. Je suis d'accord pour répondre à vos questions.", "I understand. I agree to answer your questions.", [["répondre", "answer"], ["questions", "questions"]]) },
    { after: 1, seg: r("Witness", "J'ai vu la voiture griller le feu rouge, puis elle a percuté une camionnette.", "I saw the car run the red light, and then it hit a van.", [["feu rouge", "red light"], ["camionnette", "van"]]) },
    { after: 2, seg: r("Witness", "Non, je n'ai pas bien vu le conducteur, il faisait nuit. Je ne sais pas s'il avait bu.", "No, I did not see the driver clearly, it was dark. I do not know whether he had been drinking.", [["conducteur", "driver"], ["il faisait nuit", "it was dark"]]) },
    { after: 3, seg: r("Witness", "Oui, je comprends. Je suis prêt à signer ma déposition et à témoigner devant le tribunal.", "Yes, I understand. I am ready to sign my statement and to give evidence in court.", [["déposition", "statement"], ["tribunal", "court"]]) },
  ],
  'comm-housing': [
    { after: 0, seg: r("Client", "Merci. Je suis arrivé il y a un mois et je cherche un logement stable pour ma famille.", "Thank you. I arrived a month ago and I am looking for stable housing for my family.", [["logement", "housing"], ["famille", "family"]]) },
    { after: 1, seg: r("Client", "J'ai mon passeport et mon contrat de location, mais je n'ai pas encore de fiches de paie.", "I have my passport and my tenancy agreement, but I do not have any payslips yet.", [["contrat de location", "tenancy agreement"], ["fiches de paie", "payslips"]]) },
    { after: 2, seg: r("Client", "J'ai compris. Je travaille à temps partiel, donc mes revenus peuvent changer d'un mois à l'autre.", "I understand. I work part-time, so my income may change from one month to the next.", [["temps partiel", "part-time"], ["revenus", "income"]]) },
  ],
  'hse-toolbox': [
    { after: 0, seg: r("Worker", "Compris. Où peut-on récupérer des chaussures de sécurité si on n'en a pas ?", "Understood. Where can we get safety boots if we do not have any?", [["chaussures de sécurité", "safety boots"]]) },
    { after: 1, seg: r("Worker", "Est-ce que le harnais est fourni par l'entreprise, et qui vérifie le point d'ancrage ?", "Is the harness provided by the company, and who checks the anchor point?", [["harnais", "harness"], ["point d'ancrage", "anchor point"]]) },
    { after: 2, seg: r("Worker", "Et si je vois un danger mais que mon chef n'est pas là, à qui dois-je le signaler ?", "And if I see a hazard but my supervisor is not there, who should I report it to?", [["danger", "hazard"], ["chef", "supervisor"]]) },
    { after: 3, seg: r("Worker", "Où se trouve le point de rassemblement ? Je suis nouveau sur le chantier.", "Where is the assembly point? I am new on the site.", [["point de rassemblement", "assembly point"], ["chantier", "site"]]) },
  ],
  'med-discharge': [
    { after: 0, seg: r("Patient", "Merci, docteur. Est-ce que je pourrai reprendre le travail rapidement ?", "Thank you, doctor. Will I be able to go back to work quickly?", [["reprendre le travail", "go back to work"]]) },
    { after: 1, seg: r("Patient", "Je travaille dans un entrepôt, je soulève souvent des cartons lourds. Combien de temps dois-je attendre ?", "I work in a warehouse and often lift heavy boxes. How long do I have to wait?", [["entrepôt", "warehouse"], ["cartons", "boxes"]]) },
    { after: 2, seg: r("Patient", "J'ai très mal le soir. Puis-je prendre du paracétamol avec mon traitement contre l'hypertension ?", "I am in a lot of pain in the evening. Can I take paracetamol with my treatment for high blood pressure?", [["paracétamol", "paracetamol"], ["l'hypertension", "high blood pressure"]]) },
    { after: 3, seg: r("Patient", "D'accord, le quatorze janvier. Et si j'ai une question avant, puis-je vous appeler ?", "All right, the fourteenth of January. And if I have a question before then, can I call you?", [["quatorze janvier", "fourteenth of January"]]) },
  ],
  'legal-theft': [
    { after: 0, seg: r("Member of the public", "Je m'appelle Karim Benali, né le douze mars mille neuf cent quatre-vingt-cinq.", "My name is Karim Benali, born on the twelfth of March nineteen eighty-five.", [["douze mars", "twelfth of March"]]) },
    { after: 1, seg: r("Member of the public", "Je l'ai vu pour la dernière fois dans le bus numéro douze, vers huit heures du matin. Je l'avais posé à côté de moi.", "I last saw it on the number twelve bus at around eight in the morning. I had put it down next to me.", [["numéro douze", "number twelve"], ["huit heures", "eight"]]) },
    { after: 2, seg: r("Member of the public", "Il y avait mon téléphone, mon portefeuille et ma carte bancaire. J'ai déjà appelé ma banque.", "My phone, my wallet and my bank card were in it. I have already called my bank.", [["portefeuille", "wallet"], ["carte bancaire", "bank card"]]) },
    { after: 3, seg: r("Member of the public", "Merci. Je garde le numéro de référence pour mon assurance.", "Thank you. I will keep the reference number for my insurance.", [["numéro de référence", "reference number"], ["assurance", "insurance"]]) },
  ],
  'comm-school': [
    { after: 0, seg: r("Parent", "Voici son acte de naissance. Pour le carnet de vaccination, je dois le demander à mon médecin.", "Here is her birth certificate. As for the vaccination record, I have to ask my doctor for it.", [["acte de naissance", "birth certificate"], ["carnet de vaccination", "vaccination record"]]) },
    { after: 1, seg: r("Parent", "Très bien, elle commencera lundi. Je préviendrai l'école avant neuf heures si elle est absente.", "Very good, she will start on Monday. I will inform the school before nine if she is absent.", [["lundi", "Monday"], ["absente", "absent"]]) },
    { after: 2, seg: r("Parent", "Elle parle très peu anglais. Est-ce que les cours supplémentaires sont vraiment gratuits ?", "She speaks very little English. Are the additional lessons really free of charge?", [["cours supplémentaires", "additional lessons"], ["gratuits", "free of charge"]]) },
    { after: 3, seg: r("Parent", "Je viendrai à la réunion de parents. Quand recevrons-nous le bulletin scolaire ?", "I will come to the parents' meeting. When will we receive the school report?", [["réunion de parents", "parents' meeting"], ["bulletin scolaire", "school report"]]) },
  ],
  'hse-spill': [
    { after: 0, seg: r("Warehouse worker", "Et si j'ai du produit sur la peau ou dans les yeux, que dois-je faire ?", "And if the product gets on my skin or in my eyes, what should I do?", [["peau", "skin"], ["yeux", "eyes"]]) },
    { after: 1, seg: r("Warehouse worker", "Où peut-on trouver la fiche de données de sécurité ? Et qui fournit les lunettes de protection ?", "Where can we find the safety data sheet? And who provides the goggles?", [["fiche de données de sécurité", "safety data sheet"], ["lunettes de protection", "goggles"]]) },
    { after: 2, seg: r("Warehouse worker", "Où se trouve la poubelle pour les déchets dangereux ?", "Where is the bin for hazardous waste?", [["déchets dangereux", "hazardous waste"]]) },
    { after: 3, seg: r("Warehouse worker", "Et si mon superviseur n'est pas là, à qui dois-je remettre le formulaire d'incident ?", "And if my supervisor is not there, who do I give the incident form to?", [["formulaire d'incident", "incident form"], ["superviseur", "supervisor"]]) },
  ],
}

/** EN-FR scenarios become a three-party call: requester, French-speaking party, interpreter. */
export function withReplies(sc: Scenario): Scenario {
  const rs = replies[sc.id]
  if (!rs) return sc
  const out: Segment[] = []
  sc.segments.forEach((g, i) => { out.push(g); rs.filter((x) => x.after === i).forEach((x) => out.push(x.seg)) })
  const c = closers[sc.id]
  if (c) out.push({ speaker: sc.segments[0].speaker, text: c.en, reference: c.fr, terms: c.terms.map(([en, fr]) => ({ source: en, target: fr })) })
  const th = thanks[sc.id]
  if (c && th) out.push({ speaker: rs[0].seg.speaker, back: true, text: th.fr, reference: th.en, terms: [] })
  return { ...sc, segments: out, context: sc.context + ' The other party also speaks, in French: interpret into English for them.' }
}
