// The two-storey cage as one illustrated scene: the upper floor, the lower left
// and the lower right. Each part is tinted for the child who does it that week,
// and the family's three guinea pigs roam all of it.
(function (root) {
  'use strict';
  const R = root.Rotation;

  // The pictures live in img/ next to this file (also when p/, c/, m/ load it).
  const IMG = new URL('img/', document.currentScript.src).href;
  const picture = (name, className = '') => `<img class="${className}" src="${IMG}${name}.png" alt="" draggable="false">`;

  // Where things are, in pixels of img/cage.webp.
  const GEOMETRY = {"width": 850, "height": 880, "zones": {"upper": [28, 26, 796, 336], "left": [28, 394, 398, 390], "right": [426, 394, 398, 390]}, "furniture": [["castle", 44, 326, 176], ["rack", 248, 318, 130], ["hammock", 392, 326, 180], ["carrot-bowl", 646, 340, 92], ["box-house", 178, 730, 156], ["tray-stand", 34, 766, 140], ["green-bowl", 440, 776, 84], ["cloth-table", 556, 732, 158], ["hay-box", 704, 760, 122]], "pig": 164, "perches": [["up", 482, 224], ["down", 256, 640], ["down", 104, 674], ["down", 635, 640]], "floors": {"up": [32, 818, 322, 358], "down": [30, 820, 734, 790]}, "ramp": {"down": [471, 728], "up": [705, 318]}, "starts": {"upper": ["up", 425], "left": ["down", 226], "right": ["down", 622]}, "food": {"hay": [["up", 312], ["down", 765], ["down", 104]], "bowl": [["up", 692], ["down", 482]]}};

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

  // The three guinea pigs belong to everyone: dark, tan and tri(coloured).
  const PIGS = ['dark', 'tan', 'tri'];
  // Each one has its own character: the higher the number, the more often.
  const CHARACTER = {
    tan: { perch: 2.5, stairs: 2.5, wander: 3, dash: 3, popcorn: 3, up: 2, eat: 1, bowl: 1, groom: 1, hello: 1, sit: 1, sleep: .5 },
    tri: { perch: 1.2, stairs: 1.5, wander: 2, dash: .5, popcorn: 1, up: 1, eat: 3, bowl: 3, groom: 2, hello: 2, sit: 1, sleep: 1 },
    dark: { perch: 1, stairs: 1, wander: 2, dash: .5, popcorn: .7, up: 1, eat: 2, bowl: 1, groom: 2, hello: 1, sit: 3, sleep: 3 },
  };

  // Every frame of the walk and every mood is a picture of its own, stacked.
  // The tricolour one looks different from each side: its "-l" pictures show the left one.
  const TWO_SIDED = ['tri'];
  const shot = (pig, p, side = '') => `<img class="pose ${p}${side ? ' alt' : ''}${p === 'stand' ? ' on' : ''}" src="${IMG}pig-${pig}-${p}${side}.png" alt="" draggable="false">`;
  const frames = (pig) => POSES.map((p) => shot(pig, p) + (TWO_SIDED.includes(pig) ? shot(pig, p, '-l') : '')).join('');

  // Guinea pigs go wherever they like: both floors, with the stairs in between.
  function live(walker, start) {
    const who = walker.dataset.pig;
    const scene = walker.closest('.cage');
    const behind = scene.querySelector('.behind');
    const body = walker.querySelector('.body');
    const width = GEOMETRY.pig;
    const floors = GEOMETRY.floors;
    let floor = start[0];
    let planned = floor; // where it will be once the queued steps are done
    let x = start[1] - width / 2;
    let y = floors[floor][3] - between(0, 20);
    let facing = 1;
    let climbing = false;
    let perched = false;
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
      const [, , back, front] = floors[floor];
      walker.style.scale = (.9 + .1 * Math.min(1, Math.max(0, (y - back) / (front - back)))).toFixed(3);
      // on the stairs it is at the very back: in the layer the upper floor cuts through
      const home = climbing ? behind : scene;
      if (walker.parentElement !== home) home.append(walker);
      walker.style.zIndex = Math.round(y);
      if (climbing) walker.style.scale = '.86';
      if (perched) walker.style.scale = '.86';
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
    const other = (f) => (f === 'up' ? 'down' : 'up');
    const spotOn = (f) => [between(floors[f][0], floors[f][1] - width), between(floors[f][2], floors[f][3])];
    // Up or down the stairs: to the near end, climb, and off at the far end.
    function climb(to, speed) {
      const from = other(to);
      const [ax, ay] = GEOMETRY.ramp[from];
      const [bx, by] = GEOMETRY.ramp[to];
      goTo(ax - width / 2, ay, speed);
      let time;
      queue.push((t) => {
        time ??= Math.hypot(bx - ax, by - ay) / (speed * .7);
        face(bx > ax ? 1 : -1);
        const k = Math.min(1, t / time);
        x = ax - width / 2 + (bx - ax) * ease(k);
        y = ay + (by - ay) * ease(k);
        floor = k < .5 ? from : to;
        climbing = k < 1;
        const step = ease(k) * Math.hypot(bx - ax, by - ay) / 34 * Math.PI;
        pose(k < 1 && Math.sin(step) > 0 ? 'walk' : 'stand', false);
        // nose up going up, nose down going down; flattening out at both ends
        place(Math.abs(Math.sin(step)) * .4, (to === 'up' ? -36 : 36) * Math.min(1, Math.min(k, 1 - k) * 6));
        return k === 1;
      });
      planned = to;
    }
    function walkTo(f, tx, ty, speed) {
      if (f !== planned) climb(f, speed);
      goTo(tx, ty, speed);
    }
    const anywhere = (change = .3) => {
      const f = Math.random() < change ? other(planned) : planned;
      return [f, ...spotOn(f)];
    };
    // Stand at a bowl or the hay, nose first; mostly on the floor it is on already.
    const reach = (spots, speed = 150) => {
      const near = spots.filter(([f]) => f === planned);
      const list = near.length && Math.random() < .7 ? near : spots;
      const [f, spot] = list[Math.floor(Math.random() * list.length)];
      const [from, to, back, front] = floors[f];
      // which side it arrives from: the stairs, or where it is now
      const comingFrom = f === planned ? x + width / 2 : GEOMETRY.ramp[f][0];
      const side = comingFrom < spot ? 1 : -1;
      const tx = Math.min(to - width, Math.max(from, side > 0 ? spot - width * .88 : spot - width * .12));
      walkTo(f, tx, back + (front - back) * .25, speed);
      queue.push(() => { face(spot > x + width / 2 ? 1 : -1); return true; });
    };

    // A jump in an arc, up onto a piece of furniture or down again.
    function hop(tx, ty, up) {
      let from;
      queue.push((t) => {
        if (!from) {
          from = { x, y };
          if (Math.abs(tx - x) > 4) face(tx > x ? 1 : -1);
        }
        const k = Math.min(1, t / .5);
        perched = up || k < .5;
        x = from.x + (tx - from.x) * k;
        y = from.y + (ty - from.y) * ease(k);
        pose(k > .1 && k < .9 ? 'walk' : 'stand', false);
        place(Math.sin(k * Math.PI) * 5, (up ? -12 : 12) * Math.sin(k * Math.PI));
        return k === 1;
      });
    }
    function perch() {
      // one guinea pig per piece of furniture
      const taken = [...scene.querySelectorAll('.walker')].map((w) => w.dataset.perch);
      const free = GEOMETRY.perches.map((p, i) => [...p, i]).filter((p) => !taken.includes(`${p[3]}`));
      const near = free.filter(([f]) => f === planned);
      const list = near.length && Math.random() < .7 ? near : free;
      const [f, middle, height, index] = list[Math.floor(Math.random() * list.length)];
      const [from, to, back, front] = floors[f];
      const ground = back + (front - back) * .7;
      const beside = Math.min(to - width, Math.max(from, middle - width / 2 + (Math.random() < .5 ? -90 : 90)));
      walker.dataset.perch = index;
      walkTo(f, beside, ground, 140);
      hop(middle - width / 2, height, true);
      hold(['stand', 'sit', 'groom'][Math.floor(Math.random() * 3)], between(2.5, 5.5));
      hop(beside, ground, false);
      queue.push(() => { delete walker.dataset.perch; return true; });
    }

    const DOES = {
      perch,
      wander: () => { walkTo(...anywhere(), between(90, 150)); hold('stand', between(.6, 1.8)); },
      stairs: () => { climb(other(planned), 130); goTo(...spotOn(planned), 120); hold('stand', between(.5, 1.2)); },
      dash: () => { for (let i = 0; i < 3; i++) goTo(...spotOn(planned), between(330, 430)); hold('stand', 1); },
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
      eat: () => { reach(GEOMETRY.food.hay); hold('eat', between(3, 6), (t) => [0, Math.sin(t * 13) * .7]); },
      bowl: () => { reach(GEOMETRY.food.bowl); hold('stand', between(2.5, 5), (t) => [-Math.abs(Math.sin(t * 7)) * .3, 9]); },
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
      const options = Object.entries(CHARACTER[who]).filter(([name]) => name !== last);
      let roll = Math.random() * options.reduce((sum, [, w]) => sum + w, 0);
      const [name] = options.find(([, w]) => (roll -= w) <= 0) || options[0];
      // after standing still for long, stretch the legs first
      if (['sleep', 'sit', 'groom'].includes(last) && ['sleep', 'sit', 'groom'].includes(name)) goTo(...spotOn(planned), 110);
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
  function zone(part, week, mine, pick) {
    const job = R.JOBS[PARTS[part]];
    const child = R.CHILDREN[R.childFor(PARTS[part], week)];
    const node = el(pick ? 'button' : 'div', `zone ${part}`);
    node.dataset.child = child;
    if (mine) node.classList.add(child === mine ? 'mine' : 'other');
    if (pick) node.addEventListener('click', () => pick(child));
    else node.setAttribute('role', 'group');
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
  // pick: on the start screen each part is a button that chooses its child.
  root.cage = function (week, mine = null, still = false, pick = null) {
    const scene = el('div', pick ? 'cage pick' : 'cage');
    scene.style.aspectRatio = `${GEOMETRY.width} / ${GEOMETRY.height}`;
    scene.innerHTML = `<img class="frame" src="${IMG}cage.webp" alt="">`;
    for (const part of Object.keys(PARTS)) scene.append(zone(part, week, mine, pick));
    for (const [name, x, floor, w] of GEOMETRY.furniture) {
      scene.insertAdjacentHTML('beforeend', picture(name, 'thing'));
      scene.lastElementChild.style.cssText = `left:${pct(x, GEOMETRY.width)};bottom:${pct(GEOMETRY.height - floor, GEOMETRY.height)};width:${pct(w, GEOMETRY.width)}`;
    }
    scene.append(el('div', 'behind'));
    Object.keys(PARTS).forEach((part, n) => {
      const pig = PIGS[(n + week) % PIGS.length];
      const [floor, middle] = GEOMETRY.starts[part];
      const front = GEOMETRY.floors[floor][3];
      const width = GEOMETRY.pig;
      const walker = el('div', 'walker');
      walker.dataset.pig = pig;
      if (TWO_SIDED.includes(pig)) walker.classList.add('two');
      walker.dataset.pose = 'stand';
      walker.style.cssText = `left:${pct(middle - width / 2, GEOMETRY.width)};bottom:${pct(GEOMETRY.height - front, GEOMETRY.height)};width:${pct(width, GEOMETRY.width)};z-index:${front}`;
      walker.innerHTML = `<div class="turn"><div class="body">${frames(pig)}</div></div>`;
      scene.append(walker);
      if (!still && !calm()) live(walker, [floor, middle]);
    });
    // the low glass front goes over everything: that puts it all inside the cage
    scene.insertAdjacentHTML('beforeend', `<img class="glass" src="${IMG}cage-front.svg" alt="">`);
    return scene;
  };

  const pig = (name, pose = 'stand') => picture(`pig-${name}-${pose}`, 'pig');
  root.meeriePic = picture;
  root.meeriePig = pig;
  root.cagePartOf = (childIndex, week) => Object.keys(PARTS).find((p) => R.childFor(PARTS[p], week) === childIndex);
  root.cagePartTitle = (part) => TITLES[part];
})(globalThis);
