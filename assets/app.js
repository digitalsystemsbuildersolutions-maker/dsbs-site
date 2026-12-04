/* DSBS — comportements. Fichier unique, sans dependance. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Navigation mobile */
  var toggle = document.querySelector('.nav-toggle');
  var links = document.getElementById('nav');
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      links.style.display = open ? 'flex' : '';
      links.style.position = open ? 'absolute' : '';
      links.style.top = open ? '68px' : '';
      links.style.left = '0';
      links.style.right = '0';
      links.style.flexDirection = open ? 'column' : '';
      links.style.background = open ? 'rgba(7,13,11,.98)' : '';
      links.style.padding = open ? '18px 22px 24px' : '';
      links.style.borderBottom = open ? '1px solid #1b2a25' : '';
      links.style.gap = open ? '18px' : '';
      links.style.zIndex = '59';
    });
  }

  /* Apparition au defilement */
  var items = document.querySelectorAll('.reveal');
  if (items.length && !reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach(function (el, i) {
      el.style.setProperty('--d', (i % 4) * 70 + 'ms');
      io.observe(el);
    });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  /* Bouton WhatsApp flottant */
  var wa = document.querySelector('.wa-float');
  if (wa) {
    var onScroll = function () {
      wa.classList.toggle('is-visible', window.scrollY > 520);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* Formulaire : compose un message WhatsApp, aucun serveur */
  var form = document.getElementById('devis');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = new FormData(form);
      var msg = 'Demande depuis le site\n'
        + 'Nom : ' + (d.get('nom') || '') + '\n'
        + 'Activite : ' + (d.get('activite') || '') + '\n'
        + 'Ville : ' + (d.get('ville') || '') + '\n'
        + 'Besoin : ' + (d.get('besoin') || '') + '\n'
        + 'Detail : ' + (d.get('detail') || '');
      window.location.href = 'https://wa.me/22664555112?text=' + encodeURIComponent(msg);
    });
  }

  /* Service worker */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();

/* --- Diagnostic digital : parcours en cinq etapes --- */
(function () {
  var form = document.getElementById('diag-form');
  if (!form) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var steps = [].slice.call(form.querySelectorAll('.step'));
  var progress = [].slice.call(document.querySelectorAll('#diag-progress li'));
  var errorBox = document.getElementById('diag-error');
  var current = 0;

  function show(i) {
    current = Math.max(0, Math.min(steps.length - 1, i));
    steps.forEach(function (s, k) { s.setAttribute('data-active', k === current ? 'true' : 'false'); });
    progress.forEach(function (li, k) {
      li.setAttribute('data-state', k < current ? 'done' : (k === current ? 'current' : 'todo'));
    });
    var first = steps[current].querySelector('input, select, textarea, button');
    if (first) first.focus({ preventScroll: true });
    steps[current].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  function fail(msg, el) {
    errorBox.textContent = msg;
    errorBox.hidden = false;
    if (el) el.focus({ preventScroll: false });
    return false;
  }

  function validateStep(i) {
    var s = steps[i];
    var required = [].slice.call(s.querySelectorAll('[required]'));
    for (var k = 0; k < required.length; k++) {
      var el = required[k];
      if (el.type === 'checkbox') {
        if (!el.checked) return fail('Merci de cocher la case : ' + (el.closest('label') ? el.closest('label').textContent.trim().replace(/\s*\*$/, '') : 'consentement') + '.', el);
      } else if (!el.value.trim()) {
        return fail('Le champ « ' + (el.labels && el.labels[0] ? el.labels[0].textContent.replace(/\s*\*$/, '') : el.name) + ' » est obligatoire.', el);
      }
    }
    if (i === 1) {
      var site = form.site.value.trim();
      if (site && !/^(https?:\/\/)?[\w-]+(\.[\w-]+)+/.test(site)) return fail('Le site Internet doit ressembler à une adresse web.', form.site);
    }
    if (i === 4) {
      var tel = form.whatsapp.value.replace(/[\s().-]/g, '');
      if (!/^\+?[0-9]{8,15}$/.test(tel)) return fail('Le numéro WhatsApp doit contenir entre 8 et 15 chiffres, avec l\'indicatif si possible.', form.whatsapp);
    }
    errorBox.hidden = true;
    return true;
  }

  form.addEventListener('click', function (e) {
    var next = e.target.closest('[data-next]');
    var prev = e.target.closest('[data-prev]');
    if (next && validateStep(current)) show(current + 1);
    if (prev) show(current - 1);
  });

  function checkedValues(name) {
    return [].slice.call(form.querySelectorAll('input[name="' + name + '"]:checked')).map(function (i) { return i.value; });
  }

  function score() {
    var v = function (n) { return (form[n] && form[n].value ? form[n].value.trim() : ''); };
    var has = function (n) { return v(n) ? 1 : 0; };
    var needs = checkedValues('besoins');
    var presence = Math.min(30, has('site') * 12 + (has('facebook') + has('instagram') + has('tiktok') + has('youtube')) * 3 + (form.whatsappBusiness && form.whatsappBusiness.checked ? 6 : 0));
    var structure = has('quartier') * 5 + has('annee') * 5 + has('taille') * 5 + (v('secteur') ? 5 : 0);
    var clarte = has('objectif') * 10 + has('fonctionnalites') * 10 + has('delai') * 5 + has('budget') * 5;
    var suivi = has('email') * 8 + (v('canal') ? 4 : 0) + needs.length * 1 + 5;
    suivi = Math.min(20, suivi);
    return {
      total: Math.round(presence + structure + clarte + suivi),
      bars: [['Présence en ligne', presence, 30], ['Organisation', structure, 20], ['Clarté du projet', clarte, 30], ['Suivi', suivi, 20]],
      needs: needs
    };
  }

  var MAP = {
    site: ['Site Internet', 'services.html', 'Un site clair, rapide, lisible sur téléphone.'],
    android: ['Application Android', 'tech-ai.html', 'Une application installable, sans passer par un navigateur.'],
    gestion: ['Application de gestion', 'tech-ai.html', 'Commandes, stocks, clients : sortir des cahiers et des tableurs.'],
    automatisation: ['Automatisation', 'ia-automatisation.html', 'Confirmer, relancer, trier sans intervention manuelle.'],
    ia: ['Intelligence artificielle', 'ia-automatisation.html', 'Un agent qui répond aux questions courantes.'],
    social: ['Réseaux sociaux', 'services.html', 'Publier régulièrement avec un calendrier tenu.'],
    visuels: ['Création de visuels', 'services.html', 'Affiches et visuels aux bonnes dimensions.'],
    video: ['Production vidéo', 'services.html', 'Présenter l\'activité en images.'],
    cyber: ['Cybersécurité', 'services.html', 'Protéger les comptes et les données clients.'],
    communication: ['Communication digitale', 'services.html', 'Un message cohérent sur tous les canaux.'],
    identite: ['Identité visuelle', 'services.html', 'Couleurs, typographie, logo cohérents.'],
    autre: ['Besoin spécifique', 'contact.html', 'À préciser ensemble.']
  };

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    for (var i = 0; i < steps.length; i++) { if (!validateStep(i)) { show(i); return; } }
    var s = score();
    var needs = s.needs.length ? s.needs : ['autre'];
    var localId = 'DSBS-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();

    function renderResult(ref, saved) {
      document.getElementById('res-id').textContent = 'Demande ' + ref + ' · ' + form.nomEntreprise.value.trim() + ' · ' + form.ville.value.trim();
      document.getElementById('res-score').textContent = s.total;
      document.getElementById('res-bars').innerHTML = s.bars.map(function (b) {
        var pct = Math.round((b[1] / b[2]) * 100);
        return '<li><span>' + b[0] + '</span><span class="track"><span class="fill" style="width:' + pct + '%"></span></span><span>' + b[1] + '/' + b[2] + '</span></li>';
      }).join('');
      document.getElementById('res-priorites').innerHTML = needs.slice(0, 3).map(function (n) {
        var m = MAP[n] || MAP.autre;
        return '<li><span class="tag">Priorité</span><div><strong>' + m[0] + '</strong><p>' + m[2] + '</p></div></li>';
      }).join('');
      document.getElementById('res-services').innerHTML = needs.slice(0, 3).map(function (n) {
        var m = MAP[n] || MAP.autre;
        return '<li><a href="' + m[1] + '">' + m[0] + '</a><p>Voir ce que DSBS propose pour ce besoin.</p></li>';
      }).join('');
      var txt = 'Bonjour DSBS, voici mon diagnostic ' + ref + '.\n'
        + 'Entreprise : ' + form.nomEntreprise.value.trim() + ' (' + form.secteur.value + ', ' + form.ville.value.trim() + ')\n'
        + 'Responsable : ' + form.responsable.value.trim() + '\n'
        + 'Score de maturité : ' + s.total + '/100\n'
        + 'Besoins : ' + needs.map(function (n) { return (MAP[n] || MAP.autre)[0]; }).join(', ') + '\n'
        + 'Problème : ' + form.probleme.value.trim() + '\n'
        + 'Objectif : ' + (form.objectif.value.trim() || 'non précisé') + '\n'
        + 'Délai : ' + (form.delai.value || 'non précisé') + ' · Budget : ' + (form.budget.value || 'à discuter') + '\n'
        + 'Contact : ' + form.contact.value.trim() + ' · ' + form.whatsapp.value.trim();
      document.getElementById('res-wa').href = 'https://wa.me/22664555112?text=' + encodeURIComponent(txt);
      var note = document.getElementById('res-save');
      if (note) {
        note.hidden = false;
        note.textContent = saved
          ? 'Demande enregistrée. Référence ' + ref + '. DSBS vous répond sous 24 heures ouvrées.'
          : "Enregistrement indisponible pour le moment. Votre demande n'a pas été transmise : envoyez-la sur WhatsApp ci-dessous.";
      }
      form.hidden = true;
      var res = document.getElementById('diag-result');
      res.hidden = false;
      res.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      try { sessionStorage.removeItem('dsbs-diag-draft'); } catch (err) {}
    }

    var val = function (n) { return form[n] && form[n].value ? form[n].value.trim() : ''; };
    var payload = {
      business_name: val('nomEntreprise'), sector: val('secteur'), city: val('ville'),
      district: val('quartier'), founded_year: val('annee'), size: val('taille'),
      manager_name: val('responsable'), contact_name: val('contact'),
      whatsapp: val('whatsapp'), email: val('email'), preferred_channel: val('canal'),
      website: val('site'),
      socials: { facebook: val('facebook'), instagram: val('instagram'), tiktok: val('tiktok'), youtube: val('youtube'), autres: val('autresPlateformes') },
      whatsapp_business: !!(form.whatsappBusiness && form.whatsappBusiness.checked),
      problem: val('probleme'), goal: val('objectif'), difficulties: val('difficultes'),
      features: val('fonctionnalites'), deadline: val('delai'), budget: val('budget'),
      free_note: val('libre'), needs: needs, score: s.total,
      breakdown: { presence: s.bars[0][1], organisation: s.bars[1][1], clarte: s.bars[2][1], suivi: s.bars[3][1] },
      priorities: needs.slice(0, 3),
      consent_processing: true,
      consent_accuracy: !!(form.exactitude && form.exactitude.checked)
    };

    var cfg = window.DSBS_CONFIG || {};
    if (cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.fetch) {
      fetch(cfg.SUPABASE_URL + '/rest/v1/rpc/submit_diagnostic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: cfg.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + cfg.SUPABASE_ANON_KEY },
        body: JSON.stringify({ payload: payload })
      }).then(function (r) {
        if (!r.ok) throw new Error('http ' + r.status);
        return r.json();
      }).then(function (ref) {
        renderResult(String(ref).replace(/^"|"$/g, ''), true);
      }).catch(function () { renderResult(localId, false); });
    } else {
      renderResult(localId, false);
    }
  });

  /* Brouillon de session : evite de tout ressaisir si la connexion coupe. */
  try {
    var draft = sessionStorage.getItem('dsbs-diag-draft');
    if (draft) {
      var d = JSON.parse(draft);
      Object.keys(d).forEach(function (k) { if (form[k] && typeof d[k] === 'string') form[k].value = d[k]; });
    }
    form.addEventListener('input', function () {
      var out = {};
      ['nomEntreprise', 'responsable', 'secteur', 'ville', 'quartier', 'annee', 'taille', 'probleme', 'objectif', 'delai', 'budget'].forEach(function (k) {
        if (form[k]) out[k] = form[k].value;
      });
      try { sessionStorage.setItem('dsbs-diag-draft', JSON.stringify(out)); } catch (err) {}
    });
  } catch (err) {}
})();
