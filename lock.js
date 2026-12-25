/* Opens tree.bin with the family password. The file is AES-256-GCM encrypted; nothing readable is in this site. */
(function () {
  'use strict';
  var STORE = 'bongshaboli-key';
  var MAGIC = 4, SALT = 16, IV = 12;
  var $ = function (id) { return document.getElementById(id); };
  var msg = $('lock-msg'), go = $('pw-go'), pw = $('pw');
  var file = null;

  function load() {
    if (!file) {
      file = fetch('tree.bin', { cache: 'no-cache' }).then(function (r) {
        if (!r.ok) throw new Error('network');
        return r.arrayBuffer();
      }).then(function (b) {
        return {
          rounds: new DataView(b).getUint32(0),
          salt: new Uint8Array(b, MAGIC, SALT),
          iv: new Uint8Array(b, MAGIC + SALT, IV),
          body: new Uint8Array(b, MAGIC + SALT + IV)
        };
      });
      file.catch(function () { file = null; });
    }
    return file;
  }
  function derive(f, text) {
    return crypto.subtle.importKey('raw', new TextEncoder().encode(text.trim().normalize('NFC')), 'PBKDF2', false, ['deriveBits'])
      .then(function (k) { return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: f.salt, iterations: f.rounds }, k, 256); })
      .then(function (bits) { return new Uint8Array(bits); });
  }
  function open(f, raw) {
    return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt'])
      .then(function (k) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: f.iv }, k, f.body); })
      .then(function (plain) { return JSON.parse(new TextDecoder().decode(plain)); });
  }
  function bytes(b64) { return Uint8Array.from(atob(b64), function (c) { return c.charCodeAt(0); }); }
  function forget() { try { localStorage.removeItem(STORE); } catch (e) {} }
  window.lockFamily = function () { forget(); location.hash = ''; location.reload(); };

  function show(content) {
    $('lock').remove();
    $('app').hidden = false;
    document.title = content.title;
    window.startFamily(content);
  }

  $('pw-show').addEventListener('click', function () {
    var on = pw.type === 'password';
    pw.type = on ? 'text' : 'password';
    this.textContent = on ? 'লুকান' : 'দেখান';
    this.setAttribute('aria-pressed', String(on));
  });

  $('lock-form').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!window.crypto || !crypto.subtle) { msg.textContent = 'এই browser-এ পাতাটি খুলবে না। Chrome বা Safari-র নতুন version দিয়ে খুলুন।'; return; }
    go.disabled = true; msg.textContent = 'খুলছে…';
    load().then(function (f) {
      return derive(f, pw.value).then(function (raw) {
        return open(f, raw).then(function (content) {
          if ($('remember').checked) try { localStorage.setItem(STORE, btoa(String.fromCharCode.apply(null, raw))); } catch (e) {}
          show(content);
        }, function () {
          go.disabled = false; msg.textContent = 'Password মেলেনি। আবার লিখুন।'; pw.select();
        });
      });
    }).catch(function () {
      go.disabled = false; msg.textContent = 'পাতা আনা যায়নি। Internet দেখে আবার চেষ্টা করুন।';
    });
  });

  var saved = null;
  try { saved = localStorage.getItem(STORE); } catch (e) {}
  if (saved && window.crypto && crypto.subtle) {
    load().then(function (f) { return open(f, bytes(saved)).then(show, forget); }).catch(function () {});
  }
})();
