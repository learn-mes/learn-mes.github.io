// Career Path (sec-21): pick a role, see what is left to learn, and collect
// proof of work in your own words. Everything stays on this device.
(function () {
  const STORE = 'mes_career_v1'; // { role, can: [section], proof: { [section]: text } }

  // `must` holds section indexes; they are listed in reading order.
  const ROLES = [
    { id: 'engineer', name: 'MES Engineer', does: 'Keeps the MES running: orders, interfaces, data fixes and support on the shop floor.',
      asks: ['An order is stuck between ERP and the machine. Where do you look first?', 'Which machines used this lot, and how do you find out?', 'What do you change yourself, and what needs approval?'],
      must: [1, 2, 4, 9, 10, 16] },
    { id: 'consultant', name: 'MES Consultant', does: 'Finds out what a plant needs, writes it down so it can be tested, and gets it into use.',
      asks: ['The client says "we need better visibility". What do you ask next?', 'What did you leave out of the first release, and why?', 'A shift refuses the new system. What do you do?'],
      must: [1, 2, 3, 4, 5, 13, 14, 17, 15] },
    { id: 'architect', name: 'MES Architect', does: 'Decides how the systems of one or many plants fit together, and what happens when one of them fails.',
      asks: ['Draw how one event travels from a sensor to the ERP.', 'The network is down for two hours. What does the line do?', 'One platform or several specialised systems?'],
      must: [2, 3, 4, 6, 7, 8, 9, 10, 11, 17, 15] },
    { id: 'manager', name: 'Manufacturing IT Manager', does: 'Owns the budget, the roadmap and the people who depend on the system.',
      asks: ['What did the last project cost, and what did it save?', 'Which pilot did you stop, and how did you know?', 'Who runs this after the project team has left?'],
      must: [1, 2, 4, 12, 13, 14, 17] }
  ];

  // One piece of real work per module: what to make, and how to say it later.
  const PROOF = {
    0: ['Follow one real product or parcel backwards and draw every place where the trail breaks.', 'Mapped the traceability of … and found … gaps in the record.'],
    1: ['Write a one-page business case for one problem: yearly cost, cost to fix, payback.', 'Wrote a business case for … with payback in … .'],
    2: ['List ten decisions from a real workplace. Mark each one ERP or MES, with one reason.', 'Defined which of … decisions belong to ERP and which to MES, using ISA-95.'],
    3: ['Write a recipe for something you know well, including what to do when each step is interrupted.', 'Designed a batch recipe with exception rules, based on ISA-88.'],
    4: ['Collect eight wishes for one system. Choose three and write one kind sentence for every no.', 'Scoped a first release: … functions chosen from … requests.'],
    5: ['Take one word, such as "release", and explain what it means in two different industries.', 'Compared MES requirements for … and … .'],
    6: ['Draw one event as a sequence with no more than seven boxes. Explain it to someone in two minutes.', 'Explained … to a non-technical audience with one diagram.'],
    7: ['Make a table for one line: what can fail, and what the line does then. Fill in six rows.', 'Designed failure behaviour for … , covering … failure cases.'],
    8: ['Make two columns: what must work without the internet, and what can wait. Size the local buffer.', 'Split an MES between plant and cloud, including buffer sizing.'],
    9: ['Build a small lot table in any free database. Trace one lot forwards and backwards.', 'Built a lot genealogy model in SQL with forward and backward trace.'],
    10: ['Design one interface on one page: trigger, unique key, retry, and a daily check.', 'Designed an interface between … and … that survives duplicates and lost messages.'],
    11: ['Plan a small pilot for one new technology, with a success measure and a rule for stopping.', 'Planned a pilot for … with clear success and stop criteria.'],
    12: ['Take any prediction and fill in the four boxes: found, missed, false alarm, correctly quiet.', 'Evaluated a prediction model by precision, recall and cost of a miss.'],
    13: ['Follow one requirement from the first wish to the test that proves it.', 'Traced requirements from user need to test for … .'],
    14: ['Ask someone why they avoid a tool. Write down their first answer, and the real one.', 'Resolved resistance to … by … .'],
    15: ['Write down true stories from your own work, each under one minute when spoken.', ''],
    16: ['Record one full mock round. Score it. Repeat it a week later and compare.', ''],
    17: ['Split ten stops into work and waiting. Then write a handover card for the longest wait.', 'Analysed … line stops and found that … % was waiting time.']
  };

  function load() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { /* unreadable: start fresh */ }
    return { role: ROLES.some((r) => r.id === s.role) ? s.role : null, can: Array.isArray(s.can) ? s.can : [], proof: s.proof && typeof s.proof === 'object' ? s.proof : {} };
  }
  function save(s) { try { localStorage.setItem(STORE, JSON.stringify(s)); } catch (e) { /* storage full: this visit still works */ } }

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const titleOf = (i) => sectionTitles[i].replace(/^\d+ — /, '');
  const isOpen = (i) => !document.querySelector('#sec-' + i + ' .locked-gate:not(.unlocked)');
  const inOrder = (list) => window.MES_MODULES.order.filter((i) => list.includes(i));
  const written = (s, i) => String(s.proof[i] || '').trim();

  // Three steps per module: read it, can explain it, have something to show.
  function stepsOf(s, i) {
    return [visitedSections.has(i) && isOpen(i), s.can.includes(i), !!written(s, i)];
  }
  function readiness(s, role) {
    const done = role.must.reduce((sum, i) => sum + stepsOf(s, i).filter(Boolean).length, 0);
    return Math.round((done / (role.must.length * 3)) * 100);
  }
  const cvLines = (s) => window.MES_MODULES.order.filter((i) => written(s, i)).map((i) => '• ' + written(s, i).replace(/\s*\n\s*/g, ' '));

  function render() {
    const root = document.getElementById('career-root');
    if (!root) return;
    const s = load();
    const role = ROLES.find((r) => r.id === s.role);
    root.replaceChildren();

    const pick = el('fieldset', 'cp-roles');
    pick.append(el('legend', 'cp-h', 'Which job do you want next?'));
    ROLES.forEach((r) => {
      const label = el('label', 'cp-role');
      const input = el('input');
      input.type = 'radio'; input.name = 'cp-role'; input.value = r.id; input.checked = r.id === s.role;
      input.addEventListener('change', () => { const now = load(); now.role = r.id; save(now); render(); root.querySelector('input:checked').focus(); });
      const text = el('span');
      text.append(el('b', '', r.name), el('span', 'cp-does', r.does));
      label.append(input, text);
      pick.append(label);
    });
    root.append(pick);
    if (!role) { root.append(el('p', 'cp-note', 'Choose one to see what to learn first. You can change it at any time.')); return; }

    const must = inOrder(role.must);
    const score = el('div', 'cp-score');
    const num = el('div', 'cp-score-num');
    const bar = el('progress', 'cp-bar');
    bar.max = 100;
    bar.setAttribute('aria-label', 'Readiness for ' + role.name);
    const next = el('button', 'cp-next');
    next.type = 'button';
    const refresh = () => {
      const now = load();
      const pct = readiness(now, role);
      num.textContent = pct + '% ready for ' + role.name;
      bar.value = pct;
      const todo = must.find((i) => !stepsOf(now, i).every(Boolean));
      next.replaceChildren();
      if (todo === undefined) { next.hidden = true; return; }
      const [read, can] = stepsOf(now, todo);
      next.hidden = false;
      next.append(el('span', '', 'Your next step'), document.createTextNode((!read ? 'Read ' : can ? 'Make the proof for ' : 'Explain, without looking: ') + titleOf(todo)));
      next.onclick = () => showSection(todo);
      copy.disabled = !cvLines(now).length;
    };
    score.append(num, bar, el('p', 'cp-note', 'This counts your own steps on this device. It is a study guide, not a certificate.'), next);
    root.append(score);

    const asks = el('div', 'cp-asks');
    asks.append(el('h3', 'cp-h', 'What they will ask you'));
    const ul = el('ul');
    role.asks.forEach((q) => ul.append(el('li', '', q)));
    asks.append(ul);
    root.append(asks);

    root.append(el('h3', 'cp-h', 'What to learn, and what to show for it'));
    const copy = el('button', 'cp-copy', 'Copy my proof of work');
    copy.type = 'button';
    const list = el('ol', 'cp-list');
    must.forEach((i) => {
      const li = el('li', 'cp-item');
      const head = el('div', 'cp-item-head');
      const open = el('button', 'mod-ref', window.MES_MODULES.label(i) + ' · ' + titleOf(i));
      open.type = 'button';
      open.addEventListener('click', () => showSection(i));
      const read = stepsOf(s, i)[0];
      head.append(open, el('span', 'cp-read' + (read ? ' on' : ''), read ? '✓ Opened' : isOpen(i) ? 'Not opened yet' : 'Locked'));

      const can = el('label', 'cp-can');
      const box = el('input');
      box.type = 'checkbox'; box.checked = s.can.includes(i);
      box.addEventListener('change', () => {
        const now = load();
        now.can = box.checked ? [...new Set([...now.can, i])] : now.can.filter((x) => x !== i);
        save(now); refresh();
      });
      can.append(box, document.createTextNode('I can explain this to someone without looking'));

      const proof = el('label', 'cp-proof');
      const area = el('textarea');
      area.rows = 2; area.maxLength = 400; area.value = s.proof[i] || '';
      area.placeholder = PROOF[i][1] ? 'For example: ' + PROOF[i][1] : 'What did you do, and what came out of it?';
      area.addEventListener('input', () => { const now = load(); now.proof[i] = area.value; save(now); refresh(); });
      const task = el('span');
      task.append(el('b', '', 'Make: '), document.createTextNode(PROOF[i][0]));
      proof.append(task, area);
      li.append(head, can, proof);
      list.append(li);
    });
    root.append(list);

    const said = el('p', 'cp-note');
    said.setAttribute('role', 'status');
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(cvLines(load()).join('\n')); said.textContent = 'Copied. Paste it into your CV or LinkedIn, and keep only what is true.'; }
      catch (e) { said.textContent = 'Copying is blocked here. Select the text in the boxes instead.'; }
    });
    root.append(copy, said);
    refresh();
  }
  window.renderCareer = render;
  window.MES_CAREER = { ROLES, PROOF };
})();
