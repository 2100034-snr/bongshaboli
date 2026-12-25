/* The family site, started by lock.js after the content is decrypted. */
window.startFamily = function (content) {
  'use strict';
  var F = window.Family(content.family), P = F.people, bn = F.bn;
  var app = document.getElementById('app');
  var phone = window.matchMedia('(max-width: 820px)');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  function h(tag, props) {
    var e = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'on') Object.keys(props.on).forEach(function (n) { e.addEventListener(n, props.on[n]); });
      else if (k === 'text') e.textContent = props.text;
      else if (k === 'class') e.className = props[k];
      else if (props[k] !== null && props[k] !== false) e.setAttribute(k, props[k]);
    });
    for (var i = 2; i < arguments.length; i++) [].concat(arguments[i]).forEach(function (c) { if (c) e.append(c); });
    return e;
  }
  function btn(text, cls, fn, more) { return h('button', Object.assign({ type: 'button', class: cls, text: text, on: { click: fn } }, more)); }
  function blob(b64, type) { return URL.createObjectURL(new Blob([Uint8Array.from(atob(b64), function (c) { return c.charCodeAt(0); })], { type: type })); }
  var pics = {};
  function pic(name) { return pics[name] || (pics[name] = blob(content.docs[name], 'image/webp')); }

  /* ---------- frame ---------- */
  var VIEWS = [['tree', 'বংশ-বৃক্ষ'], ['relation', 'সম্পর্ক'], ['history', 'ইতিহাস'], ['kin', 'আত্মীয়'], ['docs', 'মূল নথি'], ['print', 'প্রিন্ট']];
  var pages = {}, links = {};
  var nav = h('nav', { class: 'nav', 'aria-label': 'পাতার অংশ' }, VIEWS.map(function (v) { return links[v[0]] = h('a', { href: '#/' + v[0], text: v[1] }); }));
  var find = h('input', { type: 'search', id: 'find', placeholder: 'নাম খুঁজুন', autocomplete: 'off', 'aria-label': 'নাম খুঁজুন' });
  var found = h('ul', { class: 'found', hidden: '' });
  var head = h('header', { class: 'top' },
    h('a', { class: 'brand', href: '#/tree', text: content.title }), nav, h('div', { class: 'finder' }, find, found));
  var main = h('main', { id: 'main' }, VIEWS.map(function (v) { return pages[v[0]] = h('section', { class: 'view view-' + v[0], hidden: '' }); }));
  var side = h('aside', { class: 'person', hidden: '', 'aria-label': 'পরিচয়', tabindex: '-1' });
  app.append(head, main, side);

  function norm(s) { return s.normalize('NFC').replace(/\s+/g, ' ').trim(); }
  function matches(q) {
    q = norm(q);
    return q ? F.order.filter(function (i) { return P[i].name.includes(q) || (P[i].spouse || '').includes(q); }) : [];
  }
  function where(id) { return F.parent[id] ? F.couple(F.parent[id]) + '-এর সন্তান' : 'আদিপুরুষ'; }
  function nameRow(id) {
    return [h('b', { text: P[id].name + (P[id].spouse ? ' (' + F.spouse(id) + ')' : '') }), h('small', { text: where(id) + ' · ' + F.ord(F.depth[id]) + ' পুরুষ' })];
  }
  function picker(input, list, choose) {
    function fill() {
      var m = matches(input.value).slice(0, 10);
      list.replaceChildren.apply(list, m.map(function (id) {
        return h('li', {}, h('button', { type: 'button', class: 'b' + F.branch[id], on: { click: function () { list.hidden = true; choose(id); } } }, nameRow(id)));
      }));
      if (!m.length) list.append(h('li', { class: 'none', text: 'এই নামে কাউকে পাওয়া যায়নি।' }));
      list.hidden = !norm(input.value);
    }
    input.addEventListener('input', fill);
    input.addEventListener('focus', fill);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { var f = list.querySelector('button'); if (f) f.click(); }
      if (e.key === 'Escape') list.hidden = true;
      if (e.key === 'ArrowDown') { var n = list.querySelector('button'); if (n) { e.preventDefault(); n.focus(); } }
    });
    list.addEventListener('keydown', function (e) {
      var li = e.target.closest('li'), to = e.key === 'ArrowDown' ? li.nextElementSibling : e.key === 'ArrowUp' ? li.previousElementSibling : null;
      if (e.key === 'Escape') { list.hidden = true; input.focus(); }
      if (to) { e.preventDefault(); to.querySelector('button').focus(); }
    });
    document.addEventListener('click', function (e) { if (!input.parentNode.contains(e.target)) list.hidden = true; });
  }
  picker(find, found, function (id) { find.value = ''; go(id); });
  function go(id) { location.hash = '#/person/' + id; }

  /* ---------- tree ---------- */
  var W = 144, H = 60, GAP = 12, DROP = 60, ITEM = 34, ITEM2 = 50;
  var open = new Set(), current = null, scale = 1, size = { w: 1, h: 1 }, spot = {};
  function openTo(depth) { open = new Set(F.order.filter(function (i) { return F.depth[i] < depth && F.kids(i).length; })); }
  openTo(phone.matches ? 3 : 4);

  function build(id) {
    var out = { w: W, cx: W / 2, nodes: [], lines: [] }, ks = open.has(id) ? F.kids(id) : [], units = [], run = [];
    function flush() {
      if (run.length > 1) units.push(stack(run)); else if (run.length) units.push(build(run[0]));
      run = [];
    }
    ks.forEach(function (k) { if (F.kids(k).length) { flush(); units.push(build(k)); } else run.push(k); });
    flush();
    if (units.length) {
      var x = 0, total = units.reduce(function (n, u) { return n + u.w; }, 0) + GAP * (units.length - 1), shift = Math.max(0, (W - total) / 2);
      units.forEach(function (u) { u.x = x + shift; x += u.w + GAP; });
      out.w = Math.max(W, total);
      var last = units[units.length - 1];
      out.cx = (units[0].x + units[0].cx + last.x + last.cx) / 2;
      units.forEach(function (u) {
        out.lines.push({ from: id, ids: u.ids || [u.id], x1: out.cx, y1: H, x2: u.x + u.cx, y2: H + DROP });
        u.nodes.forEach(function (n) { out.nodes.push(Object.assign({}, n, { x: n.x + u.x, y: n.y + H + DROP })); });
        u.lines.forEach(function (l) { out.lines.push(Object.assign({}, l, { x1: l.x1 + u.x, x2: l.x2 + u.x, y1: l.y1 + H + DROP, y2: l.y2 + H + DROP })); });
      });
    }
    out.id = id;
    out.nodes.push({ id: id, x: out.cx - W / 2, y: 0, w: W, h: H, card: true });
    return out;
  }
  function stack(ids) {
    var y = 0, nodes = ids.map(function (k, i) {
      var hh = P[k].spouse ? ITEM2 : ITEM, n = { id: k, x: 0, y: y, w: W, h: hh, first: !i, last: i === ids.length - 1 };
      y += hh; return n;
    });
    return { w: W, cx: W / 2, nodes: nodes, lines: [], ids: ids };
  }

  var stage = h('div', { class: 'stage' }), canvas = h('div', { class: 'canvas' }, stage);
  var port = h('div', { class: 'port', tabindex: '0', 'aria-label': 'বংশ-বৃক্ষ' }, canvas);
  var outline = h('div', { class: 'outline' });
  var mode = phone.matches ? 'list' : 'tree';
  var modeTree = btn('গাছ', 'seg', function () { setMode('tree'); }), modeList = btn('তালিকা', 'seg', function () { setMode('list'); });
  var zoomers = h('div', { class: 'zoom' },
    btn('−', 'btn icon', function () { zoom(scale / 1.2); }, { 'aria-label': 'ছোট করুন' }),
    btn('+', 'btn icon', function () { zoom(scale * 1.2); }, { 'aria-label': 'বড় করুন' }),
    btn('পুরোটা দেখুন', 'btn', function () { fit(0.2); }));
  var key = h('p', { class: 'key' }, F.kids(F.root).map(function (k) { return h('span', { class: 'b' + F.branch[k], text: P[k].name + '-এর শাখা, ' + bn(F.count(k) + 1) + ' জন' }); }));
  pages.tree.append(
    h('div', { class: 'intro' },
      h('p', { class: 'sum', text: bn(F.generations) + ' পুরুষে ' + bn(F.order.length) + ' জন বংশধর ও ' + bn(F.spouses) + ' জন জীবনসঙ্গী' }), key),
    h('div', { class: 'bar' },
      h('div', { class: 'segs', role: 'group', 'aria-label': 'দেখার ধরন' }, modeTree, modeList),
      btn('সব খুলুন', 'btn', function () { openTo(99); draw(); fit(0.45); }),
      btn('গুটিয়ে নিন', 'btn', function () { openTo(phone.matches ? 3 : 4); draw(); fit(0.45); }), zoomers),
    port, outline);

  function setMode(m) {
    mode = m;
    modeTree.setAttribute('aria-pressed', String(m === 'tree')); modeList.setAttribute('aria-pressed', String(m === 'list'));
    port.hidden = zoomers.hidden = m !== 'tree'; outline.hidden = m !== 'list';
    draw(); if (m === 'tree') { if (current) center(current); else fit(0.45); }
  }
  function toggle(id) {
    if (open.has(id)) open.delete(id); else open.add(id);
    var before = spot[id] && [spot[id].x * scale - port.scrollLeft, spot[id].y * scale - port.scrollTop];
    draw();
    if (mode === 'tree' && before) { port.scrollLeft = spot[id].x * scale - before[0]; port.scrollTop = spot[id].y * scale - before[1]; }
  }
  function tog(id, cls) {
    var on = open.has(id);
    return btn(on ? '−' : '+' + bn(F.count(id)), cls, function () { toggle(id); requestAnimationFrame(function () { var b = app.querySelector('[data-tog="' + id + '"]'); if (b) b.focus({ preventScroll: true }); }); },
      { 'data-tog': id, 'aria-expanded': String(on), 'aria-label': P[id].name + (on ? '-এর শাখা গুটান' : '-এর শাখা খুলুন, ' + bn(F.count(id)) + ' জন') });
  }
  function draw() { if (mode === 'tree') drawTree(); else drawList(); }
  function drawTree() {
    var t = build(F.root), PAD = 28, line = new Set(current ? F.up(current).concat(current) : []);
    size = { w: t.w + PAD * 2, h: 0 }; spot = {};
    t.nodes.forEach(function (n) { n.x += PAD; n.y += PAD; spot[n.id] = n; size.h = Math.max(size.h, n.y + n.h + PAD); });
    var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', size.w); svg.setAttribute('height', size.h); svg.setAttribute('aria-hidden', 'true');
    t.lines.map(function (l) { l.hot = line.has(l.from) && l.ids.some(function (i) { return line.has(i); }); return l; })
      .sort(function (a, b) { return a.hot - b.hot; }).forEach(function (l) {
        var p = document.createElementNS(NS, 'path'), m = (l.y1 + l.y2) / 2 + PAD;
        p.setAttribute('d', 'M' + (l.x1 + PAD) + ' ' + (l.y1 + PAD) + 'V' + m + 'H' + (l.x2 + PAD) + 'V' + (l.y2 + PAD));
        p.setAttribute('class', 'b' + F.branch[l.ids[0]] + (l.hot ? ' hot' : ''));
        svg.append(p);
      });
    stage.replaceChildren(svg);
    t.nodes.sort(function (a, b) { return F.order.indexOf(a.id) - F.order.indexOf(b.id); }).forEach(function (n) {
      var id = n.id, kids = F.kids(id).length;
      var e = h('div', { class: (n.card ? 'card' : 'item' + (n.first ? ' first' : '') + (n.last ? ' last' : '')) + ' b' + F.branch[id] + (id === F.root ? ' root' : '') + (line.has(id) ? ' hot' : '') + (id === current ? ' now' : '') },
        h('a', { href: '#/person/' + id, 'aria-label': P[id].name + (P[id].spouse ? ', ' + F.spouse(id) : '') + ', ' + F.ord(F.depth[id]) + ' পুরুষ' },
          h('b', { text: P[id].name }), P[id].spouse && h('small', { text: F.spouse(id) })),
        kids ? tog(id, 'tog') : null);
      e.style.left = n.x + 'px'; e.style.top = n.y + 'px'; e.style.width = n.w + 'px'; e.style.height = n.h + 'px';
      stage.append(e);
    });
    applyScale();
  }
  function applyScale() {
    stage.style.width = size.w + 'px'; stage.style.height = size.h + 'px'; stage.style.transform = 'scale(' + scale + ')';
    canvas.style.width = size.w * scale + 'px'; canvas.style.height = size.h * scale + 'px';
  }
  function zoom(s, px, py) {
    if (px == null) { px = port.clientWidth / 2; py = port.clientHeight / 2; }
    var off = canvas.offsetLeft, x = (port.scrollLeft + px - off) / scale, y = (port.scrollTop + py) / scale;
    scale = Math.min(2, Math.max(0.2, s)); applyScale();
    port.scrollLeft = x * scale - px + canvas.offsetLeft; port.scrollTop = y * scale - py;
  }
  function fit(min) {
    scale = Math.max(min, Math.min(1.1, (port.clientWidth - 2) / size.w, (port.clientHeight - 2) / size.h)); applyScale();
    port.scrollTop = 0; port.scrollLeft = spot[F.root] ? (spot[F.root].x + W / 2) * scale - port.clientWidth / 2 : 0;
  }
  function center(id) {
    var n = spot[id]; if (!n) return;
    if (scale < 0.7) { scale = 0.85; applyScale(); }
    port.scrollTo({ left: (n.x + n.w / 2) * scale - port.clientWidth / 2, top: (n.y + n.h / 2) * scale - port.clientHeight / 2, behavior: calm.matches ? 'auto' : 'smooth' });
  }
  port.addEventListener('wheel', function (e) {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault(); var r = port.getBoundingClientRect(); zoom(scale * Math.exp(-e.deltaY / 400), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  var grab = null, moved = false;
  port.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && e.button === 0) { grab = { x: e.clientX, y: e.clientY, l: port.scrollLeft, t: port.scrollTop }; moved = false; } });
  window.addEventListener('pointermove', function (e) {
    if (!grab) return;
    if (Math.abs(e.clientX - grab.x) + Math.abs(e.clientY - grab.y) > 5) { moved = true; port.classList.add('grab'); }
    if (moved) { port.scrollLeft = grab.l - e.clientX + grab.x; port.scrollTop = grab.t - e.clientY + grab.y; }
  });
  window.addEventListener('pointerup', function () { grab = null; port.classList.remove('grab'); });
  port.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  port.addEventListener('dragstart', function (e) { e.preventDefault(); });

  function drawList() {
    function row(id) {
      var ks = F.kids(id);
      return h('li', { class: 'b' + F.branch[id] },
        h('div', { class: 'row' + (id === current ? ' now' : '') },
          h('a', { href: '#/person/' + id }, h('b', { text: P[id].name }), P[id].spouse && h('small', { text: F.spouse(id) })),
          ks.length ? tog(id, 'tog') : null),
        ks.length && open.has(id) ? h('ul', {}, ks.map(row)) : null);
    }
    outline.replaceChildren(h('ul', {}, row(F.root)));
  }

  /* ---------- person ---------- */
  var SRC = { chart: 'মূল বংশ-চার্ট', notes: 'জন্ম তারিখাদির খাতা', family: 'পরিবার থেকে জানা, কোনো নথিতে নেই' };
  function chips(ids) { return h('div', { class: 'chips' }, ids.map(function (i) { return h('a', { class: 'chip b' + F.branch[i], href: '#/person/' + i, text: P[i].name }); })); }
  function block(title, body) { return h('section', {}, h('h3', { text: title }), body); }
  function showPerson(id) {
    var p = P[id], par = F.parent[id], ks = F.kids(id), n = F.count(id), sib = par ? F.kids(par).filter(function (k) { return k !== id; }) : [];
    var facts = [[p.rel || 'জীবনসঙ্গী', p.spouse], ['বাবা-মা', par && h('a', { href: '#/person/' + par, text: F.couple(par) })],
      ['জন্ম', p.born], ['বিবাহ', p.married], ['মৃত্যু', p.died], ['মৃত্যুতিথি', p.tithi], [p.spouse + '-এর মৃত্যু', p.spouseDied], [p.spouse + '-এর মৃত্যুতিথি', p.spouseTithi], ['রাশিফল', p.rashi], ['গোপন নাম', p.secret], ['অন্য নাম', p.alias], ['ঠিকানা', p.place], ['বংশধর', n ? bn(n) + ' জন' : null], ['টীকা', p.note]].filter(function (f) { return f[1]; });
    var doc = p.src === 'chart' ? (content.docs[id] ? id : 'chart') : p.src === 'family' || p.src === 'notes' ? null : p.src;
    side.className = 'person b' + F.branch[id];
    side.replaceChildren.apply(side, [
      h('div', { class: 'phead' },
        btn('বন্ধ করুন', 'btn shut', function () { location.hash = '#/' + view; }),
        h('p', { class: 'gen', text: F.ord(F.depth[id]) + ' পুরুষ' + (F.branch[id] && F.depth[id] > 2 ? ', ' + P[F.up(id)[1]].name + '-এর শাখা' : '') }),
        h('h2', { text: p.name })),
      p.photo ? h('img', { class: 'face', src: blob(content.photo, 'image/webp'), alt: p.name }) : null,
      facts.length ? h('dl', {}, facts.map(function (f) { return [h('dt', { text: f[0] }), h('dd', {}, f[1])]; }).flat()) : null,
      ks.length ? block('সন্তান, ' + bn(ks.length) + ' জন', chips(ks)) : null,
      sib.length ? block('ভাই-বোন, ' + bn(sib.length) + ' জন', chips(sib)) : null,
      par ? block('বংশধারা', h('ol', { class: 'line' }, F.up(id).concat(id).map(function (i) {
        return h('li', {}, i === id ? h('b', { text: P[i].name }) : h('a', { href: '#/person/' + i, text: F.couple(i) }));
      }))) : null,
      block('উৎস', h('div', {}, h('p', { text: (SRC[p.src] || P[p.src].name + '-এর শাখার নথি') + (p.dated ? ', জন্ম তারিখাদির খাতা' : '') }),
        doc && h('a', { class: 'thumb', href: '#/docs/' + doc }, h('img', { src: pic(doc), alt: 'মূল নথির ছবি' })))),
      btn('আমাদের সম্পর্ক দেখুন', 'btn wide', function () { relA = id; relB = null; location.hash = '#/relation'; })
    ].filter(Boolean));
    side.hidden = false; side.scrollTop = 0; document.body.classList.add('with-person');
  }

  /* ---------- relation ---------- */
  var relA = null, relB = null, relOut = h('div', { class: 'relout', 'aria-live': 'polite' });
  function relField(label, get, set) {
    var i = h('input', { type: 'search', placeholder: 'নাম লিখুন', autocomplete: 'off', 'aria-label': label }), l = h('ul', { class: 'found', hidden: '' });
    var box = h('div', { class: 'relfield' }, h('span', { text: label }), h('div', { class: 'finder' }, i, l));
    box.sync = function () { i.value = get() ? P[get()].name : ''; };
    i.addEventListener('input', function () { set(null); drawRel(); });
    i.addEventListener('focus', function () { i.select(); });
    picker(i, l, function (id) { set(id); box.sync(); drawRel(); });
    return box;
  }
  var fa = relField('প্রথম জন', function () { return relA; }, function (v) { relA = v; });
  var fb = relField('দ্বিতীয় জন', function () { return relB; }, function (v) { relB = v; });
  pages.relation.append(h('h1', { text: 'আমাদের সম্পর্ক কী?' }), h('p', { class: 'lead', text: 'বংশের দুজনের নাম বেছে নিন। তাঁদের একই পূর্বপুরুষ কে, আর কোন পথে আত্মীয়, সেটা দেখাবে।' }),
    h('div', { class: 'relform' }, fa, fb), relOut);
  function drawRel() {
    relOut.replaceChildren();
    if (!relA || !relB) return;
    var r = F.relation(relA, relB);
    if (!r) { relOut.append(h('p', { class: 'answer', text: 'দুটি আলাদা নাম বেছে নিন।' })); return; }
    function col(ids) { return h('ol', { class: 'line' }, ids.map(function (i) { return h('li', {}, h('a', { class: i === relA || i === relB ? 'end' : '', href: '#/person/' + i, text: i === relA || i === relB ? P[i].name : F.couple(i) })); })); }
    relOut.append(h('p', { class: 'answer', text: r.text }),
      h('div', { class: 'paths b' + F.branch[r.common] }, h('a', { class: 'common', href: '#/person/' + r.common }, h('small', { text: r.a.length && r.b.length ? 'একই পূর্বপুরুষ' : 'পূর্বপুরুষ' }), h('b', { text: F.couple(r.common) })),
        h('div', { class: 'two' }, [r.a, r.b].filter(function (x) { return x.length; }).map(col))),
      h('p', { class: 'fine', text: 'নথিতে কে ছেলে আর কে মেয়ে সবার ক্ষেত্রে লেখা নেই। তাই কাকা, মামা বা পিসির মতো আলাদা নাম দেওয়া হয়নি।' }));
  }

  /* ---------- history, documents, print ---------- */
  var letter = h('article', { class: 'letter' });
  letter.innerHTML = content.history;
  var sign = h('div', { class: 'sign', role: 'img', 'aria-label': content.signer + '-এর স্বাক্ষর' });
  function ink(el, data) { var url = 'url(' + blob(data, 'image/png') + ')'; el.style.maskImage = url; el.style.webkitMaskImage = url; }
  ink(sign, content.sign);
  letter.append(h('div', { class: 'signed' }, sign, h('p', { text: content.signer })));
  pages.history.append(h('h1', { text: 'বংশাবলির ইতিহাস' }), h('div', { class: 'cols' }, letter,
    h('section', { class: 'when' }, h('h2', { text: 'তালিকাটি যেভাবে টিকে আছে' }), h('ol', {}, content.timeline.map(function (t) { return h('li', { class: t[2] }, h('b', { text: t[0] }), h('p', { text: t[1] })); })))));

  function rich(cls, html) { var e = h('div', { class: cls }); e.innerHTML = html; return e; }
  pages.history.append(
    h('section', { class: 'more' }, h('h2', { text: 'আদি পুরুষের কথা' }), rich('letter', content.raghu)),
    h('section', { class: 'more' }, h('h2', { text: 'শুভ দীক্ষা' }), rich('letter', content.diksha)),
    h('section', { class: 'more when' }, h('h2', { text: '১৯৭১: দেশ ছাড়া ও ফেরা' }), h('ol', {}, content.exile.map(function (t) { return h('li', {}, h('b', { text: t[0] }), h('p', { text: t[1] })); }))),
    h('section', { class: 'more' }, h('h2', { text: 'মেয়েদের বিবাহের পরে, তাঁর নিজের লেখা' }), rich('letter', content.letter86)));
  var sign86 = h('div', { class: 'sign wide86', role: 'img', 'aria-label': content.signer + '-এর স্বাক্ষর, ৮/৩/৮৬ বাং' });
  ink(sign86, content.sign86);
  pages.history.lastChild.append(sign86);
  pages.kin.append(h('h1', { text: 'আত্মীয়দের বংশ' }), h('p', { class: 'lead', text: 'জন্ম তারিখাদির খাতায় পাওয়া অন্য শাখা ও আত্মীয় পরিবার।' }),
    h('div', { class: 'kins' }, content.relatives.map(function (r) { return h('section', {}, h('h2', { text: r.title }), rich('', r.html)); })));

  var docNames = Object.keys(content.docs), docPos = {};
  pages.docs.append(h('h1', { text: 'মূল নথি' }), h('p', { class: 'lead', text: 'গাছের নামগুলো এসব নথির সঙ্গে মিলিয়ে দেখা। ছবিতে চাপ দিলে বড় হবে।' }),
    h('div', { class: 'docs' }, docNames.sort(function (a, b) { return rank(a) - rank(b); }).map(function (d) {
      return docPos[d] = h('figure', { class: d[0] === 'p' ? '' : 'big' }, h('button', { type: 'button', on: { click: function () { this.parentNode.classList.toggle('full'); this.parentNode.scrollIntoView({ block: 'start' }); } } }, h('img', { src: pic(d), alt: docTitle(d), loading: 'lazy' })), h('figcaption', { text: docTitle(d) }));
    })));
  function rank(d) { return d === 'chart' ? 0 : d === 'history' ? 1 : 2 + F.order.indexOf(d); }
  function docTitle(d) { return d === 'chart' ? 'মূল বংশ-চার্ট' : d === 'history' ? 'মূল ইতিহাসের পাতা' : F.couple(d) + '-এর শাখা'; }

  pages.print.append(h('h1', { text: 'প্রিন্ট সংস্করণ' }), h('p', { class: 'lead', text: 'PDF নামিয়ে যেকোনো print-এর দোকানে দিতে পারেন।' }),
    h('ul', { class: 'files' }, content.files.map(function (f) {
      return h('li', {}, h('div', {}, h('b', { text: f.title }), h('p', { text: f.about })), h('a', { class: 'btn primary', download: f.name, href: blob(f.data, 'application/pdf'), text: 'PDF নামান' }));
    })));

  app.append(h('footer', { class: 'foot' }, h('p', { text: 'শুধু পরিবারের জন্য। সর্বশেষ হালনাগাদ ' + bn(F.updated.split('-').reverse().join('/')) + '।' }), btn('পাতা lock করুন', 'plain', function () { window.lockFamily(); })));

  /* ---------- routes ---------- */
  var view = 'tree';
  function route() {
    var r = location.hash.replace(/^#\/?/, '').split('/'), person = r[0] === 'person' && P[r[1]] ? r[1] : null;
    if (!person) view = pages[r[0]] ? r[0] : 'tree';
    if (person && view !== 'tree' && !phone.matches) view = 'tree';
    Object.keys(pages).forEach(function (v) { pages[v].hidden = v !== view; if (v === view) links[v].setAttribute('aria-current', 'page'); else links[v].removeAttribute('aria-current'); });
    var old = current; current = person;
    if (person) {
      F.up(person).forEach(function (i) { open.add(i); });
      showPerson(person); draw(); if (mode === 'tree') center(person);
    } else {
      side.hidden = true; document.body.classList.remove('with-person');
      if (old || !stage.childElementCount) draw();
      if (view === 'relation') { fa.sync(); fb.sync(); drawRel(); }
      if (view === 'docs' && docPos[r[1]]) { docPos[r[1]].classList.add('full'); docPos[r[1]].scrollIntoView(); } else if (!old) window.scrollTo(0, 0);
    }
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && current) location.hash = '#/' + view; });
  window.addEventListener('hashchange', route);
  pages.tree.hidden = false;
  setMode(mode);
  route();
};
