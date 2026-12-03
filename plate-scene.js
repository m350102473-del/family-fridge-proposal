/* The turntable uses a spun porcelain profile and two textured relief meshes.
   The green stalks and the higher garlic slices share the plate's rotation. */
async function createPlatedDish(T, source) {
  const [colour, field] = await Promise.all([source.texture, source.surface].map(async url => {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  }));
  const skin = new T.Texture(colour);
  skin.colorSpace = T.SRGBColorSpace;
  skin.needsUpdate = true;
  const contact = new T.Texture(field);
  contact.needsUpdate = true;

  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-389, 389, 327, -327, 1, 2500);
  camera.position.set(0, 960, 570);
  camera.lookAt(0, 32, 0);
  const turntable = new T.Group();
  scene.add(turntable);
  const vertexShader = `
    varying vec3 localPoint, worldPoint, worldNormal;
    varying vec2 surfaceUv;
    void main() {
      localPoint = position;
      surfaceUv = uv;
      worldNormal = normalize(mat3(modelMatrix) * normal);
      vec4 world = modelMatrix * vec4(position, 1.);
      worldPoint = world.xyz;
      gl_Position = projectionMatrix * viewMatrix * world;
    }`;
  const porcelain = new T.ShaderMaterial({
    vertexShader, uniforms: { contact: {value:contact} },
    fragmentShader: `
      varying vec3 localPoint, worldPoint, worldNormal;
      uniform sampler2D contact;
      void main() {
        vec3 n = normalize(worldNormal);
        vec3 light = normalize(vec3(-.51,.80,-.31));
        vec3 view = normalize(cameraPosition - worldPoint);
        float up = clamp(n.y, 0., 1.);
        float diffuse = max(0., dot(n, light));
        float glaze = pow(max(0., dot(n, normalize(light+view))), 22.);
        vec2 uv = .5 + vec2(localPoint.x,-localPoint.z)/736.;
        float shade = texture2D(contact, uv).b * up;
        vec3 body = mix(vec3(.42,.38,.32), vec3(.83,.84,.82), up);
        float radius = length(localPoint.xz);
        float wall = smoothstep(164.,303.,radius) * (1.-smoothstep(335.,349.,radius));
        float back = .5+.5*dot(normalize(worldPoint.xz+vec2(.0001)),normalize(light.xz));
        body *= (.72 + .34*diffuse) * (1. - .46*shade) * (1.-.19*wall*back*up);
        body += vec3(.085,.085,.08)*smoothstep(337.,348.,radius)*up;
        body += vec3(1.,.99,.97) * (.12*glaze + .07*pow(1.-max(0.,dot(n,view)),3.));
        gl_FragColor = vec4(body, 1.);
        #include <colorspace_fragment>
      }`
  });
  const inner = [[0,15],[120,15],[175,16],[207,18],[236,21],[258,24.5],[283,29],[307,34.8],[328,40.2],[340,42.3],[346,42.8],[349,41.9]];
  const underside = [[0,7],[105,7],[112,5],[114,1.6],[117,.6],[122,.7],[125,2.3],[126,5.5],[131,7.1],[177,8.3],[221,11.5],[264,17.2],[299,25.1],[324,32],[341,36],[347.4,37.2],[350,38.6],[350.8,40.1]];
  const profile = underside.concat([...inner].reverse()).map(([r,h])=>new T.Vector2(r,h));
  turntable.add(new T.Mesh(new T.LatheGeometry(profile,160), porcelain));

  const sample = document.createElement('canvas');
  const size = field.width;
  sample.width = size;
  sample.height = size;
  const ctx = sample.getContext('2d');
  ctx.drawImage(field,0,0);
  const pixels = ctx.getImageData(0,0,size,size).data;
  const foodMaterial = new T.ShaderMaterial({
    vertexShader, side:T.DoubleSide, uniforms:{ skin:{value:skin} },
    fragmentShader: `
      varying vec2 surfaceUv;
      varying vec3 worldNormal, worldPoint;
      uniform sampler2D skin;
      void main() {
        vec4 texel = texture2D(skin, surfaceUv);
        if (texel.a < .47) discard;
        vec3 n = normalize(worldNormal);
        vec3 light = normalize(vec3(-.51,.80,-.31));
        vec3 halfway = normalize(light + normalize(cameraPosition-worldPoint));
        float glaze = .014*pow(max(0.,dot(n,halfway)),28.);
        gl_FragColor = vec4(texel.rgb*(.89 + .14*max(0.,dot(n,light))) + glaze*sqrt(texel.rgb), 1.);
        #include <colorspace_fragment>
      }`
  });
  function bowlSurface(r) {
    let i=1;
    while (i<inner.length-1 && inner[i][0]<r) i++;
    const [r0,y0]=inner[i-1], [r1,y1]=inner[i];
    return y0+(y1-y0)*Math.min(1,(r-r0)/(r1-r0));
  }
  for (const layer of [0,1]) {
    const positions=[], uv=[], indices=[];
    const vertexAt = new Int32Array(size*size).fill(-1);
    for (let row=0; row<size; row++) {
      for (let col=0; col<size; col++) {
        const i=row*size+col;
        const elevation=pixels[4*i+layer]*.5;
        if (!elevation) continue;
        const x=col*3-368, z=row*3-368;
        vertexAt[i]=positions.length/3;
        positions.push(x,bowlSurface(Math.hypot(x,z))+elevation,z);
        uv.push((col*3+.5)/736,1-((row*3+.5)/736+layer)/2);
        if (!row || !col) continue;
        const a=vertexAt[i-size-1], b=vertexAt[i-size], c=vertexAt[i-1], d=vertexAt[i];
        if (a>=0 && b>=0 && c>=0) indices.push(a,c,b);
        if (b>=0 && c>=0) indices.push(b,c,d);
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh=new T.Mesh(geometry,foodMaterial);
    mesh.name=layer?'蒜片':'上海青';
    turntable.add(mesh);
  }
  const shadow = new T.Mesh(new T.PlaneGeometry(850,850),new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader: `varying vec2 vUv, screenPos; void main(){
      vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      screenPos=gl_Position.xy/gl_Position.w;
    }`,
    fragmentShader: `varying vec2 vUv, screenPos; void main(){
      vec2 p=(vUv-.5)*2.;
      float edge=length((p-vec2(.022,-.067))/vec2(.89,.89));
      float soft=1.-smoothstep(.68,1.1,edge);
      float foot=1.-smoothstep(.18,.62,length(p));
      float fade=(1.-smoothstep(.83,.989,abs(screenPos.y)))*(1.-smoothstep(.89,.989,abs(screenPos.x)));
      gl_FragColor=vec4(.34,.235,.15,(.21*soft+.14*foot)*fade);
    }`
  }));
  shadow.rotation.x=-Math.PI/2;
  shadow.position.y=-1;
  scene.add(shadow);
  return {scene,camera,turntable};
}

window.createPlateStage = function createPlateStage(getRenderer, drawScene) {
  const studio=document.querySelector('.meal-studio');
  const art=studio.querySelector('.plate-art');
  const guide=document.querySelector('.plate-guide');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let draw, pending, dish, sheet, fallbackCanvas, frame=0;
  let presented=false, lost=false, unavailable=false;
  let angle=0, pointer=null, lastX=0;

  async function prepareView() {
    if (!lost) {
      try {
        getRenderer();
        dish ||= await createPlatedDish(window.FridgeThree,window.plateFood);
        return degrees => {
          dish.turntable.rotation.y=-.12-degrees*Math.PI/180;
          drawScene(art,art.clientWidth,art.clientHeight,1.8,dish.scene,dish.camera);
        };
      } catch { /* Use the same dish captured at five-degree intervals. */ }
    }
    sheet ||= new Image();
    sheet.src=art.dataset.atlas;
    await sheet.decode();
    fallbackCanvas ||= document.createElement('canvas');
    fallbackCanvas.setAttribute('aria-hidden','true');
    const w=sheet.naturalWidth/9, h=sheet.naturalHeight/8;
    fallbackCanvas.width=w; fallbackCanvas.height=h;
    const pen=fallbackCanvas.getContext('2d');
    return degrees => {
      if (!fallbackCanvas.isConnected) art.append(fallbackCanvas);
      const i=Math.round(degrees/5)%72;
      pen.clearRect(0,0,w,h);
      pen.drawImage(sheet,(i%9)*w,Math.floor(i/9)*h,w,h,0,0,w,h);
    };
  }
  function controls(ready) {
    guide.hidden=!ready;
    studio.classList.toggle('interactive',ready);
    art.setAttribute('role',ready?'slider':'img');
    if (ready) {
      art.tabIndex=0;
      art.setAttribute('aria-valuemin','0');
      art.setAttribute('aria-valuemax','359');
      art.setAttribute('aria-describedby','plate-keys');
    } else {
      for (const name of ['tabindex','aria-valuemin','aria-valuemax','aria-valuenow','aria-valuetext','aria-describedby']) art.removeAttribute(name);
    }
  }
  function refresh() {
    if (!presented || document.hidden || unavailable) {
      cancelAnimationFrame(frame);
      frame=0; pointer=null;
      return;
    }
    if (draw) {
      if (!frame) frame=requestAnimationFrame(() => {
        frame=0;
        const value=Math.round(angle)%360;
        art.setAttribute('aria-valuenow',String(value));
        art.setAttribute('aria-valuetext',value+' 度');
        draw(angle);
      });
    } else if (!pending) {
      const job=prepareView();
      pending=job;
      job.then(view => {
        if (pending!==job) return;
        draw=view;
        controls(true);
        refresh();
      }).catch(() => { if (pending===job) { unavailable=true; controls(false); } });
    }
  }
  function turn(degrees) {
    angle=((degrees%360)+360)%360;
    refresh();
  }

  // The first pointer sample is an anchor. Re-entering from either edge never
  // snaps the plate back; only horizontal distance changes its yaw.
  function anchor(event) {
    if (!draw || !presented || !event.isPrimary) return;
    pointer=event.pointerId;
    lastX=event.clientX;
  }
  studio.addEventListener('pointerenter',event => { if (event.pointerType==='mouse') anchor(event); });
  studio.addEventListener('pointerdown',event => {
    if (!event.isPrimary || event.button!==0 || !draw) return;
    anchor(event);
    if (event.pointerType!=='mouse') studio.setPointerCapture(event.pointerId);
  });
  studio.addEventListener('pointermove',event => {
    if (!event.isPrimary || !draw || !presented) return;
    const hover=event.pointerType==='mouse' && !reduced.matches;
    if (!hover && !(event.buttons&1)) { pointer=null; return; }
    if (pointer!==event.pointerId) { anchor(event); return; }
    const dx=event.clientX-lastX;
    lastX=event.clientX;
    if (dx) turn(angle+180*dx/art.clientWidth);
  });
  studio.addEventListener('pointerleave',event => { if (!studio.hasPointerCapture(event.pointerId)) pointer=null; });
  studio.addEventListener('pointercancel',() => { pointer=null; });
  studio.addEventListener('pointerup',event => { if (event.pointerType!=='mouse' || reduced.matches) pointer=null; });
  art.addEventListener('keydown',event => {
    const steps={ArrowLeft:-15,ArrowDown:-15,ArrowRight:15,ArrowUp:15};
    if (!(event.key in steps) && event.key!=='Home' && event.key!=='End') return;
    event.preventDefault();
    turn(event.key==='Home'?0:event.key==='End'?359:angle+steps[event.key]);
  });
  new ResizeObserver(refresh).observe(art);
  document.addEventListener('visibilitychange',refresh);

  return {
    present(atMeal) {
      // The fridge transition translates the entire meal panel on every scroll.
      // Read its final position from the same paint that applies that transform.
      const box=atMeal ? art.getBoundingClientRect() : null;
      const onScreen=!!box && box.bottom>0 && box.top<window.innerHeight;
      if (presented!==onScreen) { presented=onScreen; refresh(); }
    },
    graphics(isLost) {
      lost=isLost; unavailable=false; pending=draw=null;
      fallbackCanvas?.remove();
      controls(false);
      refresh();
    }
  };
};
