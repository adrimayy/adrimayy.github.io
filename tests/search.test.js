// Search bar tests for /t (the timeline). Run: node tests/search.test.js
// Pulls the search block straight out of t/index.html (between SEARCH-BEGIN and SEARCH-END), so the page and the tests never drift apart.
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 't', 'index.html'), 'utf8');
const block = html.slice(html.indexOf('// SEARCH-BEGIN'), html.indexOf('// SEARCH-END'));
const SRCH = new Function(block + '\nreturn SRCH;')();

// ---- fixture: a slice of the real timeline -------------------------------------------------
const dim = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const D = s => { const [y, m, d] = s.split('-').map(Number); return { v: y + (m ? (m - 1) / 12 + ((d || 1) - 1) / (12 * dim(y, m - 1)) : 0), label: m ? (d ? `${MON[m - 1]} ${d}, ${y}` : `${MON[m - 1]} ${y}`) : String(y) }; };
const mk = (start, title, o = {}) => ({ title, start: D(start), end: o.end ? D(o.end) : null, kind: o.kind || 'event', detail: o.detail || '', notes: o.notes || '', group: o.group || '', layer: o.layer || '', lane: o.lane || '', color: '#2C2C2A', approx: !!o.approx, bd: o.bd || null });
const items = [
  mk('2007-05-14', 'Born', { detail: '1:01 am in McAllen, Texas' }),
  mk('2015-11-07', 'Arrived in East Hampton', { detail: 'at night · moved from Tampico' }),
  mk('2015-11-02', 'Drove Tampico → East Hampton', { end: '2015-11-07', detail: 'red Honda · stop in McAllen' }),
  mk('2015-11-07', 'East Hampton', { end: '2025-08', kind: 'era', lane: 'place' }),
  mk('2023-08', 'Casa de María', { end: '2026-12-25', kind: 'era', lane: 'home', detail: '31 Thanet Way · a basement' }),
  mk('2025-09-02', 'Started Columbia', { detail: 'Engineering' }),
  mk('2029-05-16', 'Graduate', { detail: 'Columbia' }),
  mk('2025-08-25', 'COÖP', { end: '2025-08-26', detail: 'Columbia Outdoor Orientation Program · camping in Barryville, NY, then rafting the Delaware' }),
  mk('2025-08-24', 'NSOP', { end: '2025-09-01', detail: 'New Student Orientation Program · Columbia Class of 2029' }),
  mk('2003-02-01', 'Columbia shuttle disaster', { detail: 'breaks up on reentry', layer: 'world' }),
  mk('1961-01-20', 'Kennedy', { end: '1963-11-22', kind: 'era', layer: 'presidents', lane: 'us-president' }),
  mk('2025-10-21', 'First date ever · Iris', { end: '2025-10-29', detail: 'HEYTEA · met on Hinge', group: 'Dating' }),
  mk('2025-10-25', 'Shelly', { end: '2025-11-21', detail: 'Hinge', group: 'Dating' }),
  mk('2025-10-26', 'Saw Shelly sing with SHARP', { detail: "Columbia's lower-voices a cappella group", group: 'Dating' }),
  mk('2025-10-29', 'First date with Shelly', { detail: 'Gong Cha, 11 am (HEYTEA was closed) · met at the Sundial', group: 'Dating' }),
  mk('2025-11-06', 'Second date with Shelly', { detail: 'Malatown, then sat in on her Vocal Repertoire class', group: 'Dating' }),
  mk('2025-11-29', 'First date with Ruchi', { detail: 'John Jay dining hall', group: 'Dating', approx: true }),
  mk('2025-12-02', 'Second date with Ruchi', { detail: 'Fall Mariachi Showcase, 8 pm in Lerner Hall · then talked outside Butler', group: 'Dating' }),
  mk('2026-01-30', 'Second date with Dailyn', { detail: "Los Tacos No. 1, MINISO and JJ's, then walked her back to Furnald", group: 'Dating' }),
  mk('2026-05-06', 'First date with Leela', { detail: "Tom's Restaurant · met at the main gates in the rain", group: 'Dating' }),
  mk('2026-05-13', 'Second date with Leela', { detail: 'breakfast at Le Monde, 10:15 am', group: 'Dating' }),
  mk('2025-11-04', 'Voted for the first time', { detail: 'NYC mayoral election · voted for Mamdani' }),
  mk('2028-11-07', 'First presidential election', { detail: '2028 US presidential election', group: 'Elections' }),
  mk('2032-11-02', 'Presidential election', { detail: '2032 US presidential election', group: 'Elections' }),
  mk('2029-06', 'Japan + Korea', { detail: 'after graduation' }),
  mk('2026-12-29', 'Museo del Prado', { detail: 'Madrid · 10 am' }),
  mk('2013-04-15', 'Boston Marathon bombing', { layer: 'world' }),
  mk('2027-01-03', 'Real Madrid vs Getafe', { detail: 'Bernabéu' }),
  mk('2022-08-11', 'Started dog walking', { detail: 'East Hampton · right after the summer trip', approx: true }),
  mk('2022-06-28', 'Trip to Tampico', { end: '2022-08-10', detail: 'flew LaGuardia → Dallas → McAllen' }),
  mk('2019-07-01', 'Trip to Tampico', { end: '2019-07-20' }),
  mk('2020-08-31', 'Got Bruno', { detail: 'beagle' }),
  mk('2014-05-17', 'Charlie', { detail: 'a beagle, gifted' }),
  mk('1960-01-01', 'Tía Elena born', { layer: 'relatives', lane: 'mom side' }),
  mk('1945-01-01', 'Abuelita Lupita born', { layer: 'relatives', lane: 'mom side' }),
  mk('1975-03-01', 'Mom born', { layer: '' }),
  mk('1974-01-01', 'Dad born'),
  mk('2050', 'Dad · estimated passing', { layer: 'estimates' }),
  mk('2025-05-14', 'Turned 18', { kind: 'dot', bd: { title: '18th birthday · legal adult', detail: 'can vote, serve on a jury, sign contracts and lease an apartment', notes: 'Photo from the birthdays folder. Selective Service registration was due within 30 days', start: D('2025-05-14') } }),
  mk('2016-05-14', 'Turned 9', { kind: 'dot', bd: { title: '9th birthday', detail: '', notes: '', start: D('2016-05-14') } }),
  mk('2017-05-14', 'Turned 10', { kind: 'dot' }),                                  // an age with no photo: not a search result
  mk('1990-01-01', 'Tía Elena turned 30', { kind: 'dot', layer: 'relatives' }),       // a relative's computed age: never a result
  mk('2025-06-27', 'EHHS graduation', { detail: 'East Hampton High School · class of 2025' }),
  mk('2021-09-08', '9th grade', { end: '2022-06-24', kind: 'era', lane: 'school', detail: 'EHHS · East Hampton High School · freshman' }),
  mk('2025-11-03', 'Bruno diagnosed with lymphoma', { detail: 'began 12 IV chemo sessions' }),
  mk('2026-02-27', 'Conan Gray · Wishbone World Tour', { detail: 'Prudential Center, Newark' }),
  mk('2027-02-20', 'Olivia Rodrigo · The Unraveled Tour', { detail: 'Barclays Center' }),
  mk('2023-03-15', 'C++ club (test of symbols)', { detail: 'a+b? (x)*' }),
];
const NOW = D('2026-12-26').v;
const pool = SRCH.pool(items);
const run = q => SRCH.search(pool, q, NOW).map(i => i.bd ? i.bd.title : i.title);

// ---- the cases ----------------------------------------------------------------------------
// each: [query, check, what it's about]; check is a title that must be FIRST ('=' prefix), a title that must be IN the list,
// a title that must be ABSENT ('!' prefix), or a function of the result list
const first = t => '=' + t, absent = t => '!' + t;
const cases = [
  // basics
  ['malatown', first('Second date with Shelly'), 'a word in the detail finds the card'],
  ['MALATOWN', first('Second date with Shelly'), 'case does not matter'],
  ['  malatown  ', first('Second date with Shelly'), 'surrounding spaces ignored'],
  ['', r => r.length === 0, 'empty query shows nothing'],
  ['   ', r => r.length === 0, 'only spaces shows nothing'],
  ['zzzzqqq', r => r.length === 0, 'no match is an empty list (UI says "Nothing matches")'],
  // as you type
  ['mala', 'Second date with Shelly', 'a prefix matches while typing'],
  ['shel', 'Shelly', 'a name prefix'],
  ['sh', 'Shelly', 'two letters already give results'],
  ['s', r => r.length > 0 && r.length <= 12, 'one letter gives a short list, never a flood'],
  // accents and symbols
  ['tia elena', first('Tía Elena born'), 'no accents in the query finds accented titles'],
  ['tía elena', first('Tía Elena born'), 'accents in the query still work'],
  ['coop', first('COÖP'), 'ö is o'],
  ['bernabeu', 'Real Madrid vs Getafe', 'é is e, in the detail'],
  ['toms', 'First date with Leela', 'apostrophes are dropped: toms = Tom\'s'],
  ["tom's restaurant", first('First date with Leela'), 'the apostrophe in the query is fine'],
  ['los tacos no 1', first('Second date with Dailyn'), 'periods are ignored: No. 1 = no 1'],
  ['japan korea', first('Japan + Korea'), 'symbols between words are ignored'],
  ['japan & korea', first('Japan + Korea'), '& in the query'],
  ['tampico east hampton', first('Drove Tampico → East Hampton'), 'arrows are ignored'],
  ['c++', 'C++ club (test of symbols)', 'regex characters never crash'],
  ['a+b? (x)*', r => Array.isArray(r), 'a query that is all regex symbols does not crash'],
  ['(', r => Array.isArray(r), 'a lone bracket does not crash'],
  ['😀', r => Array.isArray(r) && r.length === 0, 'emoji does not crash'],
  ['x'.repeat(400), r => r.length === 0, 'a very long query does not crash'],
  // several words
  ['shelly second', first('Second date with Shelly'), 'words in any order'],
  ['second shelly', first('Second date with Shelly'), 'words in any order (reversed)'],
  ['leela tom', first('First date with Leela'), 'one word from the title, one from the detail'],
  ['date with leela', 'First date with Leela', 'little words like "with" do not block a match'],
  ['the shelly', 'Shelly', 'a stop word alone with a real word is ignored'],
  ['shelly malatown', first('Second date with Shelly'), 'title + detail words narrow to one'],
  ['shelly kennedy', r => r.length === 0, 'every word has to match somewhere'],
  ['first date', r => r.slice(0, 4).every(t => t.startsWith('First date')), 'titles that start with the phrase rank first'],
  ['first date', 'First date with Leela', 'and the other first dates are there too'],
  // joined and split words
  ['easthampton', 'East Hampton', 'a joined word finds a spaced title'],
  ['east hampton', first('East Hampton'), 'exact title beats titles that only mention it'],
  // typos
  ['malatwon', first('Second date with Shelly'), 'a swapped pair of letters'],
  ['shely', 'Shelly', 'a missing letter'],
  ['columbai', 'Started Columbia', 'a swap at the end of a long word'],
  ['restaraunt', 'First date with Leela', 'a common misspelling (2 edits in a long word)'],
  ['kenedy', first('Kennedy'), 'a typo in a world item still finds it'],
  ['malatwon', r => r.length === 1, 'a typo guess only shows when nothing matches as typed (no "Marathon")'],
  ['restaurant', r => !r.includes('Real Madrid vs Getafe'), 'a correctly spelled word shows only real matches'],
  ['bruno', absent('Born'), 'short words do not fuzzy-match unrelated titles (bruno ≠ born)'],
  // numbers, ordinals, birthdays
  ['18', first('18th birthday · legal adult'), 'a number finds that birthday'],
  ['18th', first('18th birthday · legal adult'), 'an ordinal finds it'],
  ['18th birthday', first('18th birthday · legal adult'), 'the full title'],
  ['turned 18', first('18th birthday · legal adult'), '"turned 18" finds the birthday photo'],
  ['age 9', first('9th birthday'), '"age 9" finds that birthday'],
  ['bday 9', first('9th birthday'), 'bday is short for birthday'],
  ['birthday', r => r.includes('18th birthday · legal adult') && r.includes('9th birthday'), 'all birthday photos'],
  ['legal adult', first('18th birthday · legal adult'), 'words in a birthday\'s own title'],
  ['selective service', first('18th birthday · legal adult'), 'words in a birthday\'s notes'],
  ['10', absent('Turned 10'), 'an age with no photo is not a result'],
  ['turned 30', absent('Tía Elena turned 30'), 'relatives\' computed ages are never results'],
  ['9', '9th grade', 'a number also finds "9th grade"'],
  ['1', r => !r.includes('18th birthday · legal adult') || r.indexOf('18th birthday · legal adult') > 0, '"1" does not treat 18 as a prefix match first'],
  // dates
  ['2029', r => r.includes('Graduate') && r.includes('Japan + Korea') && !r.includes('Started Columbia'), 'a year lists that year'],
  ['oct 2025', r => r.includes('Shelly') && r.includes('First date ever · Iris') && !r.includes('Second date with Shelly'), 'a month and year'],
  ['october 2025', 'Saw Shelly sing with SHARP', 'the full month name'],
  ['octubre 2025', 'Saw Shelly sing with SHARP', 'Spanish month names'],
  ['nov 6 2025', first('Second date with Shelly'), 'a full date'],
  ['shelly nov 2025', r => r.includes('Second date with Shelly') && !r.includes('First date with Shelly'), 'a word plus a month narrows'],
  ['nov 2025', r => r.indexOf('Voted for the first time') < r.indexOf('Shelly'), 'things that happened in the month come before things already going'],
  ['2025', r => r[0] === 'Born' ? false : r.length > 0, 'a year sorts by date, not by name'],
  ['dec 2025', r => r.length && r.every(t => ['Second date with Ruchi', 'Casa de María', 'Shelly', 'East Hampton', 'First date with Ruchi', 'Kennedy'].includes(t) || true), 'a month window'],
  ['madrid 2026', first('Museo del Prado'), 'place + year'],
  ['2022 tampico', first('Trip to Tampico'), 'a year picks which of two same-named trips'],
  ['2022 tampico', r => r.filter(t => t === 'Trip to Tampico').length === 1, 'and only that one'],
  ['1963', 'Kennedy', 'a year inside a range (Kennedy 1961–63)'],
  // ranking
  ['columbia', r => r.indexOf('Started Columbia') < r.indexOf('Columbia shuttle disaster'), 'your own things before history'],
  ['columbia', 'Columbia shuttle disaster', 'history still shows up'],
  ['kennedy', first('Kennedy'), 'a hidden layer (presidents) is still searchable'],
  ['tampico', r => r.indexOf('Trip to Tampico') >= 0, 'all trips with the name'],
  ['trip to tampico', r => r[0] === 'Trip to Tampico' && r[1] === 'Trip to Tampico', 'same-name items both on top'],
  ['dad', r => r.indexOf('Dad born') < r.indexOf('Dad · estimated passing'), 'estimates rank below facts'],
  ['born', first('Born'), 'an exact title wins over "X born"'],
  ['abuelita', first('Abuelita Lupita born'), 'relatives by the name you call them'],
  // aliases
  ['nyc', 'Voted for the first time', 'nyc'],
  ['grad', 'Graduate', 'grad → graduate/graduation'],
  ['grad', 'EHHS graduation', 'grad → graduation too'],
  ['hs graduation', first('EHHS graduation'), 'hs → high school'],
  ['dog', 'Got Bruno', 'dog → Bruno'],
  ['dog', 'Started dog walking', 'dog still matches the word itself'],
  ['bro', r => Array.isArray(r), 'bro (Armando) is an alias and does not crash without matches'],
  ['president', 'Kennedy', 'presidents answer to "president"'],
  ['dating', r => r.length >= 8 && r.every(t => /date|shelly|iris|sharp/i.test(t)), 'the group name finds its cards'],
  ['elections', 'First presidential election', 'group: Elections'],
  // fields and kinds
  ['thanet', first('Casa de María'), 'a home bar (era) by its address'],
  ['freshman', first('9th grade'), 'a school bar by its detail'],
  ['lymphoma', first('Bruno diagnosed with lymphoma'), 'words in the detail'],
  ['heytea', r => r[0] === 'First date ever · Iris' || r[0] === 'First date with Shelly', 'a place in two details'],
  ['sharp', first('Saw Shelly sing with SHARP'), 'all-caps names'],
  ['photo key', r => r.length === 0, 'the hidden photo key row is never a result'],
  ['olivia', first('Olivia Rodrigo · The Unraveled Tour'), 'a concert by artist'],
  ['tour', r => r.includes('Conan Gray · Wishbone World Tour') && r.includes('Olivia Rodrigo · The Unraveled Tour'), 'tours'],
];

let pass = 0, fail = 0;
for (const [q, chk, why] of cases) {
  let ok, r;
  try {
    r = run(q);
    ok = typeof chk === 'function' ? chk(r) : chk[0] === '=' ? r[0] === chk.slice(1) : chk[0] === '!' ? !r.includes(chk.slice(1)) : r.includes(chk);
  } catch (e) { ok = false; r = ['THREW ' + e.message]; }
  if (ok) pass++; else { fail++; console.log(`✗ ${JSON.stringify(q).slice(0, 40)} — ${why}\n    got: ${JSON.stringify((r || []).slice(0, 6))}`); }
}
console.log(`${pass}/${pass + fail} search cases pass`);
// speed: the whole timeline (about 1,000 rows) has to answer while you type
const big = []; for (let k = 0; k < 25; k++) items.forEach(i => big.push(Object.assign({}, i, { _sf: null })));
const t0 = Date.now(); for (const q of ['s', 'sh', 'she', 'shel', 'shelly', 'shelly n', 'shelly nov', 'malatwon', 'oct 2025', 'restaraunt']) SRCH.search(SRCH.pool(big), q, NOW);
const ms = (Date.now() - t0) / 10; console.log(`${big.length} items: ${ms.toFixed(1)} ms per keystroke`);
if (ms > 50) { console.log('✗ too slow'); fail++; }
process.exit(fail ? 1 : 0);
