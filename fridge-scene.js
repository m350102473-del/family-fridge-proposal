/* Cabinet and door-liner measurements come from the open view in 87.PNG.
   The four hinges use a closed rest pose and share the camera's scroll clock. */
window.createFridgeScene = async function createFridgeScene(stage, renderer, drawScene) {
  const T = window.FridgeThree;
  const imageWidth = 932, imageHeight = 948;
  const cx = 438, cy = 475, focal = 1230, referenceZ = 7.8;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(44, 1, .018, 35);
  const materials = new Map();
  const cabinet = new Map();
  let batches = cabinet;
  const textures = [];
  const doors = [];

  function release() {
    scene.traverse(object => object.geometry?.dispose());
    for (const mat of materials.values()) mat.dispose();
    for (const texture of textures) texture.dispose();
  }

  async function photograph(key, crop = [0, 0, imageWidth, imageHeight]) {
    const img = new Image();
    img.src = window.fridgeTextures[key];
    await img.decode();
    const tex = new T.Texture(img);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    tex.needsUpdate = true;
    textures.push(tex);
    // Project the original photograph onto each physical surface from its
    // original viewpoint. The presentation camera can then move independently.
    const mat = new T.ShaderMaterial({
      uniforms: { picture: { value: tex }, cropOrigin: { value: new T.Vector2(crop[0], crop[1]) }, cropSize: { value: new T.Vector2(crop[2], crop[3]) } },
      side: T.DoubleSide,
      vertexShader: `
        attribute vec3 photoPosition;
        varying vec3 capture;
        void main() {
          float d = ${referenceZ.toFixed(2)} - photoPosition.z;
          capture = vec3(${cx.toFixed(1)} * d + ${focal.toFixed(1)} * photoPosition.x,
                         ${cy.toFixed(1)} * d - ${focal.toFixed(1)} * photoPosition.y, d);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform sampler2D picture;
        uniform vec2 cropOrigin, cropSize;
        varying vec3 capture;
        void main() {
          vec2 uv = (capture.xy / capture.z - cropOrigin) / cropSize;
          vec4 texel = texture2D(picture, vec2(uv.x, 1.0 - uv.y));
          if (texel.a < 0.38) discard;
          gl_FragColor = vec4(texel.rgb, 1.0);
          #include <colorspace_fragment>
        }`
    });
    materials.set(key, mat);
    batches.set(key, []);
  }

  try {
    await Promise.all([photograph('empty'), photograph('stocked'), photograph('rear', [288, 171, 293, 236]), photograph('food')]);
  } catch (error) {
    release();
    throw error;
  }
  function solid(key, color, opacity = 1) {
    const material = new T.MeshBasicMaterial({ color, side: T.DoubleSide, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
    materials.set(key, material);
    batches.set(key, []);
  }
  solid('graphite', 0x343739);
  solid('gasket', 0x222428);
  solid('steel', 0x626c70);
  solid('box-side', 0x827e72);
  solid('glass', 0xa7bcc1, .13);
  // Oblique views expose interior metal beyond the sliver captured in the
  // frontal photo. Its rolled channels follow the actual depth of the cavity.
  materials.set('lining',new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:`varying vec3 cabinetPoint;
      void main(){ cabinetPoint=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader:`varying vec3 cabinetPoint;
      void main(){
        float depth=clamp((cabinetPoint.z+.92)/1.18,0.,1.);
        float reflection=exp(-pow((depth-.68)/.27,2.));
        float channel=exp(-pow((depth-.19)/.014,2.));
        float lip=exp(-pow((depth-.169)/.009,2.));
        float grain=.0025*sin(cabinetPoint.y*1540.+2.*sin(depth*31.));
        vec3 finish=mix(vec3(.18,.20,.212),vec3(.31,.334,.345),reflection);
        gl_FragColor=vec4(finish+vec3(.043*depth-.064*channel+.038*lip+grain),1.);
      }`
  }));
  batches.set('lining',[]);

  function point(u, v, z) {
    const scale = (referenceZ - z) / focal;
    return [(u - cx) * scale, (cy - v) * scale, z];
  }
  function quad(key, a, b, c, d) {
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  function panel(key, ...coordinates) {
    quad(key, ...coordinates.map(([u, v, z]) => point(u, v, z)));
  }
  function rectangle(key, x1, y1, x2, y2, z) {
    panel(key, [x1,y1,z], [x2,y1,z], [x2,y2,z], [x1,y2,z]);
  }
  function withDepth(key, corners, depth, edge = 'graphite') {
    const front = corners.map(([u, v, z]) => point(u, v, z));
    const back = front.map(([x, y, z]) => [x, y, z - depth]);
    quad(key, ...front);
    for (let i = 0; i < 4; i++) {
      const n = (i + 1) % 4;
      quad(edge, front[i], back[i], back[n], front[n]);
    }
    quad(edge, back[3], back[2], back[1], back[0]);
  }
  function block(key, x1, y1, x2, y2, z, depth, edge) {
    withDepth(key, [[x1,y1,z],[x2,y1,z],[x2,y2,z],[x1,y2,z]], depth, edge);
  }
  function mirror(corners) { return corners.map(([u, v, z]) => [2 * cx - u, v, z]); }

  // The inside is a five-sided cavity. The back, sides, ceiling and floor
  // remain visible after the camera has passed the leading shelf edges.
  const front = .26, rear = -.92;
  rectangle('rear', 289, 177, 580, 404, rear);
  rectangle('gasket', 289, 404, 580, 520, rear);
  panel('lining', [271,142,front], [300,183,rear], [300,508,rear], [271,524,front]);
  panel('lining', [599,142,front], [572,183,rear], [572,508,rear], [599,524,front]);
  panel('empty', [270,141,front], [600,141,front], [574,189,rear], [297,189,rear]);
  panel('empty', [271,524,front], [599,524,front], [572,507,rear], [299,507,rear]);
  block('empty', 254,114,619,143,front,.94);
  block('empty', 260,142,276,534,front,.08,'gasket');
  block('empty', 591,142,613,534,front,.08,'gasket');
  block('empty', 257,520,617,552,front+.02,1.0);
  block('empty', 257,550,615,870,front-.09,1.0);
  block('empty', 280,849,589,870,front,.70);

  // Tempered shelves have a photographed metal lip and a translucent top
  // extending into the cavity. Sight lines between them stay open.
  for (const [y, thickness] of [[217,6],[296,6],[369,6]]) {
    const left = point(275,y,.27), right = point(595,y,.27);
    quad('glass', left, right, [right[0],right[1],rear], [left[0],left[1],rear]);
    block('stocked', 275,y,595,y+thickness,.28,.036,'steel');
  }

  // Rigid packaging has solid sides. A shallow curved mesh carries the
  // silhouette of irregular food and bottles without closing the spaces around it.
  function relief(x1, y1, x2, y2, base, bulge, slope = 0, cols = 9, rows = 6) {
    const vertex = (c,r) => {
      const u=c/cols, v=r/rows;
      const z=base+slope*(u-.5)+bulge*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
      return point(x1+(x2-x1)*u, y1+(y2-y1)*v, z);
    };
    for (let c=0;c<cols;c++) for (let r=0;r<rows;r++) {
      quad('food',vertex(c,r),vertex(c+1,r),vertex(c+1,r+1),vertex(c,r+1));
    }
  }
  for (const [x1,x2,top,z] of [[282,308,189,-.15],[309,332,181,-.08],[333,359,189,-.10],[360,385,182,-.10],[386,409,181,-.12],[410,436,182,-.16],[440,468,182,-.09],[469,496,182,-.13],[502,543,165,-.16],[545,588,181,-.18]]) {
    const onShelf = .20 + (z + .12) * .35;
    relief(x1-1,top-3,x2+1,220,onShelf,.014,0,3,3);
    block('stocked',x1+2,top+8,x2-2,217,onShelf-.018,.10,'box-side');
  }
  relief(287,248,361,298,.165,.070);
  relief(362,271,435,299,.18,.045);
  relief(447,251,571,299,.15,.068);
  relief(298,317,385,371,.15,.064);
  relief(396,322,478,371,.16,.063);
  relief(479,320,573,370,.14,.060);

  // Produce sits behind the two crisper windows; outer frames and freezer
  // drawer fronts have separate depths, including the centre divider.
  rectangle('empty',282,375,590,520,-.22);
  relief(291,383,428,453,-.01,.18);
  relief(448,382,582,453,-.01,.19);
  for (const [x1,x2] of [[284,436],[440,588]]) {
    block('empty',x1,373,x2,380,.29,.13);
    block('empty',x1,378,x1+7,455,.29,.13);
    block('empty',x2-6,378,x2,455,.29,.13);
    rectangle('glass',x1+7,380,x2-6,451,.26);
    block('stocked',x1,451,x2,519,.30,.23);
    for (const [y1,y2] of [[558,633],[639,743],[750,850]]) block('stocked',x1,y1,x2,y2,.31,.34);
  }
  block('empty',427,554,449,851,.33,.29,'gasket');
  block('gasket',267,860,608,879,.13,.35);

  function makeMeshes(parts, parent, doorLocal) {
    for (const [key, positions] of parts) {
      if (!positions.length) continue;
      const geometry = new T.BufferGeometry();
      const capture = new T.Float32BufferAttribute(positions,3);
      let vertices = capture;
      if (doorLocal) {
        const local = new Float32Array(positions.length);
        for (let i=0; i<positions.length; i+=3) local.set(doorLocal(positions[i],positions[i+1],positions[i+2]),i);
        vertices = new T.Float32BufferAttribute(local,3);
      }
      geometry.setAttribute('position',vertices);
      if (materials.get(key).uniforms?.picture) geometry.setAttribute('photoPosition',capture);
      const mesh = new T.Mesh(geometry,materials.get(key));
      mesh.name = key;
      if (key === 'glass') mesh.renderOrder = 2;
      parent.add(mesh);
    }
  }
  makeMeshes(cabinet,scene);

  // Analytic studio reflections follow the surface normals around the rolled
  // edges and turn with the doors. No environment-map download is needed.
  function metal(base, shine) {
    return new T.ShaderMaterial({
      uniforms: { base: {value:new T.Vector3(...base)}, shine: {value:shine} },
      vertexShader: `
        varying vec3 surface, worldPoint, worldNormal;
        void main() {
          surface = position;
          vec4 world = modelMatrix * vec4(position,1.);
          worldPoint = world.xyz;
          worldNormal = mat3(modelMatrix) * normal;
          gl_Position = projectionMatrix * viewMatrix * world;
        }`,
      fragmentShader: `
        uniform vec3 base;
        uniform float shine;
        varying vec3 surface, worldPoint, worldNormal;
        void main() {
          vec3 n=normalize(worldNormal), eye=normalize(cameraPosition-worldPoint);
          vec3 ray=reflect(-eye,n);
          float u=ray.x+.37*ray.y;
          float softbox=exp(-pow((u+.24)/.23,2.));
          float strip=exp(-pow((u+.33)/.055,2.));
          float rim=exp(-pow((abs(ray.x)-.89)/.14,2.));
          float bounce=.5+.5*ray.y;
          float edge=pow(1.-max(0.,dot(eye,n)),3.);
          float brushed=.0035*sin(surface.y*427.+sin(surface.x*21.))/(1.+fwidth(surface.y*427.));
          vec3 reflection=vec3(.99,.96,.89)*(.42*softbox+.13*strip+.18*bounce)
                         +vec3(.83,.88,.91)*(.44*rim+.17*edge);
          gl_FragColor=vec4(base+shine*reflection+brushed,1.);
        }`
    });
  }
  materials.set('door-metal',metal([.117,.126,.133],.48));
  materials.set('body-metal',metal([.079,.086,.089],.35));
  materials.set('handle-metal',metal([.235,.241,.245],.77));
  materials.set('control-glass',metal([.044,.052,.052],.16));

  function roundedPart(group, material, size, center, radius) {
    const mesh = new T.Mesh(new T.RoundedBoxGeometry(...size,2,radius),materials.get(material));
    mesh.position.set(...center);
    group.add(mesh);
  }
  // An open-front chassis gives the closed appliance a real side profile
  // while leaving a clear path between the shelves after the doors open.
  for (const side of [-1,1]) {
    roundedPart(scene,'body-metal',[.063,4.66,1.29],[side*1.117,-.094,-.315],.016);
  }
  roundedPart(scene,'body-metal',[2.29,.058,1.29],[0,2.213,-.315],.014);
  roundedPart(scene,'body-metal',[2.29,.064,1.29],[0,-2.414,-.315],.014);
  roundedPart(scene,'gasket',[2.22,.08,1.13],[0,-2.46,-.29],.016);
  roundedPart(scene,'gasket',[2.25,.064,.088],[0,-.406,.34],.012);
  function temperatureDisplay(group, x) {
    roundedPart(group,'control-glass',[.206,.40,.019],[x,1.47,.164],.009);
    const screen=document.createElement('canvas');
    screen.width=128; screen.height=220;
    const ctx=screen.getContext('2d');
    ctx.fillStyle='#ffd17a'; ctx.textAlign='center';
    ctx.font='500 44px Arial'; ctx.fillText('4°',64,77);
    ctx.font='400 32px Arial'; ctx.fillText('−18°',64,153);
    ctx.fillStyle='#987551'; ctx.fillRect(38,105,52,2);
    const map=new T.CanvasTexture(screen);
    map.colorSpace=T.SRGBColorSpace;
    textures.push(map);
    const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
    materials.set('temperature',mat);
    const face=new T.Mesh(new T.PlaneGeometry(.156,.30),mat);
    face.position.set(x,1.47,.175);
    group.add(face);
  }

  function addDoor(side, upper) {
    const halfWidth=1.14, span=halfWidth-.012, inward=-side;
    const top=upper ? 2.245 : -.425;
    const bottom=upper ? -.387 : -2.427;
    const height=top-bottom, middle=(top+bottom)/2;
    const group=new T.Group();
    group.name=(upper?'upper-':'lower-')+(side<0?'left-door':'right-door');
    group.position.set(side*halfWidth,0,.395);
    scene.add(group);
    doors.push({group, side, upper});

    // Both outside panels meet at the centre seal. The return of the left
    // gasket covers the fine centre gap before the doors start to swing.
    const midX=inward*(span-.024)/2;
    roundedPart(group,'gasket',[span+.042,height+.005,.053],[midX,middle,-.013],.012);
    roundedPart(group,'door-metal',[span+.024,height,.153],[midX,middle,.077],.027);
    if (side<0) roundedPart(group,'gasket',[.036,height-.015,.035],[inward*(span+.008),middle,-.023],.006);
    const gripX=inward*(span-.118);
    const gripY=upper ? .30 : -.93, gripLength=upper ? .98 : .67;
    for (const sign of [-1,1]) {
      roundedPart(group,'gasket',[.052,.086,.090],[gripX,gripY+sign*(gripLength/2-.060),.184],.014);
    }
    roundedPart(group,'handle-metal',[.050,gripLength,.058],[gripX,gripY,.248],.020);
    if (upper && side>0) temperatureDisplay(group,-.69);

    const leftSkin=upper
      ? [[182,50,1.54],[280,114,.29],[280,532,.29],[182,548,1.54]]
      : [[183,562,1.52],[280,550,.28],[280,869,.28],[183,925,1.53]];
    const handed = poly => side<0 ? poly : mirror(poly);
    const skin=handed(leftSkin);
    const [tipTop,hingeTop,hingeBottom,tipBottom]=skin.map(args=>point(...args));
    const dx=tipTop[0]-hingeTop[0], dz=tipTop[2]-hingeTop[2];
    const length=Math.hypot(dx,dz), ux=dx/length, uz=dz/length;

    // Convert the open photograph into the leaf's closed local coordinates.
    // Keep photoPosition separately, so the image stays fixed to its mesh.
    function inDoor(x,y,z) {
      const rx=x-hingeTop[0], rz=z-hingeTop[2];
      const along=Math.max(0,Math.min(1,(rx*ux+rz*uz)/length));
      const high=hingeTop[1]+(tipTop[1]-hingeTop[1])*along;
      const low=hingeBottom[1]+(tipBottom[1]-hingeBottom[1])*along;
      const up=Math.max(0,Math.min(1,(y-low)/(high-low)));
      return [inward*(.007+along*(span-.015)), bottom+.012+up*(height-.024),
              Math.min(-.043,side*(rx*uz-rz*ux)-.052)];
    }
    batches=new Map();
    panel('empty',...skin);
    if (upper) {
      for (const [lo,hi,farLo,farHi] of [[121,157,151,186],[281,310,302,333]]) {
        const rail=[[214,lo,1.53],[302,farLo,.70],[302,farHi,.70],[214,hi,1.53]];
        withDepth('stocked',handed(rail),.14,'gasket');
        panel('empty',...handed([[214,hi,1.53],[302,farHi,.70],[278,farHi+3,.52],[215,hi+9,1.36]]));
      }
      if (side<0) {
        relief(213,98,302,194,1.06,.10,-.78);
        relief(212,187,288,318,1.10,.13,-.75);
      } else {
        relief(575,89,662,195,1.06,.10,.78);
        relief(586,185,665,319,1.10,.13,.75);
      }
    }
    makeMeshes(batches,group,inDoor);
    batches=cabinet;
  }
  for (const side of [-1,1]) {
    addDoor(side,true);
    addDoor(side,false);
  }

  const smooth = (lo,hi,x) => {const t=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));return t*t*(3-2*t);};
  let width=1, height=1, scale=1, centerY=0, closedOffsetX=0;
  const topbar=document.querySelector('.topbar');
  const poster=stage.querySelector('.fridge-poster');
  const drawerPoint=new T.Vector3(...point(550,421,.26));
  const projected=new T.Vector3();
  function resize(w,h) {
    width=w; height=h;
    scale=Math.min((height*.81)/895, (width*.42)/560);
    // The closed silhouette in the angled view sits 10 reference pixels left
    // and 16 down from the optical axis. Align its centre with the poster.
    const posterBox=poster.getBoundingClientRect(), stageBox=stage.getBoundingClientRect();
    closedOffsetX=(posterBox.left + posterBox.width/2) - (stageBox.left + width/2);
    centerY=(height+topbar.offsetHeight)/2-16*scale;
    camera.fov=2*Math.atan(height/(2*focal*scale))*180/Math.PI;
    camera.aspect=width/height;
    stage.style.setProperty('--shadow-y',(centerY+2.60*focal*scale/(referenceZ-.14))+'px');
  }
  function render(p) {
    for (const {group,side,upper} of doors) {
      const fraction=smooth(0,upper ? .46 : .49,p);
      group.rotation.y=side*(upper ? 102 : 103)*Math.PI/180*fraction;
    }
    const drive=.28*p+.72*p*p*p, align=smooth(.02,.62,drive);
    const eyeY=1.44*smooth(.02,.80,drive);
    // Move a little during the swing, then travel through the cleared opening.
    // Door angles and eye position are pure functions of the same progress.
    const depth=rear+(referenceZ-rear)*Math.exp(-.13*p-2.87*Math.pow(drive,1.54));
    const outside=1-smooth(0,.45,p);
    camera.position.set(1.12*outside+.026*align-.042*Math.sin(Math.PI*2*p)*Math.sin(Math.PI*p),eyeY+.23*outside,depth);
    camera.lookAt(.023*align,eyeY+.045*Math.sin(Math.PI*p),-.1-1.9*align);
    camera.setViewOffset(width,height,-(10*scale+closedOffsetX)*outside,(height*.5-centerY)*(1-align),width,height);
    drawScene(stage, width, height, 1.7, scene, camera);
    if (p>.28 && p<.53) {
      projected.copy(drawerPoint).project(camera);
      stage.style.setProperty('--label-x',(projected.x+1)*width/2+'px');
      stage.style.setProperty('--label-y',(1-projected.y)*height/2+'px');
    }
  }
  return {resize, render, release};
};
