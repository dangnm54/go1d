// Go engine + tsumego solver. Works in node (module.exports) and in the browser (window.GoEngine).
(function (root) {
  var N = 9, EMPTY = 0, B = 1, W = 2;

  function idx(x, y) { return y * N + x; }
  function nbrs(i) {
    var x = i % N, y = (i / N) | 0, r = [];
    if (x > 0) r.push(i - 1);
    if (x < N - 1) r.push(i + 1);
    if (y > 0) r.push(i - N);
    if (y < N - 1) r.push(i + N);
    return r;
  }
  var NB = []; for (var i = 0; i < N * N; i++) NB.push(nbrs(i));
  function setN(n) { N = n; NB = []; for (var q = 0; q < N * N; q++) NB.push(nbrs(q)); api.N = n; }

  function parse(rows) {
    var b = new Int8Array(N * N);
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      var c = (rows[y] || '').charAt(x);
      b[idx(x, y)] = c === 'X' ? B : c === 'O' ? W : EMPTY;
    }
    return { b: b, ko: -1 };
  }

  // group stones and liberty count of the group containing i
  function group(b, i) {
    var col = b[i], stones = [i], seen = {}, libs = {}, nl = 0;
    seen[i] = 1;
    for (var k = 0; k < stones.length; k++) {
      var nb = NB[stones[k]];
      for (var j = 0; j < nb.length; j++) {
        var n = nb[j];
        if (b[n] === EMPTY) { if (!libs[n]) { libs[n] = 1; nl++; } }
        else if (b[n] === col && !seen[n]) { seen[n] = 1; stones.push(n); }
      }
    }
    return { stones: stones, libs: nl };
  }

  // returns {b, ko, captured:[idx...]} or null if illegal
  function play(s, i, color) {
    var b0 = s.b;
    if (b0[i] !== EMPTY) return null;
    if (i === s.ko) return null;
    var b = new Int8Array(b0);
    b[i] = color;
    var opp = color === B ? W : B, captured = [], nb = NB[i];
    for (var j = 0; j < nb.length; j++) {
      var n = nb[j];
      if (b[n] === opp) {
        var g = group(b, n);
        if (g.libs === 0) for (var k = 0; k < g.stones.length; k++) { b[g.stones[k]] = EMPTY; captured.push(g.stones[k]); }
      }
    }
    var mine = group(b, i);
    if (mine.libs === 0) return null; // suicide
    var ko = -1;
    if (captured.length === 1 && mine.stones.length === 1 && mine.libs === 1) ko = captured[0];
    return { b: b, ko: ko, captured: captured };
  }

  function key(s, color, d) {
    var str = '';
    for (var i = 0; i < s.b.length; i++) str += s.b[i];
    return str + '|' + s.ko + '|' + color + '|' + d;
  }

  // Puzzle: {rows, region:[x0,y0,x1,y1], target:[[x,y],...]} ; black to play, goal = capture ANY target stone.
  function makeSolver(p) {
    var st = parse(p.rows);
    var r = p.region || [0, 0, N - 1, N - 1];
    var cells = [];
    if (p.cells) cells = p.cells.slice();
    else for (var y = r[1]; y <= r[3]; y++) for (var x = r[0]; x <= r[2]; x++) cells.push(idx(x, y));
    var targets = p.target.map(function (t) { return idx(t[0], t[1]); });
    var memoB = {}, memoW = {};

    function captured(b) { for (var i = 0; i < targets.length; i++) if (b[targets[i]] !== W) return true; return false; }

    // black to move, can black capture within d black moves?
    function blackWins(s, d) {
      if (d <= 0) return false;
      var k = key(s, B, d); if (memoB[k] !== undefined) return memoB[k];
      var res = false;
      for (var c = 0; c < cells.length && !res; c++) {
        var s2 = play(s, cells[c], B); if (!s2) continue;
        if (captured(s2.b)) { res = true; break; }
        if (d > 1 && !whiteSurvives(s2, d - 1)) res = true;
      }
      return (memoB[k] = res);
    }
    // white to move; true if white can avoid capture within d more black moves
    function whiteSurvives(s, d) {
      var k = key(s, W, d); if (memoW[k] !== undefined) return memoW[k];
      var res = false;
      // pass
      if (!blackWins({ b: s.b, ko: -1 }, d)) res = true;
      for (var c = 0; c < cells.length && !res; c++) {
        var s2 = play(s, cells[c], W); if (!s2) continue;
        if (captured(s2.b)) continue; // (white move never captures target; safety)
        if (!blackWins(s2, d)) res = true;
      }
      return (memoW[k] = res);
    }
    // minimal d (<= maxD) in which black wins from s, or 0 if none
    function minDepth(s, maxD) { for (var d = 1; d <= maxD; d++) if (blackWins(s, d)) return d; return 0; }

    // all winning black moves from s with d moves available (cells indices)
    function winningMoves(s, d) {
      var out = [];
      for (var c = 0; c < cells.length; c++) {
        var s2 = play(s, cells[c], B); if (!s2) continue;
        if (captured(s2.b) || (d > 1 && !whiteSurvives(s2, d - 1))) out.push(cells[c]);
      }
      return out;
    }
    // White's best reply after black's winning move: survives if possible, else lasts longest;
    // ties go to the move that leaves the target group the most liberties. Passes only if no real move is legal.
    function targetLibs(b) { var best = 0; for (var i = 0; i < targets.length; i++) if (b[targets[i]] === W) { var l = group(b, targets[i]).libs; if (l > best) best = l; } return best; }
    function distToTarget(i) { var best = 99, x = i % N, y = (i / N) | 0; for (var t = 0; t < targets.length; t++) { var g = group(st.b, targets[t]); for (var k = 0; k < g.stones.length; k++) { var sx = g.stones[k] % N, sy = (g.stones[k] / N) | 0; var dd = Math.max(Math.abs(sx - x), Math.abs(sy - y)); if (dd < best) best = dd; } } return best; }
    function bestWhiteReply(s, d) {
      var best = null, bestLen = -1, bestLibs = -1, bestDist = 99, any = false;
      for (var c = 0; c < cells.length; c++) {
        var s2 = play(s, cells[c], W); if (!s2) continue; any = true;
        var len = minDepth(s2, d); // 0 = black cannot win
        if (len === 0) return { move: cells[c], survives: true, state: s2 };
        var lb = targetLibs(s2.b), dt = distToTarget(cells[c]);
        if (len > bestLen || (len === bestLen && (lb > bestLibs || (lb === bestLibs && dt < bestDist)))) { bestLen = len; bestLibs = lb; bestDist = dt; best = { move: cells[c], survives: false, state: s2, len: len }; }
      }
      if (!any) { var sp = { b: s.b, ko: -1 }; var l0 = minDepth(sp, d); return { move: -1, survives: l0 === 0, state: sp, len: l0 }; }
      return best;
    }
    // White reply that refutes a wrong black move (survives), real moves first, pass last
    function refutation(s, d) {
      var opts = cells.concat([-1]);
      for (var c = 0; c < opts.length; c++) {
        var s2 = opts[c] < 0 ? { b: s.b, ko: -1 } : play(s, opts[c], W); if (!s2) continue;
        if (!blackWins(s2, d)) return { move: opts[c], state: s2 };
      }
      return null;
    }
    return {
      start: st, cells: cells, targets: targets, captured: captured,
      blackWins: blackWins, whiteSurvives: whiteSurvives, minDepth: minDepth,
      winningMoves: winningMoves, bestWhiteReply: bestWhiteReply, refutation: refutation
    };
  }

  var api = { setN: setN, N: N, EMPTY: EMPTY, B: B, W: W, idx: idx, parse: parse, group: group, play: play, makeSolver: makeSolver };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GoEngine = api;
})(typeof window !== 'undefined' ? window : this);
