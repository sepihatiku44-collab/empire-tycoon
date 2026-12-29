/* ---------- UPGRADES: the next level before paying, one list of all of them, and timers over the city ---------- */
/* what the next level adds, in money per second; factories earn by producing, so they give none */
function nextGain(id: string) {
  const b = S.b[id];
  if (b.fresh || b.l >= 5 || isFactory(b.k)) return 0;
  return isLogi(b.k) ? 0 : incOf(id) * (INC[b.l] / INC[b.l - 1] - 1);
}
function upgradePaybackSeconds(id: string) {
  const gain = nextGain(id);
  if (!(gain > 0)) return Infinity;
  const cost = upCost(id);
  // The investment earns nothing extra until construction completes.
  return buildTime(cost) + cost / gain;
}
function nextText(id: string) {
  const b = S.b[id], c = upCost(id), gain = nextGain(id);
  const what = gain ? `<b class="num">+${fmt(gain, true)}/s</b>, estimated payback ${dur(upgradePaybackSeconds(id))} including build time` : isFactory(b.k) ? `Makes ${makesText(b.k, PLOT[id].map, b.l + 1)}` : 'More room and a higher value';
  return `${what}<br>${fmt(c)} · takes ${dur(buildTime(c))}`;
}
function nextCard(id: string) {
  const b = S.b[id];
  if (b.l >= 5 || b.done) return '';
  return `<div class="next"><img alt="How it looks at level ${b.l + 1}" src="${thumbAt(b.k, b.l + 1)}"><p><b>Level ${b.l + 1}</b><br>${nextText(id)}</p></div>`;
}

(V as any).upg = () => {
  const open_ = Object.keys(S.b).filter(i => S.b[i].l < 5 && !S.b[i].done);
  /* quickest payback first; those without a money figure follow, cheapest first */
  const score = (i: string) => { const g = nextGain(i); return g ? upgradePaybackSeconds(i) : 1e15 + upCost(i) };
  open_.sort((a, b) => score(a) - score(b));
  const busy = jobs(), free = freeBuilders();
  const work = busy.map(id => `<button class="row" data-a="open|bld|${id}"><span class="n">🏗️</span><span>${KINDS[S.b[id].k].n}<br><small>${pName(PLOT[id])}</small></span>${live('job', id)}</button>`).join('');
  const list = open_.slice(0, 30).map(id => { const b = S.b[id], c = upCost(id); return `<div class="up"><button class="pic" data-a="open|bld|${id}" aria-label="Open ${KINDS[b.k].n}"><img alt="" src="${thumbAt(b.k, b.l + 1)}"></button><p><b>${KINDS[b.k].n} → ${b.l + 1}</b>${nextText(id)}</p>${free ? btn('up|' + id, 'Upgrade', c) : '<button class="b off" data-a="say|All builders are busy">Busy</button>'}</div>` }).join('');
  return { t: 'Upgrades', s: `${free} of ${builders()} builders free`, h: `${work ? `<h3 class="sec" style="margin-top:0">Under construction</h3>${work}` : ''}<h3 class="sec">Best value first</h3>${list || '<p class="note">Nothing left to upgrade.</p>'}${open_.length > 30 ? `<p class="note">${open_.length - 30} more after these.</p>` : ''}` };
};

/* a small timer above every building under construction on this island */
const jobTags: HTMLElement[] = [];
HOOKS.push(() => {
  const ids = jobs().filter(i => PLOT[i].map === S.map && W.plots[i]);
  while (jobTags.length < ids.length) { const el = document.createElement('div'); el.className = 'job'; el.innerHTML = '<span></span><i></i>'; $('pops').append(el); jobTags.push(el) }
  jobTags.forEach((el, n) => {
    const id = ids[n];
    if (!id) { el.hidden = true; return }
    const plot = W.plots[id];
    _v.set(plot.p.x, (plot.top || 8) + 5, plot.p.z).project(cam);
    el.hidden = !(_v.z < 1 && Math.abs(_v.x) < .95 && Math.abs(_v.y) < .9);
    if (el.hidden) return;
    const left = workLeft(id), all = S.b[id].dur;
    const text = left < 0 ? 'Waiting' : dur(left / 1000), span_ = el.firstChild as HTMLElement;
    if (span_.textContent !== text) span_.textContent = text;
    el.style.setProperty('--p', (left < 0 || !all ? 0 : Math.max(0, Math.min(100, 100 - left / all * 100))) + '%');
    el.style.transform = `translate(${(_v.x + 1) / 2 * innerWidth - 38}px,${(1 - _v.y) / 2 * innerHeight - 30}px)`;
  });
});
