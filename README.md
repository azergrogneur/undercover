# Undercover

Jeu Undercover pour jouer autour d'une table, chacun sur son téléphone : https://azergrogneur.github.io/undercover/

L'hôte crée un salon et envoie le lien (ou montre le QR code). Les autres cliquent, écrivent leur prénom et jouent. De 3 à 16 joueurs.

- `index.html` : le jeu. Le téléphone de l'hôte arbitre, les messages passent par deux relais MQTT publics.
- `words.js` : les mots. Ajoute une paire `mot/mot proche` et c'est tout.
- `test.js` : parties simulées. `npm i mqtt@5.10.1 aedes@0.51 ws playwright`, puis `npx playwright install chromium webkit`, puis `node test.js partie`, `node test.js absent` et `node test.js salon`.

Les messages ne sont pas chiffrés : seulement des prénoms et des mots.
