// Shared wiring for the tree mockups: the scroll scene, the generation note, the person card,
// the name search and the zoom buttons. Pass { init: false } when the page starts the stage itself.
function treePage(opts, { init = true } = {}) {
  const box = document.querySelector('.box');
  const gen = document.querySelector('.gen'), card = document.querySelector('.card');
  const byGen = [];
  const tree = new GrowingTree(box, {
    data: FAMILY, ...opts,
    onGen(g, D) {
      if (!byGen.length) for (const n of tree.nodes) (byGen[n.d] ||= []).push(n.n);
      const names = byGen[g] || [];
      gen.querySelector('b').textContent = `Колено ${g + 1} од ${D + 1}`;
      gen.querySelector('span').textContent = names.length > 4 ? `${names.slice(0, 4).join(', ')} и још ${names.length - 4}` : names.join(', ');
    },
    onSelect(n) {
      if (!n) { card.className = 'card empty'; card.innerHTML = 'Кликните на име на стаблу или потражите претка по имену.'; return; }
      const line = []; for (let k = n.p; k; k = k.p) line.push(k.n);
      card.className = 'card';
      card.innerHTML = `<span class="ph" aria-hidden="true">${n.n[0]}</span><div><h3>${n.n}</h3>
        <p class="meta">${[n.y, n.s ? '× ' + n.s : '', 'колено ' + (n.d + 1)].filter(Boolean).join(' · ')}</p>
        <p class="bio">${line.length ? 'Лоза: ' + line.join(' ← ') + '.' : 'Родоначелник куће.'} Овде ће стајати животопис и фотографије.</p>
        <button class="add" type="button">Додај фотографију</button></div>`;
    },
  });

  // search: type a name, pick the person, the camera flies there
  const form = document.querySelector('.find');
  if (form) {
    const input = form.querySelector('input'), list = form.querySelector('.hits');
    const go = (n) => { tree.focus(n); list.replaceChildren(); input.value = n.n; };
    input.addEventListener('input', () => {
      list.replaceChildren(...tree.find(input.value).slice(0, 5).map((n) => {
        const b = document.createElement('button'); b.type = 'button';
        b.innerHTML = `<b>${n.n}</b>${n.y ? ' ' + n.y : ''}<span>${n.p ? 'од ' + n.p.n : 'родоначелник'}</span>`;
        b.addEventListener('click', () => go(n));
        return b;
      }));
    });
    form.addEventListener('submit', (e) => { e.preventDefault(); const n = tree.find(input.value)[0]; if (n) go(n); });
  }
  document.querySelectorAll('.zoom [data-z]').forEach((b) => b.addEventListener('click', () => {
    b.dataset.z === 'reset' ? tree.reset() : tree.zoomAt(+b.dataset.z);
  }));

  Scenes.grow = (root, o = {}) => Stage.scene(root, {
    hold: o.hold ?? 4,
    rest() { tree.setProgress(1); },
    build(tl) { const s = { p: 0 }; tl.to(s, { p: 1, duration: 1, onUpdate: () => tree.setProgress(s.p) }, 0); },
  });
  addEventListener('load', () => tree.resize());
  if (init) { Stage.smooth(); Stage.init(); }
  if (!Stage.live) tree.setProgress(1);
  return tree;
}
