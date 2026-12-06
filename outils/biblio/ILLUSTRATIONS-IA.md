# Illustrations d'armes générées par IA — cahier des charges

Branche de travail : `test-ergo` (ne rien pousser sur `main` sans accord de l'utilisateur).
Image de référence du style voulu : `outils/biblio/ref/style-epee-tronconneuse.webp` (fournie par l'utilisateur).

## Style à reproduire (d'après la référence)
- Illustration réaliste peinte, **une seule arme**, en grand, légèrement en diagonale, **sans personnage**.
- Métal usé, rayures, rivets, peinture écaillée (rouge/gris/laiton), crânes et sceaux d'aquila en laiton, parchemins scellés.
- Détails techniques : câbles, batteries, tubes d'énergie lumineux (orange et bleu), étincelles, fumée légère, halo discret.
- Cadre/carte : plaque métallique rivetée avec écran holographique orange/bleu derrière l'arme (optionnel : version « carte » et version « arme seule »).
- **Fond gris sombre uniforme** (#161d19 à #1d2630, dégradé très doux), jamais de décor chargé.
- Pas de texte, pas de logo, pas de marque Games Workshop. Illustration originale « dans l'esprit » 40k.

## Prompt type (adapter {ARME} et {FAMILLE})
« Illustration réaliste de jeu de cartes de science-fiction gothique : {ARME} ({FAMILLE}), arme seule, grand plan, légèrement inclinée, métal usé et rayé, rivets, détails laiton, câbles, lueurs orange et bleues, étincelles discrètes, fond gris sombre uniforme, aucun personnage, aucun texte, éclairage dramatique. »

## Procédure
1. Clé : secret réseau `api.mammouth.ai` (Bearer) ou `api.openai.com` dans l'environnement `armees40k-app`. Ne jamais la demander dans le chat.
2. Mammouth : base `https://api.mammouth.ai/v1`, compatible OpenAI, images via chat completions (modèles `gpt-image-2`, `gemini-nano-banana-2.1`), 429 = attendre.
3. Commencer par 3 variantes de l'arme à bolter, faire valider le rendu, mesurer le coût, puis les 10 armes les plus fréquentes (`outils/biblio/armes-inventaire.json`).
4. Redimensionner (~360 px de large), compresser en webp, stocker localement (hors ligne), un fichier par identifiant d'arme (`w:` + nom canonique).
5. Statut dans l'app : « générée par IA », avec source, modèle, date. Jamais « officielle ». Priorité : image importée par l'utilisateur > image IA > dessin > icône.
6. Ne pas modifier statistiques, règles, restrictions.
7. Tester (Playwright, `tests/t-cartes.js`) et publier en artefact **de test** ; `main` seulement sur accord.
