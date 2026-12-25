# Crescendo

Un jeu d'ambiance coopératif en français, de 3 à 8, chacun sur son téléphone :
**https://yenda.github.io/crescendo/**

Le chef choisit un défi parmi trois, ou parmi ceux que les joueurs écrivent.
Chacun reçoit un numéro secret de 1 à 10 et invente une réponse aussi intense que son numéro.
Le chef dévoile les réponses de la plus douce à la plus forte ; chaque fausse note casse une corde.
S'il reste une corde après cinq manches, c'est gagné.

## Comment ça marche

Des fichiers statiques, sans étape de construction ni serveur à nous. Les téléphones se parlent par un
relais MQTT public (HiveMQ, ou shiftr.io s'il ne répond pas) ; les messages sont chiffrés avec une clé tirée
du code de la table. Qui connaît le code peut donc entrer.
HiveMQ garde le dernier état de la table et l'oublie 24 heures après le dernier geste ; on ne laisse rien sur shiftr.io.
Un téléphone qui arrive ou revient redemande la partie aux autres.

- `themes.js` : les défis, un par ligne. Ajoutez les vôtres ici.
- `game.js` : les règles. `net.js` : la table partagée. `app.js` : les écrans.

En local : `python3 -m http.server`, puis http://localhost:8000.
