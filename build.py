#!/usr/bin/env python3
"""Assemble le site Depoz : src/pages/*.html (corps de page) + gabarit commun -> dist/."""
import json, re, shutil, sys, html
from pathlib import Path

ICI = Path(__file__).parent
DIST = Path(sys.argv[1]) if len(sys.argv) > 1 else ICI / 'dist'
VERSION = '8'

LETTRES = ['M509 23C648 23 758 -40 813 -163H814V0H1155V-1490H810V-914H809C742 -1026 643 -1079 506 -1079C238 -1079 52 -853 52 -530C52 -196 232 23 509 23ZM605 -252C479 -252 401 -356 401 -530C401 -702 479 -805 605 -805C735 -805 824 -697 824 -530C824 -361 735 -252 605 -252Z', 'M1765 24C2032 24 2245 -125 2284 -338H1975C1950 -268 1878 -224 1777 -224C1641 -224 1561 -309 1557 -443H2292V-536C2292 -856 2073 -1080 1756 -1080C1443 -1080 1221 -850 1221 -528C1221 -206 1441 24 1765 24ZM1559 -649C1574 -760 1649 -826 1765 -826C1880 -826 1956 -760 1971 -649Z', 'M2354 418H2698V-157H2702C2757 -40 2861 23 3000 23C3277 23 3456 -196 3456 -530C3456 -853 3270 -1079 3003 -1079C2866 -1079 2762 -1025 2699 -918H2694V-1056H2354ZM2903 -252C2773 -252 2684 -361 2684 -530C2684 -697 2773 -805 2903 -805C3030 -805 3108 -702 3108 -530C3108 -356 3030 -252 2903 -252Z', 'M4035 24C4366 24 4590 -193 4590 -528C4590 -861 4366 -1080 4035 -1080C3704 -1080 3479 -861 3479 -528C3479 -193 3704 24 4035 24ZM4035 -250C3914 -250 3828 -349 3828 -528C3828 -706 3915 -806 4035 -806C4155 -806 4242 -706 4242 -528C4242 -349 4155 -250 4035 -250Z', 'M4657 0H5571V-266H5072V-268L5562 -817V-1056H4657V-788H5158V-786L4657 -226Z']


def logo(titre=True):
    """Logo Depoz officiel : carré cobalt arrondi, lettres blanches, « o » citron."""
    chemins = ''.join(f'<path d="{d}" fill="{'#C6F36B' if i == 3 else '#FFFFFF'}"/>' for i, d in enumerate(LETTRES))
    t = '<title>Depoz</title>' if titre else ''
    aria = 'role="img" aria-label="Depoz"' if titre else 'aria-hidden="true"'
    fond = '<rect x="-598" y="-2040" width="6819" height="3108" rx="760" fill="#3B5BFF"/>'
    return f'<svg class="logo-depoz" viewBox="-598 -2040 6819 3108" {aria}>{t}{fond}{chemins}</svg>'



NAV = [
    ('comment-ca-marche', 'Comment ça marche'),
    ('tarifs', 'Tarifs'),
    ('depozeurs', 'Devenir Depozeur'),
    ('garanties', 'Garanties'),
    ('histoire', 'L’histoire'),
    ('support', 'Aide'),
]


def etiquette(ident):
    """Le formulaire « Me prévenir », présenté comme une étiquette de colis."""
    return f'''<div class="etiquette">
  <div class="etiquette-bande">{logo(False)}<span>Ouverture à Strasbourg</span></div>
  <form class="etiquette-corps js-liste" novalidate>
    <div class="champs-2">
      <div class="champ"><label for="{ident}-email">Ton e-mail</label><input id="{ident}-email" name="email" type="email" autocomplete="email" inputmode="email" placeholder="prenom@exemple.fr" required></div>
      <div class="champ"><label for="{ident}-cp">Code postal</label><input id="{ident}-cp" name="cp" type="text" autocomplete="postal-code" inputmode="numeric" maxlength="5" placeholder="67000" required></div>
    </div>
    <fieldset class="champ"><legend>Tu veux</legend>
      <div class="choix">
        <label><input type="radio" name="profil" value="vendeur" checked><span>Faire déposer mes colis</span></label>
        <label><input type="radio" name="profil" value="depozeur"><span>Devenir Depozeur</span></label>
      </div>
    </fieldset>
    <fieldset class="champ js-colis"><legend>Tes colis par semaine</legend>
      <div class="choix">
        <label><input type="radio" name="colis" value="1-2"><span>1 ou 2</span></label>
        <label><input type="radio" name="colis" value="3-4"><span>3 ou 4</span></label>
        <label><input type="radio" name="colis" value="5-9"><span>5 à 9</span></label>
        <label><input type="radio" name="colis" value="10+"><span>10 et plus</span></label>
      </div>
    </fieldset>
    <label class="piege" aria-hidden="true">Site <input name="site" type="text" tabindex="-1" autocomplete="off"></label>
    <p class="etiquette-erreur" role="alert"></p>
    <button class="btn" type="submit">Préviens-moi du lancement</button>
  </form>
  <div class="etiquette-ok" hidden>
    <span class="tampon">Inscrit</span>
    <h3>C’est noté. On t’écrit dès que Depoz ouvre dans le <span class="js-ou"></span>.</h3>
    <p class="js-voisins"></p>
    <button class="btn btn--contour js-partager" type="button">Partager Depoz</button>
  </div>
  <div class="etiquette-pied">
    <p>Ton e-mail sert uniquement à te prévenir de l’ouverture. Pour le faire supprimer, écris à contact@depozcolis.fr. <a href="/confidentialite.html">Confidentialité</a></p>
    <div class="code-barres" aria-hidden="true"></div>
  </div>
</div>'''


def bande_prevenir():
    return f'''<section class="prevenir" id="prevenir" aria-labelledby="prevenir-titre">
  <div class="wrap duo duo--centre">
    <div>
      <h2 class="titre-l" id="prevenir-titre">Sois prévenu le jour où Depoz ouvre chez toi.</h2>
      <p class="chapo">On commence par Strasbourg et ses alentours, quartier par quartier. Laisse ton e-mail et ton code postal : on t’écrit une seule fois, le jour de l’ouverture.</p>
    </div>
    {etiquette('bande')}
  </div>
</section>'''


def typo(texte):
    """Espaces insécables à la française, hors balises."""
    def soigne(m):
        s = m.group(0)
        s = re.sub(r' ([;?!])', '\u202f\\1', s)
        s = re.sub(r' (:)(?=\s|$)', '\u00a0\\1', s)
        s = re.sub(r'« ', '«\u00a0', s)
        s = re.sub(r' »', '\u00a0»', s)
        s = re.sub(r'(\d) (€|%|h\b|km\b|min\b|ans\b|jours\b)', '\\1\u00a0\\2', s)
        s = re.sub(r'([+\-−]) (\d)', '\\1\u00a0\\2', s)
        s = re.sub(r'(\d) (\d{3})\b', '\\1\u00a0\\2', s)
        s = s.replace("'", '’')
        return s
    morceaux = re.split(r'(<script.*?</script>|<style.*?</style>|<[^>]+>)', texte, flags=re.S)
    return ''.join(m if m.startswith('<') else soigne(re.match(r'.*', m, re.S)) for m in morceaux)


def gabarit(meta, corps, slug):
    titre = meta['titre']
    desc = meta['description']
    url = 'https://depozcolis.fr/' + ('' if slug == 'index' else slug + '.html')
    nav = ''.join(f'<a href="/{s}.html"{" aria-current=\"page\"" if meta.get("nav") == s else ""}>{html.escape(n)}</a>' for s, n in NAV)
    bande = '' if meta.get('bande') == 'aucune' else bande_prevenir()
    corps = corps.replace('{{ETIQUETTE}}', etiquette('page'))
    corps = corps.replace('{{LOGO_NUIT}}', logo(False))
    robots = '<meta name="robots" content="noindex">' if meta.get('noindex') else ''
    return f'''<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<script>if(location.protocol==='http:'&&location.hostname==='depozcolis.fr')location.replace('https://depozcolis.fr'+location.pathname+location.search+location.hash)</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{html.escape(titre)}</title>
<meta name="description" content="{html.escape(desc)}">
{robots}<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Depoz">
<meta property="og:locale" content="fr_FR">
<meta property="og:title" content="{html.escape(titre)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="https://depozcolis.fr/img/partage.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#FFFFFF">
<link rel="icon" href="/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
<link rel="preload" href="/fonts/interdisplay-800.woff" as="font" type="font/woff" crossorigin>
<link rel="preload" href="/fonts/inter-400.woff" as="font" type="font/woff" crossorigin>
<link rel="stylesheet" href="/css/site.css?v={VERSION}">
</head>
<body class="page-{slug}">
<a class="evitement" href="#contenu">Aller au contenu</a>
<header class="entete">
  <div class="wrap">
    <a class="logo" href="/" aria-label="Depoz, accueil">{logo(False)}</a>
    <nav class="nav" id="menu" aria-label="Menu principal">{nav}</nav>
    <a class="btn btn--petit" href="/lancement.html">Me prévenir</a>
    <button class="burger" type="button" aria-controls="menu" aria-expanded="false" aria-label="Ouvrir le menu"><span></span></button>
  </div>
</header>
<main id="contenu">
{corps}
</main>
{bande}
<footer class="pied">
  <div class="wrap">
    <div class="pied-haut">
      <div class="pied-marque">
        {logo()}
        <p>Tes colis partent aujourd’hui. Pas toi.<br>Bientôt sur l’App Store et Google Play.</p>
      </div>
      <div>
        <h2>Depoz</h2>
        <ul>
          <li><a href="/comment-ca-marche.html">Comment ça marche</a></li>
          <li><a href="/tarifs.html">Tarifs</a></li>
          <li><a href="/garanties.html">Garanties</a></li>
          <li><a href="/depozeurs.html">Devenir Depozeur</a></li>
          <li><a href="/histoire.html">L’histoire</a></li>
          <li><a href="/lancement.html">Me prévenir du lancement</a></li>
        </ul>
      </div>
      <div>
        <h2>Aide</h2>
        <ul>
          <li><a href="/support.html">Questions fréquentes</a></li>
          <li><a href="mailto:contact@depozcolis.fr">contact@depozcolis.fr</a></li>
          <li><a href="/suppression-compte.html">Supprimer mon compte</a></li>
          <li><a href="https://www.tiktok.com/@depoz.fr" rel="noopener">TikTok @depoz.fr</a></li>
        </ul>
      </div>
      <div>
        <h2>Informations légales</h2>
        <ul>
          <li><a href="/mentions-legales.html">Mentions légales</a></li>
          <li><a href="/conditions-vendeurs.html">Conditions vendeurs</a></li>
          <li><a href="/conditions-depozeurs.html">Conditions Depozeurs</a></li>
          <li><a href="/confidentialite.html">Confidentialité</a></li>
        </ul>
      </div>
    </div>
    <div class="pied-bas">
      <p>© 2026 Depoz. Ilias Gouranine, entrepreneur individuel, Eckbolsheim (67). SIREN 133 348 748.</p>
      <p>Depoz est un service indépendant. Vinted, Vinted Go, Mondial Relay, Relais Colis, Chronopost, Colissimo, UPS et DHL sont des marques de leurs titulaires respectifs. Depoz n’est ni affilié, ni partenaire, ni approuvé par Vinted ou par ces transporteurs.</p>
    </div>
  </div>
</footer>
<script src="/js/site.js?v={VERSION}" defer></script>
</body>
</html>
'''


def construire():
    if DIST.exists():
        shutil.rmtree(DIST)
    shutil.copytree(ICI / 'static', DIST)
    pages = []
    for f in sorted((ICI / 'src' / 'pages').glob('*.html')):
        brut = f.read_text(encoding='utf-8')
        m = re.match(r'\s*<!--\s*(\{.*?\})\s*-->\s*', brut, re.S)
        if not m:
            sys.exit(f'{f.name} : il manque la ligne de métadonnées')
        meta = json.loads(m.group(1))
        slug = f.stem
        (DIST / f'{slug}.html').write_text(typo(gabarit(meta, brut[m.end():].strip(), slug)), encoding='utf-8')
        pages.append((slug, meta))
    plan = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    for slug, meta in pages:
        if meta.get('noindex') or slug == '404':
            continue
        plan += f'  <url><loc>https://depozcolis.fr/{"" if slug == "index" else slug + ".html"}</loc></url>\n'
    (DIST / 'sitemap.xml').write_text(plan + '</urlset>\n', encoding='utf-8')
    (DIST / 'robots.txt').write_text('User-agent: *\nAllow: /\nSitemap: https://depozcolis.fr/sitemap.xml\n', encoding='utf-8')
    (DIST / 'CNAME').write_text('depozcolis.fr')
    (DIST / '.nojekyll').write_text('')
    print(len(pages), 'pages :', ', '.join(s for s, _ in pages))


if __name__ == '__main__':
    construire()
