# Undercover & Cie

Quatre jeux pour jouer autour d'une table, chacun sur son téléphone : https://azergrogneur.github.io/undercover/

Undercover, Nom de code, Loup-garou et Le faux artiste. L'hôte crée un salon, envoie le lien (ou montre le QR code), choisit le jeu et lance. De 3 à 16 joueurs selon le jeu.

- `index.html` : le salon, le réseau et Undercover. Le téléphone de l'hôte arbitre, les messages passent par deux relais MQTT publics.
- `jeux.js` : les autres jeux. Chaque jeu est un objet de `GAMES`. Sa fonction `view(p)` décide de ce que chaque joueur a le droit de savoir : tout secret doit être filtré là.
- `words.js` : tous les mots. Pour Undercover, ajoute une paire `mot/mot proche`.
- Après un changement de `jeux.js` ou `words.js`, augmente `?v=` dans `index.html` et la constante `VER`, pour que les téléphones prennent la nouvelle version.
- `test.js` : parties simulées. `npm i mqtt@5.10.1 aedes@0.51 ws playwright`, puis `npx playwright install chromium webkit`, puis `node test.js` suivi de `partie`, `absent`, `salon`, `robots`, `codenames`, `loup` ou `artiste`.

Les messages ne sont pas chiffrés : seulement des prénoms et des mots.
