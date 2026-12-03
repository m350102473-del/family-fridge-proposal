/* The last photo in the withering sequence supplies both the silhouette and the ash. */
window.createAppleStage = function createAppleStage(reducedMotion, requestPaint) {
  const section = document.getElementById('scenario');
  const stage = section.querySelector('.pain-stage');
  const fruit = section.querySelector('.apple-fruit');
  const poster = fruit.querySelector('.apple-poster');
  const morph = fruit.querySelector('.apple-morph');
  const overlay = document.querySelector('.apple-ash');
  const bar = document.querySelector('.topbar');
  const pen = morph.getContext('2d');
  const ashPen = overlay.getContext('2d');
  if (!pen) return () => {};

  const clamp = n => Math.max(0, Math.min(1, n));
  function smooth(a, b, x) {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  }
  section.classList.add('apple-scroll');
  let sheet, loaded = false, lastFrame = -1;
  let ashes, skin;
  const grains = [];
  const opacity = new Float32Array(256);

  // Continuous waves give the peel an uneven fracture line, even between adjacent grains.
  function releaseAt(x, y) {
    const broad = Math.sin(x*.052 + y*.027 + Math.sin(y*.041));
    const fine = Math.sin(x*.145 - y*.087)*Math.cos(x*.061 + y*.133);
    return .31*clamp(.57*y/morph.height + .13*x/morph.width + .10 + .09*broad + .077*fine);
  }

  function prepareGrains() {
    const w = morph.width, h = morph.height, step = 6;
    ashes = document.createElement('canvas');
    ashes.width = w; ashes.height = h;
    const texture = ashes.getContext('2d', {willReadFrequently: true});
    texture.drawImage(sheet, 6*w, 6*h, w, h, 0, 0, w, h);
    const cols = Math.ceil(w / step);
    const occupied = new Uint8Array(cols * Math.ceil(h / step));
    try {
      const image = texture.getImageData(0, 0, w, h);
      const alpha = new Uint8Array(w*h), rank = new Uint8Array(w*h);
      let noise = 239;
      for (let y = 0; y < h; y++) {
        const row = Math.floor(y / step) * cols;
        for (let x = 0; x < w; x++) {
          const k = y*w+x;
          alpha[k] = image.data[k*4+3];
          if (!alpha[k]) continue;
          noise = (noise*48271) % 2147483647;
          rank[k] = 255*clamp((releaseAt(x, y) + .014*(noise/2147483647-.5))/.4);
          occupied[row + Math.floor(x/step)] = 1;
        }
      }
      skin = {image, alpha, rank};
    } catch {
      // A loose file opened locally can disallow readback. Its transparent tiles still draw correctly.
      occupied.fill(1);
    }
    // Keep the peel's luminance and restore its cutout after the neutral color pass.
    texture.globalCompositeOperation = 'color';
    texture.fillStyle = '#929292';
    texture.fillRect(0, 0, w, h);
    texture.globalCompositeOperation = 'destination-in';
    texture.drawImage(sheet, 6*w, 6*h, w, h, 0, 0, w, h);
    texture.globalCompositeOperation = 'source-atop';
    texture.fillStyle = 'rgba(150,148,143,.55)';
    texture.fillRect(0, 0, w, h);
    let seed = 284;
    const random = () => (seed = seed * 48271 % 2147483647) / 2147483647;
    texture.globalCompositeOperation = 'destination-in';
    texture.beginPath();
    for (let i = 0; i < occupied.length; i++) {
      if (!occupied[i]) continue;
      const x = (i % cols)*step, y = Math.floor(i/cols)*step;
      const width = Math.min(step, w-x), height = Math.min(step, h-y);
      const birth = releaseAt(x+width/2, y+height/2) + .012*(random()-.5);
      grains.push({x, y, width, height, birth, mass: random(), wind: random(), turn: random()*Math.PI*2});
      texture.moveTo(x + width*.04, y + height*(.22 + .32*random()));
      texture.lineTo(x + width*(.48 + .3*random()), y + height*.03);
      texture.lineTo(x + width*.98, y + height*(.49 + .27*random()));
      texture.lineTo(x + width*(.21 + .25*random()), y + height*.98);
      texture.closePath();
    }
    texture.fill();
  }

  function drawFruit(position) {
    const w = morph.width, h = morph.height;
    const first = Math.floor(position), mix = position-first;
    const tile = i => pen.drawImage(sheet, (i%7)*w, Math.floor(i/7)*h, w, h, 0, 0, w, h);
    pen.globalCompositeOperation = 'copy';
    pen.globalAlpha = 1-mix;
    tile(first);
    if (mix) {
      pen.globalCompositeOperation = 'lighter';
      pen.globalAlpha = mix;
      tile(first+1);
    }
    pen.globalAlpha = 1;
  }

  function disperse(shedding, spill, carry) {
    if (!ashes) prepareGrains();
    overlay.hidden = false;
    const box = overlay.getBoundingClientRect(), apple = fruit.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const width = Math.round(box.width*dpr), height = Math.round(box.height*dpr);
    if (overlay.width !== width || overlay.height !== height) {
      overlay.width = width; overlay.height = height;
    }
    ashPen.setTransform(width/box.width, 0, 0, height/box.height, 0, 0);
    ashPen.clearRect(0, 0, box.width, box.height);
    const scale = apple.width/morph.width;
    const left = apple.left - box.left, top = apple.top - box.top + carry;
    const clock = .40*shedding + .92*spill;
    const cloudAlpha = 1-smooth(.48, .84, spill);
    if (skin) {
      for (let i = 0; i < opacity.length; i++) opacity[i] = 1-smooth(0, .036, clock - .4*i/255);
      const {image, alpha, rank} = skin;
      for (let i = 0; i < alpha.length; i++) {
        if (alpha[i]) image.data[4*i+3] = alpha[i]*opacity[rank[i]];
      }
      pen.putImageData(image, 0, 0);
    }
    pen.globalCompositeOperation = 'destination-out';
    pen.fillStyle = '#000';
    for (const g of grains) {
      const age = clock-g.birth;
      if (age <= 0) continue;
      const loose = smooth(0, .045, age);
      if (!skin) {
        pen.globalAlpha = loose;
        pen.fillRect(g.x, g.y, g.width, g.height);
      }
      const alpha = loose * cloudAlpha * (1-smooth(.52 + .13*g.wind, 1.04, age));
      if (alpha < .01) continue;
      const drift = -.11 - .17*g.wind + .09*Math.sin(g.turn + age*7);
      const x = left + (g.x + g.width/2)*scale + box.height*age*drift;
      const y = top + (g.y + g.height/2)*scale + box.height*age*(.12 + .13*g.mass + age*(1.0 + .67*g.mass));
      const size = scale*(1-loose*(.22+.24*g.mass))*(1-.29*clamp(age));
      const fw = g.width*size, fh = g.height*size*(.66 + .30*Math.cos(g.turn+age*9));
      ashPen.globalAlpha = alpha;
      ashPen.drawImage(ashes, g.x, g.y, g.width, g.height, x-fw/2, y-fh/2, fw, fh);
    }
    pen.globalAlpha = ashPen.globalAlpha = 1;
    pen.globalCompositeOperation = 'source-over';
  }

  return function paintApple() {
    if (document.hidden) return;
    if (reducedMotion.matches) {
      overlay.hidden = morph.hidden = true; poster.hidden = false;
      lastFrame = -1;
      return;
    }
    const bounds = section.getBoundingClientRect(), view = window.innerHeight;
    if (bounds.top > view*1.55 || bounds.bottom <= bar.offsetHeight) {
      overlay.hidden = true;
      return;
    }
    if (!sheet) {
      sheet = new Image();
      sheet.onload = () => {
        morph.width = sheet.naturalWidth/7; morph.height = sheet.naturalHeight/7;
        loaded = true; requestPaint();
      };
      sheet.onerror = () => section.classList.remove('apple-scroll');
      sheet.src = morph.dataset.atlas;
      return;
    }
    if (!loaded || bounds.top >= view) {
      overlay.hidden = true;
      return;
    }
    const runway = bounds.height-stage.offsetHeight, usable = view-bar.offsetHeight;
    const pinned = runway > 1;
    const progress = pinned ? (bar.offsetHeight-bounds.top)/runway : (view*.92-bounds.top)/(view*.83);
    const spill = clamp((view-bounds.bottom)/usable);
    const position = 48*smooth(.026, .59, progress);
    const shedding = ashPen ? clamp((progress-.72)/.28) : 0;
    if (Math.abs(position-lastFrame) > .001 || shedding > 0) drawFruit(position);
    morph.hidden = false; poster.hidden = true;
    morph.style.filter = shedding > 0 ? 'grayscale('+smooth(0, .77, shedding)+')' : '';
    if (shedding > 0 && spill < .84) {
      // After the pin releases the fruit scrolls up. Detached ash keeps its viewport origin.
      disperse(shedding, spill, pinned ? Math.max(0, view-bounds.bottom) : 0);
      lastFrame = -1;
    } else {
      overlay.hidden = true;
      if (shedding > 0) morph.hidden = true;
      lastFrame = position;
    }
  };
};
