# Tacivora — Sources, graphiques et confiance v0.6

Vérification : 28 octobre 2026. Sélection ciblée de publications primaires, pas une revue systématique ni une nouvelle méta-analyse. Aucun des travaux ci-dessous n’évalue Tacivora. Aucun gain de temps, de qualité ou de profit propre au produit n’a encore été établi auprès de cabinets pilotes.

## 1. Partage d’information et performance d’équipe

Mesmer-Magnus, J. R. & DeChurch, L. A. (2009). *Information Sharing and Team Performance: A Meta-Analysis.* Journal of Applied Psychology, 94(2), 535–546. DOI : 10.1037/a0013773.

[PDF de l’éditeur APA](https://www.apa.org/pubs/journals/releases/apl942535.pdf).

Ensemble de la synthèse : 72 études indépendantes, 4 795 groupes et 17 279 participants. Le graphique utilise exclusivement le tableau 2, page 540, sixième page du PDF :

| Mesure | Études | Groupes | Corrélation corrigée ρ | IC à 90 % |
|---|---:|---:|---:|---:|
| Performance, ensemble des indicateurs | 43 | 2 701 | 0,42 | 0,35–0,49 |
| Partage d’informations détenues de manière unique | 25 | 1 490 | 0,50 | 0,40–0,60 |
| Ouverture des échanges | 19 | 1 295 | 0,32 | 0,25–0,39 |

Les sous-analyses se chevauchent : ne pas additionner les effectifs. Les traits du graphique montrent les IC à **90 %**, pas les intervalles de crédibilité à 80 % également présents dans le tableau. Axe complet de −1 à +1. Les chiffres sont des corrélations corrigées, pas des pourcentages de productivité et pas une preuve de causalité. « Informations propres » désigne ici les informations détenues par une partie de l’équipe, non des données personnelles. Les valeurs sont aussi fournies en tableau HTML et dans la description accessible du graphique.

## 2. Débriefs structurés

Tannenbaum, S. I. & Cerasoli, C. P. (2013). *Do team and individual debriefs enhance performance? A meta-analysis.* Human Factors, 55(1), 231–245. DOI : 10.1177/0018720812448394.

[Résumé de publication indexé sur PubMed](https://pubmed.ncbi.nlm.nih.gov/23516804/).

46 échantillons, 2 136 participants ; effet standardisé moyen d = 0,67. Le résumé des auteurs décrit une amélioration d’efficacité d’environ 25 %. La figure 100 → 125 est un **indice illustratif dérivé de cette approximation**, pas une extraction de moyennes brutes ni une conversion calculée de d en pourcentage. Aucun intervalle de confiance non vérifié n’est dessiné. Axe des barres à partir de zéro, maximum 140.

Les débriefs de travail ou d’apprentissage étudiés ne sont pas équivalents à une passation par SaaS. Les contextes et plans d’étude varient. Ce résultat n’établit ni un gain dans un cabinet comptable ni un profit supplémentaire. Le texte intégral n’a pas été récupéré ; les affirmations retenues se limitent au résumé publié.

## 3. Assistance IA sur le terrain

Brynjolfsson, E., Li, D. & Raymond, L. (2025). *Generative AI at Work.* Quarterly Journal of Economics, 140(2), 889–942. DOI : 10.1093/qje/qjae044.

[Publication finale](https://doi.org/10.1093/qje/qjae044).

5 172 agents de support d’une seule entreprise. L’introduction progressive de l’assistance est associée à une hausse moyenne de 15 % des problèmes résolus par heure. Il s’agit d’une étude de terrain, pas d’une méta-analyse ou d’un essai Tacivora. Les résultats sont hétérogènes selon l’expérience ; ils ne se généralisent pas automatiquement aux cabinets comptables.

La version NBER de 2023 mentionnait 5 179 agents et 14 % : ne pas mélanger ces chiffres avec la publication finale. Le graphique 100 → 115 normalise le résultat moyen final, avec axe partant de zéro. Il ne représente ni des moyennes brutes publiées ni une économie financière.

## 4. Simulateur de capacité

Hypothèses explicites : personnes, jours par mois, minutes par personne/jour, coût horaire chargé et prix de référence. Minutes initiales = **0** ; aucun gain présumé. Les autres valeurs initiales (5 personnes, 20 jours, 45 €/h) sont modifiables et ne sont pas des statistiques professionnelles.

- Heures = personnes × jours × minutes / 60.
- Équivalent de coût du temps = heures × coût horaire.
- Seuil indicatif en minutes/personne/jour = prix / coût horaire × 60 / (personnes × jours), arrondi vers le haut au dixième.
- Exemple arithmétique : 5 personnes × 20 jours × 5 minutes = 8,33 h ; à 45 €/h, 375 € de temps avant abonnement et autres charges. Ce montant n’est pas du profit, du revenu, une économie encaissée ou un résultat client.

Les offres 149 et 299 € HT/mois sont des références approuvées par le porteur. Aucun achat ou abonnement n’est souscrit. Les saisies invalides retournent un avertissement ; aucune division par zéro ou valeur infinie affichée. Les tests du calcul sont dans tests/capacity.test.mjs.

## 5. Origine, certifications et périmètres

Le porteur a explicitement confirmé le 28 octobre 2026 l’origine française du projet (« c’est made in France »). La mention **Conçu en France** est donc affichée. Elle ne promet pas une chaîne d’hébergement ou de traitement entièrement française. La base Supabase est configurée à Paris ; les comptes Clerk et la route IA ont des périmètres distincts, décrits dans les documents de confidentialité existants.

Tacivora **ne détient pas de certification ISO/IEC 27001**. Les deux cartes de confiance renvoient aux déclarations officielles de prestataires :

- [Supabase, annonce du 22 avril 2026](https://supabase.com/blog/supabase-is-now-iso-27001-certified) : ISO/IEC 27001:2022 pour son système de management de la sécurité, couvrant les services annoncés de sa plateforme.
- [Vercel, documentation de conformité](https://vercel.com/docs/security/compliance) : ISO/IEC 27001:2022. Ne pas utiliser l’ancienne référence 2013 trouvée dans des articles historiques.

Déclarations officielles consultées ; les certificats complets et leurs annexes ne sont pas détenus dans ce dossier. Une certification de prestataire ne certifie ni Tacivora, ni sa configuration, ni sa conformité RGPD. Aucun sceau ISO officiel, badge d’organisme certificateur, logo gouvernemental ou agrément de facturation électronique n’est reproduit. Les signes graphiques ISO sont une composition typographique originale avec attribution visible aux prestataires.

## 6. Présentation et captures

Quatre captures réelles de la démo publique, prises le 28 octobre 2026 : dossier Atelier Lumière, entretien guidé fictif, fiche publiée et relue, réponse documentaire sourcée sur mobile. Les noms et contenus sont fictifs. Aucun compte réel, dossier client ou résultat IA généré pour un client n’est présenté. La démo utilise le mode documentaire ; le parcours animé explicatif reste une illustration.

Fichiers JPEG dans public/product/. Les cadres ordinateur/téléphone sont dessinés en CSS, sans logo ou affiliation Apple. Les références Pennylane guident la lisibilité et l’usage de captures, sans réutilisation de ses assets, textes, agréments ou code. Fond neutre, Mona Sans, accents glacier ; navigation clavier des études, agrandissement en dialogue, fermeture Échap, animation contrôlable et mouvement réduit conservés.

## 7. Mesurer lors d’un pilote

Avant de publier des résultats propres à Tacivora : définir un scénario de reprise identique, un état de référence, le nombre de participants et dossiers, les durées, les erreurs et les critères de correction ; comparer des tâches comparables et documenter les différences d’expérience. Mesurer temps de préparation, relecture, recherche et reprise, réponses vérifiables, abstentions et erreurs, puis coût de mise en place. Publier l’effectif, la méthode, la dispersion et les limites avec l’accord du cabinet. Le temps de travail évité ne devient une économie de trésorerie que si les charges baissent réellement ; l’effet sur le chiffre d’affaires ou la marge exige des données supplémentaires. Les études ci-dessus ne se cumulent pas pour calculer un ROI.

L’accès aux vrais dossiers reste fermé jusqu’à résolution des prérequis du pilote réel déjà documentés.
