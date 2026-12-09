# savoire-blog-theme

Thème Ghost de [blog.savoire.net](https://blog.savoire.net). C'est un fork de
[Source](https://github.com/TryGhost/Source), le thème par défaut de Ghost,
habillé aux couleurs de la page vitrine de savoire.net : page blanche dans un
cadre à filet noir, titres en Newsreader, texte en Inter, boutons en pilule.

Ce qui change par rapport à Source :

- `assets/css/savoire.css` : toute la charte. Il est ajouté après `screen.css`
  au moment de la construction (voir `gulpfile.js`), sans toucher au CSS de Source.
- Pas d'abonnement : ni formulaire d'inscription, ni bouton S'abonner ou
  Se connecter. La recherche et le flux RSS restent.
- Newsreader remplace EB Garamond pour le réglage de titres « Elegant serif ».
- Réglages par défaut (`package.json`) : logo à gauche, titres serif, en-tête
  « Search » sans image, texte du pied « Local-first · Auto-hébergeable ».
- Traductions : celles de Source (dont `fr`), plus quelques retouches dans
  `locales-local/` (fusionnées dans `locales/` à la construction).
- `gulp zip` ne corrompt plus les polices et les images (`encoding: false`).

## Développer en local

Il faut Node 22 ou plus récent et pnpm (Corepack prend la version indiquée
dans `package.json`).

```bash
pnpm install --frozen-lockfile
pnpm dev        # construit et surveille les fichiers (livereload)
```

Pour voir le thème, liez le dossier dans `content/themes/` d'un Ghost local,
ou envoyez le zip (voir plus bas).

## Construire et vérifier

```bash
pnpm zip        # dist/savoire-blog.zip
pnpm test:ci    # zip puis gscan, échoue sur une erreur fatale
```

`assets/built/` est versionné, comme dans Source : committez-le après un
changement de CSS ou de JS. `node_modules/` et `dist/` ne le sont pas.

Attention : gscan efface `.git`, `node_modules`, `AGENTS.md` et `CLAUDE.md`
quand le thème se trouve dans le dossier temporaire du système (`/tmp`).
Travaillez ailleurs, ou lancez-le avec `TMPDIR=/var/tmp`.

## Mettre à jour depuis Source

```bash
git remote add upstream https://github.com/TryGhost/Source.git   # une seule fois
git fetch upstream
git merge upstream/main
pnpm install --frozen-lockfile && pnpm test:ci
```

Les conflits tombent en général sur `package.json` (garder nos réglages et
prendre leurs dépendances), les gabarits retouchés (`partials/components/`,
`partials/typography/fonts.hbs`) et `assets/built/` : pour ce dernier, prendre
n'importe quelle version puis relancer `pnpm zip`, qui le reconstruit.

## Déploiement

Le workflow `.github/workflows/deploy-theme.yml` construit le thème, le passe
à gscan et l'envoie à Ghost avec `TryGhost/action-deploy-theme@v2`, à chaque
push sur `main` (ou à la main depuis l'onglet Actions).

Il est **désactivé par défaut**. Pour l'activer :

1. Dans Ghost : Paramètres, Intégrations, ajouter une intégration personnalisée,
   copier la clé Admin API.
2. Dans GitHub (Settings, Secrets and variables, Actions) :
   - secret `GHOST_ADMIN_API_URL` : `https://blog.savoire.net`
   - secret `GHOST_ADMIN_API_KEY` : la clé Admin API (`id:secret`)
   - variable `GHOST_DEPLOY` : `true`
3. Au premier envoi, activer le thème « savoire-blog » dans Ghost (Design).
   Les envois suivants remplacent le thème actif.

### Limite : l'admin derrière le tunnel WireGuard

L'URL Admin de Ghost est sous `/ghost/`, que nginx doit réserver au tunnel
WireGuard. L'API Admin, qui reçoit le thème, est sous `/ghost/api/admin/`.
Si ce chemin est fermé lui aussi, un runner GitHub ne peut pas le joindre et
le workflow échouera. Deux façons de faire, à choisir :

- **Ouvrir `/ghost/api/admin/` au public** et garder le reste de `/ghost/`
  derrière le tunnel. Chaque appel doit porter un jeton signé avec la clé
  Admin API (JWT valable 5 minutes), sans lequel Ghost refuse. Le workflow
  marche alors tel quel. Attention : l'écran de connexion de l'admin passe
  aussi par cette API (`/ghost/api/admin/session/`), il faut donc filtrer
  plus finement si on ne veut pas l'exposer.
- **Déployer depuis une machine du tunnel**, sans GitHub Actions (laisser
  `GHOST_DEPLOY` vide) :

  ```bash
  pnpm install --frozen-lockfile
  pnpm test:ci
  GHOST_ADMIN_API_URL=https://blog.savoire.net \
  GHOST_ADMIN_API_KEY=<id:secret> \
  node scripts/deploy-theme.mjs
  ```

  `scripts/deploy-theme.mjs` envoie `dist/savoire-blog.zip` puis active le
  thème. Il n'a pas de dépendance.

### Réglages conseillés dans Ghost

- Paramètres, Abonnement : accès « Personne » ; pas de newsletter ; bouton
  Portal masqué.
- Commentaires désactivés (ils demandent des abonnés).
- Navigation secondaire : retirer le lien « Sign up » créé par Ghost.
- Couleur d'accent : `#0e7c67`. Langue du site : `fr`.
- Titre du site : `savoire` (le thème l'écrit en minuscules).

## Licence

Le code vient de Source, sous licence MIT (`LICENSE`, copyright Ghost
Foundation), conservée pour ce fork. Les polices Newsreader et Inter sont sous
licence SIL Open Font License 1.1 (`assets/fonts/OFL-Newsreader.txt`,
`assets/fonts/OFL-Inter.txt`) ; EB Garamond et JetBrains Mono, livrées par
Source, aussi.
