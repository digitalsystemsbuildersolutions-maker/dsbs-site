(function () {
  var t = document.querySelector('.nav-toggle'), n = document.querySelector('.nav-links');
  if (t && n) {
    t.addEventListener('click', function () {
      var open = n.classList.toggle('open');
      t.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  var f = document.getElementById('diag-form');
  if (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = new FormData(f);
      var msg = 'DIAGNOSTIC\nNom : ' + (d.get('nom') || '') + '\nActivite : ' + (d.get('activite') || '') +
        '\nVille : ' + (d.get('ville') || '') + '\nBesoin : ' + (d.get('besoin') || '') +
        '\nDetail : ' + (d.get('detail') || '');
      window.location.href = 'https://wa.me/22664555112?text=' + encodeURIComponent(msg);
    });
  }

  function updateBanner(reg) {
    if (document.getElementById('sw-update')) return;
    var box = document.createElement('div');
    box.id = 'sw-update';
    box.className = 'sw-update';
    box.setAttribute('role', 'status');
    box.innerHTML = '<span>Nouvelle version disponible.</span>' +
      '<button type="button" class="btn small">Recharger</button>';
    box.querySelector('button').addEventListener('click', function () {
      if (reg.waiting) reg.waiting.postMessage('SKIP_WAITING');
      window.location.reload();
    });
    document.body.appendChild(box);
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').then(function (reg) {
        if (reg.waiting && navigator.serviceWorker.controller) updateBanner(reg);
        reg.addEventListener('updatefound', function () {
          var w = reg.installing;
          if (!w) return;
          w.addEventListener('statechange', function () {
            if (w.state === 'installed' && navigator.serviceWorker.controller) updateBanner(reg);
          });
        });
      }).catch(function () {});
    });
  }
})();
