// A drawing of the two-storey cage: the upper floor, the lower left and the
// lower right. Each part is coloured for the child who does it that week.
(function (root) {
  'use strict';
  const R = root.Rotation;

  // The pictures live in img/ next to this file (also when p/, c/, m/ load it).
  const IMG = new URL('img/', document.currentScript.src).href;
  const picture = (name, className = '') => `<img class="${className}" src="${IMG}${name}.png" alt="">`;

  // What stands in each part of the cage, with its share of the width.
  const FURNITURE = {
    upper: [['castle', 1], ['rack', .95], ['hammock', 1], ['carrot-bowl', .65]],
    left: [['hay-stand', .9], ['box-house', 1], ['green-bowl', .6]],
    right: [['cloth-table', 1], ['hay-box', .95], ['green-bowl', .6]],
  };

  // Which job (index into R.JOBS) belongs to which part of the cage.
  const PARTS = { upper: 1, left: 0, right: 2 };
  const TITLES = { upper: 'Uewen', left: 'Ënne lénks', right: 'Ënne riets' };

  const pig = (child) => picture(`pig-${child.toLowerCase()}`, 'pig');
  // The child's house on the start screen, with its guinea pig in front of the door.
  const home = (child) => `<span class="home" aria-hidden="true">${picture('house-front', 'house')}${pig(child)}</span>`;
  root.meeriePic = picture;
  root.meeriePig = pig;
  root.meerieHome = home;
  root.cagePartOf = (childIndex, week) => Object.keys(PARTS).find((p) => R.childFor(PARTS[p], week) === childIndex);
  root.cagePartTitle = (part) => TITLES[part];

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function zone(part, week, mine) {
    const job = R.JOBS[PARTS[part]];
    const child = R.CHILDREN[R.childFor(PARTS[part], week)];
    const node = el('div', `zone ${part}`);
    node.dataset.child = child;
    if (mine) node.classList.add(child === mine ? 'mine' : 'other');
    node.setAttribute('role', 'group');
    node.setAttribute('aria-label', `${TITLES[part]}: ${child}, ${job.name}`);
    const info = el('div', 'info');
    info.append(el('span', 'initial', child), el('span', 'emoji'), el('span', 'name', job.name));
    const art = el('div', 'art');
    art.innerHTML = FURNITURE[part].map(([name, share]) => `<span style="flex:${share}">${picture(name)}</span>`).join('');
    info.querySelector('.emoji').innerHTML = picture(job.icon);
    node.append(el('div', 'where', TITLES[part]), info, art);
    if (child === mine) art.insertAdjacentHTML('afterend', pig(child));
    return node;
  }

  // mine: 'P', 'C' or 'M' to stand out, or null to colour all three parts.
  root.cage = function (week, mine = null) {
    const cage = el('div', 'cage');
    const upper = el('div', 'storey top');
    const lower = el('div', 'storey bottom');
    upper.append(zone('upper', week, mine));
    lower.append(zone('left', week, mine), zone('right', week, mine));
    cage.append(upper, lower);
    return cage;
  };
})(globalThis);
