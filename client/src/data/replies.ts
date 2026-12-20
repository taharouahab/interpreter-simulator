import type { Scenario, Segment } from '../types'

/** Lines spoken by the French-speaking party. text is French, reference is the English interpretation. */
const r = (speaker: string, text: string, reference: string, terms: [string, string][]): Segment =>
  ({ speaker, back: true, text, reference, terms: terms.map(([source, target]) => ({ source, target })) })

// after: index of the English segment this reply follows.
export const replies: Record<string, { after: number; seg: Segment }[]> = {
  'med-chest-pain': [
    { after: 0, seg: r('Patient', "Bonjour docteur. J'ai une douleur dans la poitrine depuis deux jours, surtout quand je monte les escaliers.", 'Good morning, doctor. I have had a pain in my chest for two days, especially when I climb the stairs.', [['poitrine', 'chest'], ['escaliers', 'stairs']]) },
    { after: 2, seg: r('Patient', "Oui, la douleur descend dans le bras gauche, et j'ai parfois des vertiges. Je n'ai pas d'allergie connue.", 'Yes, the pain goes down my left arm, and I sometimes feel dizzy. I have no known allergies.', [['bras gauche', 'left arm'], ['vertiges', 'dizzy'], ['allergie', 'allergies']]) },
  ],
  'legal-witness': [
    { after: 0, seg: r('Witness', "Je comprends. J'ai vu la voiture griller le feu rouge, puis elle a percuté une camionnette.", 'I understand. I saw the car run the red light, and then it hit a van.', [['feu rouge', 'red light'], ['camionnette', 'van']]) },
    { after: 2, seg: r('Witness', "Non, je n'ai pas bien vu le conducteur, il faisait nuit. Je suis prêt à signer ma déclaration.", 'No, I did not see the driver clearly, it was dark. I am ready to sign my statement.', [['conducteur', 'driver'], ['déclaration', 'statement']]) },
  ],
  'comm-housing': [
    { after: 0, seg: r('Client', "Merci. Je suis arrivé il y a un mois et je cherche un logement stable pour ma famille.", 'Thank you. I arrived a month ago and I am looking for stable housing for my family.', [['logement', 'housing'], ['famille', 'family']]) },
    { after: 2, seg: r('Client', "J'ai compris. Je travaille à temps partiel, donc mes revenus peuvent changer d'un mois à l'autre.", 'I understand. I work part-time, so my income may change from one month to the next.', [['temps partiel', 'part-time'], ['revenus', 'income']]) },
  ],
  'hse-toolbox': [
    { after: 0, seg: r('Worker', "Compris. Où peut-on récupérer les chaussures de sécurité si on n'en a pas ?", 'Understood. Where can we get safety boots if we do not have any?', [['chaussures de sécurité', 'safety boots']]) },
    { after: 2, seg: r('Worker', "Et si je vois un danger mais que mon chef n'est pas là, à qui dois-je le signaler ?", 'And if I see a hazard but my supervisor is not there, who should I report it to?', [['danger', 'hazard'], ['chef', 'supervisor']]) },
  ],
  'med-discharge': [
    { after: 0, seg: r('Patient', 'Merci, docteur. Est-ce que je pourrai reprendre le travail rapidement ?', 'Thank you, doctor. Will I be able to go back to work quickly?', [['reprendre le travail', 'go back to work']]) },
    { after: 2, seg: r('Patient', "J'ai très mal le soir. Puis-je prendre du paracétamol avec mon traitement contre l'hypertension ?", 'I am in a lot of pain in the evening. Can I take paracetamol with my treatment for high blood pressure?', [['paracétamol', 'paracetamol'], ["l'hypertension", 'high blood pressure']]) },
  ],
  'legal-theft': [
    { after: 0, seg: r('Member of the public', 'Je m\'appelle Karim Benali, né le douze mars mille neuf cent quatre-vingt-cinq.', 'My name is Karim Benali, born on the twelfth of March nineteen eighty-five.', [['douze mars', 'twelfth of March']]) },
    { after: 2, seg: r('Member of the public', "Il y avait mon téléphone, mon portefeuille et ma carte bancaire. J'ai déjà appelé ma banque.", 'My phone, my wallet and my bank card were in it. I have already called my bank.', [['portefeuille', 'wallet'], ['carte bancaire', 'bank card']]) },
  ],
  'comm-school': [
    { after: 0, seg: r('Parent', "Voici son acte de naissance. Pour le carnet de vaccination, je dois le demander à mon médecin.", 'Here is her birth certificate. As for the vaccination record, I have to ask my doctor for it.', [['acte de naissance', 'birth certificate'], ['carnet de vaccination', 'vaccination record']]) },
    { after: 2, seg: r('Parent', "Elle parle très peu l'anglais. Est-ce que les cours supplémentaires sont vraiment gratuits ?", 'She speaks very little English. Are the additional lessons really free of charge?', [['cours supplémentaires', 'additional lessons'], ['gratuits', 'free of charge']]) },
  ],
  'hse-spill': [
    { after: 0, seg: r('Warehouse worker', "Et si le produit tombe sur ma peau ou dans mes yeux, que dois-je faire ?", 'And if the product gets on my skin or in my eyes, what should I do?', [['peau', 'skin'], ['yeux', 'eyes']]) },
    { after: 2, seg: r('Warehouse worker', 'Où se trouve la poubelle pour les déchets dangereux ?', 'Where is the bin for hazardous waste?', [['déchets dangereux', 'hazardous waste']]) },
  ],
}

/** EN-FR scenarios become a three-party call: requester, French-speaking party, interpreter. */
export function withReplies(sc: Scenario): Scenario {
  const rs = replies[sc.id]
  if (!rs) return sc
  const out: Segment[] = []
  sc.segments.forEach((g, i) => { out.push(g); rs.filter((x) => x.after === i).forEach((x) => out.push(x.seg)) })
  return { ...sc, segments: out, context: sc.context + ' The other party also speaks, in French: interpret into English for them.' }
}
