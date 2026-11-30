(() => {
  const PAGE = 10;
  const $ = (id) => document.getElementById(id);
  const money = (n) => '$' + Math.round(n).toLocaleString('en-GB');
  const pct = (n) => Math.round(n * 100) + '%';
  const count = (n, one, many) => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`;

  const el = (tag, attrs = {}, ...children) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null) continue;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else node.setAttribute(k, v);
    }
    for (const c of children) if (c != null) node.append(c);
    return node;
  };

  // Saveable seats in decision order: the easiest cuts first, conversations last.
  const GROUPS = [
    { id: 'left', title: 'Left the company', note: 'The person has gone but the seat is still paid for.', test: (s) => !s.checkFirst && s.bucket === 'left' },
    { id: 'quiet', title: 'Unused, no logins', note: 'No workflow use and no logins in 30 days.', test: (s) => !s.checkFirst && s.bucket === 'unused' && s.logins === 0 },
    { id: 'logins', title: 'Unused but logging in', note: 'They log in, but used none of the 4 workflows in 30 days.', test: (s) => !s.checkFirst && s.bucket === 'unused' && s.logins > 0 },
    { id: 'check', title: 'Check first', note: 'Senior or exec seats. Talk to them before cutting.', test: (s) => s.checkFirst },
  ];

  let summary;
  let seats = [];
  let tool = 'all';
  const shown = {};

  async function getJson(url) {
    const res = await fetch(url);
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.ok) throw new Error(body.message || 'Request failed');
    return body;
  }

  function figure(cls, label, big, sub, id) {
    return el('div', { class: cls },
      el('dt', { text: label }),
      el('dd', {}, el('span', { class: 'big', id: id ? id + '-big' : null, text: big }), el('span', { class: 'sub', id: id ? id + '-sub' : null, text: sub }))
    );
  }

  function renderFigures(s) {
    let adopted = 0;
    let withData = 0;
    for (const t of s.tools) {
      adopted += t.buckets.adopted.seats;
      withData += t.seats - t.buckets.left.seats - t.buckets.no_data.seats;
    }
    $('figures').replaceChildren(
      figure('', 'Yearly spend', money(s.yearlySpend), `${count(s.seats, 'seat', 'seats')} across ${s.tools.length} tools`),
      figure('save', 'Saveable a year', money(s.saveableYearly),
        `${count(s.saveableSeats, 'seat', 'seats')}. ${s.checkFirstSeats} of them (${money(s.checkFirstYearly)} a year) need a check first.`),
      figure('', 'Adopted', withData ? pct(adopted / withData) : 'No data', `of ${count(withData, 'seat', 'seats')} with usage data use 3 or more workflows`),
      figure('flagged', 'Flagged to reduce a year', '', '', 'fig-flagged')
    );
    $('figures').hidden = false;
  }

  function renderTally(seatsFlagged, yearly) {
    $('tally-text').textContent = `Flagged to reduce: ${count(seatsFlagged, 'seat', 'seats')}, ${money(yearly)} a year`;
    $('tally').hidden = false;
    $('fig-flagged-big').textContent = money(yearly);
    $('fig-flagged-sub').textContent = seatsFlagged ? count(seatsFlagged, 'seat', 'seats') + ' so far' : 'None yet. Flag seats below.';
  }

  function renderTools(s) {
    const order = [...s.tools].sort((a, b) => b.saveableYearly - a.saveableYearly);
    const bucketCell = (t, key, label) => el('td', { class: `num b ${key}`, 'data-label': label },
      el('strong', { text: t.buckets[key].seats.toLocaleString('en-GB') }),
      el('small', { text: money(t.buckets[key].yearlyCost) + ' a year' })
    );
    $('tool-rows').replaceChildren(...order.map((t) => {
      const link = el('button', { type: 'button', class: 'tool-link', text: `See its ${t.saveableSeats} saveable seats` });
      link.addEventListener('click', () => {
        setTool(t.id);
        $('seats').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      });
      return el('tr', {},
        el('th', { scope: 'row', class: 'name-cell' },
          el('span', { class: 'tool-name', text: t.name }),
          el('span', { class: 'tool-price', text: `${money(t.monthlyPrice)} a month per seat` }),
          el('br'),
          link
        ),
        el('td', { class: 'num', 'data-label': 'Yearly spend' }, el('strong', { text: money(t.yearlySpend) }), el('small', { text: count(t.seats, 'seat', 'seats') })),
        bucketCell(t, 'adopted', 'Adopted'),
        bucketCell(t, 'minimal', 'Minimal'),
        bucketCell(t, 'unused', 'Unused'),
        bucketCell(t, 'left', 'Left'),
        bucketCell(t, 'no_data', 'No data'),
        el('td', { class: 'num', 'data-label': 'Adoption' }, el('strong', { text: t.adoptionRate == null ? 'No data' : pct(t.adoptionRate) })),
        el('td', { class: 'num save-col', 'data-label': 'Saveable' }, el('strong', { text: money(t.saveableYearly) + ' a year' }), el('small', { text: count(t.saveableSeats, 'seat', 'seats') }))
      );
    }));
  }

  function setTool(id) {
    tool = id;
    for (const g of GROUPS) shown[g.id] = PAGE;
    renderFilters();
    renderSeats();
  }

  function renderFilters() {
    const options = [{ id: 'all', label: 'All tools', n: summary.saveableSeats }, ...summary.tools.map((t) => ({ id: t.id, label: t.name, n: t.saveableSeats }))];
    $('filters').replaceChildren(...options.map((o) => {
      const b = el('button', { type: 'button', 'aria-pressed': String(o.id === tool), text: `${o.label} (${o.n})` });
      b.addEventListener('click', () => setTool(o.id));
      return b;
    }));
  }

  function seatRow(seat) {
    const button = el('button', {
      type: 'button',
      class: 'flag',
      'aria-pressed': String(seat.flagged),
      'aria-label': `${seat.flagged ? 'Undo flag on' : 'Flag'} ${seat.name}'s ${seat.toolName} seat`,
      text: seat.flagged ? 'Flagged. Undo' : 'Flag',
    });
    const row = el('li', { class: 'seat' + (seat.flagged ? ' is-flagged' : '') },
      el('div', { class: 'who' }, el('strong', { text: seat.name }), el('span', { text: `${seat.title}, ${seat.team}` })),
      el('div', { class: 'detail' },
        el('div', { class: 'tags' },
          el('span', { class: 'tag', text: seat.toolName }),
          seat.checkFirst ? el('span', { class: 'tag check', text: seat.bucket === 'left' ? 'Left, check first' : 'Unused, check first' }) : null
        ),
        el('p', { class: 'why', text: seat.reason })
      ),
      el('div', { class: 'cost' }, money(seat.yearlyCost), el('small', { text: 'a year' })),
      button
    );
    button.addEventListener('click', () => toggleFlag(seat, row));
    return row;
  }

  function renderSeats() {
    const visible = seats.filter((s) => tool === 'all' || s.tool === tool);
    const groups = GROUPS.map((g) => ({ ...g, seats: visible.filter(g.test) })).filter((g) => g.seats.length);

    $('groups').replaceChildren(...groups.map((g) => {
      const total = g.seats.reduce((a, s) => a + s.yearlyCost, 0);
      const limit = shown[g.id] ?? PAGE;
      const more = g.seats.length - limit;
      const moreButton = more > 0 ? el('button', { type: 'button', class: 'more', text: `Show all ${g.seats.length} in this group` }) : null;
      moreButton?.addEventListener('click', () => { shown[g.id] = Infinity; renderSeats(); });
      return el('div', { class: 'group', id: 'group-' + g.id },
        el('div', { class: 'group-head' },
          el('h3', { text: g.title }),
          el('p', {}, el('span', { class: 'subtotal', text: `${count(g.seats.length, 'seat', 'seats')}, ${money(total)} a year. ` }), g.note)
        ),
        el('ol', { class: 'seat-list' }, ...g.seats.slice(0, limit).map(seatRow)),
        moreButton
      );
    }));

    const empty = $('seat-empty');
    empty.hidden = visible.length !== 0;
    empty.textContent = tool === 'all'
      ? 'No seats to save right now. Everyone with a seat has used at least one workflow in the last 30 days, or the tool sent no data.'
      : `No saveable seats in ${summary.tools.find((t) => t.id === tool).name}. Pick another tool or show all tools.`;
  }

  async function toggleFlag(seat, row) {
    const button = row.querySelector('.flag');
    row.querySelector('.row-error')?.remove();
    button.disabled = true;
    try {
      const res = await fetch(`/api/seats/${seat.id}/flag`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flagged: !seat.flagged }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.ok) throw new Error(body.message || "That didn't save. Try again.");
      seat.flagged = body.flagged;
      renderTally(body.flaggedSeats, body.flaggedYearly);
      const fresh = seatRow(seat);
      row.replaceWith(fresh);
      fresh.querySelector('.flag').focus();
    } catch (err) {
      button.disabled = false;
      const message = err instanceof TypeError ? "That didn't save. Check your connection and try again." : err.message;
      row.append(el('p', { class: 'row-error', role: 'alert', text: message }));
    }
  }

  Promise.all([getJson('/api/summary'), getJson('/api/seats')])
    .then(([s, list]) => {
      summary = s;
      seats = list.seats;
      renderFigures(summary);
      renderTally(summary.flaggedSeats, summary.flaggedYearly);
      renderTools(summary);
      setTool('all');
      $('loading').hidden = true;
      $('tools').hidden = false;
      $('seats').hidden = false;
    })
    .catch(() => {
      $('loading').hidden = true;
      $('error').hidden = false;
    });
})();
