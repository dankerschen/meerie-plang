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
  const GEOMETRY = {"width": 850, "height": 880, "zones": {"upper": [16, 22, 818, 338], "left": [16, 402, 409, 392], "right": [425, 402, 409, 392]}, "furniture": [["castle", 44, 326, 176], ["rack", 248, 316, 150], ["hammock", 438, 326, 196], ["carrot-bowl", 684, 330, 112], ["hay-stand", 36, 736, 130], ["box-house", 180, 736, 160], ["green-bowl", 328, 758, 88], ["cloth-table", 438, 736, 160], ["hay-box", 608, 736, 148], ["green-bowl", 730, 766, 88]], "walks": {"upper": [32, 818, 322, 358, 214], "left": [30, 424, 734, 790, 214], "right": [428, 820, 734, 790, 214]}, "food": {"upper": [323, 740], "left": [101, 372], "right": [682, 774]}};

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
  const ease = (t) => t * t * (3 - 2 * t); // soft start, soft stop
  const POSES = ['stand', 'walk', 'eat', 'sit', 'up', 'groom', 'sleep', 'front'];

  // Each one has its own character: the higher the number, the more often.
  const CHARACTER = {
    P: { wander: 3, dash: 3, popcorn: 3, up: 2, eat: 1, bowl: 1, groom: 1, hello: 1, sit: 1, sleep: .5 },
    C: { wander: 2, dash: .5, popcorn: 1, up: 1, eat: 3, bowl: 3, groom: 2, hello: 2, sit: 1, sleep: 1 },
    M: { wander: 2, dash: .5, popcorn: .7, up: 1, eat: 2, bowl: 1, groom: 2, hello: 1, sit: 3, sleep: 3 },
  };

  // Every frame of the walk and every mood is a picture of its own, stacked.
  const frames = (child) => POSES.map((p) => `<img class="pose ${p}${p === 'stand' ? ' on' : ''}" src="${IMG}pig-${child.toLowerCase()}-${p}.png" alt="" draggable="false">`).join('');

  function live(walker, walk, food) {
    const child = walker.dataset.child;
    const body = walker.querySelector('.body');
    const [from, to, back, front, width] = walk;
    let x = (from + to - width) / 2 + between(-60, 60);
    let y = between(back, front);
    let facing = 1;
    let last = '';
    const queue = []; // steps: (timeSinceStart, secondsSinceLastFrame) => done?

    const pose = (name, soft = true) => {
      if (walker.dataset.pose === name) return;
      walker.classList.toggle('soft', soft);
      walker.dataset.pose = name;
      for (const img of body.querySelectorAll('.pose')) img.classList.toggle('on', img.classList.contains(name));
    };
    const place = (lift = 0, tilt = 0) => {
      walker.style.left = pct(x, GEOMETRY.width);
      walker.style.bottom = pct(GEOMETRY.height - y, GEOMETRY.height);
      // further back is a little smaller and behind the others
      walker.style.scale = (.9 + .1 * (y - back) / (front - back || 1)).toFixed(3);
      walker.style.zIndex = Math.round(y);
      body.style.transform = `translateY(${(-lift).toFixed(2)}cqw) rotate(${tilt.toFixed(2)}deg)`;
    };
    const face = (direction) => {
      if (direction === facing) return;
      facing = direction;
      walker.classList.toggle('left', direction < 0);
      // turn round with a little squeeze, never flat as paper
      walker.querySelector('.turn').animate([{ scale: '.8 1.05' }, { scale: '1 1' }], { duration: 180, easing: 'ease-out' });
    };

    function goTo(tx, ty, speed) {
      let start;
      queue.push((t) => {
        if (!start) {
          start = { x, y, time: Math.max(.35, Math.hypot(tx - x, ty - y) / speed) };
          if (Math.abs(tx - x) > 4) face(tx > x ? 1 : -1);
        }
        const k = Math.min(1, t / start.time);
        x = start.x + (tx - start.x) * ease(k);
        y = start.y + (ty - start.y) * ease(k);
        // one step for every 34 units walked, so the paws keep pace with the ground
        const step = Math.hypot(x - start.x, y - start.y) / 34 * Math.PI;
        pose(k < 1 && Math.sin(step) > 0 ? 'walk' : 'stand', false);
        place(Math.abs(Math.sin(step)) * .55, Math.sin(step) * 1.6);
        return k === 1;
      });
    }
    const hold = (name, seconds, extra) => queue.push((t) => {
      pose(name);
      place(...(extra ? extra(t) : [0, 0]));
      return t > seconds;
    });
    const bubble = (text, className, seconds) => {
      const node = el('span', `bubble ${className}`, text);
      walker.append(node);
      setTimeout(() => node.remove(), seconds * 1000);
    };
    const anywhere = () => [between(from, to - width), between(back, front)];
    // Stand at a bowl or the hay, nose first.
    const reach = (spot) => {
      const side = x + width / 2 < spot ? 1 : -1;
      const tx = Math.min(to - width, Math.max(from, side > 0 ? spot - width * .88 : spot - width * .12));
      goTo(tx, back + (front - back) * .25, 150);
      queue.push(() => { face(spot > x + width / 2 ? 1 : -1); return true; });
    };

    const DOES = {
      wander: () => { goTo(...anywhere(), between(90, 150)); hold('stand', between(.6, 1.8)); },
      dash: () => { for (let i = 0; i < 3; i++) goTo(...anywhere(), between(330, 430)); hold('stand', 1); },
      popcorn: () => {
        const jumps = 2 + Math.floor(Math.random() * 3);
        queue.push((t) => {
          const n = t / .46;
          if (n >= jumps) { place(); return true; }
          if (Math.floor(n) % 2) face(-1); else face(1);
          pose(n % 1 > .15 && n % 1 < .85 ? 'walk' : 'stand', false);
          place(Math.sin((n % 1) * Math.PI) * 5.5, Math.sin((n % 1) * Math.PI * 2) * -9);
          return false;
        });
        hold('stand', .8);
      },
      eat: () => { reach(food[0]); hold('eat', between(3, 6), (t) => [0, Math.sin(t * 13) * .7]); },
      bowl: () => { reach(food[1]); hold('eat', between(2.5, 5), (t) => [-Math.abs(Math.sin(t * 9)) * .35, 0]); },
      groom: () => hold('groom', between(2.5, 4.5), (t) => [0, Math.sin(t * 8) * 1.3]),
      up: () => hold('up', between(1.8, 3.2), (t) => [0, Math.sin(t * 2.2) * 1.5]),
      hello: () => { queue.push(() => { bubble('wiik!', 'say', 1.8); return true; }); hold('front', between(2, 3), (t) => [t < .5 ? Math.sin(t * Math.PI * 4) ** 2 * 1.2 : 0, 0]); },
      sit: () => hold('sit', between(3, 6)),
      sleep: () => {
        let next = 1;
        hold('sleep', between(6, 11), (t) => {
          if (t > next) { next += 1.7; bubble('z', 'snore', 1.6); }
          return [0, 0];
        });
      },
    };

    function choose() {
      const options = Object.entries(CHARACTER[child]).filter(([name]) => name !== last);
      let roll = Math.random() * options.reduce((sum, [, w]) => sum + w, 0);
      const [name] = options.find(([, w]) => (roll -= w) <= 0) || options[0];
      // after standing still for long, stretch the legs first
      if (['sleep', 'sit', 'groom'].includes(last) && ['sleep', 'sit', 'groom'].includes(name)) goTo(...anywhere(), 110);
      last = name;
      walker.dataset.does = name;
      DOES[name]();
    }

    place();
    hold('stand', between(0, 1.5));
    let began, previous, seen = false, waited = 0;
    function frame(now) {
      if (!walker.isConnected) {
        // not on the page yet: wait a moment; taken off again: stop for good
        if (!seen && waited++ < 120) requestAnimationFrame(frame);
        return;
      }
      seen = true;
      if (!queue.length) choose();
      began ??= now;
      // time asleep in the background does not count
      if (previous && now - previous > 250) began += now - previous;
      previous = now;
      if (queue[0]((now - began) / 1000)) { queue.shift(); began = undefined; }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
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
    scene.innerHTML = `<img class="frame" src="${IMG}cage.svg" alt="">`;
    for (const part of Object.keys(PARTS)) scene.append(zone(part, week, mine));
    for (const [name, x, floor, w] of GEOMETRY.furniture) {
      scene.insertAdjacentHTML('beforeend', picture(name, 'thing'));
      scene.lastElementChild.style.cssText = `left:${pct(x, GEOMETRY.width)};bottom:${pct(GEOMETRY.height - floor, GEOMETRY.height)};width:${pct(w, GEOMETRY.width)}`;
    }
    for (const part of Object.keys(PARTS)) {
      const child = R.CHILDREN[R.childFor(PARTS[part], week)];
      const [from, to, back, front, width] = GEOMETRY.walks[part];
      const walker = el('div', 'walker');
      walker.dataset.child = child;
      walker.dataset.pose = 'stand';
      if (mine && child !== mine) walker.classList.add('other');
      walker.style.cssText = `left:${pct((from + to - width) / 2, GEOMETRY.width)};bottom:${pct(GEOMETRY.height - front, GEOMETRY.height)};width:${pct(width, GEOMETRY.width)};z-index:${front}`;
      walker.innerHTML = `<div class="turn"><div class="body">${frames(child)}</div></div>`;
      scene.append(walker);
      if (!still && !calm()) live(walker, GEOMETRY.walks[part], GEOMETRY.food[part]);
    }
    // the low glass front goes over everything: that puts it all inside the cage
    scene.insertAdjacentHTML('beforeend', `<img class="glass" src="${IMG}cage-front.svg" alt="">`);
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
