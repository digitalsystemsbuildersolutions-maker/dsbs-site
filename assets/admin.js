/* DSBS — Espace interne. Authentification Supabase obligatoire.
   Defense en profondeur : le role est verifie cote client pour l'affichage,
   mais la vraie barriere reste la politique RLS cote base (migration 0003). */
(function () {
  'use strict';
  var cfg = window.DSBS_CONFIG || {};
  var auth = document.getElementById('auth');
  var app = document.getElementById('app');
  if (!auth || !app || !cfg.SUPABASE_URL) return;

  var H = { apikey: cfg.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' };
  var msg = document.getElementById('auth-msg');
  var listMsg = document.getElementById('list-msg');
  var rows = document.getElementById('rows');

  function token() { try { return sessionStorage.getItem('dsbs-admin-token'); } catch (e) { return null; } }
  function setToken(t) { try { t ? sessionStorage.setItem('dsbs-admin-token', t) : sessionStorage.removeItem('dsbs-admin-token'); } catch (e) {} }

  function api(path, opts) {
    opts = opts || {};
    var t = token();
    var headers = Object.assign({}, H, opts.headers || {});
    if (t) headers.Authorization = 'Bearer ' + t;
    return fetch(cfg.SUPABASE_URL + path, Object.assign({}, opts, { headers: headers }));
  }

  function showLogin(text) {
    auth.hidden = false; app.hidden = true;
    if (text) msg.textContent = text;
  }

  function showApp(email) {
    auth.hidden = true; app.hidden = false;
    document.getElementById('who').textContent = 'Connecté : ' + email;
    load();
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  function load() {
    listMsg.textContent = 'Chargement…';
    api('/rest/v1/diagnostic_submissions?select=reference,manager_name,whatsapp,status,created_at,business_profiles(name,city),diagnostic_results(score)&order=created_at.desc&limit=100')
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (data) {
        rows.innerHTML = data.length ? data.map(function (d) {
          var b = (d.business_profiles && d.business_profiles[0]) || {};
          var sc = (d.diagnostic_results && d.diagnostic_results[0]) || {};
          return '<li class="row"><div><span class="tag">' + esc(d.reference) + '</span>'
            + '<h2 style="font-size:1.05rem;margin:6px 0 2px">' + esc(b.name || 'Sans nom') + '</h2>'
            + '<p class="small">' + esc(b.city || '') + ' · ' + esc(d.manager_name || '') + ' · score ' + esc(sc.score == null ? '—' : sc.score) + '</p></div>'
            + '<a class="btn btn--ghost btn--sm" href="https://wa.me/' + esc(String(d.whatsapp || '').replace(/[^0-9]/g, '')) + '">WhatsApp</a></li>';
        }).join('') : '';
        document.getElementById('kpi-total').textContent = data.length;
        document.getElementById('kpi-new').textContent = data.filter(function (d) { return !d.status || d.status === 'nouveau'; }).length;
        listMsg.textContent = data.length ? data.length + ' demande(s).' : 'Aucune demande visible. Si vous êtes administrateur, la base est vide.';
      })
      .catch(function (e) { listMsg.textContent = 'Lecture impossible : ' + e.message; });
  }

  document.getElementById('login-form').addEventListener('submit', function (e) {
    e.preventDefault();
    msg.textContent = 'Connexion…';
    fetch(cfg.SUPABASE_URL + '/auth/v1/token?grant_type=password', {
      method: 'POST', headers: H,
      body: JSON.stringify({ email: e.target.email.value.trim(), password: e.target.password.value })
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok) { msg.textContent = 'Identifiants refusés.'; return; }
        setToken(res.j.access_token);
        return api('/rest/v1/rpc/is_admin', { method: 'POST', body: '{}' })
          .then(function (r) { return r.json(); })
          .then(function (isAdmin) {
            if (isAdmin !== true) { setToken(null); showLogin('Ce compte existe mais n’est pas administrateur. Accès refusé.'); return; }
            showApp(res.j.user && res.j.user.email ? res.j.user.email : '');
          });
      })
      .catch(function () { msg.textContent = 'Connexion impossible. Vérifiez le réseau.'; });
  });

  document.getElementById('logout').addEventListener('click', function () { setToken(null); showLogin('Déconnecté.'); });
  document.getElementById('q').addEventListener('input', function (e) {
    var v = e.target.value.toLowerCase();
    [].forEach.call(rows.querySelectorAll('li'), function (li) {
      li.hidden = v && li.textContent.toLowerCase().indexOf(v) === -1;
    });
  });

  if (!token()) { showLogin(); return; }
  api('/rest/v1/rpc/is_admin', { method: 'POST', body: '{}' })
    .then(function (r) { return r.json(); })
    .then(function (a) { a === true ? showApp('session active') : (setToken(null), showLogin()); })
    .catch(function () { showLogin(); });
})();
