/* Depoz : script du site (menu, liste d'attente, scènes 3D). Aucune dépendance. */
(function () {
  'use strict';
  var doc = document, racine = doc.documentElement;
  var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || doc).querySelectorAll(s)); }
  function borne(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function part(p, a, b) { return borne((p - a) / (b - a), 0, 1); }
  function doux(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  /* ---------- En-tête et menu ---------- */
  var entete = $('.entete'), burger = $('.burger');
  if (entete) {
    var surDefilement = function () { entete.classList.toggle('colle', window.scrollY > 8); };
    surDefilement();
    window.addEventListener('scroll', surDefilement, { passive: true });
  }
  if (burger) {
    burger.addEventListener('click', function () {
      var ouvert = doc.body.classList.toggle('menu-ouvert');
      burger.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
      burger.setAttribute('aria-label', ouvert ? 'Fermer le menu' : 'Ouvrir le menu');
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && doc.body.classList.contains('menu-ouvert')) burger.click();
    });
  }

  /* ---------- Liste d'attente ---------- */
  var SUPABASE = 'https://sxapedtdgbqxurbfisjx.supabase.co';
  var API = SUPABASE + '/functions/v1/inscription';
  /* Clé publique Supabase (anon / publishable), la seule qui a le droit d'être ici.
     Tant qu'elle est vide, le site ne fait aucun appel RPC : le bloc fondateur dit « 50 places »
     et la page d'invitation reste générique. Ne jamais mettre de clé secrète (service_role). */
  var CLE_PUBLIQUE = 'sb_publishable_ZKZidTxjiqgyRcyUK7hoog_x8Nbq2SE';
  function rpc(nom, corps) {
    if (!CLE_PUBLIQUE || !window.fetch) return Promise.reject(new Error('rpc indisponible'));
    var appel = fetch(SUPABASE + '/rest/v1/rpc/' + nom, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': CLE_PUBLIQUE, 'Authorization': 'Bearer ' + CLE_PUBLIQUE },
      body: JSON.stringify(corps || {})
    }).then(function (r) { if (!r.ok) throw new Error('rpc ' + r.status); return r.json(); });
    var delai = new Promise(function (_, non) { setTimeout(function () { non(new Error('rpc trop long')); }, 6000); });
    return Promise.race([appel, delai]);
  }
  var source = (function () {
    var src = '';
    try {
      src = new URLSearchParams(location.search).get('src') || sessionStorage.getItem('depoz-src') || '';
      if (src) sessionStorage.setItem('depoz-src', src);
    } catch (e) {}
    var page = (location.pathname.replace(/^\/|\.html$|\/$/g, '') || 'accueil').slice(0, 18);
    return ((src ? src.replace(/[^a-z0-9_-]/gi, '').slice(0, 16) : 'site') + ':' + page).slice(0, 40);
  })();

  $$('.js-liste').forEach(function (form) {
    var email = $('[name=email]', form), cp = $('[name=cp]', form), erreur = $('.etiquette-erreur', form);
    var bouton = $('button[type=submit]', form), blocColis = $('.js-colis', form);
    var libelle = bouton.textContent;
    $$('[name=profil]', form).forEach(function (r) {
      r.addEventListener('change', function () { if (blocColis) blocColis.hidden = r.value !== 'vendeur' && r.checked; });
    });
    cp.addEventListener('input', function () { cp.value = cp.value.replace(/\D/g, '').slice(0, 5); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      erreur.textContent = '';
      var mail = email.value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(mail)) { erreur.textContent = 'Vérifie ton adresse e-mail.'; email.focus(); return; }
      if (!/^\d{5}$/.test(cp.value)) { erreur.textContent = 'Le code postal fait 5 chiffres.'; cp.focus(); return; }
      var profil = ($('[name=profil]:checked', form) || {}).value || 'vendeur';
      var colis = profil === 'depozeur' ? 'depozeur' : (($('[name=colis]:checked', form) || {}).value || '');
      bouton.disabled = true; bouton.textContent = 'Envoi…';
      fetch(API, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: mail, code_postal: cp.value, colis: colis, variante: '3,49', source: form.getAttribute('data-source') || source, site: $('[name=site]', form).value })
      }).then(function (r) { return r.json().then(function (j) { if (!r.ok || j.error) throw new Error(j.error || 'Erreur'); return j; }); })
        .then(function (j) {
          var ok = $('.etiquette-ok', form.parentNode), n = +j.voisins || 0;
          $('.js-ou', ok).textContent = cp.value;
          $('.js-voisins', ok).textContent = n > 1 ? 'Vous êtes déjà ' + n + ' inscrits dans le ' + cp.value + '. Plus il y a d’inscrits près de chez toi, plus on ouvre vite.' : 'Plus il y a d’inscrits près de chez toi, plus on ouvre vite.';
          form.hidden = true; ok.hidden = false; ok.setAttribute('tabindex', '-1'); ok.focus({ preventScroll: true });
        })
        .catch(function (err) {
          erreur.textContent = /invalide/i.test(err.message) ? err.message + '.' : 'L’envoi n’a pas marché. Réessaie dans un instant, ou écris-nous à contact@depozcolis.fr.';
          bouton.disabled = false; bouton.textContent = libelle;
        });
    });
  });
  $$('.js-partager').forEach(function (b) {
    b.addEventListener('click', function () {
      var donnees = { title: 'Depoz', text: 'Un Depozeur passe chez toi et dépose tes colis Vinted au relais.', url: 'https://depozcolis.fr/lancement.html' };
      if (navigator.share) { navigator.share(donnees).catch(function () {}); return; }
      (navigator.clipboard ? navigator.clipboard.writeText(donnees.url) : Promise.reject()).then(function () { b.textContent = 'Lien copié'; }, function () { location.href = 'mailto:?subject=Depoz&body=' + encodeURIComponent(donnees.text + ' ' + donnees.url); });
    });
  });

  /* ---------- Offre fondateur : compteur de places ---------- */
  var fondateurs = $$('[data-fondateur]');
  if (fondateurs.length) {
    rpc('places_fondateur').then(function (j) {
      var n = j && j.restantes;
      if (typeof n !== 'number' || n !== Math.floor(n) || n < 0 || n > 50) return;
      fondateurs.forEach(function (bloc) {
        if (n === 0) {
          $$('[data-si="ouvert"]', bloc).forEach(function (e) { e.hidden = true; });
          $$('[data-si="complet"]', bloc).forEach(function (e) { e.hidden = false; });
          return;
        }
        var avant = $('.js-places-avant', bloc), nombre = $('.js-places-n', bloc), apres = $('.js-places-apres', bloc);
        if (!avant || !nombre || !apres) return;
        avant.textContent = n === 1 ? 'Plus qu’' : 'Plus que'; avant.hidden = false;
        nombre.textContent = n === 1 ? 'une' : String(n);
        apres.textContent = n === 1 ? 'place' : 'places';
      });
    }).catch(function () {});
  }

  /* ---------- Page d'invitation d'un partenaire (/i/?c=CODE) ---------- */
  var invitation = $('.invitation');
  if (invitation) {
    var codeInvit = '';
    try { codeInvit = (new URLSearchParams(location.search).get('c') || '').trim().toUpperCase(); } catch (e) {}
    if (!/^[A-Z0-9]{3,12}$/.test(codeInvit)) codeInvit = '';
    var formInvit = $('.js-liste', invitation);
    var finAttente = function () { racine.classList.remove('invit-attente'); };
    if (codeInvit) {
      /* Le code suit l'inscription même si le serveur ne répond pas. */
      if (formInvit) formInvit.setAttribute('data-source', codeInvit);
      rpc('partenaire_public', { p_code: codeInvit }).then(function (nom) {
        if (nom === null && formInvit) formInvit.removeAttribute('data-source');
        nom = typeof nom === 'string' ? nom.replace(/\s+/g, ' ').trim().slice(0, 40) : '';
        if (!nom) return;
        /* Tout ce qui vient du serveur passe par textContent. */
        $('.js-invit-titre', invitation).textContent = nom + ' t’invite sur Depoz.';
        var chapo = $('.js-invit-chapo', invitation), fort = doc.createElement('strong');
        fort.textContent = codeInvit;
        chapo.textContent = '1 € offert sur ton premier passage avec le code ';
        chapo.appendChild(fort); chapo.appendChild(doc.createTextNode('.'));
        $('.js-invit-code', invitation).textContent = codeInvit;
        $$('[data-si="invite"]', invitation).forEach(function (e) { e.hidden = false; });
        $$('[data-si="generique"]', invitation).forEach(function (e) { e.hidden = true; });
        doc.title = nom + ' t’invite sur Depoz';
      }).catch(function () {}).then(finAttente);
    } else finAttente();
    $$('.js-copier', invitation).forEach(function (b) {
      var libelleCopie = b.textContent, retour = $('.js-copie-retour', invitation);
      b.addEventListener('click', function () {
        var cible = $('.js-invit-code', invitation), texte = cible.textContent;
        var fait = function () {
          b.textContent = 'Code copié'; if (retour) retour.textContent = 'Code ' + texte + ' copié.';
          setTimeout(function () { b.textContent = libelleCopie; if (retour) retour.textContent = ''; }, 2400);
        };
        var secours = function () {
          var sel = window.getSelection(), plage = doc.createRange(), ok = false;
          plage.selectNodeContents(cible); sel.removeAllRanges(); sel.addRange(plage);
          try { ok = doc.execCommand('copy'); } catch (e) {}
          if (ok) { sel.removeAllRanges(); fait(); }
          else if (retour) retour.textContent = 'Le code est sélectionné\u00a0: copie-le avec ton clavier.';
        };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texte).then(fait, secours);
        else secours();
      });
    });
  }

  /* ---------- 3D : fabrique de boîtes ---------- */
  function el(cls, parent) { var d = doc.createElement('div'); d.className = cls; if (parent) parent.appendChild(d); return d; }
  function boite(parent, o) {
    var b = el('boite ' + (o.cls || ''), parent), f = {};
    b.style.width = o.w + 'px'; b.style.height = o.d + 'px';
    function face(nom, l, t, w, h, tr) {
      var e = el('face f-' + nom, b);
      e.style.cssText = 'left:' + l + 'px;top:' + t + 'px;width:' + w + 'px;height:' + h + 'px;transform:' + tr;
      f[nom] = e;
    }
    var z = 'translateZ(' + o.h + 'px) ';
    face('haut', 0, 0, o.w, o.d, 'translateZ(' + o.h + 'px)');
    face('sud', 0, o.d, o.w, o.h, z + 'rotateX(-90deg)');
    face('est', o.w, o.d, o.d, o.h, z + 'rotateZ(-90deg) rotateX(-90deg)');
    face('ouest', 0, 0, o.d, o.h, z + 'rotateZ(90deg) rotateX(-90deg)');
    face('nord', o.w, 0, o.w, o.h, z + 'rotateZ(180deg) rotateX(-90deg)');
    b.faces = f; b.dim = o;
    pose(b, o.x || 0, o.y || 0, o.z || 0, 0);
    return b;
  }
  function pose(b, x, y, z, angle, echelle) {
    var o = b.dim;
    b.style.transform = 'translate3d(' + x + 'px,' + y + 'px,' + z + 'px) translate(' + o.w / 2 + 'px,' + o.d / 2 + 'px) rotateZ(' + (angle || 0) + 'deg) scale3d(' + (echelle == null ? 1 : echelle) + ',' + (echelle == null ? 1 : echelle) + ',' + (echelle == null ? 1 : echelle) + ') translate(' + -o.w / 2 + 'px,' + -o.d / 2 + 'px)';
  }
  function colis(parent, w, d, h) {
    var c = boite(parent, { w: w, d: d, h: h, cls: 'colis' });
    el('scotch', c.faces.haut); el('bordereau', c.faces.haut); el('marque', c.faces.haut);
    el('scotch', c.faces.sud); el('scotch', c.faces.nord);
    return c;
  }

  /* ---------- 3D : colis de l'ouverture ---------- */
  var vitrine = $('.vitrine');
  if (vitrine) {
    var cam = el('cam', vitrine), monde = el('monde', cam);
    var ombre = el('ombre', monde); ombre.style.cssText = 'left:-230px;top:-190px;width:460px;height:380px';
    var gros = colis(monde, 270, 200, 170);
    var cibleX = 0, cibleY = 0, vx = 0, vy = 0, t0 = performance.now();
    var dessiner = function (t) {
      var s = borne(vitrine.clientWidth / 620, 0.5, 1.05), k = (t - t0) / 1000;
      vx += (cibleX - vx) * 0.06; vy += (cibleY - vy) * 0.06;
      var flotte = calme ? 0 : Math.sin(k * 1.1) * 9, tourne = calme ? 0 : Math.sin(k * 0.45) * 9;
      monde.style.transform = 'scale(' + s + ') rotateX(' + (60 - vy * 7) + 'deg) rotateZ(' + (-36 + tourne + vx * 16) + 'deg)';
      pose(gros, -135, -100, 26 + flotte, 0);
      ombre.style.opacity = 0.9 - flotte / 60;
      if (!calme) requestAnimationFrame(dessiner);
    };
    requestAnimationFrame(dessiner);
    if (!calme) window.addEventListener('pointermove', function (e) {
      cibleX = e.clientX / window.innerWidth - 0.5; cibleY = e.clientY / window.innerHeight - 0.5;
    }, { passive: true });
  }


  /* ---------- 3D : petites scènes d'illustration ---------- */
  $$('.scene3d').forEach(function (zone) {
    var cam = el('cam', zone), m = el('monde', cam), type = zone.getAttribute('data-scene');
    var sol = el('sol-carre', m);
    if (type === 'entree') {
      sol.style.cssText = 'left:-300px;top:-200px;width:600px;height:400px';
      var mur = boite(m, { x: -260, y: -200, w: 520, d: 26, h: 300, cls: 'mur' });
      var porte = el('porte', mur.faces.sud); porte.style.left = '58%'; porte.style.width = '24%';
      el('numero', mur.faces.sud);
      var o = el('ombre', m); o.style.cssText = 'left:-230px;top:-150px;width:330px;height:250px';
      var a = colis(m, 150, 110, 96); pose(a, -200, -150, 0, -6);
      var b = colis(m, 112, 84, 70); pose(b, -180, -138, 96, 9);
      var c = colis(m, 96, 70, 62); pose(c, -20, -120, 0, 14);
      var d = colis(m, 70, 54, 46); pose(d, -150, -40, 0, -18);
    } else if (type === 'consigne') {
      sol.style.cssText = 'left:-260px;top:-180px;width:520px;height:380px';
      var cons = boite(m, { x: -210, y: -170, w: 320, d: 96, h: 270, cls: 'consigne' });
      var g = el('casiers', cons.faces.sud), bat;
      for (var i = 0; i < 12; i++) { var cc = doc.createElement('i'); if (i === 6) { cc.className = 'cible'; bat = el('battant', cc); } g.appendChild(cc); }
      bat.style.transform = 'rotateY(-110deg)';
      var t2 = el('temoin', cons.faces.sud); t2.style.cssText = 'left:46.5%;top:2.5%;width:7%;aspect-ratio:1;opacity:1;box-shadow:0 0 18px 6px rgba(198,243,107,.5)';
      var o2 = el('ombre', m); o2.style.cssText = 'left:90px;top:-40px;width:180px;height:140px';
      var p1 = colis(m, 96, 70, 60); pose(p1, 120, -10, 0, 12);
      var p2 = colis(m, 70, 52, 44); pose(p2, 132, -2, 60, -8);
    }
    var cadrer = function () {
      var s = borne(zone.clientWidth / 640, 0.5, 1);
      m.style.transform = 'translate3d(0,' + (zone.clientHeight * 0.06) + 'px,0) scale(' + s + ') rotateX(60deg) rotateZ(-30deg)';
    };
    cadrer();
    window.addEventListener('resize', cadrer);
  });

  /* ---------- 3D : le trajet d'un colis ---------- */
  var trajet = $('.trajet');
  if (trajet) {
    var piste = $('.trajet-piste', trajet), scene = $('.trajet-scene', trajet), statut = $('.statut', trajet);
    var etapes = $$('.trajet-textes li', trajet);
    var ETATS = ['Recherche d’un Depozeur', 'Depozeur en route', 'Colis récupérés', 'Déposé'];
    var camT = el('cam', scene), mondeT = el('monde', camT);

    // La route, tracée au sol
    var NS = 'http://www.w3.org/2000/svg';
    var svg = doc.createElementNS(NS, 'svg'); svg.setAttribute('class', 'route sol'); svg.setAttribute('width', '2400'); svg.setAttribute('height', '800'); svg.setAttribute('viewBox', '-1200 -400 2400 800'); svg.style.left = '-1200px'; svg.style.top = '-400px';
    var D = 'M -1040 170 C -860 170 -700 44 -500 44 L -220 44 C -110 44 -110 130 0 130 C 110 130 120 44 230 44 L 420 44 C 600 44 700 130 1040 200';
    ['', 'axe', 'fait'].forEach(function (c) { var p = doc.createElementNS(NS, 'path'); p.setAttribute('d', D); if (c) p.setAttribute('class', c); svg.appendChild(p); });
    mondeT.appendChild(svg);
    var chemin = svg.lastChild, axe = svg.childNodes[1], longueur = axe.getTotalLength();
    function surRoute(x) { // longueur de la route à l'abscisse x (la route avance toujours vers la droite)
      var a = 0, b = longueur, i = 0;
      for (; i < 24; i++) { var m = (a + b) / 2; if (axe.getPointAtLength(m).x < x) a = m; else b = m; }
      return (a + b) / 2;
    }
    var S_PORTE = surRoute(-500), S_CASIER = surRoute(420);

    // Décor : le seuil de la maison, la consigne
    var mur = boite(mondeT, { x: -640, y: -150, w: 280, d: 28, h: 250, cls: 'mur' });
    el('porte', mur.faces.sud); el('numero', mur.faces.sud);
    boite(mondeT, { x: -570, y: -122, w: 140, d: 84, h: 16, cls: 'marche' });
    var consigne = boite(mondeT, { x: 260, y: -160, w: 320, d: 96, h: 260, cls: 'consigne' });
    var grille = el('casiers', consigne.faces.sud), battant;
    for (var i = 0; i < 12; i++) { var c = doc.createElement('i'); if (i === 5) { c.className = 'cible'; battant = el('battant', c); } grille.appendChild(c); }
    var temoin = el('temoin', consigne.faces.sud); temoin.style.cssText = 'left:46.5%;top:2.5%;width:7%;aspect-ratio:1';
    // Position du casier visé (colonne 2, rangée 2) dans le repère du sol
    var cx = 260 + 320 * (0.06 + 0.88 * (1.5 / 4)), cz = 260 * (1 - (0.08 + 0.86 * (1.5 / 3))) - 4;

    var ombreC = el('ombre', mondeT); ombreC.style.cssText = 'left:0;top:0;width:150px;height:110px';
    var caisse = boite(mondeT, { w: 120, d: 86, h: 22, cls: 'caisse' });
    var paquet = colis(mondeT, 78, 58, 48);

    function pointRoute(s) {
      var p = axe.getPointAtLength(borne(s, 0, longueur)), q = axe.getPointAtLength(borne(s + 2, 0, longueur));
      return { x: p.x, y: p.y, a: Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI };
    }
    function melange(a, b, t) { return a + (b - a) * t; }

    var etatAffiche = -1, etapeAffichee = -1;
    function rendre(p) {
      // 1. La caisse du Depozeur le long de la route
      var s;
      if (p < 0.26) s = melange(0, S_PORTE, doux(part(p, 0.05, 0.26)));
      else if (p < 0.36) s = S_PORTE;
      else if (p < 0.70) s = melange(S_PORTE, S_CASIER, doux(part(p, 0.36, 0.70)));
      else if (p < 0.90) s = S_CASIER;
      else s = melange(S_CASIER, longueur, doux(part(p, 0.90, 1)));
      var r = pointRoute(s);
      pose(caisse, r.x - 60, r.y - 43, 6, r.a);
      ombreC.style.transform = 'translate3d(' + (r.x - 75) + 'px,' + (r.y - 55) + 'px,1px)';
      chemin.style.strokeDasharray = s + ' ' + (longueur + 10);

      // 2. Le colis : sur la marche, puis dans la caisse, puis dans le casier
      var depart = { x: -500, y: -80, z: 16 }, x, y, z, angle = 0, ech = 1, opa = 1;
      if (p < 0.26) { x = depart.x; y = depart.y; z = depart.z; }
      else if (p < 0.36) { var t = doux(part(p, 0.27, 0.35)); x = melange(depart.x, r.x, t); y = melange(depart.y, r.y, t); z = melange(depart.z, 28, t) + Math.sin(t * Math.PI) * 90; angle = r.a * t; }
      else if (p < 0.72) { x = r.x; y = r.y; z = 28; angle = r.a; }
      else if (p < 0.80) { var u = doux(part(p, 0.72, 0.80)); x = melange(r.x, cx, u); y = melange(r.y, -30, u); z = melange(28, cz - 24, u) + Math.sin(u * Math.PI) * 40; angle = r.a * (1 - u); }
      else { var v = doux(part(p, 0.80, 0.87)); x = cx; y = melange(-30, -110, v); z = cz - 24; ech = melange(1, 0.72, v); opa = 1 - part(p, 0.845, 0.87); }
      pose(paquet, x - 39, y - 29, z, angle, ech);
      paquet.style.opacity = opa;

      // 3. Le casier s'ouvre, puis se referme
      var ouvre = doux(part(p, 0.66, 0.74)) - doux(part(p, 0.87, 0.93));
      battant.style.transform = 'rotateY(' + (-118 * ouvre) + 'deg)';
      var fini = part(p, 0.92, 0.95);
      temoin.style.opacity = fini;
      temoin.style.boxShadow = '0 0 ' + 26 * fini + 'px ' + 8 * fini + 'px rgba(198,243,107,' + 0.55 * fini + ')';

      // 4. La caméra suit, surtout sur petit écran
      var L = scene.clientWidth, H = scene.clientHeight, etroit = L < 760;
      var ech2 = etroit ? borne(L / 600, 0.52, 0.82) : borne(Math.min(L / 1250, H / 560), 0.55, 1.25);
      var suivi = etroit ? 0.92 : 0.5, fx = (p < 0.26 ? melange(-500, r.x, 0.35) : Math.min(r.x, 430)) * suivi - (etroit ? 0 : 60), fy = etroit ? 10 : 20;
      mondeT.style.transform = 'translate3d(0,' + (etroit ? -H * 0.12 : -H * 0.03) + 'px,0) scale(' + ech2 + ') rotateX(60deg) rotateZ(-24deg) translate3d(' + -fx + 'px,' + -fy + 'px,0)';

      // 5. Le statut et l'étape en cours
      var etat = p < 0.07 ? 0 : p < 0.33 ? 1 : p < 0.92 ? 2 : 3;
      if (etat !== etatAffiche) { etatAffiche = etat; statut.setAttribute('data-etat', etat); statut.lastChild.textContent = ETATS[etat]; }
      var etape = p < 0.14 ? 0 : p < 0.68 ? 1 : 2;
      if (etape !== etapeAffichee) { etapeAffichee = etape; etapes.forEach(function (li, n) { li.classList.toggle('actif', n === etape); }); }
    }

    if (calme) {
      racine.classList.add('sans-anim');
      rendre(0.5);
      etapes.forEach(function (li) { li.classList.add('actif'); });
    } else {
      var attendu = false;
      var calcul = function () {
        attendu = false;
        var b = piste.getBoundingClientRect(), course = b.height - window.innerHeight + (entete ? entete.offsetHeight : 0);
        rendre(borne((-b.top + (entete ? entete.offsetHeight : 0)) / course, 0, 1));
      };
      var demander = function () { if (!attendu) { attendu = true; requestAnimationFrame(calcul); } };
      window.addEventListener('scroll', demander, { passive: true });
      window.addEventListener('resize', demander);
      calcul();
    }
    window.__trajet = rendre;
  }
})();
