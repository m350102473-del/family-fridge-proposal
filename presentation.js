(() => {
  'use strict';
  const root = document.documentElement;
  const body = document.body;
  const opening = document.querySelector('.journey');
  const stage = document.querySelector('.stage');
  const copy = document.querySelector('.intro-copy');
  const enterRow = copy.querySelector('.enter-row');
  const skip = document.querySelector('.skip-motion');
  const shadow = document.querySelector('.contact-shadow');
  const canvas = document.getElementById('fridge-canvas');
  const frames = document.getElementById('fridge-frames');
  const poster = document.querySelector('.fridge-poster');
  const slot = document.getElementById('tonight');
  const meal = document.querySelector('.meal-panel');
  const mealTitle = document.getElementById('meal-title');
  const reason = document.getElementById('reason');
  const bar = document.querySelector('.topbar');
  const readingStops = [slot, reason, ...document.querySelectorAll('main .chapter')];
  const wideMotion = matchMedia('(min-width: 701px) and (min-height: 500px) and (prefers-reduced-motion: no-preference)');
  const allowMotion = matchMedia('(min-height: 500px) and (prefers-reduced-motion: no-preference)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = n => Math.max(0, Math.min(1, n));
  const ease = t => t * t * (3 - 2 * t);
  const between = (a,b,p) => ease(clamp((p-a)/(b-a)));
  const docY = element => element.getBoundingClientRect().top + scrollY;
  let model = null, generation = 0, drawFrame = 0, motionFrame = 0;
  let start = 0, travel = 1, lastDraw = -1, lastProgress = 0;
  let mode = '', pendingMode = '', graphicsUnavailable = false, queuedEnter = false;
  let initialLayout = true;
  let readingStop, readingOffset = 0, viewport = '';

  async function loadPhoneDemo() {
    const demo = document.querySelector('.iphone-screen iframe[data-live-src]');
    if (!demo) return; // The single-file edition already contains its demo.
    const {localSrc, liveSrc} = demo.dataset;
    let source = localSrc;
    if (location.protocol !== 'file:' && navigator.onLine) {
      try {
        const response = await fetch(liveSrc, {method:'HEAD', referrerPolicy:'no-referrer', signal:AbortSignal.timeout(2500)});
        if (response.ok) source = liveSrc;
      } catch { /* A local copy also works on networks that block the demo host. */ }
    }
    demo.src = source;
  }

  // Both scenes project onto the same transparent canvas. Moving it to the
  // foreground figure lets the document title sit behind the real silhouette.
  let renderer, drawnWidth=0, drawnHeight=0, drawnRatio=0;
  function getRenderer() {
    if (renderer) return renderer;
    const options={alpha:true, antialias:true, powerPreference:'high-performance'};
    const context=canvas.getContext('webgl2',options);
    if (!context) throw new Error('WebGL2 unavailable');
    const T=window.FridgeThree;
    renderer=new T.WebGLRenderer({canvas,context,...options});
    renderer.setClearColor(0x000000,0);
    renderer.outputColorSpace=T.SRGBColorSpace;
    return renderer;
  }
  function drawScene(container, width, height, limit, scene, camera) {
    if (canvas.parentElement!==container) {
      if (container===stage) stage.insertBefore(canvas,frames);
      else container.appendChild(canvas);
    }
    const ratio=Math.min(window.devicePixelRatio || 1,limit);
    if (width!==drawnWidth || height!==drawnHeight || ratio!==drawnRatio) {
      renderer.setDrawingBufferSize(width,height,ratio);
      drawnWidth=width; drawnHeight=height; drawnRatio=ratio;
    }
    renderer.render(scene,camera);
  }
  const plate=window.createPlateStage?.(getRenderer,drawScene);

  const paintApple = window.createAppleStage(reduce, requestPaint);

  // These portrait frames were rendered from the same Three.js scene. Small
  // displays and machines without a 3D context can still scrub all four doors.
  async function createFrameScene() {
    const sheet = new Image();
    sheet.src = frames.dataset.atlas;
    await Promise.all([sheet.decode(),poster.decode()]);
    const ctx = frames.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable');
    const cols=6, rows=6, cellW=sheet.width/cols, cellH=sheet.height/rows;
    let width, height, closedH, initialX, initialY;
    function resize(w,h) {
      width=w; height=h;
      const density=Math.min(devicePixelRatio || 1,1.5);
      frames.width=Math.round(w*density); frames.height=Math.round(h*density);
      ctx.setTransform(frames.width/w,0,0,frames.height/h,0,0);
      const box=poster.getBoundingClientRect(), stageBox=stage.getBoundingClientRect();
      const visibleH=Math.min(box.height,box.width*poster.naturalHeight/poster.naturalWidth);
      closedH=visibleH*.992/(451/cellH);
      initialX=box.left-stageBox.left+box.width/2 + (0.5-186.5/cellW)*closedH*cellW/cellH;
      initialY=box.top-stageBox.top+box.height/2 + (0.5-241.5/cellH)*closedH;
    }
    function render(p) {
      const frame=Math.min(cols*rows-1,Math.round(p/.975*(cols*rows-1)));
      const rise=between(.005,.19,p), widen=between(.24,.52,p), ratio=cellW/cellH;
      const fullHeight=height*1.02;
      const h=closedH+(fullHeight-closedH)*rise+Math.max(0,width/ratio-fullHeight)*widen;
      const x=initialX+(width/2-initialX)*widen, y=initialY+(height/2-initialY)*rise;
      ctx.clearRect(0,0,width,height);
      ctx.drawImage(sheet,(frame%cols)*cellW,Math.floor(frame/cols)*cellH,cellW,cellH,x-h*ratio/2,y-h/2,h*ratio,h);
    }
    function release() { frames.width=1; frames.height=1; }
    return {resize,render,release};
  }

  function measure() {
    if (!model) return;
    const w = root.clientWidth, h = window.innerHeight;
    travel = Math.round(Math.min(1700, Math.max(880, h * 1.55)));
    start = docY(opening);
    root.style.setProperty('--stage-h', h + 'px');
    root.style.setProperty('--travel-distance', travel + 'px');
    model.resize(w,h);
    lastDraw = -1;
  }

  // A projector change can reflow earlier chapters before the new fridge scene is ready.
  function keepReadingPosition() {
    const size = [root.clientWidth, innerHeight, reduce.matches].join('/');
    const barHeight = bar.offsetHeight;
    if (size !== viewport && readingStop) {
      const limit = Math.max(0, readingStop.offsetHeight - innerHeight/2);
      window.scrollTo({top:docY(readingStop)-barHeight+Math.min(readingOffset,limit),behavior:'instant'});
    }
    viewport = size;
    readingStop = null;
    for (const stop of readingStops) {
      const top = stop.getBoundingClientRect().top;
      if (top > barHeight+1) break;
      readingStop = stop;
      readingOffset = barHeight-top;
    }
  }

  function paint() {
    drawFrame = 0;
    keepReadingPosition();
    paintApple();
    if (!model) {
      plate?.present(true);
      body.classList.toggle('past-opening', slot.getBoundingClientRect().top < window.innerHeight * .45);
      return;
    }
    const p = clamp((scrollY - start) / travel);
    const showMeal = between(.825,.986,p);
    const copyAlpha = 1-between(.72,.79,p);
    const controlsAlpha = 1-between(.62,.72,p);
    lastProgress = p;
    stage.style.setProperty('--copy-alpha', copyAlpha.toFixed(4));
    stage.style.setProperty('--controls-alpha', controlsAlpha.toFixed(4));
    stage.style.setProperty('--label-alpha', (between(.29,.37,p)*(1-between(.435,.525,p))).toFixed(4));
    shadow.style.opacity = 1 - between(.05,.32,p);
    stage.style.setProperty('--passage-light', between(.755,.935,p).toFixed(4));
    stage.style.setProperty('--model-alpha',(1-.80*between(.795,.945,p)).toFixed(4));
    meal.style.setProperty('--meal-alpha', showMeal.toFixed(4));
    meal.style.setProperty('--meal-offset', (Math.min(0, scrollY-start-travel) + (1-showMeal)*13).toFixed(2) + 'px');
    body.classList.toggle('meal-visible', showMeal > 0);
    body.classList.toggle('meal-ready', p >= .958);
    body.classList.toggle('past-opening', p >= .89);
    meal.inert = p < .958;
    copy.inert = copyAlpha === 0;
    enterRow.inert = skip.inert = controlsAlpha === 0;
    plate?.present(p >= .986);
    if (!document.hidden && p < .986 && (p !== lastDraw || (mode === 'webgl' && canvas.parentElement !== stage))) {
      model.render(p);
      lastDraw = p;
    }
  }
  function requestPaint() { if (!drawFrame) drawFrame = requestAnimationFrame(paint); }
  function cancelTravel() { cancelAnimationFrame(motionFrame); motionFrame = 0; queuedEnter=false; }
  function setHash(hash) {
    if (location.hash !== hash) history.pushState(null, '', hash);
  }
  function goToMeal(animate) {
    cancelTravel();
    if (animate && !model && pendingMode) { queuedEnter=true; return; }
    const target = docY(slot);
    function arrive() {
      window.scrollTo({top: target, behavior: 'instant'});
      paint();
      setHash('#tonight');
      mealTitle.focus({preventScroll:true});
    }
    if (!animate || !model || reduce.matches || Math.abs(target-scrollY)<3) {
      arrive();
      return;
    }
    const from = scrollY, began = performance.now();
    const duration = 2220 * Math.max(.45, Math.min(1, Math.abs(target-from)/travel));
    function advance(now) {
      const t = clamp((now-began)/duration);
      if (t === 1) { motionFrame = 0; arrive(); return; }
      window.scrollTo({top: from+(target-from)*ease(t), behavior:'instant'});
      motionFrame = requestAnimationFrame(advance);
    }
    motionFrame = requestAnimationFrame(advance);
  }
  document.querySelectorAll('[data-enter], [data-skip]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      goToMeal(link.hasAttribute('data-enter'));
    });
  });
  for (const event of ['wheel','touchstart','pointerdown','keydown']) {
    window.addEventListener(event, cancelTravel, {passive:true});
  }
  document.querySelector('[data-reason]').addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    reason.open = true;
    setHash('#reason');
    reason.querySelector('summary').focus({preventScroll:true});
    reason.scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'});
  });

  function restoreHash() {
    if (!location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    if (target === reason) reason.open = true;
    if (target) target.scrollIntoView({block:'start', behavior:'instant'});
  }
  function usePoster() {
    generation++;
    pendingMode = '';
    if (!model) return;
    const oldOffset = scrollY - docY(slot);
    cancelTravel();
    model.release();
    model = null;
    mode = '';
    body.classList.remove('travel-on','sequence-on','meal-visible','meal-ready');
    copy.inert = enterRow.inert = skip.inert = meal.inert = false;
    for (const prop of ['--copy-alpha','--controls-alpha','--label-alpha','--passage-light','--model-alpha','--shadow-y']) stage.style.removeProperty(prop);
    shadow.style.removeProperty('opacity');
    if (oldOffset >= 0) window.scrollTo({top:docY(slot)+oldOffset,behavior:'instant'});
    else if (lastProgress > .5) window.scrollTo({top:docY(slot),behavior:'instant'});
    else window.scrollTo({top:docY(opening),behavior:'instant'});
    paint();
  }
  async function startScene() {
    if (!allowMotion.matches) {
      usePoster();
      initialLayout = false;
      if (queuedEnter) goToMeal(false);
      return;
    }
    const want3D = wideMotion.matches && !graphicsUnavailable && window.createFridgeScene && window.FridgeThree && window.fridgeTextures;
    let desired = want3D ? 'webgl' : 'sequence';
    if (mode===desired || pendingMode===desired) return;
    const resume = model && lastProgress>0 && lastProgress<1 ? lastProgress : 0;
    if (model) usePoster();
    pendingMode=desired;
    const token = ++generation;
    try {
      let scene;
      if (desired==='webgl') {
        try { scene = await window.createFridgeScene(stage, getRenderer(), drawScene); }
        catch {
          if (token!==generation) return;
          graphicsUnavailable=true; desired='sequence'; pendingMode=desired;
        }
      }
      if (!scene) scene = await createFrameScene();
      if (token !== generation || !allowMotion.matches) { scene.release(); return; }
      const oldOffset = scrollY - docY(slot);
      model = scene;
      mode = desired;
      body.classList.toggle('sequence-on',mode==='sequence');
      measure();
      body.classList.add('travel-on');
      if (resume) window.scrollTo({top:start+resume*travel,behavior:'instant'});
      else if (initialLayout && location.hash) restoreHash();
      else if (oldOffset >= 0) window.scrollTo({top:docY(slot)+oldOffset,behavior:'instant'});
      initialLayout = false;
      paint();
      if (queuedEnter) goToMeal(true);
    } catch (error) {
      if (token === generation) {
        usePoster();
        if (queuedEnter) goToMeal(false);
      }
    } finally {
      if (token===generation) pendingMode='';
    }
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault(); graphicsUnavailable=true; plate?.graphics(true); stage.insertBefore(canvas,frames); startScene();
  });
  canvas.addEventListener('webglcontextrestored', () => { graphicsUnavailable=false; drawnWidth=0; plate?.graphics(false); startScene(); });
  wideMotion.addEventListener('change', startScene);
  allowMotion.addEventListener('change', startScene);
  reduce.addEventListener('change', requestPaint);
  window.addEventListener('resize', () => { measure(); requestPaint(); }, {passive:true});
  window.addEventListener('scroll', requestPaint, {passive:true});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) requestPaint(); });
  window.addEventListener('hashchange', () => { if (location.hash === '#reason') reason.open = true; requestPaint(); });
  if (location.hash === '#reason') reason.open = true;

  const chapterLinks = [...document.querySelectorAll('nav a')];
  function markChapter() {
    const y = window.innerHeight * .36;
    let active;
    for (const link of chapterLinks) {
      if (document.querySelector(link.hash).getBoundingClientRect().top <= y) active = link;
    }
    for (const link of chapterLinks) {
      if (link === active) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      markChapter();
      for (const entry of entries) if (entry.isIntersecting) entry.target.classList.add('entered');
    },{rootMargin:'-30% 0px -63% 0px'});
    for (const link of chapterLinks) observer.observe(document.querySelector(link.hash));
  }
  loadPhoneDemo();
  startScene();
  requestPaint();
})();
