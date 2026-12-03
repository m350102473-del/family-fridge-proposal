(() => {
  const view = document.querySelector('.inventory-flow');
  const canvas = view.querySelector('canvas');
  const button = document.querySelector('.flow-control');
  const foods = [...view.querySelectorAll('.flow-food')];
  const pen = canvas.getContext('2d');
  if (!pen || !('IntersectionObserver' in window)) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const doors = new Image();
  const shelves = [.395, .27, .73];
  const total = 7900, gate = 1020, transit = 4480;
  const starts = [550, 1850, 3150];
  let visible = false, loading = false, ready = false, paused = false;
  let elapsed = 0, lastTime = 0, frame = 0;

  function smooth(a, b, value) {
    const t = Math.max(0, Math.min(1, (value-a)/(b-a)));
    return t*t*(3-2*t);
  }

  function drawFood(image, i, t, w, h, cabinetWidth) {
    if (t <= 0 || t >= 1 || (t >= .47 && t <= .53)) return;
    const entering = t < .47;
    const u = entering ? t/.47 : (t-.53)/.47;
    const amount = smooth(0, 1, u);
    const mouth = w*.5 + cabinetWidth*(entering ? -.025 : .025);
    const shelf = h*shelves[i];
    let x, y, sx, sy, alpha, turn;
    if (entering) {
      x = w*.045 + (mouth-w*.045)*amount;
      y = h*.57 + (shelf-h*.57)*amount - h*.13*Math.sin(Math.PI*u);
      sx = sy = 1 - .68*smooth(.44, 1, u);
      alpha = smooth(0, .13, u)*(1-smooth(.86, 1, u));
      turn = -.17 + .27*amount;
    } else {
      x = mouth + (w*.96-mouth)*amount;
      y = shelf + (h*.58-shelf)*amount - h*.12*Math.sin(Math.PI*u);
      // The food narrows in the doorway, springs back, then recedes.
      const emerge = smooth(.02, .45, u), spring = Math.sin(Math.PI*smooth(.25, .72, u));
      sx = .20 + .79*emerge + .19*spring;
      sy = .45 + .66*smooth(0, .28, u) - .18*spring;
      alpha = smooth(0, .12, u)*(1-smooth(.67, 1, u));
      turn = -.08 + .32*amount;
    }
    const size = Math.min(w*.17, h*.33) * (i === 1 ? .90 : 1);
    const imageHeight = size*image.naturalHeight/image.naturalWidth;
    pen.save();
    pen.globalAlpha = alpha;
    pen.translate(x, y);
    pen.rotate(turn);
    pen.scale(sx, sy);
    pen.drawImage(image, -size/2, -imageHeight/2, size, imageHeight);
    pen.restore();
  }

  function draw() {
    const w = view.clientWidth, h = view.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 1.7);
    const bw = Math.round(w*dpr), bh = Math.round(h*dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw; canvas.height = bh;
    }
    pen.setTransform(bw/w, 0, 0, bh/h, 0, 0);
    pen.clearRect(0, 0, w, h);
    const frameIndex = Math.min(24, Math.round(24*elapsed/gate));
    const sw = doors.naturalWidth/5, sh = doors.naturalHeight/5;
    const fw = Math.min(w*.68, h*sw/sh), fh = fw*sh/sw;
    const fx = (w-fw)/2, fy = (h-fh)/2;
    const cabinet = () => pen.drawImage(doors, (frameIndex%5)*sw, Math.floor(frameIndex/5)*sh, sw, sh, fx, fy, fw, fh);
    cabinet();
    foods.forEach((image, i) => drawFood(image, i, (elapsed-starts[i])/transit, w, h, fw));
    if (elapsed >= gate && elapsed < starts[2]+transit) {
      // The original open door linings occlude the food as it crosses each threshold.
      pen.save(); pen.beginPath();
      pen.rect(fx, fy, fw*.267, fh); pen.rect(fx+fw*.733, fy, fw*.267, fh);
      pen.clip(); cabinet(); pen.restore();
    }
  }

  function tick(now) {
    elapsed = Math.min(total, elapsed + now-lastTime);
    lastTime = now;
    draw();
    if (elapsed < total) frame = requestAnimationFrame(tick);
    else { frame = 0; button.textContent = '重播动画'; }
  }

  function sync() {
    const playable = ready && !reduced.matches;
    view.classList.toggle('playable', playable);
    canvas.hidden = button.hidden = !playable;
    if (visible && !loading && !ready && !reduced.matches) {
      loading = true;
      doors.src = canvas.dataset.atlas;
      Promise.all([doors.decode(), ...foods.map(image => image.decode())]).then(() => {
        ready = true; sync();
      }).catch(() => { /* The open cabinet and food cutouts remain visible. */ });
    }
    if (playable) {
      draw();
      button.textContent = elapsed >= total ? '重播动画' : paused ? '继续播放' : '暂停动画';
    }
    const run = playable && visible && !document.hidden && !paused && elapsed < total;
    if (run && !frame) {
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!run && frame) {
      cancelAnimationFrame(frame); frame = 0;
    }
  }

  button.addEventListener('click', () => {
    if (elapsed >= total) { elapsed = 0; paused = false; }
    else paused = !paused;
    sync();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .45;
    sync();
  }, {threshold: [0, .45]}).observe(view);
  window.addEventListener('resize', () => { if (ready && !reduced.matches) draw(); }, {passive:true});
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
})();
