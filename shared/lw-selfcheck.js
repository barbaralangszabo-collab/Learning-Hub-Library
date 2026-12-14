/* Self-check for the letter writing apps: live word count against the task's limit,
   a checklist of the task's points, and "I've checked my letter" (counts the task as done). */
(function () {
  if (typeof tasks === 'undefined' || !document.getElementById('editor')) return;
  var lv = /B2/.test(document.title) ? 'b2' : 'b1';
  var P = {
    b1: {
      'formal-1': ['Say why you want the job', 'Say what experience you have', 'Say when you can start'],
      'formal-2': ['Explain what happened', 'Say what you would like them to do about it'],
      'formal-3': ['Say why you disagree with the article', 'Give an example of young people helping in your area'],
      'formal-4': ["Describe your friend's good qualities", 'Say how well they work', 'Say why they would be good at the new job'],
      'formal-5': ['Explain the problem', 'Say what you want them to do (repair, replace or refund)'],
      'formal-6': ['Ask how to apply for help', 'Explain why your club needs the money'],
      'formal-7': ['Say when your last day will be', 'Thank them for the opportunity', 'Offer to help train someone new'],
      'formal-8': ['Apologise', 'Explain what went wrong', 'Offer something to make up for it, e.g. a discount'],
      'formal-9': ['Explain what the event is about', 'Say why their visit would be helpful for students', 'Give the date and time'],
      'formal-10': ['Explain why the park is important to the community', 'Suggest another place for the car park'],
      'formal-11': ['Say what you think about the plan', 'Explain how phones can be useful for learning', 'Suggest some fair rules'],
      'informal-1': ['Give Mark some tips about the area', 'Suggest a club he could join', 'Offer to help him move in'],
      'informal-2': ['Recommend one or two places to visit', 'Say why they are special', 'Say what food your cousin should try'],
      'informal-3': ['Tell your friend about your trip', 'Describe one exciting or difficult moment', 'Ask how things are going at home'],
      'informal-4': ['Thank the family for your stay', 'Mention your favourite part of the stay', 'Invite your friend to visit you'],
      'informal-5': ['Say sorry', 'Offer to pay for the repair', 'Suggest meeting soon to talk about it'],
      'informal-6': ['Encourage him to keep going', 'Talk about something you found difficult', 'Suggest a way to make practising more fun'],
      'informal-7': ['Explain the plan (date, place, theme)', 'Give people small jobs to do', 'Remind them to keep it a secret'],
      'informal-8': ['Say how happy you are for them', 'Ask what car they might get', 'Suggest going out to celebrate'],
      'informal-9': ['Say what you thought of the music', 'Mention something funny that happened', 'Say you will send some photos'],
      'informal-10': ['Explain the situation', "Give a few details about the dog's routine", 'Offer to do something nice for them in return'],
      'informal-11': ['Tell Dani what you do to stay healthy', 'Suggest two easy changes he could make', 'Invite him to do something active with you']
    },
    b2: {
      'formal-1': ['Explain why you are suitable for the job', 'Describe your relevant experience', 'Say when you are available to start'],
      'formal-2': ['Explain your disappointment', 'Ask for a refund', 'Suggest how this could be handled better in future'],
      'formal-3': ['Respond to the article', 'Give reasons why you disagree', 'Provide an example that supports your view'],
      'formal-4': ["Describe your colleague's main strengths", 'Say how they work with others', 'Explain why they would suit the role'],
      'formal-5': ['Describe the problem', 'Explain the steps you have already taken', 'Say what you expect them to do next'],
      'formal-6': ['Ask about the application process', 'Explain why the repairs matter to your community'],
      'formal-7': ['State your last working day', 'Thank your employer for the experience', 'Offer to help train your replacement'],
      'formal-8': ['Apologise and explain what went wrong', 'Describe the steps you are taking to prevent it happening again', 'Offer a gesture of goodwill'],
      'formal-9': ['Explain the purpose of the event', 'Say why their input would benefit students', 'Give the date, time and venue'],
      'formal-10': ['Outline why the park matters to residents', 'Suggest an alternative site for the development'],
      'formal-11': ['Give your views on the ban', 'Explain how technology can support learning', 'Propose a compromise'],
      'informal-1': ['Give Mark tips on the best areas to live', 'Suggest a way to meet people', 'Offer to help him move in'],
      'informal-2': ["Recommend a couple of places that aren't in most guidebooks", 'Explain what makes them special', 'Say what local food is worth trying'],
      'informal-3': ['Catch your friend up on your travels', 'Describe a challenging moment and how you dealt with it', 'Ask how things are going back home'],
      'informal-4': ['Thank them for their hospitality', 'Mention a particular highlight of the stay', 'Invite your friend to visit you in return'],
      'informal-5': ['Explain what happened', 'Apologise sincerely', 'Offer to cover the cost of repair', 'Suggest meeting up to sort things out'],
      'informal-6': ['Encourage her to continue', 'Share an experience of your own with a challenging hobby', 'Suggest a way to make practising more enjoyable'],
      'informal-7': ['Outline the plan (date, venue, theme)', 'Give different people different tasks', 'Stress the need for secrecy'],
      'informal-8': ['Congratulate your friend', "Mention how much effort they've put in", 'Ask about the new role', 'Suggest celebrating together'],
      'informal-9': ['Compare your views on the performances', 'Mention something amusing that happened', "Say you'll share some photos"],
      'informal-10': ['Explain the situation', "Give details of the dog's routine", 'Offer something in return for their help'],
      'informal-11': ['Share how you look after yourself during busy periods', 'Suggest practical changes to their routine', 'Propose something you could do together']
    }
  }[lv];
  var GENERAL = {
    formal: ['Formal greeting and ending (Dear Sir or Madam … Yours faithfully / Dear Mr … Yours sincerely)', 'Clear paragraphs: why you are writing – main part – closing', 'No short forms (I am, not I\'m)'],
    informal: ['Friendly greeting and ending (Hi … / Love, Best wishes)', 'Clear paragraphs: opening – main part – closing']
  };
  var KEY = 'lw-check-' + lv;
  function st() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function put(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var css = document.createElement('style');
  css.textContent = '#lwSelf{margin-top:14px;border:1px solid #cfe9e2;background:#f6fbfa;border-radius:14px;padding:14px 16px;font-family:inherit}' +
    '#lwSelf h3{margin:0 0 8px;font-size:1rem}#lwSelf .wc{font-weight:700;margin:0 0 10px;padding:8px 12px;border-radius:10px;background:#fff;border:1px solid #e3efec}' +
    '#lwSelf .wc.good{border-color:#7cc9b2;color:#1f7a63}#lwSelf .wc.low,#lwSelf .wc.high{border-color:#f0c77c;color:#8a5a00}' +
    '#lwSelf ul{list-style:none;margin:0 0 10px;padding:0}#lwSelf li{margin:6px 0}#lwSelf label{display:flex;gap:8px;align-items:flex-start;cursor:pointer}' +
    '#lwSelf li.gen label{color:#5d7270;font-size:.92rem}#lwSelf input[type=checkbox]{flex:0 0 17px;margin-top:3px;width:17px;height:17px;accent-color:#2bb59a}' +
    '#lwSelf .go{border:0;border-radius:999px;padding:10px 16px;font-weight:800;background:#2bb59a;color:#fff;cursor:pointer}' +
    '#lwSelf .go:disabled{background:#b9d8d0;cursor:not-allowed}#lwSelf .msg{margin-left:10px;font-weight:700;color:#1f7a63}';
  document.head.appendChild(css);

  var box = document.createElement('div'); box.id = 'lwSelf';
  document.getElementById('editor').insertAdjacentElement('afterend', box);
  var ed = document.getElementById('editor');

  function cur() { var s = document.getElementById('styleSelect').value, i = +document.getElementById('taskSelect').value; return { s: s, i: i, k: s + '-' + (i + 1) }; }
  function range() { var c = cur(), m = String(tasks[c.s][c.i][1]).match(/(\d+)\s*-\s*(\d+)\s*words/); return m ? [+m[1], +m[2]] : null; }
  function count() { return ed.value.trim().split(/\s+/).filter(Boolean).length; }

  function render() {
    var c = cur(), pts = P[c.k] || [], gen = GENERAL[c.s] || [], saved = (st()[c.k] || {}), r = range();
    box.innerHTML = '<h3>✅ Self-check before you finish</h3><p class="wc"></p>' +
      '<ul>' + pts.map(function (p, j) { return '<li><label><input type="checkbox" data-p="t' + j + '" ' + (saved['t' + j] ? 'checked' : '') + '> ' + esc(p) + '</label></li>'; }).join('') +
      gen.map(function (p, j) { return '<li class="gen"><label><input type="checkbox" data-p="g' + j + '" ' + (saved['g' + j] ? 'checked' : '') + '> ' + esc(p) + '</label></li>'; }).join('') + '</ul>' +
      '<button type="button" class="go">I\'ve checked my letter ✓</button><span class="msg">' + (saved.done ? '✓ Done – saved' : '') + '</span>';
    box.querySelectorAll('input[data-p]').forEach(function (x) {
      x.onchange = function () { var o = st(), q = o[c.k] = o[c.k] || {}; q[x.dataset.p] = x.checked; put(o); update(); };
    });
    box.querySelector('.go').onclick = function () {
      var o = st(), q = o[c.k] = o[c.k] || {}; q.done = true; put(o);
      var n = pts.length;
      if (window.LW_SAVE) window.LW_SAVE(c.s, c.i, { score: n, total: n, done: true });
      box.querySelector('.msg').textContent = '✓ Done – saved';
    };
    update();
  }
  function update() {
    var r = range(), n = count(), wc = box.querySelector('.wc');
    if (r) {
      if (!n) { wc.className = 'wc'; wc.textContent = 'Word count: 0 – aim for ' + r[0] + '–' + r[1] + ' words.'; }
      else if (n < r[0]) { wc.className = 'wc low'; wc.textContent = n + ' words – too short: add at least ' + (r[0] - n) + ' more (' + r[0] + '–' + r[1] + ').'; }
      else if (n > r[1]) { wc.className = 'wc high'; wc.textContent = n + ' words – too long: cut ' + (n - r[1]) + ' (' + r[0] + '–' + r[1] + ').'; }
      else { wc.className = 'wc good'; wc.textContent = n + ' words – within the limit (' + r[0] + '–' + r[1] + ') ✓'; }
    }
    var all = Array.prototype.every.call(box.querySelectorAll('input[data-p]'), function (x) { return x.checked; });
    var go = box.querySelector('.go');
    go.disabled = !(all && r && n >= r[0] && n <= r[1]);
    go.title = go.disabled ? 'Tick every point and keep within the word limit first' : '';
  }
  ed.addEventListener('input', update);
  ['styleSelect', 'taskSelect'].forEach(function (id) { var el = document.getElementById(id); if (el) el.addEventListener('change', function () { setTimeout(render, 0); }); });
  /* the Level 3 test (from memory) also counts the letter as done */
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('#lwCheck')) return;
    setTimeout(function () {
      try {
        var c = cur(), key = c.s + c.i;
        if (typeof lwLevel !== 'undefined' && lwLevel === 3 && typeof stars !== 'undefined' && stars[key] && window.LW_SAVE) {
          var g = document.querySelectorAll('#panel-sample .ok').length;
          window.LW_SAVE(c.s, c.i, { score: g, total: g, done: true });
        }
      } catch (err) {}
    }, 0);
  }, true);
  render();
})();
