// Les défis : [ce qu'on demande, à quoi ressemble un 1, à quoi ressemble un 10]
export const THEMES = [
  // En famille
  ["Ce que mamie glisse dans ton enveloppe de Noël", "deux euros et un bonbon collé", "de quoi racheter la rue"],
  ["Ce que tonton annonce au moment de la bûche", "on ressert le café", "on appelle un avocat"],
  ["Un message envoyé par erreur sur le groupe de la famille", "un pouce en l'air", "il n'y a plus de famille"],
  ["Une raison de quitter la table en plein repas de famille", "tout le monde comprend", "rayé du testament"],
  ["Le secret de mamie pour gagner au loto du village", "un peu de chance", "Interpol est sur le coup"],
  ["Un cadeau pour ta belle-mère", "elle ne te parle plus", "elle te préfère à son propre enfant"],
  ["Ce que papa répare « en cinq minutes »", "ça tient à peu près", "le quartier n'a plus d'électricité"],
  ["Une bêtise d'enfant de six ans", "du feutre sur le mur", "le ministre s'excuse à la télévision"],
  ["Un mensonge raconté à tes parents à quinze ans", "ils y croient encore", "privé de sortie jusqu'à la retraite"],
  ["Un prénom pour ton futur enfant", "il y en a trois par classe", "il te fait un procès à dix-huit ans"],
  ["Un métier à annoncer à tes parents", "ils changent les serrures", "ils font imprimer des tee-shirts"],

  // Au travail
  ["Une excuse pour ton retard au travail", "tout à fait crédible", "même ton chat n'y croit pas"],
  ["Ce qu'on t'entend dire quand tu as oublié de couper ton micro", "« il reste du café ? »", "tu changes de nom et de pays"],
  ["Un mot collé sur le frigo du bureau", "« bon appétit à tous »", "déclaration de guerre"],
  ["Une compétence à mettre sur ton CV", "sait ouvrir un yaourt", "la NASA te supplie"],
  ["Une question à poser en entretien d'embauche", "tu commences lundi", "la sécurité te raccompagne"],
  ["Ta façon de démissionner", "une carte avec un chaton", "on en tirera un documentaire"],
  ["Ce que tu fais en télétravail, caméra éteinte", "tu travailles, vraiment", "les prud'hommes en rient encore"],
  ["Un cadeau de départ pour le collègue que personne n'aime", "un stylo", "il refuse de l'ouvrir sans démineur"],

  // Les amours
  ["Une phrase pour draguer au rayon fromages", "même le camembert est gêné", "mariage entre deux yaourts"],
  ["Un surnom pour ton amoureux ou ton amoureuse", "utilisable chez le notaire", "tes amis demandent à partir"],
  ["Un message de ton ex à trois heures du matin", "« tu as mon chargeur ? »", "tu déménages avant l'aube"],
  ["Un détail qui cloche au premier rendez-vous", "un lacet défait", "tu sors par la fenêtre des toilettes"],
  ["Une raison de rompre", "il coupe ses spaghettis", "même sa mère te donne raison"],
  ["Une demande en mariage", "par texto, avec une faute", "visible depuis l'espace"],
  ["Ce que tu avoues juste après « il faut qu'on parle »", "tu as fini les biscuits", "ils étaient six à l'état civil"],

  // L'immeuble
  ["Un bruit qui vient de chez le voisin du dessus", "une chaussette qui tombe", "tu vends l'appartement"],
  ["Un mot affiché dans l'ascenseur", "« bonne année à tous »", "le GIGN est prévenu"],
  ["Une odeur dans la cage d'escalier", "on remonte pour en profiter", "l'immeuble est évacué"],
  ["Un animal à garder dans un studio de douze mètres carrés", "personne ne le remarque", "c'est lui qui a les clés"],
  ["Ce que ton voisin enterre dans son jardin à minuit", "des bulbes de tulipes", "tu ne dors plus jamais"],
  ["Le sujet qui fait exploser la réunion de copropriété", "la couleur du paillasson", "on compte les blessés"],

  // La vie de tous les jours
  ["Ce qu'on trouve en déplaçant le canapé", "dix centimes et une miette", "une civilisation"],
  ["Une chose à trouver dans son kebab", "une frite en plus", "un témoin sous protection"],
  ["Un achat fait sur Internet à deux heures du matin", "des piles", "il faut un permis et un hangar"],
  ["Ce que tu cries en marchant pieds nus sur un jouet", "« oh, flûte »", "les voisins appellent un exorciste"],
  ["Un plat raté", "un peu trop salé", "zone interdite pendant trente ans"],
  ["Ta coupe quand le coiffeur a éternué", "personne ne voit rien", "tu vis sous un bonnet"],
  ["Ce qu'on découvre dans ton historique de recherche", "« recette crêpes »", "trois services secrets t'écoutent"],
  ["Ta réaction devant une araignée dans la douche", "tu lui passes le savon", "tu brûles la maison"],
  ["Un ingrédient à ajouter à la raclette", "la Savoie approuve", "la Savoie mobilise"],
  ["Ce que tu apportes à l'apéro", "les mains vides et un grand sourire", "on donne ton nom à une rue"],
  ["Une raison d'appeler les pompiers", "ils raccrochent", "ils demandent s'il existe d'autres pompiers"],
  ["Ce que tu dis à la plante que tu as oubliée tout l'été", "« petite soif ? »", "obsèques nationales"],
  ["Une panne", "le grille-pain boude", "le pays est dans le noir"],

  // Papiers, trains et valises
  ["Le document qui te manque à la préfecture", "une photocopie", "l'accord écrit de Napoléon"],
  ["Une annonce du conducteur du train", "deux minutes de retard", "tout le monde saute"],
  ["Ce que le douanier trouve dans ta valise", "beaucoup trop de chaussettes", "dix ans ferme"],
  ["Ton passager en covoiturage", "il dort et il paie l'essence", "tu l'oublies exprès à la station-service"],
  ["Ta première phrase au gendarme qui t'arrête", "« bonne route »", "l'hélicoptère décolle"],
  ["Une phrase que le pilote ne devrait jamais dire au micro", "« ah, tiens »", "tout le monde appelle sa mère"],
  ["Ce que dit le GPS quand il en a marre de toi", "« faites demi-tour »", "il te guide dans un lac"],
  ["Un avis en ligne sur un camping", "« très propre »", "le camping a changé de nom"],

  // La santé avant tout
  ["Une phrase de ton dentiste, les deux mains dans ta bouche", "« tout va bien »", "tu t'enfuis avec la bavette"],
  ["Ce que dit le chirurgien juste avant de t'endormir", "« à tout à l'heure »", "tu te lèves et tu rentres à pied"],
  ["Le diagnostic d'Internet à minuit", "un petit rhume", "le site présente ses condoléances"],
  ["Un remède de grand-mère", "une tisane", "interdit par la convention de Genève"],
  ["Un cours de sport", "on reste assis", "il faut signer une décharge"],

  // Pouvoirs, zombies et compagnie
  ["Un super-pouvoir", "deviner la météo d'hier", "les dieux sont jaloux"],
  ["Un vœu à demander au génie de la lampe", "un sandwich", "le génie demande à s'asseoir"],
  ["Ta première loi si tu montes sur le trône de France", "la sieste pour tous", "on ressort la guillotine du garage"],
  ["Une arme contre les zombies", "une cuillère en bois", "les zombies signent la paix"],
  ["Le sort jeté par une sorcière vexée", "une chaussette toujours humide", "tu envies les crapauds"],
  ["Le premier message des extraterrestres", "« vous avez du wifi ? »", "« à table ! »"],
  ["Ce que les archéologues trouvent chez toi dans mille ans", "une fourchette", "ils rebouchent le trou"],
  ["Une invention", "le parapluie à trous", "prix Nobel et jour férié"],
  ["Un nouveau sport olympique", "se pratique en pantoufles", "on n'a retrouvé qu'une basket"],
  ["Une attraction de parc à thème", "le petit train de la cuillère", "on dit adieu à ses proches"],

  // Belles paroles
  ["Tes dernières paroles", "« euh… »", "gravées sur un monument"],
  ["Un compliment", "« tu as l'air moins fatigué »", "on tombe à genoux"],
  ["Une insulte inventée, sans gros mot", "presque un câlin", "duel à l'aube"],
  ["Une excuse pour ne pas aider à un déménagement", "mal au dos", "décédé, certificat à l'appui"],
  ["Une menace de maîtresse de maternelle", "« je compte jusqu'à trois »", "les parents pleurent aussi"],
  ["Une réponse à « ça va ? »", "« oui, et toi ? »", "l'autre rentre chez lui en larmes"],
  ["Le titre de ton autobiographie", "« Pas grand-chose »", "interdite dans vingt pays"],
  ["Un slogan pour du papier toilette", "personne n'en achète", "on en verse une larme"],
  ["Un nom pour ton groupe de musique", "chorale de la paroisse", "les amplis prennent feu"],
  ["Une remarque du prof sur ton bulletin", "« élève sérieux »", "le prof a changé de métier"],
  ["Une chose à crier dans une bibliothèque", "« pardon »", "les étagères s'effondrent"],
  ["Un gros titre du journal du village", "« Un banc repeint »", "les télés du monde entier débarquent"],

  // Faire la fête
  ["Une façon d'arriver à une soirée", "dix minutes à hésiter derrière la porte", "il faut refaire le toit"],
  ["Une tenue pour un mariage", "personne ne te voit", "la mariée te vise avec la pièce montée"],
  ["Une phrase du discours de témoin", "« vive les mariés »", "il n'y a plus de mariage"],
  ["Une surprise d'anniversaire", "un ballon à moitié dégonflé", "il a fallu l'accord du préfet"],
  ["Ce que tu découvres le lendemain de la fête", "un verre cassé", "tu possèdes un âne"],
  ["Un gage pour celui qui a fini le fromage", "il en rachète", "Amnesty International s'inquiète"],
  ["Un défi à relever pour un million d'euros", "tu le fais déjà gratuitement", "jamais de la vie"],
  ["Un talent à montrer à la télévision", "le jury regarde ses chaussures", "les autres candidats rentrent chez eux"],

  // Les bêtes
  ["Un animal à croiser dans ta cuisine", "tu lui donnes un nom", "tu lui laisses la maison"],
  ["Ce que ton chat pense de toi", "« pas mal, pour un humain »", "il a déjà choisi où t'enterrer"],
  ["Une bêtise de chien", "une pantoufle mâchouillée", "il a vendu la voiture"],

  // Gloire et trouvailles
  ["Un record du monde", "ta grand-mère peut le battre", "les scientifiques pleurent"],
  ["Une raison d'être célèbre", "dans ton escalier", "sur d'autres planètes"],
  ["Un parfum de glace", "on en reprend", "le glacier est en fuite"],
  ["Une spécialité régionale inventée", "ça se mange", "le touriste porte plainte"],
  ["Une trouvaille au vide-grenier", "un cendrier ébréché", "le Louvre te rappelle"],

  // On se lève et on joue
  ["Mime : tu te cognes le petit orteil", "très digne", "scène de mort à l'opéra"],
  ["Mime : tu danses à un mariage", "un orteil bouge", "quelqu'un appelle le SAMU"],
  ["Mime : tu goûtes le plat de ta belle-mère", "tu cherches une plante verte", "tu demandes à être adopté"],
  ["Mime : tu portes un carton de déménagement", "des plumes", "le piano, avec le pianiste"],
  ["Mime : tu sors de l'eau à la plage", "vieille serpillière", "ralenti de cinéma"],
  ["Mime : une guêpe te tourne autour", "moine bouddhiste", "toute la terrasse filme"],
  ["Mime : tu travailles, le chef arrive", "tu dormais, ça se voit", "employé du siècle"],
  ["Mime : tu essaies d'ouvrir un bocal de cornichons", "du bout des doigts", "ta vie en dépend"],
  ["Fais entendre un rire", "à la blague du patron", "savant fou sous l'orage"],
  ["Éternue", "une souris", "les tuiles s'envolent"],
  ["Ronfle", "un chaton", "un marteau-piqueur"],
  ["Fais la vache", "un veau timide", "elle a vu partir le dernier train"],
  ["Fais une voiture qui démarre", "elle ne démarrera pas", "elle quitte l'atmosphère"],
  ["Dis « passe-moi le sel »", "en t'excusant d'exister", "comme un empereur romain"],
  ["Dis « il n'y a plus de papier »", "petite info pratique", "fin de l'humanité"],
  ["Dis « je t'aime »", "à ton banquier", "sous la pluie, en hurlant"],
  ["Annonce qu'il va pleuvoir", "tu t'en moques", "bande-annonce de film catastrophe"],
  ["Commente quelqu'un qui boit un verre d'eau", "match nul un lundi soir", "finale, dernière seconde"],
  ["Invente une berceuse", "bébé dort", "bébé appelle la police"],
];
