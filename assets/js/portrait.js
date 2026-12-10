export async function initializePortrait() {
  const canvas = document.getElementById('portrait');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false });
  if (!gl) return false;

  const response = await fetch(new URL('../images/portrait-relief.bin', import.meta.url));
  if (!response.ok) throw new Error('Portrait data is unavailable');
  const relief = new Uint8Array(await response.arrayBuffer());
  const views = [
    { left: 36, top: 244, width: 624, height: 466 },
    { left: 104, top: 162, width: 324, height: 468 },
    { left: 196, top: 160, width: 308, height: 462 },
  ];
  let offset = 0;
  for (const view of views) {
    const end = offset + view.width * view.height;
    view.pixels = relief.subarray(offset, end);
    offset = end;
  }
  if (relief.length !== offset) throw new Error('Portrait data is incomplete');

  const vertex = `#version 300 es
    layout(location=0) in vec3 point;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec4 detail;
    uniform vec2 scale, pointer, impact, framing;
    uniform vec4 openings[8];
    uniform float time, reveal, age, size, density, traceWidth;
    out vec4 color;

    void main() {
      float seed=detail.y;
      // Thin the cloud by projected area so the dots stay separate on small screens.
      float features=1.-smoothstep(.63,1.16,length((point.xy-vec2(0.,-.045))/vec2(.67,.65)));
      if (seed>density*mix(.88,1.21,features)) {
        gl_Position=vec4(2.,2.,2.,1.);
        gl_PointSize=1.;
        color=vec4(0.);
        return;
      }

      float grain=fract(seed*4171.71);
      float phase=grain*6.283185;
      float edge=smoothstep(.66,1.20,length((point.xy-vec2(0.,.05))/vec2(.75,.98)));
      float loose=edge*smoothstep(.68,.98,fract(seed*961.79));
      float facing=smoothstep(-.18,.20,normal.z);
      vec2 away=normalize(point.xy-vec2(0.,.1)+vec2(.0001));
      vec2 tangent=vec2(-away.y,away.x);
      float wavering=sin(time*.92+phase+point.y*2.1);
      vec3 p=point;
      p.xy+=loose*(away*(.13+.10*wavering)+tangent*.15*cos(time*.71+phase));
      p.xy+=vec2(cos(phase+time*1.63),sin(phase+time*1.39))*(.0018+edge*.023);
      p.z+=wavering*(.012+.12*loose);

      float formed=smoothstep(grain*.74,1.28+grain*.73,reveal);
      float sweep=phase+(1.-formed)*1.9;
      vec3 origin=vec3(cos(sweep)*2.8,sin(sweep)*2.15,cos(phase*2.3));
      p=mix(origin,p,formed);
      vec2 projection=p.xy*scale+framing;
      vec2 localPointer=(projection-pointer)/scale;
      float lightFalloff=exp(-dot(localPointer,localPointer)/(traceWidth*traceWidth*2.6));

      vec2 push=vec2(0.);
      float rim=0.;
      float hollow=0.;
      for (int i=0;i<8;i++) {
        vec4 opening=openings[i];
        if (abs(opening.w)<.002) continue;
        vec2 delta=(projection-opening.xy)/scale;
        float distance=length(delta);
        vec2 radial=delta/max(distance,.002);
        float normalized=distance/opening.z;
        float inside=1.-smoothstep(.15,1.15,normalized);
        vec2 curl=vec2(-radial.y,radial.x);
        push+=(radial*.65+curl*(.38+.25*grain))*inside*opening.w*traceWidth;
        rim=max(rim,inside*abs(opening.w));
        hollow=max(hollow,inside*max(0.,opening.w));
      }
      float freedom=mix(.62,1.,edge)*mix(.79,1.28,grain)*mix(1.,.62,features);
      p.xy+=clamp(push,vec2(-traceWidth),vec2(traceWidth))*freedom;
      p.z+=rim*.024*freedom;
      vec2 impactDelta=(projection-impact)/scale;
      float distance=length(impactDelta);
      float front=distance-age*1.64;
      float envelope=exp(-front*front*55.)*exp(-age*.86)*smoothstep(0.,.055,age);
      float crest=cos(front*24.);
      vec2 outward=impactDelta/max(.025,distance);
      p.xy+=outward*(envelope*(.095*crest+.047))*freedom;
      p.z+=envelope*crest*.21*freedom;

      float sourceTone=clamp((detail.x-.24)*1.37+.23,0.,1.);
      float luminance=mix(pow(detail.x,.75),pow(sourceTone,1.02),features);
      float glow=luminance*(.85+.15*max(0.,dot(normalize(normal),normalize(vec3(-.23,.47,1.)))));
      float flicker=.89+.11*sin(phase+time*(1.07+grain));
      float spark=smoothstep(.91,1.,grain)*(1.-features*.92);
      float ink=glow*mix((1.12+.36*grain)*flicker,1.15,features)+spark*.20;
      float rimColor=max(rim*.57,envelope*.59);
      vec3 silver=vec3(ink+lightFalloff*mix(.19,.08,features));
      vec3 red=vec3(1.,.16,.23);
      vec3 tint=mix(silver,red,smoothstep(.16,.86,rimColor)*(.47+.53*grain));
      float alpha=detail.z*mix(.31,1.,smoothstep(.07,.60,mix(detail.x,sourceTone,features)));
      alpha=mix(alpha,max(alpha,.50),loose);
      alpha*=mix(facing,max(.12,facing),loose);
      alpha*=mix(1.,.35,hollow*freedom);
      alpha*=smoothstep(-.95,-.61,projection.y)*mix(.05,1.,formed);
      alpha=max(alpha,rimColor*.53*detail.z*facing*formed);
      color=vec4(tint,alpha);

      float perspective=1./(1.-.11*(p.z-point.z));
      gl_Position=vec4(p.xy*scale*perspective+framing,clamp(-p.z*.30,-.9,.9),1.);
      gl_PointSize=size*mix(mix(.78,1.20,grain),1.04,features)+spark*.47+rimColor*.68;
    }`;

  const fragment = `#version 300 es
    precision mediump float;
    in vec4 color;
    out vec4 pixel;
    void main() {
      float radius=length(gl_PointCoord-.5)*2.;
      float disc=1.-smoothstep(.48,1.,radius);
      if (disc<.02 || color.a<.015) discard;
      pixel=vec4(color.rgb,color.a*disc);
    }`;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    return shader;
  }

  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);

  const count = 204800;
  const points = new Float32Array(count * 10);
  let state = 71317;
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  function readView(source) {
    const { pixels } = source;
    const bounds = Array.from({ length: source.height }, (_, row) => {
      const line = pixels.subarray(row * source.width, (row + 1) * source.width);
      return [line.findIndex(Boolean) + source.left, line.findLastIndex(Boolean) + source.left];
    });
    return { ...source, pixels, bounds };
  }

  const [frontal, right, left] = views.map(readView);
  const unit = 165;
  const centerX = 336;
  const centerY = 456;

  // Corresponding crown, brow, glasses, nose, lips, chin and neck rows.
  const landmarks = [
    [246, 165, 163], [282, 190, 189], [332, 258, 257], [380, 322, 303],
    [425, 369, 348], [475, 435, 385], [514, 470, 421], [556, 504, 465],
    [582, 531, 494], [614, 564, 535], [650, 602, 574], [709, 625, 615],
  ];

  // The jaw and neck widths are traced separately so the shoulders do not
  // widen the head where their silhouettes meet in the frontal photograph.
  const jaw = [[487, 232, 442], [516, 244, 431], [542, 254, 422], [560, 264, 413],
    [585, 275, 403], [615, 278, 407], [644, 277, 414], [709, 257, 429]];

  function interpolate(table, row, column) {
    const high = table.findIndex(entry => row <= entry[0]);
    if (high === -1) return table.at(-1)[column];
    if (high === 0) return table[0][column];
    const previous = table[high - 1];
    const next = table[high];
    const fraction = (row - previous[0]) / (next[0] - previous[0]);
    return previous[column] * (1 - fraction) + next[column] * fraction;
  }

  function boundsAt(view, photoRow) {
    const row = Math.max(0, Math.min(view.height - 1, Math.round(photoRow - view.top)));
    return view.bounds[row];
  }

  const contours = Array.from({ length: frontal.height }, (_, row) => {
    const photoY = row + frontal.top;
    const frontBounds = frontal.bounds[row];
    const min = photoY < 487 ? frontBounds[0] : interpolate(jaw, photoY, 1);
    const max = photoY < 487 ? frontBounds[1] : interpolate(jaw, photoY, 2);
    const rightY = interpolate(landmarks, photoY, 1);
    const leftY = interpolate(landmarks, photoY, 2);
    const rightBounds = boundsAt(right, rightY);
    const leftBounds = boundsAt(left, leftY);
    const forward = ((rightBounds[1] - 247) / 1.04 + (389 - leftBounds[0]) / .98) / (2 * unit);
    const back = ((rightBounds[0] - 247) / 1.04 + (389 - leftBounds[1]) / .98) / (2 * unit);
    return {
      center: (min + max) / 2,
      width: Math.max(1, (max - min) / 2),
      axis: (forward + back) / 2,
      depth: Math.max(.025, (forward - back) / 2),
      ridge: .22 * Math.exp(-Math.pow((photoY - 475) / 25, 2)),
      rightY,
      leftY,
    };
  });

  // Smooth the measured depth between adjacent photo rows. This removes
  // small silhouette steps without blurring the photo's facial detail.
  const sections = contours.map((section, row) => {
    const before = contours[Math.max(0, row - 3)];
    const after = contours[Math.min(contours.length - 1, row + 3)];
    return {
      ...section,
      axis: (before.axis + section.axis * 2 + after.axis) / 4,
      depth: (before.depth + section.depth * 2 + after.depth) / 4,
    };
  });

  function smooth(low, high, value) {
    const t = Math.min(1, Math.max(0, (value - low) / (high - low)));
    return t * t * (3 - 2 * t);
  }

  function tone(value) {
    return .075 + .84 * Math.pow(Math.max(0, Math.min(1, (value - 15) / 170)), .93);
  }

  function frontTone(pixel) {
    const { pixels, width } = frontal;
    const center = pixels[pixel];
    const average = ((pixels[pixel - 1] || center) + (pixels[pixel + 1] || center) +
      (pixels[pixel - width] || center) + (pixels[pixel + width] || center)) / 4;
    return tone(center + .65 * (center - average));
  }

  function getPixel(view, x, y) {
    const row = Math.round(y - view.top);
    const col = Math.round(x - view.left);
    if (row < 0 || row >= view.height || col < 0 || col >= view.width) return 0;
    return view.pixels[row * view.width + col];
  }

  function sideTone(section, x, z) {
    // Screen-left surface becomes exposed when the nose turns right.
    const view = x < section.center ? right : left;
    const photoX = view === right ? 247 + z * unit * 1.04 : 389 - z * unit * .98;
    const photoY = view === right ? section.rightY : section.leftY;
    const bounds = boundsAt(view, photoY);
    const margin = Math.min(7, Math.max(0, (bounds[1] - bounds[0]) * .20));
    const inset = Math.max(bounds[0] + margin, Math.min(bounds[1] - margin, photoX));
    const sample = getPixel(view, inset, photoY) || getPixel(view, (bounds[0] + bounds[1]) / 2, photoY) || 42;
    // Remove pale edge spill from the original room around the traced profile.
    const atEdge = 1 - smooth(margin, margin + 13, Math.min(inset - bounds[0], bounds[1] - inset));
    return tone(sample * (1 - atEdge * .26));
  }

  function frontDepth(section, across) {
    const arc = Math.sqrt(Math.max(0, 1 - across * across));
    const nose = Math.exp(-Math.pow(across / .28, 2));
    return section.axis + (section.depth - section.ridge) * arc + section.ridge * nose;
  }

  function jawTaper(x, row, head) {
    const cheek = smooth(443, 511, row) * (1 - smooth(563, 607, row));
    return centerX + (x - centerX) * (1 - .067 * cheek * head);
  }

  function groom(luminance, x, row, seed, head) {
    const across = Math.abs(x - centerX);
    const hairline = 348 + 70 * smooth(76, 121, across);
    const hair = (1 - smooth(hairline - 14, hairline + 12, row)) * (1 - smooth(.38, .68, luminance));
    const beardLine = 546 - 37 * smooth(35, 93, across);
    const beard = smooth(beardLine - 13, beardLine + 12, row) *
      (1 - smooth(579, 604, row)) * (1 - smooth(99, 117, across));
    const upperLip = 496 - 4 * Math.exp(-Math.pow(across / 13, 2));
    const mustache = Math.exp(-Math.pow((row - upperLip) / 8.5, 2)) * (1 - smooth(30, 44, across));
    const stubble = beard * (.89 + .17 * seed);
    const darkening = .25 * hair + .31 * stubble + .25 * mustache;
    return luminance * (1 - head * darkening);
  }

  // Keep the front photograph registered to the geometry at rest.
  const foreground = [];
  for (let index = 0; index < frontal.pixels.length; index++) {
    if (frontal.pixels[index]) foreground.push(index);
  }

  const frontCount = 157000;
  const stride = foreground.length / frontCount;
  for (let i = 0; i < frontCount; i++) {
    const seed = random();
    const pixel = foreground[Math.floor((i + random()) * stride)];
    const row = Math.floor(pixel / frontal.width);
    const photoY = row + frontal.top + random();
    const photoX = pixel % frontal.width + frontal.left + random();
    const section = sections[row];
    const across = Math.max(-1, Math.min(1, (photoX - section.center) / section.width));
    const head = 1 - smooth(527, 565, photoY) * smooth(.83, 1.2, Math.abs((photoX - section.center) / section.width));
    const attach = head * (1 - smooth(585, 652, photoY));
    const zFace = frontDepth(section, across);
    const z = zFace * head + (-.31 + .15 * Math.cos((photoX - centerX) / 215)) * (1 - head);
    const radialNormal = Math.sqrt(Math.max(.014, 1 - across * across));
    const topNormal = (1 - smooth(246, 340, photoY)) * .75;
    const contour = smooth(.74, 1, Math.abs(across)) * head;
    const baseTone = frontTone(pixel);
    const portraitTone = baseTone * (1 - .36 * contour) + .36 * contour * sideTone(section, photoX, zFace);
    const collar = 1 - smooth(542, 622, photoY);
    const sideFade = 1 - smooth(.68, 1.68, Math.abs(photoX - centerX) / unit);
    const shadedTone = portraitTone * (.42 + .58 * Math.max(head * collar, attach));
    const fade = (1 - smooth(622, 700, photoY)) * (collar + (1 - collar) * .43 * sideFade);
    points.set([
      (jawTaper(photoX, photoY, head) - centerX) / unit, (centerY - photoY) / unit, z,
      across * head, topNormal, 1 - head + radialNormal * head,
      shadedTone, seed, fade, attach,
    ], i * 10);
  }

  // Sample the side and back of the reconstructed head. These points turn
  // into view as a surface, rather than stretching the front photograph.
  for (let i = frontCount; i < count; i++) {
    const seed = random();
    const photoY = 252 + random() * 358;
    const row = Math.floor(photoY - frontal.top);
    const section = sections[row];
    const angle = Math.PI / 2 + Math.PI * random();
    const across = Math.sin(angle);
    const depth = Math.cos(angle);
    const photoX = section.center + across * section.width;
    const z = section.axis + depth * section.depth;
    const attach = 1 - smooth(585, 652, photoY);
    const fade = attach * smooth(252, 270, photoY);
    points.set([
      (jawTaper(photoX, photoY, attach) - centerX) / unit, (centerY - photoY) / unit, z,
      across, (1 - smooth(246, 340, photoY)) * .75, depth,
      groom(sideTone(section, photoX, z), photoX, photoY, seed, attach), seed, fade, attach,
    ], i * 10);
  }

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
  [[0, 3, 0], [1, 3, 12], [2, 4, 24]].forEach(([location, length, offset]) => {
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, length, gl.FLOAT, false, 40, offset);
  });
  const uniformNames = ['scale', 'pointer', 'impact', 'openings[0]', 'time', 'reveal', 'age', 'size', 'density', 'framing', 'traceWidth'];
  const uniforms = Object.fromEntries(uniformNames.map(name => [name, gl.getUniformLocation(program, name)]));
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const controls = document.querySelector('.portrait-controls');
  const hint = document.querySelector('.portrait-instruction');
  const pulseButton = document.getElementById('portrait-pulse');
  const fallback = document.getElementById('portrait-fallback');
  const idlePointer = [8, 8];
  const pointer = [...idlePointer];
  const impact = [...idlePointer];
  const trail = [];
  const trailUniform = new Float32Array(32);
  const traceRadius = 25;
  const sampleSpacing = 8;
  const recoveryDistance = 57;
  let travel = 0;
  let sampleAt = sampleSpacing;
  let lastMovedAt = -Infinity;
  let pressPosition = null;
  const started = performance.now();
  let pulseAt = -Infinity;
  let paused = document.documentElement.classList.contains('site-motion-paused');
  let visible = true;
  let active = false;
  let frame = 0;
  let elapsed = 0;
  let lastDraw = started;

  function updateControls() {
    controls.hidden = reduced.matches;
    hint.hidden = paused;
    pulseButton.disabled = paused;
  }

  function resetInput() {
    trail.length = 0;
    lastMovedAt = -Infinity;
    pulseAt = -Infinity;
    active = false;
  }

  function pulse(x, y) {
    if (paused || reduced.matches) return;
    impact[0] = x;
    impact[1] = y;
    pulseAt = performance.now();
    schedule();
  }

  function locate(event) {
    const rect = canvas.getBoundingClientRect();
    return [(event.clientX - rect.left) * 2 / rect.width - 1, 1 - (event.clientY - rect.top) * 2 / rect.height];
  }

  canvas.addEventListener('pointermove', event => {
    if (paused || reduced.matches || event.pointerType === 'touch') return;
    const [x, y] = locate(event);
    const now = performance.now();
    if (active) {
      const dx = x - pointer[0];
      const dy = y - pointer[1];
      const segment = Math.hypot(dx * canvas.clientWidth, dy * canvas.clientHeight) / 2;
      const end = travel + segment;
      // Reconstruct evenly spaced samples even when fast pointer events skip pixels.
      const first = Math.max(sampleAt, end - recoveryDistance);
      for (let at = first; at <= end; at += sampleSpacing) {
        const step = (at - travel) / Math.max(segment, .001);
        trail.unshift({ x: pointer[0] + dx * step, y: pointer[1] + dy * step, at, time: now });
      }
      if (first <= end) sampleAt = first + (Math.floor((end - first) / sampleSpacing) + 1) * sampleSpacing;
      travel = end;
      trail.length = Math.min(trail.length, 7);
    } else {
      travel = 0;
      sampleAt = sampleSpacing;
      trail.length = 0;
    }
    pointer[0] = x;
    pointer[1] = y;
    lastMovedAt = now;
    active = true;
    schedule();
  });
  canvas.addEventListener('pointerleave', () => { active = false; });
  canvas.addEventListener('pointerdown', event => {
    pressPosition = [event.clientX, event.clientY];
  });
  canvas.addEventListener('pointercancel', () => { pressPosition = null; });
  canvas.addEventListener('click', event => {
    const moved = pressPosition && Math.hypot(event.clientX - pressPosition[0], event.clientY - pressPosition[1]) > 5;
    pressPosition = null;
    if (!moved) pulse(...locate(event));
  });
  pulseButton.addEventListener('click', () => pulse(0, .04));
  document.addEventListener('portfolio-motion', event => {
    paused = event.detail;
    resetInput();
    lastDraw = performance.now();
    updateControls();
    schedule();
  });

  function schedule() {
    if (!frame && visible && !gl.isContextLost()) frame = requestAnimationFrame(draw);
  }

  function setTrail(now, radius) {
    trailUniform.fill(0);
    const head = Math.max(0, 1 - (now - lastMovedAt) / 250);
    if (head > 0) trailUniform.set([pointer[0], pointer[1], radius, head], 0);
    for (const [index, sample] of trail.entries()) {
      const distance = travel - sample.at;
      const remaining = Math.max(0, 1 - distance / recoveryDistance);
      const freshness = Math.max(0, 1 - (now - sample.time) / 350);
      const strength = remaining * remaining * freshness * Math.min(1, distance / sampleSpacing);
      if (strength <= 0) continue;
      trailUniform.set([sample.x, sample.y, radius * (.45 + remaining * .43), strength], (index + 1) * 4);
    }
  }
  function draw(now) {
    frame = 0;
    if (!visible || gl.isContextLost()) return;
    const still = paused || reduced.matches;
    if (!still) elapsed += Math.min(50, Math.max(0, now - lastDraw)) / 1000;
    lastDraw = now;
    const cssWidth = canvas.clientWidth;
    const cssHeight = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 1.65);
    const width = Math.max(1, Math.round(cssWidth * ratio));
    const height = Math.max(1, Math.round(cssHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }

    const aspect = width / height;
    const portraitScale = Math.min(.63, aspect * .82);
    const projectedSize = portraitScale * cssHeight;
    const density = Math.max(.105, Math.min(.38, (projectedSize / 395) ** 2 * .29));
    const traceWidth = traceRadius * 2 / Math.max(1, projectedSize);
    if (still) trailUniform.fill(0);
    else setTrail(now, traceWidth);
    gl.uniform1f(uniforms.traceWidth, traceWidth);
    gl.uniform2f(uniforms.framing, 0, .04);
    gl.uniform2f(uniforms.scale, portraitScale / aspect, portraitScale);
    gl.uniform2fv(uniforms.pointer, active && !still ? pointer : idlePointer);
    gl.uniform4fv(uniforms['openings[0]'], trailUniform);
    gl.uniform2fv(uniforms.impact, impact);
    gl.uniform1f(uniforms.time, reduced.matches ? 0 : elapsed);
    gl.uniform1f(uniforms.reveal, still ? 4 : (now - started) / 1000);
    gl.uniform1f(uniforms.density, density);
    gl.uniform1f(uniforms.age, still ? 100 : Math.min(100, Math.max(0, (now - pulseAt) / 1000)));
    gl.uniform1f(uniforms.size, ratio * (cssWidth < 420 ? 1.60 : 1.82));
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, count);
    fallback.hidden = true;
    if (!still) schedule();
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    lastDraw = performance.now();
    schedule();
  }).observe(canvas);
  new ResizeObserver(schedule).observe(canvas);
  canvas.addEventListener('webglcontextlost', () => {
    canvas.hidden = true;
    fallback.hidden = false;
    controls.hidden = true;
    const status = document.getElementById('portrait-status');
    status.textContent = 'The static portrait is available.';
    status.hidden = false;
  });
  reduced.addEventListener('change', () => {
    resetInput();
    updateControls();
    schedule();
  });
  canvas.hidden = false;
  updateControls();
  schedule();
  return true;
}
