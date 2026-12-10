const gallery = document.getElementById('projects');
const projectCards = [...gallery.querySelectorAll('[data-project-type]')];
const projects = projectCards.map(card => ({
  title: card.querySelector('h3').textContent,
  category: card.querySelector('.project-category').textContent,
  type: card.dataset.projectType,
  summary: card.querySelector('.project-problem').textContent,
  details: card.querySelector('.project-implementation').textContent,
  stack: [...card.querySelectorAll('.skill-list li')].map(item => item.textContent),
  link: '#' + card.id,
}));

function add(parent, tag, value = '', className = '') {
  const element = document.createElement(tag);
  if (value) element.textContent = value;
  if (className) element.className = className;
  parent.append(element);
  return element;
}

const projectGroups = [
  { type: 'ai', title: 'Applied AI & data' },
  { type: 'web', title: 'Web & interactive' },
  { type: 'tools', title: 'Developer tools' },
];

function initializeTabs(tablist, onSelect) {
  const tabs = [...tablist.querySelectorAll('[role="tab"]')];
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));

  function selectTab(index) {
    tabs.forEach((tab, position) => {
      const selected = position === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[position].hidden = !selected;
    });
    onSelect?.(index);
  }

  tabs.forEach((tab, index) => {
    const panel = panels[index];
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    tab.addEventListener('click', () => selectTab(index));
    tab.addEventListener('keydown', event => {
      const destinations = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      };
      if (!Object.hasOwn(destinations, event.key)) return;
      event.preventDefault();
      const destination = destinations[event.key];
      selectTab(destination);
      tabs[destination].focus();
    });
  });
  function tabForHash() {
    return panels.findIndex(panel => '#' + panel.id === location.hash);
  }
  selectTab(Math.max(0, tabForHash()));
  window.addEventListener('hashchange', () => {
    const index = tabForHash();
    if (index !== -1) {
      selectTab(index);
      panels[index].scrollIntoView({ behavior: 'instant' });
    }
  });
  tablist.hidden = false;
}

const caseTabs = document.querySelector('.case-tabs');
if (caseTabs) initializeTabs(caseTabs);

const motionButton = document.getElementById('site-motion');

(() => {
  const toggle = document.getElementById('music-toggle');
  const label = toggle.querySelector('.music-toggle-label');
  const soundtrack = document.getElementById('portfolio-soundtrack');
  const startTime = 0;

  function playMusic() {
    soundtrack.play().catch(() => {
      // Keep the manual control available when the browser requires a gesture.
      updateLabel();
    });
  }

  function updateLabel() {
    label.textContent = soundtrack.paused || soundtrack.ended ? 'Play music' : 'Pause music';
  }

  soundtrack.currentTime = startTime;
  soundtrack.volume = .35;
  soundtrack.addEventListener('play', updateLabel);
  soundtrack.addEventListener('pause', updateLabel);
  soundtrack.addEventListener('ended', () => {
    soundtrack.currentTime = startTime;
    updateLabel();
  });
  toggle.addEventListener('click', () => {
    if (soundtrack.paused || soundtrack.ended) playMusic();
    else soundtrack.pause();
  });
  document.querySelector('#welcome-intro form').addEventListener('submit', () => {
    if (soundtrack.paused) playMusic();
  });
  toggle.closest('.site-music').hidden = false;
  playMusic();
})();

const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const portraitControl = document.getElementById('portrait-enable');
const portraitStatus = document.getElementById('portrait-status');
const portraitModule = new URL('portrait.js', document.currentScript.src);
let userPausedMotion = false;
let portraitRequested = false;
let portraitInView = false;

function updateMotionControls() {
  motionButton.hidden = motionPreference.matches;
  motionButton.textContent = userPausedMotion ? 'Resume motion' : 'Pause motion';
  motionButton.setAttribute('aria-pressed', String(userPausedMotion));
  portraitControl.hidden = portraitRequested || userPausedMotion || motionPreference.matches;
  document.documentElement.classList.toggle('site-motion-paused', userPausedMotion || motionPreference.matches);
  document.dispatchEvent(new CustomEvent('portfolio-motion', { detail: userPausedMotion }));
  if (portraitInView) loadPortrait();
}

motionButton.addEventListener('click', () => {
  userPausedMotion = !userPausedMotion;
  updateMotionControls();
});
motionPreference.addEventListener('change', updateMotionControls);
async function loadPortrait() {
  if (portraitRequested || userPausedMotion || motionPreference.matches) return;
  portraitRequested = true;
  portraitControl.disabled = true;
  portraitStatus.textContent = 'Loading the particle portrait…';
  portraitStatus.hidden = false;
  try {
    const { initializePortrait } = await import(portraitModule.href);
    if (!await initializePortrait()) throw new Error('WebGL2 unavailable');
    portraitStatus.hidden = true;
  } catch {
    portraitStatus.textContent = 'The static portrait is available. Interactive mode needs WebGL2.';
  } finally {
    portraitControl.hidden = true;
  }
}

portraitControl.addEventListener('click', loadPortrait);
const portraitObserver = new IntersectionObserver(([entry]) => {
  portraitInView = entry.isIntersecting;
  if (portraitInView) loadPortrait();
});
portraitObserver.observe(document.querySelector('.hero-stage'));
updateMotionControls();

(() => {
  const topics = new Map(Array.from(document.querySelectorAll('.research-topic'), topic => [`#${topic.id}`, topic]));
  const stars = new Map(Array.from(document.querySelectorAll('.research-star'), star => [star.hash, star]));
  const portfolioTitle = document.title;
  const backToTop = document.querySelector('.footer a[href="#"]');
  const skip = document.querySelector('.skip');
  let activeTopic = null;

  function updateResearchPage() {
    const hash = location.hash;
    const topic = topics.get(hash) ?? null;
    if (topic === activeTopic) return;
    const previous = activeTopic;
    activeTopic = topic;
    skip.href = topic ? hash : '#main';
    backToTop.href = topic ? hash : '#';

    if (topic) {
      const title = topic.querySelector('h1');
      document.title = `${title.textContent} | ${portfolioTitle}`;
      window.scrollTo({ top: 0, behavior: 'instant' });
      title.focus({ preventScroll: true });
    } else {
      document.title = portfolioTitle;
      const destination = document.getElementById(hash.slice(1));
      if (destination) destination.scrollIntoView({ behavior: 'instant' });
      else window.scrollTo({ top: 0, behavior: 'instant' });
      if (hash === '#research') stars.get(`#${previous.id}`)?.focus({ preventScroll: true });
    }
  }

  window.addEventListener('hashchange', updateResearchPage);
  updateResearchPage();
})();

(() => {
  const scene = document.querySelector('.constellation-scene');
  if (!scene) return;
  const context = scene.querySelector('.constellation-lines').getContext('2d');
  const stars = [...scene.querySelectorAll('[role="tab"]')];
  const toolbar = scene.previousElementSibling.querySelector('.constellation-toolbar');
  const reshape = toolbar.querySelector('.constellation-reshape');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 680;
  const trailLifetime = 440;
  const trailSpacing = 4;
  // Keep the endpoints of each undirected edge in ascending order.
  const shapes = [
    {
      points: [[18, 17], [75, 14], [47, 36], [17, 52], [83, 49], [38, 77], [77, 80]],
      edges: [[0, 1], [0, 2], [0, 3], [1, 2], [1, 4], [2, 3], [2, 4], [2, 5], [3, 5], [4, 6], [5, 6]],
    },
    {
      points: [[18, 18], [50, 13], [82, 20], [30, 46], [67, 49], [17, 76], [81, 77]],
      edges: [[0, 1], [1, 2], [0, 3], [2, 4], [3, 4], [3, 5], [4, 6], [5, 6]],
    },
    {
      points: [[50, 13], [17, 34], [83, 34], [46, 56], [77, 61], [18, 79], [53, 81]],
      edges: [[0, 1], [0, 2], [2, 4], [3, 4], [3, 5], [5, 6]],
    },
    {
      points: [[17, 18], [51, 13], [83, 18], [51, 46], [18, 78], [50, 78], [82, 78]],
      edges: [[0, 3], [1, 3], [2, 3], [3, 4], [3, 5], [3, 6]],
    },
    {
      points: [[33, 14], [68, 17], [17, 43], [50, 45], [83, 47], [36, 77], [70, 78]],
      edges: [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [3, 5], [4, 6], [5, 6]],
    },
  ];
  const connections = shapes.flatMap(shape => shape.edges).filter(([from, to], index, all) =>
    all.findIndex(([a, b]) => a === from && b === to) === index);
  let width = 0;
  let height = 0;
  let selected = 0;
  let shape;
  let points;
  let opacity;
  let targetOpacity;
  let particles = [];
  let frame = 0;
  let paused = false;

  function chooseShape() {
    const candidates = shapes.filter(candidate => candidate !== shape);
    shape = candidates[Math.floor(Math.random() * candidates.length)];
    targetOpacity = connections.map(([from, to]) => Number(shape.edges.some(([a, b]) => a === from && b === to)));
    if (!points || reducedMotion.matches || paused) {
      finishReshape();
      return;
    }

    cancelAnimationFrame(frame);
    const startPoints = points;
    const startOpacity = opacity;
    const trailOrigins = startPoints.slice();
    const started = performance.now();
    let settled = false;

    function move(now) {
      if (settled) {
        drawMap(now);
      } else {
        const elapsed = Math.min(1, Math.max(0, (now - started) / duration));
        const eased = elapsed * elapsed * (3 - 2 * elapsed);
        const blend = (from, to) => from + (to - from) * eased;
        settled = elapsed === 1;
        const nextPoints = settled ? shape.points : startPoints.map(([x, y], index) =>
          [blend(x, shape.points[index][0]), blend(y, shape.points[index][1])]);
        const nextOpacity = settled ? targetOpacity : startOpacity.map((alpha, index) => blend(alpha, targetOpacity[index]));
        emitTrails(trailOrigins, nextPoints, now);
        paintShape(nextPoints, nextOpacity, now);
      }
      frame = !settled || particles.length ? requestAnimationFrame(move) : 0;
    }

    frame = requestAnimationFrame(move);
  }

  function finishReshape() {
    cancelAnimationFrame(frame);
    frame = 0;
    particles = [];
    paintShape(shape.points, targetOpacity);
  }

  function emitTrails(origins, nextPoints, now) {
    if (!context || !width || !height) return;
    nextPoints.forEach(([x, y], star) => {
      const [startX, startY] = origins[star];
      const dx = x - startX;
      const dy = y - startY;
      const length = Math.hypot(dx * width, dy * height) / 100;
      if (length < trailSpacing) return;
      const count = Math.min(12, Math.floor(length / trailSpacing));
      const step = Math.max(trailSpacing, length / 12) / length;
      for (let index = 0; index < count; index++) {
        const progress = index * step;
        particles.push({
          x: startX + dx * progress + (Math.random() - .5) * 220 / width,
          y: startY + dy * progress + (Math.random() - .5) * 220 / height,
          radius: .55 + Math.random() * .65,
          born: now,
          star,
        });
      }
      origins[star] = [startX + dx * count * step, startY + dy * count * step];
    });
  }

  function paintShape(nextPoints, nextOpacity, now) {
    points = nextPoints;
    opacity = nextOpacity;
    stars.forEach((star, index) => {
      const [x, y] = points[index];
      star.style.left = `${x}%`;
      star.style.top = `${y}%`;
    });
    drawMap(now);
  }

  function drawMap(now = performance.now()) {
    particles = particles.filter(particle => now - particle.born < trailLifetime);
    if (!context || !width || !height) return;
    context.clearRect(0, 0, width, height);
    connections.forEach(([from, to], index) => {
      if (opacity[index] === 0) return;
      const active = from === selected || to === selected;
      const [x1, y1] = points[from];
      const [x2, y2] = points[to];
      context.globalAlpha = opacity[index];
      context.strokeStyle = active ? '#ff596984' : '#ffffff25';
      context.lineWidth = active ? 1.2 : .8;
      context.beginPath();
      context.moveTo(x1 * width / 100, y1 * height / 100);
      context.lineTo(x2 * width / 100, y2 * height / 100);
      context.stroke();
    });
    for (const { x, y, radius, born, star } of particles) {
      const active = star === selected;
      const remaining = 1 - Math.max(0, now - born) / trailLifetime;
      context.globalAlpha = (active ? .73 : .60) * remaining ** 1.55;
      context.fillStyle = active ? '#ffa4ae' : '#f1f1f1';
      context.beginPath();
      context.arc(x * width / 100, y * height / 100, radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  chooseShape();
  reshape.addEventListener('click', chooseShape);
  reducedMotion.addEventListener('change', () => {
    if (frame && reducedMotion.matches) finishReshape();
  });
  document.addEventListener('portfolio-motion', event => {
    paused = event.detail;
    if (frame && paused) finishReshape();
  });
  initializeTabs(scene, index => {
    selected = index;
    drawMap();
  });
  toolbar.hidden = false;
  if (context) new ResizeObserver(([{ contentRect }]) => {
    ({ width, height } = contentRect);
    const ratio = Math.min(devicePixelRatio, 2);
    context.canvas.width = Math.round(width * ratio);
    context.canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawMap();
  }).observe(scene);
})();

const filters = document.querySelector('.work-filters');
const projectTrack = document.getElementById('project-track');
const projectCarousel = projectTrack.closest('details');
const previousProjects = gallery.querySelector('.project-scroll-previous');
const nextProjects = gallery.querySelector('.project-scroll-next');

function projectScrollLimit() {
  return projectTrack.scrollWidth - projectTrack.clientWidth;
}

function updateProjectArrows() {
  previousProjects.setAttribute('aria-disabled', String(projectTrack.scrollLeft <= 2));
  nextProjects.setAttribute('aria-disabled', String(projectTrack.scrollLeft >= projectScrollLimit() - 2));
}

function scrollProjects(direction) {
  const current = projectTrack.scrollLeft;
  const limit = projectScrollLimit();
  if (direction < 0 ? current <= 2 : current >= limit - 2) return;

  const trackStart = projectTrack.getBoundingClientRect().left + projectTrack.clientLeft
    + parseFloat(getComputedStyle(projectTrack).scrollPaddingLeft);
  const offsets = projectCards.filter(card => !card.hidden)
    .map(card => current + card.getBoundingClientRect().left - trackStart);
  const target = direction < 0
    ? offsets.findLast(offset => offset < current - 2) ?? 0
    : offsets.find(offset => offset > current + 2) ?? limit;
  const paused = document.documentElement.classList.contains('site-motion-paused');
  projectTrack.scrollTo({ left: Math.max(0, Math.min(target, limit)), behavior: paused ? 'instant' : 'smooth' });
}

function filterProjects(category) {
  for (const button of filters.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === category));
  }
  let visible = 0;
  for (const card of projectCards) {
    card.hidden = category !== 'all' && card.dataset.projectType !== category;
    if (!card.hidden) visible++;
  }
  projectTrack.scrollTo({ left: 0, behavior: 'instant' });
  updateProjectArrows();
  document.getElementById('project-status').textContent = 'Showing ' + visible + (visible === 1 ? ' project.' : ' projects.');
}

gallery.querySelector('.project-gallery-toolbar').hidden = false;
previousProjects.addEventListener('click', () => scrollProjects(-1));
nextProjects.addEventListener('click', () => scrollProjects(1));
projectTrack.addEventListener('scroll', updateProjectArrows, { passive: true });
new ResizeObserver(updateProjectArrows).observe(projectTrack);
projectTrack.addEventListener('keydown', event => {
  if (event.target !== projectTrack || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  scrollProjects(event.key === 'ArrowLeft' ? -1 : 1);
});
filters.addEventListener('click', event => {
  const button = event.target.closest('button[data-filter]');
  if (button) filterProjects(button.dataset.filter);
});

function revealLinkedDetails() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target?.matches('.project, .study')) return;
  if (projectTrack.contains(target)) projectCarousel.open = true;
  if (target.hidden) filterProjects('all');
  const details = target.matches('.study') ? target : target.querySelector('details');
  details.open = true;
  target.scrollIntoView({ behavior: 'instant', inline: 'nearest' });
}

window.addEventListener('hashchange', revealLinkedDetails);
revealLinkedDetails();

// Surface textures are rendered once. CSS handles lighting as the planets move.
const orbitVisuals = (() => {
  const tau = 2 * Math.PI;

  function randomize(x, y, z) {
    let value = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
    value = Math.imul(value ^ (value >>> 13), 1597334677);
    return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
  }

  function mix(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { return t * t * (3 - 2 * t); }

  function noise(x, y, z) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    const u = smooth(x - ix);
    const v = smooth(y - iy);
    const w = smooth(z - iz);
    const plane = layer => mix(
      mix(randomize(ix, iy, layer), randomize(ix + 1, iy, layer), u),
      mix(randomize(ix, iy + 1, layer), randomize(ix + 1, iy + 1, layer), u), v);
    return mix(plane(iz), plane(iz + 1), w);
  }

  function surface(canvas, type, seed, tilt = 0) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const sun = type === 'sun';
    const size = sun ? 260 : 120;
    const texture = ctx.createImageData(size, size);
    const pixels = texture.data;
    canvas.width = size;
    canvas.height = size;
    const sin = Math.sin(tilt);
    const cos = Math.cos(tilt);
    const craters = type === 'rock' ? Array.from({ length: 15 }, (_, index) => ({
      x: randomize(index, seed, 7) * 1.8 - .9,
      y: randomize(index, seed, 11) * 1.8 - .9,
      radius: .04 + randomize(index, seed, 13) ** 2 * .16,
    })) : [];

    for (let row = 0; row < size; row++) {
      const py = (row + .5) * 2 / size - 1;
      for (let column = 0; column < size; column++) {
        const px = (column + .5) * 2 / size - 1;
        const radius = Math.hypot(px, py);
        if (radius > 1) continue;
        const x = px * cos - py * sin;
        const y = px * sin + py * cos;
        const z = Math.sqrt(1 - radius * radius);
        const broad = noise(seed + x * 3.2, y * 3.2, z * 3.2);
        const medium = noise(seed + x * 9, y * 9, z * 9);
        const fine = noise(seed + x * 26, y * 26, z * 26);
        const terrain = broad * .61 + medium * .27 + fine * .12;
        let value;
        if (sun) {
          const cells = noise(seed + x * 16 + medium * 3, y * 16 + broad * 4, z * 16);
          const filaments = 1 - Math.abs(cells * 2 - 1);
          value = (.17 + .29 * terrain + .33 * filaments ** 3 + .15 * fine) * (.58 + .50 * z ** .53);
        } else if (type === 'gas') {
          const bands = Math.sin(y * 29 + broad * 2 + medium * .45) * .19
            + Math.sin(y * 64 + medium) * .075 + Math.sin(y * 121 + fine) * .045;
          value = .58 + bands + .18 * terrain;
        } else if (type === 'ocean') {
          const coast = smooth(Math.max(0, Math.min(1, (terrain - .45) * 11)));
          const cloud = Math.max(0, noise(seed + x * 8 + y * 3, y * 11, z * 8) - .52) * 1.25;
          value = .21 + coast * (.24 + .24 * medium) + cloud + .15 * Math.abs(y) ** 7;
        } else if (type === 'ice') {
          const veins = Math.abs(Math.sin(terrain * 23 + y * 5));
          value = .52 + .34 * broad + .12 * veins + .07 * fine;
        } else {
          value = .30 + .49 * terrain;
          for (const crater of craters) {
            const distance = Math.hypot(x - crater.x, y - crater.y) / crater.radius;
            if (distance > 1.22) continue;
            value += .17 * Math.max(0, 1 - Math.abs(distance - .9) / .23) - .16 * Math.max(0, 1 - distance);
          }
        }
        const index = (row * size + column) * 4;
        if (sun) {
          pixels[index] = 92 + 255 * value;
          pixels[index + 1] = 20 + 245 * value ** 1.26;
          pixels[index + 2] = 28 + 218 * value ** 1.40;
        } else {
          const gray = 255 * value * (.75 + .25 * z ** .55);
          pixels[index] = pixels[index + 1] = pixels[index + 2] = gray;
        }
        pixels[index + 3] = Math.min(1, (1 - radius) * size / 2) * 255;
      }
    }
    ctx.putImageData(texture, 0, 0);
  }

  function starfield(canvas, width, height) {
    const ctx = canvas.getContext('2d');
    if (!ctx || !width || !height) return;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const count = Math.round(width * height / 1700);
    for (let index = 0; index < count; index++) {
      const x = width * randomize(index, 17, 39);
      const y = height * randomize(index, 23, 17);
      const brightness = randomize(index, 49, 1);
      const size = .3 + brightness ** 4 * 1.22;
      if (brightness > .95) {
        const halo = ctx.createRadialGradient(x, y, 0, x, y, size * 6);
        halo.addColorStop(0, '#ffffff54');
        halo.addColorStop(1, '#ffffff00');
        ctx.fillStyle = halo;
        ctx.fillRect(x - size * 6, y - size * 6, size * 12, size * 12);
      }
      ctx.fillStyle = `rgba(246, 246, 246, ${.17 + brightness ** 2 * .72})`;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, tau);
      ctx.fill();
    }
  }

  return { surface, starfield };
})();

function initializeProjectOrbit() {
  const system = document.querySelector('.project-system');
  const map = system.querySelector('.orbit-map');
  const dialog = document.querySelector('.project-dialog');
  const legend = system.querySelector('.orbit-legend');
  const toggle = system.querySelector('.orbit-motion');
  const previous = dialog.querySelector('.planet-previous');
  const next = dialog.querySelector('.planet-next');
  const close = dialog.querySelector('.star-close');
  const navigation = dialog.querySelector('.planet-navigation');
  const count = dialog.querySelector('.planet-count');
  const link = dialog.querySelector('.planet-link');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const trailContext = map.querySelector('.orbit-trails').getContext('2d');
  const trailInterval = 95;
  const trailLifetime = 1500;
  const positions = [];
  const orbits = [
    { group: projectGroups.find(group => group.type === 'web'), x: .21, y: .16, shade: '#bfbfbf', angle: -.52, speed: .115,
      surfaces: [{ type: 'rock', size: 43 }, { type: 'ocean', size: 53 }] },
    { group: projectGroups.find(group => group.type === 'ai'), x: .33, y: .275, shade: '#ededed', angle: .70, speed: .093,
      surfaces: [{ type: 'ice', size: 40 }, { type: 'gas', size: 70 }, { type: 'ocean', size: 53 }, { type: 'rock', size: 32 }, { type: 'gas', size: 47 }] },
    { group: projectGroups.find(group => group.type === 'tools'), x: .43, y: .39, shade: '#858585', angle: .33, speed: .074,
      surfaces: [{ type: 'gas', size: 57, rings: true }, { type: 'ice', size: 36 }] },
  ];
  const featured = {
    title: 'MahaStack.ai',
    category: 'Featured project · Enterprise AI',
    summary: 'An in-house platform for SAP analytics, forecasting, optimisation, logistics, and reporting at My Home Industries.',
    details: 'I built the in-house platform as the sole developer. It serves three cement plants, and its monthly dispatch forecast feeds Sales and Operations Planning.',
    stack: ['Python', 'SQL', 'LightGBM', 'SARIMAX'],
    link: '#mahastack',
  };
  let currentOrbit = null;
  let selected = 0;
  let paused = false;
  let globalPause = false;
  let pointerOnBody = false;
  let focusInMap = false;
  let visible = false;
  let frame = 0;
  let elapsed = 0;
  let last = 0;
  let mapWidth = 0;
  let mapHeight = 0;
  let sunBounds = [];
  let nextTrailAt = 0;
  let particles = [];

  function showProject(project) {
    dialog.querySelector('#planet-title').textContent = project.title;
    dialog.querySelector('#planet-category').textContent = project.category;
    dialog.querySelector('.planet-summary').textContent = project.summary;
    dialog.querySelector('.planet-details').textContent = project.details;
    const stack = dialog.querySelector('.planet-stack');
    stack.replaceChildren();
    for (const technology of project.stack) add(stack, 'li', technology);
    link.hidden = !project.link;
    if (project.link) {
      link.href = project.link;
      link.textContent = project.link.startsWith('#') ? 'Open the full case study' : 'View on GitHub';
    } else {
      link.removeAttribute('href');
    }
    navigation.hidden = !currentOrbit || currentOrbit.length < 2;
    count.textContent = currentOrbit ? `${selected + 1} of ${currentOrbit.length} · ${project.title}` : '';
  }

  function openProject(members, index) {
    currentOrbit = members;
    selected = index;
    showProject(members ? members[index] : featured);
    dialog.showModal();
    dialog.scrollTop = 0;
    close.focus();
  }

  function moveProject(step) {
    if (!currentOrbit || currentOrbit.length < 2) return;
    selected = (selected + step + currentOrbit.length) % currentOrbit.length;
    showProject(currentOrbit[selected]);
    dialog.scrollTop = 0;
  }

  close.addEventListener('click', () => dialog.close());
  previous.addEventListener('click', () => moveProject(-1));
  next.addEventListener('click', () => moveProject(1));
  dialog.addEventListener('close', schedule);
  dialog.addEventListener('keydown', event => {
    if (!currentOrbit || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    moveProject(event.key === 'ArrowLeft' ? -1 : 1);
  });
  link.addEventListener('click', () => {
    if (link.hash) dialog.close();
  });
  const sun = map.querySelector('.project-sun');
  const sunLabel = sun.querySelector('.sun-label');
  const stars = map.querySelector('.orbit-stars');
  sun.addEventListener('click', () => openProject(null, 0));
  orbitVisuals.surface(sun.querySelector('.sun-body'), 'sun', 83);

  for (const orbit of orbits) {
    const { group, x, y, shade, surfaces } = orbit;
    const ring = add(map, 'div', '', 'orbit-ring');
    ring.setAttribute('aria-hidden', 'true');
    ring.style.setProperty('--orbit-width', `${x * 200}%`);
    ring.style.setProperty('--orbit-height', `${y * 200}%`);
    add(legend, 'li', group.title).style.setProperty('--orbit-color', shade);
    const members = projects.filter(project => project.type === group.type);
    members.forEach((project, index) => {
      const planet = add(map, 'button', '', 'project-planet');
      planet.type = 'button';
      planet.setAttribute('aria-haspopup', 'dialog');
      planet.setAttribute('aria-label', `${project.title}, ${group.title}`);
      const { type, size, rings } = surfaces[index];
      planet.style.setProperty('--planet-size', `${size}px`);
      const body = add(planet, 'span', '', 'planet-body');
      body.setAttribute('aria-hidden', 'true');
      if (rings) body.classList.add('planet-ringed');
      const globe = add(body, 'span', '', 'planet-globe');
      const surface = add(globe, 'canvas');
      orbitVisuals.surface(surface, type, 29 + positions.length * 43, -.37 + index * .27);
      const label = add(planet, 'span', project.title, 'planet-label');
      label.setAttribute('aria-hidden', 'true');
      planet.addEventListener('click', () => openProject(members, index));
      positions.push({ planet, body, label, orbit, rings, start: orbit.angle + index / members.length * Math.PI * 2 });
    });
  }

  function bounds(x, y, width, height) {
    return { left: x - width / 2, right: x + width / 2, top: y - height / 2, bottom: y + height / 2 };
  }

  function placeLabels() {
    const occupied = sunBounds.concat(positions.map(point =>
      bounds(point.x, point.y, point.size * (point.rings ? 1.7 : 1.08) + 4, point.size * 1.08 + 4)));
    for (const point of positions) {
      const { x, y, size, labelWidth, labelHeight, planet, rings } = point;
      const vertical = Math.round((size * 1.08 + labelHeight) / 2 + 5);
      const horizontal = Math.round((size * (rings ? 1.7 : 1.08) + labelWidth) / 2 + 6);
      const margin = labelWidth / 2 + 6;
      const inside = shift => Math.max(margin, Math.min(mapWidth - margin, x + shift)) - x;
      const offsets = [[inside(0), vertical], [inside(0), -vertical], [horizontal, 0], [-horizontal, 0],
        [inside(labelWidth / 3), vertical], [inside(-labelWidth / 3), vertical],
        [inside(labelWidth / 3), -vertical], [inside(-labelWidth / 3), -vertical]];
      const fits = ([dx, dy]) => {
        const box = bounds(x + dx, y + dy, labelWidth + 4, labelHeight + 4);
        return box.left >= 3 && box.right <= mapWidth - 3 && box.top >= 3 && box.bottom <= mapHeight - 3
          && !occupied.some(other => box.left < other.right && box.right > other.left
            && box.top < other.bottom && box.bottom > other.top);
      };
      const preferred = offsets[point.labelPosition];
      const available = preferred && fits(preferred) ? preferred : offsets.find(fits);
      const [dx, dy] = available ?? offsets[0];
      const position = available ? offsets.indexOf(available) : -1;
      if (position !== point.labelPosition || dx !== point.labelX || dy !== point.labelY) {
        planet.style.setProperty('--label-x', `${dx}px`);
        planet.style.setProperty('--label-y', `${dy}px`);
        planet.classList.toggle('planet-label-overlap', !available);
        point.labelPosition = position;
        point.labelX = dx;
        point.labelY = dy;
      }
      if (available) occupied.push(bounds(x + dx, y + dy, labelWidth, labelHeight));
    }
  }

  function placePlanets() {
    for (const point of positions) {
      const { planet, orbit, start } = point;
      const angle = start + elapsed * orbit.speed;
      const depth = Math.sin(angle);
      const dx = Math.cos(angle) * orbit.x;
      const dy = depth * orbit.y;
      point.angle = angle;
      point.x = (.5 + dx) * mapWidth;
      point.y = (.5 + dy) * mapHeight;
      planet.style.transform = `translate3d(${point.x}px, ${point.y}px, 0) translate(-50%, -50%)`;

      const light = Math.round(Math.atan2(-dx * mapWidth, dy * mapHeight) * 180 / Math.PI);
      const shadow = Math.round(94 + depth * 34) / 2;
      const level = Math.round(25 + depth * 10);
      if (light !== point.light) point.body.style.setProperty('--light-angle', `${light}deg`);
      if (shadow !== point.shadow) point.body.style.setProperty('--night-edge', `${shadow}%`);
      if (level !== point.level) planet.style.setProperty('--planet-depth', level);
      point.light = light;
      point.shadow = shadow;
      point.level = level;
    }
    placeLabels();
  }

  function emitOrbitTrails(now) {
    for (const { orbit, size, x, y, angle } of positions) {
      const vx = -Math.sin(angle) * orbit.x * mapWidth;
      const vy = Math.cos(angle) * orbit.y * mapHeight;
      const speed = Math.hypot(vx, vy);
      const tail = size * .52 + 2;
      const scatter = (Math.random() - .5) * 4.5;
      particles.push({
        x: x - (vx * tail + vy * scatter) / speed,
        y: y - (vy * tail - vx * scatter) / speed,
        radius: .55 + Math.random() * .68,
        born: now,
      });
    }
  }

  function drawOrbitTrails(now) {
    if (!particles.length) return;
    trailContext.clearRect(0, 0, mapWidth, mapHeight);
    particles = particles.filter(particle => now - particle.born < trailLifetime);
    trailContext.fillStyle = '#f2f2f2';
    for (const { x, y, radius, born } of particles) {
      trailContext.globalAlpha = .56 * (1 - (now - born) / trailLifetime) ** 1.55;
      trailContext.beginPath();
      trailContext.arc(x, y, radius, 0, 2 * Math.PI);
      trailContext.fill();
    }
    trailContext.globalAlpha = 1;
  }

  function canOrbit() {
    return system.closest('details').open && visible && mapWidth > 0 && !reduced.matches && !paused && !globalPause && !pointerOnBody && !focusInMap && !dialog.open;
  }

  function schedule() {
    const moving = canOrbit();
    if (!moving) last = 0;
    if (particles.length && (!visible || reduced.matches || globalPause)) {
      particles = [];
      trailContext.clearRect(0, 0, mapWidth, mapHeight);
    }
    if (!frame && (moving || particles.length)) frame = requestAnimationFrame(tick);
  }

  function tick(now) {
    frame = 0;
    if (canOrbit()) {
      if (last) elapsed += Math.min(50, now - last) / 1000;
      last = now;
      placePlanets();
      if (trailContext && now >= nextTrailAt) {
        emitOrbitTrails(now);
        nextTrailAt = now + trailInterval;
      }
    }
    drawOrbitTrails(now);
    schedule();
  }

  function updateToggle() {
    toggle.hidden = reduced.matches;
    toggle.disabled = globalPause;
    toggle.textContent = paused ? 'Resume orbits' : 'Pause orbits';
    toggle.setAttribute('aria-pressed', String(paused));
    schedule();
  }

  toggle.addEventListener('click', () => {
    paused = !paused;
    updateToggle();
  });
  function updateBodyHover(event) {
    if (event.pointerType === 'touch') return;
    pointerOnBody = event.type === 'pointerenter';
    schedule();
  }

  for (const body of [sun, ...positions.map(({ planet }) => planet)]) {
    body.addEventListener('pointerenter', updateBodyHover);
    body.addEventListener('pointerleave', updateBodyHover);
  }
  map.addEventListener('focusin', () => { focusInMap = true; schedule(); });
  map.addEventListener('focusout', event => {
    focusInMap = map.contains(event.relatedTarget);
    schedule();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(map);
  new ResizeObserver(([{ contentRect: { width, height } }]) => {
    if (!width || !height) return;
    mapWidth = width;
    mapHeight = height;
    const centerX = width / 2;
    const centerY = height / 2;
    const diameter = sun.offsetWidth;
    sunBounds = [bounds(centerX, centerY, diameter + 6, diameter + 6),
      bounds(centerX, centerY - diameter / 2 + sunLabel.offsetTop + sunLabel.offsetHeight / 2,
        sunLabel.offsetWidth + 6, sunLabel.offsetHeight + 6)];
    for (const point of positions) {
      point.size = point.body.offsetWidth;
      point.labelWidth = point.label.offsetWidth;
      point.labelHeight = point.label.offsetHeight;
    }
    orbitVisuals.starfield(stars, width, height);
    if (trailContext) {
      const ratio = Math.min(devicePixelRatio, 1.5);
      trailContext.canvas.width = Math.round(width * ratio);
      trailContext.canvas.height = Math.round(height * ratio);
      trailContext.setTransform(ratio, 0, 0, ratio, 0, 0);
      particles = [];
    }
    placePlanets();
    schedule();
  }).observe(map);
  reduced.addEventListener('change', updateToggle);
  document.addEventListener('portfolio-motion', event => {
    globalPause = event.detail;
    updateToggle();
  });
  system.hidden = false;
  system.closest('details').addEventListener('toggle', schedule);
  updateToggle();
}

const orbitExplorer = document.querySelector('.orbit-explorer');
orbitExplorer.hidden = false;
orbitExplorer.querySelector('.orbit-close').addEventListener('click', () => {
  orbitExplorer.open = false;
  orbitExplorer.querySelector('summary').focus();
});
function openOrbitExplorer() {
  if (!orbitExplorer.open) return;
  orbitExplorer.removeEventListener('toggle', openOrbitExplorer);
  initializeProjectOrbit();
}
orbitExplorer.addEventListener('toggle', openOrbitExplorer);
openOrbitExplorer();

function createStarfield(canvas) {
  const ctx = canvas?.getContext('2d');
  if (!ctx) return { resize() {}, paint() {} };

  let width = 0;
  let height = 0;

  function resize() {
    width = document.documentElement.clientWidth;
    height = window.innerHeight;
    const pixelRatio = Math.min(devicePixelRatio, 1.5);
    canvas.width = Math.max(1, Math.round(width * pixelRatio));
    canvas.height = Math.max(1, Math.round(height * pixelRatio));
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }

  function noise(index) {
    const seed = Math.sin(index * 127.1 + 311.7) * 43758.5453;
    return seed - Math.floor(seed);
  }

  function paintStars(scrollY, motionScrollY) {
    const depthY = scrollY - motionScrollY * .42;
    const cellWidth = width < 700 ? 61 : 74;
    const cellHeight = width < 700 ? 88 : 68;
    const columns = Math.ceil(width / cellWidth);
    const first = Math.floor(depthY / cellHeight) - 1;
    const last = Math.ceil((depthY + height) / cellHeight) + 1;
    ctx.save();
    ctx.fillStyle = '#f5f5f5';
    for (let row = first; row < last; row++) {
      for (let column = 0; column < columns; column++) {
        const seed = row * 37 + column * 5;
        if (noise(seed + 18) < .19) continue;
        const x = (column + noise(seed + 1)) * cellWidth;
        const y = (row + noise(seed + 2)) * cellHeight - depthY;
        const brightness = noise(seed + 3);
        const bright = brightness > .85;
        const radius = bright ? 1.23 + (brightness - .85) * 4 : .43 + brightness * .72;
        if (bright) {
          const halo = ctx.createRadialGradient(x, y, 0, x, y, radius * 4.2);
          halo.addColorStop(0, '#ffffff62');
          halo.addColorStop(1, '#ffffff00');
          ctx.fillStyle = halo;
          ctx.fillRect(x - radius * 4.2, y - radius * 4.2, radius * 8.4, radius * 8.4);
          ctx.fillStyle = '#ffffff';
        }
        ctx.globalAlpha = bright ? .95 : .29 + brightness * .48;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        if (brightness > .965) {
          ctx.globalAlpha = .49;
          ctx.fillRect(x - radius * 3, y - .4, radius * 6, .8);
          ctx.fillRect(x - .4, y - radius * 3, .8, radius * 6);
        }
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }

  function paint(scrollY, motionScrollY) {
    if (!width || !height) return;
    ctx.clearRect(0, 0, width, height);
    paintStars(scrollY, motionScrollY);
  }

  return { resize, paint };
}

const scrollMotion = (() => {
  const prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const starfield = createStarfield(document.querySelector('.starfield'));
  const progress = document.querySelector('.reading-progress');
  const route = Array.from(document.querySelectorAll('.section-route a'), link => ({
    link, section: document.getElementById(link.hash.slice(1))
  }));
  let activeLink = route[0].link;
  const targets = document.querySelectorAll(
    '.hero-copy, .hero-stage, .section-heading, .featured-project, .technical-studies, .project-track, ' +
    '.project-system, .research-constellation, #experience-heading, .experience-entry, .toolkit-grid, ' +
    '#about > div, .skills-panel, #contact > div, .contact-links, .footer'
  );
  for (const target of targets) target.classList.add('scroll-effect');
  let paused = false;
  let pending = 0;
  let lastScroll = window.scrollY;
  let starTravel = prefersReducedMotion.matches ? 0 : lastScroll;
  let lastImpulseTime = 0;
  let impulse = 0;

  function paintScroll() {
    pending = 0;
    const viewportHeight = root.clientHeight;
    const maxScroll = root.scrollHeight - viewportHeight;
    const scrollY = Math.max(0, Math.min(window.scrollY, maxScroll));
    progress.style.setProperty('--scroll-progress', maxScroll > 0 ? scrollY / maxScroll : 0);
    starfield.paint(scrollY, starTravel);

    if (document.querySelector('.research-topic:target')) return;
    let current = route.findLast(({ section }) =>
      section.getBoundingClientRect().top <= viewportHeight * .4) ?? route[0];
    if (maxScroll > 0 && scrollY >= maxScroll - 2) current = route.at(-1);
    if (current.link === activeLink) return;
    activeLink.removeAttribute('aria-current');
    current.link.setAttribute('aria-current', 'location');
    activeLink = current.link;
  }

  function scheduleScroll() {
    if (!pending) pending = requestAnimationFrame(paintScroll);
  }

  function resizeStarfield() {
    starfield.resize();
    scheduleScroll();
  }

  function canAnimate() {
    return !paused && !prefersReducedMotion.matches;
  }

  function onScroll() {
    const y = window.scrollY;
    if (canAnimate()) {
      const now = performance.now();
      const residual = offset(now);
      starTravel += y - lastScroll;
      impulse = Math.max(-29, Math.min(29, residual + (y - lastScroll) * .17));
      lastImpulseTime = now;
    }
    lastScroll = y;
    scheduleScroll();
  }

  function offset(now) {
    return canAnimate() ? impulse * Math.exp(-Math.max(0, now - lastImpulseTime) / 160) : 0;
  }

  const reveals = new IntersectionObserver(changes => {
    for (const { target, isIntersecting } of changes) {
      if (!isIntersecting) continue;
      target.classList.remove('scroll-awaiting');
      reveals.unobserve(target);
    }
  }, { threshold: .08 });

  function syncMotion() {
    const enabled = canAnimate();
    root.classList.toggle('site-motion-paused', !enabled);
    impulse = 0;
    lastScroll = window.scrollY;
    reveals.disconnect();
    for (const target of targets) {
      const awaiting = enabled && target.getBoundingClientRect().top > window.innerHeight + 24;
      target.classList.toggle('scroll-awaiting', awaiting);
      if (awaiting) reveals.observe(target);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', resizeStarfield);
  window.addEventListener('hashchange', scheduleScroll);
  new ResizeObserver(scheduleScroll).observe(document.body);
  prefersReducedMotion.addEventListener('change', () => { syncMotion(); scheduleScroll(); });
  document.addEventListener('portfolio-motion', event => {
    paused = event.detail;
    syncMotion();
    scheduleScroll();
  });
  syncMotion();
  resizeStarfield();
  return { offset };
})();

(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const fields = new Map();
  let frame = 0;
  let paused = false;

  function scatter(pattern, index) {
    const phase = index * 2.399963;
    const a = (index * .618034) % 1;
    const b = (index * .754878) % 1;
    const radius = Math.sqrt(a);
    if (pattern === 'orbit') {
      const ring = .16 + (index % 4) * .049 + (b - .5) * .014;
      return [.5 + Math.cos(phase) * ring * 1.18, .48 + Math.sin(phase) * ring];
    }
    if (pattern === 'waves' || pattern === 'contact') {
      const x = .05 + a * .90;
      const lane = index % 13;
      const tide = Math.sin(x * 11 + lane * .17) * .12;
      return [x, .25 + lane * .036 + tide + (b - .5) * .024];
    }
    if (pattern === 'graph') {
      const spoke = index % 8;
      const angle = spoke * Math.PI / 4 + (b - .5) * .13;
      const span = index % 5 === 0 ? radius * .32 : Math.round(a * 4) * .078;
      return [.5 + Math.cos(angle) * span * 1.28, .5 + Math.sin(angle) * span];
    }
    if (pattern === 'field') {
      const column = index % 21;
      const x = .13 + column * .037;
      return [x + (b - .5) * .016, .32 + a * (.64 - x * .36) - Math.sin(x * 8) * .18];
    }
    return [.55 + Math.cos(phase) * radius * .43, .45 + Math.sin(phase) * radius * .39];
  }

  function paint(field, now, animate) {
    const { context, width, height, points, pointer } = field;
    if (!width || !height) return;
    context.clearRect(0, 0, width, height);
    if (animate) field.time += Math.min(40, now - field.lastTime) / 1000;
    field.lastTime = now;
    const wave = field.time * 1.1;
    const scrollDrift = animate ? scrollMotion.offset(now) : 0;
    const soft = field.pattern === 'skills' || field.pattern === 'contact' || field.pattern === 'timeline';
    const paths = [new Path2D(), new Path2D()];
    for (const point of points) {
      const dx = Math.cos(point.phase + wave * .85) * (soft ? 5 : 8);
      const dy = Math.sin(wave + point.x * 13 + point.phase * .10) * (soft ? 8 : 14);
      let x = point.x * width + dx + Math.sin(point.phase) * scrollDrift * .44;
      let y = point.y * height + dy + scrollDrift * (.34 + point.y * .48);
      const ox = x - pointer.x;
      const oy = y - pointer.y;
      const distance = Math.hypot(ox, oy);
      const force = animate ? Math.max(0, 1 - distance / 96) ** 2 : 0;
      if (force > 0) {
        const divisor = Math.max(1, distance);
        x += (ox - oy * .45) / divisor * force * 31;
        y += (oy + ox * .45) / divisor * force * 31;
      }
      const dot = point.radius + force * 1.1;
      const path = paths[point.accent || force > .27 ? 1 : 0];
      path.moveTo(x + dot, y);
      path.arc(x, y, dot, 0, Math.PI * 2);
    }
    context.fillStyle = soft ? 'rgba(238, 238, 238, .20)' : 'rgba(238, 238, 238, .63)';
    context.fill(paths[0]);
    context.fillStyle = soft ? 'rgba(255, 89, 105, .37)' : 'rgba(255, 89, 105, .86)';
    context.fill(paths[1]);
  }

  function schedule() {
    if (!frame && [...fields.values()].some(field => field.visible)) frame = requestAnimationFrame(draw);
  }

  function draw(now) {
    frame = 0;
    const animate = !paused && !motion.matches;
    for (const field of fields.values()) {
      if (field.visible) paint(field, now, animate);
    }
    if (animate) schedule();
  }

  const inView = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      const field = fields.get(target);
      field.visible = isIntersecting;
      field.lastTime = performance.now();
    }
    schedule();
  });

  const resize = new ResizeObserver(entries => {
    for (const {target, contentRect} of entries) {
      const field = fields.get(target);
      const ratio = Math.min(devicePixelRatio, 1.6);
      field.width = contentRect.width;
      field.height = contentRect.height;
      target.width = Math.max(1, Math.round(field.width * ratio));
      target.height = Math.max(1, Math.round(field.height * ratio));
      field.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    schedule();
  });

  for (const canvas of document.querySelectorAll('canvas[data-particles]')) {
    const context = canvas.getContext('2d');
    if (!context) continue;
    const pattern = canvas.dataset.particles;
    const host = canvas.parentElement;
    const count = pattern === 'skills' || pattern === 'timeline' ? 150 : 400;
    const points = Array.from({ length: count }, (_, i) => {
      const [x, y] = scatter(pattern, i);
      return { x, y, phase: i * 2.399963, radius: .65 + (i % 7) * .13, accent: i % 21 === 0 };
    });
    const pointer = { x: Infinity, y: Infinity };
    fields.set(canvas, { context, pattern, points, pointer, width: 0, height: 0, visible: false, time: 0, lastTime: performance.now() });
    host.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch' || paused || motion.matches) return;
      const bounds = canvas.getBoundingClientRect();
      pointer.x = event.clientX - bounds.left;
      pointer.y = event.clientY - bounds.top;
    });
    host.addEventListener('pointerleave', () => { pointer.x = pointer.y = Infinity; });
    inView.observe(canvas);
    resize.observe(canvas);
  }

  motion.addEventListener('change', schedule);
  document.addEventListener('portfolio-motion', event => {
    paused = event.detail;
    for (const field of fields.values()) {
      field.lastTime = performance.now();
      field.pointer.x = field.pointer.y = Infinity;
    }
    schedule();
  });
})();
