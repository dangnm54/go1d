// Beginner Go bot (levels 1-3) + area scoring. UMD: window.GoBot / module.exports
(function (root) {
  var E = (typeof module !== 'undefined' && module.exports) ? require('./engine.js') : root.GoEngine;
  var N = 9, B = 1, W = 2;
  function nb(i) { var x = i % N, y = (i / N) | 0, r = []; if (x > 0) r.push(i - 1); if (x < N - 1) r.push(i + 1); if (y > 0) r.push(i - N); if (y < N - 1) r.push(i + N); return r; }
  function diag(i) { var x = i % N, y = (i / N) | 0, r = []; [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function (d) { var a = x + d[0], c = y + d[1]; if (a >= 0 && a < N && c >= 0 && c < N) r.push(c * N + a); }); return r; }
  function cheb(a, b) { return Math.max(Math.abs(a % N - b % N), Math.abs(((a / N) | 0) - ((b / N) | 0))); }
  function isEye(b, i, c) {
    if (b[i]) return false; var o = nb(i);
    for (var k = 0; k < o.length; k++) if (b[o[k]] !== c) return false;
    var opp = c === B ? W : B, d = diag(i), bad = 0;
    for (var j = 0; j < d.length; j++) if (b[d[j]] === opp) bad++;
    return o.length < 4 ? bad === 0 : bad < 2;
  }
  // Chinese area scoring. Dead stones are NOT removed (play on until clear).
  function score(b, komi) {
    var black = 0, white = 0, seen = {};
    for (var i = 0; i < N * N; i++) {
      if (b[i] === B) black++; else if (b[i] === W) white++;
      else if (!seen[i]) {
        var st = [i], touchB = false, touchW = false; seen[i] = 1;
        for (var k = 0; k < st.length; k++) { var o = nb(st[k]); for (var j = 0; j < o.length; j++) { var n = o[j]; if (b[n] === 0) { if (!seen[n]) { seen[n] = 1; st.push(n); } } else if (b[n] === B) touchB = true; else touchW = true; } }
        if (touchB && !touchW) black += st.length; else if (touchW && !touchB) white += st.length;
      }
    }
    return { black: black, white: white, komi: komi, diff: black - white - komi };
  }
  var STAR = { 20: 1, 24: 1, 56: 1, 60: 1, 40: 1 }; // C7,G7,C3,G3,E5
  function setN(n) {
    N = n; STAR = {};
    var p = n === 13 ? [[3,3],[9,3],[3,9],[9,9],[6,6]] : [[2,2],[6,2],[2,6],[6,6],[4,4]];
    p.forEach(function (q) { STAR[q[1] * n + q[0]] = 1; });
  }
  function pick(s, color, level, last, moveCount, oppPassed, komi) {
    var b = s.b, opp = color === B ? W : B, cands = [];
    if (oppPassed) { var sc = score(b, komi || 0); var myLead = color === W ? -sc.diff : sc.diff; if (myLead > 0 && level >= 2) return -1; }
    var atari = []; if (level >= 2) { var seenG = {}; for (var q = 0; q < N * N; q++) if (b[q] === color && !seenG[q]) { var g = E.group(b, q); g.stones.forEach(function (x) { seenG[x] = 1; }); if (g.libs === 1) atari.push({ rep: q, size: g.stones.length }); } }
    var noise = level === 1 ? 12 : level === 2 ? 4 : 1.2;
    for (var i = 0; i < N * N; i++) {
      if (b[i]) continue; var s2 = E.play(s, i, color); if (!s2) continue; if (isEye(b, i, color)) continue;
      var v = 0, caps = s2.captured.length;
      if (caps && !(level === 1 && Math.random() < 0.3)) v += caps * 6;
      if (level >= 2) {
        atari.forEach(function (a) { if (s2.b[a.rep] === color && E.group(s2.b, a.rep).libs >= 2) v += 7 + a.size; });
        var seenO = {}; nb(i).forEach(function (n) { if (s2.b[n] === opp && !seenO[n]) { var g2 = E.group(s2.b, n); g2.stones.forEach(function (x) { seenO[x] = 1; }); if (g2.libs === 1) v += 4 + g2.stones.length; else if (g2.libs === 2) v += 1.2; } });
        var me = E.group(s2.b, i); if (me.libs === 1 && !caps) v -= 6 + me.stones.length * 2;
        var x0 = i % N, y0 = (i / N) | 0, edge = (x0 === 0 || x0 === N - 1 ? 1 : 0) + (y0 === 0 || y0 === N - 1 ? 1 : 0);
        if (edge && !caps) v -= 2.5 * edge; else if ((x0 === 1 || x0 === N - 2 || y0 === 1 || y0 === N - 2) && !caps) v -= 0.8;
        if (moveCount < 8 && STAR[i]) v += 4;
      }
      if (last >= 0) v -= 0.25 * cheb(i, last);
      if (level >= 2 && moveCount >= 4) { var near = false; for (var k = 0; k < N * N && !near; k++) if (b[k] && cheb(i, k) <= 2) near = true; if (!near) v -= 1.5; }
      cands.push({ i: i, v: v + Math.random() * noise, s2: s2, base: v });
    }
    if (!cands.length) return -1;
    cands.sort(function (a, c) { return c.v - a.v; });
    if (level >= 3) {
      var top = cands.slice(0, 6);
      top.forEach(function (c) { var worst = 0; for (var j = 0; j < N * N; j++) { if (c.s2.b[j]) continue; var s3 = E.play(c.s2, j, opp); if (s3 && s3.captured.length > worst) worst = s3.captured.length; } c.v -= worst * 5; });
      top.sort(function (a, c) { return c.v - a.v; }); cands = top.concat(cands.slice(6));
    }
    return cands[0].i;
  }
  var api = { setN: setN, pick: pick, score: score, isEye: isEye };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GoBot = api;
})(typeof window !== 'undefined' ? window : this);
