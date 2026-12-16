/* Branchement à la base Supabase (même projet que le Sanctuaire des brumes, tables wa_*) */
var SUPABASE_URL = "https://ikktqqzltnqdiepkyiio.supabase.co"; /* vide = mode démo (données dans ce navigateur) */
var SUPABASE_ANON_KEY = "sb_publishable_ve7u8DzYEI-I2nhDfCal0Q_VwX1Pbz-"; /* clé publique « publishable » */

/* ---------- mode démo : même logique que la base, stockée dans ce navigateur ----------
   Ouvrez l'écran, un téléphone et la régie dans plusieurs onglets du même navigateur : ils se synchronisent. */
var DEMO = !SUPABASE_URL;
var DEMO_PIN = '1612';
function demoCharger() {
  var d; try { d = JSON.parse(localStorage.getItem('wa_demo')); } catch (e) {}
  if (!d) { d = { g: { phase: 'accueil', round: 0, roundEnd: 0, pausedLeft: null, script: 'brief', ligne: -1, v: 0 }, equipes: [] };
    }
  for (var i = d.equipes.length + 1; i <= 8; i++) d.equipes.push({ id: i, nom: '', joueurs: [], inscrite: false, res: {}, fin: null, ajust: 0 });
  return d;
}
function demoSauver(d) { try { localStorage.setItem('wa_demo', JSON.stringify(d)); } catch (e) {} }
function demoEtat(d) { return JSON.parse(JSON.stringify({ now: Date.now(), g: d.g, equipes: d.equipes })); }
var DEMO_API = {
  wa_etat: function (d) { return d; },
  wa_inscrire: function (d, a) { var t = d.equipes[a.p_id - 1]; t.nom = String(a.p_nom || '').slice(0, 40); t.joueurs = a.p_joueurs.filter(function (j) { return j.n; }); t.inscrite = true; return d; },
  wa_resultat: function (d, a) { var t = d.equipes[a.p_id - 1], o = t.res[a.p_table]; if (!o || a.p_gouttes > o.gouttes) t.res[a.p_table] = { gouttes: a.p_gouttes, score: a.p_score, max: a.p_max, par: 'equipe' }; return d; },
  wa_finale: function (d, a) { var t = d.equipes[a.p_id - 1]; if (!t.fin) t.fin = { rep: a.p_rep, justes: a.p_justes }; return d; },
  wa_pin: function (d, a) { return a.p_pin === DEMO_PIN; },
  wa_staff: function (d, a) {
    if (a.p_pin !== DEMO_PIN) throw new Error('Code animateur incorrect');
    var g = d.g, x = a.p_a || {}, now = Date.now();
    switch (a.p_action) {
      case 'phase': g.phase = x.phase; if (x.script) { g.script = x.script; g.ligne = -1; } break;
      case 'manche': g.round = x.round; g.roundEnd = now + 900000; g.pausedLeft = null; g.phase = 'jeu'; break;
      case 'temps': if (g.pausedLeft != null) g.pausedLeft = Math.max(0, g.pausedLeft + x.ms); else g.roundEnd = Math.max(now, g.roundEnd) + x.ms; break;
      case 'pause': if (g.pausedLeft == null) g.pausedLeft = Math.max(0, g.roundEnd - now); break;
      case 'reprise': if (g.pausedLeft != null) { g.roundEnd = now + g.pausedLeft; g.pausedLeft = null; } break;
      case 'ligne': g.ligne = x.ligne; if (x.script) g.script = x.script; break;
      case 'resultat': d.equipes[x.equipe - 1].res[x.table] = { gouttes: x.gouttes, score: x.score, max: x.max, par: 'anim' }; break;
      case 'ajuster': d.equipes[x.equipe - 1].ajust += x.delta; break;
      case 'reset': localStorage.removeItem('wa_demo'); return demoCharger();
    }
    g.v++; return d;
  }
};
var PARAMS = Object.fromEntries(new URLSearchParams(location.search));
/* ?reset=1 : vide la mémoire de ce téléphone (équipe choisie, appel, progression) */
function viderAppareil() { try { Object.keys(localStorage).filter(function (k) { return k.indexOf('wa_') === 0 && k !== 'wa_demo' && k !== 'wa_pin'; }).forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {} }
if (PARAMS.reset) { viderAppareil(); try { history.replaceState(null, '', location.pathname); } catch (e) {} }
/* Adresse officielle du jeu : utilisée dans tous les QR codes, où que la page soit ouverte */
var URL_APP = "https://jeu.pomelolab.fr/";
(function () {
'use strict';
var E = C.epreuves, NB = 7, TEST = 8; // l'équipe 8 est l'équipe test : hors écran géant, classement et défi
var VUE = PARAMS.v || 'equipe';
var S = null, OFFSET = 0, SIG = '';
var $app = document.getElementById('app');
if (DEMO) { var bd = document.createElement('div'); bd.textContent = 'Démo (ce navigateur seulement) · code animateur 1612'; document.body.style.paddingTop = '20px'; bd.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:20;background:#ee3f81;color:#fff;font:700 11px Mulish,sans-serif;letter-spacing:1px;text-align:center;padding:4px'; document.body.appendChild(bd); }

/* ============================== outils ============================== */
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
var RPC = {
  api_etat: function () { return ['wa_etat', {}]; },
  api_inscrire: function (id, nom, j) { return ['wa_inscrire', { p_id: id, p_nom: nom, p_joueurs: j }]; },
  api_resultat: function (id, t, r) { return ['wa_resultat', { p_id: id, p_table: t, p_gouttes: r.gouttes, p_score: r.score, p_max: r.max }]; },
  api_finale: function (id, rep, justes) { return ['wa_finale', { p_id: id, p_rep: rep, p_justes: justes }]; },
  api_pin: function (pin) { return ['wa_pin', { p_pin: String(pin) }]; },
  api_staff: function (pin, action, a) { return ['wa_staff', { p_pin: String(pin), p_action: action, p_a: a || {} }]; }
};
function entetes() { // les nouvelles clés sb_publishable_ ne vont que dans « apikey », les anciennes (JWT) aussi en Bearer
  var h = { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY };
  if (/^eyJ/.test(SUPABASE_ANON_KEY)) h.Authorization = 'Bearer ' + SUPABASE_ANON_KEY;
  return h;
}
function api(fn) {
  var c = RPC[fn].apply(null, [].slice.call(arguments, 1));
  if (DEMO) return new Promise(function (ok, ko) {
    setTimeout(function () {
      try { var d = demoCharger(), r = DEMO_API[c[0]](d, c[1]); if (typeof r === 'boolean') return ok(r); demoSauver(r); ok(demoEtat(r)); } catch (e) { ko(e); }
    }, 120);
  });
  return fetch(SUPABASE_URL + '/rest/v1/rpc/' + c[0], {
    method: 'POST', cache: 'no-store',
    headers: entetes(),
    body: JSON.stringify(c[1])
  }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error((j && j.message) || ('Erreur ' + r.status)); return j; }); });
}
function ls(k, v) {
  try {
    if (arguments.length === 1) { var s = localStorage.getItem('wa_' + k); return s ? JSON.parse(s) : null; }
    if (v == null) localStorage.removeItem('wa_' + k); else localStorage.setItem('wa_' + k, JSON.stringify(v));
  } catch (e) { return null; }
}
function maintenant() { return Date.now() + OFFSET; }
var CHRONO = null; // fin du chrono de l'épreuve en cours (téléphone d'équipe), lancé par « Démarrer »
function restant() { if (CHRONO) return Math.max(0, CHRONO - maintenant()); if (!S) return 0; var g = S.g; if (g.pausedLeft != null) return g.pausedLeft; return Math.max(0, g.roundEnd - maintenant()); }
function mmss(ms) { var s = Math.ceil(ms / 1000), m = Math.floor(s / 60); s = s % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
function tablePour(eq, manche) { return ((eq - 1) + (Math.max(1, manche) - 1)) % NB + 1; }
// prochaine table d'une équipe : départ, puis +1 à chaque épreuve terminée (7 → 1)
function prochaineDe(t) { for (var k = 1; k <= NB; k++) { var n = tablePour(t.id, k); if (!t.res[n]) return n; } return null; }
function equipe(id) { return S && S.toutes.filter(function (t) { return t.id === +id; })[0]; }
function nomCourt(id) { return id === TEST ? 'Test' : 'Groupe ' + id; }
function nomEq(t) { return t && t.nom ? t.nom : 'Équipe ' + (t ? t.id : ''); }
function totalEq(t) {
  var n = t.ajust || 0;
  for (var k in t.res) n += t.res[k].gouttes || 0;
  if (t.fin && C.bonusFinale) n += C.bonusFinale * t.fin.justes.filter(Boolean).length;
  return n;
}
function gouttesDe(table, score) {
  var e = E[table];
  if (e.type === 'code') return score;
  if (e.saisie === 'ouinon') return score ? 3 : 1;
  return score >= e.bareme[1] ? 3 : score >= e.bareme[0] ? 2 : 1;
}
function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
function melange(arr, graine) { // ordre stable par graine
  var a = arr.map(function (x, i) { return i; }), s = graine * 9301 + 49297;
  for (var i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; var j = Math.floor(s / 233280 * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
var GOUTTE = 'M13 1.5C13 1.5 2 15 2 22a11 11 0 0 0 22 0C24 15 13 1.5 13 1.5z';
function goutte(plein, cls) {
  return '<svg class="' + (cls || '') + '" viewBox="0 0 26 34">' + (plein
    ? '<path d="' + GOUTTE + '" fill="var(--goutte)"/><path d="M7.5 21.5a6 6 0 0 0 3.5 6" stroke="rgba(255,255,255,.7)" stroke-width="1.6" fill="none" stroke-linecap="round"/>'
    : '<path d="' + GOUTTE + '" fill="none" stroke="var(--goutte-vide)" stroke-width="1.3" stroke-dasharray="3 2.5"/>') + '</svg>';
}
function confirmer(bt, fn) {
  if (bt.dataset.ok === '1') { bt.dataset.ok = ''; return fn(); }
  var avant = bt.innerHTML; bt.dataset.ok = '1'; bt.innerHTML = 'Sûr ? Touchez encore<span class="sep"></span>Sure? Tap again';
  setTimeout(function () { if (bt.dataset.ok === '1') { bt.dataset.ok = ''; bt.innerHTML = avant; } }, 4000);
}
function toast(t) { var d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2600); }
function erreur(e) { toast('Réseau lent, on réessaie… · Retrying…'); console.error(e); }
function qrSvg(texte) { var q = qrcode(0, 'M'); q.addData(texte); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }
function urlTable(n) { return URL_APP + (URL_APP.indexOf('?') < 0 ? '?' : '&') + 't=' + n; }
function tete() { return '<div class="tete"><img class="logo-client" src="waterair-logo.png" alt="Waterair"><img src="' + IMG.logo + '" alt="POMELO"></div>'; }
function bi(fr, en) { return '<p class="p-fr"><span class="lg fr">FR</span>' + esc(fr) + '</p><p class="p-en"><span class="lg en">EN</span>' + esc(en) + '</p>'; }
function bouton(act, fr, en, cls, attrs) { return '<button class="btn ' + (cls || '') + '" data-a="' + act + '" ' + (attrs || '') + '>' + esc(fr) + (en ? '<span class="sep"></span>' + esc(en) : '') + '</button>'; }

/* lac : coupe stylisée avec échelle de mesure, vanne et ruisseau de sortie */
function lacSvg(mode) {
  var graduations = '';
  for (var i = 0; i <= 8; i++) { var y = 150 + i * 12; graduations += '<line x1="' + (i % 2 ? 106 : 100) + '" y1="' + y + '" x2="114" y2="' + y + '" stroke="#e0f4e6" stroke-opacity=".7" stroke-width="1.2"/>' + (i % 2 ? '' : '<text x="96" y="' + (y + 3.5) + '" fill="#b9cbc4" font-size="9" text-anchor="end" font-family="Mulish">' + (4 - i / 2) + ' m</text>'); }
  return '<svg class="lac ' + (mode || '') + '" viewBox="0 0 800 420" xmlns="http://www.w3.org/2000/svg">' +
    '<defs><linearGradient id="gEau" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7bae8a" stop-opacity=".85"/><stop offset="1" stop-color="#15442d" stop-opacity=".95"/></linearGradient>' +
    '<clipPath id="cuve"><path d="M60 150 Q120 330 330 340 Q520 345 640 230 L690 150 Z"/></clipPath></defs>' +
    '<path d="M0 150 L80 70 L150 120 L230 40 L320 110 L400 60 L470 115 L560 50 L650 120 L720 80 L800 140" fill="none" stroke="#e0f4e6" stroke-opacity=".18" stroke-width="1.5"/>' +
    '<path d="M0 150 L120 105 L190 135 L280 95 L360 130 L450 100 L540 132 L620 104 L700 128 L800 150" fill="none" stroke="#e0f4e6" stroke-opacity=".3" stroke-width="1.5"/>' +
    '<g clip-path="url(#cuve)"><g class="eau"><rect x="0" y="150" width="800" height="260" fill="url(#gEau)"/>' +
    '<path d="M60 150 Q90 146 120 150 T180 150 T240 150 T300 150 T360 150 T420 150 T480 150 T540 150 T600 150 T660 150 T720 150" stroke="#e0f4e6" stroke-opacity=".55" fill="none" stroke-width="1.2"/></g></g>' +
    '<path d="M40 150 Q110 345 330 352 Q530 356 650 236 L700 150" fill="none" stroke="#e0f4e6" stroke-opacity=".6" stroke-width="2"/>' +
    '<line x1="114" y1="140" x2="114" y2="260" stroke="#e0f4e6" stroke-opacity=".7" stroke-width="1.5"/>' + graduations +
    '<text x="114" y="130" fill="#f68f7c" font-size="10" text-anchor="middle" font-family="Mulish" font-weight="700" letter-spacing="1.5">ÉCHELLE</text>' +
    '<g transform="translate(672 190)"><circle class="roue" r="17" fill="none" stroke="#f68f7c" stroke-width="2.4"/>' +
    '<g class="roue"><circle r="17" fill="none" stroke="none"/><line x1="-17" y1="0" x2="17" y2="0" stroke="#f68f7c" stroke-width="2"/><line x1="0" y1="-17" x2="0" y2="17" stroke="#f68f7c" stroke-width="2"/><line x1="-12" y1="-12" x2="12" y2="12" stroke="#f68f7c" stroke-width="1.4"/><line x1="-12" y1="12" x2="12" y2="-12" stroke="#f68f7c" stroke-width="1.4"/></g>' +
    '<circle r="3" fill="#f68f7c"/></g>' +
    '<path class="ruisseau" d="M690 205 C720 240 700 290 740 320 S790 380 800 400" fill="none" stroke="#a9cdb3" stroke-width="5" stroke-linecap="round"/>' +
    '<text x="745" y="300" fill="#a9cdb3" font-size="12" font-family="Mulish" font-style="italic">Jamagne</text>' +
    '<text x="380" y="395" fill="#b9cbc4" font-size="11" text-anchor="middle" font-family="Mulish" letter-spacing="3">LAC DE GÉRARDMER</text>' +
    '</svg>';
}

/* ============================== boucle réseau ============================== */
var rendu = function () {};
function appliquer(st) {
  if (!st) return;
  S = st; OFFSET = st.now - Date.now();
  S.toutes = (st.equipes || []).filter(function (t) { return t.id <= NB || C.equipeTest; }); /* équipe test masquée sauf si C.equipeTest */ S.equipes = S.toutes.filter(function (t) { return t.id <= NB; }); // le jeu réel ne voit que les 7 équipes
  var sig = JSON.stringify([st.g, st.equipes]);
  if (sig !== SIG) { SIG = sig; rendu(true); }
}
function sonder() {
  api('api_etat').then(function (st) { try { appliquer(st); } catch (e) { console.warn(e); } }, function (e) { console.warn(e); }).then(function () {
    var st = S && (S.g.phase === 'sourciere' || S.g.phase === 'denouement');
    setTimeout(sonder, VUE === 'ecran' ? (st ? 800 : 2000) : VUE === 'staff' ? (st ? 1500 : 3000) : 4000);
  });
}
var avantFin = 1, finTemps = function () {};
setInterval(function () {
  var r = restant();
  document.querySelectorAll('[data-temps]').forEach(function (el) { el.textContent = mmss(r); el.classList.toggle('fini', r <= 0); });
  document.querySelectorAll('[data-ring]').forEach(function (el) { el.setAttribute('stroke-dasharray', (295.3 * Math.min(1, r / (C.evenement.dureeMancheMin * 60000))).toFixed(1) + ' 295.3'); });
  var actif = S && (S.g.round || CHRONO);
  if (actif && avantFin > 0 && r <= 0) finTemps();
  avantFin = actif ? r : 1;
  tic();
}, 500);
var tic = function () {};

/* ============================== VUE ÉQUIPE ============================== */
function vueEquipe() {
  var ID = ls('eq');
  var ecran = 'hub', tableOuverte = null, forceTable = false;
  var P = {}; // progression locale de l'épreuve en cours

  if (PARAMS.t) { tableOuverte = +PARAMS.t; ecran = 'epreuve'; try { history.replaceState(null, '', location.pathname); } catch (e) {} }
  function allerTable(n) {
    if (audio) audio.pause(); tic = function () {}; CHRONO = null;
    P = {}; tableOuverte = n; forceTable = false; ecran = ID && equipe(ID) && equipe(ID).inscrite ? 'epreuve' : ecran; rendu();
  }
  // quand le chrono tombe à zéro pendant une épreuve, on affiche le bouton « Terminer »
  finTemps = function () { if (ecran === 'epreuve' && P.enCours && E[P.table] && E[P.table].type !== 'animateur' && !document.querySelector('[data-a="finir"]')) { var z = document.createElement('div'); z.innerHTML = boutonFinTemps(); var tel = $app.querySelector('.tel'); tel.insertBefore(z, tel.querySelector('.pied')); actionsFin(); } };

  function prog(table) { return ls('p' + ID + '_' + table) || {}; }
  function setProg(table, p) { ls('p' + ID + '_' + table, p); }

  function cadre(corps, avecEq) {
    if (window.Scanner) window.Scanner.fermer();
    var t = equipe(ID), h = tete();
    if (avecEq && t) {
      var faits = 0, bar = '';
      for (var i = 1; i <= NB; i++) { var ok = !!t.res[i]; bar += '<b class="' + (ok ? 'ok' : (ecran === 'epreuve' && tableOuverte === i ? 'ici' : '')) + '"></b>'; }
      h += '<div class="ligne-eq"><div class="chip"><i></i><span>' + nomCourt(t.id) + (t.nom ? ' · ' + esc(t.nom) : '') + '</span></div><button class="scan-mini" data-a="scanner" aria-label="Scanner le QR code"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 12h8"/></svg>QR</button></div><div class="barre">' + bar + '</div>';
    }
    $app.innerHTML = '<div class="tel">' + h + corps + '<div class="pied">' + esc(C.evenement.titreFr) + ' · ' + esc(C.evenement.titreEn) + '</div></div>';
  }

  var verifie = false;
  rendu = function (distant) {
    if (S && !verifie) { // une équipe mémorisée n'est reprise que si elle est bien inscrite en base
      verifie = true;
      var m = ID && equipe(ID);
      if (ID && (!m || !m.inscrite)) { var garde = ID; viderAppareil(); ID = null; if (m) ls('appel' + garde, null); }
    }
    if (!S) { $app.innerHTML = '<div class="tel">' + tete() + '<div class="carte attente"><div class="rond"></div><div>Chargement… · Loading…</div></div></div>'; return; }
    var t = ID && equipe(ID);
    if (t && t.inscrite && S.g.phase === 'reponses' && !t.fin && ecran !== 'finale') { if (audio) audio.pause(); CHRONO = null; P.enCours = false; ecran = 'finale'; return ecranFinale(); } // réponses finales : tout le monde y bascule, épreuve finie ou non
    // écrans de jeu interactifs : on ne redessine pas à chaque sondage
    if (distant && ecran === 'epreuve' && P.enCours) return majEpreuveDistante();
    if (distant && (ecran === 'recompense' || ecran === 'revelation')) return;
    if (distant && ecran === 'hub' && window.Scanner.actif() && t && sigHub(t) === SIGHUB) return;
    if (distant && (ecran === 'inscription' || ecran === 'finale')) { if (ecran === 'finale' && t && t.fin) ecran = 'hub'; else return; }
    if (!ID || !t) return ecranChoix();
    if (!t.inscrite) return ecranInscription();
    var ph = S.g.phase;
    if (ph === 'reponses' && !t.fin && ecran !== 'epreuve') ecran = 'finale';
    if (ecran === 'finale') return ecranFinale();
    if ((ph === 'denouement' || ph === 'podium' || ph === 'fin') && ecran === 'hub') return ecranFin();
    if (ecran === 'epreuve') return ecranEpreuve();
    if (ecran === 'recompense') return ecranRecompense(tableOuverte);
    if (ecran === 'revelation') return ecranRevelation(tableOuverte);
    if (ecran === 'indices') return ecranIndices();
    if (ecran === 'regles') return ecranRegles();
    return ecranHub();
  };

  function prevus(id) { return (C.equipesPrevues && C.equipesPrevues[id - 1]) || []; }
  function ecranChoix() {
    var b = '';
    for (var i = 1; i <= NB + 1; i++) {
      var t = equipe(i); if (!t) continue; // équipe test absente tant que la mise à jour SQL n'est pas faite
      b += '<button data-a="choisir" data-i="' + i + '"' + (i === TEST ? ' class="test"' : '') + '><b>' + (i === TEST ? 'Équipe test' : 'Groupe ' + i) + '</b><small>' + (t.inscrite ? esc(t.nom || '') + ' · reprendre · resume' : esc(prevus(i).join(', '))) + '</small></button>';
    }
    cadre('<div class="eyebrow">L\'enquête · <em>The investigation</em></div><h1>' + esc(C.evenement.titreFr) + '</h1><div class="h1en">' + esc(C.evenement.titreEn) + '</div>' +
      '<div class="carte bloc">' + bi('Choisissez votre groupe.', 'Choose your group.') + '</div>' +
      '<div class="grille-eq liste">' + b + '</div>');
    actions({});
  }

  function ecranInscription() {
    var t = equipe(ID), cle = 'appel' + ID;
    var langue = function (n) { var l = C.languesPrevues && C.languesPrevues[n]; return l === 'en' || l === 'de' ? 'en' : 'fr'; };
    var b = ls(cle) || { nom: t.nom || '', j: prevus(ID).map(function (n) { return { n: n, l: langue(n), p: false }; }) };
    var etiquette = function (j) { return j.l === 'fr' ? 'FR' : (C.languesPrevues && C.languesPrevues[j.n] === 'de' ? 'DE' : 'EN'); };
    var presents = b.j.filter(function (j) { return j.p; }).length;
    var lignes = b.j.map(function (j, k) {
      return '<div class="appel' + (j.p ? ' ok' : '') + '"><button class="nom" data-p="' + k + '"><i>' + (j.p ? '✓' : '') + '</i>' + esc(j.n) + '</button><button class="lg-j ' + j.l + '" data-lg="' + k + '" aria-label="Langue">' + etiquette(j) + '</button></div>';
    }).join('');
    cadre('<div class="eyebrow">' + (ID === TEST ? 'Équipe test' : 'Groupe ' + ID + ' · <em>Group ' + ID + '</em>') + '</div><h1>Faites l\'appel</h1><div class="h1en">Roll call</div>' +
      '<div class="carte bloc"><div class="lab">Nom d\'équipe <em>· Team name</em></div><input class="champ" id="nom" style="margin-top:8px" maxlength="40" value="' + esc(b.nom) + '" placeholder="Les Cascades…"></div>' +
      '<div class="carte bloc"><div class="lab">Touchez chaque prénom présent <em>· Tap each player who is here</em></div>' + lignes +
      '<div class="ajout"><input class="champ" id="nouveau" maxlength="24" placeholder="+ Ajouter un joueur · Add a player"><button class="mini" data-a="ajouter">OK</button></div>' +
      '<p class="bareme">' + presents + ' présent' + (presents > 1 ? 's' : '') + ' · ' + presents + ' here</p></div>' +
      bouton('inscrire', 'Démarrer le jeu', 'Start the game') + '<button class="lien" data-a="changer">Pas le bon groupe ? · Wrong group?</button>');
    var garder = function () { b.nom = document.getElementById('nom').value; ls(cle, b); };
    document.getElementById('nom').oninput = garder;
    $app.querySelectorAll('[data-p]').forEach(function (bt) { bt.onclick = function () { garder(); var j = b.j[+bt.dataset.p]; j.p = !j.p; ls(cle, b); ecranInscription(); }; });
    $app.querySelectorAll('[data-lg]').forEach(function (bt) { bt.onclick = function () { garder(); var j = b.j[+bt.dataset.lg]; j.l = j.l === 'fr' ? 'en' : 'fr'; ls(cle, b); ecranInscription(); }; });
    actions({
      ajouter: function () { garder(); var v = document.getElementById('nouveau').value.trim(); if (!v) return; b.j.push({ n: v, l: 'fr', p: true }); ls(cle, b); ecranInscription(); },
      inscrire: function (bt) {
        garder();
        var j = b.j.filter(function (x) { return x.p; }).map(function (x) { return { n: x.n, l: x.l }; });
        if (!b.nom.trim()) return toast('Choisissez un nom d\'équipe · Pick a team name');
        if (j.length < 2) return toast('Au moins 2 joueurs présents · At least 2 players');
        bt.disabled = true;
        api('api_inscrire', ID, b.nom.trim(), j).then(function (st) { appliquer(st); ecran = tableOuverte ? 'epreuve' : 'hub'; rendu(); }, function (e) { bt.disabled = false; erreur(e); });
      }
    });
  }

  // prochaine table à jouer : départ, puis +1 à chaque épreuve terminée (7 → 1)
  var prochaine = prochaineDe;
  var SIGHUB = '';
  function sigHub(t) { return JSON.stringify([S.g.phase, t.res, t.inscrite]); }
  function ecranHub() {
    var t = equipe(ID), corps = '', n = prochaine(t), premiere = !Object.keys(t.res).length;
    CHRONO = null; SIGHUB = sigHub(t);
    if (S.g.phase === 'sourciere') corps += '<div class="carte bloc">' + bi('Écoutez la sourcière…', 'Listen to the water witch…') + '</div>';
    if (n) {
      corps += '<div class="carte bloc depart"><div class="lab">' + (premiere ? 'Placez-vous devant la <em>· Go and stand at</em>' : 'Table suivante <em>· Next table</em>') + '</div><div class="gros-num"><small>TABLE</small>' + n + '</div>' +
        bi(premiere ? 'Au signal, scannez le QR code de la table ici.' : 'Rejoignez-la, puis scannez son QR code ici.', premiere ? 'At the signal, scan the table\'s QR code here.' : 'Go there, then scan its QR code here.') +
        '<div id="viseur" class="viseur-zone"></div>' +
        '<button class="lien" data-a="ouvrir" data-t="' + n + '">Le scan ne marche pas ? · Scan not working?</button></div>';
    } else {
      corps += '<div class="carte bloc depart"><div class="lab">Bravo <em>· Well done</em></div>' + bi('Vous avez terminé les 7 épreuves ! Relisez vos indices en attendant la sourcière.', 'You have finished all 7 trials! Read your clues again while you wait for the water witch.') + '</div>';
    }
    corps += '<div class="carte bloc" style="display:flex;justify-content:space-between;align-items:center"><div class="lab">Vos gouttes <em>· Your drops</em></div><div class="total" style="font-size:30px">' + goutte(true) + totalEq(t) + '</div></div>';
    corps += '<div class="duo">' + bouton('indices', 'Indices', 'Clues', 'sec') + bouton('regles', 'Règles', 'Rules', 'sec') + '</div>';
    cadre(corps, true);
    actions({ ouvrir: function (bt) { tableOuverte = +bt.dataset.t; forceTable = false; ecran = 'epreuve'; rendu(); } });
    var v = document.getElementById('viseur'); if (v) window.Scanner.ouvrir(allerTable, v);
  }

  function ecranRegles() {
    cadre('<div class="eyebrow">Règles · <em>Rules</em></div><h1>Comment jouer</h1><div class="h1en">How to play</div>' +
      '<div class="carte bloc">' + bi('Le lac de Gérardmer baisse chaque jour. Trouvez pourquoi, et où part l\'eau ! 7 tables, 7 épreuves de 15 minutes. À chaque table, scannez le QR code ou ouvrez l\'épreuve, jouez, et gagnez des gouttes. Chaque épreuve rapporte un indice : gardez-les, ils mènent à la solution.', 'Lake Gérardmer is dropping every day. Find out why, and where the water goes! 7 tables, 7 trials of 15 minutes. At each table, scan the QR code or open the trial, play, and win drops. Each trial gives a clue: keep them, they lead to the answer.') + '</div>' +
      '<div class="carte bloc">' + bi('1 goutte : jeu commencé · 2 gouttes : moyennement réussi · 3 gouttes : réussi. Chaque épreuve a son propre barème.', '1 drop: game started · 2 drops: partly right · 3 drops: success. Each trial has its own scoring.') + '</div>' +
      bouton('hub', 'Retour', 'Back', 'sec'), true);
    actions({});
  }

  function carteIndice(table) {
    var e = E[table], i = e.indice;
    if (i.forme === 'journal') return '<div class="indice journal"><div class="nom">' + esc(i.titreFr) + '</div><div class="une">' + esc(i.uneFr) + '</div><p>' + esc(i.fr) + '</p><p class="en">' + esc(i.uneEn) + ' — ' + esc(i.en) + '</p><div class="bref">' + esc(i.brefFr) + '<div class="en">' + esc(i.brefEn) + '</div></div></div>';
    var son = i.forme === 'son' ? bouton('ecouter', '▶ Écouter', 'Listen', 'sec', 'data-f="' + esc(i.fichier) + '"') : '';
    return '<div class="carte indice ' + i.forme + '"><div class="lab">Indice · Table ' + table + ' <em>· Clue</em></div><div class="t">' + esc(i.titreFr) + ' <span style="color:var(--menthe);font-size:.75em">· ' + esc(i.titreEn) + '</span></div>' + bi(i.fr, i.en) + (i.image ? '<img class="indice-img" src="' + esc(i.image) + '" alt="">' : '') + son + '</div>';
  }

  function ecranIndices() {
    var t = equipe(ID), c = '';
    for (var k = 1; k <= NB; k++) { var pk = ls('p' + ID + '_' + k); if (t.res[k] || (pk && (pk.debut || pk.fini || pk.enCours))) c += carteIndice(k); } // indice visible dès que l'épreuve a été démarrée sur ce téléphone, même si le résultat n'est pas remonté
    cadre('<div class="eyebrow">Enquête · <em>Investigation</em></div><h1>Mes indices</h1><div class="h1en">My clues</div>' +
      (c || '<div class="carte bloc">' + bi('Pas encore d\'indice : terminez une épreuve !', 'No clue yet: finish a trial!') + '</div>') + bouton('hub', 'Retour', 'Back', 'sec'), true);
    actions({});
  }

  /* ---------------- épreuve ---------------- */
  function enteteEpreuve(table) {
    var e = E[table];
    return '<div class="eyebrow">Épreuve ' + table + ' <em>· Trial ' + table + '</em><span class="mini-temps"' + (CHRONO ? ' data-temps>' + mmss(restant()) : '>') + '</span></div><h1>' + esc(e.fr) + '</h1><div class="h1en">' + esc(e.en) + '</div>';
  }
  function ecranEpreuve() {
    var table = tableOuverte, e = E[table], t = equipe(ID);
    if (!e) { ecran = 'hub'; return rendu(); }
    P = prog(table); P.table = table;
    if (t.res[table] && !P.enCours) return ecranRecompense(table);
    var attendue = ID !== TEST ? prochaine(t) : null;
    if (false && attendue && attendue !== table && !forceTable && !P.t0) { // 16/12 : désactivé en jeu, un scan ouvre toujours la table scannée
      return cadre(enteteEpreuve(table) + '<div class="alerte">Votre table est la <b>table ' + attendue + '</b> (' + esc(E[attendue].fr) + ').<br>Your table is <b>table ' + attendue + '</b>.</div>' +
        bouton('forcer', 'Jouer quand même ici', 'Play here anyway', 'sec') + bouton('hub', 'Retour à la table ' + attendue, 'Back to table ' + attendue), true), actions({
        forcer: function () { forceTable = true; rendu(); }
      });
    }
    if (!P.t0) { // consignes données à l'oral : l'équipe lance elle-même son chrono
      CHRONO = null;
      cadre(intro(table, e) + bouton('demarrer', 'Démarrer l\'épreuve', 'Start the trial') + '<p class="bareme" style="text-align:center">Le chrono de ' + C.evenement.dureeMancheMin + ' minutes démarre au clic · The ' + C.evenement.dureeMancheMin + '-minute timer starts on tap</p>', true);
      return actions({ demarrer: function () { P = { table: table, debut: true, t0: maintenant() }; sauverP(); rendu(); } });
    }
    CHRONO = P.t0 + C.evenement.dureeMancheMin * 60000;
    ({ mimes: jeuMimes, animateur: jeuAnimateur, code: jeuCode, sonore: jeuSonore, aromes: jeuAromes })[e.type](table, e);
  }
  var MEDAILLE = '<svg viewBox="0 0 54 54" width="54" height="54" fill="none" stroke="#f68f7c" stroke-linecap="round" stroke-linejoin="round"><circle cx="27" cy="27" r="26" stroke-width="1.2"/><circle cx="27" cy="27" r="22.5" stroke-width=".6" opacity=".5"/><path d="M17 13 L27 27 L37 13" stroke-width="1.8"/><path d="M27 27 L27 33" stroke-width="1.8"/><path d="M27 35.2 c0 0 -2.2 2.6 -2.2 4 a2.2 2.2 0 0 0 4.4 0 c0 -1.4 -2.2 -4 -2.2 -4z" fill="#f68f7c" stroke="none"/></svg>';
  function anneau() {
    var tot = C.evenement.dureeMancheMin * 60000, r = CHRONO ? restant() : tot;
    return '<div class="anneau"><svg viewBox="0 0 104 104"><circle cx="52" cy="52" r="47" stroke="rgba(224,244,230,.15)" stroke-width="5" fill="none"/><circle ' + (CHRONO ? 'data-ring ' : '') + 'cx="52" cy="52" r="47" stroke="#f68f7c" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="' + (295.3 * Math.min(1, r / tot)).toFixed(1) + ' 295.3" transform="rotate(-90 52 52)"/></svg>' +
      '<div class="t"><b' + (CHRONO ? ' data-temps' : '') + '>' + mmss(r) + '</b><small>sur / of ' + C.evenement.dureeMancheMin + ':00</small></div></div>';
  }
  function carteGouttes(table, e) {
    var r = equipe(ID).res[table], g = r ? r.gouttes : (P.enCours ? 1 : 0), d = '';
    for (var i = 0; i < 3; i++) d += goutte(i < g);
    var fr = e.baremeFr.split(' · '), en = e.baremeEn.split(' · ');
    var li = fr.map(function (x, k) { var n = parseInt(x, 10) || (k + 1); return '<li class="' + (g >= n ? 'ok' : '') + '"><span>' + esc(x.replace(/^\d+ gouttes? : /, n + ' · ')) + ' <i class="en" style="font-style:normal">· ' + esc((en[k] || '').replace(/^\d+ drops? ?: /, '')) + '</i></span></li>'; }).join('');
    return '<div class="mini-gouttes">' + d + '</div><ul class="detail">' + li + '</ul>';
  }
  function intro(table, e) {
    return enteteEpreuve(table) +
      '<div class="carte voix">' + MEDAILLE + '<div><div class="qui">' + (e.animateur ? esc(e.animateur) + ' · votre animateur' : 'Consigne · Instructions') + '</div>' + bi(e.consFr, e.consEn) + '</div></div>' +
      '<div class="duo"><div class="carte"><div class="lab">Temps <em>· Time</em></div>' + anneau() + '</div><div class="carte"><div class="lab">Gouttes <em>· Drops</em></div>' + carteGouttes(table, e) + '</div></div>';
  }
  function sauverP() { setProg(P.table, P); }
  function terminer(table, score, max) {
    var g = gouttesDe(table, score);
    P.enCours = false; P.fini = { score: score, gouttes: g }; sauverP();
    var t = equipe(ID); t.res[table] = { gouttes: g, score: score, max: max }; // affichage immédiat
    ecranRecompense(table, true);
    api('api_resultat', ID, table, { gouttes: g, score: score, max: max }).then(appliquer, function (er) { erreur(er); setTimeout(function () { api('api_resultat', ID, table, { gouttes: g, score: score, max: max }).then(appliquer, erreur); }, 3000); });
  }
  function boutonFinTemps() {
    return restant() <= 0 && CHRONO ? '<div class="alerte">Temps écoulé ! · Time\'s up!</div>' + bouton('finir', 'Terminer maintenant', 'Finish now', 'vert') : '';
  }
  function majEpreuveDistante() {
    var e = E[P.table];
    if (e && e.type === 'animateur') { var t = equipe(ID); if (t.res[P.table]) { P.enCours = false; sauverP(); ecranRecompense(P.table, true); } }
  }

  function ecranRecompense(table, anim) {
    var e = E[table], t = equipe(ID), r = t.res[table], g = r ? r.gouttes : 1, d = '';
    CHRONO = null; P.enCours = false; ecran = 'recompense';
    for (var i = 0; i < 3; i++) d += goutte(i < g, anim ? 'pop' : '').replace('class="pop"', 'class="pop" style="animation-delay:' + (i * .25) + 's"');
    var titre = g === 3 ? ['Bravo !', 'Well done!'] : g === 2 ? ['Bien joué !', 'Nice work!'] : ['Merci d\'avoir joué !', 'Thanks for playing!'];
    cadre(enteteEpreuve(table) + '<div class="carte bloc recomp"><h1>' + titre[0] + '</h1><div class="h1en">' + titre[1] + '</div><div class="gouttes">' + d + '</div>' +
      '<div class="lab">' + g + ' goutte' + (g > 1 ? 's' : '') + ' <em>· ' + g + ' drop' + (g > 1 ? 's' : '') + '</em>' + (r && r.max ? ' · ' + r.score + '/' + r.max : '') + '</div></div>' +
      '<div class="carte engag"><div class="lab">Engagement Waterair <em>· Waterair commitment</em></div><div style="margin-top:8px">' + bi(e.engagementFr, e.engagementEn) + '</div></div>' +
      bouton('reveler', 'Fin de l\'épreuve, révélez-moi l\'indice', 'Reveal the clue'), true);
    actions({ reveler: function () { ecranRevelation(table); } });
  }
  function ecranRevelation(table) {
    ecran = 'revelation';
    var n = prochaine(equipe(ID));
    cadre('<div class="eyebrow">Épreuve ' + table + ' <em>· Trial ' + table + '</em></div><h1>Votre indice</h1><div class="h1en">Your clue</div>' +
      '<div class="revele">' + carteIndice(table) + '</div><p class="note-ok">Indice rangé dans « Indices » · Clue saved in “Clues”</p>' +
      bouton('hub', n ? 'Prochaine épreuve' : 'Terminé', n ? 'Next trial' : 'Done'), true);
    actions({});
  }

  /* ---- mimes ---- */
  function jeuMimes(table, e) {
    var t = equipe(ID), joueurs = t.joueurs.length ? t.joueurs : [{ n: 'Joueur', l: 'fr' }];
    if (!P.mots) { var dep = (ID - 1) % C.mimes.length; P.mots = []; for (var k = 0; k < 5; k++) P.mots.push((dep + k) % C.mimes.length); P.i = 0; P.ok = 0; P.essais = 0; P.etape = 'appel'; }
    P.enCours = P.etape !== 'intro'; sauverP();
    var j = joueurs[P.i % joueurs.length], m = C.mimes[P.mots[P.i]], corps = '';
    var lj = (j.l === 'en' && C.languesPrevues && C.languesPrevues[j.n] === 'de') ? 'de' : j.l;
    if (P.etape === 'intro') {
      corps = intro(table, e) + bouton('go', 'Commencer', 'Start') + '<button class="lien" data-a="indices">Mes indices · My clues</button>';
    } else if (P.etape === 'appel') {
      corps = enteteEpreuve(table) + '<p class="bareme">Mime ' + (P.i + 1) + '/5 · ' + P.ok + ' trouvé' + (P.ok > 1 ? 's' : '') + '</p>' +
        '<div class="carte-mot" id="cm"><div class="in"><div class="face av"><div class="appel">' + esc(j.n) + ({ en: ', your turn!', de: ', du bist dran!' }[lj] || ', à toi !') + '</div>' +
        '<p class="bareme" style="margin-top:14px">' + ({ en: 'Tap to see your word. 10 seconds, then it disappears. Don\'t show it to the others!', de: 'Tippe, um dein Wort zu sehen. 10 Sekunden, dann verschwindet es. Zeig es den anderen nicht!' }[lj] || 'Touche pour voir ton mot. 10 secondes, puis il disparaît. Ne le montre pas aux autres !') + '</p></div>' +
        '<div class="face ar">' + window.picto(m.picto) + '<b>' + esc(lj === 'de' ? (m.de || m.en) : lj === 'en' ? m.en : m.fr) + '</b><div class="compte"><i id="cpt"></i></div></div></div></div>' + boutonFinTemps();
    } else if (P.etape === 'devine') {
      corps = enteteEpreuve(table) + '<p class="bareme">Mime ' + (P.i + 1) + '/5 · ' + esc(j.n) + ' mime · is acting</p>' +
        '<div class="carte bloc">' + bi('Mimez ! Les autres devinent et écrivent leur réponse.', 'Act it out! The others guess and type their answer.') +
        '<input class="champ" id="rep" style="margin-top:14px" placeholder="Votre réponse · Your answer" autocomplete="off">' +
        '<p class="bareme">Essai ' + (P.essais + 1) + '/3 · Try ' + (P.essais + 1) + '/3</p></div>' +
        bouton('valider', 'Valider', 'Submit') + '<button class="lien" data-a="passer">Passer · Skip</button>' + boutonFinTemps();
    } else if (P.etape === 'info') {
      corps = enteteEpreuve(table) + '<div class="carte bloc recomp"><h1 style="font-size:26px">' + (P.dernier ? 'Trouvé !' : 'Raté…') + '</h1><div class="h1en">' + (P.dernier ? 'Got it!' : 'Missed…') + '</div>' +
        window.picto(m.picto, 'picto petit') + '<p class="p-fr" style="margin-top:12px"><b>' + esc(m.fr) + '</b></p><p class="p-en" style="margin-top:2px"><b>' + esc(m.en) + '</b></p></div>' +
        '<div class="carte engag"><div class="lab">L\'eau en chiffres <em>· Water facts</em></div><div style="margin-top:8px">' + bi(m.infoFr, m.infoEn) + '</div></div>' +
        (P.i < 4 ? bouton('suivant', 'Mime suivant', 'Next mime') : bouton('fin', 'Voir le résultat', 'See the result'));
    }
    cadre(corps, true);
    var cm = document.getElementById('cm');
    if (cm) cm.onclick = function () {
      if (cm.classList.contains('ret')) return;
      cm.classList.add('ret'); var t0 = Date.now(), bar = document.getElementById('cpt');
      var it = setInterval(function () { var f = 1 - (Date.now() - t0) / 10000; bar.style.width = Math.max(0, f * 100) + '%'; if (f <= 0) { clearInterval(it); P.etape = 'devine'; P.essais = 0; sauverP(); rendu(); } }, 100);
    };
    var rep = document.getElementById('rep'); if (rep) { rep.focus(); rep.onkeydown = function (ev) { if (ev.key === 'Enter') verifier(); }; }
    function verifier() {
      var v = norm(rep.value); if (!v) return;
      var ok = m.ok.some(function (k) { return (' ' + v + ' ').indexOf(' ' + norm(k)) >= 0 || v.indexOf(norm(k)) >= 0; }) || v === norm(m.fr) || v === norm(m.en);
      if (ok) { P.ok++; P.dernier = true; P.etape = 'info'; }
      else { P.essais++; if (P.essais >= 3) { P.dernier = false; P.etape = 'info'; } else { toast('Non… essai ' + (P.essais + 1) + '/3 · Try again'); rep.value = ''; sauverP(); return rendu(); } }
      sauverP(); rendu();
    }
    actions({
      go: function () { P.etape = 'appel'; P.enCours = true; sauverP(); rendu(); },
      valider: verifier,
      passer: function () { P.dernier = false; P.etape = 'info'; sauverP(); rendu(); },
      suivant: function () { P.i++; P.essais = 0; P.etape = 'appel'; sauverP(); rendu(); },
      fin: function () { terminer(table, P.ok, 5); },
      finir: function () { terminer(table, P.ok, 5); }
    });
  }

  /* ---- table animée (Servan, Eva, Perrine) ---- */
  function jeuAnimateur(table, e) {
    if (equipe(ID).res[table]) { P.enCours = false; sauverP(); return ecranRecompense(table, true); }
    P.enCours = true; sauverP();
    cadre(intro(table, e) + '<div class="carte attente"><div class="rond"></div><div><p class="p-fr">' + esc(e.animateur) + ' saisit votre résultat sur son téléphone. Votre récompense s\'affichera ici.</p><p class="p-en">' + esc(e.animateur) + ' enters your result on their phone. Your reward will appear here.</p></div></div>' +
      bouton('actu', '↻ Actualiser', 'Refresh', 'sec') + '<button class="lien" data-a="hub">Retour · Back</button>', true);
    actions({ actu: function () { api('api_etat').then(function (st) { appliquer(st); majEpreuveDistante(); }, erreur); } });
  }

  /* ---- code du puzzle ---- */
  function jeuCode(table, e) {
    if (P.essais == null) { P.essais = 0; P.meilleur = 0; P.hist = []; }
    P.enCours = P.essais > 0; sauverP();
    var hist = P.hist.map(function (h) { return '<p class="p-fr">' + esc(h.c) + ' → ' + h.bien + '/' + e.code.length + ' bien placés · in the right place</p>'; }).join('');
    cadre(intro(table, e) + '<div class="carte bloc"><div class="lab">Code <em>· Code</em> · ' + e.code.length + ' chiffres / digits</div>' +
      '<input class="champ" id="code" inputmode="numeric" maxlength="' + e.code.length + '" style="margin-top:10px;font-size:26px;letter-spacing:4px;text-align:center;font-family:var(--titre)" autocomplete="off">' +
      '<p class="bareme">Essai ' + (P.essais + 1) + '/' + e.essais + ' · Try ' + (P.essais + 1) + '/' + e.essais + '</p>' + hist + '</div>' + bouton('valider', 'Valider', 'Submit') + boutonFinTemps(), true);
    function fin() { var moitie = Math.ceil(e.code.length / 2); terminer(table, P.meilleur === e.code.length ? 3 : P.meilleur >= moitie ? 2 : 1, 0); }
    actions({
      valider: function () {
        var v = document.getElementById('code').value.replace(/\D/g, '');
        if (v.length !== e.code.length) return toast(e.code.length + ' chiffres · digits');
        var bien = 0; for (var i = 0; i < v.length; i++) if (v[i] === e.code[i]) bien++;
        P.essais++; P.meilleur = Math.max(P.meilleur, bien); P.hist.push({ c: v, bien: bien }); sauverP();
        if (bien === e.code.length || P.essais >= e.essais) return fin();
        toast(bien + ' bien placé(s) · right place'); rendu();
      },
      finir: fin
    });
  }

  /* ---- quiz sonore ---- */
  function chargerSon(f, url) { return Promise.resolve(url || ('sons/' + f + '.mp3?v=1216b')); }
  var audio = null;
  /* quiz sonore en un seul fichier audio : les 4 choix s'affichent pendant les silences de réponse (pistes[i].t, en secondes) */
  function jeuSonoreUnique(table, e) {
    if (!P.rep) { P.rep = []; P.ok = 0; }
    P.enCours = true; sauverP();
    var fen = e.voteSec || 10, etatAff = null, a = audio;
    function phase(ct) { for (var i = 0; i < e.pistes.length; i++) { var t = e.pistes[i].t; if (ct >= t && ct < t + fen) return { vote: i }; } var n = e.pistes.filter(function (p) { return ct >= p.t + fen; }).length; return { ecoute: n }; }
    function fermerVotes(ct) { e.pistes.forEach(function (p, i) { if (P.rep[i] === undefined && ct >= p.t + fen) { P.rep[i] = P.choix != null && P.choixI === i ? P.choix : null; if (P.rep[i] === p.bonne) P.ok++; P.choix = null; } }); sauverP(); }
    function dessiner(ph) {
      var corps = enteteEpreuve(table), dern = -1;
      for (var k = e.pistes.length - 1; k >= 0; k--) if (P.rep[k] !== undefined) { dern = k; break; }
      if (ph.vote != null) {
        var p = e.pistes[ph.vote], ordre = melange(p.fr, ph.vote + 3);
        corps += '<p class="bareme">Son ' + (ph.vote + 1) + '/' + e.pistes.length + ' · ' + P.ok + ' bonne' + (P.ok > 1 ? 's' : '') + ' réponse' + (P.ok > 1 ? 's' : '') + '</p>' +
          '<div class="carte bloc"><div class="lab">Votez ! <b data-vote></b> <em>· Vote!</em></div><div class="progression"><i id="prog"></i></div>' +
          '<div class="choix">' + ordre.map(function (k) { return '<button data-c="' + k + '" class="' + (P.choixI === ph.vote && P.choix === k ? 'on' : '') + '">' + esc(p.fr[k]) + '<small>' + esc(p.en[k]) + '</small></button>'; }).join('') + '</div></div>';
      } else {
        var n = ph.ecoute;
        corps += '<p class="bareme">' + (n < e.pistes.length ? 'Son ' + (n + 1) + '/' + e.pistes.length : 'Fin du quiz') + ' · ' + P.ok + ' bonne' + (P.ok > 1 ? 's' : '') + ' réponse' + (P.ok > 1 ? 's' : '') + '</p>' +
          '<div class="carte bloc attente"><div class="rond"></div><div>' + bi('Écoutez bien… les choix apparaîtront juste après.', 'Listen carefully… the choices will appear right after.') + '</div></div>';
        if (dern >= 0) { var q = e.pistes[dern], j = P.rep[dern] === q.bonne;
          corps += '<div class="carte engag"><div class="lab">Son ' + (dern + 1) + ' · ' + (j ? 'bonne réponse ! <em>· right!</em>' : 'raté… <em>· missed…</em>') + '</div><p class="p-fr" style="margin-top:8px"><b>' + esc(q.fr[q.bonne]) + '</b> · <span class="en">' + esc(q.en[q.bonne]) + '</span></p>' + bi(q.explFr, q.explEn) + '</div>'; }
      }
      if (!a || a.paused) corps += bouton('lecture', a && a.currentTime > 0 ? '▶ Reprendre l\'écoute' : '▶ Lancer l\'écoute', a && a.currentTime > 0 ? 'Resume' : 'Play');
      corps += boutonFinTemps();
      cadre(corps, true);
      $app.querySelectorAll('.choix button').forEach(function (b) { b.onclick = function () { P.choix = +b.dataset.c; P.choixI = ph.vote; sauverP(); $app.querySelectorAll('.choix button').forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
      actions({ lecture: lancer, finir: fin });
    }
    function fin() { if (audio) audio.pause(); tic = function () {}; fermerVotes(1e9); terminer(table, P.ok, e.pistes.length); }
    function lancer() {
      if (!a) { a = audio = new Audio('sons/' + e.audioUnique + '.mp3'); a.preload = 'auto'; if (P.pos) { var reprise = P.pos; a.addEventListener('loadedmetadata', function () { a.currentTime = reprise; }, { once: true }); }
        a.onended = fin; a.onerror = function () { toast('Son non disponible : prévenez un animateur · Sound unavailable'); }; }
      a.play().then(function () { etatAff = null; }, function () { toast('Touchez « Lancer l\'écoute » · Tap “Play”'); });
    }
    tic = function () {
      if (!a || ecran !== 'epreuve') return;
      var ct = a.currentTime; P.pos = ct; fermerVotes(ct);
      var ph = phase(ct), cle = JSON.stringify([ph, a.paused]);
      if (cle !== etatAff) { etatAff = cle; dessiner(ph); }
      if (ph.vote != null) { var t0 = e.pistes[ph.vote].t, r = Math.max(0, t0 + fen - ct), v = document.querySelector('[data-vote]'), pr = document.getElementById('prog');
        if (v) v.textContent = Math.ceil(r) + ' s'; if (pr) pr.style.width = (100 * (1 - r / fen)) + '%'; }
    };
    if (P.pos == null) lancer(); // le clic « Démarrer » vient d'avoir lieu : la lecture est autorisée
    dessiner(phase(P.pos || 0));
  }
  function jeuSonore(table, e) {
    if (e.audioUnique && e.pistes.every(function (p) { return p.t != null; })) return jeuSonoreUnique(table, e);
    if (P.i == null) { P.i = 0; P.ok = 0; P.etape = 'ecoute'; }
    P.enCours = P.etape !== 'intro'; sauverP();
    var p = e.pistes[P.i], ordre = melange(p.fr, P.i + 3), corps;
    if (P.etape === 'intro') corps = intro(table, e) + bouton('go', 'Commencer', 'Start') + '<button class="lien" data-a="indices">Mes indices · My clues</button>';
    else if (P.etape === 'ecoute') {
      corps = enteteEpreuve(table) + '<p class="bareme">Son ' + (P.i + 1) + '/10 · ' + P.ok + ' bonne' + (P.ok > 1 ? 's' : '') + ' réponse' + (P.ok > 1 ? 's' : '') + '</p>' +
        '<div class="carte bloc"><div class="lab" id="etat">Chargement du son… <em>· Loading…</em></div><div class="progression"><i id="prog"></i></div>' +
        '<div class="choix">' + ordre.map(function (k) { return '<button data-c="' + k + '">' + esc(p.fr[k]) + '<small>' + esc(p.en[k]) + '</small></button>'; }).join('') + '</div></div>' +
        bouton('valider', 'Valider', 'Submit', '', 'disabled') + '<button class="lien" data-a="rejouer">Réécouter · Play again</button>' + boutonFinTemps();
    } else {
      var juste = P.dernier;
      corps = enteteEpreuve(table) + '<div class="carte bloc recomp"><h1 style="font-size:26px">' + (juste ? 'Bonne réponse !' : 'Raté…') + '</h1><div class="h1en">' + (juste ? 'Right!' : 'Missed…') + '</div>' +
        '<p class="p-fr" style="margin-top:12px"><b>' + esc(p.fr[p.bonne]) + '</b> · <span class="en">' + esc(p.en[p.bonne]) + '</span></p></div>' +
        '<div class="carte engag">' + bi(p.explFr, p.explEn) + '</div>' + (P.i < 9 ? bouton('suivant', 'Son suivant', 'Next sound') : bouton('fin', 'Voir le résultat', 'See the result'));
    }
    cadre(corps, true);
    var choisi = null, fin = 0;
    if (P.etape === 'ecoute') {
      $app.querySelectorAll('.choix button').forEach(function (b) { b.onclick = function () { if (P.verrou) return; choisi = +b.dataset.c; $app.querySelectorAll('.choix button').forEach(function (x) { x.classList.toggle('on', x === b); }); $app.querySelector('[data-a="valider"]').disabled = false; }; });
      jouer();
    }
    function jouer() {
      if (audio) { audio.pause(); audio = null; }
      var etat = document.getElementById('etat'), barre = document.getElementById('prog');
      chargerSon(p.fichier, p.url).then(function (src) {
        if (P.etape !== 'ecoute' || !document.getElementById('etat')) return;
        var t0 = Date.now(), duree = e.sonSec * 1000;
        if (src) {
          audio = new Audio(src); audio.play().catch(function () { etat.innerHTML = 'Touchez « Réécouter » <em>· Tap “Play again”</em>'; });
          audio.onerror = function () { etat.innerHTML = 'Son non disponible : demandez à l\'animateur <em>· Sound unavailable</em>'; duree = 0; fin = t0 + e.voteSec * 1000; };
          etat.innerHTML = 'Écoutez… <em>· Listen…</em>';
          audio.onended = function () { duree = Math.min(duree, Date.now() - t0); fin = t0 + duree + e.voteSec * 1000; };
        } else { etat.innerHTML = 'Son non disponible : demandez à l\'animateur <em>· Sound unavailable</em>'; duree = 0; }
        fin = t0 + duree + e.voteSec * 1000;
        tic = function () {
          if (!document.getElementById('prog') || P.etape !== 'ecoute') return;
          var n = Date.now(), f = Math.min(1, (n - t0) / Math.max(1, duree));
          barre.style.width = (f * 100) + '%';
          if (n - t0 >= duree) etat.innerHTML = 'Votez ! ' + Math.max(0, Math.ceil((fin - n) / 1000)) + ' s <em>· Vote!</em>';
          if (n >= fin) { tic = function () {}; valider(); }
        };
      });
    }
    function valider() {
      if (audio) { audio.pause(); }
      P.dernier = choisi === p.bonne; if (P.dernier) P.ok++; P.etape = 'expl'; sauverP(); tic = function () {}; rendu();
    }
    actions({
      go: function () { P.etape = 'ecoute'; P.enCours = true; sauverP(); rendu(); },
      valider: valider, rejouer: jouer,
      suivant: function () { P.i++; P.etape = 'ecoute'; sauverP(); rendu(); },
      fin: function () { terminer(table, P.ok, 10); },
      finir: function () { if (audio) audio.pause(); tic = function () {}; terminer(table, P.ok, 10); }
    });
    // précharge le son suivant
    var suiv = e.pistes[P.i + 1]; if (suiv && !suiv.url) chargerSon(suiv.fichier);
  }

  /* ---- eau aromatisée ---- */
  function jeuAromes(table, e) {
    if (!P.rep) { P.rep = [null, null, null, null, null]; }
    P.enCours = P.rep.some(function (x) { return x != null; }); sauverP();
    var html = e.cruches.map(function (c, ci) {
      var ordre = melange(c.fr, ci + 11);
      return '<div class="carte bloc"><div class="lab">Cruche ' + (ci + 1) + ' <em>· Jug ' + (ci + 1) + '</em></div><div class="choix compact" data-ci="' + ci + '">' +
        ordre.map(function (k) { return '<button data-c="' + k + '" class="' + (P.rep[ci] === k ? 'on' : '') + '">' + esc(c.fr[k]) + '<small>' + esc(c.en[k]) + '</small></button>'; }).join('') + '</div></div>';
    }).join('');
    cadre(intro(table, e) + html + bouton('valider', 'Valider', 'Submit') + boutonFinTemps(), true);
    $app.querySelectorAll('.choix button').forEach(function (b) {
      b.onclick = function () { var ci = +b.parentNode.dataset.ci; P.rep[ci] = +b.dataset.c; P.enCours = true; sauverP(); b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); };
    });
    function fin() { var ok = 0; e.cruches.forEach(function (c, i) { if (P.rep[i] === c.bonne) ok++; }); terminer(table, ok, 5); }
    actions({
      valider: function (bt) { if (P.rep.some(function (x) { return x == null; })) { toast('Il manque des cruches · Some jugs missing'); return confirmer(bt, fin); } fin(); },
      finir: fin
    });
  }

  /* ---------------- réponses finales ---------------- */
  function ecranFinale() {
    var rep = ls('fin' + ID) || [null, null, null];
    var q = C.finales.map(function (f, qi) {
      return '<div class="carte bloc"><div class="lab">Question ' + (qi + 1) + '</div><p class="p-fr" style="margin-top:6px"><b>' + esc(f.fr) + '</b></p><p class="p-en" style="margin-top:2px">' + esc(f.en) + '</p><div class="choix" data-q="' + qi + '">' +
        f.choixFr.map(function (c, k) { return '<button data-c="' + k + '" class="' + (rep[qi] === k ? 'on' : '') + '">' + esc(c) + '<small>' + esc(f.choixEn[k]) + '</small></button>'; }).join('') + '</div></div>';
    }).join('');
    cadre('<div class="eyebrow">Dernière étape · <em>Final step</em></div><h1>Résolvez l\'enquête</h1><div class="h1en">Solve the case</div>' +
      '<div class="carte bloc">' + bi('Relisez vos indices, puis répondez ensemble. Une seule réponse par équipe !', 'Read your clues again, then answer together. Only one answer per team!') + '</div>' + q +
      bouton('envoyer', 'Envoyer nos réponses', 'Send our answers') + bouton('indices', 'Mes indices', 'My clues', 'sec'), true);
    $app.querySelectorAll('.choix button').forEach(function (b) {
      b.onclick = function () { var qi = +b.parentNode.dataset.q; rep[qi] = +b.dataset.c; ls('fin' + ID, rep); b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); };
    });
    actions({
      envoyer: function (bt) {
        if (rep.some(function (x) { return x == null; })) return toast('Répondez aux 3 questions · Answer all 3');
        if (bt.dataset.ok !== '1') return confirmer(bt, function () {});
        bt.dataset.ok = ''; bt.disabled = true;
        var justes = C.finales.map(function (f, i) { return rep[i] === f.bonne; });
        api('api_finale', ID, rep, justes).then(function (st) { appliquer(st); ecran = 'hub'; rendu(); }, function (er) { bt.disabled = false; erreur(er); });
      }
    });
  }
  function ecranFin() {
    var t = equipe(ID);
    cadre('<div class="carte bloc recomp" style="margin-top:22px"><h1>Merci !</h1><div class="h1en">Thank you!</div><div class="gouttes">' + goutte(true) + '</div>' +
      '<div style="font-family:var(--titre);font-size:48px;color:var(--corail-clair)">' + totalEq(t) + '</div><div class="lab">gouttes gagnées <em>· drops won</em></div></div>' +
      '<div class="carte bloc">' + bi(t.fin ? 'Vos réponses sont envoyées. Regardez l\'écran pour le dénouement !' : 'Regardez l\'écran pour le dénouement !', t.fin ? 'Your answers are in. Watch the screen for the ending!' : 'Watch the screen for the ending!') + '</div>' +
      bouton('indices', 'Mes indices', 'My clues', 'sec'), true);
    actions({});
  }

  /* ---------------- actions communes ---------------- */
  function actions(sup) {
    var base = {
      hub: function () { P = {}; CHRONO = null; ecran = 'hub'; tableOuverte = null; tic = function () {}; if (audio) audio.pause(); rendu(); },
      indices: function () { ecran = 'indices'; rendu(); },
      regles: function () { ecran = 'regles'; rendu(); },
      choisir: function (bt) { ID = +bt.dataset.i; ls('eq', ID); rendu(); },
      changer: function () { ID = null; ls('eq', null); rendu(); },
      scanner: function () { var v = window.Scanner.actif(); if (v && v.integre) return v.el.scrollIntoView({ behavior: 'smooth', block: 'center' }); window.Scanner.ouvrir(allerTable); },
      ecouter: function (bt) { chargerSon(bt.dataset.f).then(function (s) { new Audio(s).play().catch(function () { toast('Son non disponible · Sound unavailable'); }); }); }
    };
    for (var k in sup) base[k] = sup[k];
    ACT = base; actionsFin();
  }
  var ACT = {};
  function actionsFin() { $app.querySelectorAll('[data-a]').forEach(function (el) { var f = ACT[el.dataset.a]; if (f) el.onclick = function () { f(el); }; }); }
  rendu();
}

/* ============================== VUE ÉCRAN GÉANT ============================== */
function vueEcran() {
  var dernierePhase = null;
  rendu = function () {
    if (!S) return;
    var g = S.g, ph = g.phase, h = '<div class="ecran">' + (ph === 'fin' ? '' : '<div class="haut"><img class="logo-client" src="waterair-logo.png" alt="Waterair"><img src="' + IMG.logo + '"></div>');
    if (ph === 'accueil') {
      h += '<div class="e-accueil"><div class="zone-lac" data-m="baisse">' + lacSvg('lac-baisse') + '</div><div class="carte" style="padding:2.4em 2.6em"><img class="e-logo" src="waterair-logo.png" alt="Waterair"><div class="e-titre">' + esc(C.evenement.titreFr) + '</div><div class="e-titre-en">' + esc(C.evenement.titreEn) + '</div>' +
        '<div class="e-qr"><div class="qr">' + qrSvg(URL_APP) + '</div><p><span class="fr">Un téléphone par équipe :<br> scannez pour entrer dans l\'enquête</span><br><br><span class="en">One phone per team:<br> scan to join the investigation</span></p></div>' +
        (/PROVISOIRE/.test(C.evenement.wifiReseau + C.evenement.wifiCode) ? '' : '<div class="carte e-wifi">Wifi : <b>' + esc(C.evenement.wifiReseau) + '</b> · Code : <b>' + esc(C.evenement.wifiCode) + '</b></div>') + '</div></div>';
    } else if (ph === 'equipes') {
      h += '<div style="position:absolute;top:5em;left:3em"><div class="e-titre-en"><span class="fr">Formez vos équipes</span> · Form your teams</div></div><div class="e-equipes">';
      for (var i = 1; i <= NB; i++) {
        var t = S.equipes[i - 1], noms = (C.equipesPrevues[i - 1] && C.equipesPrevues[i - 1].length) ? C.equipesPrevues[i - 1] : t.joueurs.map(function (j) { return j.n; });
        h += '<div class="carte"><div class="n">Équipe ' + i + '</div><div class="nm">' + esc(t.nom) + '</div><ul>' + noms.map(function (n, k) { return '<li class="' + (k === 0 && C.capitaineEnPremier ? 'cap' : '') + '">' + esc(n) + '</li>'; }).join('') + '</ul></div>';
      }
      h += '<div class="carte" style="display:flex;align-items:center;justify-content:center"><div class="qr" style="background:#fff;padding:.6em;border-radius:.6em;width:12em;height:12em">' + qrSvg(URL_APP) + '</div></div></div>';
    } else if (ph === 'sourciere' || ph === 'denouement') {
      var sc = C.scripts[g.script] || C.scripts.brief, l = sc.lignes[g.ligne];
      if (ph === 'denouement') {
        var trouve = S.equipes.filter(function (t) { return t.fin && t.fin.justes[0] && t.fin.justes[1]; }).length, rep = S.equipes.filter(function (t) { return t.fin; }).length;
        h += '<div class="e-accueil" style="grid-template-columns:1.25fr 1fr;bottom:14em"><div class="zone-lac" data-m="d' + (g.ligne >= 7 ? 1 : 0) + '">' + lacSvg(g.ligne >= 7 ? 'lac-ferme' : '') + '</div><div style="text-align:center"><div class="e-centre" style="position:static"><div class="gros">' + trouve + '<span style="font-size:.35em;color:var(--doux)">/' + NB + '</span></div>' +
          '<div class="e-titre-en"><span class="fr">équipes ont trouvé</span><br>teams solved it</div><p style="margin-top:1em;font-size:1.3em;color:var(--doux)">' + rep + ' réponse' + (rep > 1 ? 's' : '') + ' reçue' + (rep > 1 ? 's' : '') + '</p></div></div></div>';
      } else {
        h += '<div class="zone-lac" data-m="st" style="position:absolute;inset:6em 20em 19em;opacity:.55">' + lacSvg('lac-baisse') + '</div>';
      }
      h += '<div class="e-st"><div class="qui">La sourcière</div>' + (l ? '<div class="l">' + esc(l.parle === 'fr' ? l.en : l.fr) + '</div>' : '<div class="l attente">' + esc(sc.nom) + '</div>') + '</div>';
    } else if (ph === 'jeu') {
      var r = g.round, rot = '';
      for (var j = 1; j <= NB; j++) {
        var te = S.equipes[j - 1], tb = tablePour(j, r || 1), fait = te.res[tb];
        rot += '<div class="carte"><div class="num">' + j + '</div><div><div class="eq">' + esc(nomEq(te)) + '</div><div class="ta">→ <b>Table ' + tb + '</b> · ' + esc(E[tb].fr) + (fait ? ' <span class="ok">✓</span>' : '') + '</div></div></div>';
      }
      h += '<div class="e-jeu"><div><div class="e-temps"><div class="big" data-temps>' + (r ? mmss(restant()) : '15:00') + '</div><div><div class="e-titre-en" style="margin:0">' + (r ? '<span class="fr">Manche ' + r + '/7</span><br>Round ' + r + '/7' : '<span class="fr">Prêts ?</span><br>Ready?') + '</div>' + (g.pausedLeft != null && r ? '<p style="font-size:1.4em;color:var(--doux);margin-top:.3em">⏸ Pause</p>' : '') + '</div></div><div class="e-rot">' + rot + '</div></div>' +
        '<div class="e-classement">' + classement(false) + '</div></div>';
      if (r && restant() <= 0 && g.pausedLeft == null) h += '<div class="e-change"><div class="a">Changez de table !</div><div class="b">Switch tables!</div>' + (r < NB ? '' : '<p style="font-size:2em;margin-top:1em" class="en">Fin des épreuves · All trials done</p>') + '</div>';
    } else if (ph === 'reponses') {
      var nr = S.equipes.filter(function (t) { return t.fin; }).length;
      h += '<div class="e-centre"><div class="e-titre">Résolvez l\'enquête !</div><div class="e-titre-en">Solve the case!</div><p style="font-size:1.8em;margin-top:1.2em;line-height:1.5"><span class="fr">Par où part l\'eau ? Pourquoi ? Qu\'est-ce qui aggrave la situation ?</span><br><span class="en">Where is the water going? Why? What makes it worse?</span></p>' +
        '<div class="gros" style="margin-top:.3em">' + nr + '<span style="font-size:.35em;color:var(--doux)">/' + NB + '</span></div><div class="e-titre-en" style="margin:0"><span class="fr">réponses reçues</span> · answers in</div></div>';
    } else if (ph === 'fin') {
      h += ecranDon();
    } else if (ph === 'indices') {
      var ci = '';
      for (var k = 1; k <= NB; k++) {
        var ii = E[k].indice;
        var txtFr = ii.forme === 'journal' ? '<b>' + esc(ii.uneFr) + '.</b> ' + esc(ii.fr) : esc(ii.fr);
        var txtEn = ii.forme === 'journal' ? esc(ii.uneEn) + '. ' + esc(ii.en) : esc(ii.en);
        ci += '<div class="carte ix' + (ii.image ? ' ix-img' : '') + '"><div class="ix-n">' + k + '</div><div class="ix-t">' + esc(ii.titreFr) + ' <span>· ' + esc(ii.titreEn) + '</span></div>' +
          (ii.image ? '<img src="' + esc(ii.image) + '" alt="">' : '') + '<p class="fr">' + txtFr + '</p><p class="en">' + txtEn + '</p></div>';
      }
      h += '<div class="e-indices"><div class="ix-titre"><span class="fr">Tous les indices</span> · All the clues</div><div class="ix-grille">' + ci + '</div></div>';
    } else if (ph === 'podium') {
      h += '<div class="e-podium"><div><div class="e-titre">Classement</div><div class="e-titre-en">Final ranking</div><div class="zone-lac" data-m="pod">' + lacSvg('lac-ferme') + '</div></div><div class="e-classement">' + classement(true) + '</div></div>';
    }
    h += '</div>';
    var ancien = $app.querySelector('.zone-lac');
    $app.innerHTML = h;
    var neuf = $app.querySelector('.zone-lac');
    if (ancien && neuf && ancien.dataset.m === neuf.dataset.m) neuf.parentNode.replaceChild(ancien, neuf);
    dernierePhase = ph;
  };
  function ecranDon() {
    var d = C.don || {}, tot = S.equipes.reduce(function (s, t) { return s + totalEq(t); }, 0);
    var w = (d.euroParGoutte || 0) * tot, nb = d.pomeloPar === 'goutte' ? tot : (d.participants || 0), pm = (d.pomeloEuros || 0) * nb;
    function eur(n) { return (Math.round(n * 100) / 100).toLocaleString('fr-FR') + ' €'; }
    var l = '';
    if (w) l += '<div class="f-ligne"><span>' + tot + ' gouttes × ' + eur(d.euroParGoutte) + ' <em>· offerts par Waterair · from Waterair</em></span><b>' + eur(w) + '</b></div>';
    if (pm) l += '<div class="f-ligne"><span>+ ' + eur(d.pomeloEuros) + ' × ' + nb + ' ' + (d.pomeloPar === 'goutte' ? 'gouttes' : 'participants') + ' <em>· offerts par POMELO · from POMELO</em></span><b>' + eur(pm) + '</b></div>';
    if (w && pm) l += '<div class="f-ligne f-total"><span>Total versé · <em>Total donated</em></span><b>' + eur(w + pm) + '</b></div>';
    return '<div class="e-fin"><img class="f-logo" src="waterair-logo.png" alt="Waterair"><div class="f-gouttes">' + tot + ' ' + goutte(true) + '</div><div class="e-titre-en" style="margin:0"><span class="fr">gouttes gagnées ensemble</span> · drops won together</div>' +
      (l ? '<div class="f-don">' + l + '</div>' : '') + '<p class="f-fonds"><span class="fr">Pour ' + esc(d.fondsFr || '') + '</span><br><span class="en">For ' + esc(d.fondsEn || '') + '</span></p></div>';
  }
  function classement(final) {
    var eq = S.equipes.slice().sort(function (a, b) { return totalEq(b) - totalEq(a); }), tot = 0;
    var li = eq.map(function (t, k) { var n = totalEq(t); tot += n; return '<li><span class="r">' + (k + 1) + '</span><span>' + esc(nomEq(t)) + (final && t.fin && t.fin.justes[0] && t.fin.justes[1] ? ' <span class="en">✓</span>' : '') + '</span><span class="g">' + n + goutte(true) + '</span></li>'; }).join('');
    return '<div class="carte"><div class="lab" style="font-size:1em">Gouttes <em>· Drops</em></div><ol>' + li + '</ol><div class="sum">Total pour le défi solidaire · <span class="en">for the charity challenge</span> : <b>' + tot + '</b></div></div>';
  }
  // l'écran « changez de table » apparaît dès que le temps tombe à zéro
  var avant = 1;
  tic = function () { if (!S || S.g.phase !== 'jeu') return; var r = restant(); if ((r <= 0) !== (avant <= 0)) rendu(); avant = r; };
  rendu();
}

/* ============================== VUE ANIMATEURS ============================== */
function vueStaff() {
  var PIN = ls('pin'), onglet = ls('onglet') || 'table', maTable = ls('table') || 2, choixEq = null, valeur = 0;
  function cadre(c) { $app.innerHTML = '<div class="tel">' + tete() + c + '</div>'; }
  rendu = function (distant) {
    if (!PIN) return ecranPin();
    if (!S) return cadre('<div class="carte attente"><div class="rond"></div>Chargement…</div>');
    if (distant && document.activeElement && document.activeElement.tagName === 'INPUT') return;
    var o = '<div class="onglets">' + [['table', 'Ma table'], ['regie', 'Régie'], ['st', 'Sous-titres']].map(function (x) { return '<button data-o="' + x[0] + '" class="' + (onglet === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
    var c = onglet === 'table' ? ongletTable() : onglet === 'regie' ? ongletRegie() : ongletSt();
    cadre(o + c);
    $app.querySelectorAll('[data-o]').forEach(function (b) { b.onclick = function () { onglet = b.dataset.o; ls('onglet', onglet); rendu(); }; });
    brancher();
  };
  function ecranPin() {
    cadre('<div class="eyebrow">Animateurs</div><h1>Code animateur</h1><div class="carte bloc"><input class="champ" id="pin" inputmode="numeric" placeholder="Code"></div>' + bouton('pin', 'Entrer'));
    $app.querySelector('[data-a="pin"]').onclick = function () {
      var v = document.getElementById('pin').value;
      api('api_pin', v).then(function (ok) { if (ok) { PIN = v; ls('pin', v); rendu(); } else toast('Code incorrect'); }, erreur);
    };
  }
  function staff(action, a) { return api('api_staff', PIN, action, a || {}).then(appliquer, function (e) { toast(e.message || 'Erreur'); if (/incorrect/.test(e.message)) { PIN = null; ls('pin', null); rendu(); } }); }

  function ongletTable() {
    var e = E[maTable], r = S.g.round, attendue = null;
    for (var i = 1; i <= NB; i++) if (equipe(i) && prochaineDe(equipe(i)) === maTable) attendue = i;
    if (!attendue) for (var i2 = 1; i2 <= NB; i2++) if (tablePour(i2, r || 1) === maTable) attendue = i2;
    if (choixEq == null || choixEq.r !== r || choixEq.t !== maTable) choixEq = { id: attendue, r: r, t: maTable }, valeur = 0;
    var t = equipe(choixEq.id), deja = t.res[maTable];
    var tabs = '<div class="rang">' + [2, 5, 7, 1, 3, 4, 6].map(function (n) { return '<button class="mini ' + (n === maTable ? 'on' : '') + '" data-tb="' + n + '">Table ' + n + ' · ' + esc(E[n].animateur || (E[n].type === 'code' ? 'gouttes' : 'secours')) + '</button>'; }).join('') + '</div>';
    var eqs = '<div class="rang">' + S.toutes.map(function (x) { return '<button class="mini ' + (x.id === choixEq.id ? 'on' : '') + '" data-eq="' + x.id + '">' + (x.id === TEST ? 'Test' : x.id) + (x.res[maTable] ? ' ✓' : '') + '</button>'; }).join('') + '</div>';
    var saisie;
    if (e.saisie === 'ouinon') saisie = '<div class="duo">' + bouton('oui', 'Oui · 3 gouttes', '', 'vert') + bouton('non', 'Non · 1 goutte', '', 'sec') + '</div>';
    else saisie = '<div class="pas"><button data-a="moins">−</button><b id="val">' + valeur + '</b><button data-a="plus">+</button></div><p class="bareme" style="text-align:center">' + esc(e.saisieFr || (e.type === 'code' ? 'Gouttes (1 à 3)' : 'Bonnes réponses sur ' + (e.max || '?'))) + ' → <b id="gt">' + gouttesDe(maTable, valeur) + '</b> goutte(s)</p>' + bouton('envoyer', 'Valider le résultat');
    return tabs + '<div class="eyebrow">Table ' + maTable + ' · Manche ' + (r || '–') + '/7 <span class="mini-temps" data-temps>' + mmss(restant()) + '</span></div><h1 style="font-size:26px">' + esc(e.fr) + '</h1>' +
      '<div class="carte bloc"><div class="lab">Équipe à cette table <em>(rotation : ' + (attendue || '–') + ')</em></div>' + eqs +
      '<div style="font-family:var(--titre);font-size:24px;color:var(--corail-clair);margin-top:12px">' + nomCourt(t.id) + (t.nom ? ' · ' + esc(t.nom) : '') + '</div>' +
      (deja ? '<p class="note-ok" style="text-align:left">Déjà saisi : ' + deja.gouttes + ' goutte(s)' + (deja.max ? ' (' + deja.score + '/' + deja.max + ')' : '') + '. Une nouvelle saisie remplace.</p>' : '') + saisie + '</div>' +
      '<div class="carte bloc"><div class="lab">Résultats de la table</div><table class="tableau"><tr><th>Éq.</th><th>Nom</th><th>Score</th><th>Gouttes</th></tr>' +
      S.equipes.map(function (x) { var rr = x.res[maTable]; return '<tr><td>' + x.id + '</td><td>' + esc(x.nom) + '</td><td>' + (rr && rr.max ? rr.score + '/' + rr.max : rr ? (rr.score ? 'oui' : 'non') : '–') + '</td><td>' + (rr ? rr.gouttes : '–') + '</td></tr>'; }).join('') + '</table></div>';
  }
  function ongletRegie() {
    var g = S.g, r = g.round;
    var phases = [['accueil', 'Accueil'], ['equipes', 'Équipes'], ['sourciere:brief', 'Sourcière 14h20'], ['jeu', 'Jeu'], ['sourciere:rumeur', 'Rumeur 15h50'], ['reponses', 'Réponses finales'], ['denouement:denouement', 'Dénouement'], ['indices', 'Tous les indices'], ['podium', 'Podium'], ['fin', 'Écran de fin']];
    var b = '<div class="carte bloc"><div class="lab">Écran géant</div><div class="rang">' + phases.map(function (p) { var k = p[0].split(':'); var on = g.phase === k[0] && (!k[1] || g.script === k[1]); return '<button class="mini ' + (on ? 'on' : '') + '" data-ph="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div></div>';
    b += '<div class="carte bloc"><div class="lab">Manches · 15 min</div><div class="gros-temps" data-temps>' + mmss(restant()) + '</div><p class="bareme">Manche en cours : ' + (r || 'aucune') + (g.pausedLeft != null ? ' · en pause' : '') + '</p>' +
      '<div class="rang">' + [1, 2, 3, 4, 5, 6, 7].map(function (n) { return '<button class="mini ' + (n === r ? 'on' : '') + '" data-m="' + n + '">Lancer ' + n + '</button>'; }).join('') + '</div>' +
      '<div class="rang"><button class="mini" data-tps="-60000">−1 min</button><button class="mini" data-tps="60000">+1 min</button>' + (g.pausedLeft != null ? '<button class="mini on" data-x="reprise">▶ Reprendre</button>' : '<button class="mini" data-x="pause">⏸ Pause</button>') + '</div>' +
      (r && r < NB ? bouton('suiv', 'Lancer la manche ' + (r + 1)) : '') + '</div>';
    b += '<div class="carte bloc"><div class="lab">Équipes</div><table class="tableau"><tr><th>#</th><th>Nom</th>' + [1, 2, 3, 4, 5, 6, 7].map(function (n) { return '<th>' + n + '</th>'; }).join('') + '<th>Fin.</th><th>Σ</th><th></th></tr>' +
      S.equipes.map(function (t) {
        return '<tr><td>' + t.id + '</td><td>' + esc(t.nom || (t.inscrite ? '?' : '–')) + '</td>' + [1, 2, 3, 4, 5, 6, 7].map(function (n) { return '<td>' + (t.res[n] ? t.res[n].gouttes : '·') + '</td>'; }).join('') +
          '<td>' + (t.fin ? t.fin.justes.filter(Boolean).length + '/3' : '–') + '</td><td><b>' + totalEq(t) + '</b></td><td style="white-space:nowrap"><button class="mini" data-aj="' + t.id + '" data-d="-1">−</button> <button class="mini" data-aj="' + t.id + '" data-d="1">+</button></td></tr>';
      }).join('') + '</table><p class="bareme">−/+ : ajuster les gouttes d\'une équipe à la main.</p></div>';
    b += '<div class="carte bloc"><div class="lab">Gouttes bonus · podium</div>' + S.equipes.slice().sort(function (x, y) { return totalEq(y) - totalEq(x); }).map(function (t, k) {
        return '<div class="bonus-l"><span><b>' + (k + 1) + '.</b> ' + esc(nomEq(t)) + ' · <b>' + totalEq(t) + '</b> 💧' + (t.ajust ? ' <em>(' + (t.ajust > 0 ? '+' : '') + t.ajust + ')</em>' : '') + '</span><span><button class="mini" data-aj="' + t.id + '" data-d="-1">−1</button> <button class="mini" data-aj="' + t.id + '" data-d="1">+1</button> <button class="mini" data-aj="' + t.id + '" data-d="3">+3</button> <button class="mini" data-aj="' + t.id + '" data-d="5">+5</button></span></div>';
      }).join('') + '<p class="bareme">Le classement et l\'écran géant se mettent à jour tout de suite. Le chiffre entre parenthèses = bonus déjà donné.</p></div>';
    b += '<div class="carte bloc"><div class="lab">Liens</div><p class="bareme">Écran : ' + esc(URL_APP) + '?v=ecran<br>QR à imprimer : ' + esc(URL_APP) + '?v=qr</p>' + bouton('reset', 'Tout remettre à zéro', '', 'sec') + '<button class="lien" data-a="deco">Se déconnecter</button></div>';
    return b;
  }
  /* défilement automatique des sous-titres : ce téléphone avance les lignes au rythme de la parole */
  var AUTO = null; // { script, de, a, pause, t }
  function dureeLigne(l) { var txt = l.parle === 'fr' ? l.fr : l.en; return Math.max(2500, txt.length * 72 + 700); } // ≈ 14 caractères/s, débit de parole normal
  function arreterAuto() { if (AUTO) clearTimeout(AUTO.t); AUTO = null; }
  function planifier() {
    if (!AUTO || AUTO.pause) return;
    clearTimeout(AUTO.t);
    var sc = C.scripts[AUTO.script], i = S.g.ligne;
    if (i >= AUTO.a) { arreterAuto(); return rendu(); }
    AUTO.t = setTimeout(function () { if (!AUTO || AUTO.pause) return; staff('ligne', { ligne: S.g.ligne + 1 }).then(planifier); }, i < AUTO.de ? 300 : dureeLigne(sc.lignes[i]));
  }
  function allerLigne(n) { staff('ligne', { ligne: n }).then(function () { if (AUTO && !AUTO.pause) { if (n > AUTO.a) arreterAuto(); planifier(); } }); }
  function lancerAuto(k, d, f) {
    arreterAuto();
    AUTO = { script: k, de: d, a: f, pause: false };
    var ph = k === 'denouement' ? 'denouement' : 'sourciere';
    var p = (S.g.phase !== ph || S.g.script !== k) ? staff('phase', { phase: ph, script: k }) : Promise.resolve();
    p.then(function () { return staff('ligne', { ligne: d, script: k }); }).then(function () { planifier(); rendu(); });
  }
  function ongletSt() {
    var g = S.g, sc = C.scripts[g.script] || C.scripts.brief, i = g.ligne, l = sc.lignes[i], suiv = sc.lignes[i + 1];
    var dit = function (x) { return x.parle === 'fr' ? x.fr : x.en; }, ecr = function (x) { return x.parle === 'fr' ? x.en : x.fr; };
    var choix = '<div class="rang">' + Object.keys(C.scripts).map(function (k) { return '<button class="mini ' + (g.script === k ? 'on' : '') + '" data-sc="' + k + '">' + esc(C.scripts[k].nom) + '</button>'; }).join('') + '</div>';
    var parties = sc.parties || [{ de: 0, a: sc.lignes.length - 1, nom: 'Toute la scène' }];
    var k = Object.keys(C.scripts).filter(function (x) { return C.scripts[x] === sc; })[0];
    var auto = '<div class="carte bloc"><div class="lab">Défilement automatique</div>' +
      (AUTO ? '<p class="bareme">' + (AUTO.pause ? '⏸ En pause' : '▶ En cours') + ' · s\'arrête à la ligne ' + (AUTO.a + 1) + '</p><div class="duo">' + bouton('pauseA', AUTO.pause ? '▶ Reprendre' : '⏸ Pause', '', 'sec') + bouton('stopA', '■ Arrêter', '', 'sec') + '</div>'
            : parties.map(function (p) { return '<button class="btn" data-auto="1" data-sc2="' + k + '" data-de="' + p.de + '" data-fin="' + p.a + '">▶ ' + esc(p.nom) + '</button>'; }).join('') +
              '<p class="bareme">Gardez ce téléphone allumé pendant le défilement. Précédent / Suivant recalent sur la voix.</p>') + '</div>';
    return choix + auto + '<div class="carte bloc"><div class="lab">Ligne ' + (i + 1) + '/' + sc.lignes.length + ' · Perrine dit</div>' +
      (l ? '<p class="prompteur en">' + esc(dit(l)) + '</p><p class="p-fr" style="margin-top:8px">À l\'écran : ' + esc(ecr(l)) + '</p>' : '<p class="p-fr" style="margin-top:8px;color:var(--doux)">(rien pour l\'instant)</p>') + '</div>' +
      '<div class="duo">' + bouton('prec', '◀ Précédent', '', 'sec') + bouton('suivL', 'Suivant ▶') + '</div>' +
      (suiv ? '<div class="carte bloc"><div class="lab">Ligne suivante</div><p class="p-en">' + esc(dit(suiv)) + '</p></div>' : '') +
      (g.phase !== 'sourciere' && g.phase !== 'denouement' ? '<div class="alerte">L\'écran n\'affiche pas les sous-titres en ce moment. Choisissez la scène ci-dessus pour les afficher.</div>' : '');
  }
  function brancher() {
    var q = function (s, f) { $app.querySelectorAll(s).forEach(function (b) { b.onclick = function () { f(b); }; }); };
    q('[data-tb]', function (b) { maTable = +b.dataset.tb; ls('table', maTable); choixEq = null; rendu(); });
    q('[data-eq]', function (b) { choixEq.id = +b.dataset.eq; valeur = 0; rendu(); });
    q('[data-a="plus"]', function () { valeur = Math.min(E[maTable].max, valeur + 1); majVal(); });
    q('[data-a="moins"]', function () { valeur = Math.max(0, valeur - 1); majVal(); });
    function majVal() { document.getElementById('val').textContent = valeur; document.getElementById('gt').textContent = gouttesDe(maTable, valeur); }
    function envoyer(score) { var e = E[maTable]; staff('resultat', { equipe: choixEq.id, table: maTable, score: score, max: e.max || 0, gouttes: gouttesDe(maTable, score) }).then(function () { toast('Enregistré ✓'); }); }
    q('[data-a="envoyer"]', function () { envoyer(valeur); });
    q('[data-a="oui"]', function () { envoyer(1); });
    q('[data-a="non"]', function () { envoyer(0); });
    q('[data-ph]', function (b) { var k = b.dataset.ph.split(':'); staff('phase', { phase: k[0], script: k[1] }); });
    q('[data-m]', function (b) { var n = +b.dataset.m; if (S.g.round && n !== S.g.round + 1 && b.dataset.ok !== '1') { b.dataset.ok = '1'; b.textContent = 'Sûr ? ' + n; toast('Retouchez pour relancer la manche ' + n); return; } staff('manche', { round: n }); });
    q('[data-a="suiv"]', function () { staff('manche', { round: S.g.round + 1 }); });
    q('[data-tps]', function (b) { staff('temps', { ms: +b.dataset.tps }); });
    q('[data-x]', function (b) { staff(b.dataset.x); });
    q('[data-aj]', function (b) { staff('ajuster', { equipe: +b.dataset.aj, delta: +b.dataset.d }); });
    q('[data-a="reset"]', function (b) { confirmer(b, function () { staff('reset'); }); });
    q('[data-a="deco"]', function () { PIN = null; ls('pin', null); rendu(); });
    q('[data-sc]', function (b) { var k = b.dataset.sc; staff('phase', { phase: k === 'denouement' ? 'denouement' : 'sourciere', script: k }); });
    q('[data-a="suivL"]', function () { var sc = C.scripts[S.g.script]; allerLigne(Math.min(sc.lignes.length - 1, S.g.ligne + 1)); });
    q('[data-a="prec"]', function () { allerLigne(Math.max(AUTO ? AUTO.de : -1, S.g.ligne - 1)); });
    q('[data-auto]', function (b) { var k = b.dataset.sc2, d = +b.dataset.de, f = +b.dataset.fin; lancerAuto(k, d, f); });
    q('[data-a="pauseA"]', function () { if (AUTO) { AUTO.pause = !AUTO.pause; clearTimeout(AUTO.t); if (!AUTO.pause) planifier(); rendu(); } });
    q('[data-a="stopA"]', function () { arreterAuto(); rendu(); });
  }
  rendu();
}

/* ============================== VUE QR À IMPRIMER ============================== */
function vueQr() {
  document.getElementById('fond').style.display = 'none';
  document.body.style.background = '#fff';
  var h = '<div class="imprim" style="color:#15442d;font-family:Mulish;padding:20px;max-width:900px;margin:auto">';
  var bloc = function (titre, sous, url) { return '<div style="page-break-inside:avoid;border:1px solid #ccc;border-radius:12px;padding:18px;text-align:center"><div style="font-family:Righteous;font-size:30px">' + titre + '</div><div style="color:#7bae8a;font-family:Righteous;font-size:18px">' + sous + '</div><div style="width:230px;height:230px;margin:12px auto">' + qrSvg(url) + '</div><div style="font-size:11px;color:#888">' + esc(C.evenement.titreFr) + ' · Waterair 16.12</div></div>'; };
  h += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:18px">' + bloc('Entrer dans l\'enquête', 'Join the investigation', URL_APP);
  for (var i = 1; i <= NB; i++) h += bloc('Table ' + i + ' · ' + esc(E[i].fr), esc(E[i].en), urlTable(i));
  h += bloc('Animateurs', 'Servan · Eva · Perrine', URL_APP + '?v=staff') + '</div></div>';
  $app.innerHTML = h;
}

/* ============================== démarrage ============================== */
if (VUE === 'qr') { vueQr(); }
else {
  if (VUE === 'ecran') vueEcran(); else if (VUE === 'staff') vueStaff(); else vueEquipe();
  sonder();
}
})();