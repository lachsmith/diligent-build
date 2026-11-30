(() => {
  const PAGE = 30;
  const $ = (id) => document.getElementById(id);
  const money = (n) => '$' + Math.round(n).toLocaleString('en-GB');
  const pct = (n) => Math.round(n * 100) + '%';
  const plural = (n, one, many) => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`;

  const el = (tag, attrs = {}, ...children) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else node.setAttribute(k, v);
    }
    for (const c of children) if (c != null) node.append(c);
    return node;
  };

  let summary;
  let seats = [];
  let tool = 'all';
  let shown = PAGE;

  async function getJson(url) {
    const res = await fetch(url);
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.ok) throw new Error(body.message || 'Request failed');
    return body;
  }

  function renderIntro(s) {
    const h1 = $('headline');
    h1.replaceChildren(
      'Your ', el('strong', { text: plural(s.seats, 'AI seat', 'AI seats') }), ' cost ',
      el('strong', { text: money(s.yearlySpend) + ' a year' }), '. ',
      el('strong', { class: 'save', text: plural(s.saveableSeats, 'seat', 'seats') }), ', worth ',
      el('strong', { class: 'save', text: money(s.saveableYearly) + ' a year' }),
      ', show no real use or belong to people who have left.'
    );

    let adopted = 0;
    let withData = 0;
    for (const t of s.tools) {
      adopted += t.buckets.adopted.seats;
      withData += t.seats - t.buckets.left.seats - t.buckets.no_data.seats;
    }
    $('standfirst').textContent =
      `Based on the last 30 days. Logins don't count as use. ` +
      `${plural(s.checkFirstSeats, 'saveable seat belongs', 'saveable seats belong')} to senior or exec staff, so check with them first. ` +
      (withData ? `Across all three tools, ${pct(adopted / withData)} of seats with usage data are adopted.` : '');
  }

  function renderTools(s) {
    const labels = { adopted: 'Adopted', minimal: 'Minimal', unused: 'Unused', left: 'Left', no_data: 'No data' };
    const list = $('tool-list');
    list.replaceChildren(...s.tools.map((t) => {
      const counts = el('dl', { class: 'counts' },
        ...Object.entries(labels).map(([key, label]) =>
          el('div', { class: key }, el('dt', { text: label }), el('dd', { text: t.buckets[key].seats.toLocaleString('en-GB') }))
        )
      );
      return el('article', { class: 'tool' },
        el('div', {},
          el('h3', { text: t.name }),
          el('p', { class: 'meta', text: `${plural(t.seats, 'seat', 'seats')} at ${money(t.monthlyPrice)} a month each, ${money(t.yearlySpend)} a year` })
        ),
        el('div', {},
          counts,
          el('p', { class: 'adoption', text: t.adoptionRate == null
            ? 'No usage data yet, so adoption is unknown.'
            : `${pct(t.adoptionRate)} of seats with usage data are adopted.` })
        ),
        el('p', { class: 'saving' },
          el('span', { class: 'amount', text: money(t.saveableYearly) + ' a year' }),
          el('span', { class: 'label', text: `saveable from ${plural(t.saveableSeats, 'seat', 'seats')}` })
        )
      );
    }));
  }

  function renderFilters(s) {
    const options = [{ id: 'all', label: 'All tools', n: s.saveableSeats }, ...s.tools.map((t) => ({ id: t.id, label: t.name, n: t.saveableSeats }))];
    $('filters').replaceChildren(...options.map((o) => {
      const b = el('button', { type: 'button', 'aria-pressed': String(o.id === tool), text: `${o.label} (${o.n})` });
      b.addEventListener('click', () => { tool = o.id; shown = PAGE; renderFilters(s); renderSeats(); });
      return b;
    }));
  }

  function seatRow(seat) {
    const tags = el('div', { class: 'tags' },
      el('span', { class: 'tag ' + seat.bucket, text: seat.bucket === 'left' ? 'Left' : 'Unused' }),
      el('span', { class: 'tag', text: seat.toolName }),
      seat.checkFirst ? el('span', { class: 'tag check', text: 'Check first' }) : null
    );
    const button = el('button', {
      type: 'button',
      class: 'flag',
      'aria-pressed': String(seat.flagged),
      'aria-label': `${seat.flagged ? 'Unflag' : 'Flag'} ${seat.name}'s ${seat.toolName} seat`,
      text: seat.flagged ? 'Flagged' : 'Flag',
    });
    const row = el('li', { class: 'seat' + (seat.flagged ? ' is-flagged' : '') },
      el('div', { class: 'who' }, el('strong', { text: seat.name }), el('span', { text: `${seat.title}, ${seat.team}` })),
      el('div', { class: 'detail' }, tags, el('p', { class: 'why', text: seat.reason })),
      el('div', { class: 'cost' }, money(seat.yearlyCost), el('small', { text: 'a year' })),
      button
    );
    button.addEventListener('click', () => toggleFlag(seat, row));
    return row;
  }

  function renderTally(seatsFlagged, yearly) {
    $('tally-text').textContent = `Flagged to reduce: ${plural(seatsFlagged, 'seat', 'seats')}, ${money(yearly)} a year`;
    $('tally').hidden = false;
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
      row.append(el('p', { class: 'row-error', role: 'alert', text: err.message === 'Failed to fetch' ? "That didn't save. Check your connection and try again." : err.message }));
    }
  }

  function renderSeats() {
    const visible = seats.filter((s) => tool === 'all' || s.tool === tool);
    $('seat-list').replaceChildren(...visible.slice(0, shown).map(seatRow));
    $('seat-list').hidden = visible.length === 0;
    $('seat-empty').hidden = visible.length !== 0;
    const left = visible.length - shown;
    $('more').hidden = left <= 0;
    $('more').textContent = `Show ${Math.min(PAGE, left)} more of ${left} remaining`;
  }

  $('more').addEventListener('click', () => { shown += PAGE; renderSeats(); });

  Promise.all([getJson('/api/summary'), getJson('/api/seats')])
    .then(([s, list]) => {
      summary = s;
      seats = list.seats;
      renderIntro(summary);
      renderTools(summary);
      renderFilters(summary);
      renderSeats();
      renderTally(summary.flaggedSeats, summary.flaggedYearly);
      document.querySelectorAll('section').forEach((n) => (n.hidden = false));
    })
    .catch(() => {
      $('headline').textContent = "We couldn't load the seat data.";
      $('error').textContent = 'Refresh the page to try again. If it keeps happening, the app may be restarting.';
      $('error').hidden = false;
    });
})();
