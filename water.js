// Halftone water: a live caustic pattern drawn as a dot screen behind the page.
(function () {
  var canvas = document.getElementById('water');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var CELL = 10;          // dot spacing in CSS pixels
  var SCALE = 620;        // size of one caustic tile in CSS pixels
  var TAU = Math.PI * 2;
  var w, h, dpr, cols, rows, raf = 0, start = performance.now(), last = 0;

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    cols = Math.ceil(w / CELL) + 2;
    rows = Math.ceil(h / (CELL * 0.866)) + 2;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Brightness of light on the pool floor at (x, y), 0..1.
  function caustic(x, y, time) {
    var px = ((x / SCALE) * TAU) % TAU - 250;
    var py = ((y / SCALE) * TAU) % TAU - 250;
    var ix = px, iy = py, c = 1, inten = 0.005;
    for (var n = 0; n < 4; n++) {
      var t = time * (1 - 3.5 / (n + 1));
      var nx = px + Math.cos(t - ix) + Math.sin(t + iy);
      var ny = py + Math.sin(t - iy) + Math.cos(t + ix);
      ix = nx; iy = ny;
      var a = px / (Math.sin(ix + t) / inten);
      var b = py / (Math.cos(iy + t) / inten);
      c += 1 / Math.sqrt(a * a + b * b);
    }
    c /= 4;
    c = 1.17 - Math.pow(c, 1.4);
    return Math.min(1, Math.pow(Math.abs(c), 6));
  }

  function draw(now) {
    var time = (now - start) / 1000 * 0.35 + 23;
    var drift = (now - start) / 1000 * 4; // slow current to the left
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#1b56a3';
    ctx.beginPath();
    var maxR = CELL * 0.5;
    var rh = CELL * 0.866;
    for (var r = 0; r < rows; r++) {
      var y = r * rh - CELL;
      var off = (r & 1) ? CELL / 2 : 0;
      for (var q = 0; q < cols; q++) {
        var x = q * CELL + off - CELL;
        // two layers at different scales hide the tile repeat
        var v = caustic(x + drift, y + drift * 0.3, time) * 0.65 +
                caustic(y * 1.7 - drift * 0.6 + 97, x * 1.7 + 41, time * 1.3) * 0.35;
        var swell = 0.5 + 0.5 * Math.sin(x * 0.004 + y * 0.006 + time * 0.8);
        // dots are the water, gaps are the light
        var rad = maxR * (0.78 - 0.7 * Math.min(1, v * 1.6) - 0.12 * swell);
        if (rad < 0.45) continue;
        ctx.moveTo(x + rad, y);
        ctx.arc(x, y, rad, 0, TAU);
      }
    }
    ctx.fill();
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (now - last < 1000 / 30) return; // 30 fps is plenty for water
    last = now;
    draw(now);
  }

  function run() {
    cancelAnimationFrame(raf);
    if (still.matches || document.hidden) { draw(start + 9000); return; }
    raf = requestAnimationFrame(loop);
  }

  size();
  run();
  window.addEventListener('resize', function () { size(); if (still.matches) draw(start + 9000); });
  document.addEventListener('visibilitychange', run);
  if (still.addEventListener) still.addEventListener('change', run);
})();
