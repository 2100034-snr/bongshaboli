/* Family data helpers, shared by the website and the print pages. */
window.Family = function (data) {
  'use strict';
  var P = data.people, root = data.root, parent = {}, depth = {}, branch = {}, order = [];
  (function walk(id, d, b) {
    depth[id] = d; branch[id] = b; order.push(id);
    kids(id).forEach(function (k, i) { parent[k] = id; walk(k, d + 1, d === 1 ? i + 1 : b); });
  })(root, 1, 0);

  function kids(id) { return P[id].kids || []; }
  function bn(n) { return String(n).replace(/\d/g, function (d) { return '০১২৩৪৫৬৭৮৯'[d]; }); }
  function ord(n) { return ['১ম', '২য়', '৩য়', '৪র্থ', '৫ম', '৬ষ্ঠ', '৭ম', '৮ম', '৯ম', '১০ম'][n - 1] || bn(n) + 'তম'; }
  function up(id) { var a = []; while (parent[id]) { id = parent[id]; a.unshift(id); } return a; }
  function count(id) { return kids(id).reduce(function (n, k) { return n + 1 + count(k); }, 0); }
  function couple(id) { return P[id].name + (P[id].spouse ? ' ও ' + P[id].spouse : ''); }
  function spouse(id) { var p = P[id]; return p.spouse ? (p.rel ? p.rel + ' ' : '') + p.spouse : ''; }

  // Gender is not written in the records, so relations are described without guessing it.
  function relation(a, b) {
    if (a === b) return null;
    var pa = up(a).concat(a), pb = up(b).concat(b), i = 0;
    while (pa[i + 1] && pa[i + 1] === pb[i + 1]) i++;
    var common = pa[i], x = pa.length - 1 - i, y = pb.length - 1 - i, A = P[a].name, B = P[b].name, text;
    var down = ['', 'সন্তান', 'নাতি বা নাতনি', 'নাতি-নাতনির সন্তান'];
    if (x === 0 || y === 0) {
      var top = x === 0 ? A : B, low = x === 0 ? B : A, n = x + y;
      text = low + ' হলেন ' + top + '-এর ' + (down[n] || bn(n) + ' পুরুষ পরের বংশধর') + '।';
    } else if (x === 1 && y === 1) text = A + ' ও ' + B + ' আপন ভাই-বোন।';
    else if (x === y) text = A + ' ও ' + B + ' একই পুরুষের তুতো ভাই-বোন, ' + (x === 2 ? 'দুজনের বাবা বা মা আপন ভাই-বোন।' : 'দুজনেই একই পূর্বপুরুষ থেকে ' + bn(x) + ' পুরুষ পরে।');
    else {
      var eld = x < y ? A : B, yng = x < y ? B : A, s = Math.min(x, y), g = Math.abs(x - y);
      if (s === 1 && g === 1) text = eld + ' হলেন ' + yng + '-এর বাবা বা মায়ের আপন ভাই বা বোন।';
      else if (s === 1 && g === 2) text = eld + ' হলেন ' + yng + '-এর দাদু, ঠাকুমা বা দিদিমার আপন ভাই বা বোন।';
      else text = eld + ' হলেন ' + yng + '-এর চেয়ে ' + bn(g) + ' পুরুষ উপরের আত্মীয়' + (g === 1 ? ', অর্থাৎ বাবা-মায়ের তুতো ভাই বা বোন।' : '।');
    }
    return { common: common, text: text, a: pa.slice(i + 1), b: pb.slice(i + 1) };
  }

  return {
    root: root, people: P, order: order, parent: parent, depth: depth, branch: branch, updated: data.updated,
    kids: kids, bn: bn, ord: ord, up: up, count: count, couple: couple, spouse: spouse, relation: relation,
    generations: Math.max.apply(null, order.map(function (i) { return depth[i]; })),
    spouses: order.filter(function (i) { return P[i].spouse; }).length
  };
};
