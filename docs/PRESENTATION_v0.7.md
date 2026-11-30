# Tacivora — Ajustements de présentation v0.7

28 octobre 2026. Cette version corrige les captures, utilise le contour fourni par le porteur et allège les répétitions éditoriales. Le cœur du produit et les conditions d’ouverture aux dossiers réels restent ceux de v0.6.

## Visuels

- Source du contour : pièce jointe codex-clipboard-589be476-bad9-43eb-ba84-78e160d70a70.png, recopiée sans altération dans public/product/iphone-outline-provided.png. SHA-256 des deux fichiers : 47560aaf554d43ee5acacc95b64384fa28c1b6e8fc1084b543c13ef64af30503.
- L’image fournie est un PNG RGB opaque 1500 × 1110 : son damier est imprimé dans les pixels. PhoneCapture.tsx affiche ce raster avec un masque SVG pour ne conserver que le contour et l’îlot. L’écran de démo est composé dessous. Aucun cadre de téléphone n’a été généré par IA et le fichier fourni est conservé intact. Aucun modèle commercial précis d’iPhone n’est affirmé.
- Ancien cadre CSS remplacé dans le héros, la carte mobile et le dialogue d’agrandissement. Horloge et repères de statut constituent l’habillage de la maquette ; l’image intérieure reste une vraie capture d’interface, pas une capture d’iOS ou une application native annoncée.
- Quatre nouvelles captures JPEG, noms terminant par -clean : dossier, entretien et fiche à 1120 × 800 ; recherche mobile à 430 × 873. Les captures sont refaites dans la démo locale avec des données fictives, sans retouche raster des contenus.
- Le paramètre /demo?capture=clean masque les barres de défilement avec CSS au moment de la capture. Il n’active aucun accès serveur, ne contourne aucun droit et ne change pas les données. /demo normal conserve ses styles de défilement. Les captures de la recherche mobile n’affichent plus les barres externe et interne qui apparaissaient dans v0.6.
- Les fichiers portent de nouveaux noms pour éviter la réutilisation d’anciennes images par le cache navigateur. Les versions précédentes et leur archive restent disponibles pour retour arrière.

## Études et FAQ

Une seule mention introductive est conservée : « Ces études ne portent pas sur Tacivora. » Les phrases répétées sur l’absence de preuve de profit/efficacité et le bloc « Ce que ce résultat ne dit pas » sont retirés de la présentation. Les deux questions FAQ redondantes sur la preuve des études et la certification ISO de Tacivora sont retirées. Les autres questions de fonctionnement restent présentes.

Les sources, effectifs, dénominateurs, corrélations, intervalles à 90 % et légendes d’indices illustratifs demeurent. Aucun chiffre n’est transformé en résultat Tacivora ou en gain de rentabilité. Les précisions scientifiques complètes restent dans RECHERCHE_v0.6.md et dans les sources originales. Le simulateur reste une hypothèse explicite à zéro minute par défaut. Cette simplification éditoriale ne remplace pas une mesure lors d’un pilote.

## Certifications et attestations

L’accueil nomme chaque prestataire et sa fonction. Cinq références vérifiables : ISO/IEC 27001:2022 et SOC 2 Type II pour Supabase et Vercel ; SOC 2 Type II pour Clerk. Les badges sont des compositions typographiques originales, sans sceau officiel reproduit. Le titre indique « certifications et attestations de nos prestataires ». Aucun nouveau certificat propre à Tacivora n’a été obtenu ou revendiqué.

Déclarations officielles consultées le 28 octobre 2026 :

- [Supabase — SOC 2](https://supabase.com/docs/guides/security/soc-2-compliance) : conformité Type 2 et audit annuel ; le périmètre ne se transfère pas automatiquement aux systèmes hors de son contrôle. Rapport complet soumis à des conditions d’accès.
- [Vercel — conformité](https://vercel.com/docs/security/compliance) : attestation SOC 2 Type 2 et certification ISO/IEC 27001:2022. Périmètres de ses services, responsabilités applicatives distinctes.
- [Clerk — sécurité](https://clerk.com/security) : statut SOC 2 Type 2, accès au rapport conditionné à une offre éligible. Clerk ne déclare pas de certification ISO 27001 propre. Ne pas confondre Clerk (clerk.com) et le service distinct Clerk.io (clerk.io).
- [Supabase — ISO 27001](https://supabase.com/blog/supabase-is-now-iso-27001-certified) : déclaration ISO/IEC 27001:2022 déjà citée dans v0.6.

SOC 2 est une attestation issue d’un audit, pas une certification ISO. Seules les déclarations publiques sont vérifiées ici, pas les rapports confidentiels complets. Aucun badge RGPD, PCI, HIPAA, SecNumCloud ou agrément français non obtenu n’est ajouté. Aucune inscription à un organisme, formation, achat ou acceptation de conditions n’a été effectuée. La page sécurité conserve les détails de portée.

## Vérification et livraison

37 tests réussis, aucun échec, deux suites PostgreSQL ignorées sans connexion dans cette exécution ; aucun changement de backend. Compilation TypeScript/Vite, rendu du masque, fichiers de capture, galerie et Échap, navigation des études et affichage responsive contrôlés. Les rapports de livraison JSON précisent la version déployée et les contrôles publics.

Les prérequis de pilote réel documentés dans v0.5/v0.6 restent ouverts. Aucune ouverture commerciale, activation de paiement, modification d’authentification ou permission d’usage de vrais dossiers n’est introduite par ces changements de présentation. Pour reprendre : source v0.7, spécification v1.7 et documents de recherche/exploitation existants. Les secrets et sauvegardes privés ne sont pas inclus dans les archives.
