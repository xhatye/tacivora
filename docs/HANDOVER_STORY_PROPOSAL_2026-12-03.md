# Proposition de page d’accueil — 3 décembre 2026

## Intention et périmètre

L’utilisateur demande de montrer comment Tacivora répond à un besoin précis, dans le thème actuel, avec de nouvelles images créées par IA et moins de répétitions. La proposition suit un seul dossier : Camille s’absente, Thomas reprend Atelier Lumière, retrouve une consigne, vérifie un écart de date et poursuit avec une liste d’actions.

Cette livraison est une prévisualisation à parcourir. La production reste la version `78a1b5bf`, préparée dans `artifacts/pricing-distinction-release/site`. Le candidat est dans `artifacts/handover-story-preview/site`. Ne pas confondre ce candidat avec une nouvelle production autorisée et publiée.

Aperçu consultable : https://0822cfab.tacivora.pages.dev (alias : https://handover-story.tacivora.pages.dev).

## Structure

1. Le premier écran indique la situation, la cible et le rôle du logiciel.
2. Une absence au cabinet pose trois questions concrètes du repreneur.
3. Transmettre : une consigne relue rassemble l’endroit où chercher, le contrôle à effectuer et la personne à contacter.
4. Vérifier : la comparaison existante des deux sources est utilisée une seule fois, à l’intérieur du récit.
5. Poursuivre : une liste de reprise peut être cochée dans la page, sans enregistrer de données ni déclencher d’actions réelles.
6. La matrice montre ensuite la gestion de plusieurs dossiers, puis la galerie ouvre vers le logiciel.

Les quatre anciennes cartes et la grande animation de fonctions sont masquées avec le bloc qu’elles remplacent. Le grand appel à la démo avant le footer est supprimé de la présentation pour éviter une seconde conclusion identique. Le footer, sa navigation et son dégradé restent présents. Les trois onglets des sources, les passages, les sources de la matrice et la galerie continuent de fonctionner. Les contenus des autres pages et tous les fichiers de la version de référence sont conservés ; seul le point d’entrée de l’accueil charge la proposition. Les 503 autres fichiers de référence sont vérifiés identiques.

## Visuels IA et fichiers livrés

Création avec l’outil de génération d’images intégré, sans CLI ni appel API externe ajouté au projet. Les originaux sont conservés dans `artifacts/handover-story-assets/absence.png` et `dossier.png`. Les formats web mesurent 1400 × 933 pixels et pèsent environ 113 et 105 Ko.

- `C:/Users/eytha/Documents/Codex/2026-10-27/referenced-chatgpt-conversation-this-is-an/work/tacivora/public/brand/handover-absence.webp`
- `C:/Users/eytha/Documents/Codex/2026-10-27/referenced-chatgpt-conversation-this-is-an/work/tacivora/public/brand/handover-dossier.webp`

### Prompt 1 — Poste laissé vide

Create a brand-new photorealistic editorial photograph for the French accounting handover software Tacivora. Landscape 3:2 composition. Scene: a real, modest contemporary French accounting office in soft morning daylight. One conspicuously empty workstation and empty task chair in the foreground, a silver laptop closed on the desk, a half-open electric cobalt blue #0047FF paper dossier, a few loose unmarked sheets and a simple blue pen. A neighboring workstation sits softly out of focus, suggesting that somebody else must take over the absent colleague's work. The image should make an absence and unfinished work tangible, quietly, without drama or exaggerated chaos. Natural imperfect paper edges, subtle desk grain, believable office details, premium documentary photography, cool whites and warm neutral #F3F3F1, restrained vivid blue accents. Camera at desk height on a slight diagonal, 40mm lens, rich natural shadows. This will sit within a rounded white card on a #EFEFEF landing page with real HTML captions added separately. No people, no readable text, no writing, no logos, no captions, no UI, no watermarks, no stock-photo handshake, no decorative blue lighting. Create only the photograph.

### Prompt 2 — Dossier et contexte réunis

Create a brand-new premium editorial 3D still life for Tacivora, a French accounting dossier handover product. Landscape 3:2 composition. A beautifully constructed electric cobalt blue #0047FF open dossier lies on a warm near-white #F3F3F1 studio surface. Three distinct tangible supports are carefully gathered into this ONE dossier: a softly translucent rectangular mail-envelope card, an ivory folded instruction sheet with just a few abstract unlettered blue rules, and a small calendar tile with an abstract blue tab, all partially tucked inside. A single clean blue ribbon physically joins their edges and leads to a small white checklist card in front with three blue check marks, suggesting that a colleague can now act from gathered context. Refined material contrast: matte blue card stock, off-white textured paper, subtle frosted glass, convincing soft contact shadows and ambient occlusion. Art-directed close-up photographed from a three-quarter overhead angle, simple clear silhouette, objects fill middle 70 percent, generous breathing room around edges. Crisp, sophisticated, tactile and original, not a generic floating SaaS icon, no glossy plastic blobs, no dark background, no neon. No words, no letters, no numbers, no brand logos, no fake software interface, no captions, no watermarks. All explanatory text will be real HTML outside the image. Only the still-life image.

## Fichiers et vérifications

`public/landing-story.js` réutilise l’installation précédente du footer et des démonstrations, puis compose le récit. `public/landing-story.css` est limité à `.pv-home.hs-enabled`. `scripts/prepare-handover-story.mjs` construit une version complète depuis la dernière production et ajoute une directive de non-indexation à cet aperçu.

`tests/handover-story.browser.mjs` contrôle les trois formats d’écran, les images, les trois étapes, l’absence de titres et identifiants dupliqués, les onglets et leur clavier, les passages cités, la liste interactive, la matrice, le chat, les contrastes, la préférence de mouvement réduit, le thème système sombre et les débordements horizontaux. Les captures et rapports sont dans les dossiers `artifacts/handover-story-qa` et `artifacts/handover-story-hosted-qa`.

Les contrôles locaux passent à 1440, 768 et 390 px. Les contrôles hébergés passent à 1440 et 390 px, sans erreur de page, doublon d’identifiant ni débordement horizontal. Les textes vérifiés dans le nouveau récit présentent un contraste minimum de 4,66:1. L’API Cloudflare confirme que la production reste `78a1b5bf` après la publication de cet aperçu.
