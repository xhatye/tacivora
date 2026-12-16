# Modèles du chat Tacivora

Le sélecteur concerne le chat de passation. La dictée et les autres traitements conservent leurs circuits actuels. La démo reste sur le modèle de base. Aucune clé de fournisseur ne doit être placée dans le navigateur ou dans les variables VITE.

## Conditions d’accès

Le serveur vérifie l’abonnement actif et payé dans le mode Stripe courant, la mise en service des dossiers réels, la version de l’accord, l’activation de l’IA du cabinet et le consentement spécifique de l’administrateur. Cabinet correspond à essentiel. Le code reconnaît aussi equipe et groupe. Le catalogue ne crée aucun abonnement Groupe.

Un administrateur autorise les modèles dans Paramètres du cabinet → Modèles IA. Le réglage UE s’applique uniquement aux modèles supplémentaires. Il retire les autorisations non admissibles. Désactiver ce filtre ne rétablit pas les autorisations retirées. Seule une installation privée dont l’opérateur a vérifié la localisation peut porter la mention UE. Ne renseigner verifiedRegion que si le contrat et le routage de l’inférence le garantissent.

Le choix du modèle est conservé en mémoire par utilisateur et par cabinet pendant la session de la page. Gemma reste le choix initial. Le menu affiche uniquement les modèles autorisés. Le serveur refuse les modèles désactivés et les sélections obsolètes. Les appels à un fournisseur en échec ne basculent pas vers un autre fournisseur.

## Configuration du serveur

Les valeurs ci-dessous sont des exemples de test. Vérifier les droits d’accès API, la tarification, la conservation, les lieux de traitement et les accords avec les sous-traitants avant toute activation. Remplacer les URL de test par les conditions effectivement acceptables pour le cabinet, et incrémenter version à chaque changement de conditions. Renseigner seulement les fournisseurs retenus.

TACIVORA_CHAT_MODELS

```json
{
  "OpenAI": {
    "version": "test-1",
    "policyUrl": "https://example.org/conditions/openai",
    "plans": {
      "essentiel": {"gpt-5.6-luna": 100, "gpt-5.6-terra": 20},
      "equipe": {"gpt-5.6-luna": 300, "gpt-5.6-terra": 60},
      "groupe": {"gpt-5.6-luna": 500, "gpt-5.6-terra": 100}
    }
  },
  "Anthropic": {
    "version": "test-1",
    "policyUrl": "https://example.org/conditions/anthropic",
    "plans": {
      "essentiel": {"claude-sonnet-5-5": 25, "claude-opus-5-5": 5},
      "equipe": {"claude-sonnet-5-5": 75, "claude-opus-5-5": 15}
    }
  },
  "Private": {
    "version": "test-1",
    "policyUrl": "https://example.org/conditions/prive",
    "endpoint": "https://inference.example.org/v1/chat/completions",
    "plans": {
      "essentiel": {"Qwen/Qwen3.5-35B-A3B": 100, "deepseek-ai/DeepSeek-V3.2": 50},
      "equipe": {"Qwen/Qwen3.5-35B-A3B": 300, "deepseek-ai/DeepSeek-V3.2": 150}
    }
  }
}
```

Secrets correspondants dans l’environnement serveur uniquement

- TACIVORA_OPENAI_API_KEY pour Chat Completions
- TACIVORA_ANTHROPIC_API_KEY pour Messages
- TACIVORA_PRIVATE_API_KEY pour le serveur privé compatible Chat Completions avec sortie JSON

Chaque entier correspond au nombre maximal de demandes de chat par mois UTC, par cabinet et par modèle. Une demande réservée peut entraîner jusqu’à trois appels (sélection des documents, réponse, correction). Les échecs après réservation sont comptés. Ces plafonds ne garantissent pas une dépense maximale en euros. Définir aussi des limites de dépenses auprès des prestataires.

TACIVORA_PAID_AI_LIMITS fixe le plafond commun aux outils par cabinet. Sans configuration valide, les limites existantes et le budget mensuel partagé restent en vigueur.

```json
{"essentiel":{"daily":50,"weekly":250,"monthly":800},"equipe":{"daily":150,"weekly":750,"monthly":2400},"groupe":{"daily":300,"weekly":1500,"monthly":4800}}
```

## Vérifications avant publication

1. Vérifier l’API de chaque modèle avec des données synthétiques, dont un document et une action à confirmer. Confirmer l’identifiant, le format JSON et le coût complet. Un identifiant de catalogue ne garantit aucun accès commercial.
2. Tester un compte payant autorisé, un compte sans autorisation et une démo. Vérifier les refus après désactivation, changement de contrat et dépassement du plafond.
3. Intégrer le sélecteur, les réglages et les icônes du dossier public/model-icons dans la version web actuellement publiée. Le dossier de compilation du workspace sert à vérifier les sources. Il ne doit pas écraser la landing page ni les correctifs appliqués sur les versions intermédiaires.
4. Mettre à jour la documentation de confidentialité et l’annexe applicable aux fournisseurs retenus. Déployer l’API et l’interface après validation, puis ouvrir le catalogue progressivement. Supprimer la configuration des modèles pour suspendre immédiatement les nouveaux appels après redémarrage du serveur.

Icônes de fournisseurs issues de @lobehub/icons-static-svg 1.107.0, licence MIT dans public/model-icons/LICENSE.txt.
