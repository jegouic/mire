# Mire — Carnet de fléchettes · v1.1.1

Application web mobile-first, sans infrastructure ni dépendances externes. 

## Démarrage

1. Décompresser l'archive.
2. Ouvrir `index.html` dans un navigateur moderne pour tester (le stockage local depuis un fichier dépend du navigateur).
3. Pour une installation complète sur téléphone, héberger les fichiers sur HTTPS.

### GitHub Pages

1. Créer un dépôt, par exemple `mire`.
2. Déposer **le contenu** de l'archive à la racine du dépôt. `index.html`, `app.js`, `core.js`, `style.css`, `sw.js`, `manifest.webmanifest` et le dossier `assets` doivent être conservés ensemble.
3. Dans les réglages du dépôt, activer GitHub Pages : déploiement depuis une branche, `main`, dossier racine.
4. Ouvrir l'URL de GitHub Pages générée pour ce dépôt.
5. Sur iPhone, Safari → Partager → Ajouter à l'écran d'accueil. Sur Android, Chrome → menu → Installer l'application / Ajouter à l'écran d'accueil.

Le manifest et le service worker sont prévus pour une installation PWA et une utilisation hors connexion après le premier chargement. La disponibilité dépend du navigateur et du contexte HTTPS. Ne pas déplacer les fichiers séparément.

## Entraînement

- Échauffement : 15 lancers.
- Précision sur le 20 et le 19 : 30, 60 ou 90 lancers. Saisie individuelle, secteurs proches en gros boutons, autres numéros accessibles, ratés et bull. Les simples, doubles et triples d'un secteur comptent comme ce secteur.
- Précision libre : sélection de n'importe quel secteur numéroté, ou du bull (25 et 50 comptent comme réussites). Le secteur est fixé pendant le test ; les lancers, statistiques et historiques sont conservés par cible.
- Tour de l'horloge : 1 à 20, puis bull (25 ou 50). Chaque lancer est compté et le détail est conservé par cible.
- Scoring : dix volées de trois fléchettes, saisie du score total d'une volée.
- Parties : 301 ou 501, sortie libre ou double out. Le logiciel de la cible reste responsable du score. Les volées non gagnantes, y compris les busts, comptent pour trois fléchettes. Les volées gagnantes peuvent compter une, deux ou trois fléchettes.
- Doubles : facultatif, 5 lancers par D20, D16, D10, D8 et D4.
- Bob’s 27 : 27 points au départ, 3 fléchettes sur D1 à D20 puis le plein bull (50). Chaque touche ajoute la valeur du double ; une volée sans touche en retire une seule fois la valeur. Le mode classique s’arrête à zéro ou moins ; le mode entraînement continue jusqu’au bull même si le score est négatif. Les statistiques distinguent les deux modes.

La séance guidée alterne l'ordre des exercices 19 et 20 à chaque séance terminée. Les exercices peuvent aussi être lancés indépendamment. Les lancers d'un exercice en cours restent sauvegardés comme brouillon (un seul exercice en cours à la fois). Il faut sélectionner « Enregistrer le résultat » après l'exercice pour le verser dans l'historique.

Pour récupérer un résultat ancien de 301/501, ouvre l'exercice de partie et sélectionne « Saisir une ancienne partie ». Exemple : 301 sortie libre, 19 fléchettes, un bust, note « Sortie T7 ».

## Statistiques

Les graphiques, records et historiques utilisent les résultats enregistrés. La précision cumulée est le nombre total de tirs réussis divisé par le nombre total de tirs, pas la moyenne non pondérée des pourcentages. Les moyennes de parties séparent le format et la règle de sortie.

Les tests de précision libre sont regroupés par secteur (y compris les anciens tests 19/20). Les statistiques de Bob’s 27 incluent le score final, le record et la précision cumulée par double, séparés selon le mode.

Le simulateur de stratégie propose un mode symétrique (précision théorique et erreurs uniquement sur les deux voisins) et un mode observé (réutilisation des tests de n'importe quel secteur numéroté, avec transposition de la distribution sur l'ensemble des secteurs). Il estime les scores en équivalents simples et prend les bull et ratés en compte ; il ne modélise ni les multiplicateurs de secteurs ni les checkouts. Le mode ego permet de fixer un secteur minimal.

## Données

Données stockées par navigateur et par origine dans `localStorage`, pas de compte ni synchronisation. Les statistiques peuvent être perdues lors d'un effacement des données du navigateur. Les réglages proposent une exportation JSON complète et une restauration de sauvegarde (remplacement avec confirmation), ainsi qu'un export CSV des résultats. Les sauvegardes permettent de transférer manuellement les données vers un autre appareil. Aucun historique fictif n'est initialisé.

## Vérification

Les tests de calcul et du parcours applicatif (DOM simulé) sont inclus, sans installation de dépendances :

```sh
node tests/core.test.cjs
node tests/runtime.test.cjs
```

Le rendu visuel et l'installation PWA sur téléphone restent à valider dans un navigateur réel. Le parcours fonctionnel a été testé en environnement JavaScript simulé.

## Mise à jour depuis la v1.0

Remplacer les fichiers du dépôt par ceux de cette archive. Les résultats et brouillons locaux restent compatibles avec la v1.0 tant que le site conserve la même adresse. Une sauvegarde JSON est recommandée avant la mise à jour. Le bull ne sert pas de référence au simulateur angulaire.

## Changement de nom

L’application s’appelle désormais Mire. Les données locales de Volée restent compatibles sur la même adresse ; le schéma et la clé interne de stockage n’ont pas changé.
