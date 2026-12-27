// The two-storey cage as one illustrated scene: the upper floor, the lower left
// and the lower right. Each part is tinted for the child who does it that week,
// and that child's guinea pig lives in it.
(function (root) {
  'use strict';
  const R = root.Rotation;

  // The pictures live in img/ next to this file (also when p/, c/, m/ load it).
  const IMG = new URL('img/', document.currentScript.src).href;
  const picture = (name, className = '') => `<img class="${className}" src="${IMG}${name}.png" alt="" draggable="false">`;

  // Where things are, in pixels of img/cage.png.
  const GEOMETRY = {"width": 850, "height": 880, "zones": {"upper": [68, 20, 727, 338], "left": [18, 388, 406, 411], "right": [426, 388, 406, 411]}, "furniture": [["castle", 82, 318, 164], ["rack", 262, 318, 138], ["hammock", 424, 318, 180], ["carrot-bowl", 660, 322, 96], ["hay-stand", 40, 706, 122], ["box-house", 170, 706, 152], ["green-bowl", 330, 712, 80], ["cloth-table", 444, 706, 152], ["hay-box", 604, 706, 142], ["green-bowl", 752, 716, 76]], "walks": {"upper": [88, 780, 353, 180], "left": [34, 420, 790, 180], "right": [430, 818, 790, 180]}};

  // Which job (index into R.JOBS) belongs to which part of the cage.
  const PARTS = { upper: 1, left: 0, right: 2 };
  const TITLES = { upper: 'Uewen', left: 'Ënne lénks', right: 'Ënne riets' };

  const pct = (v, total) => `${(v / total * 100).toFixed(2)}%`;
  const box = (x, y, w, h) => `left:${pct(x, GEOMETRY.width)};top:${pct(y, GEOMETRY.height)};width:${pct(w, GEOMETRY.width)};height:${pct(h, GEOMETRY.height)}`;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // ---- The guinea pigs' little life ---------------------------------------
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const between = (a, b) => a + Math.random() * (b - a);

  function live(walker, range) {
    const img = walker.querySelector('img');
    const child = walker.dataset.child.toLowerCase();
    const pose = (name) => { img.src = `${IMG}pig-${child}-${name}.png`; walker.dataset.pose = name; };
    // Load every pose first, so that changing frames never flickers.
    for (const name of ['stand', 'walk', 'eat', 'sit']) new Image().src = `${IMG}pig-${child}-${name}.png`;
    let at = Number(walker.dataset.at);
    let started = false;
    const later = (fn, ms) => setTimeout(() => {
      // The scene is rebuilt when the week changes: old pigs stop by themselves.
      if (walker.isConnected) { started = true; fn(); } else if (!started) later(fn, ms);
    }, ms);

    function rest() {
      const name = ['eat', 'sit', 'stand', 'eat'][Math.floor(Math.random() * 4)];
      pose(name);
      later(walk, between(2500, 6000));
    }
    function walk() {
      let target = between(range[0], range[1]);
      if (Math.abs(target - at) < (range[1] - range[0]) * .25) target = at > (range[0] + range[1]) / 2 ? range[0] : range[1];
      const duration = Math.abs(target - at) * 90; // the same pace everywhere
      walker.classList.toggle('left', target < at);
      walker.style.transitionDuration = `${duration}ms`;
      walker.style.left = `${target}%`;
      at = target;
      const end = Date.now() + duration;
      let step = false;
      (function paw() {
        if (Date.now() >= end) return rest();
        step = !step;
        pose(step ? 'walk' : 'stand');
        later(paw, 190);
      })();
    }
    later(rest, between(0, 1200));
  }

  // ---- The scene -----------------------------------------------------------
  function zone(part, week, mine) {
    const job = R.JOBS[PARTS[part]];
    const child = R.CHILDREN[R.childFor(PARTS[part], week)];
    const node = el('div', `zone ${part}`);
    node.dataset.child = child;
    if (mine) node.classList.add(child === mine ? 'mine' : 'other');
    node.setAttribute('role', 'group');
    node.setAttribute('aria-label', `${TITLES[part]}: ${child}, ${job.name}`);
    node.style.cssText = box(...GEOMETRY.zones[part]);
    const info = el('div', 'info');
    const icon = el('span', 'emoji');
    icon.innerHTML = picture(job.icon);
    info.append(el('span', 'initial', child), icon, el('span', 'name', job.name));
    node.append(info);
    return node;
  }

  // mine: 'P', 'C' or 'M' to stand out, or null to colour all three parts.
  // still: no movement (for paper).
  root.cage = function (week, mine = null, still = false) {
    const scene = el('div', 'cage');
    scene.style.aspectRatio = `${GEOMETRY.width} / ${GEOMETRY.height}`;
    scene.innerHTML = picture('cage', 'frame');
    for (const part of Object.keys(PARTS)) scene.append(zone(part, week, mine));
    for (const [name, x, floor, w] of GEOMETRY.furniture) {
      scene.insertAdjacentHTML('beforeend', picture(name, 'thing'));
      scene.lastElementChild.style.cssText = `left:${pct(x, GEOMETRY.width)};bottom:${pct(GEOMETRY.height - floor, GEOMETRY.height)};width:${pct(w, GEOMETRY.width)}`;
    }
    for (const part of Object.keys(PARTS)) {
      const child = R.CHILDREN[R.childFor(PARTS[part], week)];
      const [from, to, floor, w] = GEOMETRY.walks[part];
      const range = [from / GEOMETRY.width * 100, (to - w) / GEOMETRY.width * 100];
      const walker = el('div', 'walker');
      walker.dataset.child = child;
      walker.dataset.pose = 'stand';
      walker.dataset.at = (range[0] + range[1]) / 2;
      if (mine && child !== mine) walker.classList.add('other');
      walker.style.cssText = `left:${walker.dataset.at}%;bottom:${pct(GEOMETRY.height - floor, GEOMETRY.height)};width:${pct(w, GEOMETRY.width)}`;
      walker.innerHTML = picture(`pig-${child.toLowerCase()}-stand`);
      scene.append(walker);
      if (!still && !calm()) live(walker, range);
    }
    return scene;
  };

  const pig = (child, pose = 'stand') => picture(`pig-${child.toLowerCase()}-${pose}`, 'pig');
  // The child's house on the start screen, with its guinea pig in front of the door.
  root.meerieHome = (child) => `<span class="home" aria-hidden="true">${picture('house-front', 'house')}${pig(child)}</span>`;
  root.meeriePic = picture;
  root.meeriePig = pig;
  root.cagePartOf = (childIndex, week) => Object.keys(PARTS).find((p) => R.childFor(PARTS[p], week) === childIndex);
  root.cagePartTitle = (part) => TITLES[part];
})(globalThis);
