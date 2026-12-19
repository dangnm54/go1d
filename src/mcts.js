// Monte-Carlo tree search bot for 9x9 and 13x13 Go (levels 3-5 and the coach). UMD: window.GoMC / module.exports
(function (root) {
  var N = 9, NN = 81, EMPTY = 0, B = 1, W = 2;
  var NB = [], DG = [], EDGE = [], mark, lmark, grp, tmp, stamp = 1, gl = 0, KO = -1;
  function setN(n) {
    N = n; NN = n * n; NB = []; DG = []; EDGE = [];
    for (var i = 0; i < NN; i++) {
      var x = i % N, y = (i / N) | 0, a = [], d = [];
      if (x > 0) a.push(i - 1); if (x < N - 1) a.push(i + 1); if (y > 0) a.push(i - N); if (y < N - 1) a.push(i + N);
      if (x > 0 && y > 0) d.push(i - N - 1); if (x < N - 1 && y > 0) d.push(i - N + 1); if (x > 0 && y < N - 1) d.push(i + N - 1); if (x < N - 1 && y < N - 1) d.push(i + N + 1);
      NB.push(a); DG.push(d); EDGE.push(Math.min(x, y, N - 1 - x, N - 1 - y));
    }
    mark = new Int32Array(NN); lmark = new Int32Array(NN); grp = new Int16Array(NN); tmp = new Int8Array(NN); stamp = 1;
  }
  setN(9);
  function group(b, i) { // fills grp[0..gl), returns liberties
    var c = b[i], libs = 0; stamp++; gl = 0; grp[gl++] = i; mark[i] = stamp;
    for (var k = 0; k < gl; k++) { var o = NB[grp[k]]; for (var j = 0; j < o.length; j++) { var n = o[j], v = b[n];
      if (v === EMPTY) { if (lmark[n] !== stamp) { lmark[n] = stamp; libs++; } }
      else if (v === c && mark[n] !== stamp) { mark[n] = stamp; grp[gl++] = n; } } }
    return libs;
  }
  // returns captured count (>=0) or -1 if illegal. Sets KO.
  function play(b, i, c, ko) {
    if (b[i] !== EMPTY || i === ko) return -1;
    b[i] = c; var opp = 3 - c, cap = 0, capIdx = -1, o = NB[i];
    for (var j = 0; j < o.length; j++) { var n = o[j];
      if (b[n] === opp && group(b, n) === 0) { cap += gl; for (var k = 0; k < gl; k++) { capIdx = grp[k]; b[capIdx] = EMPTY; } } }
    var libs = group(b, i);
    if (libs === 0) { b[i] = EMPTY; return -1; }
    KO = (cap === 1 && gl === 1 && libs === 1) ? capIdx : -1;
    return cap;
  }
  function isEye(b, i, c) {
    var o = NB[i]; for (var k = 0; k < o.length; k++) if (b[o[k]] !== c) return false;
    var opp = 3 - c, d = DG[i], bad = 0; for (var j = 0; j < d.length; j++) if (b[d[j]] === opp) bad++;
    return o.length < 4 ? bad === 0 : bad < 2;
  }
  function areaScore(b) { // black - white (no komi); empty regions count for the single colour that touches them
    var bl = 0, wh = 0; stamp++;
    for (var i = 0; i < NN; i++) {
      var v = b[i]; if (v === B) bl++; else if (v === W) wh++;
      else if (mark[i] !== stamp) { var sz = 0, tb = 0, tw = 0; grp[0] = i; var n2 = 1; mark[i] = stamp;
        for (var k = 0; k < n2; k++) { sz++; var o = NB[grp[k]]; for (var j = 0; j < o.length; j++) { var n = o[j], u = b[n]; if (u === EMPTY) { if (mark[n] !== stamp) { mark[n] = stamp; grp[n2++] = n; } } else if (u === B) tb = 1; else tw = 1; } }
        if (tb && !tw) bl += sz; else if (tw && !tb) wh += sz; }
    }
    return bl - wh;
  }
  function cheb(a, b) { return Math.max(Math.abs(a % N - b % N), Math.abs(((a / N) | 0) - ((b / N) | 0))); }
  // does playing i leave my own group with a single liberty (and capture nothing)? board must be a scratch copy
  function selfAtari(b, i, c, ko) { tmp.set(b); var cp = play(b, i, c, ko); var bad = cp === 0 && group(b, i) === 1; b.set(tmp); return bad; }

  // ---- prior: cheap shape knowledge used to order and limit the moves the tree tries
  function prior(b, i, c, moveCount, near) {
    var e = EDGE[i], h = 0, opp = 3 - c;
    if (e === 0) h -= 3.2; else if (e === 1) h -= moveCount < 24 ? 1.6 : 0.5; else if (e === 2 || e === 3) h += moveCount < 12 ? 1.2 : 0.4;
    if (moveCount < 6 && (e === 2 || e === 3)) { var x = i % N, y = (i / N) | 0; if (Math.abs(x - (N - 1) / 2) >= 2 && Math.abs(y - (N - 1) / 2) >= 2) h += 0.8; }
    if (near) { if (near[i]) h += 0.7; else if (moveCount > 8) h -= 1.4; }
    var o = NB[i];
    for (var j = 0; j < o.length; j++) { var n = o[j], v = b[n];
      if (v === opp) { var l = group(b, n); if (l === 1) h += 3.4 + Math.min(gl, 6) * 0.2; else if (l === 2) h += 1.2; }
      else if (v === c) { var l2 = group(b, n); if (l2 === 1) h += 2.6; else if (l2 === 2) h += 0.4; } }
    return h;
  }
  var nearMask = null;
  function buildNear(b) { // 1 for every point within 2 of a stone; null when the board is empty
    var any = false; if (!nearMask || nearMask.length !== NN) nearMask = new Uint8Array(NN); else nearMask.fill(0);
    for (var k = 0; k < NN; k++) if (b[k]) { any = true; var x = k % N, y = (k / N) | 0;
      for (var dy = -2; dy <= 2; dy++) { var yy = y + dy; if (yy < 0 || yy >= N) continue; for (var dx = -2; dx <= 2; dx++) { var xx = x + dx; if (xx >= 0 && xx < N) nearMask[yy * N + xx] = 1; } } }
    return any ? nearMask : null;
  }

  // random playout; returns area score (black - white) after playout. heavy=true uses atari + local-response heuristics
  function playout(b, ko, color, heavy, maxMoves, lastMove) {
    var passes = 0, last = lastMove == null ? -1 : lastMove, moves = 0;
    while (passes < 2 && moves < maxMoves) {
      var mv = -1, opp = 3 - color;
      if (heavy && last >= 0) {
        var o = NB[last];
        for (var j = 0; j < o.length && mv < 0; j++) { var n = o[j];
          if (b[n] === color && group(b, n) === 1) { // my group in atari: extend
            for (var k = 0; k < gl && mv < 0; k++) { var q = grp[k], oq = NB[q]; for (var t = 0; t < oq.length; t++) if (b[oq[t]] === EMPTY) { mv = oq[t]; break; } }
          } else if (b[n] === opp && group(b, n) === 1) { // opponent group in atari: capture
            for (var k2 = 0; k2 < gl && mv < 0; k2++) { var q2 = grp[k2], oq2 = NB[q2]; for (var t2 = 0; t2 < oq2.length; t2++) if (b[oq2[t2]] === EMPTY) { mv = oq2[t2]; break; } }
          } }
        if (mv >= 0) { tmp.set(b); var cp = play(b, mv, color, ko); if (cp < 0) { mv = -1; } else { if (cp === 0 && group(b, mv) === 1 && Math.random() < 0.9) { b.set(tmp); mv = -1; } } }
        if (mv >= 0) { ko = KO; last = mv; color = opp; moves++; passes = 0; continue; }
        if (Math.random() < 0.3) { // local reply next to the last move
          var cand = NB[last].concat(DG[last]), st = (Math.random() * cand.length) | 0;
          for (var u = 0; u < cand.length; u++) { var ci = cand[(st + u) % cand.length]; if (b[ci] !== EMPTY || ci === ko || isEye(b, ci, color)) continue;
            tmp.set(b); var cl = play(b, ci, color, ko); if (cl < 0) continue;
            if (cl === 0 && group(b, ci) === 1) { b.set(tmp); continue; }
            mv = ci; break; }
          if (mv >= 0) { ko = KO; last = mv; color = opp; moves++; passes = 0; continue; }
        }
      }
      var start = (Math.random() * NN) | 0, found = false;
      for (var s = 0; s < NN && !found; s++) { var i = (start + s) % NN; if (b[i] !== EMPTY || i === ko) continue; if (isEye(b, i, color)) continue;
        if (heavy) tmp.set(b);
        var c2 = play(b, i, color, ko); if (c2 < 0) continue;
        if (heavy && c2 === 0 && group(b, i) === 1 && Math.random() < 0.9) { b.set(tmp); continue; } // avoid self-atari
        mv = i; found = true; }
      if (found) { ko = KO; last = mv; passes = 0; } else { ko = -1; last = -1; passes++; }
      color = opp; moves++;
    }
    return areaScore(b);
  }
  function Node(move, color, parent) { this.move = move; this.color = color; this.parent = parent; this.kids = []; this.untried = null; this.w = 0; this.n = 0; }

  var LEVELS = { 3: {iters: 900, ms: 800, heavy: false, widen: 1.0}, 4: {iters: 4000, ms: 2600, heavy: true, widen: 1.3}, 5: {iters: 12000, ms: 5500, heavy: true, widen: 1.5} };
  // color = player to move at root. returns move index or -1 for pass. Details of the search go to pick.last
  function pick(s, color, level, last, moveCount, oppPassed, komi, opts) {
    opts = opts || {};
    var L = LEVELS[level >= 5 ? 5 : level >= 4 ? 4 : 3], sc = NN > 81 ? 1.1 : 1;
    var heavy = opts.heavy != null ? opts.heavy : L.heavy, iters = opts.iters || L.iters, ms = opts.ms || Math.round(L.ms * sc), widen = opts.widen || L.widen;
    var root0 = s.b; komi = komi == null ? 7 : komi;
    if (oppPassed) { var sc0 = areaScore(root0) - komi, lead = color === B ? sc0 : -sc0; if (lead > 0) return -1; }
    var root = new Node(-1, 3 - color, null), t0 = Date.now(), b = new Int8Array(NN), it = 0, maxMoves = NN * 2;
    function legalList(bb, c, ko, mc) {
      var a = [], near = buildNear(bb);
      for (var i = 0; i < NN; i++) if (bb[i] === EMPTY && i !== ko && !isEye(bb, i, c)) a.push({i: i, h: prior(bb, i, c, mc, near) + Math.random() * 0.35});
      a.sort(function (p, q) { return p.h - q.h; }); // best at the end, popped first
      return a.map(function (p) { return p.i; });
    }
    var rootKo = s.ko;
    while (it < iters && (it & 15 || Date.now() - t0 < ms)) {
      it++; b.set(root0); var ko = rootKo, node = root, c = color, depth = 0;
      // selection (progressive widening: only the best-ranked moves are tried at first)
      while (true) {
        if (!node.untried) node.untried = legalList(b, c, ko, moveCount + depth);
        var cap = 3 + Math.floor(Math.sqrt(node.n) * widen);
        if (node.untried.length && node.kids.length < cap) break;
        if (!node.kids.length) break;
        var best = null, bv = -1, lg = Math.log(node.n + 1);
        for (var k = 0; k < node.kids.length; k++) { var ch = node.kids[k], v = ch.w / (ch.n + 1e-9) + 0.5 * Math.sqrt(lg / (ch.n + 1e-9)); if (v > bv) { bv = v; best = ch; } }
        var r = play(b, best.move, c, ko); if (r < 0) { node.kids.splice(node.kids.indexOf(best), 1); continue; }
        ko = KO; node = best; c = 3 - c; depth++;
      }
      // expansion
      while (node.untried && node.untried.length && node.kids.length < 3 + Math.floor(Math.sqrt(node.n) * widen)) {
        var mv = node.untried.pop();
        if (heavy && selfAtari(b, mv, c, ko) && Math.random() < 0.9) continue;
        var r2 = play(b, mv, c, ko); if (r2 < 0) continue;
        ko = KO; var kid = new Node(mv, c, node); node.kids.push(kid); node = kid; c = 3 - c; break;
      }
      var res = playout(b, ko, c, heavy, maxMoves, node.move) - komi; // black perspective (black - white - komi)
      // backprop: node.color = player who just moved into node
      while (node) { var win = node.color === B ? (res > 0 ? 1 : 0) : (res < 0 ? 1 : 0); node.n++; node.w += win; node = node.parent; }
    }
    var kids = root.kids.slice().sort(function (p, q) { return q.n - p.n; });
    var top = kids.slice(0, 4).map(function (k) { return {move: k.move, n: k.n, wr: k.n ? k.w / k.n : 0}; });
    pick.last = { iters: it, winrate: top.length ? top[0].wr : 0.5, top: top };
    if (!kids.length) return -1;
    var bestKid = kids[0];
    /* White never passes just because it is losing: it plays on until no legal move is left (it only passes when you passed and it is ahead). */
    return bestKid.move;
  }
  var api = { setN: setN, pick: pick, areaScore: areaScore, play: play, isEye: isEye, LEVELS: LEVELS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GoMC = api;
})(typeof window !== 'undefined' ? window : this);
