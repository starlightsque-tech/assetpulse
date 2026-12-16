/* Settings additions the current settings view does not render:
   - passkey / fingerprint registration for this device
   - the PWA install control with a real beforeinstallprompt path
   Both talk only to the existing endpoints. */
(function () {
  if (window.__apSettingsExtra) return;
  window.__apSettingsExtra = true;

  function b64uDec(s) {
    s = String(s || '').replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function b64uEnc(buf) {
    var b = new Uint8Array(buf), s = '';
    for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function api(path, opts) {
    return fetch(path, Object.assign({ credentials: 'same-origin', headers: { 'content-type': 'application/json', accept: 'application/json' } }, opts || {}))
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok || d.ok === false) throw new Error(d.error || 'Request failed'); return d; }); });
  }
  function note(msg, bad) {
    var el = document.querySelector('[data-ap-se-note]');
    if (!el) return;
    el.textContent = msg;
    el.style.color = bad ? '#b42318' : '#0f9b6c';
  }
  function card(html) {
    var d = document.createElement('div');
    d.className = 'card p-4';
    d.setAttribute('data-ap-settings-extra', '1');
    d.style.marginTop = '12px';
    d.innerHTML = html;
    return d;
  }

  function convertForCreate(o) {
    return {
      challenge: b64uDec(o.challenge),
      rp: o.rp,
      user: { id: b64uDec(o.user.id), name: o.user.name, displayName: o.user.displayName },
      pubKeyCredParams: o.pubKeyCredParams,
      timeout: o.timeout || 60000,
      attestation: o.attestation || 'none',
      authenticatorSelection: o.authenticatorSelection,
      excludeCredentials: (o.excludeCredentials || []).map(function (c) { return { type: 'public-key', id: b64uDec(c.id), transports: c.transports }; }),
    };
  }

  function paintList(host) {
    var list = host.querySelector('[data-ap-pk-list]');
    if (!list) return;
    api('/api/passkey/list').then(function (r) {
      var rows = r.passkeys || [];
      list.innerHTML = rows.length
        ? rows.map(function (k) {
            return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:#f3f6fb;border-radius:9px;padding:8px 10px">' +
              '<div><div style="font-size:11.5px;font-weight:600">' + (k.label || 'Passkey') + '</div>' +
              '<div style="font-size:10px;color:#6b7280">added ' + String(k.created_at || '').slice(0, 10) + '</div></div>' +
              '<button class="btn btn-ghost btn-sm" data-ap-pk-remove="' + k.id + '">Remove</button></div>';
          }).join('')
        : '<p style="font-size:11px;color:#6b7280">No passkey on this account yet. Add this device to sign in with your fingerprint.</p>';
      list.querySelectorAll('[data-ap-pk-remove]').forEach(function (b) {
        b.onclick = function () {
          api('/api/passkey/remove', { method: 'POST', body: JSON.stringify({ id: +b.getAttribute('data-ap-pk-remove') }) })
            .then(function () { paintList(host); }).catch(function (e) { note(e.message, true); });
        };
      });
    }).catch(function () {
      list.innerHTML = '<p style="font-size:11px;color:#6b7280">Passkeys are not available right now.</p>';
    });
  }

  function addPasskeyCard(container) {
    var host = card(
      '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">' +
        '<div><h2 class="display" style="font-size:13.5px;font-weight:700">Fingerprint / passkey sign-in</h2>' +
        '<div style="font-size:10.5px;color:#6b7280">Sign in with your fingerprint, face or device PIN — no password to type.</div></div>' +
        '<button class="btn btn-dark btn-sm" data-ap-pk-add>Add this device</button></div>' +
      '<div style="margin-top:8px" data-ap-pk-list><p style="font-size:11px;color:#6b7280">Checking this account…</p></div>'
    );
    container.appendChild(host);
    paintList(host);
    var btn = host.querySelector('[data-ap-pk-add]');
    btn.onclick = function () {
      if (!(window.PublicKeyCredential && navigator.credentials)) return note('This browser cannot use passkeys.', true);
      btn.disabled = true;
      var lbl = btn.textContent;
      btn.textContent = 'Waiting for your fingerprint…';
      api('/api/passkey/register/options', { method: 'POST' }).then(function (o) {
        var opt = o.options || o;
        return navigator.credentials.create({ publicKey: {
          challenge: b64uDec(opt.challenge), rp: opt.rp,
          user: { id: b64uDec(opt.user.id), name: opt.user.name, displayName: opt.user.displayName },
          pubKeyCredParams: opt.pubKeyCredParams || [{ type: 'public-key', alg: -7 }],
          timeout: opt.timeout || 60000, attestation: opt.attestation || 'none',
          authenticatorSelection: opt.authenticatorSelection, excludeCredentials: [],
        } });
      }).then(function (cred) {
        if (!cred) throw new Error('No fingerprint was created.');
        var device = /Android/i.test(navigator.userAgent) ? 'Android phone'
          : /iPhone|iPad/i.test(navigator.userAgent) ? 'iPhone / iPad'
          : /Macintosh/i.test(navigator.userAgent) ? 'This Mac' : 'This device';
        return api('/api/passkey/register/verify', { method: 'POST', body: JSON.stringify({
          id: cred.id, rawId: b64uEnc(cred.rawId), label: device,
          clientDataJSON: b64uEnc(cred.response.clientDataJSON),
          attestationObject: b64uEnc(cred.response.attestationObject),
        }) });
      }).then(function () {
        note('Passkey added — sign in with your fingerprint from now on.');
        paintList(host);
      }).catch(function (e) {
        note(e && e.name === 'NotAllowedError' ? 'Passkey setup was cancelled.' : (e.message || 'Could not add a passkey. No fingerprint set on this device?'), true);
      }).then(function () { btn.disabled = false; btn.textContent = lbl; });
    };
  }

  function addInstallCard(container) {
    var host = card(
      '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">' +
        '<div><h2 class="display" style="font-size:13.5px;font-weight:700">Install the app</h2>' +
        '<div style="font-size:10.5px;color:#6b7280">Add Assetpulse to your home screen — full screen, faster, no browser bar.</div></div>' +
        '<button class="btn btn-ghost btn-sm" data-ap-install>Install app</button></div>' +
      '<div style="margin-top:6px;font-size:10.5px;color:#6b7280" data-ap-se-note></div>'
    );
    container.appendChild(host);
    var btn = host.querySelector('[data-ap-install]');
    btn.onclick = function () {
      /* one install flow for the whole site: native prompt, then the signed
         APK download, then the store, then per-device instructions */
      if (typeof window.installAssetPulse === 'function') { window.installAssetPulse(); return; }
      var ev = window.__apDeferredInstall;
      if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) {
        btn.textContent = 'App installed ✓';
        return note('Assetpulse is already installed on this device.');
      }
      if (ev && typeof ev.prompt === 'function') {
        ev.prompt();
        return ev.userChoice && ev.userChoice.then(function (c) {
          if (c && c.outcome === 'accepted') { btn.textContent = 'App installed ✓'; note('Installing…'); }
          else note('Install was dismissed. You can try again any time.');
        });
      }
      note(/iPhone|iPad/i.test(navigator.userAgent)
        ? 'Tap the Share button, then “Add to Home Screen”.'
        : 'Open the browser menu (⋮), then “Install app” or “Add to Home screen”.', false);
    };
  }


  function addNotifyCard(container) {
    var host = card(
      '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">' +
        '<div><h2 class="display" style="font-size:13.5px;font-weight:700">Deposit &amp; withdrawal alerts</h2>' +
        '<div style="font-size:10.5px;color:#6b7280" data-ap-nc-status>Choose how approval and rejection alerts reach you.</div></div>' +
        '<select class="field" style="max-width:190px;font-size:12px" data-ap-nc-select>' +
          '<option value="auto">Auto (Telegram, else email)</option>' +
          '<option value="telegram">Telegram first</option>' +
          '<option value="email">Email</option>' +
        '</select></div>' +
      '<div style="margin-top:8px;display:flex;gap:8px;align-items:center">' +
        '<button class="btn btn-dark btn-sm" data-ap-nc-save>Save preference</button>' +
        '<span style="font-size:10.5px;color:#6b7280" data-ap-se-note></span></div>'
    );
    container.appendChild(host);
    var sel = host.querySelector('[data-ap-nc-select]');
    var status = host.querySelector('[data-ap-nc-status]');
    var save = host.querySelector('[data-ap-nc-save]');
    api('/api/me').then(function (r) {
      var u = (r && r.user) || {};
      sel.value = u.notifyChannel || 'auto';
      status.textContent = u.telegramLinked
        ? 'Telegram is linked to this account. Alerts go to Telegram first unless you pick Email.'
        : 'No Telegram chat is linked yet, so alerts are sent to your email address.';
    }).catch(function () {});
    save.onclick = function () {
      save.disabled = true;
      api('/api/me/notify-channel', { method: 'POST', body: JSON.stringify({ channel: sel.value }) })
        .then(function (r) { note(r.message || 'Preference saved.'); })
        .catch(function (e) { note(e.message || 'Could not save preference.', true); })
        .then(function () { save.disabled = false; });
    };
  }

  var tries = 0;
  var timer = setInterval(function () {
    tries += 1;
    var view = document.querySelector('#view');
    var host = view && view.querySelector('div');
    if (host && (document.body.dataset.view === 'settings' || /Settings/i.test((document.querySelector('h1') || {}).textContent || ''))) {
      if (!host.querySelector('[data-ap-settings-extra]')) {
        addPasskeyCard(host);
        addNotifyCard(host);
        addInstallCard(host);
      }
      clearInterval(timer);
    }
    if (tries > 40) clearInterval(timer);
  }, 250);
})();
