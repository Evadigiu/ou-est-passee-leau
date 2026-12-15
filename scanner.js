/* =====================================================================
   SCANNER INTÉGRÉ (même mécanique que le Sanctuaire des brumes)
   Le QR est lu depuis la page : la table s'ouvre dans le même onglet,
   l'équipe reste connectée. Moteurs : BarcodeDetector (Android) sinon
   jsQR (iPhone), chargé à la première ouverture.
   window.Scanner.ouvrir(function (table) { ... }) appelle la fonction
   avec un numéro de table 1 à 7.
   ===================================================================== */
(function () {
  var ouvert = null;

  function tableDepuis(texte) {
    var t = String(texte || '').trim();
    if (/^[1-7]$/.test(t)) return +t;
    var u; try { u = new URL(t, location.href); } catch (e) { return null; }
    var hotes = ['jeu.pomelolab.fr', location.hostname];
    if (hotes.indexOf(u.hostname) < 0) return null;
    var n = +u.searchParams.get('t');
    return n >= 1 && n <= 7 ? n : null;
  }

  function chargerJsQR() {
    if (window.jsQR) return Promise.resolve(window.jsQR);
    return new Promise(function (ok, ko) {
      var s = document.createElement('script');
      s.src = 'jsQR.min.js';
      s.onload = function () { window.jsQR ? ok(window.jsQR) : ko(new Error('jsQR absent')); };
      s.onerror = function () { ko(new Error('jsQR injoignable')); };
      document.head.appendChild(s);
    });
  }

  function preparerLecteur() {
    var essai = Promise.reject();
    if ('BarcodeDetector' in window) {
      essai = window.BarcodeDetector.getSupportedFormats().then(function (f) {
        if (f.indexOf('qr_code') < 0) throw new Error('non');
        var d = new window.BarcodeDetector({ formats: ['qr_code'] });
        return function (video) { return d.detect(video).then(function (r) { return r.length ? r[0].rawValue : null; }); };
      });
    }
    return essai.catch(function () {
      return chargerJsQR().then(function (jsQR) {
        var toile = document.createElement('canvas'), ctx = toile.getContext('2d', { willReadFrequently: true });
        return function (video) {
          var w = video.videoWidth, h = video.videoHeight;
          if (!w || !h) return Promise.resolve(null);
          var k = Math.min(1, 640 / Math.max(w, h));
          toile.width = Math.round(w * k); toile.height = Math.round(h * k);
          ctx.drawImage(video, 0, 0, toile.width, toile.height);
          var img = ctx.getImageData(0, 0, toile.width, toile.height);
          var r = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
          return Promise.resolve(r ? r.data : null);
        };
      });
    });
  }

  /* conteneur fourni : viseur intégré dans la page (« Scannez ici »), sinon plein écran */
  function ouvrir(surTable, conteneur) {
    if (ouvert) return;
    document.querySelectorAll('audio').forEach(function (m) { try { m.pause(); } catch (e) {} });
    var integre = !!conteneur;
    var fond = document.createElement('div');
    fond.className = integre ? 'scanner-integre' : 'scanner';
    fond.innerHTML =
      '<div class="scanner-cadre"><video playsinline muted autoplay></video><div class="scanner-viseur"></div>' + (integre ? '<div class="scanner-ici">Scannez ici · <span class="en">Scan here</span></div>' : '') + '</div>' +
      (integre ? '' : '<p class="scanner-consigne">Visez le QR code de la table<br><span class="en">Aim at the table\'s QR code</span></p>') +
      '<p class="scanner-erreur" hidden></p>' +
      (integre ? '<button class="btn sec scanner-relancer" hidden>Activer la caméra<span class="sep"></span>Turn on camera</button>' : '<button class="btn sec scanner-fermer">Annuler<span class="sep"></span>Cancel</button>');
    (conteneur || document.body).appendChild(fond);
    var video = fond.querySelector('video'), consigne = fond.querySelector('.scanner-consigne'), erreur = fond.querySelector('.scanner-erreur');
    var flux = null, actif = true, minuteur = null, dernierRefus = 0;

    function fermer() {
      actif = false; clearTimeout(minuteur);
      if (flux) flux.getTracks().forEach(function (t) { t.stop(); });
      fond.remove(); document.removeEventListener('visibilitychange', vis); ouvert = null;
    }
    function vis() { if (document.hidden) { fermer(); if (integre && conteneur.isConnected) { var r = function () { if (!document.hidden) { document.removeEventListener('visibilitychange', r); ouvrir(surTable, conteneur); } }; document.addEventListener('visibilitychange', r); } } }
    function trouve(n) { if (navigator.vibrate) navigator.vibrate(60); fermer(); surTable(n); }
    function dire(t) { erreur.textContent = t; erreur.hidden = false; var rl = fond.querySelector('.scanner-relancer'); if (rl) { rl.hidden = false; rl.onclick = function () { fermer(); ouvrir(surTable, conteneur); }; } }
    document.addEventListener('visibilitychange', vis);
    ouvert = { fermer: fermer, integre: integre, el: fond };
    if (!integre) fond.querySelector('.scanner-fermer').onclick = fermer;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (consigne) consigne.hidden = true; fond.querySelector('.scanner-cadre').hidden = true;
      return dire('Caméra indisponible : prévenez un animateur. · Camera unavailable: please ask a host.');
    }
    var lecteur = preparerLecteur();
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }).then(function (f) {
      if (!actif) { f.getTracks().forEach(function (t) { t.stop(); }); return; }
      flux = f; video.srcObject = f; var p = video.play(); if (p && p.catch) p.catch(function () {});
      return lecteur.then(function (lire) {
        (function tour() {
          if (!actif) return;
          lire(video).catch(function () { return null; }).then(function (texte) {
            if (!actif) return;
            if (texte) {
              var n = tableDepuis(texte);
              if (n) return trouve(n);
              if (Date.now() - dernierRefus > 2500) { dernierRefus = Date.now(); dire('Ce QR code n\'est pas celui d\'une table. · This is not a table QR code.'); }
            }
            minuteur = setTimeout(tour, 150);
          });
        })();
      }, function () { dire('Le scanner n\'a pas pu se charger : prévenez un animateur. · Please ask a host.'); });
    }).catch(function (err) {
      if (!actif) return;
      fond.querySelector('.scanner-cadre').hidden = true; if (consigne) consigne.hidden = true;
      var refus = err && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
      dire(refus ? 'Accès à la caméra refusé : autorisez-le pour ce site dans les réglages du téléphone. · Camera access denied: allow it in your phone settings.'
                 : 'La caméra ne répond pas : prévenez un animateur. · Camera not responding: please ask a host.');
    });
  }
  window.Scanner = { ouvrir: ouvrir, tableDepuis: tableDepuis,
    fermer: function () { if (ouvert) ouvert.fermer(); },
    actif: function () { return ouvert; } };
})();
