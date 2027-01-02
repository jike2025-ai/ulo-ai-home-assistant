/* Home server link: when paired, the app's devices switch real ones on the home
   network through the Ụlọ home server. Unlinked devices stay simulated. */
(function () {
  'use strict';
  var app = window.UloApp, services = window.UloServices;
  if (!app || !services) return;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

  var KEY = 'ulo-hub-v1', cfg = { url:'', code:'', links:{} };
  try { cfg = Object.assign(cfg, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} }

  var devices = [], online = false, message = '';
  var busy = {}, chain = {}, changedAt = {}, lastSeen = {};

  function member() { var st = app.status(); return st.signedIn && st.role === 'member'; }
  function linkedId(appId) { return cfg.url && cfg.links[appId]; }
  function found(id) { return devices.filter(function (d) { return d.id === id; })[0]; }

  /* The phone app uses the native network stack: a web view may not call a
     plain http address on the home network. */
  function request(method, path, body) {
    var url = cfg.url + path, headers = { Authorization:'Bearer ' + cfg.code };
    if (body) headers['Content-Type'] = 'application/json';
    var cap = window.Capacitor, native = cap && cap.isNativePlatform && cap.isNativePlatform();
    var call = native
      ? cap.nativePromise('CapacitorHttp', 'request', { method:method, url:url, headers:headers, data:body,
          connectTimeout:4000, readTimeout:path === '/api/scan' ? 60000 : 8000, responseType:'json' })
          .then(function (r) { return { status:r.status, data:r.data }; })
      : timed(url, { method:method, headers:headers, body:body ? JSON.stringify(body) : undefined, cache:'no-store' }, path === '/api/scan' ? 60000 : 8000);
    return call.then(function (r) {
      if (r.status >= 200 && r.status < 300) return r.data;
      var err = new Error((r.data && r.data.error) || 'The home server refused (' + r.status + ').'); err.status = r.status; throw err;
    }, function () { throw new Error('Cannot reach the home server. Check that it is running and you are on the same Wi-Fi.'); });
  }
  function timed(url, init, ms) {
    var stop = new AbortController(), t = setTimeout(function () { stop.abort(); }, ms);
    init.signal = stop.signal;
    return fetch(url, init).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) { return { status:res.status, data:data }; });
    }).finally(function () { clearTimeout(t); });
  }

  /* Copy what the real devices say into the app. */
  function sync(startedAt) {
    Object.keys(cfg.links).forEach(function (appId) {
      var id = cfg.links[appId], d = found(id);
      if (!d || !d.online || busy[appId] || (changedAt[appId] || 0) >= startedAt) return;
      // A change we did not make (someone pressed the wall switch) is news to the brain too.
      var physical = lastSeen[id] !== undefined && lastSeen[id] !== d.on;
      lastSeen[id] = d.on;
      if (!!app.state.devices[appId] !== d.on) app.setDevice(appId, d.on, physical ? 'physical' : 'quiet');
    });
  }
  var polling = false;
  function poll() {
    if (polling || !cfg.url || !cfg.code || !member() || document.hidden) return Promise.resolve();
    polling = true;
    var started = Date.now(), was = online;
    return request('GET', '/api/devices').then(function (r) {
      devices = r.devices; online = true; message = ''; sync(started);
    }).catch(function (e) { online = false; message = e.message; })
      .then(function () { polling = false; if (was !== online) redraw(); });
  }
  function redraw() {
    var title = $('#pageTitle'), typing = document.activeElement && /^(INPUT|SELECT)$/.test(document.activeElement.tagName);
    if (title && title.textContent === 'Home server' && !$('#page').hidden && !typing) services.refresh();
  }

  /* Called before the app changes a device. */
  function allow(appId, on) {
    if (!linkedId(appId)) return true;
    if (!member()) { app.say('Only a household member can control the real devices.'); return false; }
    var d = app.devices.filter(function (x) { return x.id === appId; })[0];
    if (d && d.openable && !on) return window.confirm('Open the real ' + d.name + ' now?');
    return true;
  }
  /* Called after the app changed a device: send it to the real one. */
  function changed(appId, on) {
    var id = linkedId(appId);
    if (!id || !member()) return;
    busy[appId] = (busy[appId] || 0) + 1;
    var openable = app.devices.some(function (x) { return x.id === appId && x.openable; });
    chain[appId] = (chain[appId] || Promise.resolve()).then(function () {
      return request('POST', '/api/devices/' + encodeURIComponent(id), { on:on, confirm:openable && !on ? true : undefined });
    }).then(function () { lastSeen[id] = on; }).catch(function (e) {
      // It did not happen, so the app must not say it did.
      if (!!app.state.devices[appId] === on) app.setDevice(appId, !on, 'quiet');
      app.say('⚠️ ' + app.deviceName(appId) + ': ' + e.message);
    }).then(function () { busy[appId]--; changedAt[appId] = Date.now(); });
  }

  function page() {
    if (!member()) return '<div class="scard"><h2>This needs your account</h2><p class="hint">Only household members can control real devices.</p></div>';
    var names = app.devices;
    var rows = devices.map(function (d) {
      var mine = Object.keys(cfg.links).filter(function (k) { return cfg.links[k] === d.id; })[0] || '';
      return '<div class="srow hub-row"><span><strong>' + esc(d.name) + '</strong><small>' + esc(d.address) + ' · ' +
        (d.online ? (d.on ? 'on' : 'off') : 'not answering') + '</small></span><select data-link="' + esc(d.id) + '" aria-label="Use ' + esc(d.name) + ' as"><option value="">Not linked</option>' +
        names.map(function (x) { return '<option value="' + x.id + '"' + (x.id === mine ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></div>';
    }).join('');
    var here = /^http:/.test(location.protocol) && !window.Capacitor ? location.origin : '';
    return '<div class="scard"><p class="' + (online ? 'hub-state ok' : 'hub-state') + '" role="status">' +
        (online ? 'Connected. Commands stay inside your house.' : cfg.url ? 'Not connected' : 'Not set up') + '</p>' +
        (message ? '<p class="hint">' + esc(message) + '</p>' : '') +
        '<form id="hubForm"><label>Server address<input id="hubUrl" inputmode="url" autocapitalize="off" autocomplete="off" placeholder="http://192.168.1.10:8321" value="' + esc(cfg.url || here) + '"></label>' +
        '<label>Pairing code<input id="hubCode" autocapitalize="characters" autocomplete="off" placeholder="ABCD-2345" value="' + esc(cfg.code) + '"></label>' +
        '<button type="submit" class="primary-btn">Connect</button></form>' +
        '<p class="hint">Run the server on a computer or Raspberry Pi at home. It prints both of these.</p></div>' +
      (online ? '<h2>Devices on your network</h2><div class="scard list">' + (rows || '<p class="hint">None yet. Search, or add one by its address.</p>') + '</div>' +
        '<div class="scard"><button type="button" class="primary-btn" data-hub="scan">Search my network</button>' +
        '<form id="hubAdd" class="tell"><input id="hubIp" inputmode="decimal" autocomplete="off" aria-label="Device address" placeholder="192.168.1.42"><button type="submit">Add</button></form>' +
        '<p class="hint">Works with Shelly, Tasmota and Ụlọ devices that have no password.</p></div>' : '') +
      (cfg.url ? '<button type="button" class="signout-btn" data-hub="forget">Disconnect this phone</button>' : '');
  }
  services.addPage('server', 'Home server', page);

  function fail(e) { app.say('⚠️ ' + e.message); services.refresh(); }
  function reload() { return poll().then(services.refresh); }
  var root = $('#appShell');
  root.addEventListener('submit', function (e) {
    if (e.target.id === 'hubForm') {
      e.preventDefault();
      var url = $('#hubUrl').value.trim().replace(/\/+$/, '');
      if (url && !/^https?:\/\//i.test(url)) url = 'http://' + url;
      if (!url) return;
      cfg.url = url; cfg.code = $('#hubCode').value.trim().toUpperCase(); keep();
      lastSeen = {}; message = ''; online = false;
      reload();
    } else if (e.target.id === 'hubAdd') {
      e.preventDefault();
      var ip = $('#hubIp').value.trim(); if (!ip) return;
      request('POST', '/api/devices', { address:ip }).then(function (r) { app.say('Added ' + r.device.name + '.'); return reload(); }).catch(fail);
    }
  });
  root.addEventListener('click', function (e) {
    var el = e.target.closest('[data-hub]'); if (!el) return;
    if (el.dataset.hub === 'forget') {
      cfg = { url:'', code:'', links:{} }; keep(); devices = []; online = false; message = ''; lastSeen = {}; services.refresh();
    } else {
      el.disabled = true; el.textContent = 'Searching…';
      request('POST', '/api/scan', {}).then(function (r) {
        devices = r.devices; app.say(r.notes[0] || 'Found ' + devices.length + ' device(s).'); services.refresh();
      }).catch(fail);
    }
  });
  root.addEventListener('change', function (e) {
    var el = e.target; if (!el.dataset || el.dataset.link === undefined) return;
    var id = el.dataset.link;
    Object.keys(cfg.links).forEach(function (k) { if (cfg.links[k] === id) delete cfg.links[k]; });
    if (el.value) cfg.links[el.value] = id;
    keep(); delete lastSeen[id]; el.blur();
    var kind = { door:'gate', lock:'lock', bedlight:'light' }[el.value] || el.value || 'switch';
    request('PUT', '/api/devices/' + encodeURIComponent(id), { kind:kind }).then(reload).catch(fail);
  });

  setInterval(poll, 3000);
  setTimeout(poll, 800);
  document.addEventListener('visibilitychange', poll);

  window.UloHome = { allow:allow, changed:changed, linked:function (id) { return !!linkedId(id); }, poll:poll };
})();
