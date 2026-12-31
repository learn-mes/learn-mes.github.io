// Run Line 2 (sec-22): ten decisions, four gauges. Some choices come back
// later. No sign-in, no AI, nothing leaves the device.
(function () {
  const BEST = 'mes_line2_best_v1';
  const GAUGES = [['Output', 'bottles leave on time'], ['Quality', 'no bad bottle leaves'], ['Money', 'the budget holds'], ['Trust', 'people tell you the truth']];
  const START = [55, 55, 75, 55];

  // fx = [output, quality, money, trust]. `then` may be a function of the
  // choices made so far (a Set of tags); `tag` records this one.
  const ROUNDS = [
    { when: 'Week 1, Monday 07:00', learn: 9,
      text: 'An operator shows you a loose cap. Then eleven more. Nobody wrote down which box of caps was open.',
      options: [
        { say: 'Stop the line and check everything from the last hour.', then: { fx: [-10, 10, -3, 4], says: 'You find 40 bad bottles and lose half a morning. The operator who told you will tell you again next time.' } },
        { say: 'Keep running. Hold today\'s pallets and check them later.', then: { fx: [2, 7, -5, 2], says: 'The line runs and nothing leaves the building. The warehouse now has a corner full of question marks.' } },
        { say: 'Keep running. It is only twelve bottles.', tag: 'ignored', then: { fx: [6, -10, 2, -6], says: 'A good shift, on paper. The operator puts the caps in a drawer and says nothing more.' } }] },
    { when: 'Week 3', learn: 1,
      text: 'There is money for one thing this quarter.',
      options: [
        { say: 'Scan every box of caps before it goes into the machine.', tag: 'scan', then: { fx: [-3, 8, -8, 0], says: 'Ten seconds more for each box. For the first time, somebody knows which caps went where.' } },
        { say: 'A faster motor for the filler.', tag: 'motor', then: { fx: [10, -3, -10, 0], says: 'The filler is faster now. The capper after it is not.' } },
        { say: 'A big screen that shows the performance of each shift.', tag: 'screen', then: { fx: [4, 0, -6, -7], says: 'Everybody looks at it. Not everybody likes what it says about them.' } }] },
    { when: 'Week 6', learn: 10,
      text: 'A customer calls about leaking bottles. "Which pallets are affected?"',
      options: [
        { say: 'Answer now, with what you have.', then: (t) => t.has('scan')
          ? { fx: [3, 10, 4, 8], says: 'You scan the lot number and read out two pallets. The customer is quiet for a moment, then thanks you.' }
          : { fx: [0, -12, -8, -8], says: 'You name four pallets. It was six. The other two are already in the shops.' } },
        { say: 'Ask for one day, and look properly.', then: (t) => t.has('scan')
          ? { fx: [0, 5, 0, 2], says: 'You needed five minutes. The customer waited a day for them.' }
          : { fx: [-4, 3, -4, 2], says: 'Four people search through paper until the evening. The answer is probably right.' } },
        { say: 'Block everything from the last three weeks.', then: { fx: [-10, 8, -12, -2], says: 'Safe, and very expensive. Most of those bottles were perfect.' } }] },
    { when: 'Week 10', learn: 2,
      text: 'The ERP team offers to plan every order to the minute, straight from their system.',
      options: [
        { say: 'ERP says what and by when. The line decides the order.', then: { fx: [7, 2, 0, 6], says: 'The first meeting is long. After that there are no more meetings about it.' } },
        { say: 'Accept. One system, one plan.', then: { fx: [-9, 0, 5, -5], says: 'At 09:10 a machine stops. The perfect plan is wrong for the rest of the day, and nobody on the line may change it.' } },
        { say: 'Refuse. The line plans for itself.', then: { fx: [2, 0, -7, 2], says: 'The line is happy. Sales promises dates that nobody has seen.' } }] },
    { when: 'Week 15, 02:10 at night', learn: 7,
      text: 'The server is down. The line is waiting for permission to start the next order.',
      options: [
        { say: 'Run on, and write the lots on paper until morning.', then: { fx: [5, -1, 0, 5], says: 'Two people type for an hour at breakfast. One lot number is hard to read, but you find it.' } },
        { say: 'Run on. We will sort out the records later.', tag: 'gap', then: { fx: [8, -11, 0, -2], says: 'There is no later. Three hours of bottles have no history.' } },
        { say: 'Wait until the server is back.', then: { fx: [-11, 4, -4, -2], says: 'Three hours of silence. In the morning somebody asks why a computer can stop a machine.' } }] },
    { when: 'Week 20', learn: 12,
      text: 'A vendor shows an AI that finds loose caps. "Ninety-eight percent accurate!" About two caps in a hundred are loose.',
      options: [
        { say: 'Buy it for all lines before the discount ends.', then: { fx: [0, -5, -14, -4], says: 'It says "good" almost every time. That is how you get to 98% when only 2% are bad.' } },
        { say: 'Ask how many loose caps it found. Then try it for four weeks.', then: { fx: [0, 7, -4, 4], says: 'The vendor needs a week to answer. The second version really does find most of them.' } },
        { say: 'No, thank you. No AI here.', then: { fx: [0, -1, 2, -1], says: 'Nothing goes wrong. You will never know what it could have found.' } }] },
    { when: 'Week 26', learn: 14,
      text: 'The night shift has stopped scanning. They write on paper again.',
      options: [
        { say: 'Lock the machine until they scan.', then: { fx: [-4, 5, 0, -13], says: 'They scan. They also scan the same box forty times, because that works too.' } },
        { say: 'Send a friendly reminder and book a training.', then: { fx: [-3, -4, -4, -5], says: 'They know how to scan. That was not the problem.' } },
        { say: 'Go there at night and ask what is wrong.', tag: 'listened', then: (t) => t.has('screen')
          ? { fx: [2, 5, 0, 13], says: 'It is your big screen. It shows their names. You take the names off the same night.' }
          : { fx: [2, 5, 0, 10], says: 'The scanner cannot read the labels under the night lights. Nobody had asked them. You move one lamp.' } }] },
    { when: 'Week 32, go-live Saturday', learn: 13,
      text: 'Forty checks are green and one is red: two people on tonight\'s shift have not been trained.',
      options: [
        { say: 'Go, and train them on Monday.', then: { fx: [6, -9, 0, -6], says: 'At 03:40 the wrong caps go in. The screen said so. Nobody knew what the red box meant.' } },
        { say: 'Move the date by two weeks.', then: { fx: [-6, 3, -9, 1], says: 'A quiet weekend and a loud Monday. The new date holds.' } },
        { say: 'Go, with somebody experienced next to them all night.', then: { fx: [5, 5, -3, 6], says: 'At 03:40 the screen turns red. "Take another box," says the person beside them. That is all that happens.' } }] },
    { when: 'Week 40', learn: 17,
      text: 'The line stood still for 38 minutes. The repair took five. The rest was waiting for somebody to come.',
      options: [
        { say: 'One named person for each call, and an answer within two minutes.', then: { fx: [10, 3, -1, 6], says: 'The next stop takes 12 minutes. It costs you one sheet of paper.' } },
        { say: 'Buy a spare machine.', then: { fx: [6, 0, -14, 0], says: 'Now two machines can wait for the same technician.' } },
        { say: 'Tell everybody to react faster.', then: { fx: [-2, -1, 0, -8], says: 'Everybody agrees. Nothing changes.' } }] },
    { when: 'Week 52', learn: 15,
      text: (t) => (t.has('ignored') || t.has('gap')
        ? 'An auditor picks one pallet and asks for its full history. You know there is a hole in it.'
        : 'An auditor picks one pallet and asks for its full history. The board is in the room.'),
      options: [
        { say: 'Show the best pallet you have.', then: { fx: [0, -7, 0, -9], says: 'Auditors choose their own pallets. This one has done it for twenty years.' } },
        { say: 'Show everything, including what is missing and what you changed.', then: (t) => (t.has('ignored') || t.has('gap')
          ? { fx: [0, 6, -3, 9], says: 'You get a finding, and a sentence in the report: "The plant knows its own weaknesses."' }
          : { fx: [2, 9, 3, 7], says: 'It takes four minutes. The auditor asks whether you would show another plant how you do it.' }) },
        { say: 'Ask for a new date.', then: { fx: [-3, -4, -4, -3], says: 'They write down that you asked.' } }] }
  ];

  const VERDICTS = [
    'The bottles never came out on time. A line that is safe and stands still is still a problem.',
    'The line ran, and nobody could prove that it ran well. That works until the first phone call.',
    'The ideas were good and the money ran out. Next time, do the smaller thing first.',
    'The system works, but people stopped telling you things. That is the most expensive gauge to repair.'
  ];
  const clamp = (n) => Math.max(0, Math.min(100, n));
  const resolve = (x, tags) => (typeof x === 'function' ? x(tags) : x);

  // Pure: one option applied to a state. Also used by the tests.
  function play(state, round, choice) {
    const option = ROUNDS[round].options[choice];
    const out = resolve(option.then, state.tags);
    const tags = new Set(state.tags);
    if (option.tag) tags.add(option.tag);
    return { gauges: state.gauges.map((g, i) => clamp(g + out.fx[i])), tags, fx: out.fx, says: out.says };
  }
  function ending(gauges) {
    const low = gauges.indexOf(Math.min(...gauges));
    const total = Math.round(gauges.reduce((a, b) => a + b, 0) / 4);
    const title = gauges.some((g) => g === 0) ? 'Line 2 is closed' : total >= 72 && gauges[low] >= 50 ? 'They want you for the other plants' : total >= 58 ? 'Line 2 is in good hands' : total >= 45 ? 'You got through the year' : 'It was a long year';
    return { low, total, title };
  }

  let state, round, log;
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const button = (cls, text, onClick) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', onClick); return b; };
  const root = () => document.getElementById('line2-root');
  const best = () => parseInt(localStorage.getItem(BEST), 10) || 0;

  function gauges(changes) {
    const box = el('div', 'l2-gauges');
    GAUGES.forEach(([name, hint], i) => {
      const g = el('div', 'l2-gauge' + (state.gauges[i] < 30 ? ' low' : ''));
      const top = el('div', 'l2-gauge-top');
      top.append(el('b', '', name), el('span', 'l2-num', String(state.gauges[i])));
      if (changes && changes[i]) top.append(el('span', 'l2-delta ' + (changes[i] > 0 ? 'up' : 'down'), (changes[i] > 0 ? '+' : '−') + Math.abs(changes[i])));
      const bar = el('progress'); bar.max = 100; bar.value = state.gauges[i]; bar.setAttribute('aria-label', name);
      g.append(top, bar, el('span', 'l2-hint', hint));
      box.append(g);
    });
    return box;
  }
  function show(heading, ...nodes) {
    const h = el('h2', 'l2-title', heading);
    h.tabIndex = -1;
    root().replaceChildren(nodes.shift(), h, ...nodes);
    return h;
  }

  function intro() {
    state = { gauges: [...START], tags: new Set() }; round = 0; log = [];
    show('You have one year and ten decisions', gauges(),
      el('p', 'l2-text', 'Line 2 fills and caps bottles of hand rub, and from today it is yours. Every choice helps something and costs something. A few of them come back later.'),
      el('p', 'l2-text', 'If a gauge reaches zero, the line is closed. It takes about five minutes.' + (best() ? ' Your best result so far: ' + best() + '.' : '')),
      button('l2-main', 'Start the year', ask));
  }
  function ask() {
    const r = ROUNDS[round];
    const options = el('div', 'l2-options');
    r.options.forEach((o, i) => options.append(button('l2-option', o.say, () => answer(i))));
    show(r.when, gauges(), el('p', 'l2-text', resolve(r.text, state.tags)), options, el('p', 'l2-count', 'Decision ' + (round + 1) + ' of ' + ROUNDS.length)).focus();
  }
  function answer(choice) {
    const r = ROUNDS[round];
    const after = play(state, round, choice);
    state = { gauges: after.gauges, tags: after.tags };
    log.push({ round, sum: after.fx.reduce((a, b) => a + b, 0) });
    const over = state.gauges.some((g) => g === 0) || round === ROUNDS.length - 1;
    const learn = el('p', 'l2-learn', 'Go deeper: ');
    learn.append(button('mod-ref', sectionTitles[r.learn].replace(/^(\d+) — /, 'Module $1 · '), () => showSection(r.learn)));
    show('What happened', gauges(after.fx), el('p', 'l2-choice', 'You chose: ' + r.options[choice].say), el('p', 'l2-text', after.says), learn,
      button('l2-main', over ? 'See how the year ended' : 'Next', () => { round++; if (over) finish(); else ask(); })).focus();
  }
  function finish() {
    const end = ending(state.gauges);
    if (end.total > best()) { try { localStorage.setItem(BEST, String(end.total)); } catch (e) { /* storage full: no record kept */ } }
    const worst = log.filter((l) => l.sum < 0).sort((a, b) => a.sum - b.sum).slice(0, 2);
    const nodes = [gauges(), el('p', 'l2-text', 'Overall: ' + end.total + ' out of 100. ' + (end.total >= 72 && state.gauges[end.low] >= 50 ? 'No gauge was left behind. That is harder than a high score in one of them.' : VERDICTS[end.low]))];
    if (worst.length) {
      const box = el('div', 'l2-learn');
      box.append(el('p', '', worst.length === 1 ? 'This decision cost you most. The module behind it:' : 'These two decisions cost you most. The modules behind them:'));
      worst.forEach((w) => { const p = el('p'); p.append(button('mod-ref', sectionTitles[ROUNDS[w.round].learn].replace(/^(\d+) — /, 'Module $1 · '), () => showSection(ROUNDS[w.round].learn)), document.createTextNode(' (' + ROUNDS[w.round].when + ')')); box.append(p); });
      nodes.push(box);
    }
    const status = el('p', 'l2-count'); status.setAttribute('role', 'status');
    const text = 'I ran a bottling line for a year: ' + GAUGES.map(([n], i) => n + ' ' + state.gauges[i]).join(', ') + '. "' + end.title + '." Can you do better?' + (window.APP_DISTRIBUTION === 'play' ? '' : ' https://learn-mes.github.io'); // the Play edition never links to the shop's site
    const row = el('div', 'l2-row');
    row.append(button('l2-main', 'Play again', () => { intro(); root().querySelector('h2').focus(); }),
      button('l2-second', 'Copy my result', async () => { try { await navigator.clipboard.writeText(text); status.textContent = 'Copied. Challenge a colleague.'; } catch (e) { status.textContent = text; } }),
      button('l2-second', 'Plan my next role', () => showSection(21)));
    show(end.title, ...nodes, row, status).focus();
  }

  // Coming back to the page keeps a game that is still running.
  window.renderLine2 = () => { if (root() && !root().hasChildNodes()) intro(); };
  window.MES_LINE2 = { ROUNDS, START, play, ending };
})();
