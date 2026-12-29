# Guide d'installation pas à pas

> Pour Cindy. Aucune connaissance technique nécessaire : suis les étapes dans l'ordre.
> Compte environ **45 minutes** la première fois.

---

## Étape 1 — Créer le projet Supabase (la base de données)

1. Va sur **supabase.com** → **Start your project** → connecte-toi avec **GitHub** (le même compte que ce dépôt).
2. Clique **New project** :
   - **Name** : `fitw-cindy`
   - **Database Password** : clique **Generate a password**, puis **enregistre-le dans ton gestionnaire de mots de passe** (tu n'en auras presque jamais besoin, mais il ne faut pas le perdre).
   - **Region** : **West EU (Paris)** ← important pour le RGPD.
   - Plan : **Free** pour l'instant.
3. Clique **Create new project** et patiente 2 minutes.

## Étape 2 — Installer la base de données

1. Dans Supabase, menu de gauche → **SQL Editor** → **New query**.
2. Ouvre le fichier [`supabase/migrations/0001_socle.sql`](../supabase/migrations/0001_socle.sql) sur GitHub, clique sur l'icône **Copy raw file** (deux carrés), et colle tout dans l'éditeur Supabase.
3. Clique **Run** (en bas à droite). Tu dois voir « Success. No rows returned ».

## Étape 3 — Régler la connexion

Dans Supabase, menu **Authentication** :

1. **Sign In / Providers** (ou *Providers*) :
   - **Allow new users to sign up** : **désactivé** (seule toi crées les comptes).
   - **Email** : activé, **Confirm email** activé.
   - **Email OTP Expiration** : `3600` (1 heure). **Email OTP Length** : `6`.
   - Enregistre.
2. **Emails** (ou *Email Templates*) → onglet **Magic Link** :
   - **Subject** : `Ton code de connexion fitw_cindy`
   - **Body** : remplace tout par le contenu de [`supabase/email-templates/connexion.html`](../supabase/email-templates/connexion.html).
   - Enregistre.

## Étape 4 — Créer ton compte coach

1. **Authentication** → **Users** → **Add user** → **Create new user**.
2. Mets **ton email**, un mot de passe au hasard (il ne servira pas), coche **Auto Confirm User**, puis **Create user**.
3. Retourne dans **SQL Editor** → **New query**, colle cette ligne en mettant ton email, puis **Run** :
   ```sql
   select public.definir_coach('ton-email@exemple.fr');
   ```
   Le résultat doit afficher « OK : … est maintenant la coach. »

## Étape 5 — Récupérer les clés

Dans Supabase → **Project Settings** (roue crantée) :
- **Data API** : copie la **Project URL** (`https://xxxx.supabase.co`).
- **API Keys** : copie la **Publishable key** (`sb_publishable_…`) et la **Secret key** (`sb_secret_…`, bouton *Reveal*).
  - Si tu ne vois que des clés « anon » et « service_role » (onglet *Legacy*), elles fonctionnent aussi : anon = publishable, service_role = secret.

⚠️ La **Secret key** ne doit jamais être envoyée par message, mail ou dans le chat : tu la colles uniquement dans Vercel (étape suivante).

## Étape 6 — Mettre l'app en ligne avec Vercel

1. Va sur **vercel.com** → **Sign Up** → **Continue with GitHub** → plan **Hobby** (gratuit, suffisant pour les tests).
2. **Add New… → Project** → choisis le dépôt **application-cliente** → **Import**.
3. Déplie **Environment Variables**. Pour chaque ligne du tableau : écris le nom dans **Key**, la valeur dans **Value**, puis clique **+ Add More** pour passer à la suivante. Laisse **Environments** sur « Production and Preview ».

   | Key | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | la Project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | la Publishable key |
   | `SUPABASE_SECRET_KEY` | la Secret key → type **Secret** (ou interrupteur 🔒 *Sensitive*) |

   Les deux variables qui commencent par `NEXT_PUBLIC_` doivent être en type **Config** (pas Secret). L'adresse de l'app est détectée automatiquement : pas besoin d'autre variable.

   Vérifie qu'aucune valeur ne commence ou ne finit par un espace.

4. Clique **Create Project** et patiente 1 à 2 minutes. Vercel t'affiche l'adresse de ton app, du type `https://application-cliente-xxxx.vercel.app`.
5. Région des serveurs : **Settings → Functions → Function Region** → **Paris, France (cdg1)** → Save.

## Étape 7 — Relier Supabase à l'adresse de l'app

Supabase → **Authentication → URL Configuration** :
- **Site URL** : l'adresse Vercel (`https://application-cliente-xxxx.vercel.app`).
- **Redirect URLs** → **Add URL** : la même adresse suivie de `/**`.
- Enregistre.

---

## Tester la phase 1

1. Ouvre l'adresse Vercel sur ton ordinateur → mets ton email → tu reçois un email avec un code → tape-le.
   → Tu arrives sur ton **tableau de bord coach**.
2. **Réglages** : colle le lien de ta formation Notion, ton lien WhatsApp (`https://wa.me/33…`) et le lien de ta politique de confidentialité → Enregistrer.
3. **Clientes → Nouvelle cliente** : crée une cliente test avec **une autre de tes adresses email** (décoche « envoyer l'email », voir l'encadré ci-dessous).
4. Dans sa fiche, clique **Créer un lien à partager** → **Copier le lien**.
5. Ouvre une **fenêtre de navigation privée** (Chrome : `Ctrl+Maj+N` · Safari : `Cmd+Maj+N`) ou ton téléphone, colle le lien → **Me connecter**.
   ⚠️ Pas dans ton navigateur habituel : une seule connexion par navigateur, le lien remplacerait ta connexion coach.
   → Tu vois l'écran de consentement, puis l'**accueil cliente** avec son prénom et les 5 onglets.
6. Vérifie la sécurité : dans cette fenêtre cliente, tape l'adresse `…/coach` → tu es renvoyée sur l'accueil cliente.
7. Dans ta fenêtre coach (navigateur habituel) : décoche **Accès à la formation** → **Enregistrer** (message vert « Modifications enregistrées »). Dans la fenêtre privée de la cliente, recharge la page : la carte Formation est verrouillée.
8. Passe la cliente test en **Accès fermé** → dans la fenêtre cliente, recharge : l'accès est coupé.
9. Teste **Supprimer définitivement** sur la cliente test.

> **À savoir sur les emails pendant les tests**
> Le service d'email intégré de Supabase est volontairement limité : il n'envoie **qu'aux adresses des membres de ton équipe Supabase** (donc à toi), et seulement **quelques emails par heure**.
> Pour connecter une cliente test, utilise donc **« Créer un lien à partager »** (aussi pratique pour l'envoyer par WhatsApp).
> Avant d'inviter tes vraies clientes, on branchera **Brevo** sur ton futur nom de domaine : les emails partiront alors à ton nom, sans limite gênante.

## Installer l'app sur ton téléphone (aperçu)

- **iPhone (Safari)** : bouton Partager → **Sur l'écran d'accueil**.
- **Android (Chrome)** : menu ⋮ → **Ajouter à l'écran d'accueil**.

(L'icône et l'installation complète arrivent en phase 8.)

---

# Phase 2 — Plans et ressources

## Mettre à jour la base de données (5 minutes, une seule fois)

1. Supabase → **SQL Editor** → **New query**.
2. Ouvre le fichier [`supabase/migrations/0002_plans_ressources.sql`](../supabase/migrations/0002_plans_ressources.sql) sur GitHub → icône **Copy raw file** → colle dans l'éditeur → **Run**.
   Tu dois voir « Success. No rows returned ».
3. Vérifie : menu **Storage** → un espace **plans** existe, marqué *Private*. C'est là que seront rangés les PDF, invisibles sans autorisation.

L'app se met à jour toute seule sur Vercel (onglet **Deployments** → **Ready**).

## Tester la phase 2

**Côté coach (ton navigateur habituel)**

1. Ouvre la fiche de ta cliente test → section **Plans**.
2. **Plan alimentaire** → **Ajouter** → « PDF dans l'app » → choisis ton PDF → **Publier**.
3. **Programme sportif** → **Ajouter** → « Lien Google Drive » → colle un lien Drive → **Publier**.
4. Refais une **Nouvelle version** du plan alimentaire (un autre PDF, ou le lien Nutrium) : l'ancienne passe dans « Versions précédentes ».
5. Clique **Voir** sur un plan : il s'ouvre dans un nouvel onglet.
6. Menu **Ressources** → **Nouvelle ressource** → titre, lien Drive, catégorie → « Toutes les clientes » → **Ajouter**. Puis une deuxième en « Certaines clientes » en cochant ta cliente test.

**Côté cliente (fenêtre privée ou téléphone)**

7. Accueil : le badge **Nouveau** apparaît sur « Mon plan alimentaire ».
8. Onglet **Nutrition** : le PDF s'affiche page par page. Teste **Télécharger le PDF** et **Ouvrir en plein écran pour zoomer**.
   Reviens à l'accueil : le badge « Nouveau » a disparu. Côté coach, la fiche affiche « Vu le … ».
9. En bas de **Nutrition** : « Mes versions précédentes » → ouvre l'ancienne version.
10. Onglet **Sport** : le bouton « Ouvrir mon plan » mène au lien Drive.
11. Accueil → **Ressources** : les ressources apparaissent rangées par catégorie.
12. Côté coach, décoche ta cliente test d'une ressource « Certaines clientes » → côté cliente, recharge : elle disparaît.

> **Liens Drive** : pour qu'une cliente puisse ouvrir un fichier ou un dossier Drive, il doit être partagé en
> « Tous les utilisateurs disposant du lien ». Pour un plan personnel, préfère le **PDF dans l'app** :
> il est privé et ne s'ouvre qu'avec un lien temporaire de 5 minutes.

---

# Phase 3 — Suivi et bilans

## Mettre à jour la base de données (une seule fois)

> Si tu n'as pas encore fait l'étape de la phase 2, fais-la d'abord : les migrations s'exécutent **dans l'ordre** (0002 puis 0003).

1. Supabase → **SQL Editor** → **New query**.
2. Copie le contenu de [`supabase/migrations/0003_bilans.sql`](../supabase/migrations/0003_bilans.sql) (icône **Copy raw file** sur GitHub) → colle → **Run**.
3. Vérifie : **Storage** contient maintenant un espace **photos**, marqué *Private*.

## Comment fonctionnent les bilans

- Le bilan d'une cliente est prévu tous les **N jours** à partir de sa **date de début** (réglable dans sa fiche, 14 par défaut). Comme dans un tableau, le jour du démarrage compte comme le jour 1 : démarrage le lundi 7 sept. avec un bilan tous les 14 jours → dimanche 20 sept., puis 4 oct., 18 oct.…
- **Photos de suivi toutes les 4 semaines** : avec un bilan tous les 14 jours, un bilan sur deux est un « bilan + photos ». La cliente le voit sur son accueil, la partie photos est mise en avant dans le formulaire, et le rappel le mentionne. Dans ton tableau de bord, ces bilans portent l'étiquette « + photos ». Les bilans simples gardent un bouton « Ajouter des photos (facultatif) ».
- Il **s'ouvre 3 jours avant** la date prévue (réglable dans **Réglages → Le bilan**). La cliente voit « Ton bilan est ouvert » sur son accueil et dans **Suivi**.
- En retard, il reste envoyable pendant la moitié de l'intervalle (7 jours pour un rythme de 14 jours).
- Entre deux bilans, elle peut **noter une mesure** quand elle veut (« saisie libre ») : elle apparaît dans ses graphiques, mais pas dans ta file à traiter.
- Les rappels par email et notification sont en place depuis la phase 8 (voir plus bas).

## Tester la phase 3

**Préparer** (ton navigateur habituel)

1. Fiche de ta cliente test → **Début du coaching** : mets une date **il y a 12 jours** et **Bilan tous les 14 jours** → Enregistrer.
   Son bilan est donc prévu dans 2 jours : il est déjà ouvert.
2. (Étape retirée : le « prochain rendez-vous » de la fiche n'existe plus. Pour tes visios, utilise « La visio du mois » dans Avec Cindy.)

**Côté cliente** (fenêtre privée ou téléphone)

3. Accueil : la carte « Ton bilan est ouvert » apparaît.
4. **Faire mon bilan** : quelques mesures, les ressentis, une ou deux photos, un commentaire → **Envoyer mon bilan à Cindy**.
5. Onglet **Suivi** : « Bilan envoyé ✓ », puis graphiques, photos et historique.
6. **Noter une mesure** (par ex. seulement le tour de taille) : elle s'ajoute aux graphiques.

**Côté coach**

7. Le menu **Bilans** affiche une pastille **1** → ouvre le bilan : mesures, ressentis (avec l'écart par rapport au bilan précédent), photos, commentaire.
8. Écris ton retour → **Envoyer et marquer comme traité**.
9. **Tableau de bord** : bilans à traiter et section « À surveiller » (bilans manquants, clientes qui ne se connectent plus, fins de suivi dans moins de 15 jours).
10. Suivi de la cliente → **Exporter (Excel / CSV)** : ouvre le fichier dans Excel.
11. **Saisir un bilan** pour elle (comme pendant une visio).
12. **Réglages → Le bilan** : renomme un champ, masque-en un, ajoute « Tour de mollet ».

**De nouveau côté cliente**

13. Accueil : « Cindy a répondu à ton bilan » → le message s'affiche ; la carte disparaît une fois lue.
14. Côté coach, coche **Mode sans chiffres** dans son suivi → côté cliente, le bilan ne propose plus que les ressentis, sans poids, mesures ni photos.

---

# Phase 4 — Vidéos d'exercices

## Mettre à jour la base de données (une seule fois)

1. Ouvre [`supabase/migrations/0004_videos.sql`](../supabase/migrations/0004_videos.sql) sur GitHub → icône **Copy raw file** (deux carrés).
2. Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

## Préparer une vidéo sur YouTube

1. Mets en ligne ta vidéo sur ta chaîne YouTube.
2. Visibilité : **Non répertoriée**. Une vidéo « Privée » ne peut pas être lue dans l'app.
3. Sous la vidéo : **Partager** → **Copier** le lien (du type `https://youtu.be/…`).

## Tester la phase 4

**Côté coach**

1. Menu **Vidéos** → **Nouvelle vidéo**.
2. Nom de l'exercice, lien YouTube (l'aperçu apparaît à droite), points clés et erreurs fréquentes (**une par ligne**), filtres (plusieurs cases possibles par colonne).
3. **Ajouter la vidéo**. Ajoute-en une deuxième, en décochant **Visible par les clientes** (brouillon).
4. Dans la colonne **Filtres**, ajoute un matériel (par ex. « TRX »).

**Côté cliente** (fenêtre privée ou téléphone)

5. Onglet **Sport** → **La bibliothèque** : seule la vidéo publiée apparaît, pas le brouillon.
6. Touche un filtre (par ex. « Fessiers »), puis tape un mot dans la recherche.
7. Ouvre l'exercice → appuie sur **Lecture** : la vidéo démarre dans l'app.

> Confidentialité : le lecteur YouTube n'est chargé qu'au moment où la cliente appuie sur Lecture, depuis le domaine youtube-nocookie.com (aucun cookie YouTube déposé avant la lecture).

---

# Le bilan sur la trame de Cindy

Le bilan reprend la « Trame bilan » (Drive) : **Ressentis & énergie**, **Nutrition & habitudes**, **Victoires & difficultés**, **Projection & engagement**, puis les mesures et les photos.

## Mettre à jour la base de données (une seule fois)

> Fais d'abord `0004_videos.sql` si ce n'est pas encore fait (même si tu ajoutes les vidéos plus tard).

1. Ouvre [`supabase/migrations/0005_trame_bilan.sql`](../supabase/migrations/0005_trame_bilan.sql) → **Copy raw file**.
2. Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

Les anciennes questions de ressenti (faim, confort digestif, cycle) sont masquées. Leurs réponses déjà envoyées restent dans l'historique, et tu peux les réafficher dans **Réglages → Le bilan**.

## Tester

1. Côté cliente : **Suivi** → **Faire mon bilan** → les 4 rubriques de ta trame, puis les mesures et photos.
   Sous certaines questions, « + Préciser si tu veux » ouvre une petite zone de texte.
2. Côté coach : ouvre le bilan dans **Bilans** → les réponses sont rangées par rubrique, dans l'ordre de ta trame.
3. **Réglages → Le bilan** :
   - modifie le texte d'introduction ;
   - renomme une rubrique (clique sur son titre) ;
   - modifie une question ou son aide ;
   - ajoute une question « Réponse libre ».
   Dans un texte, `{jours}` s'affiche avec le rythme de bilan de chaque cliente.
4. Entre deux bilans, « Noter une mesure » ne propose que les mesures, pas tout le questionnaire.

---

# Connexion par mot de passe

- L'écran de connexion propose **email + mot de passe**. En dessous, « Première connexion ou mot de passe oublié ? » envoie un **code par email**, comme avant.
- Après une connexion par code (ou par lien), l'app propose de **créer un mot de passe**. C'est facultatif : « Plus tard » est toujours possible.
- **Changer son mot de passe** : côté cliente, Profil → « Mon mot de passe » ; côté coach, « Mon mot de passe » en bas du menu.
- **Rester connectée** (cochée par défaut) : la connexion reste ouverte sur l'appareil. Décochée, elle se ferme quand le navigateur est fermé.

> Rien à régler dans Supabase : la connexion par mot de passe est déjà active.
> Pour tester côté cliente, la fenêtre de navigation privée oublie toujours la connexion à sa fermeture : c'est normal.

---

# Phase 5 — Aliments et recettes

## Mettre à jour la base de données (une seule fois)

1. Ouvre [`supabase/migrations/0006_aliments_recettes.sql`](../supabase/migrations/0006_aliments_recettes.sql) → **Copy raw file**.
2. Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».
3. Vérifie : **Storage** contient un espace **recettes** (marqué *Public* : ce sont les photos des plats, sans donnée personnelle).

## Dans ton dashboard, dans cet ordre

1. **Aliments** → **Importer la table Ciqual (3 049 aliments)**. Patiente environ 30 secondes.
   La table officielle de l'ANSES est importée avec ses catégories d'exclusion proposées automatiquement. Ce sont des propositions : vérifie celles des aliments que tu utilises, surtout pour les allergies.
2. **Recettes** → **Importer les 50 recettes de départ**.
3. Ouvre une recette pour la découvrir ou la modifier :
   - le **rôle** de chaque ingrédient indique ce que le moteur pourra ajuster :
     - **Protéine / Glucide / Lipide** : ajusté pour atteindre la cible correspondante ;
     - **Fruit** : ajusté dans sa fourchette ;
     - **Fixe** : légumes, épices, sauces légères, ne bouge pas ;
   - **Min / Max / Pas** encadrent les quantités que le moteur pourra proposer (le pas sert à l'arrondi : 5 g, 1 œuf…) ;
   - en haut du tableau, les macros de la recette de base.
4. Ajoute une photo à une recette, puis crée une recette de test avec « + Ajouter un ingrédient ».
5. **Fiche de ta cliente test** :
   - **Repas et cibles** : ajoute ses repas (petit-déjeuner, déjeuner, collation(s), dîner…) avec protéines, glucides et lipides. Les kcal se calculent seules. → **Enregistrer les repas**.
   - **Aliments exclus** : essaie le raccourci « Végétarienne », ajoute un aliment précis → **Enregistrer les exclusions**.
6. **Aliments** → **Nouvel aliment** : crée un aliment perso (valeurs de l'étiquette pour 100 g), avec une unité si besoin.

> Les recettes sont visibles côté cliente depuis la phase 7.

---

# Phase 6 — Le moteur de recettes adaptées

Rien à changer dans Supabase pour cette phase.

## Ce que fait le moteur

Pour chaque repas d'une cliente, il recalcule les quantités de chaque recette pour atteindre ses cibles de protéines, glucides et lipides :

- seuls les ingrédients **Protéine / Glucide / Lipide / Fruit** bougent, toujours entre leur **min** et leur **max**, arrondis au **pas** (5 g, 1 œuf…) ;
- les ingrédients **Fixes** ne bougent jamais ;
- une recette est **proposée** si chaque macro tombe dans l'écart accepté (réglable) ;
- une recette qui contient un **aliment exclu** n'est jamais proposée.

Le fichier [`docs/MOTEUR-CAS.md`](MOTEUR-CAS.md) montre des exemples concrets sur trois profils types.

## Mettre à jour tes recettes de départ (une seule fois)

Plusieurs recettes de départ ont été retravaillées pour que le moteur puisse les adapter à plus de cibles (6 ont changé de nom, par exemple « Tartine avocat & œufs brouillés »).

1. **Aliments** → **Importer la table Ciqual** (une correction de catégorie : le seitan est maintenant classé « Gluten »).
2. **Recettes** → **Mettre à jour les recettes de départ** → confirme.
   - Les 50 recettes de départ reprennent leur dernière version : titre, ingrédients, étapes.
   - Tes **photos**, tes **brouillons** et **tes propres recettes** ne changent pas.
   - Si tu avais modifié une recette de départ, ta modification est remplacée.

## Tester la phase 6

1. **Réglages** → carte **Recettes adaptées** :
   - **Écart accepté** : 10 % par macro, ou au moins 3 g (pour les petites cibles) ;
   - **Si une recette ne peut pas atteindre les cibles** : « Ne pas la proposer » (recommandé) ou « La proposer avec la mention approximative ».
2. **Clientes** → ta cliente test (avec ses repas et cibles remplis) → carte **Ses recettes** → **Aperçu des recettes**.
3. Un onglet par repas : les recettes proposées, avec les quantités calculées pour elle. Le chiffre à côté du repas est le nombre de recettes proposées.
4. Essaie :
   - change une cible dans sa fiche, puis reviens : les quantités changent ;
   - ajoute l'exclusion « Végétarienne » : les recettes avec viande ou poisson disparaissent (« X écartées ») ;
   - passe le réglage sur « La proposer avec la mention approximative » : des recettes marquées **Approximative** apparaissent en fin de liste.

---

# Phase 7 — Les recettes côté cliente et la liste de courses

## Mettre à jour la base de données (une seule fois)

1. Ouvre [`supabase/migrations/0007_liste_courses.sql`](../supabase/migrations/0007_liste_courses.sql) → **Copy raw file**.
2. Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

La liste de courses est **privée** : chaque cliente ne voit que la sienne, et toi non plus tu ne la vois pas.

## Les photos des recettes

4 recettes de départ ont maintenant leur photo, créée avec l'IA de Canva : bowl skyr myrtilles, pancakes à la banane, overnight oats, omelette épinards-feta.
Pour les afficher : **Recettes** → **Mettre à jour les recettes de départ** → confirme. Les photos que tu as ajoutées toi-même ne sont jamais remplacées.

Pour les autres recettes : ouvre la recette → **Ajouter une photo**.

## Tester la phase 7

Connecte-toi avec ta **cliente test** (sur ton téléphone, c'est encore mieux), après avoir rempli ses repas et cibles dans sa fiche.

1. Onglet **Recettes** :
   - « Quel repas veux-tu remplacer ? » : un bouton par repas, puis **Toutes** (pour s'inspirer) et **Favoris** ;
   - la recherche et les filtres (Rapide, Végétarien, Sucré…).
2. Ouvre une recette :
   - les quantités sont **les siennes**, calculées pour ce repas ;
   - si la recette convient à plusieurs repas, elle peut choisir lequel ;
   - **1 · 2 · 3 · 4** : le nombre de portions (batch cooking) multiplie les quantités ;
   - le **cœur** l'ajoute à ses favoris ;
   - en petit, les macros d'une portion (masquées si son suivi est en « mode sans chiffres »).
3. **Ajouter à ma liste de courses**, sur deux ou trois recettes.
4. **Ma liste de courses** (en haut de l'onglet Recettes) :
   - les ingrédients sont **additionnés** (deux recettes avec du poulet = une seule ligne) et rangés **par rayon** ;
   - toucher un article le coche ;
   - « Ajouter autre chose » pour le pain, le café… ;
   - **Envoyer ma liste** : sur téléphone, elle s'envoie par WhatsApp, SMS, Notes… ;
   - « Retirer » une recette, « Retirer les articles cochés », « Vider la liste ».

---

# Phase 8 — L'app sur le téléphone et les rappels de bilan

## 1. Mettre à jour la base de données (une seule fois)

1. Ouvre [`supabase/migrations/0008_rappels.sql`](../supabase/migrations/0008_rappels.sql) → **Copy raw file**.
2. Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

## 2. La clé Brevo (pour les emails)

1. Sur [brevo.com](https://app.brevo.com), clique sur ton nom en haut à droite → **SMTP & API** → onglet **API Keys** → **Generate a new API key**.
2. Nom : `application` → **Generate** → **copie** la clé (elle commence par `xkeysib-`). Ne la colle nulle part ailleurs que dans Vercel.
3. Vercel → ton projet → **Settings** → **Environment Variables** → **Add** :
   - Key : `BREVO_API_KEY`, Value : la clé, coche **Sensitive** → **Save**.

## 3. Les clés des rappels (notifications + envoi du matin)

1. Dans l'app : **Réglages** → carte **Rappels de bilan** → **Créer mes clés**.
2. Pour chacune des 3 lignes (`NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `CRON_SECRET`) : **Copier** → Vercel → **Add** → colle le nom et la valeur.
   - Coche **Sensitive** pour `VAPID_PRIVATE_KEY` et `CRON_SECRET` (pas pour la clé publique).
3. Vercel → **Deployments** → sur le dernier : **⋯** → **Redeploy**. Patiente 2 minutes.
4. Recharge **Réglages** : les 3 pastilles « Emails », « Notifications », « Envoi automatique » sont vertes ✓.

> Les clés sont créées dans ton navigateur : elles ne passent par aucun serveur, ni par moi.

## 4. Tester

**Les emails**
- **Réglages** → **M'envoyer un email de test** → regarde ta boîte (et les spams).
- Si Brevo refuse la clé : dans Brevo, menu **Sécurité** → **IP autorisées** → désactive le blocage des adresses IP inconnues (Vercel change d'adresse à chaque envoi).

**Le téléphone de ta cliente test**
1. Ouvre l'app sur le téléphone et connecte-toi avec ta cliente test.
2. Sur l'accueil, la carte **Installe l'app sur ton téléphone** explique comment faire :
   - iPhone : Safari → **Partager** → **Sur l'écran d'accueil** → **Ajouter** ;
   - Android : bouton **Installer l'app**, ou Chrome → **⋮** → **Ajouter à l'écran d'accueil**.
3. Ouvre l'app **depuis la nouvelle icône** → **Profil** (en haut à droite) → **Mes rappels de bilan** :
   - **Activer les notifications** → autorise ;
   - **M'envoyer un test** : la notification arrive en quelques secondes.
4. Dans ta fiche cliente, la carte **Rappels de bilan** indique si elle a activé les notifications et les rappels envoyés.

## Comment partent les rappels

- **Chaque matin** (entre 8 h et 10 h), l'app regarde chaque cliente active :
  - son bilan vient de s'ouvrir → « Ton bilan est prêt » ;
  - toujours pas envoyé **2 jours après** → une seule relance.
- Jamais deux fois le même rappel, et rien si le bilan est déjà envoyé.
- Tu règles le délai et les deux messages dans **Réglages** ; tu peux aussi tout mettre en pause.
- **Envoyer les rappels du jour maintenant** fait la même chose tout de suite (pratique pour tester).
- Tant qu'il n'y a pas de nom de domaine (phase 9), les emails peuvent arriver dans les spams : c'est normal.

---

# Phase 9 — Mise en ligne

## Étape 1 : brancher ton nom de domaine sur Vercel

L'app sera à l'adresse **https://app.fitw-cindy.fr**.

**Dans Vercel**
1. Ton projet → onglet **Settings** → menu de gauche **Domains** → **Add Domain**.
2. Écris `app.fitw-cindy.fr` → **Add** (s'il demande, choisis « Production »).
3. Vercel affiche « Invalid Configuration » et un petit tableau **Type / Name / Value**. Laisse cette page ouverte : la ligne de type **CNAME** est celle qu'on va recopier chez OVH.

**Chez OVH**
1. Connecte-toi sur [ovhcloud.com](https://www.ovh.com/manager/) → **Web Cloud** → **Noms de domaine** → **fitw-cindy.fr** → onglet **Zone DNS**.
2. **Ajouter une entrée** → choisis **CNAME**.
3. **Sous-domaine** : `app`. **Cible** : la valeur « Value » donnée par Vercel (elle finit par `vercel-dns.com`), avec un **point à la fin**. Exemple : `xxxx.vercel-dns-017.com.`
4. **Suivant** → **Valider**.

Après 5 à 30 minutes, Vercel passe en « Valid Configuration » ✅ et le cadenas HTTPS est créé tout seul.

**Ensuite, dans Vercel** → **Settings** → **Environment Variables** → **Add** :
- Key `SITE_URL`, Value `https://app.fitw-cindy.fr`, type **Config** → **Save**.
- Puis **Deployments** → **⋯** → **Redeploy**.

**Dans Supabase** (pour que les liens de connexion pointent vers la nouvelle adresse)
1. **Authentication** → **URL Configuration**.
2. **Site URL** : `https://app.fitw-cindy.fr` → **Save**.
3. **Redirect URLs** → **Add URL** : `https://app.fitw-cindy.fr/**` → **Save**. (Garde l'ancienne adresse vercel.app pour l'instant.)

**Tester** : ouvre https://app.fitw-cindy.fr, connecte-toi, et sur ton téléphone réinstalle l'app depuis cette nouvelle adresse (supprime l'ancienne icône).

> Vercel gratuit interdit en principe l'usage commercial : on démarre ainsi, et on basculera sur Netlify (gratuit, usage commercial autorisé) plus tard. L'app est déjà prête pour ce changement.

## Sauvegarde mensuelle

**Réglages** → **Télécharger une sauvegarde** : un fichier avec toutes les données. Fais-le une fois par mois et range-le dans un endroit privé.

> Les fichiers (PDF des plans, photos de suivi, photos de la communauté) ne sont **pas** dans ce fichier : il contient seulement leur emplacement. Ils restent rangés dans Supabase (**Storage**).

## Étape 2 : relier Brevo à ton domaine (emails à ton nom, moins de spams)

**A. Authentifier le domaine** (une seule fois, puis jusqu'à 48 h d'attente)
1. Brevo → ton nom en haut à droite → **Expéditeurs, domaines et IP dédiées** → onglet **Domaines** → **Ajouter un domaine**.
2. Écris `fitw-cindy.fr` → valide.
3. Si Brevo propose de **se connecter à ton hébergeur (OVH) pour tout configurer automatiquement**, accepte : c'est le plus simple.
4. Sinon, Brevo affiche 3 ou 4 lignes (Brevo code, DKIM, DMARC). Pour chacune, chez OVH → **Zone DNS** → **Ajouter une entrée** :
   - choisis le **type** indiqué par Brevo (**TXT** ou **CNAME**) ;
   - **Sous-domaine** : ce que Brevo indique comme « Hôte / Nom », **sans** `.fitw-cindy.fr` à la fin (ex. `brevo1._domainkey`, `_dmarc`, ou vide pour le Brevo code) ;
   - **Valeur / Cible** : copie exactement ce que donne Brevo (pour un CNAME, ajoute un point à la fin).
5. Retourne dans Brevo → **Authentifier ce domaine**. S'il dit que ce n'est pas encore bon, réessaie quelques heures plus tard.

**B. Créer l'expéditeur** (quand le domaine est authentifié ✅)
1. Brevo → **Expéditeurs, domaines et IP dédiées** → onglet **Expéditeurs** → **Ajouter un expéditeur**.
2. Nom : `Cindy · fitw_cindy` — Email : `cindy@fitw-cindy.fr`.
3. L'app utilisera automatiquement cet expéditeur pour les rappels.

**C. Les emails de connexion (codes)** : Supabase → **Authentication** → **Emails** → **SMTP Settings** → remplace l'adresse d'expéditeur par `cindy@fitw-cindy.fr` → **Save**.

## Étape 3 : avant d'inviter tes vraies clientes

### Sécurité de tes comptes (10 minutes, une fois)
Active la **double authentification** (code sur ton téléphone en plus du mot de passe) sur les comptes qui donnent accès aux données :
- [ ] Supabase (Account → Security)
- [ ] Vercel (Account Settings → Authentication)
- [ ] GitHub (Settings → Password and authentication)
- [ ] Brevo et OVH (paramètres du compte → Sécurité)

### RGPD : ce que l'app fait déjà
- Consentement explicite de chaque cliente à la première connexion (données de santé).
- Données hébergées dans l'Union européenne (Supabase, Paris) ; serveurs de l'app à Paris (Vercel) ; emails par Brevo (France).
- Après 3 ans d'accès fermé, le tableau de bord t'indique les clientes dont il faut supprimer les données.
- Chaque cliente ne voit que ses propres données ; tes notes restent privées ; ses listes de courses ne sont visibles que par elle.
- Export de ses mesures (Excel / CSV) depuis son suivi, suppression définitive depuis sa fiche.

### RGPD : ce que tu dois vérifier de ton côté
- [ ] **Ta politique de confidentialité** (sur ton site) mentionne :
  - les données collectées : identité, email, mesures, photos, ressentis, habitudes alimentaires (données de santé) ;
  - pourquoi : le suivi de ton accompagnement ;
  - sur quelle base : le consentement de la cliente ;
  - combien de temps : 3 ans après la fin de l'accompagnement ;
  - qui les héberge : Supabase (base de données, Paris), Vercel (hébergement de l'app, serveurs à Paris, société américaine), Brevo (emails, France), YouTube (vidéos d'exercices, sans cookie avant clic) ;
  - ses droits : accès, rectification, suppression, portabilité, retrait du consentement, réclamation à la CNIL ;
  - comment te contacter.
- [ ] Le lien de cette politique est dans **Réglages → Lien de ta politique de confidentialité**.
- [ ] Supabase : télécharge et garde le **DPA** (accord de traitement des données), dans Supabase → Organization → **Legal Documents**.
- [ ] Un **registre des traitements** simple (un tableau d'une page) : le modèle de la CNIL suffit.
- [ ] Données de santé : comme tu n'es pas professionnelle de santé, l'hébergement « HDS » ne s'applique en principe pas. En cas de doute, une vérification rapide auprès de la CNIL ou d'un juriste est une bonne idée.

### Nettoyer les données de test
- [ ] **Clientes** → chaque cliente test → **Supprimer définitivement** (supprime aussi ses bilans, photos et plans).
- [ ] **Recettes** : supprime les recettes de test éventuelles.
- [ ] **Supabase → Authentication → URL Configuration** : tu peux retirer l'ancienne adresse `vercel.app` des Redirect URLs.
- [ ] Fais une première **sauvegarde** (Réglages → Télécharger une sauvegarde).

Ensuite, crée tes vraies clientes depuis **Clientes → Nouvelle cliente** : elles reçoivent leur email de bienvenue de la part de `cindy@fitw-cindy.fr`.

---

# Phase 10 — La communauté

Un seul groupe d'échange entre tes clientes : messages, photos, réactions (❤️ 👏 💪 😂). Quand elle est ouverte, tes clientes ont un onglet **Communauté** dans la barre du bas, avec le nombre de nouveaux messages. Chaque cliente choisit de rejoindre ou non, après avoir accepté ta charte. Les autres voient **seulement son prénom** et ce qu'elle publie : jamais son suivi (poids, mesures, bilans, plans).

## 1. Mettre à jour la base de données (une seule fois)

1. Ouvre [`supabase/migrations/0009_communaute.sql`](../supabase/migrations/0009_communaute.sql) → **Copy raw file**.
2. Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

Rien à ajouter dans Vercel : les notifications utilisent les clés de la phase 8.

## 2. Ouvrir la communauté

1. Dashboard → **Communauté** (dans le menu ; sur téléphone, touche d'abord le bouton **Menu** en haut).
2. Relis et adapte la **charte** (le texte que chaque cliente accepte avant d'entrer).
3. Coche **Communauté ouverte** → **Enregistrer**. La carte « La communauté » apparaît sur l'accueil de tes clientes.

Décocher « Communauté ouverte » la cache aux clientes sans rien effacer.

## 3. Tester avec ta cliente test

1. Accueil → carte **La communauté** → lis la charte → coche la case → **Rejoindre**.
2. Écris un message, ajoute une **photo** (elle est réduite et ses informations cachées, comme la position GPS, sont retirées) → **Publier**.
3. Mets une réaction, puis **Supprimer** ton message.
4. Dans **Mes réglages** (en bas) : « Me prévenir des nouveaux messages » (une notification au plus par heure, sans le contenu du message ; il faut aussi avoir activé les notifications dans le profil).
5. De ton côté, publie un message : il apparaît avec le badge **Coach**. Tu peux l'**épingler** pour qu'il reste en haut (pratique pour un message de bienvenue).

## La modération

- **Signaler** : une cliente peut signaler le message d'une autre. Un nombre apparaît à côté de « Communauté » dans ton menu. Pour chaque signalement : **Supprimer le message** ou **Garder le message**.
- **Supprimer** : tu peux supprimer n'importe quel message ; chaque cliente peut supprimer les siens.
- **Retirer** une cliente (liste des membres, en bas) : elle ne voit plus la communauté et ne peut pas revenir seule. **Réintégrer** la fait revenir ; **Lui permettre de revenir** efface son adhésion (elle pourra de nouveau rejoindre seule).
- Une cliente dont l'accompagnement est **terminé** perd l'accès automatiquement. Si tu la **supprimes définitivement**, ses messages et ses photos partent avec elle.

## RGPD

- [ ] Ajoute la partie « Communauté » à ta politique de confidentialité (je l'ai rédigée dans ton document).
- La communauté est facultative : la cliente donne son accord en acceptant la charte, et peut partir quand elle veut (« Quitter la communauté »).

---

# Formule, paiement et suivi sportif

## Mettre à jour la base de données (une seule fois)

Deux fichiers, **dans cet ordre** (ignore le 1er s'il est déjà fait) :

1. [`0010_formule_paiement_sport.sql`](../supabase/migrations/0010_formule_paiement_sport.sql) → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».
2. [`0011_paiement_cote_cliente.sql`](../supabase/migrations/0011_paiement_cote_cliente.sql) → même chose.

## Utilisation

- **Nouvelle cliente** ou **fiche d'une cliente** → **Formule et paiement** : formule (les formules déjà utilisées te sont proposées), montant total, moyen de paiement, payé en 1 à 12 fois, date du 1er paiement.
- En plusieurs fois, le **1er paiement vaut 50 %** du total (modifiable : « Montant du 1er paiement »), puis le reste est réparti en **mensualités égales**, une par mois à la même date. Coche **Marquer payée** quand tu reçois un paiement. Si tu modifies ensuite le montant ou le nombre de fois, les échéances déjà payées sont gardées et les autres recalculées.
- Ton **tableau de bord** affiche les échéances **en retard** et celles des **14 prochains jours**.
- **Côté cliente** : dans son **profil**, carte « Ma formule et mes paiements » (formule, montant, échéancier, réglé / à venir). Ta **note** reste privée. Sur son accueil, une carte apparaît 3 jours avant une mensualité.
- **Rappel** : le matin de chaque échéance non cochée, elle reçoit un email et une notification (« Lui envoyer un rappel le jour de chaque échéance », cochée par défaut, à décocher cliente par cliente).
- Ces informations sont dans ta sauvegarde mensuelle et supprimées avec la cliente.
- **Suivi sportif inclus** (fiche → Infos et accès) : décoché, ta cliente ne voit plus l'onglet Sport, son programme sportif ni les vidéos d'exercices.

---

# Tes notifications (coach)

## Mettre à jour la base de données (une seule fois)

[`0012_notifications_coach.sql`](../supabase/migrations/0012_notifications_coach.sql) → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

## Activer

1. **Réglages** → **Mes notifications** : choisis ce qui te prévient (bilan envoyé et message signalé sont activés ; nouveau message de la communauté, au plus 1 par heure, est désactivé), et si tu veux aussi un **email**.
2. Sur **chaque appareil** (ordinateur et téléphone), ouvre Réglages et touche **Activer les notifications ici**, puis **M'envoyer un test**.
   - **iPhone** : installe d'abord l'app sur l'écran d'accueil (Safari → Partager → « Sur l'écran d'accueil »), ouvre-la depuis l'icône, connecte-toi avec ton compte coach, puis va dans Réglages.
   - **Ordinateur** : Chrome, Edge ou Safari ; autorise les notifications quand le navigateur le demande.
3. Une cliente envoie son bilan → tu reçois « Nouveau bilan 📝 · Prénom vient d'envoyer son bilan » ; toucher la notification ouvre le bilan.

---

# Photos de départ (avant / après)

Pour une cliente qui a commencé avant l'app : fiche → **Suivi et bilans** → **Photos de départ**. La date proposée est son démarrage ; ajoute ses photos face / profil / dos (et ses mesures du début si tu les as) → **Enregistrer le point de départ**. Elles deviennent l'« avant » du comparatif, pour toi et pour elle. Ce point de départ ne compte pas comme un bilan prévu et n'arrive pas dans ta file à traiter.

---

# Journal quotidien (ton tableau de suivi dans l'app)

## Mettre à jour la base de données (une seule fois)

[`0013_journal_quotidien.sql`](../supabase/migrations/0013_journal_quotidien.sql) → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

## Côté cliente

- **Suivi** → **Mon journal** (et une carte « Mon journal du jour » sur l'accueil tant que la journée n'est pas remplie).
- Chaque jour : poids, tour de taille, sommeil (« 7h30 » ou « 7,5 »), hydratation, pas, trainings, stress (1 à 5), digestion (1 à 5), règles, observations. Tout est facultatif. Pour rattraper un oubli : les **jours oubliés** des 3 dernières semaines s'affichent en boutons (un toucher pour le remplir, puis « Remplir le jour oublié suivant »), et **Remplir un autre jour** ouvre un calendrier jusqu'au début du suivi.
- En mode sans chiffres, poids et tour de taille sont masqués.

## Ce qu'on voit (elle et toi)

- **Synthèse** : poids et tour de taille de départ (moyenne de la semaine 1) → actuels, moyennes de sommeil, eau, pas, stress, digestion, trainings par semaine et total.
- **Écart mois par mois** (semaine 4, 8, 12… comparée à la semaine 1).
- **Semaine par semaine** : numéro, dates, moyennes (trainings : total), jours de règles, détail jour par jour avec les observations, couleurs repères (vert / beige / rose).
- **Les courbes** des moyennes hebdomadaires.
- Toi : fiche → **Suivi et bilans** → **Journal quotidien**, avec **Exporter le journal (Excel / CSV)**.
- Fiche → **Infos et accès** → case **Journal quotidien** (cochée par défaut) pour l'activer ou non par cliente.

---

# Message à toutes tes clientes et rappel quotidien du journal

## 1. Mettre à jour la base de données (une seule fois)

[`0014_annonces_rappel_journal.sql`](../supabase/migrations/0014_annonces_rappel_journal.sql) → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

## 2. Mettre l'horloge en route (une seule fois)

Les rappels du journal partent à l'heure choisie par chaque cliente : Supabase appelle l'app toutes les 15 minutes.

[`horloge-rappels.sql`](../supabase/horloge-rappels.sql) → **Copy raw file** → Supabase → **SQL Editor** → **New query** → colle → **Run** → « Success ». Supabase crée lui-même la clé qui protège cet appel : rien à copier ailleurs.

Pour vérifier, le lendemain : Supabase → **Integrations** → **Cron** (ou Database → Cron Jobs) → « rappels-journal » doit avoir des exécutions réussies.

## Utilisation

- **Message à toutes** : tableau de bord → **Un message à toutes mes clientes** → ton texte, **À qui ?** (depuis la mise à jour 0055 : toutes, clientes en suivi ou abonnées), la page où elle arrive en touchant le message (communauté, journal…) → **Envoyer mon message**. Notification à celles qui les ont activées, et un mot « Un mot de Cindy » sur l'accueil de toutes pendant 24 h (elles peuvent le fermer). **Retirer** l'enlève avant la fin.
- **Rappel du journal** : chaque cliente le règle dans **Mon journal** → « Me le rappeler chaque jour » (20 h 30 par défaut, ou l'heure qu'elle veut, ou coupé). Notification seulement (pas d'email), une fois par jour, et rien si sa journée est déjà remplie. Il faut qu'elle ait activé les notifications dans son profil.

---

# Plan alimentaire dans l'app (à la place de Nutrium)

## 1. Mettre à jour la base de données (une seule fois)

[`0015_plan_alimentaire.sql`](../supabase/migrations/0015_plan_alimentaire.sql) → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

## 2. Faire un plan

Fiche de la cliente → carte **Plan alimentaire** → **Faire son plan alimentaire**.

1. **Ses besoins** (visibles par toi seulement) : sexe, date de naissance, taille, poids actuel (pré-rempli avec son journal) et objectif, formule (Black par défaut), activité actuelle et visée. L'app calcule le métabolisme de base et la dépense ; tu choisis l'objectif calorique (ou **Prendre … kcal**), puis la répartition lipides / glucides / protéines avec les curseurs (grammes et g/kg calculés) et les fibres. **Enregistrer les besoins**.
2. **Nouveau plan** : vide (avec les repas de sa fiche) ou **copie** d'un plan existant, même d'une autre cliente. Les recommandations de ton dernier plan sont reprises.
3. Dans l'éditeur, pour chaque repas : l'heure, le nom, **Ajouter un aliment** (recherche Ciqual + tes aliments), la quantité en grammes ou en unités (œuf, tranche…). **+ ou…** ajoute une alternative : la quantité équivalente est calculée toute seule (en calories, ou en protéines / glucides / lipides au choix). Si tu corriges une quantité à la main, elle ne bouge plus (**recalculer** pour revenir au calcul). Notes par repas, recommandations en bas.
4. À droite, l'**analyse** : calories, lipides, glucides, protéines, fibres du plan par rapport à ses objectifs, et la répartition par repas.
5. **Enregistrer** (ou Ctrl + S), puis **Publier pour …** : elle le voit dans son onglet **Nutrition** (et reçoit une notification si elle les a activées). **Mettre à jour son plan** republie après des changements ; **Retirer** l'enlève de son appli. **PDF** télécharge le plan.

Bon à savoir : en mode « sans chiffres », elle voit les quantités mais pas les calories ni les macros (dans l'app comme dans le PDF). Ses anciens plans PDF restent accessibles (lien « Voir mes anciens plans en PDF »). Les fibres s'afficheront quand la table Ciqual aura été remise à jour (le site de l'ANSES était en maintenance).

---

# Programme sportif construit avec Claude

## 1. Mettre à jour la base de données (une seule fois)

[`0016_programme_sportif.sql`](../supabase/migrations/0016_programme_sportif.sql) → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

## 2. Faire un programme

Fiche de la cliente → carte **Programme sportif** → **Son programme sportif**.

1. **Copier la consigne pour Claude** → colle-la au début d'une conversation Claude. Astuce : crée une fois pour toutes un **projet Claude** « Programmes sportifs » et colle la consigne dans ses instructions ; chaque nouvelle conversation du projet la connaîtra.
2. Décris ta cliente à Claude (objectif, niveau, matériel de la box, nombre de séances, blessures…) **sans son nom**, et construisez le programme ensemble.
3. Quand il te convient, écris **« format application »** : Claude répond avec le programme dans un bloc de code.
4. Copie **toute** sa réponse → colle-la dans l'app → **Importer le programme** → tu vois l'aperçu tel qu'elle le verra.
5. **Publier pour …** : elle le voit dans son onglet **Sport** (et reçoit une notification si elle les a activées).

**Tu as déjà le programme en PDF ?** Dans ta conversation Claude (avec la consigne), joins le PDF et écris : *« Retranscris ce programme au format application »*. Claude le recopie fidèlement ; tu colles sa réponse dans l'app comme d'habitude. Pense à recopier la consigne à jour (bouton **Copier la consigne pour Claude**) dans les instructions de ton projet Claude : elle explique maintenant comment écrire les séries, les repos et les formats pour le mode séance.

Pour **modifier** : sur la page du programme, **Copier le programme pour Claude** → colle-le dans Claude avec tes changements → colle sa réponse dans **Remplacer par cette version** → **Republier**.

Bon à savoir : le suivi sportif doit être coché dans la fiche, sinon elle n'a pas d'onglet Sport. Si un exercice porte le même nom qu'une vidéo de ta bibliothèque (ex. « Squat goblet »), elle aura un bouton **Voir la vidéo**. Ses anciens programmes PDF restent accessibles.

---

# Revenus

## 1. Mettre à jour la base de données (une seule fois)

[`0017_revenus.sql`](../supabase/migrations/0017_revenus.sql) → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

## 2. Utilisation

Menu **Revenus** :

- **En haut** : encaissé dans l'année (et ce qui était prévu), ce mois-ci, moyenne par mois, ce qu'il reste à encaisser (dont en retard). Flèches pour changer d'année.
- **Mois par mois** : encaissé (à la date réelle du virement) et prévu (à la date d'échéance). Touche un mois pour ne voir que ses encaissements ; « Voir le tableau » donne les chiffres.
- **À encaisser** : les retards d'abord. **Encaissé** → choisis la vraie date du virement. **Reporter / modifier** → nouvelle date prévue, montant, note (« report demandé par la cliente »…).
- **Encaissements** : tout ce qui est rentré ; **Modifier** pour corriger une date ou un montant (ou annuler un encaissement en décochant « Encaissé »).
- **Ajouter un revenu** : ce qui n'est pas dans un échéancier (séance ponctuelle, atelier, ebook…), avec ou sans cliente.
- **Par formule / par moyen de paiement** : d'où viennent tes revenus.
- **Exporter (Excel)** : tous les encaissements de l'année avec le total, pour ta comptabilité.

Les mêmes boutons sont dans la fiche de chaque cliente (Formule et paiement). Bon à savoir : enregistrer la formule ne touche plus aux dates que tu as reportées, sauf si tu changes le montant, le nombre de fois ou la date du 1er paiement.

---

# Changement de programme sportif (toutes les 6 semaines)

## 1. Mettre à jour la base de données (une seule fois)

[`0018_renouvellement_programme.sql`](../supabase/migrations/0018_renouvellement_programme.sql) → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

Les programmes déjà publiés reçoivent automatiquement une date de changement 6 semaines après leur publication.

## 2. Utilisation

- Quand tu **publies un nouveau programme**, le prochain changement est prévu **6 semaines plus tard**. Republier le même programme après une correction ne change pas la date.
- **Tableau de bord** : la carte « Programmes sportifs à changer » liste les changements en retard ou dans les 14 jours.
- **Rappel** : le matin, 7 jours avant, 3 jours avant, le jour même, puis tous les 3 jours pendant 2 semaines tant que le suivant n’est pas dans l’appli, tu reçois une notification (et un email si tu les as activés dans Réglages → Notifications). Plusieurs clientes le même jour = un seul message.
- **Reporter** (vacances, blessure…) : ouvre son programme → carte **Changement de programme** → choisis une date, ou **Reporter d'une semaine**. Les rappels suivent la nouvelle date.
- **Fiche cliente** : « Semaine 3 sur 6 · prochain programme le … ». Ta cliente voit aussi « Semaine 3 sur 6 » dans son onglet Sport.

---

# Mode séance (la cliente suit sa séance pas à pas)

## 1. Mettre à jour la base de données (une seule fois)

[`0019_seances_faites.sql`](../supabase/migrations/0019_seances_faites.sql) → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

Sans cette mise à jour, le mode séance fonctionne, mais les séances validées ne sont pas enregistrées.

## 2. Comment ça marche pour ta cliente

Onglet **Sport** → elle ouvre une séance → **▶ Commencer la séance** :

1. **Échauffement**, puis **C'est parti**.
2. **Chaque série** s'affiche en grand : exercice, série 2/4, répétitions, charge, tempo, consignes, lien vers la vidéo.
3. Elle touche **Fait ✓ · Repos 1:30** : le **minuteur de repos** démarre (−15 s / +15 s / Passer). À la fin : bip + vibration, et **la série suivante s'affiche toute seule**. Ainsi de suite, exercice après exercice.
4. **Circuits** (« 3 tours ») : les exercices s'enchaînent, puis on recommence. **AMRAP / EMOM / For time / Tabata** : un grand minuteur pour le bloc (bip à chaque minute en EMOM, chrono « J'ai fini ! » en For time).
5. **Séance terminée** : elle choisit son ressenti (de 😌 très facile à 🥵 très dur), peut t'écrire un mot, puis **Valider ma séance**.

L'écran reste allumé pendant la séance. Si elle quitte l'appli (pour regarder une vidéo par exemple), elle reprend là où elle s'était arrêtée.

## 3. Ce que tu vois

- Page **Programme sportif** de la cliente : carte **Séances faites** (date, durée, ressenti, son mot).
- **Fiche cliente** : « 3 séances faites ces 7 derniers jours · dernière : … ».
- Sur la page d'un programme, **▶ Tester le mode séance** te montre exactement ce qu'elle verra (rien n'est enregistré).

Pour que le guidage soit juste, chaque exercice de force doit avoir **series** (un chiffre) et **repos** (« 90 s », « 2 min ») : la consigne Claude le demande déjà.

---

# Programmes planifiés (tous les programmes d'un coup, mis en ligne toutes les 6 semaines)

## 1. Mettre à jour la base de données (une seule fois)

[`0020_programmes_planifies.sql`](../supabase/migrations/0020_programmes_planifies.sql) → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

## 2. Préparer tous ses programmes d'un coup

1. Vérifie la **date de début du coaching** dans sa fiche (Infos) : le planning part de cette date.
2. Dans Claude (avec la consigne à jour), joins **tous ses PDF** et écris : *« Retranscris ces programmes au format application, un bloc par programme, dans l'ordre »*.
3. Copie toute la réponse → fiche → **Programme sportif** → colle → **Importer le programme** : tous les programmes sont créés en brouillon.
4. Carte **Planning des programmes** → **Planifier toutes les 6 semaines**. Le programme de la période en cours passe en ligne tout de suite (si elle n'en a pas déjà un), les suivants prennent chacun une date, 6 semaines après le précédent.
5. Une date à changer (vacances, blessure) ? Modifie-la dans le planning → **Planifier**. **Retirer du planning** le remet en brouillon.

## 3. Ce qui se passe ensuite (tout seul)

- Un programme planifié **reste caché** à ta cliente jusqu'à sa date.
- **3 jours avant** : elle reçoit une notification « Ton nouveau programme sportif arrive vendredi 20 novembre (dans 3 jours) » et voit un encadré dans son onglet Sport.
- **Le jour J** : le nouveau programme remplace l'ancien (le matin, ou dès qu'elle ouvre l'onglet Sport) et elle reçoit « Ton nouveau programme sportif est là 💪 ».
- Tu n'as plus le rappel « programme à changer » pour cette cliente : le changement est déjà prévu.

---

# Poids utilisés (mode séance)

## 1. Mettre à jour la base de données (une seule fois)

[`0021_charges_series.sql`](../supabase/migrations/0021_charges_series.sql) → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

## 2. Pour ta cliente

Sur chaque série du mode séance, un champ **Poids utilisé** (boutons − / + d'un kilo, ou elle tape le poids, ex. 15,5).

- **La dernière fois (dim. 15 nov.) : 12 · 12 · 14 · 14 kg** s'affiche sous le champ, la série en cours en gras.
- Le poids est **proposé** : celui de sa série d'avant, sinon celui de la même série la dernière fois. Si elle ne change rien, **Fait ✓** l'enregistre tel quel.
- Exercice sans charge prévue (gainage, rameur…) : le champ est replié, **+ Noter le poids utilisé** l'ouvre.
- À la fin : **Tes poids du jour**, exercice par exercice.

Chaque poids est enregistré dès qu'elle touche **Fait ✓** (et renvoyé à la validation si le réseau avait coupé). Elle le retrouve sur n'importe quel téléphone.

## 3. Pour toi

Page **Programme sportif** de la cliente → carte **Poids utilisés** : pour chaque exercice, sa dernière séance, la précédente, et la progression (ex. **+1,5 kg**).

---

# Analyse & conseils (par cliente)

## 1. Mettre à jour la base de données (une seule fois)

[`0022_besoins_objectif.sql`](../supabase/migrations/0022_besoins_objectif.sql) → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

## 2. Pour des conseils complets

Dans **Plan alimentaire → Ses besoins**, renseigne : taille, date de naissance, poids, **son objectif** (perte, maintien, prise de masse, recomposition) et **ce qu'elle mange aujourd'hui** (estimation en kcal/jour, d'après son journal alimentaire ou Nutrium).

## 3. Ce que fait l'analyse

Fiche cliente → carte **Analyse & conseils** → **Voir l'analyse et les conseils**. L'appli croise ses pesées et mensurations (bilans + journal), ses ressentis (énergie, sommeil, stress, faim, « le plan me convient ? »), son journal (pas, sommeil, eau, digestion), son plan alimentaire, ses séances et ses charges :

- **Chiffres clés** : poids et évolution, rythme sur 4 semaines (kg et % par semaine), tour de taille, calories (mange / objectif / dépense), protéines en g/kg, séances par semaine, pas, sommeil.
- **Plan de départ progressif** quand elle mange nettement sous ses besoins : +100 kcal par semaine jusqu'à sa maintenance, avec les paliers semaine par semaine.
- **Conseils**, classés « À traiter en priorité », « À surveiller », « Bon à savoir » et « Ses réussites » : stagnation (vérifications, puis −5 %, diet break après 12 semaines de déficit), recomposition (poids stable mais taille qui baisse : ne rien couper), perte trop rapide, prise de masse qui ne monte pas, déficit trop fort, objectif sous le métabolisme de base, protéines basses, besoins à recalculer, plan ancien, fatigue, sommeil, stress, faim, plan qui ne convient pas, peu de pas, activité en baisse, hydratation, digestion, séances manquées, charges qui stagnent, bilans manqués, fin de suivi…

Ce sont des pistes calculées à partir de repères de coaching courants : elles ne remplacent ni ton jugement ni un avis médical.

---

# Garder le contact (propositions de messages)

## 1. Mettre à jour la base de données (une seule fois)

[`0023_messages_cliente.sql`](../supabase/migrations/0023_messages_cliente.sql) → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

## 2. Utilisation

Sur ton **tableau de bord**, carte **Garder le contact 💬** : ce qui a changé cette semaine par rapport à la semaine d'avant (d'après son journal et ses séances), avec un petit mot prêt à envoyer.

- **À relancer** : elle bouge moins (NEAT en baisse), dort moins, est plus stressée, boit moins, ne remplit plus son journal, n'a fait aucune séance.
- **À féliciter** : plus de pas, meilleur sommeil, séances régulières, courbe de poids qui descend (jamais si elle est en mode sans chiffres).

Pour chaque proposition, modifie le texte si tu veux, puis :
- **Envoyer dans l'appli** : elle reçoit une notification et voit « Un mot de Cindy » sur son accueil pendant 14 jours ;
- **Copier** : pour l'envoyer toi-même (WhatsApp, Instagram…) ;
- **Ignorer**.

Une proposition traitée ne revient pas de la semaine.

---

# Petit mot du jour

Rien à installer, aucune mise à jour de la base.

- À la **première ouverture de l'appli dans la journée**, ta cliente voit une petite fenêtre « Ton petit mot du jour », signée Cindy 💛. Elle la ferme avec « Merci, belle journée ✨ ».
- La phrase reste ensuite toute la journée sous « Bonjour … » sur son accueil.
- La phrase change chaque jour : la même pour toutes tes clientes, et aucune ne revient avant d'avoir fait le tour des 100 phrases (environ 3 mois).
- Pour modifier ou ajouter des phrases : fichier `src/lib/encouragements.ts` (une phrase par ligne, entre guillemets).

---

# Relance programme sportif

Rien à installer.

Tant que le **programme suivant n'est ni en ligne ni planifié** dans l'appli, tu reçois un rappel (notification, et email si activés dans Réglages → Notifications) :
- **7 jours avant** la fin de son programme ;
- **3 jours avant** : « le suivant n'est pas encore dans l'appli » ;
- **le jour J** ;
- puis une **relance tous les 3 jours** pendant 2 semaines si rien n'a bougé.

Les relances s'arrêtent dès que tu publies ou planifies son prochain programme, ou si tu reportes la date de changement. La cliente apparaît aussi dans ton tableau de bord (« en retard » si la date est passée).

---

# Notifications : tout ce qui se passe dans l'appli

## 1. Mettre à jour la base de données (une seule fois)

[`0024_notifications_coach_tout.sql`](../supabase/migrations/0024_notifications_coach_tout.sql) → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

## 2. Choisir ce que tu reçois

**Réglages → Mes notifications** : tout est coché au départ, décoche ce que tu ne veux pas.

- **Note à lire vite ⚠️** : une cliente écrit, dans les notes de sa journée ou en commentaire de séance, quelque chose qui parle de **douleur / blessure**, de **santé** (malaise, médecin, enceinte…), de **moral ou de rapport à la nourriture** (crise, angoisse, envie d'abandonner…) ou d'une **demande pour toi** (« urgent », « appelle-moi », une question à Cindy…). Notification + email. Elle apparaît aussi en tête de ton tableau de bord pendant 3 jours.
- **Bilan envoyé** (notification + email).
- **Journée remplie** : une fois par jour et par cliente (notification seulement).
- **Séance de sport faite** (notification seulement).
- **Programme sportif à changer** : 7 j et 3 j avant, le jour J, puis relance tous les 3 jours (notification + email).
- **Message signalé** et **nouveau message dans la communauté**.
- **Recevoir aussi un email**.

Pour la confidentialité, la notification ne recopie jamais ce que la cliente a écrit : elle dit seulement de quoi il s'agit. Tu lis le texte dans l'appli.

Le repérage se fait par mots-clés : il ne remplace pas ta lecture, mais il te prévient vite quand quelque chose ressemble à une alerte.

---

# Sauvegarde complète et tâche du matin indépendante de l'hébergeur

## 1. Mettre à jour la base de données (une seule fois)

[`0025_tache_du_matin.sql`](../supabase/migrations/0025_tache_du_matin.sql) → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

## 2. Mettre l'horloge du matin en route (une seule fois)

Jusqu'ici, les rappels de bilan, de paiement et la mise en ligne des programmes planifiés partaient grâce à Vercel. Si tu passes sur Netlify, Vercel ne les lancera plus. Désormais, c'est **Supabase** qui les lance chaque matin à **7 h (heure de Paris)**, quel que soit l'hébergeur.

[`horloge-rappels.sql`](../supabase/horloge-rappels.sql) → **Copy raw file** → Supabase → **SQL Editor** → **New query** → colle → **Run** → « Success ».

- C'est le même fichier que pour les rappels du journal : le relancer est sans danger, il ajoute simplement l'horloge du matin.
- L'adresse de l'app est écrite dans ce fichier (`https://app.fitw-cindy.fr`). Si ton adresse change un jour, remplace-la aux deux endroits avant de cliquer sur **Run**.
- Vercel (ou Netlify) garde sa propre tâche du matin, en secours. **Rien ne part en double** : le premier passage du jour fait le travail, les suivants voient « déjà faite » et ne font rien. Si un passage échoue, le suivant reprend.

## 3. Vérifier que la tâche a bien tourné

Le lendemain matin :
- **Dans l'app** : **Réglages** → carte **Rappels de bilan** → « Tâche du matin : dernier passage lundi 24 novembre à 07:00 (horloge Supabase) · ✓ terminée ».
- **Dans Supabase** : **Integrations** → **Cron** (ou Database → Cron Jobs) → « tache-du-matin » : deux exécutions par jour (à 5 h et 6 h, heure anglaise), toutes « Succeeded ». C'est normal : une seule des deux appelle l'app, celle qui tombe à 7 h à Paris (l'heure change entre l'été et l'hiver).
- Si la ligne dans Réglages affiche **⚠️ en échec**, la tâche sera relancée au passage suivant (Vercel ou Netlify dans la matinée, sinon le lendemain). Si ça se répète, préviens-moi.

## 4. La sauvegarde est maintenant complète

**Réglages** → **Télécharger une sauvegarde** contient désormais toutes les tables : plans alimentaires, programmes sportifs, séances faites et poids utilisés, besoins, revenus, messages, annonces, communauté…

Seules exceptions, volontaires :
- les **listes de courses** (privées, tu n'y as pas accès) ;
- les **abonnements aux notifications** (adresses techniques des téléphones, inutiles ailleurs).

Rappel : les **fichiers** (PDF, photos) ne sont pas dans la sauvegarde, seulement leur emplacement. Ils restent dans Supabase → **Storage**. Pour en garder une copie, télécharge-les depuis cet écran.

Une vérification automatique empêche désormais d'oublier une nouvelle table dans la sauvegarde.

## 5. Tester

1. **Réglages** → **Télécharger une sauvegarde** → ouvre le fichier avec un éditeur de texte : en haut, `"tables_illisibles": []` doit être vide (sinon, une mise à jour de la base n'est pas faite) et `"tables_exclues"` liste les 3 exceptions.
2. Le lendemain de l'étape 2 : la ligne « Tâche du matin » dans **Réglages** (voir l'étape 3).
3. Les tests des parcours principaux (connexion, bilan, recette, bilan côté coach) se lancent sur l'ordinateur du développeur avec `npm run test:e2e` : ils utilisent une base simulée, jamais ta vraie base.

---

# Formulaire Tally, contrat dans l'app, brouillon de réponse par Claude

## 1. Mettre à jour la base de données (une seule fois)

Pour chacun de ces 3 fichiers, dans l'ordre : lien → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

1. [`0026_demandes_inscription.sql`](../supabase/migrations/0026_demandes_inscription.sql) (formulaire Tally)
2. [`0027_contrat.sql`](../supabase/migrations/0027_contrat.sql) (contrat)
3. [`0028_brouillon_claude.sql`](../supabase/migrations/0028_brouillon_claude.sql) (brouillon Claude)
4. [`0029_contrat_variables.sql`](../supabase/migrations/0029_contrat_variables.sql) (contrat rempli pour chaque cliente)

## 2. Formulaire Tally → fiche « à valider »

Chaque réponse à ton formulaire d'inscription Tally crée une **fiche à valider** dans **Clientes**. La personne ne reçoit rien : tu vérifies, puis tu cliques sur **Vérifier et inviter**.

**A. Préparer les questions de ton formulaire.** L'app reconnaît les questions par les mots de leur intitulé :

| Champ de la fiche | L'intitulé de la question doit contenir… | Exemple |
|---|---|---|
| Prénom (obligatoire) | « prénom » | « Ton prénom » |
| Nom | « nom » | « Ton nom » |
| Email (obligatoire) | « email » ou « e-mail » (ou une question de type *Email*) | « Ton adresse email » |
| Objectif | « objectif » | « Quel est ton objectif principal ? » |
| Exclusions | « allergies », « intolérances », « évites », « n'aimes pas »… | « Allergies ou aliments que tu évites ? » |

- Toutes les autres questions (rythme de vie, sport, etc.) sont gardées telles quelles : tu les lis dans « Toutes ses réponses ».
- Pour l'objectif, l'app reconnaît « perdre », « tonifier », « prise de masse », « stabiliser »… Sinon, tu le choisis toi-même dans ses besoins.
- Pour les exclusions, l'app propose des catégories : gluten, lactose → produits laitiers, végétarienne → viandes et poissons, cacahuètes → arachide, etc. Tu les vois avant de créer la fiche, et tu peux tout corriger ensuite.

**B. Brancher Tally à l'app** (une seule fois)
1. Tally → ton formulaire → onglet **Integrations** → **Webhooks** → **Connect**.
2. **Endpoint URL** : `https://app.fitw-cindy.fr/api/tally`
3. Active **Signing secret**. Écris une longue suite de lettres et de chiffres au hasard (ou garde celle que Tally propose) et **copie-la**.
4. Vercel → ton projet → **Settings** → **Environment Variables** → **Add** : nom `TALLY_SIGNING_SECRET`, valeur = la suite copiée, coche **Sensitive** → **Save**. Puis **Deployments** → **⋯** → **Redeploy**.
   (Le jour où tu passes sur Netlify, ajoute la même variable dans Netlify.)
5. Dans Tally, clique sur **Save**.

**Doublons** : si la même personne envoie le formulaire deux fois, sa demande est mise à jour, sans en créer une deuxième. Si un compte existe déjà avec cet email, la fiche affiche « ⚠️ Un compte existe déjà », avec un lien vers sa fiche.

**Tester**
1. Remplis toi-même ton formulaire Tally avec une adresse de test.
2. Dans l'app : **Clientes** → en haut, **Fiches à valider (1)**, avec ses réponses et les exclusions proposées. Tu reçois aussi une notification « Nouvelle demande d'inscription » (case dans **Réglages → Mes notifications**).
3. **Vérifier et inviter** → le formulaire de création est pré-rempli. Ajuste si besoin → **Créer sa fiche et l'inviter**. L'email de connexion ne part que si la case « Lui envoyer tout de suite l'email de connexion » est cochée.
4. Si rien n'arrive : Tally → **Integrations** → 🕔 à côté du webhook → la liste des envois. « 401 » veut dire que la clé de signature ne correspond pas à celle de Vercel.

## 3. Contrat accepté dans l'app avant le premier accès

1. **Réglages** → **Mon contrat** :
   - **Numéro de version** : par exemple `1` ;
   - **Texte de ton contrat** : colle le texte complet ;
   - **Phrase de la case « renonciation »** : colle la phrase exacte de ton contrat ou de ton conseil juridique (l'app n'invente aucun texte juridique) ;
   - **Enregistrer le contrat**.
2. À sa première connexion, juste après l'écran sur ses données, une nouvelle cliente lit le contrat et coche **deux cases obligatoires** :
   - « J'ai lu et j'accepte le contrat ci-dessus (version 1) » ;
   - ta phrase de renonciation.

   On garde la version, le texte exact, la date et l'heure. On ne garde pas l'adresse IP, comme tu l'as choisi.
3. **Changer de contrat** : modifie le texte **et le numéro de version** (l'app refuse de changer le texte d'une version déjà acceptée).
   - Les nouvelles clientes acceptent la nouvelle version.
   - Celles qui ont déjà accepté une version ne sont pas redemandées.
   - Les clientes déjà en cours avant la mise en place du contrat ne sont jamais bloquées.
4. Sur la fiche d'une cliente, rubrique **Contrat** : la version acceptée, la date et l'heure, et **Télécharger la preuve (PDF)**. Le PDF contient ses nom et email, la version, la date, les deux cases cochées et le texte complet accepté.

**Tester** : crée une cliente de test (avec ta propre adresse email), connecte-toi avec elle sur ton téléphone, accepte l'écran des données puis le contrat. Ensuite, regarde sa fiche → **Contrat** → **Télécharger la preuve (PDF)**.

### Contrat rempli automatiquement pour chaque cliente

**Mettre à jour la base (une seule fois)** : [`0029_contrat_variables.sql`](../supabase/migrations/0029_contrat_variables.sql) → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

Dans le texte du contrat, écris ces mots avec les doubles accolades : l'app les remplace par les informations de chaque cliente.

| Écris | Remplacé par |
|---|---|
| `{{prenom}}` · `{{nom}}` · `{{email}}` | sa fiche |
| `{{adresse}}` | son adresse : elle la tape sur l'écran du contrat |
| `{{date_naissance}}` | sa date de naissance : elle la tape (pré-remplie si tu l'as saisie dans ses besoins) |
| `{{formule}}` · `{{montant_total}}` | sa fiche → Formule et paiement |
| `{{paiement}}` | « Intégral » ou « Échelonné (en 3 fois) » |
| `{{jour_echeance}}` | le jour du mois de ses versements (d'après son échéancier) |
| `{{date_debut}}` | la date de début de son coaching |
| `{{date}}` | la date à laquelle elle accepte |

- Remplis sa **Formule et paiement** avant de l'inviter : une information manquante s'affiche « — ».
- Sur sa fiche, rubrique **Contrat** → **Voir son contrat tel qu'elle le lira**.
- La preuve (PDF) contient le contrat **rempli**, exactement tel qu'elle l'a lu et accepté.

## 4. Brouillon de réponse au bilan par Claude (facultatif, désactivé par défaut)

Sur un bilan, le bouton **✨ Proposer un brouillon** demande à Claude une réponse écrite à ton nom (« je »). Le ton est chaleureux, avec :
- une priorité, puis un ou deux points secondaires ;
- ce qu'on laisse de côté pour l'instant ;
- un recadrage bienveillant si ce qu'elle raconte ne colle pas avec ses chiffres.

Le brouillon arrive dans ta zone de retour : tu le relis, tu le modifies, et **il ne part que quand tu cliques sur Envoyer**. Le bouton « Copier pour Claude » reste là.

**Ce qui est envoyé à Claude** : exactement le texte de « Copier pour Claude », c'est-à-dire ses réponses et ses mesures.
- Ni nom, ni email, ni photo, ni date précise ; son prénom est remplacé par « [prénom] » et remis seulement dans ta zone de retour.
- L'envoi se fait depuis le serveur de l'app, jamais depuis le téléphone ou l'ordinateur.

**Activer**
1. Crée un compte sur **platform.claude.com** → **API Keys** → **Create Key** → copie la clé (elle commence par `sk-ant-`). Ne la colle jamais ailleurs que dans Vercel.
2. Dans **Billing**, ajoute quelques euros de crédit et fixe une **limite de dépense mensuelle** (par exemple 5 €).
3. Vercel → **Settings** → **Environment Variables** → **Add** : `ANTHROPIC_API_KEY` = ta clé, coche **Sensitive** → **Save** → **Redeploy**.
4. Dans l'app : **Réglages** → **Brouillon de réponse par Claude** → active l'interrupteur.

**Coût approximatif** : environ **2 à 5 centimes par brouillon** (modèle Claude Opus 5.5, à 4 $ par million de mots-jetons lus et 20 $ par million écrits ; un bilan, c'est environ 2 000 jetons lus et 500 à 2 000 écrits). Avec 15 clientes et 2 bilans par mois, ça fait **environ 1 à 1,50 € par mois**. Tu ne paies que les brouillons demandés.

**Paragraphe à ajouter à ta politique de confidentialité** (à adapter avec ton conseil si besoin) :

> **Aide à la rédaction des retours de bilan.** Pour m'aider à rédiger mes retours, je peux transmettre le contenu de ton bilan (tes réponses et tes mesures) à Anthropic PBC, éditeur de l'outil d'intelligence artificielle Claude. Ce contenu est pseudonymisé avant l'envoi : il ne contient ni ton nom, ni ton adresse email, ni tes photos, ni de date précise. La proposition obtenue est toujours relue et modifiée par moi avant de t'être envoyée ; aucune décision n'est prise automatiquement. Anthropic agit en tant que sous-traitant, n'utilise pas ces données pour entraîner ses modèles et les supprime après une courte durée de conservation, selon ses conditions commerciales. Anthropic étant situé aux États-Unis, ce transfert est encadré par les clauses contractuelles types de la Commission européenne. Tu peux t'opposer à cet usage à tout moment en me l'écrivant : je rédigerai alors mes retours sans cet outil.

Avant de publier ce paragraphe, vérifie sur le site d'Anthropic leurs conditions actuelles (durée de conservation, accord de traitement des données) : elles peuvent évoluer.

**Tester** : ouvre un bilan reçu → **✨ Proposer un brouillon** → en 10 à 60 secondes, le texte apparaît, commençant par « Coucou [son prénom] ». Modifie-le, puis **Envoyer**.

---

# Séance sans réseau et questionnaire d'arrivée

## 1. Mettre à jour la base de données (une seule fois)

Pour chacun de ces 2 fichiers, dans l'ordre : lien → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

1. [`0030_seances_hors_connexion.sql`](../supabase/migrations/0030_seances_hors_connexion.sql) (séance sans réseau)
2. [`0031_questionnaire_arrivee.sql`](../supabase/migrations/0031_questionnaire_arrivee.sql) (questionnaire d'arrivée)
3. [`0032_questionnaire_precoaching.sql`](../supabase/migrations/0032_questionnaire_precoaching.sql) (ton questionnaire pré-coaching à la place des questions de départ)

## 2. Programme sportif et séance guidée sans réseau

Dans une salle en sous-sol, sans réseau, ta cliente peut quand même suivre sa séance guidée : minuteur, séries, poids notés.

- **Ce qui est gardé sur son téléphone** : seulement son onglet Sport (son programme en cours) et ses séances guidées. Il faut qu'elle ait ouvert l'onglet Sport **avec du réseau** au moins une fois depuis son dernier changement de programme.
- **Rien d'autre** n'est gardé : ni bilans, ni photos, ni mesures, ni recettes.
- **Les vidéos d'exercices** ne marchent pas sans réseau (elles sont sur YouTube).
- Un petit bandeau « **Hors connexion** » s'affiche en haut de l'écran.
- La séance validée sans réseau et les poids notés sont **gardés sur son téléphone**, puis **envoyés tout seuls** dès que le réseau revient, à la prochaine ouverture de l'app. Une séance n'est jamais comptée deux fois.
- **À la déconnexion**, tout ce qui est gardé sur le téléphone est effacé. S'il reste une séance pas encore envoyée, l'app la prévient avant.
- Sur iPhone, si l'app n'est pas ouverte pendant plusieurs semaines, l'iPhone peut effacer ce qui est gardé : il suffit de rouvrir l'onglet Sport avec du réseau.

**Tester sur iPhone (app installée sur l'écran d'accueil) puis sur Android**
1. Avec du réseau, connecte-toi avec une cliente de test qui a un programme sportif, ouvre l'onglet **Sport** et attends 5 secondes.
2. Active le **mode avion**.
3. Ferme l'app complètement, puis rouvre-la depuis l'icône → onglet **Sport** → ouvre une séance. Le bandeau « Hors connexion » apparaît, la séance se déroule normalement.
4. Note un poids, termine la séance et clique sur **Valider ma séance** : le message « Pas de réseau : ta séance est gardée sur ton téléphone… » s'affiche.
5. Coupe le mode avion et rouvre l'app : le bandeau indique l'envoi, puis disparaît.
6. Toi, sur sa fiche → **Programme sportif** : la séance apparaît dans les séances faites, à l'heure où elle a été faite, avec ses poids.
7. Profil → **Me déconnecter** : tout est effacé du téléphone.

## 3. Questionnaire d'arrivée

À sa première connexion, après le contrat, une nouvelle cliente remplit **ton questionnaire pré-coaching**, avec ton texte d'accueil (« Félicitations ma Queen ! 👑… ») :
- ton profil ;
- 1. mode de vie et quotidien ;
- 2. objectifs et motivations ;
- 3. santé ;
- 4. alimentation actuelle ;
- 5. relation à la nourriture ;
- 6. activité physique ;
- 7. plan alimentaire ;
- et « As-tu des questions ou observations ? ».

Comment certaines questions sont reprises :
- Nom, prénom et email ne sont pas redemandés : ils sont déjà dans sa fiche.
- Sa **taille**, son **poids** et sa **date de naissance** pré-remplissent ses besoins s'ils sont vides.
- En plus de ta question libre sur l'objectif et le délai, elle choisit **son objectif en un mot** (perte de gras, maintien, prise de muscle, tonification) : il pré-remplit sa fiche.
- **Photo des compléments** et **bilan sanguin** : la question lui demande de te les envoyer par message. Aucun document de santé n'est gardé dans l'app.
- **Ton plan alimentaire** (partie 7) : chaque famille s'affiche avec **tous ses aliments déjà cochés**. Elle décoche ceux qu'elle ne veut pas et écrit ceux à ajouter. Tu vois « Garde… / Retire… / Ajoute… » dans ses réponses.
- « T'entraînes-tu en salle ou chez toi ? » et le matériel à domicile ne sont posés qu'aux clientes **avec suivi sportif**.

- Les **catégories d'aliments cochées** sont ajoutées à ses exclusions de recettes, et son **objectif** est pré-rempli dans ses besoins s'il n'y en avait pas encore. Tu corriges tout depuis sa fiche.
- Les « autres aliments » écrits à la main restent dans ses réponses : ajoute-les toi-même dans « Aliments exclus ».
- Tu reçois une notification quand elle l'a rempli (case « Bilan envoyé » dans Réglages → Mes notifications).
- Sur sa fiche, rubrique **Questionnaire d'arrivée** : toutes ses réponses.
- Les clientes déjà en cours ne le voient pas.
- Ses réponses (dont le cycle) ne sont visibles que par elle et toi.

**Modifier les questions** : **Réglages** → **Questionnaire d'arrivée** → **Modifier les questions**.
- Tu peux changer le texte, l'aide, l'ordre, rendre une question obligatoire ou non, ne plus la poser, la supprimer, ou en ajouter une.
- Une question « Objectif » a toujours 4 réponses, dans l'ordre : perte de gras, maintien, prise de muscle, tonification. Tu peux changer leur texte, pas leur ordre.
- Une question « Liste d'aliments » : un aliment par ligne, tous affichés déjà cochés.
- Une question « Nombre » ou « Date » peut pré-remplir sa taille, son poids ou sa date de naissance.
- La case « Seulement si suivi sportif » réserve une question aux clientes qui ont le suivi sportif.
- Le **texte d'accueil** se modifie en haut de la page.
- La case en haut de la page active ou coupe le questionnaire pour les nouvelles clientes.

**Tester** : crée une cliente de test, connecte-toi avec elle. Après les écrans des données et du contrat, le questionnaire s'affiche. Remplis-le, puis regarde sa fiche : rubriques **Questionnaire d'arrivée** et **Aliments exclus**.

---

# Phase 4 : pour tes clientes, ensuite

## 1. Mettre à jour la base de données (une seule fois)

Pour chacun de ces fichiers, dans l'ordre : lien → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success ».

1. [`0033_recap_semaine.sql`](../supabase/migrations/0033_recap_semaine.sql) (récap de la semaine)
2. [`0034_cycle.sql`](../supabase/migrations/0034_cycle.sql) (cycle et périménopause)
3. [`0035_complements.sql`](../supabase/migrations/0035_complements.sql) (compléments)
4. [`0036_planning_repas.sql`](../supabase/migrations/0036_planning_repas.sql) (planning des repas)
5. [`0037_ressources_fiches.sql`](../supabase/migrations/0037_ressources_fiches.sql) (fiches écrites dans l'appli et brouillon « Je mange dehors »)
6. [`0038_bilan_fin.sql`](../supabase/migrations/0038_bilan_fin.sql) (bilan de fin de suivi)
7. [`0039_avis_parrainage.sql`](../supabase/migrations/0039_avis_parrainage.sql) (avis et parrainage)

Les victoires hors balance n'ont besoin d'aucune mise à jour de la base.

## 2. Victoires hors balance

L'app repère toute seule ce qui progresse chez ta cliente, à partir de ce qu'elle remplit déjà, **sans jamais regarder le poids** :
- un **nouveau record de charge** sur un exercice (plus lourd que tout ce qu'elle a fait avant) ;
- sa **régularité** : 3, 4, 6, 8… semaines d'affilée avec au moins 2 séances ;
- un **cap de séances** : 10e, 25e, 50e, 100e séance… ;
- son **tour de taille** qui baisse depuis le début (fêté tous les 2 cm) ;
- son **mieux-être** : stress plus bas ou digestion meilleure que les 3 semaines d'avant.

Ce que ça donne :
- **Pour elle** : une carte « Ta victoire hors balance 🏆 » sur son accueil pendant 7 jours. Elle la range avec « Merci 💛 ».
- **Pour toi** : dans ton tableau de bord, rubrique **Garder le contact**, une ligne « Victoire 🏆 » avec les chiffres et un petit mot de félicitations prêt à envoyer (tu peux le modifier, le copier ou l'ignorer).
- En **mode sans chiffres**, ni la carte ni le mot proposé ne contiennent de nombre (« Ton tour de taille a diminué depuis le début »).

**Tester** : avec une cliente de test qui a un programme sportif, note un poids sur un exercice lors d'une séance, puis, plus de 7 jours après, un poids plus lourd sur le même exercice : la carte apparaît sur son accueil, et la ligne dans ton tableau de bord.

## 3. Récap de la semaine

Chaque **dimanche à 18 h**, ta cliente reçoit le récap de sa semaine (du lundi au dimanche) :
- les **séances** faites ;
- ses moyennes de **sommeil**, de **pas** et d'**hydratation** (tirées de son journal) ;
- une **phrase encourageante** qui colle à sa semaine (jamais culpabilisante).

Où elle le voit :
- en **notification**, si elle a activé les notifications sur son téléphone. Elle peut la couper dans **Profil → Mes autres notifications → Mon récap du dimanche** ;
- sur son **accueil**, une carte « Ton récap de la semaine est prêt » du dimanche 18 h au mardi soir ;
- à tout moment dans **Suivi → Mon récap de la semaine**, avec les semaines d'avant.

La notification part avec les rappels du journal (l'horloge Supabase qui tourne toutes les 15 minutes) : rien d'autre à mettre en route. Elle n'est envoyée qu'une fois par semaine, et seulement aux clientes en cours de suivi.

**Tester** : connecte-toi avec une cliente de test → **Suivi** → **Mon récap de la semaine**. Les chiffres de la semaine dernière s'affichent, et « ← Semaine d'avant » montre les précédentes. Un dimanche après 18 h, la notification arrive sur un téléphone où les notifications sont activées.

## 4. Cycle et périménopause dans le journal

C'est **ta cliente qui choisit**, dans **Profil → Mon cycle (facultatif)** :
- **Rien** (par défaut) ;
- **Mon cycle** : elle indique la durée habituelle de son cycle (28 jours par défaut). L'app déduit le **jour et la phase** de son cycle à partir des jours où elle coche « J'ai mes règles » dans son journal. Si elle a oublié de cocher, elle corrige simplement les jours concernés dans son journal.
- **Ma périménopause** : dans son journal, elle coche ses **symptômes du jour** (bouffées de chaleur, sueurs nocturnes, sommeil perturbé, sautes d'humeur, fatigue, règles irrégulières, douleurs articulaires, ballonnements, maux de tête).

Ce qu'elle voit dans son journal :
- « Jour 24 de ton cycle · phase lutéale », avec la mention « Repères indicatifs, qui ne remplacent pas l'avis d'un professionnel de santé » ;
- si son poids monte pendant une période où le corps retient souvent de l'eau (les 7 jours avant les règles et les 3 premiers jours des règles), un **message doux** : « C'est normal en ce moment… Regarde la tendance sur plusieurs semaines plutôt que le chiffre du jour 💛 ». Jamais en mode sans chiffres.

Ce que tu vois : sur sa fiche → **Suivi**, un bloc « Son cycle » (jour et phase du moment) ou « Sa périménopause » (symptômes notés ces 14 derniers jours).

**Données sensibles** : visibles seulement par elle et toi. Une cliente dont l'accès est fermé ne voit plus son journal. L'app ne donne **jamais d'avis médical**. Pense à mentionner ces données (cycle, symptômes) dans ta politique de confidentialité.

**Tester** : avec une cliente de test → **Profil** → **Mon cycle** → « Mon cycle » → **Enregistrer**. Dans son journal, coche « J'ai mes règles » sur un jour récent : le jour du cycle s'affiche. Puis choisis « Ma périménopause » : les symptômes apparaissent dans le journal. Coche-en un, enregistre, et regarde sa fiche → Suivi.

## 5. Compléments

**Pour toi** : sur la fiche de ta cliente → rubrique **Compléments** → « Ajouter un complément » :
- le **nom** (ex. Magnésium bisglycinate) ;
- **combien** (ex. 2 gélules) ;
- **quand** : le matin, le midi, le soir, au coucher, avant ou après le sport, ou à un autre moment ;
- une **précision** facultative (ex. pendant le repas, cure de 3 mois).

Tu peux **modifier** un complément, le **mettre en pause** sans l'effacer (case « À prendre en ce moment »), ou le **retirer**. Tu vois aussi combien de prises elle a cochées ces 7 derniers jours.

**Pour elle** :
- sur son accueil, une carte « Mes compléments · 2 à prendre aujourd'hui » ;
- sa liste du jour, rangée par moment, où elle **coche** ce qu'elle a pris ;
- un **rappel discret** si elle l'active (« Me le rappeler chaque jour », coupé par défaut) : une notification par jour, à l'heure qu'elle choisit, seulement s'il lui reste quelque chose à prendre. Il part avec les rappels du journal : rien d'autre à mettre en route.

Seule toi ajoutes des compléments ; une cliente ne voit et ne coche que les siens.

**Tester** : sur la fiche d'une cliente de test, ajoute un complément. Connecte-toi avec elle : la carte « Mes compléments » est sur son accueil. Coche-le, puis active le rappel à une heure proche, avec les notifications activées sur le téléphone.

## 6. Planning des repas de la semaine

Dans l'onglet **Recettes**, ta cliente touche **🗓️ Mon planning de la semaine** :
- la semaine s'affiche jour par jour, avec **ses repas** (ceux que tu as définis dans « Repas et cibles ») ;
- sur chaque repas, **+ Choisir** lui propose **ses recettes adaptées** à ce repas : même moteur, mêmes quantités, mêmes exclusions que dans l'onglet Recettes ;
- une recette choisie peut être ouverte (avec ses quantités) ou retirée (×) ;
- elle peut préparer la semaine d'après, ou revoir celle d'avant.

Puis **🛒 Ajouter ma semaine à ma liste de courses** : toutes les recettes de la semaine partent dans sa liste de courses habituelle, avec ses quantités **additionnées par aliment** (ex. 2 déjeuners avec du riz = la somme des deux), rangées par rayon. Elle garde la main :
- si elle recommence après un changement, la semaine est **remplacée** dans la liste (pas de doublon) ;
- les articles ajoutés à la main ne sont pas touchés ;
- elle peut retirer toute la semaine d'un coup (« Recettes dans ta liste » → Retirer).

Toi, tu peux consulter son planning (lecture seule) ; une autre cliente ne le voit jamais.

**Tester** : connecte-toi avec une cliente de test qui a des repas et des cibles → **Recettes** → **Mon planning de la semaine** → choisis 2 ou 3 recettes → **Ajouter ma semaine à ma liste de courses** → **Voir ma liste de courses**.

## 7. Fiche « Je mange dehors »

Tes ressources peuvent maintenant être **un lien** (Drive, PDF…) comme avant, **ou une fiche écrite directement dans l'appli**, que tu modifies quand tu veux. Et toute ressource peut rester en **brouillon** : tes clientes ne la voient pas tant que tu ne l'as pas publiée.

La mise à jour 0037 ajoute **une proposition de fiche « Je mange dehors »**, en brouillon, dans la catégorie « Fiches pratiques » :
- avant de partir ;
- au restaurant ;
- à la boulangerie ou sur le pouce ;
- chez des amis ou en famille ;
- à l'apéro ;
- et le lendemain (« rien à compenser »).

Elle est écrite dans l'esprit **sans restriction**, à la première personne de ton accompagnement. **C'est une proposition : relis-la, change ce que tu veux, puis publie-la.**

**Pour la relire et la publier** : **Ressources** → « Je mange dehors » (étiquette « Brouillon ») :
- clique sur le titre pour l'**aperçu**, tel que tes clientes la liront ;
- **Modifier** pour changer le texte. En début de ligne, « ## » fait un intertitre et « - » une ligne de liste. **texte** entre deux paires d'étoiles passe en gras. Une ligne vide sépare deux paragraphes.
- coche **Publiée**, puis **Enregistrer**.

Tes clientes la trouvent alors dans **Ressources**, et la lisent directement dans l'appli.

**Tester** : avant de publier, connecte-toi avec une cliente de test : la fiche n'apparaît pas dans ses ressources. Publie-la, recharge : elle apparaît.

## 8. Bilan de fin de suivi

**Quand ta cliente le voit** : automatiquement **7 jours avant sa date de fin** (fiche → Infos et accès → date de fin), ou dès que tu passes son suivi en **« Terminé »**. Une carte « Ton bilan de fin de suivi est prêt 🎓 » apparaît sur son accueil. Quand tu fermes son accès, elle ne le voit plus : elle doit donc le **télécharger avant**.

**Ce qu'il contient** :
- ses chiffres : séances faites, bilans envoyés, jours de journal ;
- **avant / après** : sa première et sa dernière photo (de face si possible) ;
- **ses mesures** : départ → aujourd'hui, avec une petite courbe pour chacune ;
- **ses progrès en force** : les exercices où sa charge a le plus augmenté ;
- un mot de fin, puis le bloc **« Continuer avec moi »**.

Il respecte ses réglages :
- en **mode sans chiffres**, ni mesures ni photos ni kilos ;
- si le **poids est masqué**, jamais de poids.

Elle peut le **télécharger en PDF** (« Télécharger mon bilan (PDF) »).

**« Continuer avec moi »** : **Réglages → Bilan de fin de suivi**.
- Tu écris ton texte et tes offres (6 au plus), avec un titre et une description. Aucun prix n'est imposé : indique-le dans la description si tu le souhaites.
- Sous chaque offre, ta cliente voit sa description et un bouton **« Ça m'intéresse 💬 »**.
- **WhatsApp** : si ton lien **Réglages → Lien « En parler avec Cindy »** est un lien WhatsApp (`https://wa.me/33` puis ton numéro sans le 0, par exemple `https://wa.me/33612345678`), le bouton ouvre **votre conversation WhatsApp avec un message déjà écrit** : « Coucou Cindy, c'est Sophie ! J'ai envie de continuer avec toi : « Programme 3 mois » m'intéresse 💛 ». Elle n'a plus qu'à appuyer sur Envoyer. Sans lien, le bouton enregistre seulement sa demande dans l'appli.
- Quand elle clique, tu es prévenue : notification, et email si tu l'as coché, case « Inscription ou envie de continuer » dans Réglages → Mes notifications.
- Une ligne « Envie de continuer avec toi » apparaît aussi dans ton tableau de bord.
- Sur sa fiche, rubrique **Bilan de fin de suivi**, tu vois ses demandes. Tu cliques sur **Marquer comme traitée** une fois que tu l'as recontactée.

Sur sa fiche, **« Voir son bilan de fin tel qu'elle le voit »** ouvre un aperçu à tout moment, même avant qu'elle y ait accès. L'aperçu montre exactement le même bloc « Continuer avec moi » qu'elle : texte, descriptions et boutons. Depuis l'aperçu, un clic n'enregistre aucune demande. S'il te manque le lien WhatsApp, l'aperçu te le signale.

**Tester** : sur la fiche d'une cliente de test qui a quelques bilans, mets une date de fin dans moins de 7 jours. Connecte-toi avec elle : la carte apparaît sur son accueil. Ouvre son bilan, télécharge le PDF, puis clique sur « Ça m'intéresse 💬 » : WhatsApp s'ouvre avec le message prêt, tu reçois la notification, et la ligne apparaît dans ton tableau de bord.

## 9. Avis (témoignages)

**Pour ta cliente** : elle laisse un témoignage depuis la carte « victoire hors balance », son bilan de fin de suivi ou son profil (« Laisser un témoignage »).
- Le texte d'abord, puis une **case séparée** : « J'autorise Cindy à publier mon témoignage ». Elle n'est jamais cochée d'avance.
- Si elle la coche, elle choisit **sous quel nom** : son prénom (« Sophie »), son initiale (« S. ») ou anonyme (« Une cliente de Cindy »).
- Elle peut **changer d'avis à tout moment** (décocher, changer de nom) ou retirer son témoignage.

**Pour toi** : menu **Avis**.
- Tous les témoignages, ou seulement ceux dont la **publication est autorisée**, avec le nom à utiliser.
- **Exporter (Excel / CSV)**.
- Tu peux supprimer un témoignage, mais jamais modifier son texte ni l'autorisation : c'est elle qui décide.
- Tu es prévenue à chaque nouveau témoignage (case « Inscription, témoignage ou envie de continuer » dans Réglages → Mes notifications).

À vérifier de ton côté : l'**article 9 de ton contrat** (témoignages). Il doit dire la même chose que l'app : publication seulement avec son accord, sous le nom qu'elle choisit. Et mentionne les témoignages dans ta politique de confidentialité.

## 10. Parrainage

- Chaque cliente a un **code personnel** de 6 caractères. Elle le trouve dans **Profil → Parrainer une amie**, avec son **lien** à partager : ton formulaire Tally, avec son code au bout.
- **Ton formulaire Tally a été mis à jour et republié** :
  - une question facultative « **Code de parrainage** » sur la dernière page ;
  - un champ caché « parrain » qui la remplit tout seul quand la personne arrive par le lien de sa marraine.
  - Elle peut aussi taper le code à la main.
- Quand une inscription arrive avec un code, tu vois « 🎁 **Parrainée par Sophie Martin** » sur sa fiche à valider, et la notification le dit.
- Sur la fiche de la marraine, rubrique **Parrainage et avis** : son code, ses filleules, et une case **« Récompense donnée »** que tu coches toi-même. La récompense est gérée à la main par toi : aucun paiement automatique.
- Le lien du formulaire se règle dans **Réglages → Parrainage**. Il est déjà rempli avec ton formulaire actuel.

**Tester** :
1. Connecte-toi avec une cliente de test → **Profil** → **Parrainer une amie** → **Copier mon lien**.
2. Ouvre ce lien dans une fenêtre de navigation privée : à la dernière page, la question « Code de parrainage » est déjà remplie.
3. Envoie le formulaire avec un email de test : la fiche à valider affiche « Parrainée par… ».
4. Pour l'avis : **Profil** → **Laisser un témoignage**, coche la case de publication, choisis le nom, envoie, puis regarde le menu **Avis**.

---

# Séances express, défis du mois, fiches audio

## Phase 1 : séances express (séances de secours à la carte)

### 1. Mettre à jour la base de données (une seule fois)

Lien → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success » :

1. [`0040_seances_express.sql`](../supabase/migrations/0040_seances_express.sql)
2. [`0041_seances_express_depart.sql`](../supabase/migrations/0041_seances_express_depart.sql) : ajoute **18 séances de départ**, écrites dans l'esprit de ta fiche « Séances courtes de secours » et de tes programmes. Elles arrivent toutes en **brouillon** : tes clientes ne voient rien tant que tu ne les as pas publiées. Si tu relances ce fichier, il ne crée pas de doublon.

### 2. Créer tes séances express

Menu **Séances express** (côté coach).

**Les 18 séances de départ** : 5 à 30 min, renfo, cardio, gainage, mobilité, étirements et marche, avec ou sans matériel. Pour chacune :

1. ouvre-la, lis-la, puis teste-la avec « **▶ Tester le mode séance** » ;
2. si besoin, modifie-la (« Copier pour la modifier avec Claude ») ou supprime-la ;
3. clique sur **Publier** quand elle te va.

Astuce : si un exercice porte le même nom qu'une vidéo de ta bibliothèque, le lien « Revoir le mouvement en vidéo » apparaît tout seul. Sinon, renomme l'exercice comme ta vidéo.

**Exercices au temps** : quand un exercice se fait au temps (« 30 s », « 1 min »), ta cliente a un bouton « **▶ Lancer le chrono** ». À la fin, ça bipe, ça vibre, et le repos démarre tout seul. Cela marche aussi dans les programmes.

**Pour en créer d'autres :**

1. **Préparer la séance avec Claude** :
   - « **Copier la consigne** » : colle-la dans Claude, décris la séance voulue (par exemple « 15 min de renfo à la maison, sans matériel, pour une débutante »), puis dis « format application ».
   - Ou « **Copier le message pour une séance déjà écrite** » : colle-le dans Claude avec ta séance en PDF ou en texte, et il la retranscrit fidèlement.
2. **Nouvelle séance** :
   - colle la réponse de Claude ;
   - choisis le titre, la petite description, la durée (5, 10, 15, 20 ou 30 min), le type, le niveau (tous niveaux, débutante, intermédiaire, confirmée) et le matériel (rien de coché = sans matériel) ;
   - choisis qui peut la voir : toutes les clientes, ou certaines.
3. Elle arrive en **brouillon**. Clique sur « **▶ Tester le mode séance** » pour la faire comme ta cliente, puis sur **Publier**.
4. Pour la modifier : « Copier pour la modifier avec Claude », puis recolle sa réponse dans « Nouvelle version ».

La **liste du matériel** et la **liste des types** se modifient dans **Réglages → Séances express** (une valeur par ligne).

### 3. Pour tes clientes

- **Qui y a accès** : toutes tes clientes en cours de suivi, même sans suivi sportif, et **à vie** après leur suivi (voir « Accès à vie des clientes coachées » plus bas). Seul un accès fermé les coupe.
- Elles les trouvent :
  - avec le lien « **Pas le temps aujourd'hui ?** » sur leur accueil et dans l'onglet Sport ;
  - ou directement à l'adresse /seances-express.
- **Filtres** : durée, type, sans matériel ou « J'ai : tapis, haltères… », et **♥ Mes favoris**.
- « **▶ C'est parti** » lance le **mode séance guidée** habituel : minuteur, repos, poids notés.
- **Sans réseau** : une séance express ouverte une fois avec du réseau marche ensuite sans réseau, comme le programme. Elle est envoyée toute seule au retour du réseau.

### 4. Le suivi

- Une séance express faite est enregistrée comme « **séance libre** », à part du programme. Elle ne change rien au suivi des séances prévues du programme.
- Sur la fiche → **Programme sportif**, elle apparaît dans les séances faites avec l'étiquette « ⚡ Séance express ».
- Sur la fiche, la rubrique **Séances express** donne le nombre de séances express faites.
- Dans l'**analyse**, elles sont comptées à part. Si elle fait des séances express mais pas son programme, l'analyse te le signale.
- Elles comptent dans la **régularité**, les **victoires** et le **récap de la semaine**.
- Tu reçois la notification « Séance faite » comme pour une séance du programme.

### 5. Tester

1. Ouvre une séance de départ (par exemple « Cardio 30/30 au salon »), teste-la avec « ▶ Tester le mode séance » et lance le chrono d'un exercice au temps, puis publie-la.
2. Connecte-toi avec une cliente de test :
   - le lien « Pas le temps aujourd'hui ? » apparaît sur son accueil ;
   - filtre par durée, mets la séance en favori, puis « ▶ C'est parti » et valide la séance ;
   - sur sa fiche → Programme sportif, la séance apparaît avec « ⚡ Séance express ».
3. **Sur ton iPhone** (app installée) :
   - ouvre une séance express avec du réseau, puis active le mode avion ;
   - ferme et rouvre l'app, puis rouvre la même séance : elle marche ;
   - valide-la, coupe le mode avion et rouvre l'app : elle est envoyée.

## Phase 2 : défis du mois

### 1. Mettre à jour la base de données (une seule fois)

Lien → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success » :

1. [`0042_defis.sql`](../supabase/migrations/0042_defis.sql)

Rien d'autre à régler : les notifications des défis partent avec les rappels du journal (toutes les 15 minutes), déjà en place.

### 2. Créer un défi

Menu **Défis du mois** → **Nouveau défi**.

1. **Titre** et **petit mot** (facultatif). Évite les chiffres dans le titre : tes clientes en mode sans chiffres le voient aussi.
2. **Type** :
   - 👟 **Pas** : un nombre de pas par jour ;
   - 💪 **Séances par semaine** : les séances du programme et les séances express comptent. Les semaines démarrent le premier jour du défi ;
   - 💧 **Hydratation** : des litres d'eau par jour ;
   - 😴 **Sommeil** : des heures de sommeil par nuit ;
   - 📒 **Journal rempli** : un jour compte dès que la journée est remplie.
3. **La règle** : le seuil et le **nombre de jours à réussir** (ou de semaines pour les séances). Ex. : « 8 000 pas ou plus, au moins 20 jours ». L'appli propose environ 2 jours sur 3 : à toi d'ajuster.
4. **Dates** : par défaut le mois en cours (ou le suivant après le 7). Tu peux faire un défi de 2 semaines ou de 21 jours (3 mois au plus). Un défi qui commence plus tard s'affiche déjà sur l'accueil de tes clientes (« Il commence le … »), mais elles ne peuvent le relever qu'à partir du premier jour.
5. **Pour qui** : toutes tes clientes en suivi, ou seulement les membres de la communauté.
6. L'encadré « **Ce que verront tes clientes** » te montre la phrase exacte.
7. Coche « **Publié tout de suite** », ou laisse-le en brouillon et clique sur **Publier** plus tard.

Sur la page du défi, tu vois chaque participante et sa progression (toi seule vois le détail), et tu peux le modifier ou le supprimer.

### 3. Pour tes clientes

- Une carte « **Défi du mois** » apparaît sur leur accueil pendant le défi, avec « Tu le relèves avec moi ? ».
- Sur la page **Défis du mois**, elles choisissent « **Je relève le défi** ». C'est volontaire, et elles peuvent abandonner tant que ce n'est pas réussi.
- **La progression se calcule toute seule** à partir de leur journal et de leurs séances faites. Rien à cocher en plus, et impossible de tricher dans l'appli.
- Elles voient **leur progression** et la **progression moyenne du groupe**, jamais les chiffres des autres. Le pourcentage du groupe n'apparaît qu'à partir de **3 participantes** : à 2, on pourrait deviner les chiffres de l'autre.
- **Mode sans chiffres** : une jauge et des mots (« Tu avances, continue comme ça 🌱 »), sans aucun nombre. La règle du défi reste écrite.
- « **Afficher mon prénom dans la communauté quand je réussis** » (facultatif) : quand elle réussit, un message part dans la communauté, à ton nom : « 🎉 Bravo Léa : défi « … » relevé ! Je suis tellement fière de toi 💛 ».
- Un défi réussi devient une **victoire hors balance** sur son accueil, et t'est proposé dans les petits mots à envoyer.
- **Notifications** (si elle les a activées), seulement entre 8 h et 21 h :
  - le jour où le défi commence ;
  - quand elle le réussit, si elle n'était pas dans l'appli à ce moment-là.
  
  Elle peut les couper dans **Profil → Mes autres notifications → Mes défis du mois**.

### 4. Tester

1. Crée un défi « Journal rempli », au moins 1 jour. **Change la date de début pour aujourd'hui** (sinon il commence le mois prochain). Publie-le.
2. Connecte-toi avec une cliente de test :
   - la carte « Défi du mois » apparaît sur l'accueil ;
   - ouvre-la, coche « Afficher mon prénom… », puis « Je relève le défi » ;
   - remplis son journal du jour : en revenant sur **Défis du mois**, c'est « Défi relevé : bravo 🏆 » ;
   - le message « Bravo … » est dans la communauté, et la victoire sur l'accueil.
3. Côté coach : la page du défi montre la participante « 🏆 Réussi ».
4. **Sur ton iPhone** (app installée, notifications activées) : publie un défi qui commence aujourd'hui. La notification « Défi du mois 🎯 » arrive dans les 15 minutes (entre 8 h et 21 h).
5. Supprime ensuite le défi de test : ses participations partent avec lui.

## Phase 3 : audios, recherche et favoris dans les ressources

### 1. Mettre à jour la base de données (une seule fois)

Lien → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success » :

1. [`0043_ressources_audio_favoris.sql`](../supabase/migrations/0043_ressources_audio_favoris.sql)

Ce fichier crée aussi le stockage privé « audios » (50 Mo par fichier) : rien à régler dans Supabase → Storage.

### 2. Ajouter un audio

Menu **Ressources** → **Nouvelle ressource** (ou **Modifier** sur une ressource existante).

- **Un audio seul** (une relaxation, un conseil…) : type « 🎧 Un audio ».
- **La version audio d'une fiche ou d'un lien** : garde le type « fiche » ou « lien », et ajoute l'audio dans « Version audio (facultatif) ».

Deux façons :

1. **Déposer un fichier** m4a ou mp3, 50 Mo au plus (environ 45 min). Sur iPhone : l'app **Dictaphone** → ton enregistrement → **Partager** → **Enregistrer dans Fichiers**, puis dépose-le depuis ton ordinateur ou ton téléphone.
2. **« 🎙 M'enregistrer ici »** : ton navigateur demande l'accès au micro (accepte), tu parles, puis **■ Arrêter**. Tu peux réécouter avant d'enregistrer la ressource.

« ✓ Audio prêt » : clique sur **Ajouter la ressource** (ou **Enregistrer**). Pour changer d'audio, dépose-en un autre. Pour l'enlever, coche « Retirer l'audio ». L'ancien fichier est effacé du stockage.

Clique sur le titre de la ressource pour l'**écouter en aperçu** et voir combien de clientes l'ont écoutée. Sur la fiche d'une cliente, la rubrique **Audios écoutés** te montre ce qu'elle a écouté et où elle s'est arrêtée.

### 3. Pour tes clientes

- Dans **Mes ressources** :
  - une **barre de recherche** cherche dans le titre, la description et le texte des fiches, sans se soucier des accents ni des majuscules (« magnesium » trouve « Magnésium ») ;
  - des **filtres** : 🎧 À écouter, ♥ Mes favoris, et chaque catégorie ;
  - un **cœur** sur chaque ressource pour la garder dans « Mes favoris ».
- **Une cliente ne trouve jamais une ressource qui n'est pas pour elle** : la recherche ne passe que par ce qu'elle a le droit de voir (publiées, pour toutes ou choisies pour elle).
- **Le lecteur audio** :
  - lecture / pause, **−15 s / +15 s**, vitesse **1× / 1,25× / 1,5×**, et une barre pour avancer ;
  - les **commandes sur l'écran verrouillé** ;
  - elle **reprend où elle s'est arrêtée**, même sur un autre téléphone (la position est gardée sur son compte).
- Les audios sont dans un stockage **privé** : chaque écoute passe par un lien temporaire (3 h), qui ne marche que pour elle.

### 4. Tester

1. Crée une ressource « 🎧 Un audio » avec un petit enregistrement (Dictaphone ou « M'enregistrer ici »), publiée pour toutes.
2. Avec ta cliente test, dans **Mes ressources** :
   - cherche un mot de son titre, sans accent ;
   - touche « 🎧 À écouter », puis le cœur, puis « ♥ Mes favoris » ;
   - ouvre l'audio, lance-le, essaie +15 s et la vitesse, puis mets en pause ;
   - reviens en arrière et rouvre-le : « Tu reprends où tu t'étais arrêtée ».
3. **Sur ton iPhone** (app installée) : lance un audio, **verrouille l'écran** : le son continue, et les commandes (pause, ±15 s) sont sur l'écran verrouillé.
4. Côté coach : la fiche de ta cliente test → **Audios écoutés**.

## Accès à vie des clientes coachées

Tes clientes coachées (nutrition, ou nutrition + sport) gardent **tout** après leur suivi, à vie : ressources, audios, communauté, séances express et défis du mois « pour toutes ». Il n'y a plus de date d'accès à remplir sur leur fiche. Seul un accès fermé coupe l'application.

### 1. Mettre à jour la base de données (une seule fois)

Lien → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success » :

1. [`0044_acces_a_vie_coachees.sql`](../supabase/migrations/0044_acces_a_vie_coachees.sql)

### 2. Tester

1. Avec une cliente test au statut « Suivi terminé » : elle voit les séances express et peut relever un défi « Toutes mes clientes ».
2. Sur sa fiche (dashboard), la rubrique **Séances express** indique « accès à vie ».

La future offre par abonnement (pour des femmes qui ne suivent pas ton coaching) est décrite dans [`ESPACE-ABONNEES.md`](./ESPACE-ABONNEES.md).

# Espace abonnées

Le plan complet est dans [`ESPACE-ABONNEES.md`](./ESPACE-ABONNEES.md).

## Étape 2 : le socle (inscription et paiement Stripe)

Ce qui est en place :

- une **page publique** d'inscription (`/abonnement`) : ton titre, ton texte, ce qu'elles trouvent, tes deux formules (au mois, à l'année), et le lien « Découvrir mon coaching » ;
- le **paiement par Stripe** (elle ne donne jamais sa carte à l'appli) ;
- à la fin du paiement, son **compte est créé tout seul** et elle reçoit un email pour se connecter ;
- son **espace** (`/espace`) : son abonnement, « Gérer mon abonnement » (carte, factures, formule, arrêt, dans l'espace sécurisé de Stripe, depuis son **profil**), « Passer au coaching ». Le contenu (recettes, séances, défis…) : voir l'étape 3 ;
- **par défaut, une abonnée ne voit rien de ton coaching**, et tu ne vois pas ses données personnelles : seulement la liste de tes abonnées et leur abonnement (menu **Abonnées**) ;
- quand elle arrête : accès jusqu'à la fin de la période payée, puis espace fermé ; elle peut **reprendre** son abonnement ; ses données sont **effacées 6 mois** après l'arrêt (automatiquement, avec la tâche du matin) ;
- les rappels du coaching (bilans, récap, annonces) ne partent jamais aux abonnées.

> **Garde les inscriptions fermées** tant que l'étape 3 n'est pas faite : pour l'instant, l'espace d'une abonnée ne contient que son abonnement. Tu peux tout tester en **mode test** de Stripe, sans vrai paiement.

### 1. Mettre à jour la base de données (une seule fois)

Lien → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success » :

1. [`0045_abonnees.sql`](../supabase/migrations/0045_abonnees.sql)

### 2. Préparer Stripe (en mode test d'abord)

Sur [dashboard.stripe.com](https://dashboard.stripe.com), avec ton compte professionnel. Active le bouton **Mode test** en haut à droite : tout ce que tu crées en test est sans vrai argent.

1. **Ton abonnement** : **Catalogue de produits** → **Ajouter un produit**.
   - Nom : par exemple le titre de ton offre.
   - Ajoute un **prix récurrent mensuel** (par exemple 9,90 €), puis **un deuxième prix récurrent annuel** sur le même produit.
   - Ouvre chaque prix et copie son identifiant : il commence par `price_…`.
2. **La clé** : **Développeurs** → **Clés API** → copie la **clé secrète** (`sk_test_…`). (Encore mieux : **Créer une clé restreinte** avec les droits *Checkout Sessions : écriture*, *Customer portal : écriture*, *Prices : lecture*, *Subscriptions : lecture*.)
3. **Les messages de Stripe (webhook)** : **Développeurs** → **Webhooks** → **Ajouter une destination** (ou « point de terminaison ») :
   - adresse : `https://app.fitw-cindy.fr/api/stripe/webhook` (affichée aussi dans ton dashboard → Abonnées) ;
   - événements : `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted` ;
   - enregistre, puis copie le **secret de signature** (`whsec_…`).
4. **L'espace de gestion de tes abonnées** : **Paramètres** → **Facturation** → **Portail client** : autorise la mise à jour de la carte, l'historique des factures, l'**annulation à la fin de la période**, et le **changement de formule** entre tes deux prix. Enregistre.

### 3. Mettre les clés dans Vercel (jamais dans un message)

Vercel → ton projet → **Settings** → **Environment Variables** → ajoute :

- `STRIPE_SECRET_KEY` : la clé (`sk_test_…` ou `rk_test_…`) ;
- `STRIPE_WEBHOOK_SECRET` : le secret de signature (`whsec_…`).

Puis **Deployments** → les trois points du dernier → **Redeploy**.

### 4. Régler ton offre

Dashboard → **Abonnées** → **Mon offre** :

1. vérifie les lignes ✓ (clé et secret enregistrés) ;
2. ton **titre** et ton **texte** de présentation ;
3. colle tes deux identifiants de prix : le montant s'affiche (✓ 9,90 € / mois) s'ils sont bons ;
4. le **lien de tes conditions de vente** (une page publique : Google Docs publié, Notion…). Fais-les relire par un professionnel : abonnement sans engagement, résiliation, droit de rétractation de 14 jours et son renoncement si l'accès commence tout de suite ;
5. pour tester, coche « Inscriptions ouvertes » le temps du test (ou regarde la page en aperçu : connectée en coach, tu la vois même fermée).

Le bouton « Passer au coaching » utilise ton lien d'inscription (Réglages → Parrainage).

### 5. Tester (mode test, sans vrai paiement)

1. Ouvre `https://app.fitw-cindy.fr/abonnement` **dans une fenêtre de navigation privée**.
2. Choisis une formule, mets un prénom et **une adresse email à toi qui n'a pas encore de compte**, coche les deux cases → **Continuer vers le paiement sécurisé**.
3. Sur la page Stripe, carte de test **4242 4242 4242 4242**, une date future, n'importe quel code (123).
4. Tu arrives sur « Bienvenue » : l'email de connexion arrive. Connecte-toi : tu es dans **son espace**, et « Gérer mon abonnement » ouvre l'espace Stripe.
5. Dans ton dashboard → **Abonnées** : elle apparaît, « Active ». Elle n'apparaît pas dans **Clientes**.
6. Dans son espace → **Gérer mon abonnement** → annule : « tu gardes ton accès jusqu'au … ».
7. Referme ensuite les inscriptions (étape 3 à venir).

### 6. Plus tard : passer en réel

Quand l'étape 3 sera faite : refais les points 1 à 4 de Stripe **en mode réel** (produit et prix, clé `sk_live_…` ou `rk_live_…`, webhook et son nouveau `whsec_…`, portail client), remplace les deux clés dans Vercel (Redeploy) et les deux identifiants de prix dans **Mon offre**, puis ouvre les inscriptions.

## Étape 3 : l'espace des abonnées

Ce qui est en place pour une abonnée (sur son téléphone, onglets en bas : **Accueil, Recettes, Bouger, Journal, Communauté**) :

- **Accueil** : « Bonjour », le mot du jour, son **journal du jour**, le défi du mois (s'il est pour elle), une **idée recette du jour**, son métabolisme, les raccourcis vers les séances express et les fiches, et « Passer au coaching » ;
- **Mon métabolisme** (depuis l'accueil ou le profil) : son **métabolisme de base** et ses **besoins du quotidien** selon son activité, expliqués simplement, sans objectif de perte de poids. Ses données restent **privées** : tu ne les vois pas ;
- **Recettes** : toutes tes recettes publiées, **telles que tu les as écrites (1 portion)**, sans calcul, avec une section « **Ton assiette** » (la méthode de l'assiette : légumes, protéines, féculents, bonnes graisses) ; recherche, filtres et favoris ;
- **Bouger** : les **défis** que tu as cochés « aussi pour les abonnées », puis toutes tes **séances express** publiées pour toutes (mode guidé compris, sans tes vidéos du coaching) ;
- **Journal** (privé, tu ne le vois pas) : eau, sommeil, pas, **énergie**, stress, digestion, et le **poids facultatif** en bas (masqué si elle active le **mode sans chiffres** dans son profil) ;
- **Fiches & audios** : seulement les ressources que tu as cochées « aussi pour les abonnées » ;
- **Communauté** : il y a maintenant **deux salons** :
  - l'**espace commun** (« Tout le monde ») : tes clientes coachées **et** les abonnées ;
  - le **salon des coachées** (« Entre coachées ») : réservé à tes clientes coachées. Tous les anciens messages y sont rangés : rien de ce qui a été écrit avant n'est visible par une abonnée.
  
  Une abonnée ne voit que l'espace commun. Tes coachées ont deux onglets en haut de la communauté. Les notifications respectent les salons.
- **Profil** : son abonnement, « Gérer mon abonnement », son métabolisme, le mode sans chiffres, l'installation de l'appli, « Passer au coaching ».

Côté dashboard :

- **Ressources** : nouvelle case « **Aussi pour les abonnées de l'appli** » ; l'étiquette « + abonnées » s'affiche dans la liste ;
- **Défis** : la même case dans le formulaire ; « + abonnées » dans la liste. Quand le défi commence, les abonnées qui ont les notifications reçoivent l'annonce ;
- **Communauté** : deux onglets, « Salon des coachées » et « Espace commun ». Tu publies, épingles et modères dans les deux. Dans la liste des membres, les abonnées ont l'étiquette « Abonnée » ;
- tu ne vois **jamais** le journal, le métabolisme, les séances ni les favoris d'une abonnée.

### 1. Mettre à jour la base de données (une seule fois)

Lien → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success » :

1. [`0046_espace_abonnees.sql`](../supabase/migrations/0046_espace_abonnees.sql)

### 2. Choisir ce que tu ouvres aux abonnées

1. Dashboard → **Ressources** : ouvre les fiches ou audios que tu veux leur offrir → coche « Aussi pour les abonnées de l'appli » → **Enregistrer**.
2. Dashboard → **Défis** : pour le défi du mois, coche la même case → **Enregistrer**.
3. Les recettes publiées et les séances express publiées « pour toutes » leur sont ouvertes automatiquement.

### 3. Tester

1. Avec l'abonnée de test de l'étape 2 (ou une nouvelle, en **mode test** de Stripe, dans une fenêtre de navigation privée), connecte-toi.
2. **Accueil** : tu vois « Mon journal du jour », l'idée recette du jour, « Mon métabolisme ».
3. **Mon métabolisme** : année de naissance, taille, poids, ton quotidien → **Voir mes repères**.
4. **Recettes** : ouvre une recette → la section « Ton assiette » est en bas.
5. **Bouger** : le défi coché apparaît → **Je relève le défi 💪** ; les séances express sont en dessous.
6. **Journal** : remplis ton énergie, ton sommeil, tes pas → **Enregistrer ma journée** → « Journée enregistrée ✓ ». Retour à l'accueil : « Mon journal du jour ✓ ».
7. **Profil** → active **Mode sans chiffres** → dans le journal, le poids disparaît.
8. **Communauté** → accepte la charte → écris un message.
9. Connecte-toi ensuite avec ta **cliente test** coachée → **Communauté** : deux onglets. Le message de l'abonnée est dans « Tout le monde », pas dans « Entre coachées ».
10. Dashboard → **Communauté** → onglet « Espace commun » : le message y est ; dans **Clientes**, l'abonnée n'apparaît toujours pas.

Quand tout te convient, tu peux ouvrir les inscriptions (en réel : voir « Plus tard : passer en réel » ci-dessus).

## Étape 4 : la cuisine des abonnées (menu de la semaine, batch cooking, « Avec ce que j'ai »)

Ce qui est en place :

- **Dashboard → Menus abonnées** : la liste des semaines (les 2 d'avant, celle en cours et les 4 suivantes), avec leur état : « À préparer », « Brouillon » ou « Publié ».
- Dans une semaine :
  - **✨ Proposer le menu** : l'appli remplit les 7 jours × 4 repas (petit-déjeuner, déjeuner, goûter, dîner) avec tes recettes publiées. Elle évite les répétitions, ne met jamais la même recette deux jours de suite et laisse pour la fin les recettes des deux semaines d'avant ;
  - tu **retouches** chaque case (liste déroulante, ou « — » pour la laisser vide). C'est enregistré tout de suite ;
  - « Compléter les cases vides » ne touche pas à tes choix ; « Tout reproposer » refait tout le menu ;
  - **ton mot de la semaine** (facultatif) ;
  - **le batch cooking du dimanche** : « ✨ Proposer les étapes » prépare une liste d'après les déjeuners et dîners du menu (légumes à couper, féculents et légumineuses à cuire, protéines à cuire, œufs durs…). Tu la relis et tu l'écris à ta façon, une étape par ligne, puis **Enregistrer le mot et le batch** ;
  - **Publier le menu** (ou le repasser en brouillon).
- Côté abonnée, dans l'onglet **Recettes**, trois raccourcis en haut :
  - **📅 Mon menu** : ton mot, la liste de courses, le batch cooking du dimanche (des étapes à cocher), puis les 7 jours en commençant par aujourd'hui. Le dimanche, elle voit déjà le menu de la semaine suivante s'il est publié ;
  - **🛒 Mes courses** : « Ajouter le menu à ma liste de courses » pour 1 à 6 personnes. Tout est additionné et rangé par rayon ; elle coche au fur et à mesure, peut ajouter un article ou partager la liste. Sa liste est **privée** ;
  - **🧺 Avec ce que j'ai** : elle coche ce qu'elle a chez elle, l'appli lui montre tes recettes faisables, puis celles où il ne manque qu'un ou deux ingrédients. Le sel, l'huile et les épices sont toujours comptés comme présents.
- **Accueil** de l'abonnée : « Au menu aujourd'hui » (sinon, l'idée recette du jour).
- **Notification** : le dimanche (entre 10 h et 20 h), les abonnées reçoivent « Ton menu de la semaine 🍽️ », une seule fois par menu. Si tu publies en cours de semaine, elle part au passage suivant.
- Tes clientes coachées ne voient pas ces menus : elles gardent leur plan à elles.

### 1. Mettre à jour la base de données (une seule fois)

Lien → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success » :

1. [`0047_menus_semaine.sql`](../supabase/migrations/0047_menus_semaine.sql)

### 2. Préparer ton premier menu

1. Dashboard → **Menus abonnées** → choisis la semaine.
2. **✨ Proposer le menu** → regarde les 28 cases et change ce que tu veux.
3. **✨ Proposer les étapes** (batch cooking) → réécris-les à ta façon. Écris aussi ton mot de la semaine → **Enregistrer le mot et le batch**.
4. **Publier le menu**.

> Conseil : vérifie que tes recettes ont bien leurs repas cochés (petit-déjeuner, déjeuner, dîner, goûter) dans **Recettes** : l'appli ne propose une recette que pour les repas cochés.

### 3. Tester

1. Prépare et publie le menu de **la semaine en cours** (pour le voir tout de suite).
2. Connecte-toi avec ton **abonnée de test** → **Accueil** : « Au menu aujourd'hui ».
3. **Recettes** → **📅 Mon menu** : ton mot, le batch cooking (coche une étape), et les jours de la semaine.
4. Mets **2 personnes** → **Ajouter le menu à ma liste de courses** → **Voir ma liste** : les articles sont rangés par rayon.
5. **Recettes** → **🧺 Avec ce que j'ai** : coche quelques ingrédients, puis regarde « Je peux cuisiner ».
6. Avec ta **cliente test coachée** : rien ne change pour elle.

## Rouvrir un bilan envoyé trop vite

Une cliente a validé son bilan trop vite et veut le compléter :

- Dashboard → **Bilans** → ouvre son bilan → en bas à droite, **Rouvrir le bilan**. Tu peux écrire un petit mot (facultatif), puis **Rouvrir et la prévenir**.
- Elle reçoit une notification « J'ai rouvert ton bilan 📝 ». Sur son accueil, un encadré « J'ai rouvert ton bilan du … » affiche ton mot. Elle complète son bilan, puis touche **Renvoyer mon bilan**.
- Tu es prévenue (« Bilan complété 📝 ») et le bilan revient dans **À traiter**, avec l'étiquette « Complété », même si tu y avais déjà répondu.
- En attendant, il est rangé dans l'onglet **Rouverts** de ta file. Tu peux aussi **Annuler la réouverture**.

### Mettre à jour la base de données (une seule fois)

Lien → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success » :

1. [`0048_bilan_rouvert.sql`](../supabase/migrations/0048_bilan_rouvert.sql)

### Tester

1. Rouvre un bilan de ta cliente test, avec un mot.
2. Avec ta cliente test : l'encadré apparaît sur l'accueil → **Renvoyer mon bilan**.
3. Dans ta file : le bilan est dans « À traiter », avec l'étiquette « Complété ».

## Connecter Claude à l'appli (lecture seule, données pseudonymisées)

Tu peux demander à Claude (claude.ai, sur ordinateur ou téléphone), par exemple :
- « Fais-moi une vue d'ensemble de mes clientes » ;
- « Comment évolue C7F3A2 depuis 6 semaines ? » ;
- « Aide-moi à préparer ma réponse au dernier bilan de C7F3A2 » ;
- « Propose-moi le prochain programme de C7F3A2 d'après ses séances et ses charges ».

Ce que Claude peut faire, et ce qu'il ne peut pas faire :
- **Lecture seule** : Claude ne peut rien modifier dans l'appli, ni rien envoyer à tes clientes.
- **Pseudonymisé** : chaque cliente apparaît sous un **code** (ex. C7F3A2). Jamais son nom, son email, son téléphone ni ses photos. Pas de date précise (« il y a 12 j »), seulement une tranche d'âge. Les prénoms, emails, téléphones et liens écrits dans les textes libres sont masqués.
- Seulement tes **clientes coachées** dont le suivi n'est pas fermé, jamais les abonnées.
- **Qui est qui ?** Dashboard → **Claude** : la correspondance code ↔ cliente, visible par toi seule.
- **Couper l'accès** : Dashboard → **Claude** → **Couper**. C'est immédiat.

### 1. Mettre à jour la base de données (une seule fois)

Lien → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success » :

1. [`0049_connecteur_claude.sql`](../supabase/migrations/0049_connecteur_claude.sql)

Puis Vercel → **Deployments** → **Redeploy**.

### 2. Ajouter le connecteur dans Claude

Il faut un abonnement Claude payant (Pro ou plus).

1. Sur **claude.ai** (ordinateur) : clique sur ton nom en bas à gauche → **Paramètres** → **Connecteurs** → **Ajouter un connecteur personnalisé**.
2. Nom : `fitw_cindy` · Adresse : `https://app.fitw-cindy.fr/api/mcp` (elle est aussi affichée dans Dashboard → Claude).
3. **Ajouter**, puis **Se connecter** : l'appli s'ouvre. Connecte-toi avec ton compte coach, puis **Autoriser Claude**.
4. Dans une conversation : bouton des outils → active **fitw_cindy** → pose ta question.

Le connecteur marche ensuite aussi dans l'application Claude sur ton téléphone.

### 3. RGPD : à faire de ton côté

Ce sont des données de santé, même pseudonymisées :
- **Politique de confidentialité** : ajoute que tu peux utiliser un assistant d'intelligence artificielle (Claude, de la société Anthropic, États-Unis) pour analyser le suivi, **sous forme pseudonymisée**, sans nom ni coordonnées ni photos, et que la cliente peut s'y opposer en t'écrivant.
- **Paramètres de Claude** : Paramètres → **Confidentialité** → désactive l'option qui permet d'utiliser tes conversations pour améliorer les modèles.
- Si une cliente s'y oppose, ne pose simplement pas de questions sur son code.
- Fais valider ces points par la personne qui relit tes documents juridiques.

### 4. Tester

1. Ajoute le connecteur (point 2) et autorise-le.
2. Dans Claude : « Fais-moi une vue d'ensemble de mes clientes » → la liste des codes apparaît.
3. Choisis un code, puis : « Comment évolue C… ? ». Vérifie dans Dashboard → Claude de quelle cliente il s'agit.
4. Dashboard → Claude → **Couper** → dans Claude, la question suivante ne marche plus. Pour reprendre, reconnecte-toi depuis les paramètres du connecteur.

## Étape 5 : le lien avec toi (thème du mois, visio, « Ma question à Cindy »)

Pour tes **clientes coachées** et tes **abonnées**, sur une page **« Avec Cindy »**, avec un encart sur leur accueil.

- **Le thème du mois** (ex. « Mieux dormir ») : ton mot, un audio facultatif (une de tes ressources audio), **une action par semaine** à cocher (la semaine en cours est mise en avant), et des liens vers des fiches et des recettes. Ce qu'elles cochent est privé : tu ne le vois pas.
- **La visio du mois** : la date, l'heure et ton lien. Elles reçoivent une notification **la veille** et **1 h avant**. Le bouton « Rejoindre la visio » apparaît 15 minutes avant. Ensuite, tu colles le lien de ta vidéo YouTube « non répertoriée » : le **replay** apparaît dans leur page.
- **« Ma question à Cindy »** : **une question par mois** et par personne. Tu réponds :
  - **pour toutes** : la question et ta réponse sont visibles par toutes, sans jamais dire qui a demandé ;
  - **en visio** : tu y réponds pendant la visio ;
  - **en privé** : elle seule voit ta réponse.

  Elle reçoit une notification quand tu as répondu. Les questions sont anonymes, même pour toi : tu vois seulement si elle vient d'une coachée ou d'une abonnée. Tu es prévenue à chaque nouvelle question.
- Une fiche « coachées seulement » n'apparaît pas chez les abonnées. Pour qu'elles la voient, coche-la « Aussi pour les abonnées » dans **Ressources**.

Dashboard → **Rendez-vous** : trois onglets, **Thème du mois**, **Visios** et **Questions**.

**Le thème change tout seul chaque mois.** L'appli a une banque de 12 thèmes, un par mois de l'année, avec un objectif par semaine :

| Mois | Thème |
|---|---|
| Janvier | Repartir en douceur |
| Février | Le sommeil, ton meilleur allié |
| Mars | Bouger plus au quotidien |
| Avril | Les légumes de saison |
| Mai | Apaiser le stress |
| Juin | Prendre soin de ton ventre |
| Juillet | Un été sans pression |
| Août | Rester active en vacances |
| Septembre | Une rentrée organisée |
| Octobre | Faire le plein d'énergie |
| Novembre | Garder le moral en hiver |
| Décembre | Des fêtes sereines |

Le 1er du mois, si tu n'as rien prévu, le thème du mois se met en place automatiquement (étiquette « Automatique »). Tu peux toujours ouvrir un mois pour le modifier, ajouter un audio, des fiches et des recettes, ou écrire ton propre thème. Dès que tu l'enregistres, c'est ta version qui compte.

### 1. Mettre à jour la base de données (une seule fois)

Lien → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success » :

1. [`0050_lien_coach.sql`](../supabase/migrations/0050_lien_coach.sql)
2. [`0051_themes_automatiques.sql`](../supabase/migrations/0051_themes_automatiques.sql)

> **Important : les mises à jour se font dans l'ordre.** Si un message parle d'une fonction qui « n'existe pas » (par exemple `acces_appli`), c'est qu'une mise à jour précédente manque. Fais celles qui manquent, dans l'ordre des numéros. Depuis 0045, tu peux relancer un fichier déjà passé sans risque.
>
> **Pour savoir où tu en es :** colle le fichier `supabase/outils/verifier-mises-a-jour.sql` dans SQL Editor et clique sur **Run**. Il ne modifie rien : il affiche chaque mise à jour avec ✅ (faite) ou ❌ (à faire). Lance seulement les fichiers marqués ❌, un par un, du plus petit numéro au plus grand. Ne relance pas un fichier ✅ d'avant 0045 : il afficherait « already exists ».

### 2. Préparer ton premier mois

1. **Rendez-vous** → le mois en cours → titre, ton mot, l'audio (facultatif) et 4 actions (une par ligne). Coche des fiches et des recettes → coche **Publié** → **Enregistrer le thème**.
2. **Visios** → titre, jour, heure, ton lien Google Meet ou Zoom → coche **Publiée** → **Créer la visio**.
3. Après la visio : mets ta vidéo sur YouTube en **« Non répertoriée »** → ouvre la visio dans l'appli → colle le lien dans **Replay** → **Enregistrer**.
4. **Questions** : réponds dès qu'une question arrive. Choisis **Réponse publiée**, **Réponse en visio** ou **Réponse privée**.

### 3. Tester

1. Avec ta **cliente test** : l'encart « Avec Cindy » apparaît sur l'accueil → coche l'action de la semaine.
2. Le jour de la visio, 15 minutes avant : « Rejoindre la visio » apparaît.
3. Pose une question → elle arrive dans **Rendez-vous → Questions** → réponds « pour toutes » → elle apparaît dans « Vos questions, mes réponses ».
4. Avec ton **abonnée de test** : même page, dans son espace.

---

## Étape 6 : la fidélité (pause avant d'arrêter, « Mon bilan du mois »)

Ce que ça change pour tes abonnées :

- **« Arrêter mon abonnement »**, dans leur profil. Un seul écran, avec :
  - une raison facultative (« pas le temps », « trop cher »…) et un mot pour toi ;
  - pour l'abonnement au mois : **une pause d'un mois**. Elle commence à la fin de la période déjà payée. Pendant la pause, l'espace est fermé, elle ne paie rien et tout est gardé. L'abonnement reprend tout seul. Une pause par an au plus ;
  - pour l'abonnement au mois : **le passage à l'année**, avec l'économie affichée ;
  - le bouton **« Confirmer l'arrêt »** : l'arrêt est fait tout de suite, à la fin de la période payée. C'est la résiliation « en 3 clics » demandée par la loi : profil → « Arrêter mon abonnement » → « Confirmer l'arrêt ».
- **« Je reste finalement »** : elle peut revenir sur l'arrêt tant que la période payée court.
- **« Mon bilan du mois »** (abonnées seulement) : le 1er du mois, une notification et une carte sur l'accueil pendant 7 jours. Le bilan compare énergie, sommeil, pas, eau, séances, défis et jours de journal au mois d'avant, avec un petit mot écrit avec ta voix. Elle choisit ensuite son **objectif du mois**, qui reste affiché sur son accueil. Ses anciens bilans restent consultables. Le mode sans chiffres affiche des mots (« En hausse ↗ ») à la place des nombres.
- Tu ne vois **jamais** leurs bilans du mois : ils sont privés.

Ce que tu vois, dans **Abonnées** :

- qui est en pause, et jusqu'à quand ;
- la raison de chaque arrêt ;
- la carte **« Avant de partir »** : le nombre de pauses, de passages à l'année et d'arrêts sur 12 mois, et les raisons les plus fréquentes.

Tu reçois aussi une notification à chaque pause, passage à l'année, arrêt ou « je reste ». Tu peux la couper dans **Réglages → Notifications**, avec la case des inscriptions.

### 1. Mettre à jour la base de données (une seule fois)

Lien → **Copy raw file** → Supabase → **SQL Editor** → **New query** → efface tout → colle → **Run** → « Success » :

1. [`0052_fidelite.sql`](../supabase/migrations/0052_fidelite.sql)
2. [`0053_tour_de_hanches.sql`](../supabase/migrations/0053_tour_de_hanches.sql) : dans le bilan des clientes coachées, le **tour de hanches** se mesure maintenant au niveau des os du bassin, et un **tour de fesses** est ajouté juste après (au plus large des fesses). Les anciens bilans ne changent pas.

Ces deux fichiers peuvent être relancés sans risque. En cas de doute, lance d'abord la vérification (`supabase/outils/verifier-mises-a-jour.sql`) : tout doit être en ✅.

### 2. Dans Stripe (une seule fois)

Rien d'obligatoire. Si tu veux que toutes tes abonnées voient la proposition de pause avant de partir, tu peux retirer l'annulation de l'espace client de Stripe : **Paramètres → Facturation → Portail client → Annulations → désactiver**. L'arrêt reste possible en 3 clics dans l'appli.

### 3. Tester (en mode test Stripe)

1. Avec ton **abonnée de test au mois** : profil → **Arrêter mon abonnement** → choisis une raison → **Faire une pause d'un mois**. Le profil affiche « Pause prévue du … au … », avec **Annuler ma pause**.
2. Dans Stripe (mode test) → **Abonnements** : l'abonnement est marqué « en pause » à partir de la date prévue.
3. Annule la pause, puis **Arrêter mon abonnement → Confirmer l'arrêt** → la confirmation s'affiche → **Je reste finalement**.
4. **Passer à l'année** : l'économie s'affiche → **Oui, je passe à l'année** (carte de test 4242 4242 4242 4242).
5. Dans ton dashboard → **Abonnées** : la carte « Avant de partir » compte la pause et le passage à l'année.
6. « Mon bilan du mois » : le premier arrive le 1er du mois prochain pour les abonnées qui remplissent leur journal. Elles le trouvent aussi dans leur profil → **Mes bilans du mois**.
7. Avec ta **cliente test coachée** : ouvre un bilan → les mesures montrent « Tour de hanches » (os du bassin) puis « Tour de fesses ».

## Répondre aux témoignages de tes clientes

Quand une cliente coachée te laisse un témoignage dans l'appli, tu peux lui répondre directement sous son témoignage. Ta réponse reste **entre vous deux** : elle n'est jamais publiée.

- Dans ton dashboard → **Avis** : sous chaque témoignage, bouton **💌 Répondre**. Tu peux ensuite **Modifier** ou **Retirer ta réponse**. Tu vois aussi si elle l'a lue (« Lue ✓ » ou « Pas encore lue »).
- De son côté : la **première** fois que tu lui réponds, elle reçoit une notification (« Je t'ai répondu 💌 »), si elle les a activées. Dans son profil, le lien du témoignage affiche « Je t'ai répondu 💌 », et ta réponse s'affiche sous son témoignage avec l'étiquette « Nouveau ».
- Elle ne peut ni écrire ni modifier ta réponse. De ton côté, tu ne peux toujours pas modifier son texte ni son autorisation de publication.

### 1. Mettre à jour la base de données (une seule fois)

Dans Supabase → **SQL Editor**, lance [`0054_reponse_avis.sql`](../supabase/migrations/0054_reponse_avis.sql). Tu peux la relancer sans risque. Ensuite, relance la vérification (`supabase/outils/verifier-mises-a-jour.sql`) : la ligne 0054 doit être ✅.

### 2. Tester

1. Dashboard → **Avis** → **💌 Répondre** sous un témoignage → écris quelques mots → **Envoyer ma réponse**. Tu vois « Pas encore lue ».
2. Avec le compte de la cliente (ta cliente test, ou la vraie) : **Profil** → le lien du témoignage affiche « Je t'ai répondu 💌 » → ouvre-le : ta réponse est sous son témoignage.
3. Retourne dans **Avis** et recharge la page : « Lue ✓ ».

## Saisie plus simple du journal et du bilan (retours de clientes)

Pas de mise à jour de la base de données à faire pour cette partie.

- **Bilan sur ordinateur** : les notes (énergie, sommeil, stress…) et les choix (« Oui », « Non »…) ne sont plus annulés par un double-clic. Avant, un double-clic choisissait puis retirait aussitôt la réponse : on avait l'impression que « rien ne se passe ». Pour retirer une réponse, il y a maintenant un petit lien « Effacer ma réponse ».
- **Bilan commencé, envoyé un peu plus tard** : si ta cliente ouvre son bilan pendant qu'il est ouvert et l'envoie après la fermeture (jusqu'à 2 jours après), il compte bien comme son bilan, et pas comme une simple mesure.
- **Remplir plusieurs jours d'un coup** : dans « Mon journal », un lien **📋 Remplir plusieurs jours d'un coup** ouvre les 14 derniers jours en tableau (un jour par ligne).
  - Sur téléphone, elle choisit une mesure (Pas, Sommeil, Eau…) et la recopie pour tous les jours. « Entrée » passe au jour suivant.
  - Sur ordinateur, tout le tableau s'affiche, comme dans Excel. Elle peut même coller une colonne copiée depuis Excel.
  - Ce qu'elle a déjà noté est gardé. Une valeur impossible (un stress à 7 sur 5, par exemple) est signalée avant l'enregistrement.

### Tester

1. Avec ta cliente test, sur ordinateur : **Mon suivi → Mon bilan**, double-clique sur un chiffre d'énergie, puis sur « Oui » : ils restent choisis.
2. **Mon suivi → Mon journal → 📋 Remplir plusieurs jours d'un coup** : remplis les pas de 3 jours (avec « Entrée »), puis le sommeil, puis **Enregistrer**. Ouvre ensuite un de ces jours dans le journal : les valeurs sont là, et le reste de la journée n'a pas bougé.

## Navigateur trop ancien : la cliente est prévenue

Pas de mise à jour de la base de données à faire pour cette partie.

Sur un ordinateur ancien (Windows 7 ou 8, vieux Mac), le navigateur peut être trop vieux pour l'appli : la page s'affiche, mais les boutons ne réagissent pas, même avec un simple clic. L'appli demande au minimum Chrome ou Edge 111, Firefox 111 ou Safari 16.4.

- **Elle est prévenue** : un message en haut de l'écran lui dit « Ton navigateur (Chrome 109 sur Windows 7, par exemple) est trop ancien pour l'appli », et lui propose de le mettre à jour ou d'utiliser son téléphone. Le nom du navigateur t'aide à comprendre d'où vient le souci si elle t'en parle.
- **Le message apparaît aussi** si l'appli n'a pas réussi à démarrer au bout de quelques secondes (connexion très lente, extension qui bloque…).
- **Les notes du bilan se choisissent quand même** d'un simple clic, même sur un vieux navigateur.
- **Rien ne part à moitié** : tant que l'appli n'a pas démarré, le bouton d'envoi du bilan reste grisé. Elle ne peut pas croire avoir envoyé un bilan qui n'est jamais arrivé.

### Tester

1. Sur ton ordinateur ou ton téléphone, à jour : ouvre **Mon suivi → Mon bilan** et attends 10 secondes. Aucun message n'apparaît, tout fonctionne comme avant.
2. Si une cliente te dit que « rien ne se passe » quand elle clique : demande-lui ce qu'affiche le message en haut de son écran (le nom de son navigateur et de son ordinateur).

## Fiche cliente allégée : plus de « Prochain rendez-vous »

Pas de mise à jour de la base de données à faire pour cette partie.

Les champs « Prochain rendez-vous » et « Lien de visio » ont disparu de la fiche. Le chiffre « Prochain rendez-vous » en haut de la fiche et la carte « Prochain rendez-vous » sur l'accueil de tes clientes ont aussi disparu. Ta visio du mois (Avec Cindy) ne change pas.

### Tester

1. Fiche d'une cliente : le « Prochain rendez-vous » n'est plus dans les chiffres du haut.
2. Avec ta cliente test, sur téléphone : l'accueil n'affiche plus de carte « Prochain rendez-vous ».

## Le suivi d'une cliente, plus lisible

Pas de mise à jour de la base de données à faire pour cette partie.

Fiche d'une cliente → **Ouvrir son suivi et ses bilans**. La page est rangée en onglets, dans l'ordre où tu en as besoin :

- **En haut** : son nom, son prochain bilan, son rythme de bilans et sa dernière visite. Si un bilan attend ton retour, un lien rose « 1 bilan attend ton retour » t'y emmène.
- **Semaine par semaine** (s'ouvre en premier) : son journal quotidien, comme avant (synthèse, semaine par semaine, courbes), avec l'export du journal.
- **Bilans** : la liste de ses bilans (« À traiter » ou « Retour envoyé »), le tableau, et les boutons **Exporter (Excel / CSV)** et **Saisir un bilan**.
- **Évolution** : les courbes de ses bilans.
- **Photos** : ses photos avant / après, et le bouton **Ajouter ses photos de départ**.
- **Cycle** ou **Périménopause** : seulement si ta cliente a choisi ce suivi.

La carte « Réglages de son suivi » (mode sans chiffres, masquer le graphique du poids) a disparu : tu ne t'en servais pas.

### Tester

1. Ouvre le suivi de ta cliente test : la page s'ouvre directement sur **Semaine par semaine**, sans boutons ni graphiques avant.
2. Onglet **Bilans** : touche un bilan, il s'ouvre ; reviens, puis essaie **Exporter (Excel / CSV)**.
3. Onglets **Évolution** et **Photos** : les courbes, puis les photos et le bouton des photos de départ.

## Séances express pour toutes les clientes, même sans suivi sport

Pas de mise à jour de la base de données à faire pour cette partie.

Tes clientes coachées sans suivi sport avaient déjà le droit d'utiliser les séances express, mais le seul accès était un petit lien en pointillés en bas de leur accueil. Maintenant :

- **Une vraie carte « ⚡ Séances express »** apparaît sur leur accueil, sous « Mon plan alimentaire » et « Ressources ». Elle les emmène à la liste des séances, avec les filtres et le mode guidé. (Les clientes avec suivi sport gardent leur onglet Sport et le lien « Pas le temps aujourd'hui ? ».)
- **Tu peux les prévenir** : sur ton **Tableau de bord**, sous « Un message à toutes mes clientes », la carte **Un message aux clientes sans suivi sport** (elle est aussi dans le menu Séances express). Le message est déjà écrit (les nouveautés, et surtout les séances express) ; modifie-le si tu veux, puis **Envoyer la notification**. La carte apparaît dès qu'au moins une séance express est publiée. Seules les clientes coachées sans suivi sport la reçoivent (celles qui ont activé les notifications). En la touchant, elles arrivent sur les séances express. Les autres verront simplement la nouvelle carte sur leur accueil.

### Tester

1. Sur la fiche de ta cliente test, décoche **Suivi sport** → Enregistrer. Côté cliente : la carte « ⚡ Séances express » est sur l'accueil ; touche-la, puis « ▶ C'est parti » sur une séance.
2. **Tableau de bord** → **Un message aux clientes sans suivi sport** → envoie la notification **une seule fois**. Le message te dit combien de clientes l'ont reçue.
3. Recoche **Suivi sport** sur ta cliente test si besoin.

## 20 nouvelles séances express

Pas de mise à jour de la base de données à faire pour cette partie.

J'ai préparé 20 nouvelles séances express, de 5 à 30 minutes : mobilité (réveil, pause bureau, hanches et dos), renfo (fessiers, haut du corps à l'élastique, haltères, chaise, chambre d'hôtel, séance complète 30 min), cardio (Tabata, sans sauts, AMRAP), gainage, étirements (du soir, après une journée debout) et marche à la maison. La plupart se font sans matériel ou avec un tapis. Chaque exercice a sa consigne, et les séances se jouent en mode guidé (chronos, tours, Tabata, EMOM, AMRAP).

### Les ajouter

1. Menu **Séances express** : en haut, la carte **20 nouvelles séances prêtes à ajouter ⚡** liste leurs titres.
2. Laisse cochée **Les publier tout de suite** (ou décoche-la pour les relire une par une avant de les publier).
3. **Ajouter les 20 nouvelles séances**. La carte disparaît ensuite. Une séance qui porte déjà le même titre dans ta bibliothèque n'est pas ajoutée en double.

Chaque séance reste modifiable comme les autres (ouvre-la → modifie → Enregistrer).

### Tester

1. Après l'ajout, ouvre **Circuit chambre d'hôtel** : 20 min, Renfo, sans matériel, « Publiée ».
2. Avec ta cliente test : **Séances express** → filtre **5 min** → **Réveil tout en douceur** → « ▶ C'est parti » : la séance se joue étape par étape, avec les chronos.

## Module « Spécial fêtes » 🎄

Pas de mise à jour de la base de données à faire pour cette partie.

Chaque année, **du 20 décembre au 2 janvier**, une carte **Spécial fêtes** apparaît tout en haut de l'accueil de tes clientes (coachées et abonnées), avec un petit mot qui change selon le jour (« Plus que 3 jours avant le réveillon de Noël », « Joyeux Noël », « Bon réveillon »…). Elle ouvre une page avec :

- **Mes repères pour les repas de fête** : avant, pendant, le lendemain et entre deux fêtes. Sans culpabilité, sans « rattrapage », sans balance.
- **Mon mini-défi des fêtes** : 8 petites choses à cocher (balade digestive, verre d'eau, dessert savouré sans culpabiliser, vraie nuit de sommeil…). Aucun chiffre. Les cases sont gardées sur son téléphone, rien ne t'est envoyé, et tout repart à zéro l'année suivante.
- **Mes recettes pour les fêtes** : une sélection parmi tes recettes (apéro/entrée, plat de fête, dessert, et des recettes toutes simples pour entre deux fêtes). Une cliente coachée ne voit que celles adaptées à ses repas (celles qu'elle peut ouvrir) ; une abonnée voit toutes celles qui sont publiées.
- **Bouger pendant les fêtes** : Marche active dans le salon, Mobilité hanches & dos, Réveil tout en douceur, Cardio sans sauts, Circuit chambre d'hôtel. Elles n'apparaissent qu'une fois **ajoutées et publiées** (carte « 20 nouvelles séances » du menu Séances express), plus un lien vers toutes tes séances express.

Le 3 janvier, la carte disparaît toute seule ; elle revient le 20 décembre suivant. Il n'y a rien à faire de ton côté. Les textes sont écrits dans l'appli : si tu veux en changer un, dis-le-moi.

### Tester

1. Avec ta cliente test (coachée) : la carte **Spécial fêtes** est en haut de l'accueil → touche-la.
2. Ouvre **Le lendemain** dans les repères, coche une case du mini-défi, ferme l'appli et rouvre la page : la case est toujours cochée.
3. Avec une abonnée test : **Spécial fêtes** → touche **Mousse chocolat-skyr & framboises** : la recette s'ouvre.

## 12 défis du mois pour 2027 🎯

Pas de mise à jour de la base de données à faire pour cette partie.

J'ai préparé un défi pour chaque mois de 2027, pour toutes tes clientes en suivi **et** tes abonnées. Jamais le poids : uniquement des habitudes.

| Mois | Défi | Règle |
|---|---|---|
| Janvier | Janvier, je prends soin de moi | Journal rempli au moins 20 jours |
| Février | Février, je bois mon eau | 1,5 L d'eau au moins 18 jours |
| Mars | Mars, on se remet en marche | 7 000 pas au moins 20 jours |
| Avril | Avril, mes 2 séances par semaine | 2 séances par semaine, 4 semaines de suite |
| Mai | Mai, je soigne mes nuits | 7 h de sommeil au moins 20 nuits |
| Juin | Juin, 8 000 pas au soleil | 8 000 pas au moins 20 jours |
| Juillet | Juillet, je m'hydrate malgré la chaleur | 2 L d'eau au moins 20 jours |
| Août | Août, je bouge même en vacances | 2 séances par semaine, au moins 3 semaines sur 4 |
| Septembre | Septembre, ma rentrée en douceur | Journal rempli au moins 20 jours |
| Octobre | Octobre, 3 séances par semaine | 3 séances par semaine, 4 semaines de suite |
| Novembre | Novembre, cocooning et sommeil | 7 h de sommeil au moins 20 nuits |
| Décembre | Décembre, je bouge jusqu'aux fêtes | 7 000 pas au moins 18 jours |

Les séances comptent toutes : celles de son programme comme les séances express.

### Les ajouter

1. Menu **Défis du mois** : en haut, la carte **12 défis prêts pour 2027 🎯** les liste avec leur règle.
2. Laisse cochée **Les publier tout de suite** (ou décoche-la pour les relire avant de les publier).
3. **Ajouter les 12 défis**. Un message de confirmation s'affiche en haut de la page, et la carte disparaît.

Ensuite, tout se fait tout seul :

- chaque défi n'apparaît chez tes clientes que **2 semaines avant son début** (elles ne voient pas les 12 d'un coup) ;
- la notification « Nouveau défi » part **le premier jour du mois**, à celles qui ont activé les notifications ;
- tu peux modifier un défi (texte, règle, dates) ou le repasser en brouillon à tout moment, comme les autres.

Un défi qui porte déjà le même titre dans tes défis n'est pas ajouté en double. Si tu as déjà créé ton propre défi pour janvier, les deux tourneront en même temps : supprime celui que tu ne veux pas.

### Tester

1. Après l'ajout, ouvre **Défis du mois** : « Janvier, je prends soin de moi » est marqué « À venir », pour « Toutes les clientes en suivi + abonnées ».
2. Avec ta cliente test, sur l’accueil : le défi de janvier s’affiche déjà, comme « à venir » (il commence le 1er janvier).

## 50 nouvelles recettes 🥗

Pas de mise à jour de la base de données à faire pour cette partie.

J'ai préparé 50 nouvelles recettes équilibrées, toutes différentes des 100 premières : 15 petits-déjeuners, 25 déjeuners et dîners, 10 collations (dont une bonne moitié végétarienne). Comme les autres, leurs quantités s'adaptent aux cibles de chaque cliente, et tous les ingrédients viennent de la table Ciqual.

Quelques exemples : porridge façon carrot cake, clafoutis protéiné aux cerises, saumon teriyaki, poulet basquaise, dahl de lentilles, pad thaï au poulet, brandade légère, lasagnes ricotta & épinards, moussaka légère, chili de dinde & patate douce, brownie protéiné aux haricots rouges, crème chocolat maison protéinée.

22 d'entre elles ont déjà leur photo (créée avec l'IA de Canva). Les autres s'affichent pour l'instant avec le fond dégradé habituel : leurs photos arriveront dans une prochaine mise à jour.

### Les ajouter

1. Menu **Recettes** : en haut, la carte **50 nouvelles recettes de départ**.
2. **Ajouter les 50 recettes**. Elles sont publiées tout de suite. Un message de confirmation s'affiche en haut de la page, et la carte disparaît.

Une recette qui porte déjà le même titre dans ta bibliothèque n'est pas ajoutée en double. Chaque recette reste modifiable comme les autres.

Quand de nouvelles photos arriveront, la carte **N nouvelles photos de recettes** apparaîtra au même endroit : **Ajouter les nouvelles photos**. Les photos que tu as ajoutées toi-même ne sont jamais remplacées.

### Tester

1. Après l'ajout, cherche **teriyaki** dans Recettes : « Saumon teriyaki, riz & brocolis » s'affiche avec sa photo.
2. Avec ta cliente test (une abonnée, par exemple) : **Recettes** → la recette s'ouvre avec ses quantités et ses étapes.

## Tes messages arrivent aussi chez tes abonnées 💌

Jusqu'ici, « Un message à toutes mes clientes » n'allait qu'à tes clientes en suivi. Maintenant, tu choisis à chaque message **à qui** il part :

- **Toutes (suivi + abonnées)** : choisi par défaut ;
- **Mes clientes en suivi** : pour un message sur le bilan, le journal du suivi… ;
- **Mes abonnées**.

Chez tes abonnées, le message s'affiche en haut de leur accueil pendant 24 h, comme chez tes clientes en suivi (elles peuvent le fermer). Le lien « J'y vais → » les emmène au bon endroit de leur espace (recettes, communauté, ressources, journal).

Si tu laisses cochée **Envoyer aussi une notification**, elle part chez toutes celles qui ont activé les notifications, abonnées comprises (voir la section suivante).

Les messages déjà envoyés avant la mise à jour restent pour tes clientes en suivi.

### 1. Mettre à jour la base de données (une seule fois)

Dans Supabase → **SQL Editor**, lance [`0055_annonces_abonnees.sql`](../supabase/migrations/0055_annonces_abonnees.sql). Tu peux la relancer sans risque. Ensuite, relance la vérification (`supabase/outils/verifier-mises-a-jour.sql`) : la ligne 0055 doit être ✅.

Tant que cette mise à jour n'est pas faite, seul le choix « Mes clientes en suivi » fonctionne : l'appli te le dit si tu choisis les abonnées.

### 2. Tester

1. **Tableau de bord** → **Un message à toutes mes clientes** → écris « Test 💛 » → **À qui ?** → **Mes abonnées** → « elle arrive sur… » **Les recettes** → **Envoyer mon message**. Le message de confirmation dit « … sur l'accueil de tes abonnées ».
2. Avec ton abonnée test : le message est en haut de son accueil, et **J'y vais →** ouvre ses recettes.
3. Avec ta cliente test en suivi : elle ne le voit pas.
4. De retour sur ton tableau de bord, sous « En ce moment sur leur accueil » : **Mes abonnées · jusqu'à …** → **Retirer**.

## Notifications pour tes abonnées 🔔

Pas de mise à jour de la base de données à faire pour cette partie.

Tes abonnées peuvent maintenant activer les notifications sur leur téléphone : **Profil** → carte **Mes notifications** → **Activer les notifications**. Sur iPhone, il faut d'abord installer l'app sur l'écran d'accueil : la carte le leur explique.

Une fois activées, elles reçoivent :

- tes messages « Un message à toutes mes clientes » (si tu choisis Toutes ou Mes abonnées) ;
- leur bilan du mois, quand il est prêt ;
- le menu de la semaine, quand tu le publies ;
- les rappels de tes visios (la veille, et 1 h avant) ;
- les défis du mois : elles peuvent couper celles-ci avec l'interrupteur **Mes défis du mois**.

Rien n'est envoyé pendant une pause de leur abonnement. Elles peuvent tout couper à tout moment (**Désactiver**), et **M'envoyer un test** leur permet de vérifier que ça marche.

### Tester

1. Avec ton abonnée test, sur ton téléphone (l'app installée sur l'écran d'accueil) : **Profil** → **Mes notifications** → **Activer les notifications** → accepte → « Notifications activées ✓ ».
2. **M'envoyer un test** : la notification arrive en quelques secondes.
3. Sur ton tableau de bord : **Un message à toutes mes clientes** → **Mes abonnées** → **Envoyer mon message**. La notification arrive sur son téléphone, et la confirmation compte 1 cliente.

## La date de fin du suivi, bien visible 📅

Pas de mise à jour de la base de données à faire pour cette partie.

- **Sur la fiche de chaque cliente**, la carte **Son suivi** commence par **Fin du suivi** : la date, et le temps qui reste (« dans 5 semaines », « dans 10 jours », « demain »…). Dans les 15 derniers jours, la case ressort en caramel.
- **Dans ta liste de clientes** (menu **Clientes**), sous « depuis le… », tu lis « fin le… ». Elle passe en rose dans les 15 derniers jours.
- Le résumé **Infos et accès** l'affiche aussi.

Si une cliente n'a pas de date de fin, la case indique « à renseigner dans « Infos et accès » » : ouvre **Infos et accès** → **Fin prévue** → Enregistrer.

### Tester

1. Menu **Clientes** : sous chaque cliente qui a une date de fin, « fin le… ».
2. Ouvre une cliente : en haut, dans **Son suivi**, la case **Fin du suivi** avec sa date et le temps restant.

## Journal de plusieurs jours pour tes abonnées 📋

Pas de mise à jour de la base de données à faire pour cette partie.

Comme tes clientes en suivi, tes abonnées peuvent maintenant remplir plusieurs jours de leur journal d'un coup : **Journal** → **📋 Remplir plusieurs jours d'un coup**.

- Leurs 14 derniers jours s'affichent en tableau, avec les mesures de leur journal : pas, sommeil, eau, énergie, stress, digestion et poids (pas de poids en mode sans chiffres).
- Sur téléphone, elles recopient une mesure pour tous les jours (leurs pas, puis leur sommeil…). La touche « Entrée » passe au jour suivant. Sur ordinateur, tout le tableau s'affiche, et elles peuvent coller une colonne copiée depuis Excel.
- Les cases vides restent vides, et ce qu'elles ont déjà noté est gardé.
- Leur journal reste privé : tu ne le vois pas.

### Tester

1. Avec ton abonnée test : **Journal** → **📋 Remplir plusieurs jours d'un coup**.
2. Remplis les pas d'hier et d'aujourd'hui, puis l'onglet **Énergie** pour aujourd'hui → **Enregistrer**. Le message « C'est enregistré ✓ (2 jours) » s'affiche.
3. Retourne dans **Journal** : la journée d'aujourd'hui est marquée « déjà remplie ✓ ».

## Fin du coaching : le journal ne se remplit plus 🔒

Quand le coaching d'une cliente est terminé, elle ne peut plus remplir ses journées. Elle garde son journal **en lecture seule** pour relire tout son chemin.

**Quand le journal se bloque** : dès que l'un de ces deux cas arrive, même si tu n'as pas encore changé son statut.
- tu passes son statut en **« Suivi terminé »** sur sa fiche ;
- **sa date de fin est passée**. Le jour même de sa date de fin, elle peut encore remplir sa journée. Le blocage commence le lendemain.

**Ce que voit ta cliente** :
- dans **Mon journal**, une carte « Ton suivi est terminé » avec un lien vers son bilan de fin de suivi, puis toutes ses semaines et sa synthèse ;
- plus aucun champ à remplir, plus de « Remplir plusieurs jours d'un coup » ;
- plus de carte « Mon journal du jour » sur son accueil, et plus de rappel quotidien du journal.

Le blocage est aussi posé dans la base de données : même en passant par une autre porte, elle ne peut plus ajouter, corriger ni effacer une journée. **Toi**, tu peux toujours corriger son journal.

**Prolonger un suivi** : remets une date de fin plus tard dans **Infos et accès** (et le statut « Active » si tu l’avais passé en « Suivi terminé »). Son journal se rouvre tout de suite.

**Tes abonnées** ne sont pas concernées : leur journal reste ouvert tant que leur abonnement est actif.

### 1. Mettre à jour la base de données (une seule fois)

Dans Supabase → **SQL Editor**, lance [`0056_journal_fige_fin_suivi.sql`](../supabase/migrations/0056_journal_fige_fin_suivi.sql). Tu peux la relancer sans risque. Ensuite, relance la vérification (`supabase/outils/verifier-mises-a-jour.sql`) : la ligne 0056 doit être ✅.

Sans cette mise à jour, l'appli bloque déjà le journal à l'écran. La base ajoute un verrou de sécurité en plus.

### 2. Tester

1. Sur la fiche de ta cliente test → **Infos et accès** → **Fin prévue** : mets la date d'hier → Enregistrer.
2. Connecte-toi avec elle sur ton téléphone : plus de carte « Mon journal du jour » sur l'accueil.
3. **Suivi** → la carte du journal dit « Ton suivi est terminé : relis tes semaines ». Ouvre-la : la carte « Ton suivi est terminé » s'affiche, avec ses semaines en dessous, sans rien à remplir.
4. Remets ensuite une date de fin plus tard : son journal se rouvre.


## Questionnaire de fin de coaching 💬

Un questionnaire **facultatif** pour savoir comment ta cliente a vécu son accompagnement : ses résultats, son ressenti, ta présence, ce que tu pourrais améliorer. Tu lis ses réponses avec son prénom, pour pouvoir revenir vers elle si besoin. Ses réponses ne sont jamais publiées (pour un témoignage public, il y a toujours **Laisser un témoignage**).

**Quand elle le voit** : **10 jours avant sa date de fin** (fiche → Infos et accès → Fin prévue), ou dès que tu passes son statut en **« Suivi terminé »**. Il reste proposé jusqu'à ce que tu fermes son accès. Elle ne peut l'envoyer qu'**une fois**.

**Ce que voit ta cliente** :
- une carte **« Ton avis sur notre accompagnement »** sur son accueil et dans son bilan de fin : « 3 minutes, sans obligation : ça m'aiderait beaucoup à améliorer mon coaching 💛 » ;
- le questionnaire, avec ton texte d'accueil. Aucune question n'est obligatoire, mais il faut au moins une réponse pour envoyer ;
- après l'envoi, un merci, une invitation à laisser un témoignage si elle en a envie, et ses réponses à relire. La carte disparaît alors de son accueil.

**Ce que tu vois** :
- une **notification** (case « Bilan envoyé » dans Réglages → Mes notifications) et une ligne **« Questionnaire de fin reçu : à lire »** sur ton tableau de bord ;
- sur sa fiche, le bloc **Questionnaire de fin de coaching** avec toutes ses réponses. **Marquer comme lu** retire la ligne de ton tableau de bord ;
- **Avis → Questionnaires de fin** : un **résumé** de toutes les réponses aux questions à choix (par exemple, combien t'ont trouvée « Juste comme il faut »), puis chaque questionnaire.

**Modifier les questions** : **Réglages → Questionnaire de fin de coaching → Modifier les questions**. C'est le même outil que pour le questionnaire d'arrivée : tu changes le texte d'accueil, tu ajoutes, reformules, retires ou réordonnes les questions (réponse courte, réponse longue, un seul choix, plusieurs choix). Tu peux rendre une question obligatoire, la réserver aux clientes avec suivi sportif, ou couper tout le questionnaire. Les réponses déjà reçues ne changent pas.

Les 11 questions de départ :
- **Tes résultats** : Es-tu contente de tes résultats ? · Qu'est-ce qui a le plus changé pour toi ?
- **Comment tu t'es sentie** : Pendant l'accompagnement, tu t'es sentie… · Raconte-moi avec tes mots
- **Ma présence** : Tu m'as trouvée… (trop présente / juste comme il faut / pas assez présente) · Le rythme des bilans, c'était…
- **L'accompagnement** : Ce que tu as le plus aimé · Qu'est-ce qui a été le plus difficile pour toi ?
- **Pour m'améliorer** : Si tu pouvais changer une chose, ce serait… · Me recommanderais-tu à une amie ? · Un dernier mot pour moi ?

Les questions et les réponses sont dans ta **sauvegarde** (Réglages → Télécharger une sauvegarde).

### 1. Mettre à jour la base de données (une seule fois)

Dans Supabase → **SQL Editor**, lance [`0057_questionnaire_fin.sql`](../supabase/migrations/0057_questionnaire_fin.sql). Elle crée les questions de départ. Tu peux la relancer sans risque : tes questions ne sont pas dupliquées. Ensuite, relance la vérification (`supabase/outils/verifier-mises-a-jour.sql`) : la ligne 0057 doit être ✅.

Tant que cette mise à jour n'est pas faite, rien ne s'affiche chez tes clientes, et la page des questions te le rappelle.

### 2. Tester

1. **Réglages → Questionnaire de fin de coaching → Modifier les questions** : relis les questions, change ce que tu veux.
2. Sur la fiche de ta cliente test → **Infos et accès** → **Fin prévue** : une date dans moins de 10 jours → Enregistrer.
3. Connecte-toi avec elle sur ton téléphone : la carte **« Ton avis sur notre accompagnement »** est sur l'accueil. Réponds à quelques questions → **Envoyer mes réponses 💛** : le merci s'affiche et la carte disparaît de l'accueil.
4. De ton côté : la ligne « Questionnaire de fin reçu : à lire » sur ton tableau de bord. Touche-la : ses réponses s'ouvrent sur sa fiche → **Marquer comme lu**.
5. **Avis → Questionnaires de fin** : le résumé et ses réponses.

## Répondre aux observations de son journal 💌

Quand ta cliente écrit quelque chose dans **Observations** en remplissant sa journée, tu peux lui répondre directement dans l'appli. Il y a une réponse par journée : tu peux la modifier ou la retirer. Elle ne peut pas te répondre dans l'appli : pour échanger plus, vous continuez sur WhatsApp, comme aujourd'hui.

**Où tu réponds** : fiche de ta cliente → **Son suivi** → onglet **Semaine par semaine** → bloc **Ses observations**, tout en haut. Ses 10 dernières observations sont listées, les plus anciennes sont repliées en dessous. Sous chacune :
- **💌 Répondre** → écris ton message → **Envoyer ma réponse** ;
- ensuite, tu vois ta réponse avec la mention **« pas encore lue »** ou **« lue ✓ »**, plus **Modifier** et **Retirer**.

Quand une note de son journal apparaît sur ton tableau de bord (fatigue, douleur…), la toucher t'amène directement à ce bloc.

**Ce que voit ta cliente** :
- une **notification** « Je t'ai répondu 💌 » sur son téléphone (seulement pour ta première réponse à une journée, pas quand tu la modifies) ;
- une carte **« Je t'ai répondu »** sur son accueil, tant qu'elle n'a pas lu ta réponse ;
- en haut de **Mon journal**, le bloc **« Je t'ai répondu 💌 »**, avec la journée, ce qu'elle avait noté et ta réponse (marquée « Nouveau » la première fois) ;
- ta réponse sous ses observations, dans le tableau de ses semaines.

Elle garde ces réponses même quand son suivi est terminé (le journal reste lisible). Tes réponses sont dans ta **sauvegarde**.

### 1. Mettre à jour la base de données (une seule fois)

Dans Supabase → **SQL Editor**, lance [`0058_reponses_journal.sql`](../supabase/migrations/0058_reponses_journal.sql), puis relance la vérification (`supabase/outils/verifier-mises-a-jour.sql`) : la ligne 0058 doit être ✅. Tant que cette mise à jour n'est pas faite, **Envoyer ma réponse** te le rappelle.

### 2. Tester

1. Avec ta cliente test, sur ton téléphone : remplis une journée en écrivant une phrase dans **Observations**.
2. De ton côté : sa fiche → **Son suivi** → **Ses observations** → **💌 Répondre** → **Envoyer ma réponse**.
3. Sur son téléphone : la notification arrive, et la carte « Je t'ai répondu » est sur l'accueil. Touche-la : ta réponse s'affiche en haut de son journal.
4. Recharge sa fiche de ton côté : ta réponse est marquée **« lue ✓ »**.
