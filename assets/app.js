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
