/* Depoz : script du site (menu, liste d'attente, offre fondateur, invitation). Aucune dépendance. */
(function () {
  'use strict';
  var doc = document, racine = doc.documentElement;
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || doc).querySelectorAll(s)); }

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
      if (e.key === 'Escape' && doc.body.classList.contains('menu-ouvert')) { burger.click(); burger.focus(); }
    });
    // Un lien du menu mobile (même une ancre de la page) referme le menu.
    $$('#menu a').forEach(function (a) {
      a.addEventListener('click', function () { if (doc.body.classList.contains('menu-ouvert')) burger.click(); });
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
    var majColis = function () {
      var p = $('[name=profil]:checked', form);
      if (blocColis) blocColis.hidden = !!p && p.value !== 'vendeur';
    };
    $$('[name=profil]', form).forEach(function (r) { r.addEventListener('change', majColis); });
    majColis();
    // Erreur reliée au champ fautif (lecteurs d'écran) et effacée dès qu'on corrige.
    if (!erreur.id) erreur.id = (form.id || 'f' + Math.random().toString(36).slice(2, 7)) + '-erreur';
    var signaler = function (champ, texte) {
      erreur.textContent = texte;
      champ.setAttribute('aria-invalid', 'true');
      champ.setAttribute('aria-describedby', erreur.id);
      champ.focus();
    };
    [email, cp].forEach(function (champ) {
      champ.addEventListener('input', function () {
        if (champ.getAttribute('aria-invalid')) { champ.removeAttribute('aria-invalid'); erreur.textContent = ''; }
      });
    });
    email.addEventListener('blur', function () {
      var v = email.value.trim();
      if (v && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v)) { erreur.textContent = 'Vérifie ton adresse e-mail.'; email.setAttribute('aria-invalid', 'true'); email.setAttribute('aria-describedby', erreur.id); }
    });
    cp.addEventListener('input', function () { cp.value = cp.value.replace(/\D/g, '').slice(0, 5); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      erreur.textContent = '';
      var mail = email.value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(mail)) { signaler(email, 'Vérifie ton adresse e-mail.'); return; }
      if (!/^\d{5}$/.test(cp.value)) { signaler(cp, 'Le code postal fait 5 chiffres.'); return; }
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
          $('.js-voisins', ok).textContent = n > 1 ? 'Déjà ' + n + ' inscrits dans le ' + cp.value + '. Plus il y a d’inscrits près de chez toi, plus on ouvre vite.' : 'Plus il y a d’inscrits près de chez toi, plus on ouvre vite.';
          var chien = form.closest('.etiquette') && $('.etiquette-chien', form.closest('.etiquette'));
          if (chien) chien.src = '/img/mascotte/chien-bravo.svg';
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
        bloc.classList.toggle('fondateur-une', n === 1);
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

  /* ---------- Simulateur de prix (page Tarifs) ---------- */
  $$('[data-simu]').forEach(function (simu) {
    var ticket = simu.closest('.ticket');
    var n = 4, MAX = 10;
    var q = function (a) { return $('[' + a + ']', ticket); };
    var eur = function (v) { return v.toFixed(2).replace('.', ',') + '\u00a0€'; };
    var ord = function (i) { return i + '<sup>e</sup>'; };
    var moins = q('data-simu-moins'), plus = q('data-simu-plus'), loin = q('data-simu-loin');
    function maj() {
      var extra = Math.max(0, n - 2), estLoin = loin.checked;
      var total = 3.49 + extra * 0.5 + (estLoin ? 1 : 0);
      q('data-simu-n').textContent = n;
      q('data-simu-titre').textContent = 'Ton passage\u00a0: ' + n + ' colis';
      q('data-simu-detail').innerHTML = extra === 0 ? 'à partir du 3<sup>e</sup> colis'
        : (extra === 1 ? '3<sup>e</sup> colis, 0,50\u00a0€' : extra === 2 ? '3<sup>e</sup> et 4<sup>e</sup> colis, 2 × 0,50\u00a0€' : ord(3) + ' au ' + ord(n) + ' colis, ' + extra + ' × 0,50\u00a0€');
      q('data-simu-plusv').textContent = extra ? '+ ' + eur(extra * 0.5) : '0,00\u00a0€';
      q('data-simu-loind').textContent = estLoin ? 'relais à plus de 1,5\u00a0km' : 'relais à 1,5\u00a0km ou moins';
      q('data-simu-loinv').textContent = estLoin ? '+ 1,00\u00a0€' : '0,00\u00a0€';
      var t = q('data-simu-total');
      if (t.textContent !== eur(total)) { t.textContent = eur(total); t.classList.remove('reimprime'); void t.offsetWidth; t.classList.add('reimprime'); }
      moins.disabled = n <= 1; plus.disabled = n >= MAX;
    }
    moins.addEventListener('click', function () { if (n > 1) { n--; maj(); } });
    plus.addEventListener('click', function () { if (n < MAX) { n++; maj(); } });
    loin.addEventListener('change', maj);
    simu.hidden = false;
    maj();
  });

  /* ---------- Bande des transporteurs : défilement continu ---------- */
  var defile = $('.defile');
  var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (defile && !calme) {
    var piste = $('.defile-piste', defile), liste = $('.defile-liste', defile);
    var modele = liste.innerHTML;
    defile.classList.add('defile-pret');
    // Une liste au moins aussi large que l'écran, puis une copie identique pour boucler sans trou.
    var garde = 0;
    while (liste.offsetWidth < window.innerWidth * 1.2 && garde++ < 6) liste.insertAdjacentHTML('beforeend', modele);
    $$('li', liste).forEach(function (li, i) { if (i >= 7) li.setAttribute('aria-hidden', 'true'); });
    var copie = liste.cloneNode(true);
    copie.setAttribute('aria-hidden', 'true');
    piste.appendChild(copie);
    // WCAG 2.2.2 : tout mouvement continu doit pouvoir être arrêté.
    var pause = doc.createElement('button');
    pause.type = 'button'; pause.className = 'defile-pause'; pause.textContent = 'Mettre en pause';
    pause.setAttribute('aria-pressed', 'false');
    pause.addEventListener('click', function () {
      var arret = defile.classList.toggle('en-pause');
      pause.textContent = arret ? 'Reprendre le défilement' : 'Mettre en pause';
      pause.setAttribute('aria-pressed', arret ? 'true' : 'false');
    });
    defile.appendChild(pause);
  }
})();
