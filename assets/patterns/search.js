// Title and asterisk filter for the patterns index (/patterns); ?stars=0|1|2
// opens it filtered, which is where the asterisks after each pattern title link. Loaded through the page's
// `scripts` frontmatter, so Flowershow runs it each time the page is shown.
(function () {
  if (document.currentScript && !document.currentScript.isConnected) return;
  var rows = Array.prototype.slice.call(document.querySelectorAll('table tbody tr'))
    .filter(function (tr) { return tr.querySelector('a[href*="/patterns/"]'); });
  var heading = document.querySelector('h1');
  if (!rows.length || !heading || document.querySelector('.pattern-filter')) return;

  var fold = function (s) {
    return s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  };
  var items = rows.map(function (tr) {
    var cells = tr.querySelectorAll('td');
    var num = cells[0].textContent.trim();
    return { tr: tr, num: num, title: fold(cells[1].textContent), link: tr.querySelector('a'),
             stars: num ? (cells[1].textContent.match(/\*/g) || []).length : -1 };
  });

  var input = document.createElement('input');
  input.type = 'search';
  input.className = 'pattern-filter';
  input.placeholder = 'Find a pattern by name or number';
  input.setAttribute('aria-label', 'Find a pattern by name or number');
  input.autocomplete = 'off';
  var count = document.createElement('p');
  count.className = 'pattern-filter-count';
  count.setAttribute('aria-live', 'polite');
  var list = document.createElement('ul');
  list.className = 'pattern-filter-results';
  var starNames = { 2: 'two asterisks', 1: 'one asterisk', 0: 'no asterisk' };
  var starFilter = document.createElement('p');
  starFilter.className = 'pattern-stars-filter';
  starFilter.innerHTML = '<a href="/patterns/using-this-book#asterisks">Asterisks</a> ';
  var stars = null;
  var buttons = [2, 1, 0].map(function (n, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = n ? '**'.slice(0, n) : 'none';
    b.title = 'Show only patterns with ' + starNames[n];
    var total = items.filter(function (it) { return it.stars === n; }).length;
    b.addEventListener('click', function () { setStars(stars === n ? null : n); });
    if (i) starFilter.appendChild(document.createTextNode(' · '));
    starFilter.appendChild(b);
    starFilter.appendChild(document.createTextNode(' ' + total));
    return { n: n, b: b };
  });
  heading.insertAdjacentElement('afterend', input);
  input.insertAdjacentElement('afterend', starFilter);
  starFilter.insertAdjacentElement('afterend', count);
  count.insertAdjacentElement('afterend', list);

  var shown = items;
  var update = function () {
    var q = fold(input.value);
    var words = q ? q.split(' ') : [];
    shown = items.filter(function (it) {
      if (stars !== null && it.stars !== stars) return false;
      if (!words.length) return true;
      if (/^\d+$/.test(q)) return it.num === q;
      return words.every(function (w) { return it.title.indexOf(w) !== -1; });
    });
    items.forEach(function (it) { it.tr.hidden = shown.indexOf(it) === -1; });
    document.querySelectorAll('table').forEach(function (t) {
      var any = t.querySelector('tbody tr:not([hidden])');
      t.hidden = !any && (words.length > 0 || stars !== null);
    });
    list.innerHTML = '';
    if (words.length || stars !== null) shown.slice(0, words.length ? 12 : shown.length).forEach(function (it) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = it.link.getAttribute('href');
      var n = document.createElement('span');
      n.className = 'pl-num';
      n.textContent = it.num;
      a.appendChild(n);
      a.appendChild(document.createTextNode(' ' + it.link.textContent));
      li.appendChild(a);
      list.appendChild(li);
    });
    buttons.forEach(function (x) { x.b.setAttribute('aria-pressed', String(x.n === stars)); });
    if (!words.length && stars !== null) { count.textContent = shown.length + ' patterns with ' + starNames[stars]; return; }
    count.textContent = words.length ? (shown.length === 1 ? '1 pattern · press Enter to open' : shown.length + ' patterns' + (shown.length > 12 ? ' · first 12 below, all in the index' : '')) : '';
  };
  var setStars = function (n) {
    stars = n;
    var url = new URL(location.href);
    if (n === null) url.searchParams.delete('stars'); else url.searchParams.set('stars', n);
    history.replaceState(history.state, '', url);
    update();
  };
  var initial = new URLSearchParams(location.search).get('stars');
  if (/^[012]$/.test(initial || '')) setStars(Number(initial));
  input.addEventListener('input', update);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && shown.length === 1 && input.value) { shown[0].link.click(); }
    if (e.key === 'Escape') { input.value = ''; update(); }
  });
})();
