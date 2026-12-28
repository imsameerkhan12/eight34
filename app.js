/* Eight34 page code: problem cards, the 12-problem check, the 7-day challenge, private progress, anonymous counts. */
(function () {
  'use strict';
  var C = window.E34_CONFIG || {}, E = window.E34;
  function $(s, r) { return (r || document).querySelector(s); }
  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt !== undefined) n.textContent = txt; return n; }

  /* Progress stays in this browser only. */
  var KEY = 'eight34', mem = {};
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return mem; } }
  function save(patch) { var d = load(); for (var k in patch) d[k] = patch[k]; mem = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} return d; }

  /* Anonymous counts: one number goes up by one. No cookie, no name, no address, nothing about the answer. */
  var params = new URLSearchParams(location.search);
  if (params.get('owner') === '1') save({ owner: 1 });
  function count(name, once) {
    var d = load();
    if (!C.counter || d.owner || navigator.doNotTrack === '1' || navigator.webdriver) return;
    if (once) { var seen = d.seen || {}; if (seen[name]) return; seen[name] = 1; save({ seen: seen }); }
    try { fetch(C.counter + name, { mode: 'no-cors', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(function () {}); } catch (e) {}
  }
  function source() {
    var r = ''; try { r = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
    if (!r || r === location.hostname) return 'direct';
    if (/chatgpt|openai|claude|perplexity|gemini|copilot/.test(r)) return 'ai';
    if (/google|bing|duckduckgo|yahoo|ecosia|brave/.test(r)) return 'search';
    if (/reddit|facebook|linkedin|youtube|t\.co|x\.com|pinterest|instagram/.test(r)) return 'social';
    if (/\.gov|\.us$|\.edu|state\./.test(r)) return 'official';
    return 'other';
  }
  setTimeout(function () { if (document.visibilityState === 'visible') { count('visitors', true); count('from_' + source(), true); } }, 3000);

  /* One problem. mode 'check' = one try. mode 'practice' = two tries, then the full working. */
  function card(host, p, o) {
    host.textContent = '';
    var tries = 0, done = false;
    var where = el('div', 'where'); where.append(el('span', '', o.label), el('span', '', p.name)); host.append(where);
    host.append(el('p', 'q', p.text));
    var form = el('form', 'ans'), inp = el('input'), id = 'a' + Math.random().toString(36).slice(2, 8);
    inp.id = id; inp.inputMode = 'decimal'; inp.autocomplete = 'off'; inp.setAttribute('aria-label', 'Your answer in ' + p.unit);
    var go = el('button', '', 'Check answer'); go.type = 'submit';
    form.append(inp, el('span', 'unit', p.unit), go); host.append(form, el('p', 'small', 'Give three figures, such as 2.47. Anything within 1% is right.'));
    var help = el('details'), sum = el('summary', '', 'Show the formula'); help.append(sum, el('p', 'formula', p.formula)); host.append(help);
    var skip = el('button', 'plain', 'I don’t know this one'); skip.type = 'button';
    var row = el('div', 'row'); row.append(skip); host.append(row);
    var say = el('div', 'say'); say.hidden = true; say.setAttribute('aria-live', 'polite'); host.append(say);

    function working() { var u = el('ol', 'work'); p.steps.forEach(function (s) { u.append(el('li', '', s)); }); return u; }
    function finish(res) {
      done = true; inp.disabled = true; form.querySelector('button').hidden = true; row.hidden = true; help.hidden = true;
      var n = el('button', '', o.next || 'Next problem'); n.type = 'button'; n.onclick = function () { o.done(res); };
      var r2 = el('div', 'row'); r2.append(n); say.append(r2); n.focus({ preventScroll: true });
      say.scrollIntoView({ block: 'nearest' });
    }
    function tell(cls, head, body) { say.hidden = false; say.className = 'say ' + cls; say.textContent = ''; say.append(el('strong', '', head)); if (body) say.append(el('p', '', body)); }
    form.onsubmit = function (ev) {
      ev.preventDefault(); if (done) return;
      var j = E.judge(p, inp.value);
      if (j.state === 'empty') { tell('off', 'Type a number first.', ''); return; }
      if (j.state === 'round') { tell('off', 'Give one more figure.', 'Your number is rounded too far to check. This does not count as a try.'); inp.select(); return; }
      tries++;
      if (o.first && tries === 1) o.first();
      if (j.state === 'right') { tell('right', tries === 1 ? 'Right.' : 'Right on the second try.', ''); say.append(working()); finish({ ok: tries === 1, slip: null }); return; }
      var why = j.slip || 'That is not one of the usual slips, so work through the steps and find where yours goes a different way.';
      if (o.mode === 'practice' && tries < 2) { tell('off', j.state === 'close' ? 'Almost.' : 'Not yet.', j.slip || 'Look at the formula and check your units, then try again.'); inp.select(); return; }
      tell('off', 'The answer is ' + E.show(p.ans) + ' ' + p.unit + '.', why); say.append(working()); finish({ ok: false, slip: j.slip || null });
    };
    skip.onclick = function () { if (done) return; if (o.first && !tries) o.first(); tell('off', 'The answer is ' + E.show(p.ans) + ' ' + p.unit + '.', 'Here is how to get there: ' + p.formula + '.'); say.append(working()); finish({ ok: false, slip: null, skipped: true }); };
    if (o.focus) inp.focus({ preventScroll: true });
  }

  /* ---- 12-problem check ---- */
  function check(host) {
    var set = parseInt(params.get('set'), 10); if (!(set > 0)) set = Math.floor(Math.random() * 899999) + 100000;
    var SK = 'eight34check', kept = null; try { kept = JSON.parse(sessionStorage.getItem(SK)); } catch (e) {}
    if (kept && kept.res && kept.res.length < 12 && (!params.get('set') || +params.get('set') === kept.set)) set = kept.set; else kept = null;
    var r = E.rng(set), probs = E.check.map(function (t) { return E.make(t, r); }), res = kept ? kept.res : [], i = res.length;
    var bar = el('div', 'bar'), fill = el('i'); bar.append(fill); var box = el('div'); host.append(bar, box);
    function step(focus) {
      fill.style.width = (i / probs.length * 100) + '%';
      if (i >= probs.length) return report();
      card(box, probs[i], { mode: 'check', label: 'Problem ' + (i + 1) + ' of ' + probs.length, next: i === probs.length - 1 ? 'See my result' : 'Next problem', focus: focus,
        first: i ? null : function () { count('check_started', true); }, done: function (x) { x.topic = probs[i].topic; res.push(x); i++; try { sessionStorage.setItem(SK, JSON.stringify({ set: set, res: res })); } catch (e) {} step(true); } });
    }
    function report() {
      try { sessionStorage.removeItem(SK); } catch (e) {}
      count('check_done', true); fill.style.width = '100%';
      var right = res.filter(function (x) { return x.ok; }).length, d = load(), before = d.first;
      if (before === undefined) d = save({ first: right }); d = save({ last: right, weak: res.filter(function (x) { return !x.ok; }).map(function (x) { return x.topic; }) });
      box.textContent = '';
      box.append(el('p', 'small', before === undefined ? 'Your first check' : 'Your first check was ' + before + ' of 12. This time:'));
      box.append(el('p', 'score', right + ' of 12'));
      var ul = el('ul', 'topics');
      res.forEach(function (x, k) { var li = el('li'); li.append(el('span', '', probs[k].name), el('span', x.ok ? 'y' : 'x', x.ok ? 'Right' : x.skipped ? 'Skipped' : 'Missed')); ul.append(li); });
      box.append(ul);
      var slips = res.filter(function (x) { return x.slip; });
      if (slips.length) { box.append(el('h3', '', 'The slips to watch')); var s = el('ul'); slips.forEach(function (x) { s.append(el('li', '', x.slip)); }); box.append(s); }
      var day = null; E.days.some(function (dd) { if (res.some(function (x) { return !x.ok && dd.topics.indexOf(x.topic) > -1; })) { day = dd; return true; } });
      box.append(el('p', '', day ? 'Your first gap is ' + day.title.toLowerCase() + '. Day ' + day.n + ' of the free challenge fixes that.' : 'Clean sheet. Try the harder types: F/M from MLSS, brake horsepower and MCRT.'));
      var row = el('div', 'row'), a = el('a', 'btn', day ? 'Start day ' + day.n + ', free' : 'Open the challenge, free'); a.href = 'challenge.html#day-' + (day ? day.n : 6); row.append(a);
      var sh = el('button', 'plain', 'Copy this same set for a coworker'); sh.type = 'button';
      sh.onclick = function () { var u = location.origin + location.pathname + '?set=' + set; count('shared'); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { sh.textContent = 'Copied'; }, function () { sh.replaceWith(el('p', 'small', u)); }); };
      row.append(sh); box.append(row);
      ask(box);
      box.append(el('p', 'small', 'This is practice, not a prediction. Calculations are only part of the exam.'));
    }
    function ask(b) {
      if (load().worry) return;
      var w = el('div', 'say'); w.append(el('h3', '', 'What worries you most about the exam?'));
      var rr = el('div', 'row');
      [['math', 'The math'], ['process', 'Treatment process'], ['equipment', 'Equipment and maintenance'], ['lab', 'Lab work'], ['time', 'Finding time to study']].forEach(function (x) {
        var bt = el('button', 'plain', x[1]); bt.type = 'button'; bt.onclick = function () { save({ worry: x[0] }); count('worry_' + x[0]); w.textContent = ''; w.append(el('p', '', 'Thanks. That helps decide what gets built next.')); }; rr.append(bt);
      });
      w.append(rr); b.append(w);
    }
    step(false);
  }

  /* ---- practice strip: a list of problem types, fresh numbers every time ---- */
  function practice(host, types, onAll, day) {
    var i = 0, ok = 0, r = Math.random, DK = 'eight34day' + day, was = null;
    if (day) { try { was = JSON.parse(sessionStorage.getItem(DK)); } catch (e) {} if (was && was[0] < types.length) { i = was[0]; ok = was[1]; } }
    var bar = el('div', 'bar'), fill = el('i'); bar.append(fill); var box = el('div'); host.textContent = ''; host.append(bar, box);
    (function step(focus) {
      fill.style.width = (i / types.length * 100) + '%';
      if (i >= types.length) { onAll(ok, box); return; }
      card(box, E.make(types[i], r), { mode: 'practice', label: 'Problem ' + (i + 1) + ' of ' + types.length, next: i === types.length - 1 ? 'Finish' : 'Next problem', focus: focus,
        first: i ? null : function () { if (day) count('day' + day + '_started', true); }, done: function (x) { if (x.ok) ok++; i++; if (day) { try { if (i < types.length) sessionStorage.setItem(DK, JSON.stringify([i, ok])); else sessionStorage.removeItem(DK); } catch (e) {} } step(true); } });
    })(false);
  }

  function challenge(root) {
    var secs = [].slice.call(root.querySelectorAll('[data-day]'));
    function paint() {
      var d = load().days || {};
      document.querySelectorAll('[data-state]').forEach(function (n) { var k = n.getAttribute('data-state'); n.textContent = d[k] !== undefined ? d[k] + ' of 6 first try' : ''; });
    }
    function open() {
      var m = location.hash.match(/^#day-(\d)$/), n = m ? +m[1] : 0;
      secs.forEach(function (s) {
        var k = +s.getAttribute('data-day'); s.hidden = k !== n;
        if (k === n && !s.dataset.on) { s.dataset.on = 1; run(s, k); }
      });
      if (n) $('#day-' + n).scrollIntoView();
    }
    function run(s, k) {
      var host = $('.live', s);
      practice(host, E.days[k - 1].types, function (ok, box) {
        var d = load().days || {}; d[k] = Math.max(ok, d[k] || 0); save({ days: d }); count('day' + k + '_done', true); paint();
        var all = [1, 2, 3, 4, 5, 6, 7].every(function (q) { return d[q] !== undefined; }); if (all) count('challenge_done', true);
        box.textContent = ''; box.append(el('p', 'score', ok + ' of 6'), el('p', '', ok >= 5 ? 'Day ' + k + ' is done. Tomorrow builds on it.' : 'Day ' + k + ' is done. Run it again for new numbers, or move on and come back.'));
        var row = el('div', 'row');
        if (k < 7) { var a = el('a', 'btn', 'Go to day ' + (k + 1)); a.href = '#day-' + (k + 1); row.append(a); } else { var b = el('a', 'btn', 'Retake the 12-problem check'); b.href = 'index.html#check'; row.append(b); }
        var g = el('button', 'plain', 'Run day ' + k + ' again'); g.type = 'button'; g.onclick = function () { run(s, k); }; row.append(g); box.append(row);
        if (all && C.pack) { var p = el('p', 'say'); p.append('You have finished all seven days. If you want timed mixed sets, a log of your own mistakes and the harder types, that is what the '); var l = el('a', '', 'practice pack'); l.href = 'pack.html'; p.append(l, ' is for.'); box.append(p); }
      }, k);
    }
    window.addEventListener('hashchange', open); paint(); open();
  }

  /* Calendar reminders: seven days in a row at the hour they choose. Made in the browser, sent nowhere. */
  function reminders(form) {
    var d = new Date(); d.setDate(d.getDate() + 1);
    form.start.value = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    form.onsubmit = function (ev) {
      ev.preventDefault(); var p = form.start.value.split('-').map(Number), t = form.time.value.split(':').map(Number);
      function z(n) { return ('0' + n).slice(-2); }
      var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Eight34//Challenge//EN', 'CALSCALE:GREGORIAN'], base = location.href.replace(/#.*$/, '').replace(/\?.*$/, '');
      E.days.forEach(function (x, i) {
        var s = new Date(p[0], p[1] - 1, p[2] + i, t[0], t[1]), e = new Date(+s + 20 * 60000);
        function st(q) { return q.getFullYear() + z(q.getMonth() + 1) + z(q.getDate()) + 'T' + z(q.getHours()) + z(q.getMinutes()) + '00'; }
        L.push('BEGIN:VEVENT', 'UID:eight34-day' + x.n + '-' + st(s), 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), 'DTSTART:' + st(s), 'DTEND:' + st(e), 'SUMMARY:Exam math day ' + x.n + ': ' + x.title, 'DESCRIPTION:Twenty minutes. ' + base + '#day-' + x.n, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Exam math day ' + x.n, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
      });
      L.push('END:VCALENDAR'); count('reminders', true);
      var a = el('a'); a.href = URL.createObjectURL(new Blob([L.map(function (q) { return q.replace(/(.{72})(?=.)/g, '$1\r\n '); }).join('\r\n') + '\r\n'], { type: 'text/calendar' })); a.download = 'exam-math-7-days.ics'; document.body.append(a); a.click(); a.remove();
      $('.told', form).textContent = 'Open the downloaded file to add the seven reminders to your calendar.';
    };
  }
  function email(box) {
    if (!C.email || !C.email.action) return; box.hidden = false;
    var f = $('form', box); f.onsubmit = function (ev) {
      ev.preventDefault(); var b = new FormData(); b.append(C.email.field || 'fields[email]', f.email.value); b.append('ml-submit', '1'); b.append('anticsrf', 'true');
      fetch(C.email.action, { method: 'POST', mode: 'no-cors', body: b }).then(function () { count("leads", true); f.textContent = 'Check your inbox and confirm. Day 1 follows straight after.'; }, function () { $('.told', f).textContent = 'That did not go through. Please try again.'; });
    };
  }

  /* Links that depend on the config. */
  document.querySelectorAll('[data-buy]').forEach(function (a) { if (C.pack) { a.href = C.pack; a.addEventListener('click', function () { count('pack_clicks', true); }); } else { a.hidden = true; } });
  document.querySelectorAll('[data-free]').forEach(function (a) { if (C.freePack) { a.href = C.freePack; a.addEventListener('click', function () { count('workbook_clicks', true); }); } else { var h = a.closest('[data-freebox]') || a; h.hidden = true; } });
  document.querySelectorAll('[data-water]').forEach(function (b) { b.onclick = function () { count('want_water', true); b.replaceWith(el('p', '', 'Noted. If enough people ask, it gets built next.')); }; });
  if (document.body.hasAttribute('data-packpage')) count('pack_views', true);
  var x;
  if ((x = $('[data-check]'))) check(x);
  if ((x = $('[data-challenge]'))) challenge(x);
  document.querySelectorAll('[data-try]').forEach(function (h) { practice(h, h.getAttribute('data-try').split(','), function (ok, box) { box.textContent = ''; box.append(el('p', 'score', ok + ' of 3')); var r = el('div', 'row'), g = el('a', 'btn', 'Take the 12-problem check'); g.href = 'index.html#check'; r.append(g); box.append(r); count('lesson_done', true); }); });
  if ((x = $('#remind'))) reminders(x);
  if ((x = $('[data-email]'))) email(x);
})();
