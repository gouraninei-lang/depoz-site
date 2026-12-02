# Guide pour écrire une page du site Depoz

Tu écris le CORPS d'une page (pas d'en-tête, pas de pied de page, pas de `<html>`). Le gabarit commun ajoute l'en-tête, le pied de page et, en bas de chaque page, la bande bleue « Me prévenir » avec son formulaire.

## Fichier
`src/pages/<slug>.html`. Première ligne obligatoire, en JSON dans un commentaire :
`<!-- {"titre": "Titre de l’onglet · Depoz", "description": "Phrase de 140 à 160 caractères pour Google.", "nav": "<slug du menu ou rien>"} -->`
- `nav` : un de `comment-ca-marche`, `tarifs`, `depozeurs`, `garanties`, `histoire`, `support` (surligne l'entrée du menu).
- `"bande": "aucune"` retire la bande « Me prévenir » du bas (à utiliser seulement si la page contient déjà le formulaire).
- `{{ETIQUETTE}}` dans le corps insère le formulaire « Me prévenir » (une seule fois par page).
- `{{LOGO_NUIT}}` insère le logo (pour l'en-tête d'un `.ticket`).

## Liens internes (seules pages qui existent)
`/` `/comment-ca-marche.html` `/tarifs.html` `/depozeurs.html` `/garanties.html` `/histoire.html` `/support.html` `/lancement.html` `/mentions-legales.html` `/conditions-vendeurs.html` `/conditions-depozeurs.html` `/confidentialite.html` `/suppression-compte.html`. E-mail : `mailto:contact@depozcolis.fr`.

## Vérité
Chaque chiffre et chaque règle vient de `FAITS.md`. Lis-le en entier avant d'écrire. Si une information n'y est pas, elle n'existe pas : ne l'invente pas, ne la devine pas.

## Composants disponibles (CSS déjà écrit dans static/css/site.css, ne le modifie pas)
Regarde `src/pages/index.html` : c'est la page d'accueil, elle sert de modèle de ton et de mise en page.

- Sections : `<section class="sec">`, variantes `sec--papier` (fond gris très clair), `nuit` (fond bleu nuit, texte blanc), `sec--serre` (moins haute). Toujours `<div class="wrap">` à l'intérieur.
- Tête de page : `<section class="tete-page"><div class="wrap"><h1 class="titre-xl">…</h1><p class="chapo">…</p></div></section>`. Un seul `h1` par page.
- Titres : `titre-xl` (h1), `titre-l` (h2), `titre-m` (h3). Texte : `chapo` (phrase d'introduction), `texte` (paragraphes courants, largeur de lecture limitée), `note` (petit texte gris).
- `suite` : empile les éléments avec un espacement régulier (`suite--large` pour plus d'air).
- `duo` : deux colonnes (`duo--centre` aligne au centre, `duo--inverse` échange l'ordre sur grand écran, `duo--etroit` colonne gauche plus étroite). Passe sur une colonne sur mobile.
- `<dl class="faits">` : lignes libellé / valeur avec filets. `<div><dt>Libellé<small>précision</small></dt><dd>3,49 €</dd></div>`.
- `<ol class="etapes">` : étapes numérotées (seulement pour une vraie suite ordonnée). `<li><div><h3>…</h3><p>…</p></div></li>`.
- `.ticket` : un prix présenté comme un reçu (voir l'accueil). `ticket-tete`, `ticket-lignes`, `ticket-total`, `ticket-code`.
- `<div class="faq">` + `<details><summary>Question</summary><p>Réponse</p></details>`.
- `.cadre` (encadré gris clair), `.cadre--lime` (encadré vert citron, un seul par page au maximum).
- `<ul class="puces">` liste à puces ; `<ul class="transporteurs">` liste de noms en gros.
- Boutons : `<a class="btn" href>`, `btn--nuit`, `btn--contour`, `btn--lime` (sur fond nuit). Lien texte : `<a class="lien">`. Groupe : `<div class="actions">`.
- `<figure class="photo"><img src="/img/seuil.jpg" alt="…" width="1000" height="909" loading="lazy"></figure>` : la seule photo disponible (deux colis devant une porte, le soir).
- `.garanties` : deux blocs côte à côte avec un gros titre chacun (sur fond `nuit`).
- Téléphone en 3D : copie le bloc `.tel-zone` de l'accueil et adapte l'écran (statuts exacts de FAITS.md).
- Colis en 3D : `<div class="vitrine vitrine--petite" aria-hidden="true"></div>` (le script y dessine un colis qui tourne). Une seule fois par page, facultatif.
- Chiffres : entoure les prix isolés de `<span class="chiffre">` si besoin.
Tu peux ajouter un petit `<style>` en haut du corps pour une mise en page propre à ta page (préfixe tes classes par le slug), en réutilisant les variables `--nuit --cobalt --lime --papier --gris --sous --bord` et les polices `var(--titre)` / `var(--corps)`.

## Écriture
- Tutoiement. Phrases courtes. Mots concrets. Le lecteur est un vendeur Vinted ou un futur Depozeur, pas un investisseur.
- La première phrase d'une section dit l'essentiel. Pas d'introduction qui annonce ce qu'on va dire.
- Écris les espaces normalement (« 3,49 € », « 8 h », « : ») : le script de construction pose les espaces insécables. Utilise l'apostrophe courbe ’ et les guillemets « ».
- Relis la liste « Interdits » de FAITS.md. Pas d'émoji. Pas de point d'exclamation, ou un seul sur toute la page. Pas de tiret cadratin.
- Pas de témoignages, pas de logos de transporteurs ou de Vinted, pas de chiffres d'usage, pas de « n° 1 », pas de comparaison avec des concurrents nommés.
- Ne promets rien que FAITS.md ne dit pas (pas de délai en minutes, pas de « garanti » hors des deux garanties décrites).

## Design
- Sobre, aligné à gauche, beaucoup de blanc. Une idée forte par section. Pas de grille de cartes identiques avec icône + titre + phrase. Pas de dégradés décoratifs, pas d'ombres partout, pas de pastilles « NOUVEAU », pas de petits libellés en capitales au-dessus des titres, pas de flèche « → » dans les boutons.
- Varie les mises en page d'une section à l'autre (texte + lignes de faits, étapes, ticket, encadré, section nuit), sans jamais empiler trois sections identiques.
- Accessibilité : hiérarchie de titres correcte (h1 puis h2 puis h3), `alt` sur les images, contrastes suffisants (pas de texte lime sur blanc, pas de texte gris clair sur papier).

## Vérifier ta page
```
cd /home/claude/site
python3 build.py /tmp/dist_<tonnom>          # assemble le site dans ton dossier
(cd /tmp/dist_<tonnom> && nohup python3 -m http.server <tonport> >/dev/null 2>&1 &)
python3 shot.py http://localhost:<tonport>/<slug>.html /tmp/<slug>_d.png 1440 900 full
python3 shot.py http://localhost:<tonport>/<slug>.html /tmp/<slug>_m.png 390 800 full
```
Puis regarde les captures avec l'outil Read (ordinateur ET mobile) et corrige : texte qui déborde, colonnes trop étroites, vides, répétitions. Ne modifie QUE tes fichiers dans `src/pages/`. Ne touche ni à `static/`, ni à `build.py`, ni aux pages des autres, ni au navigateur de l'utilisateur. Ne publie rien.
