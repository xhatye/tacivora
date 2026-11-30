export type HelpArticle = {
  id: string;
  title: string;
  intro?: string;
  steps?: string[];
  note?: string;
  link?: {label: string; href: string};
  keywords?: string;
};

export const helpSections: {id: string; title: string; description: string; articles: HelpArticle[]}[] = [
  {
    id: 'demarrer',
    title: 'Premiers pas',
    description: 'Créez une passation, documentez le dossier et faites relire les consignes.',
    articles: [
      {
        id: 'premiere-passation',
        title: 'Comment créer ma première passation ?',
        steps: [
          'Créez votre compte et votre cabinet. Pour vous entraîner, ajoutez un dossier fictif.',
          'Dans Paramètres du cabinet, ouvrez Équipe & accès pour attribuer aux collègues les droits sur les dossiers à transmettre.',
          'Dans Passations, choisissez Créer une passation. Sélectionnez les dossiers, puis désignez le collègue qui transmet, le repreneur et le responsable de la validation.',
        ],
        link: {label: 'Suivre une première passation en démo', href: '/decouvrir'},
        keywords: 'démarrage commencer inscription configurer créer cabinet nouveau onboarding',
      },
      {
        id: 'documenter-une-consigne',
        title: 'Comment documenter une consigne ?',
        intro: 'Ouvrez le dossier client puis Compléter l’entretien. Expliquez par exemple où le client dépose ses pièces ou quel contrôle votre collègue doit refaire.',
        steps: [
          'Enregistrez vos réponses. Une réponse de trente caractères ou plus peut servir à préparer un brouillon.',
          'Utilisez Structurer les brouillons pour préparer les fiches. Relisez la proposition et vérifiez la source avant de la soumettre.',
        ],
        keywords: 'ajouter écrire fiche entretien passation expliquer méthode brouillon',
      },
      {
        id: 'valider-une-fiche',
        title: 'Qui peut valider une fiche ?',
        intro: 'Un administrateur ou un chef de mission ayant accès au dossier peut valider une fiche rédigée par un autre membre.',
        steps: [
          'Dans À valider, ouvrez la fiche et comparez son contenu aux sources.',
          'Confirmez la vérification puis sélectionnez Valider cette version. Le collègue qui reprend pourra consulter la fiche publiée.',
        ],
        keywords: 'validation relecture publier publication soumis auteur brouillon',
      },
      {
        id: 'importer-un-document',
        title: 'Quels documents puis-je ajouter comme sources ?',
        intro: 'Dans Importer, choisissez un document TXT, Markdown, PDF avec du texte sélectionnable ou DOCX. Le logiciel accepte jusqu’à 20 documents par lot et 1 Mo par fichier.',
        note: 'Le texte est extrait sur votre appareil. Seul le texte est conservé dans la source. Un PDF constitué uniquement d’images ne peut pas être lu.',
        keywords: 'télécharger joindre pièces documents formats scan fichier importation GED',
      },
    ],
  },
  {
    id: 'reprise',
    title: 'Reprendre un dossier',
    description: 'Retrouvez quoi faire, d’où vient la consigne et ce qui manque encore.',
    articles: [
      {
        id: 'preparer-la-tva',
        title: 'Comment organiser une reprise TVA ?',
        steps: [
          'Dans Passations, ouvrez le dossier puis sélectionnez Organiser ce dossier.',
          'Activez Suivre la TVA pour ce dossier. Renseignez la période, l’échéance confirmée par le cabinet et l’état des pièces.',
          'Indiquez la prochaine action et son responsable. Ajoutez le dernier contrôle et associez la fiche validée que le repreneur devra consulter.',
        ],
        link: {label: 'Essayer la reprise TVA guidée', href: '/demo?parcours=tva'},
        keywords: 'portefeuille TVA échéance période échéances pièces justificatifs responsable organiser préparer',
      },
      {
        id: 'importer-un-portefeuille-tva',
        title: 'Comment importer un portefeuille TVA ?',
        intro: 'Dans Reprise TVA, sélectionnez Importer un portefeuille. Choisissez un fichier XLSX, XLS, ODS, CSV ou TSV, puis créez une passation ou complétez une passation en préparation.',
        steps: [
          'Associez les colonnes Référence dossier et Nom du dossier. Vous pouvez aussi associer le responsable, la période, l’échéance, les pièces et le dernier contrôle.',
          'Vérifiez les dossiers reconnus, les doublons et les échéances dans l’aperçu avant l’import. Les champs déjà remplis sont conservés.',
          'Après l’import, ouvrez À régler avant la reprise pour attribuer les dossiers et compléter les fiches ou les dates.',
        ],
        link: {label: 'Télécharger un exemple Excel fictif', href: '/examples/portefeuille-tva.xlsx'},
        keywords: 'excel xlsx import portefeuille références colonnes doublons conformité échéance préparation',
      },
      {
        id: 'planifier-un-remplacement',
        title: 'Comment planifier un remplacement temporaire ?',
        intro: 'Dans Reprise TVA, sélectionnez une passation active puis Planifier un remplacement. Choisissez le collègue, les dates incluses et les dossiers qu’il peut déjà consulter.',
        steps: [
          'Le remplaçant ouvre Mes dossiers et confirme la prise en charge pendant la période.',
          'Dans le journal du remplacement, il indique les actions terminées et les points à reprendre.',
          'Au retour, le titulaire ou un responsable clôt le remplacement. Le journal et les points ouverts restent consultables dans le dossier.',
        ],
        keywords: 'absence congés congé relais remplaçant titulaire temporaire journal retour passation',
      },
      {
        id: 'retrouver-une-priorite',
        title: 'Par quoi commencer quand je reprends un portefeuille TVA ?',
        intro: 'Ouvrez Reprise TVA et choisissez Mes dossiers pour retrouver votre portefeuille. Les filtres Prioritaires, À compléter et À relire vous aident à décider par quel dossier commencer.',
        steps: [
          'Ouvrez un dossier pour lire l’échéance et la prochaine action, puis sélectionnez Voir la source.',
          'Vérifiez les pièces et le dernier contrôle. Si une pièce est attendue, Préparer la relance fournit un brouillon à relire et à copier dans votre messagerie.',
        ],
        keywords: 'portefeuille mes reprises TVA première action priorité pièces manquantes relance demande',
      },
      {
        id: 'recherche-sourcee',
        title: 'Comment retrouver une consigne et vérifier sa source ?',
        intro: 'Dans Recherche sourcée, choisissez le dossier et posez votre question. Ouvrez la fiche citée pour vérifier le passage et retrouver le document ou l’entretien associé.',
        note: 'Si la consigne manque, ouvrez Questions de reprise dans le dossier pour demander une précision à votre équipe.',
        keywords: 'chercher assistante assistant chat réponse confirmer preuve citation document provenance',
      },
      {
        id: 'confirmer-la-reception',
        title: 'Comment confirmer que j’ai repris un dossier ?',
        intro: 'Depuis le dossier, ouvrez Vérifier la reprise puis Réception du dossier. Terminez les actions qui vous sont attribuées et faites préciser les questions encore ouvertes.',
        note: 'Décrivez votre démarche lorsqu’une mise en situation est proposée, puis confirmez la réception de cette version. Si le dossier est modifié par la suite, Tacivora peut vous demander une nouvelle confirmation.',
        keywords: 'checklist reçu réception valider prise en charge réception confirmée terminer clôturer',
      },
    ],
  },
  {
    id: 'equipe',
    title: 'Équipe et accès',
    description: 'Invitez vos collègues, gérez les rôles et retrouvez votre espace.',
    articles: [
      {
        id: 'inviter-un-collegue',
        title: 'Comment inviter un collègue et lui donner accès à ses dossiers ?',
        intro: 'L’administrateur ouvre Paramètres du cabinet puis Équipe & accès et choisit Inviter un collègue. Il indique l’adresse du destinataire, son rôle et les dossiers qu’il pourra consulter.',
        note: 'Pour modifier les droits d’un membre existant, sélectionnez Gérer à côté de son nom dans la liste des membres.',
        keywords: 'partager nouvel utilisateur collaborateur permissions périmètre inviter invitation',
      },
      {
        id: 'invitation-bloquee',
        title: 'Que faire si une invitation a expiré ou ne fonctionne pas ?',
        intro: 'Connectez-vous avec l’adresse vérifiée à laquelle l’invitation a été envoyée. Le lien est personnel, valable sept jours et utilisable une seule fois.',
        note: 'Si le lien a expiré, que l’adresse est incorrecte ou que l’e-mail n’arrive pas, demandez à l’administrateur de vérifier l’invitation. Il peut révoquer un lien encore en attente et créer une nouvelle invitation. Le nouveau lien peut être copié au moment de sa création.',
        keywords: 'lien expiration expirée mail courriel code invitation connexion bloqué spam',
      },
      {
        id: 'retrouver-mon-compte',
        title: 'Comment retrouver l’accès à mon compte ?',
        intro: 'Ouvrez Connexion avec l’adresse qui vous donne accès au cabinet et suivez l’option de récupération proposée. Si vous attendiez un code, vérifiez l’adresse saisie et le dossier des courriers indésirables.',
        link: {label: 'Ouvrir la page de connexion', href: '/connexion'},
        keywords: 'mot de passe oublié réinitialiser perte accès code connexion compte adresse récupération',
      },
      {
        id: 'dossier-introuvable',
        title: 'Pourquoi un dossier ne s’affiche-t-il pas ?',
        intro: 'Vérifiez que vous êtes connecté à votre cabinet avec le bon compte. Demandez ensuite à votre administrateur de vérifier votre accès au dossier et votre rôle.',
        note: 'Dans Reprise TVA, vérifiez aussi la passation sélectionnée et les filtres actifs.',
        keywords: 'voir absent introuvable visible permissions accès perdu dossier affichage',
      },
      {
        id: 'modifications-et-appareils',
        title: 'Comment retrouver mon travail ou résoudre un conflit de version ?',
        intro: 'Dans l’espace du cabinet, reconnectez-vous avec le même compte depuis votre autre appareil. La démo publique conserve ses modifications dans le navigateur où vous l’avez ouverte.',
        note: 'Si Tacivora signale une version plus récente, copiez votre texte si nécessaire, puis actualisez les données et comparez-les avant de modifier la fiche à nouveau.',
        keywords: 'sauvegarde synchroniser refresh contenu changé actualiser modification erreur autre ordinateur navigateur',
      },
    ],
  },
  {
    id: 'donnees',
    title: 'Données et abonnement',
    description: 'Comprenez le mode documentaire, les essais IA et la gestion de l’abonnement.',
    articles: [
      {
        id: 'dossiers-reels',
        title: 'Quand puis-je créer des dossiers clients réels ?',
        intro: 'L’espace doit afficher que l’accès aux dossiers réels est autorisé. Cela dépend de l’abonnement du cabinet et de l’acceptation de l’accord de traitement par un représentant habilité.',
        note: 'Ajoutez uniquement les informations utiles à la passation. Les pièces comptables originales, les pièces d’identité et les identifiants bancaires restent dans vos outils habituels.',
        link: {label: 'Consulter l’accord de traitement', href: '/accord-traitement'},
        keywords: 'ouvrir dossier client réel confidentialité sous-traitant données documents accès accord',
      },
      {
        id: 'gemma',
        title: 'Quand Gemma intervient-il dans Tacivora ?',
        intro: 'Gemma de Google, hébergé sur Cloudflare Workers AI, intervient dans le chat public et certaines démonstrations fictives. Dans l’espace du cabinet, un administrateur peut activer les essais dans IA & préparation du pilote si le service est disponible.',
        note: 'Pour les dossiers réels, la recherche documentaire utilise les fiches validées accessibles au membre. Évitez de saisir des données client dans le chat public.',
        link: {label: 'Lire la section sur l’intelligence artificielle', href: '/securite#intelligence-artificielle'},
        keywords: 'intelligence artificielle IA google gemma modèle chatbot confidentialité données réelles',
      },
      {
        id: 'factures-et-abonnement',
        title: 'Où retrouver mes factures ou gérer l’abonnement ?',
        intro: 'L’administrateur ouvre Paramètres du cabinet puis Abonnement & factures. Gérer l’abonnement et les factures ouvre le portail Stripe lorsque le compte de facturation est configuré.',
        link: {label: 'Comparer les offres', href: '/tarifs'},
        keywords: 'résilier renouvellement carte bancaire paiement facture tarifs prix payer changer offre billing',
      },
      {
        id: 'exporter-les-donnees',
        title: 'Comment exporter les données de mon cabinet ?',
        intro: 'L’administrateur peut télécharger une copie depuis Paramètres du cabinet puis Export & effacement. Les options d’export par dossier sont disponibles selon vos droits.',
        link: {label: 'Comprendre la sécurité et les accès', href: '/securite'},
        keywords: 'exporter télécharger backup supprimer données copie RGPD accès export sauvegarder effacer sécurité',
      },
    ],
  },
];

export const helpSearchTerms = (text: string) => text.toLocaleLowerCase('fr')
  .normalize('NFD').replace(/\p{M}/gu, '').match(/[a-z0-9]+/g) || [];

const searchStopWords = new Set(['avec','chez','comment','dans','des','du','en','est','et','faire','faut','la','le','les','mon','mes','ou','par','pour','que','qui','quoi','sur','un','une','vous']);
export function searchHelp(query: string) {
  const words = helpSearchTerms(query).filter(word => word.length > 1 && !searchStopWords.has(word));
  if (!words.length) return query.trim() ? [] : helpSections;
  return helpSections.map(section => ({
    ...section,
    articles: section.articles.filter(article => {
      const titleAndTags = [article.title, article.keywords, section.title].filter(Boolean).join(' ');
      const text = helpSearchTerms([titleAndTags, article.intro, ...(article.steps || []), article.note].filter(Boolean).join(' '));
      return words.every(word => {
        const prefix = word.length > 4 ? word.replace(/s$/, '') : word;
        return text.some(term => word.length === 2 ? term === word : term.startsWith(prefix));
      });
    }),
  })).filter(section => section.articles.length);
}

