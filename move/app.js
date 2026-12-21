// Should I Move, version 5. A How to Think tool.
// The numbers: data.js (SIM: state taxes, sales tax, states, countries, weather stations, other names), us.json (every US county and state, and one city for each
// big county), regions.json (OECD regions outside the United States), c/<letter>.json (cities; a US city also carries its county code and its own Census numbers,
// any other city its OECD large and small region codes).
// Everything below reads the state object and draws the page from it. Three screens: the question (ask), a short pause to think, and the answer (result).
(function () {
'use strict';
const ST = SIM.states, CO = SIM.countries, TX = SIM.tax, GR = TX.grid, TOP = GR[GR.length - 1];
const STREF = Object.keys(ST).filter(k => k !== 'DC');                          // the 50 states, for Where to
const COREF = Object.keys(CO).filter(k => (CO[k].pop || 0) >= 300000);          // the world's countries: the yardstick across borders
const C2 = {}; Object.keys(CO).forEach(k => { C2[CO[k].c2] = k; });
const LINES = ['money', 'housing', 'childcare', 'opp', 'jobs', 'kids', 'schools', 'safety', 'risk', 'care', 'health', 'air', 'mood', 'weather', 'parks', 'commute', 'walk', 'fun', 'people', 'community', 'diversity'];
const LABEL = { money: 'Cost of living', housing: 'Housing', childcare: 'Childcare', opp: 'Opportunity', jobs: 'Jobs', kids: 'Kids\u2019 future', schools: 'Schools', safety: 'Safety', risk: 'Natural disasters', care: 'Health care',
  health: 'Health', air: 'Clean air', mood: 'Happiness', weather: 'Weather', parks: 'Outdoors', commute: 'Commute', walk: 'Walk and transit', fun: 'Food and fun', people: 'Family and friends', community: 'Community', diversity: 'Diversity' };
// The research table. Three lists that do not agree, each scored 0 to 5 from the sources under How we add it up:
// [what people say matters, why people actually move, what makes life better afterward]. With nothing picked, a line counts by the average of its three.
// Taxes are not a line: a tax is a price, so it sits inside cost of living. Diversity counts only when you pick it.
const RES = { money: [5, 4, 3], housing: [4, 5, 2], childcare: [2, 1, 2], opp: [4, 4, 3], jobs: [4, 4, 4], kids: [4, 2, 5], schools: [4, 2, 3], safety: [5, 2, 3], risk: [2, 1, 1], care: [4, 1, 2], health: [3, 1, 4],
  air: [2, 1, 2], mood: [1, 1, 3], weather: [4, 3, 1], parks: [3, 1, 2], commute: [1, 2, 5], walk: [3, 1, 2], fun: [2, 1, 2], people: [4, 4, 5], community: [2, 1, 4], diversity: [0, 0, 0] };
const LENS = ['By what people say matters', 'By why people actually move', 'By what makes life better'];
const BAR = 8;        // points a move has to lead by before the cost of moving
const F2C = f => (f - 32) / 1.8, C2F = c => c * 1.8 + 32;
const state = { view: 'ask', mode: 'compare', scope: 'city', from: { t: 's', id: 'CA' }, to: { t: 's', id: 'OK' }, pay: 100000, mine: false, status: 's', kids: 'no', home: 'rent', job: 'auto', ideal: F2C(65), pri: [], people: 'unset' };
const $ = id => document.getElementById(id);

// ---------- places: a state {t:'s'}, a country {t:'c'} or a city {t:'p'} ----------
const fold = s => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[ðđ]/g, 'd').replace(/ø/g, 'o').replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/ł/g, 'l').replace(/ı/g, 'i').replace(/[^a-z0-9]+/g, ' ').trim();
const shardOf = name => { const f = fold(name); return /^[a-z]/.test(f) ? f[0] : '0'; };
const cityP = r => { const p = { t: 'p', id: r[0], n: r[1], cc: r[2], st: r[3], la: r[4], lo: r[5], pop: r[6], sh: shardOf(r[1]) }; if (r.length > 7 && r[2] === 'US') { p.fp = r[7] || 0; p.pi = r[8]; p.pr = r[9]; p.ph = r[10]; p.ptx = r[11] == null ? null : r[11]; p.wk = r[12] == null ? null : r[12]; p.mn = r[13] == null ? null : r[13]; } else if (r.length > 7) { p.r2 = r[7] || ''; p.r3 = r[8] || ''; } return p; };
const nameOf = p => p.t === 's' ? ST[p.id].name : p.t === 'c' ? CO[p.id].n : p.n;
const stOf = p => p.t === 's' ? p.id : (p.t === 'p' && p.cc === 'US' && ST[p.st]) ? p.st : null;
const coOf = p => p.t === 'c' ? p.id : p.t === 's' ? 'USA' : (C2[p.cc] || null);
const llOf = p => p.t === 'p' ? [p.la, p.lo] : p.t === 's' ? ST[p.id].ll : CO[p.id].ll;
const inUS = p => coOf(p) === 'USA';
const sameP = (a, b) => a.t === b.t && a.id === b.id;
const tok = p => p.t === 'p' ? p.sh + p.id : p.id.toLowerCase();
const homeOf = p => { const st = stOf(p), co = coOf(p); return p.t !== 'p' ? '' : st ? (ST[st].name === p.n ? 'United States' : ST[st].name) : co ? CO[co].n : p.cc; };
const labelOf = p => { const h = homeOf(p); return h ? p.n + ', ' + h : nameOf(p); };
const subOf = p => p.t === 's' ? 'State' : p.t === 'c' ? 'Country' : (stOf(p) && ST[p.st].name !== p.n ? ST[p.st].name + ', USA' : homeOf(p));
const THE = new Set(['United States', 'United Kingdom', 'United Arab Emirates', 'Netherlands', 'Philippines', 'Bahamas', 'Gambia', 'Maldives', 'Seychelles', 'Comoros', 'Dominican Republic', 'Central African Republic', 'Czech Republic', 'Solomon Islands', 'Marshall Islands', 'Cayman Islands', 'Faroe Islands', 'British Virgin Islands', 'United States Virgin Islands', 'Turks and Caicos Islands', 'Northern Mariana Islands', 'Cook Islands', 'Falkland Islands', 'Isle of Man', 'Republic of the Congo']);
const the = n => THE.has(n) ? 'the ' + n : n, Cap = s => s[0].toUpperCase() + s.slice(1);
const okPlace = p => p && ((p.t === 's' && ST[p.id]) || (p.t === 'c' && CO[p.id]) || (p.t === 'p' && typeof p.n === 'string' && isFinite(p.la) && isFinite(p.lo) && typeof p.cc === 'string'));

// ---------- money inside the United States ----------
function at(arr, x) {             // read a tax table at any pay, straight lines between the grid points
  if (!arr) return 0;
  x = Math.max(0, Math.min(x, TOP));
  let i = 0; while (i < GR.length - 2 && x > GR[i + 1]) i++;
  return arr[i] + (arr[i + 1] - arr[i]) * (x - GR[i]) / (GR[i + 1] - GR[i]);
}
const FD = {};
function fedGap(ab, k) {          // federal tax differs a little where state tax was deducted
  const key = ab + k; if (key in FD) return FD[key];
  const d = TX.fd[ab] && TX.fd[ab][k]; if (!d) return (FD[key] = null);
  const a = new Array(GR.length).fill(0); d[1].forEach((v, j) => { a[d[0] + j] = v; });
  return (FD[key] = a);
}
const stateTax = (ab, pay, k) => at(TX.st[ab][k], pay) + at(TX.pr[ab], pay);
const takeHome = (ab, pay, k) => pay - at(TX.fica[k], pay) - at(TX.fed[k], pay) - at(fedGap(ab, k), pay) - stateTax(ab, pay, k);

// ---------- weather: the nearest city with long records ----------
const rad = x => x * Math.PI / 180;
function km(a, b, c, d) { const x = Math.pow(Math.sin(rad(c - a) / 2), 2) + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.pow(Math.sin(rad(d - b) / 2), 2); return 12742 * Math.asin(Math.sqrt(x)); }
const WC = {};
function weatherAt(ll) {
  if (!ll) return null; const key = ll[0] + ',' + ll[1]; if (key in WC) return WC[key];
  let s = null, t = null;
  for (const w of SIM.stations) { const d = km(ll[0], ll[1], w[3], w[4]); if (w[5] != null && (!s || d < s.d)) s = { d, w }; if (w[6] != null && (!t || d < t.d)) t = { d, w }; }
  return (WC[key] = s && t && s.d <= 450 && t.d <= 450 ? { sun: s.w[5], sunAt: s.w[0], temp: t.w[6], tempAt: t.w[0] } : null);
}

// ---------- local numbers: us.json inside the United States, regions.json outside ----------
let US = null, usFail = false, REG = null, regDone = false;
const USP = fetch('us.json').then(r => r.ok ? r.json() : null).then(d => { US = d; usFail = !d; return d; }, () => { usFail = true; return null; });
const REGP = fetch('regions.json').then(r => r.ok ? r.json() : null).then(d => { REG = d; regDone = true; return d; }, () => { regDone = true; return null; });
const DIV = { rpp: 10, le: 10, pm: 10, hom: 10, read: 100, math: 100, commute: 10, parks: 10, assoc: 10, distress: 10, unemp: 10, temp: 10, opp: 10, ba: 10, jobg: 10, popg: 10, kfr: 10, fun: 10, walk: 10, mins: 10, cc: 10, div: 10, lone: 10, comm: 10 };
const ROW = {};
function urow(kind, key) {        // one county ('c') or state ('s') in plain units
  const id = kind + key; if (id in ROW) return ROW[id];
  const a = US && US[kind] && US[kind][key]; if (!a) return (ROW[id] = null);
  const o = {}; US.f.forEach((f, i) => { const v = a[i]; o[f] = v == null ? null : DIV[f] ? v / DIV[f] : v; });
  return (ROW[id] = o);
}
const pad5 = n => String(n).padStart(5, '0');
const LOCAL = ['rpp', 'le', 'pm', 'hom', 'pcp', 'parks', 'assoc', 'distress', 'unemp', 'opp', 'ba', 'jobg', 'mjobs', 'popg', 'kfr', 'eal', 'haz', 'ratn', 'fun', 'cc', 'div', 'lone', 'comm', 'walk', 'mins', 'ptax'];
function usPlace(p) {             // a US place: its county (for a city) or its state, a city's own Census numbers, its state's taxes, its weather
  const st = stOf(p), S = urow('s', st) || {}, C = p.t === 'p' && p.fp ? urow('c', pad5(p.fp)) : null, SN = ST[st].name;
  const o = { st, name: nameOf(p), area: C ? (C.name === p.n ? SN : C.name + ', ' + SN) : p.t === 'p' && SN !== p.n ? SN : '', w: weatherAt(llOf(p)) };
  LOCAL.forEach(f => { const own = C && C[f] != null; o[f] = own ? C[f] : S[f] != null ? S[f] : null; o[f + 'N'] = own ? C.name : SN; });
  const sc = C && C.read != null && C.math != null ? C : S; o.read = sc.read; o.math = sc.math; o.sch = sc.read != null && sc.math != null ? sc.read + sc.math : null; o.schN = sc === C ? C.name : SN;
  const mine = p.t === 'p' && p.pi && p.pr && p.ph, src = mine ? [p.pi, p.pr, p.ph, p.n] : C && C.inc && C.rent && C.home ? [C.inc, C.rent, C.home, C.name] : [S.inc, S.rent, S.home, SN];
  o.inc = src[0]; o.rent = src[1]; o.home = src[2]; o.hN = src[3];
  o.cinc = C && C.inc ? C.inc : S.inc; o.cincN = C && C.inc ? C.name : SN;   // what the local job market pays, for opportunity
  if (p.t === 'p') { if (p.wk != null) { o.walk = p.wk / 10; o.walkN = p.n; } if (p.mn != null) { o.mins = p.mn / 10; o.minsN = p.n; } if (p.ptx != null) { o.ptax = p.ptx; o.ptaxN = p.n; } }
  return o;
}
const candP = r => ({ t: 'p', id: r[1], n: r[2], cc: 'US', st: r[3], la: r[4], lo: r[5], pop: 0, sh: shardOf(r[2]), fp: r[0], pi: r[6], pr: r[7], ph: r[8], ptx: r[9], wk: r[10], mn: r[11], metro: r[12], cbsa: r[13] });   // one city for each big county
function worldPlace(p) {          // any place measured against the countries of the world
  const co = coOf(p), c = CO[co] || {}, cn = the(c.n || nameOf(p)), o = { co, name: nameOf(p), w: weatherAt(llOf(p)), N: {}, lang: c.lang || [], gdpg: c.gdpg != null ? c.gdpg : null };
  [['pl', 'pl'], ['inc', 'inc'], ['un', 'un'], ['hom', 'hom'], ['le', 'le'], ['pm', 'pm'], ['sch', 'edu'], ['md', 'md'], ['hap', 'hap'], ['tax', 'tax'], ['gdp', 'gdp']].forEach(([k, f]) => { o[k] = c[f] != null ? c[f] : null; o.N[k] = cn; });
  if (p.t === 'p' && !stOf(p) && REG && (p.r2 || p.r3)) {    // a city elsewhere takes its region's numbers, small region first
    const R2 = REG[p.r2], R3 = REG[p.r3];
    [['le', 2, 10], ['hom', 3, 10], ['un', 4, 10], ['md', 5, 100], ['pm', 6, 10]].forEach(([k, i, d]) => { const r = R3 && R3[i] != null ? R3 : R2 && R2[i] != null ? R2 : null; if (r) { o[k] = r[i] / d; o.N[k] = r[0]; } });
    const ri = R3 && R3[7] != null ? R3 : R2 && R2[7] != null ? R2 : null;
    if (ri) { if (o.inc) { o.inc = o.inc * ri[7] / 1000; o.N.inc = ri[0]; } if (o.gdp) { o.gdp = o.gdp * ri[7] / 1000; o.N.gdp = ri[0]; } }
  }
  if (stOf(p) && US) {            // a US place keeps its own local numbers where they mean the same thing abroad
    const u = usPlace(p), us = CO.USA;
    if (u.rpp && us.pl) { o.pl = us.pl * u.rpp / 100; o.N.pl = u.rppN; }
    if (u.inc && US.n && US.n.inc && us.inc) { o.inc = us.inc * u.inc / US.n.inc; o.N.inc = u.hN; }
    if (u.cinc && US.n && US.n.inc && us.gdp) { o.gdp = us.gdp * u.cinc / US.n.inc; o.N.gdp = u.cincN; }
    [['un', 'unemp'], ['hom', 'hom'], ['le', 'le'], ['pm', 'pm']].forEach(([k, f]) => { if (u[f] != null) { o[k] = u[f]; o.N[k] = u[f + 'N']; } });
  }
  return o;
}

// ---------- the yardsticks: where Americans live, or the countries of the world ----------
const neg = v => v == null ? null : -v;
function sorted(pairs) {          // values with weights, ready to say what share does worse
  const a = pairs.filter(x => x[0] != null && isFinite(x[0]) && x[1] > 0).sort((p, q) => p[0] - q[0]), v = new Float64Array(a.length), cw = new Float64Array(a.length); let c = 0;
  a.forEach((x, i) => { v[i] = x[0]; c += x[1]; cw[i] = c; }); return { v, cw, tot: c };
}
function pctOf(x, Y) {            // the share, 0 to 100, of people (or countries) with a worse number
  if (x == null || !Y || !Y.tot) return null; const v = Y.v; let lo = 0, hi = v.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (v[m] < x) lo = m + 1; else hi = m; }
  let j = lo; while (j < v.length && v[j] === x) j++;
  const below = lo ? Y.cw[lo - 1] : 0, eq = (j ? Y.cw[j - 1] : 0) - below; return 100 * (below + eq / 2) / Y.tot;
}
function spread(arr) {            // [sun, temp, weight]: how sunny and how warm, so the two can be added
  let W = 0, s = 0, t = 0; arr.forEach(a => { W += a[2]; s += a[0] * a[2]; t += a[1] * a[2]; }); const ms = s / W, mt = t / W; let vs = 0, vt = 0;
  arr.forEach(a => { vs += a[2] * (a[0] - ms) * (a[0] - ms); vt += a[2] * (a[1] - mt) * (a[1] - mt); });
  return { ms, ss: Math.sqrt(vs / W) || 1, mt, st: Math.sqrt(vt / W) || 1, all: arr };
}
const wscore = (w, N, ideal) => w ? (w.sun - N.ms) / N.ss - Math.abs(w.temp - ideal) / N.st : null;
const YC = {};
function usYard() {
  if (YC.us) return YC.us;
  const S = {}; Object.keys(US.s).forEach(k => { S[k] = urow('s', k); });
  const rows = Object.keys(US.c).filter(k => k !== '36999').map(k => urow('c', k)).filter(r => r && r.pop), get = (r, f) => r[f] != null ? r[f] : S[r.st] ? S[r.st][f] : null, mk = fn => sorted(rows.map(r => [fn(r), r.pop]));
  const sch = r => r.read != null && r.math != null ? r.read + r.math : S[r.st] && S[r.st].read != null ? S[r.st].read + S[r.st].math : null;
  const Y = { rows, S, safety: mk(r => neg(get(r, 'hom'))), jobs: mk(r => neg(get(r, 'unemp'))), care: mk(r => get(r, 'pcp')), schools: mk(sch), health: mk(r => get(r, 'le')), parks: mk(r => get(r, 'parks')),
    air: mk(r => neg(get(r, 'pm'))), mood: mk(r => neg(get(r, 'distress'))), opp: mk(r => get(r, 'opp')), kids: mk(r => get(r, 'kfr')), risk: mk(r => neg(get(r, 'eal'))), fun: mk(r => get(r, 'fun')),
    walk: mk(r => get(r, 'walk')), commute: mk(r => neg(get(r, 'mins'))), childcare: mk(r => neg(get(r, 'cc'))), diversity: mk(r => get(r, 'div')), community: mk(r => get(r, 'comm')) };
  Y.wn = spread(rows.filter(r => r.sun != null && r.temp != null).map(r => [r.sun, r.temp, r.pop]));
  return (YC.us = Y);
}
function worldYard() {
  if (YC.world) return YC.world;
  const rows = COREF.map(k => CO[k]), mk = fn => sorted(rows.map(r => [fn(r), 1]));
  const Y = { safety: mk(r => neg(r.hom)), jobs: mk(r => neg(r.un)), care: mk(r => r.md), schools: mk(r => r.edu), health: mk(r => r.le), air: mk(r => neg(r.pm)), mood: mk(r => r.hap),
    money1: mk(r => r.pl ? 100 / r.pl : null), money2: mk(r => r.inc && r.pl ? r.inc / r.pl : null), gdp: mk(r => r.gdp), gdpg: mk(r => r.gdpg) };
  Y.oppOf = (gdp, g) => { const a = pctOf(gdp, Y.gdp), b = pctOf(g, Y.gdpg); return a == null ? null : b == null ? a : 0.7 * a + 0.3 * b; };   // how rich the place is, and how fast it is growing
  Y.opp = mk(r => Y.oppOf(r.gdp, r.gdpg));
  Y.wn = spread(rows.map(r => weatherAt(r.ll)).filter(Boolean).map(w => [w.sun, w.temp, 1]));
  return (YC.world = Y);
}
function weatherYard(ctx, N) {
  const key = 'w' + ctx + state.ideal.toFixed(2); if (YC[key]) return YC[key];
  const Q = sorted(N.all.map(a => [wscore({ sun: a[0], temp: a[1] }, N, state.ideal), a[2]])); let m = 0, s = 0, prev = 0;
  for (let i = 0; i < Q.v.length; i++) { m += Q.v[i] * (Q.cw[i] - prev); prev = Q.cw[i]; } m /= Q.tot; prev = 0;
  for (let i = 0; i < Q.v.length; i++) { s += (Q.v[i] - m) * (Q.v[i] - m) * (Q.cw[i] - prev); prev = Q.cw[i]; } Q.sd = Math.sqrt(s / Q.tot) || 1;
  return (YC[key] = Q);
}
function housingYard(own, incA, fresh) {    // rent or a home against your pay, everywhere Americans live
  const pay = state.pay, key = ['h', own, pay, fresh ? Math.round(incA) : 0].join('|'); if (YC[key]) return YC[key]; const Y = usYard();
  const v = r => { const S = Y.S[r.st] || {}, inc = r.inc || S.inc, x = own ? r.home || S.home : r.rent || S.rent, p = fresh && inc && incA ? pay * inc / incA : pay; return x && p ? -(own ? x / p : x * 12 / p) : null; };
  return (YC[key] = sorted(Y.rows.map(r => [v(r), r.pop])));
}
function moneyYard(incA, fresh) {
  const k = state.status, pay = state.pay, key = ['m', k, pay, fresh ? Math.round(incA) : 0].join('|'); if (YC[key]) return YC[key]; const Y = usYard();
  const v = r => { const S = Y.S[r.st] || {}, rpp = r.rpp || S.rpp, inc = r.inc || S.inc; if (!rpp || !TX.st[r.st]) return null; const py = fresh && inc && incA ? Math.min(TOP, pay * inc / incA) : pay; return takeHome(r.st, py, k) / (rpp / 100); };
  return (YC[key] = sorted(Y.rows.map(r => [v(r), r.pop])));
}

// ---------- family and friends: how near your people stay ----------
// Time face to face falls off sharply past 5 miles and again past 50 and 100 (Mok and Wellman). The scores between those points are ours.
const NEAR = [[5, 100], [50, 75], [100, 60], [400, 40], [1000, 25], [3000, 12], [8000, 6]];
function near(mi) {
  if (mi <= NEAR[0][0]) return 100;
  for (let i = 1; i < NEAR.length; i++) if (mi <= NEAR[i][0]) { const a = NEAR[i - 1], b = NEAR[i]; return a[1] + (b[1] - a[1]) * Math.log(mi / a[0]) / Math.log(b[0] / a[0]); }
  return NEAR[NEAR.length - 1][1];
}
const milesBetween = (A, B) => { const a = llOf(A), b = llOf(B); return a && b ? km(a[0], a[1], b[0], b[1]) * 0.621371 : null; };
const peopleNow = () => state.mode === 'where' ? (state.people === 'here' || state.people === 'both' ? 'here' : 'unset') : state.people;   // Where to only knows whether your people are here

// ---------- the score ----------
let cross = false;                // does this answer cross a border
const jobNow = ctx => state.job === 'none' ? 'same' : state.job === 'auto' ? (ctx === 'us' || !cross ? 'same' : 'new') : state.job;   // until the viewer picks: the job comes along inside one country, a new job across a border
const ctxOf = (A, B) => stOf(A) && stOf(B) ? 'us' : 'world';
const needOf = () => BAR + (state.home === 'own' ? 2 : 0) + (state.kids === 'yes' ? 2 : 0) + (cross ? 3 : 0);   // the cost of moving: selling a home, moving kids, crossing a border
function baseOf(ctx, avail, lens) {   // how much each line counts before any picks: the research table, then your household
  const kid = state.kids === 'yes', fresh = jobNow(ctx) === 'new', off = state.job === 'none', b = {};   // off: retired, so work drops out and health counts more
  const M = { kids: kid ? 1 : 0, childcare: kid ? 1 : 0, schools: kid ? 1.5 : 0.5, safety: kid ? 1.25 : 1, jobs: off ? 0 : fresh ? 1.5 : 0.5, opp: off ? 0.25 : fresh ? 1.25 : 1, commute: off ? 0 : fresh ? 1 : 0.5, care: off ? 1.5 : 1, health: off ? 1.25 : 1 };
  avail.forEach(k => { const r = RES[k]; b[k] = (lens == null ? (r[0] + r[1] + r[2]) / 3 : r[lens]) * (M[k] == null ? 1 : M[k]); });
  return b;
}
function weights(ctx, avail, lens) {   // your picks, in the order you picked them, then everything else as the research ranks it
  const base = baseOf(ctx, avail, lens), picks = lens == null ? state.pri.filter(k => avail.includes(k)) : [], rest = avail.filter(k => !picks.includes(k)), n = picks.length, N = avail.length;
  const rs = rest.reduce((s, k) => s + base[k], 0), rk = picks.map((k, i) => n - i), rks = rk.reduce((s, x) => s + x, 0);
  let S = !n ? 0 : !rest.length || rs <= 0 ? 1 : 1 - 0.5 * Math.pow(1 - (n - 1) / Math.max(1, N - 1), 2.5), w = {};   // one pick is half the score; the more you rank, the more of it is yours
  for (let t = 0; t < 60; t++) {    // a pick never counts less than anything you did not pick
    w = {}; picks.forEach((k, i) => { w[k] = S * rk[i] / rks; }); rest.forEach(k => { w[k] = rs > 0 ? (1 - S) * base[k] / rs : 0; });
    if (!n || S >= 1) break; const lo = w[picks[n - 1]], hi = Math.max.apply(null, rest.map(k => w[k])); if (lo >= hi) break; S = Math.min(1, S + 0.01);
  }
  return w;
}
function measure(A, B, ctx) {     // every line as a share from 0 to 100 for both places
  const fresh = jobNow(ctx) === 'new', k = state.status, pay = state.pay, V = {}; let ra, rb, Y;
  if (ctx === 'us') {
    ra = usPlace(A); rb = usPlace(B); Y = Object.assign({}, usYard()); ra.payB = pay;
    rb.payB = fresh && ra.inc && rb.inc ? Math.min(TOP, Math.round(pay * rb.inc / ra.inc)) : pay;
    const pp = r => r.rpp && TX.st[r.st] ? takeHome(r.st, r.payB, k) / (r.rpp / 100) : null, own = state.home === 'own', hc = r => { const x = own ? r.home : r.rent; return x && r.payB ? (own ? x / r.payB : x * 12 / r.payB) : null; };
    ra.hc = hc(ra); rb.hc = hc(rb);
    V.money = [pp(ra), pp(rb)]; V.housing = [neg(ra.hc), neg(rb.hc)]; V.childcare = [neg(ra.cc), neg(rb.cc)]; V.opp = [ra.opp, rb.opp]; V.jobs = [neg(ra.unemp), neg(rb.unemp)]; V.kids = [ra.kfr, rb.kfr];
    V.schools = [ra.sch, rb.sch]; V.safety = [neg(ra.hom), neg(rb.hom)]; V.risk = [neg(ra.eal), neg(rb.eal)]; V.care = [ra.pcp, rb.pcp]; V.health = [ra.le, rb.le]; V.air = [neg(ra.pm), neg(rb.pm)];
    V.mood = [neg(ra.distress), neg(rb.distress)]; V.parks = [ra.parks, rb.parks]; V.commute = [neg(ra.mins), neg(rb.mins)]; V.walk = [ra.walk, rb.walk]; V.fun = [ra.fun, rb.fun];
    V.community = [ra.comm, rb.comm]; V.diversity = [ra.div, rb.div];
    Y.money = moneyYard(ra.inc, fresh); Y.housing = housingYard(own, ra.inc, fresh);
  } else {
    ra = worldPlace(A); rb = worldPlace(B); Y = Object.assign({}, worldYard());
    V.money = fresh ? [ra.inc && ra.pl ? ra.inc / ra.pl : null, rb.inc && rb.pl ? rb.inc / rb.pl : null] : [ra.pl ? 100 / ra.pl : null, rb.pl ? 100 / rb.pl : null]; Y.money = fresh ? Y.money2 : Y.money1;
    V.safety = [neg(ra.hom), neg(rb.hom)]; V.jobs = [neg(ra.un), neg(rb.un)]; V.care = [ra.md, rb.md]; V.schools = [ra.sch, rb.sch]; V.health = [ra.le, rb.le]; V.air = [neg(ra.pm), neg(rb.pm)]; V.mood = [ra.hap, rb.hap];
    V.opp = [Y.oppOf(ra.gdp, ra.gdpg), Y.oppOf(rb.gdp, rb.gdpg)];
  }
  Y.weather = weatherYard(ctx, Y.wn); V.weather = [wscore(ra.w, Y.wn, state.ideal), wscore(rb.w, Y.wn, state.ideal)];
  const pm = peopleNow(), mi = milesBetween(A, B);
  const lines = LINES.map(key => {
    if (key === 'people') return mi != null && (pm === 'here' || pm === 'there' || pm === 'both') ? { key, mi, pa: pm === 'there' ? near(mi) : 100, pb: pm === 'here' ? near(mi) : 100 } : { key, none: true };
    const v = V[key]; return !v || v[0] == null || v[1] == null || !Y[key] || !Y[key].tot ? { key, none: true } : { key, va: v[0], vb: v[1], pa: pctOf(v[0], Y[key]), pb: pctOf(v[1], Y[key]) };
  });
  return { ctx, ra, rb, lines, Y, fresh, avail: lines.filter(l => !l.none).map(l => l.key) };
}
function tally(m, w) { let a = 0, b = 0; m.lines.forEach(l => { const x = l.none ? 0 : w[l.key] || 0; a += x * (l.pa || 0); b += x * (l.pb || 0); }); return { a, b, A: Math.round(a), B: Math.round(b) }; }
function compare(A, B, ctx) {     // the two scores, the lead and the bar
  const m = measure(A, B, ctx), w = weights(ctx, m.avail), s = tally(m, w);
  m.lines.forEach(l => { if (!l.none) l.w = w[l.key] || 0; });
  return Object.assign(m, { w, scoreA: s.A, scoreB: s.B, lead: s.B - s.A, leadX: s.b - s.a, need: needOf() });
}

// ---------- how sure: shake the weights, look through each list on its own, find what would flip it ----------
const seedOf = v => { const s = String(v); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 2147483647; return h || 7; };
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function leadWith(L, x) { let a = 0, b = 0, t = 0; for (let j = 0; j < L.length; j++) { a += x[j] * L[j].pa; b += x[j] * L[j].pb; t += x[j]; } return Math.round(b / t) - Math.round(a / t); }
function sure(c, seed) {
  const L = c.lines.filter(l => !l.none && l.w > 0), w = L.map(l => l.w), move = c.lead >= c.need, R = rng(seedOf(seed)), N = 600, x = new Array(L.length); let hold = 0;
  for (let i = 0; i < N; i++) {     // every weight moves up or down by about half, all at once
    for (let j = 0; j < L.length; j++) x[j] = w[j] * Math.exp(0.5 * Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.283185307 * R()));
    if ((leadWith(L, x) >= c.need) === move) hold++;
  }
  let flip = null;                  // the one line that would turn the answer soonest if it counted more
  L.forEach((l, j) => { if ((l.pb > l.pa) === move) return; const y = w.slice(); for (let m = 1.1; m <= 15.01; m *= 1.05) { y[j] = w[j] * m; if ((leadWith(L, y) >= c.need) !== move) { if (!flip || m < flip.m) flip = { key: l.key, m }; break; } } });
  const lens = LENS.map((name, i) => { const s = tally(c, weights(c.ctx, c.avail, i)); return { name, A: s.A, B: s.B, move: s.B - s.A >= c.need }; });
  return { share: hold / N, flip, lens, move };
}

// ---------- words ----------
const num = n => Math.round(n).toLocaleString('en-US');
const usd = n => (n <= -0.5 ? 'minus ' : '') + '$' + num(Math.abs(n));
const deg = n => (n < 0 ? 'minus ' : '') + Math.abs(n);
const pc = p => Math.round(Math.abs(p) * 100) + '%';
const f1 = n => (Math.round(n * 10) / 10).toFixed(1);
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const lower = s => s ? s[0].toLowerCase() + s.slice(1) : s;
const times = p => (Math.round((1 + p) * 10) / 10).toFixed(1) + ' times';
const two = (x, y) => x === y ? x : x + ' and ' + y;
const noChange = n => ({ status: 'same', nc: n, big: 'No change here.', small: 'Both use the numbers for ' + n + '.', fun: '' });
function rank(pb, more, less, us, st) {   // where the place you are thinking of sits, in one line
  if (pb == null) return ''; const x = Math.round(pb), y = 100 - x, still = (st === 'gain' && x < 50) || (st === 'lose' && x >= 50) ? 'Still ' : '';
  return x >= 50 ? still + (still ? more : Cap(more)) + ' than ' + (us ? 'where ' + x + '% of Americans live.' : x + '% of countries.') : still + (still ? less : Cap(less)) + ' than ' + (us ? 'where ' + y + '% of Americans live.' : y + '% of countries.');
}
function trip(mi, F) {            // a distance in plain words
  const r10 = x => Math.round(x / 10) * 10 || Math.round(x), half = h => { const x = Math.max(0.5, Math.round(h * 2) / 2); return x === 0.5 ? 'half an hour' : x + (x === 1 ? ' hour' : ' hours'); };
  return { d: F ? num(r10(mi)) + ' miles' : num(r10(mi * 1.609344)) + ' km', t: mi < 25 ? 'a short drive' : mi < 300 ? 'about ' + half(mi / 50) + ' by car' : 'about ' + half(mi / 500 + 1) + ' by plane' };
}
function sayParts(parts) {        // one wholesome sentence: what goes up, what goes down, the taxes first
  const T = parts[0], G = parts.filter(x => x.g > 0).map(x => x.t), B = parts.filter(x => x.g < 0).map(x => x.t), Z = parts.filter(x => !x.g).map(x => x.t);
  let s = G.length && B.length ? (T.g >= 0 ? list(G) + ', but ' + list(B) : list(B) + ', but ' + list(G)) : list(G.length ? G : B);
  if (Z.length) s = !s ? list(Z) : T.g === 0 ? list(Z) + ', and ' + s : s + '. ' + Cap(list(Z));
  return Cap(s) + '.';
}
function moneyTell(c) {           // taxes, prices and pay as one statement, and what it comes to
  const a = c.ra, b = c.rb, pay = state.pay, k = state.status, parts = [];
  if (c.ctx === 'us') {
    if (!a.rpp || !b.rpp) return null;
    const dT = stateTax(b.st, pay, k) - stateTax(a.st, pay, k), p = b.rpp / a.rpp - 1, q = a.inc && b.inc ? b.inc / a.inc - 1 : 0;
    parts.push(a.st === b.st ? { t: 'state taxes are the same', g: 0 } : Math.abs(dT) < 240 ? { t: 'state taxes are about the same', g: 0 } : { t: 'you pay ' + usd(Math.abs(dT) / 12) + ' a month ' + (dT > 0 ? 'more' : 'less') + ' in state taxes', g: dT > 0 ? -1 : 1 });
    parts.push(a.rppN === b.rppN ? { t: 'prices are the same', g: 0 } : Math.abs(p) < 0.015 ? { t: 'prices are about the same', g: 0 } : { t: 'prices are ' + (p >= 1 ? times(p) + ' as high' : pc(p) + (p > 0 ? ' higher' : ' lower')), g: p > 0 ? -1 : 1 });
    if (c.fresh && Math.abs(q) >= 0.05) parts.push({ t: 'people there earn ' + pc(q) + (q > 0 ? ' more' : ' less'), g: q > 0 ? 1 : -1 });
    const v = takeHome(b.st, b.payB, k) * a.rpp / b.rpp - takeHome(a.st, pay, k), n = Math.round(Math.abs(v) / 100) * 100, st = n < 300 ? 'same' : v > 0 ? 'gain' : 'lose';
    const net = n < 300 ? 'So it comes out about even.' : c.fresh && b.payB !== pay ? 'On a typical local salary of about ' + usd(Math.round(b.payB / 1000) * 1000) + ', you come out about ' + usd(n) + ' a year ' + (v > 0 ? 'ahead.' : 'behind.')
      : 'So your ' + usd(pay) + (v > 0 ? ' goes about ' + usd(n) + ' further a year.' : ' buys about ' + usd(n) + ' less a year.');
    const cap = c.fresh ? 'Typical household income: ' + usd(b.inc) + ' in ' + b.hN + ', ' + usd(a.inc) + ' in ' + a.hN + '. After state taxes, at local prices.'
      : 'After state taxes, at local prices.' + (Math.abs(q) >= 0.08 && state.job !== 'none' ? ' Typical household income is ' + pc(q) + (q > 0 ? ' higher' : ' lower') + ' in ' + b.hN + ', which matters if you ever change jobs.' : '');
    return { v, status: st, big: n < 300 ? 'About even' : 'About ' + usd(n) + (v > 0 ? ' more' : ' less') + ' a year', say: sayParts(parts) + ' ' + net, cap };
  }
  if (a.pl == null || b.pl == null) return null;
  const p = b.pl / a.pl - 1, t = a.tax != null && b.tax != null ? b.tax - a.tax : null, home = a.co === b.co;
  if (home) parts.push({ t: 'taxes and prices count the same, since we only have national numbers for them', g: 0 });
  else if (t != null) parts.push(Math.abs(t) < 2 ? { t: 'taxes take about the same share of the economy', g: 0 } : { t: 'taxes take ' + (t > 0 ? 'more' : 'less') + ' of the economy (' + Math.round(b.tax) + '% against ' + Math.round(a.tax) + '%)', g: t > 0 ? -1 : 1 });
  if (!home) parts.push(Math.abs(p) < 0.03 ? { t: 'prices are about the same', g: 0 } : { t: 'prices are ' + (p >= 1 ? times(p) + ' as high' : pc(p) + (p > 0 ? ' higher' : ' lower')), g: p > 0 ? -1 : 1 });
  if (c.fresh) {
    if (!a.inc || !b.inc) return null; const q = b.inc / a.inc - 1, r = (b.inc / b.pl) / (a.inc / a.pl), st = r > 1.03 ? 'gain' : r < 0.97 ? 'lose' : 'same';
    if (Math.abs(q) >= 0.08) parts.push({ t: 'people there earn ' + (q >= 1 ? times(q) + ' as much' : pc(q) + (q > 0 ? ' more' : ' less')), g: q > 0 ? 1 : -1 });
    const big = r >= 2 ? 'A typical income buys ' + f1(r) + ' times as much' : st === 'same' ? 'A typical income buys about the same' : 'A typical income buys ' + pc(r - 1) + (r > 1 ? ' more' : ' less');
    return { r, status: st, big, say: sayParts(parts) + ' ' + big.replace('A typical income', 'A typical income there') + '.', cap: 'Average income per person at local prices, ' + b.N.inc + ' against ' + a.N.inc + '.' + (home ? '' : ' Tax shares are what each country collects, not your own bill.') };
  }
  const v = pay * a.pl / b.pl - pay, n = Math.round(Math.abs(v) / 100) * 100, st = n < 300 ? 'same' : v > 0 ? 'gain' : 'lose';
  return { v, status: st, big: n < 300 ? 'About even' : 'About ' + usd(n) + (v > 0 ? ' more' : ' less') + ' a year', say: sayParts(parts) + (home ? '' : ' ' + (n < 300 ? 'So it comes out about even, before taxes.' : 'So your ' + usd(pay) + (v > 0 ? ' goes about ' + usd(n) + ' further a year' : ' buys about ' + usd(n) + ' less a year') + ', before taxes.')),
    cap: home ? 'Inside one country we only have national prices and taxes.' : 'Your pay at each place\'s prices, before taxes. Tax shares are what each country collects, not your own bill.' };
}
const grew = x => x >= 0 ? 'grew ' + f1(x) + '%' : 'fell ' + f1(-x) + '%';
const kidPay = r => { const x = Math.max(1, Math.min(99, r)), i = Math.min(98, Math.floor(x)); return Math.round((SIM.kid[i] + (SIM.kid[i + 1] - SIM.kid[i]) * (x - i)) / 100) * 100; };   // rank to dollars
const jobsWords = k => k >= 1000 ? f1(k / 1000) + ' million' : num(k * 1000);
function tell(l, c, F) {          // one line in plain words: a gain, a loss or about the same
  const a = c.ra, b = c.rb, us = c.ctx === 'us', nm = f => us ? [a[f + 'N'], b[f + 'N']] : [a.N[f], b.N[f]]; let d, p, st, x, y, An, Bn;
  switch (l.key) {
  case 'housing': {
    if (a.hN === b.hN && a.payB === b.payB) return noChange(a.hN); const own = state.home === 'own'; p = b.hc / a.hc - 1; st = Math.abs(p) < 0.05 ? 'same' : p < 0 ? 'gain' : 'lose';
    const whose = c.fresh && b.payB !== a.payB ? 'a typical local salary of about ' + usd(Math.round(b.payB / 1000) * 1000) : 'your pay', src = 'Census medians, 2020 to 2024, in ' + b.hN + ' and ' + a.hN + '.';
    return own ? { status: st, big: st === 'same' ? 'A home is about as affordable.' : 'A typical home costs ' + f1(b.hc) + ' years of your pay, ' + (p < 0 ? 'down' : 'up') + ' from ' + f1(a.hc) + '.', fun: 'A typical home is ' + usd(b.home) + ', against ' + usd(a.home) + '.',
      small: (c.fresh && b.payB !== a.payB ? 'There we count ' + whose + '. ' : '') + src }
      : { status: st, big: st === 'same' ? 'Rent is about as affordable.' : 'Rent would take ' + Math.round(b.hc * 100) + '% of your pay, ' + (p < 0 ? 'down' : 'up') + ' from ' + Math.round(a.hc * 100) + '%.', fun: 'Typical rent is ' + usd(b.rent) + ' a month, against ' + usd(a.rent) + '. The usual rule is to stay under 30%.',
        small: (c.fresh && b.payB !== a.payB ? 'There we count ' + whose + '. ' : '') + src }; }
  case 'childcare':
    [An, Bn] = nm('cc'); if (An === Bn) return noChange(An); x = a.cc; y = b.cc; d = y - x; st = Math.abs(d) < 2 ? 'same' : d < 0 ? 'gain' : 'lose';
    return { status: st, big: st === 'same' ? 'Childcare costs about the same share of income.' : 'Childcare for two takes ' + Math.round(y) + '% of a typical income, ' + (d < 0 ? 'down' : 'up') + ' from ' + Math.round(x) + '%.', fun: '',
      small: 'The cost of care for two children against the median household income, County Health Rankings 2025. ' + Bn + ' and ' + An + '.' };
  case 'opp':
    if (us) {
      [An, Bn] = nm('opp'); if (An === Bn) return noChange(An); d = l.pb - l.pa; st = Math.abs(d) < 8 ? 'same' : d > 0 ? 'gain' : 'lose'; const up = d > 0, C = [];
      if (a.mjobs && b.mjobs) { const r = b.mjobs / a.mjobs; if ((r > 1) === up) C.push([Math.abs(Math.log(r)) / Math.log(2), r >= 2 ? 'A job market ' + f1(r) + ' times as big.' : r > 1 ? 'A job market ' + pc(r - 1) + ' bigger.' : 'A job market ' + pc(1 - r) + ' smaller.']); }
      if (a.ba != null && b.ba != null && (b.ba > a.ba) === up) C.push([Math.abs(b.ba - a.ba) / 8, Math.round(b.ba) + '% of adults have a college degree, ' + (up ? 'up' : 'down') + ' from ' + Math.round(a.ba) + '%.']);
      if (a.cinc && b.cinc && (b.cinc > a.cinc) === up) C.push([Math.abs(b.cinc / a.cinc - 1) / 0.15, 'The typical household earns ' + pc(b.cinc / a.cinc - 1) + (up ? ' more.' : ' less.')]);
      if (a.jobg != null && b.jobg != null && (b.jobg > a.jobg) === up) C.push([Math.abs(b.jobg - a.jobg) / 5, 'Jobs ' + grew(b.jobg) + ' in five years. In ' + An + ' they ' + grew(a.jobg) + '.']);
      C.sort((p1, p2) => p2[0] - p1[0]);
      return { status: st, big: st === 'same' ? 'Opportunity is about the same.' : C.length ? C[0][1] : (up ? 'More opportunity.' : 'Less opportunity.'), fun: st !== 'same' && C[1] ? C[1][1] : rank(l.pb, 'more opportunity', 'less opportunity', true, st),
        small: 'Opportunity blends what jobs pay, college degrees, the size of the job market and five year job growth. ' + (b.mjobs && a.mjobs ? 'Jobs in the area: ' + jobsWords(b.mjobs) + ' and ' + jobsWords(a.mjobs) + '. ' : '') + Bn + ' and ' + An + '.' };
    }
    if (a.gdp == null || b.gdp == null) return { status: 'same', big: 'Opportunity is about the same.', fun: '', small: '' };
    [An, Bn] = nm('gdp'); if (An === Bn) return noChange(An); p = b.gdp / a.gdp - 1; d = l.pb - l.pa; st = Math.abs(d) < 6 ? 'same' : d > 0 ? 'gain' : 'lose';
    return { status: st, big: Math.abs(p) < 0.05 ? 'The economy is about as rich per person.' : p >= 1 ? 'The economy is ' + times(p) + ' as rich per person.' : 'The economy is ' + pc(p) + (p > 0 ? ' richer' : ' poorer') + ' per person.',
      fun: a.gdpg != null && b.gdpg != null ? 'Over ten years it ' + grew(b.gdpg) + ' a year per person. At home it ' + grew(a.gdpg) + '.' : '', small: 'The size of the economy per person at local prices: about ' + usd(Math.round(b.gdp / 100) * 100) + ' in ' + Bn + ', ' + usd(Math.round(a.gdp / 100) * 100) + ' in ' + An + '. World Bank numbers for the country, scaled by local income where we have it.' };
  case 'kids':
    [An, Bn] = nm('kfr'); if (An === Bn) return noChange(An); x = a.kfr; y = b.kfr; d = y - x; st = Math.abs(d) < 1.5 ? 'same' : d > 0 ? 'gain' : 'lose';
    return { status: st, big: st === 'same' ? 'Kids from modest homes go about as far.' : 'Kids from modest homes go ' + (d > 0 ? 'further' : 'less far') + ' here.', fun: 'As adults their households earn about ' + usd(kidPay(y)) + ' a year, against ' + usd(kidPay(x)) + ', in 2015 dollars.',
      small: 'Household income in their mid thirties for children who grew up there with parents at the 25th percentile of income. Opportunity Atlas, children born 1978 to 1983. ' + Bn + ' and ' + An + '.' };
  case 'risk': {
    [An, Bn] = nm('eal'); if (An === Bn) return noChange(An); x = a.eal; y = b.eal; p = y / Math.max(1, x) - 1; st = Math.abs(p) < 0.2 || Math.abs(y - x) < 25 ? 'same' : p < 0 ? 'gain' : 'lose';
    const hz = v => v == null ? '' : SIM.hazards[v], ha = hz(a.haz), hb = hz(b.haz), rt = v => v == null ? '' : SIM.ratings[v];
    return { status: st, big: st === 'same' ? 'Natural disasters cost about the same.' : p >= 1 ? 'Natural disasters cost ' + times(p) + ' as much.' : 'Natural disasters cost ' + pc(p) + (p < 0 ? ' less.' : ' more.'),
      fun: hb && ha ? (hb === ha ? 'The biggest risk in both: ' + hb + '.' : 'The biggest risk there: ' + hb + '. At home: ' + ha + '.') : '',
      small: 'Expected loss a year per person from natural hazards: ' + usd(y) + ' in ' + Bn + ', ' + usd(x) + ' in ' + An + (rt(a.ratn) && rt(b.ratn) ? '. FEMA rates them ' + rt(b.ratn) + ' and ' + rt(a.ratn) : '') + '. FEMA National Risk Index, December 2025.' }; }
  case 'safety':
    [An, Bn] = nm('hom'); if (An === Bn) return noChange(An); x = a.hom; y = b.hom; p = x > 0 ? y / x - 1 : 9; st = Math.abs(y - x) < 0.5 || (x > 0 && Math.abs(p) < 0.15) ? 'same' : y < x ? 'gain' : 'lose';
    return { status: st, big: st === 'same' ? 'The homicide rate is about the same.' : !(x > 0) ? 'The homicide rate goes from about zero to ' + f1(y) + ' per 100,000.' : p >= 1 ? 'The homicide rate is ' + times(p) + ' as high.' : 'The homicide rate is ' + pc(p) + (p < 0 ? ' lower.' : ' higher.'), fun: rank(l.pb, 'safer', 'less safe', us, st),
      small: f1(y) + ' homicides a year per 100,000 people in ' + Bn + ', ' + f1(x) + ' in ' + An + '.' };
  case 'jobs':
    [An, Bn] = nm(us ? 'unemp' : 'un'); if (An === Bn) return noChange(An); x = us ? a.unemp : a.un; y = us ? b.unemp : b.un; d = y - x; st = Math.abs(d) < 0.4 ? 'same' : d < 0 ? 'gain' : 'lose';
    return { status: st, big: st === 'same' ? 'Unemployment is about the same.' : 'Unemployment is ' + f1(y) + '%, ' + (d < 0 ? 'down' : 'up') + ' from ' + f1(x) + '%.',
      fun: st !== 'same' && x >= 1 && y >= 1 ? 'About 1 in ' + Math.round(100 / y) + ' workers is looking for a job, against 1 in ' + Math.round(100 / x) + '.' : '', small: f1(y) + '% in ' + Bn + ', ' + f1(x) + '% in ' + An + '.' };
  case 'care':
    [An, Bn] = nm(us ? 'pcp' : 'md'); if (An === Bn) return noChange(An); x = us ? a.pcp : a.md; y = us ? b.pcp : b.md; p = x > 0 ? y / x - 1 : y > 0 ? 9 : 0; st = Math.abs(p) < 0.10 ? 'same' : p > 0 ? 'gain' : 'lose';
    return { status: st, big: st === 'same' ? 'About as many doctors per person.' : !(x > 0) ? 'Doctors where there are almost none today.' : p >= 1 ? times(p) + ' as many doctors per person.' : pc(p) + (p > 0 ? ' more' : ' fewer') + (us ? ' family doctors' : ' doctors') + ' per person.',
      fun: rank(l.pb, 'more doctors per person', 'fewer doctors per person', us, st), small: us ? Math.round(y) + ' primary care doctors per 100,000 people in ' + Bn + ', ' + Math.round(x) + ' in ' + An + '.' : f1(y) + ' doctors per 1,000 people in ' + Bn + ', ' + f1(x) + ' in ' + An + '.' };
  case 'schools':
    if (us) { [An, Bn] = nm('sch'); if (An === Bn) return noChange(An); d = b.sch - a.sch; st = Math.abs(d) < 0.2 ? 'same' : d > 0 ? 'gain' : 'lose';
      return { status: st, big: st === 'same' ? 'Schools are about the same.' : 'Third graders test ' + f1(Math.abs(d) / 2) + ' of a grade ' + (d > 0 ? 'ahead.' : 'behind.'), fun: rank(l.pb, 'better test scores', 'lower test scores', true, st),
        small: 'Third grade reading and math, in grade levels: ' + f1(b.read) + ' and ' + f1(b.math) + ' in ' + Bn + ', ' + f1(a.read) + ' and ' + f1(a.math) + ' in ' + An + '. 3.0 is on track.' }; }
    [An, Bn] = nm('sch'); if (An === Bn) return noChange(An); d = b.sch - a.sch; st = Math.abs(d) < 6 ? 'same' : d > 0 ? 'gain' : 'lose';
    return { status: st, big: st === 'same' ? 'Schools are about the same.' : 'Schools score ' + Math.round(Math.abs(d)) + ' points ' + (d > 0 ? 'higher.' : 'lower.'), fun: rank(l.pb, 'better schools', 'weaker schools', false, st),
      small: 'World Bank education score ' + Math.round(b.sch) + ' in ' + Bn + ', ' + Math.round(a.sch) + ' in ' + An + ', out of 188.' };
  case 'weather': {
    const wa = a.w, wb = b.w, dS = wb.sun - wa.sun, dT = wb.temp - wa.temp, dd = F ? dT * 1.8 : dT, U = F ? '°F' : '°C', show = t => deg(Math.round(F ? t * 1.8 + 32 : t)), dz = (l.vb - l.va) / c.Y.weather.sd, ideal = state.ideal;
    if (wa.sunAt === wb.sunAt && wa.tempAt === wb.tempAt) return { status: 'same', big: 'The weather is the same.', small: 'Both are measured in ' + wb.sunAt + '.', fun: '' };
    st = dz > 0.35 ? 'gain' : dz < -0.35 ? 'lose' : 'same';
    const sunT = Math.abs(dS) >= 100 ? (dS > 0 ? 'You gain ' : 'You lose ') + num(Math.abs(dS)) + ' hours of sunshine a year.' : '', tmpT = Math.abs(dd) >= 2 ? 'It runs ' + Math.round(Math.abs(dd)) + U + (dT > 0 ? ' warmer' : ' cooler') + ' on average.' : '';
    const sunGood = dS > 0, tmpGood = Math.abs(wb.temp - ideal) < Math.abs(wa.temp - ideal), want = st === 'gain', mins = Math.abs(dS) / 365 * 60, day = 'That is ' + (mins >= 90 ? f1(mins / 60) + ' hours' : Math.round(mins) + ' minutes') + ' a day.';
    let big, other;
    if (st === 'same') { big = sunT && tmpT ? sunT : 'The weather is about the same.'; other = sunT && tmpT ? tmpT : ''; }
    else { big = sunT && sunGood === want ? sunT : tmpT && tmpGood === want ? tmpT : sunT || tmpT || (want ? 'The weather suits you a little better.' : 'The weather suits you a little less.'); other = big === sunT ? tmpT : big === tmpT ? sunT : ''; }
    const join = other ? ((big === sunT ? sunGood : tmpGood) === (other === sunT ? sunGood : tmpGood) ? 'And ' : 'But ') + lower(other) : '';
    return { status: st, big, fun: ((big === sunT ? day + ' ' : '') + join).trim(), small: num(wb.sun) + ' hours of sunshine a year in ' + wb.sunAt + ', ' + num(wa.sun) + ' in ' + wa.sunAt + '. Average ' + show(wb.temp) + U + ' and ' + show(wa.temp) + U + '. You picked ' + show(ideal) + U + '.' }; }
  case 'health':
    [An, Bn] = nm('le'); if (An === Bn) return noChange(An); x = a.le; y = b.le; d = y - x; st = Math.abs(d) < 0.5 ? 'same' : d > 0 ? 'gain' : 'lose';
    return { status: st, big: st === 'same' ? 'People live about as long.' : 'People there live ' + f1(Math.abs(d)) + ' years ' + (d > 0 ? 'longer.' : 'less.'), fun: rank(l.pb, 'longer lives', 'shorter lives', us, st), small: 'Life expectancy ' + f1(y) + ' in ' + Bn + ', ' + f1(x) + ' in ' + An + '.' };
  case 'parks':
    [An, Bn] = nm('parks'); if (An === Bn) return noChange(An); x = a.parks; y = b.parks; d = y - x; st = Math.abs(d) < 3 ? 'same' : d > 0 ? 'gain' : 'lose';
    return { status: st, big: st === 'same' ? 'About as many people live near a park.' : Math.round(y) + '% live near a park, ' + (d > 0 ? 'up' : 'down') + ' from ' + Math.round(x) + '%.', fun: 'Near means within half a mile of home.',
      small: 'People within half a mile of a park: ' + Math.round(y) + '% in ' + Bn + ', ' + Math.round(x) + '% in ' + An + '.' };
  case 'air':
    [An, Bn] = nm('pm'); if (An === Bn) return noChange(An); x = a.pm; y = b.pm; p = y / x - 1; st = Math.abs(p) < 0.10 ? 'same' : p < 0 ? 'gain' : 'lose';
    return { status: st, big: st === 'same' ? 'The air is about the same.' : p >= 1 ? 'The air has ' + times(p) + ' the fine particles.' : 'The air has ' + pc(p) + (p < 0 ? ' fewer' : ' more') + ' fine particles.', fun: rank(l.pb, 'cleaner air', 'dirtier air', us, st),
      small: f1(y) + ' micrograms per cubic meter in ' + Bn + ', ' + f1(x) + ' in ' + An + '. The World Health Organization guideline is 5.' };
  case 'mood':
    if (us) { [An, Bn] = nm('distress'); if (An === Bn) return noChange(An); x = a.distress; y = b.distress; d = y - x; st = Math.abs(d) < 1 ? 'same' : d < 0 ? 'gain' : 'lose';
      return { status: st, big: st === 'same' ? 'About as many people are struggling.' : (d < 0 ? 'Fewer' : 'More') + ' people are struggling.', fun: f1(y) + '% have frequent mental distress, against ' + f1(x) + '%.',
        small: 'Adults with poor mental health on 14 or more days a month: ' + f1(y) + '% in ' + Bn + ', ' + f1(x) + '% in ' + An + '.' }; }
    [An, Bn] = nm('hap'); if (An === Bn) return noChange(An); x = a.hap; y = b.hap; d = y - x; st = Math.abs(d) < 0.2 ? 'same' : d > 0 ? 'gain' : 'lose';
    return { status: st, big: st === 'same' ? 'People rate their lives about the same.' : 'People there rate their lives ' + (d > 0 ? 'higher.' : 'lower.'), fun: f1(y) + ' out of 10, against ' + f1(x) + '.',
      small: 'Life evaluation from 0 to 10, World Happiness Report: ' + y.toFixed(2) + ' in ' + Bn + ', ' + x.toFixed(2) + ' in ' + An + '.' };
  case 'commute':
    [An, Bn] = nm('mins'); if (An === Bn) return noChange(An); x = a.mins; y = b.mins; d = y - x; st = Math.abs(d) < 2 ? 'same' : d < 0 ? 'gain' : 'lose';
    return { status: st, big: st === 'same' ? 'Commutes are about the same.' : 'The average commute is ' + Math.round(y) + ' minutes, ' + (d < 0 ? 'down' : 'up') + ' from ' + Math.round(x) + '.', fun: st === 'same' ? '' : 'That is about ' + Math.round(Math.abs(d) * 2 * 230 / 60) + ' hours a year ' + (d < 0 ? 'back.' : 'gone.'),
      small: 'The average one way trip to work for people who do not work from home, Census 2020 to 2024. ' + Bn + ' and ' + An + '.' };
  case 'walk': {
    [An, Bn] = nm('walk'); if (An === Bn) return noChange(An); x = a.walk; y = b.walk; d = y - x; st = Math.abs(d) < 1.5 ? 'same' : d > 0 ? 'gain' : 'lose'; const sh = v => v < 10 ? f1(v) : String(Math.round(v));
    return { status: st, big: st === 'same' ? 'About as many people get around without a car.' : sh(y) + '% get to work without a car, ' + (d > 0 ? 'up' : 'down') + ' from ' + sh(x) + '%.', fun: 'On foot, by bike or by transit.', small: 'Census 2020 to 2024, workers who do not work from home. ' + Bn + ' and ' + An + '.' }; }
  case 'fun':
    [An, Bn] = nm('fun'); if (An === Bn) return noChange(An); x = a.fun; y = b.fun; p = x > 0 ? y / x - 1 : y > 0 ? 9 : 0; st = Math.abs(p) < 0.10 ? 'same' : p > 0 ? 'gain' : 'lose';
    return { status: st, big: st === 'same' ? 'About as many places to eat, drink and play.' : !(x > 0) ? 'Places to eat, drink and play where there are almost none today.' : p >= 1 ? times(p) + ' as many places to eat, drink and play per person.' : pc(p) + (p > 0 ? ' more' : ' fewer') + ' places to eat, drink and play per person.', fun: Math.round(y) + ' restaurants, bars and venues per 10,000 people, against ' + Math.round(x) + '.',
      small: 'Restaurants, bars, arts, sports and recreation businesses, Census County Business Patterns 2023. ' + Bn + ' and ' + An + '.' };
  case 'people': {
    const pm = peopleNow(), tr = trip(l.mi, F);
    if (pm === 'both') return { status: 'same', big: 'Your people are in both places.', fun: '', small: '' };
    if (Math.abs(l.pb - l.pa) < 10) return { status: 'same', big: 'Your people stay close.', fun: 'The two are ' + tr.d + ' apart, ' + tr.t + '.', small: '' };
    return pm === 'here' ? { status: 'lose', big: 'You would live ' + tr.d + ' from your people.', fun: 'That is ' + tr.t + '.', small: 'Time face to face falls off fast with distance: sharply past 5 miles, and again past 50 and 100 (Mok and Wellman).' }
      : { status: 'gain', big: 'You would live near your people again.', fun: 'Today they are ' + tr.d + ' away, ' + tr.t + '.', small: 'Close relationships are the best predictor of a long and happy life in the Harvard Study of Adult Development.' }; }
  case 'community': {
    [An, Bn] = nm('comm'); if (An === Bn) return noChange(An); d = l.pb - l.pa; st = Math.abs(d) < 8 ? 'same' : d > 0 ? 'gain' : 'lose'; const up = d > 0, lon = a.lone != null && b.lone != null && Math.abs(b.lone - a.lone) >= 2 && (b.lone < a.lone) === up, pa2 = a.assoc && b.assoc ? b.assoc / a.assoc - 1 : 0;
    return { status: st, big: st === 'same' ? 'About as connected.' : lon ? (up ? 'Fewer' : 'More') + ' people say they feel lonely.' : Math.abs(pa2) >= 0.1 ? pc(pa2) + (pa2 > 0 ? ' more' : ' fewer') + ' clubs and groups per person.' : (up ? 'A more connected place.' : 'A less connected place.'),
      fun: lon ? f1(b.lone) + '% against ' + f1(a.lone) + '%.' : '', small: 'Membership groups per 10,000 people, from sports leagues to churches: ' + f1(b.assoc) + ' and ' + f1(a.assoc) + (a.lone != null && b.lone != null ? '. Adults who feel lonely: ' + f1(b.lone) + '% and ' + f1(a.lone) + '%' : '') + '. ' + Bn + ' and ' + An + '.' }; }
  default:
    [An, Bn] = nm('div'); if (An === Bn) return noChange(An); x = a.div; y = b.div; d = y - x; st = Math.abs(d) < 4 ? 'same' : d > 0 ? 'gain' : 'lose';
    return { status: st, big: st === 'same' ? 'About as diverse.' : (d > 0 ? 'More' : 'Less') + ' diverse.', fun: 'Two neighbors picked at random come from different backgrounds ' + Math.round(y) + '% of the time, against ' + Math.round(x) + '%.',
      small: 'Census 2020 to 2024, race and Hispanic origin. ' + Bn + ' and ' + An + '.' };
  }
}
function told(c, F, m) { return c.lines.map(l => l.none ? l : Object.assign(l, l.key === 'money' ? { status: m ? m.status : 'same', big: m ? m.big + '.' : 'No price numbers yet.' } : tell(l, c, F))); }
const sizeOf = l => (l.w || 0) * Math.abs((l.pb || 0) - (l.pa || 0));

// ---------- advice ----------
const NEXT = { money: 'Price a real home and a real paycheck there before you sign anything.', housing: 'Get a real quote for the home you would want.', childcare: 'Call two daycares there and ask about price and the wait.', opp: 'Ask three people in your field there what the work is really like.',
  jobs: 'Line up the job first, then the move.', kids: 'Look at the neighborhood, not just the county. Within a city it varies block by block.', schools: 'Look up the actual school district, not just the county.', safety: 'Walk the streets you would live on, at night, before you commit.',
  risk: 'Get a home insurance quote before you fall for a house.', care: 'Check that the doctors near you take your insurance.', health: 'Find the nearest good hospital before you go.', air: 'Check the air in fire season, not just on a good day.',
  mood: 'Talk to people who moved there and ask how it feels a year in.', weather: 'Spend a week there in the worst month of the year first.', parks: 'Find the park or trail you would actually use.', commute: 'Drive the commute at rush hour once.',
  walk: 'Try a normal day there without a car.', fun: 'Spend a weekend there doing what you would do on a normal one.', people: 'Count the trips home, and their price, before you decide.', community: 'Find one group to join before you arrive.', diversity: 'Spend time in the neighborhood itself. It can differ a lot from the county.' };
function advise(c, lines, A, B) {
  const nA = the(nameOf(A)), nB = the(nameOf(B)), move = c.lead >= c.need, got = lines.filter(l => !l.none && l.w > 0), by = k => got.find(l => l.key === k), picks = state.pri.filter(k => by(k)), out = [], notes = [];
  const say = l => lower(l.big).replace(/\.$/, ''), L = k => LABEL[k].toLowerCase(), basis = picks.length ? 'On what you said matters, ' : 'On what the research says matters, ';
  if (!picks.length) out.push('You did not pick what matters most, so this follows the research: what people say matters, why they actually move, and what makes life better afterward. Pick yours, in order, to make it yours.');
  else { const l = by(picks[0]); out.push('You put ' + L(l.key) + ' first, and ' + (l.status === 'gain' ? nB + ' wins it: ' + say(l) + '.' : l.status === 'lose' ? nB + ' loses it: ' + say(l) + '.' : 'on that the two are about even.')); }
  const big = st => got.filter(l => l.status === st && l.key !== picks[0]).sort((p, q) => sizeOf(q) - sizeOf(p))[0], gainL = big('gain'), loseL = big('lose'), against = move ? loseL : gainL;
  if (move) { if (loseL) out.push('The price is ' + L(loseL.key) + ': ' + say(loseL) + '.'); }
  else if (gainL || loseL) out.push((gainL ? 'The best case for ' + nB + ' is ' + L(gainL.key) + ': ' + say(gainL) + '. ' : '') + (loseL ? 'What you would give up is ' + L(loseL.key) + ': ' + say(loseL) + '.' : ''));
  // what the research says people get wrong
  const wl = by('weather'), cm = by('commute'), pp = by('people'), kd = by('kids');
  if (state.people === 'unset') notes.push('You did not say where your family and close friends are. For most people that is the heaviest line of all. Add it and run this again.');
  if (pp && pp.status === 'lose' && move) notes.push('You would be leaving your people. In the Harvard study that has followed lives since 1938, close relationships predict a long and happy life better than money or fame. Price the trips home into this.');
  if (wl && (state.pri[0] === 'weather' || (wl.status === 'gain' && move))) notes.push('Be careful with weather. In a well known study, students in California and in the Midwest both expected Californians to be happier, and the two groups turned out equally satisfied with life. People overrate what is easy to picture.');
  if (cm && cm.status === 'lose' && move) notes.push('Do not wave off the commute. In 19 years of German data, people with longer commutes were less satisfied with life, and neither pay nor housing made up for it.');
  if (kd && kd.status !== 'same' && state.kids === 'yes') notes.push('For your kids the place itself matters. Children whose families move to a better area do better as adults, by about 4% of the gap for every year they grow up there.');
  notes.slice(0, 2).forEach(n => out.push(n));
  const step = NEXT[picks[0] || (against && against.key) || 'money'];
  out.push(move ? basis + nB + ' comes out ahead by ' + c.lead + ' points. ' + step
    : c.lead * 2 >= c.need ? Cap(nB) + ' is ahead by ' + c.lead + ', and a move needs ' + c.need + '. Go see it before you choose. ' + step
    : c.lead > 0 ? 'It is close, and close is not enough to pay for a move. Go see it before you choose. ' + step
    : c.lead > -BAR / 2 ? 'It is close, and ' + nA + ' holds its own. Fix what bothers you at home before you pay to move.' : basis + nA + ' wins clearly. Fix what bothers you at home before you pay to move.');
  if (move && cross) out.push('Check visas and the right to work before anything else.' + (c.ra.lang && c.rb.lang && c.ra.lang.length && c.rb.lang.length && !c.ra.lang.some(x => c.rb.lang.includes(x)) ? ' And plan for the language: the two countries do not share an official one.' : ''));
  return out.map(s => '<p>' + esc(s) + '</p>').join('');
}
function weightsHTML(w) {
  const picks = state.pri.filter(k => w[k] != null), rest = Object.keys(w).filter(k => !picks.includes(k) && w[k] > 0).sort((p, q) => w[q] - w[p]), P = x => Math.round(x * 100) + '%', sum = ks => ks.reduce((s, k) => s + w[k], 0);
  const top = picks.length ? picks.slice(0, 8) : rest.slice(0, 5), tail = picks.length ? picks.slice(8).concat(rest) : rest.slice(5);
  return top.map((k, i) => '<li>' + (picks.length ? '<i>' + (i + 1) + '</i>' : '') + esc(LABEL[k]) + ' <b>' + P(w[k]) + '</b></li>').join('') + (tail.length ? '<li>Everything else <b>' + P(sum(tail)) + '</b></li>' : '');
}
function sureHTML(c, s, nA, nB) {
  const word = s.share >= 0.9 ? 'Solid.' : s.share >= 0.7 ? 'Likely.' : 'Shaky.', v = s.move ? 'Move' : 'Stay';
  return '<p class="sure-h"><b class="disp">' + word + '</b> We moved every weight up and down 600 times. ' + v + ' held ' + Math.round(s.share * 100) + '% of the time.</p>' +
    '<p class="lens-h">' + (state.pri.some(k => c.avail.includes(k)) ? 'The research alone, without your picks:' : 'By each kind of evidence alone:') + '</p><ul class="lens">' + s.lens.map(x => '<li><span>' + esc(x.name) + '<em>' + esc(nB) + ' ' + x.B + ', ' + esc(nA) + ' ' + x.A + '</em></span><b class="' + (x.move ? 'mv' : '') + '">' + (x.move ? 'Move' : 'Stay') + '</b></li>').join('') + '</ul>' +
    '<p class="flip">' + (!s.flip ? '<b>What would flip it:</b> no single line does it on its own.' : s.flip.m > 6 ? '<b>What would flip it:</b> nothing realistic. ' + esc(LABEL[s.flip.key]) + ' would have to count ' + Math.round(s.flip.m) + ' times as much as it does now.'
      : '<b>What would flip it:</b> ' + esc(LABEL[s.flip.key].toLowerCase()) + ' counting ' + f1(s.flip.m) + ' times as much as it does now.') + '</p>';
}

// ---------- the prints: each place as a torn halftone print ----------
function pinXY(e, la, lo) { const l = ((lo + e[4] + 540) % 360) - 180; return [e[2] + e[1] * rad(l), e[3] - e[1] * Math.log(Math.tan(Math.PI / 4 + rad(la) / 2))]; }
function torn(seed) {             // a torn edge, the same for the same place every time
  let s = seed % 2147483646 + 1; const r = () => (s = s * 16807 % 2147483647) / 2147483647, top = [], bot = [];
  for (let i = 0; i <= 20; i++) { top.push(i * 5 + '% ' + (r() * 2.4).toFixed(2) + '%'); bot.push((100 - i * 5) + '% ' + (100 - r() * 2.4).toFixed(2) + '%'); }
  return 'polygon(' + top.concat(bot).join(',') + ')';
}
function printCard(p, kind, tag, score, word) {
  const st = stOf(p), co = coOf(p), e = st ? SHAPES.s[st] : co ? SHAPES.c[co] : null, unit = st ? ST[st].name : co ? CO[co].n : nameOf(p); let pin = '', art;
  if (e) {
    if (p.t === 'p') { const xy = pinXY(e, p.la, p.lo); if (xy[0] > 3 && xy[0] < 97 && xy[1] > 3 && xy[1] < 97) pin = '<circle class="pin" cx="' + xy[0].toFixed(1) + '" cy="' + xy[1].toFixed(1) + '" r="3.4"/>'; }
    art = '<svg class="pr-art" viewBox="0 0 100 100" role="img" aria-label="Outline of ' + esc(unit) + '"><path d="' + e[0] + '"/>' + pin + '</svg>';
  } else art = '<svg class="pr-art" viewBox="0 0 100 100" aria-hidden="true"><circle class="pin" cx="50" cy="50" r="6"/></svg>';
  const rg = p.t === 'p' && !st && REG ? (REG[p.r2] || REG[p.r3] || [''])[0] : '', sub = p.t === 'p' ? (st && US ? usPlace(p).area : rg && rg !== p.n ? rg + ', ' + homeOf(p) : homeOf(p)) : p.t === 's' ? 'United States' : '';
  const lw = Math.max.apply(null, nameOf(p).split(/[\s-]+/).map(w => w.length)), k = lw > 10 ? (10 / lw).toFixed(2) : '1';   // a long word gets smaller type instead of a break
  return '<figure class="pr pr-' + kind + '" style="clip-path:' + torn(seedOf(p.id)) + '">' + (tag ? '<span class="pr-tag">' + esc(tag) + '</span>' : '') + (word ? '<span class="pr-word"><span class="bar">' + esc(word) + '</span></span>' : '') + art +
    '<figcaption><b style="--k:' + k + '">' + esc(nameOf(p)) + '</b><span class="pr-foot"><small>' + esc(sub || (p.t === 'c' ? 'Country' : '')) + '</small>' + (score != null ? '<span class="pr-score" aria-label="Score ' + score + ' out of 100"><span class="bar">' + score + '</span></span>' : '') + '</span></figcaption></figure>';
}

// ---------- the answer screens ----------
let share = '', jobCtx = 'us';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let typing = 0;
function typeWord(el, word) {     // the verdict types itself into the bar
  clearInterval(typing); if (calm() || el.dataset.w === word) { el.textContent = word; el.dataset.w = word; return; }
  el.dataset.w = word; el.textContent = ''; let i = 0; typing = setInterval(() => { el.textContent = word.slice(0, ++i); if (i >= word.length) clearInterval(typing); }, 110);
}
function factCard(l) {
  const lo = Math.max(3, Math.min(97, Math.min(l.pa, l.pb))), hi = Math.max(3, Math.min(97, Math.max(l.pa, l.pb))), x = v => Math.max(3, Math.min(97, v)).toFixed(1);
  return '<article class="fact ' + l.status + '"><span class="lbl"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-' + l.key + '"/></svg>' + LABEL[l.key] + '</span><b>' + esc(l.big) + '</b>' + (l.fun ? '<p class="fun">' + esc(l.fun) + '</p>' : '') +
    '<div class="track" aria-hidden="true"><i class="lnk" style="left:' + lo.toFixed(1) + '%;width:' + (hi - lo).toFixed(1) + '%"></i><i class="dot" style="left:' + x(l.pa) + '%"></i><i class="dot dot-b" style="left:' + x(l.pb) + '%"></i></div>' + (l.small ? '<p>' + esc(l.small) + '</p>' : '') + '</article>';
}
const needWhy = c => { const x = []; if (state.home === 'own') x.push('2 because you own'); if (state.kids === 'yes') x.push('2 for moving kids'); if (cross) x.push('3 for crossing a border'); return 'A move needs a lead of ' + c.need + (x.length ? ': ' + BAR + ', plus ' + list(x) + '.' : '.'); };
function drawCompare() {
  const A = state.from, B = state.to, ctx = ctxOf(A, B); cross = coOf(A) !== coOf(B); const F = inUS(A), c = compare(A, B, ctx), m = moneyTell(c), lines = told(c, F, m), nA = nameOf(A), nB = nameOf(B), move = c.lead >= c.need; jobCtx = ctx;
  $('fan').innerHTML = printCard(A, 'from', 'You are here', c.scoreA, move ? '' : 'Stay') + printCard(B, 'to', 'Thinking of', c.scoreB, move ? 'Move' : '');
  $('v-route').textContent = nA + ' to ' + the(nB); typeWord($('v-word'), move ? 'Move.' : 'Stay.');
  const basis = state.pri.length ? 'on what you said matters' : 'on what the research says matters';
  $('v-why').innerHTML = (move ? '<b>You gain more than you lose.</b> ' : c.lead * 2 >= c.need ? '<b>Better, but not by enough to pay for a move.</b> ' : c.lead > 0 ? '<b>Close, and close is not worth a move.</b> ' : c.lead === 0 ? '<b>A tie, and a tie is a stay.</b> ' : c.lead > -BAR / 2 ? '<b>Close, but not better.</b> ' : '<b>You lose more than you gain.</b> ') +
    esc(Cap(the(nB))) + ' scores ' + c.scoreB + ' and ' + esc(the(nA)) + ' ' + c.scoreA + ', out of 100, ' + basis + '. ' + needWhy(c);
  const mi = milesBetween(A, B), tr = mi != null && mi >= 1 ? trip(mi, F) : null, sameN = lines.filter(l => !l.none && l.w > 0 && l.status === 'same').length, la = c.ra.lang || [], lb = c.rb.lang || [], cm = [];
  if (tr) cm.push(Cap(tr.d) + ' apart, ' + tr.t);
  cm.push(stOf(A) && stOf(A) === stOf(B) ? 'Same state, same state taxes' : !cross ? 'Same country' : 'Across a border');
  if (cross && la.length && lb.length) cm.push(la.some(x => lb.includes(x)) ? 'Same language' : 'A different language');
  if (sameN) cm.push(sameN + (sameN === 1 ? ' line' : ' lines') + ' about the same');
  $('common').innerHTML = cm.map(x => '<li>' + esc(x) + '</li>').join('');
  if (m) { $('b-num').textContent = m.big; $('b-say').textContent = m.say; $('b-cap').textContent = m.cap; $('buys').classList.toggle('up', m.status === 'gain'); }
  else { $('b-num').textContent = 'No price numbers yet'; $('b-say').textContent = 'We are missing prices or incomes for one of the two places.'; $('b-cap').textContent = ''; $('buys').classList.remove('up'); }
  const s = sure(c, tok(A) + tok(B) + state.pay + state.pri.join(''));
  $('sure').innerHTML = sureHTML(c, s, nA, nB); $('advice').innerHTML = advise(c, lines, A, B); $('weights').innerHTML = weightsHTML(c.w);
  const counted = l => !l.none && l.key !== 'money' && l.w > 0, by = st => lines.filter(l => counted(l) && l.status === st).sort((p, q) => sizeOf(q) - sizeOf(p)), gain = by('gain'), lose = by('lose'), same = by('same');
  const none = lines.filter(l => l.none && !(l.key === 'people')).map(l => LABEL[l.key].toLowerCase()), off = lines.filter(l => !l.none && l.key !== 'money' && !(l.w > 0)).map(l => LABEL[l.key].toLowerCase());
  $('facts').innerHTML = '<p class="key"><b><i class="dot"></i>' + esc(nA) + '</b><b><i class="dot dot-b"></i>' + esc(nB) + '</b><span>Each line shows where the two sit ' + (ctx === 'us' ? 'among all Americans, from the worst place to live on that line to the best.' : 'among the countries of the world, from worst to best.') + ' Further right is better.</span></p>' +
    (gain.length ? '<h3 class="grp disp">You gain</h3><div class="grid">' + gain.map(factCard).join('') + '</div>' : '') + (lose.length ? '<h3 class="grp disp">You lose</h3><div class="grid">' + lose.map(factCard).join('') + '</div>' : '') +
    (same.length ? '<h3 class="grp disp">What they have in common</h3><div class="same-list">' + same.filter(l => !l.nc).map(l => '<div><span class="lbl">' + LABEL[l.key] + '</span><b>' + esc(l.big) + '</b></div>').join('') +
      [...new Set(same.filter(l => l.nc).map(l => l.nc))].map(n => '<div><span class="lbl">Same for both</span><b>' + esc(Cap(list(same.filter(l => l.nc === n).map(l => LABEL[l.key].toLowerCase())))) + ' use the numbers for ' + esc(n) + '.</b></div>').join('') + '</div>' : '') +
    (off.length ? '<p class="none">Not counted for you: ' + esc(list(off)) + '. Pick one under What matters most to count it.</p>' : '') + (none.length ? '<p class="none">No number we can compare for ' + esc(list(none)) + '.</p>' : '');
  const top3 = a => a.length ? '<ul class="st-list">' + a.slice(0, 3).map(l => '<li><span>' + LABEL[l.key] + '</span>' + esc(l.big) + '</li>').join('') + '</ul>' : '<p class="st-s">Nothing that counts for you.</p>';
  const sw = s.share >= 0.9 ? 'Solid.' : s.share >= 0.7 ? 'Likely.' : 'Shaky.', split = s.lens.some(x => x.move !== s.lens[0].move), things = n => n + (n === 1 ? ' thing' : ' things');
  story = [
    slide('dark', 'You asked', 'Should I move from ' + esc(the(nA)) + ' to <span class="bar">' + esc(the(nB)) + '?</span>', '<p class="st-s">' + askLine() + '</p>'),
    slide('paper', 'The money', m ? esc(m.big) : 'No price numbers yet', m ? '<p class="st-s">' + esc(m.say) + '</p>' : ''),
    slide('green', 'You would gain', things(gain.length), top3(gain)),
    slide('dark', 'You would give up', things(lose.length), top3(lose)),
    slide('paper', split ? 'The twist' : 'How sure is this', split ? 'The research <span class="bar">disagrees.</span>' : sw, split ? '<ul class="st-list">' + s.lens.map(x => '<li><span>' + esc(x.name) + '</span>' + (x.move ? 'Move' : 'Stay') + '</li>').join('') + '</ul>'
      : '<p class="st-s">We shook every weight 600 times. ' + (move ? 'Move' : 'Stay') + ' held ' + Math.round(s.share * 100) + '% of the time.</p>'),
    '<div class="st-slide st-dark st-end"><p class="st-l">' + esc(nA + ' to ' + the(nB)) + '</p><div class="fan">' + printCard(A, 'from', 'You are here', c.scoreA, move ? '' : 'Stay') + printCard(B, 'to', 'Thinking of', c.scoreB, move ? 'Move' : '') +
      '</div><p class="st-b st-v disp"><span class="bar">' + (move ? 'Move.' : 'Stay.') + '</span></p><p class="st-s">' + esc(Cap(the(nB))) + ' ' + c.scoreB + ', ' + esc(the(nA)) + ' ' + c.scoreA + ', out of 100.</p></div>'];
  shareS = 'Should I move from ' + the(nA) + ' to ' + the(nB) + '? The answer: ' + (move ? 'MOVE' : 'STAY') + '. ' + Cap(the(nB)) + ' ' + c.scoreB + ', ' + the(nA) + ' ' + c.scoreA + ' out of 100. Should I Move, a free How to Think tool: thehowtothink.com/move @thehowtothink';
  const heads = st => { const x = by(st).slice(0, 6).map(l => l.big); return x.length ? '\n' + (st === 'gain' ? 'Gain' : 'Lose') + ': ' + x.join(' ') : ''; };
  share = 'Should I move? ' + nA + ' to ' + the(nB) + ' on ' + usd(state.pay) + ' a year: ' + (move ? 'MOVE' : 'STAY') + '. ' + Cap(the(nB)) + ' ' + c.scoreB + ', ' + the(nA) + ' ' + c.scoreA + ', out of 100.' + (m ? '\nMoney: ' + m.say : '') + heads('gain') + heads('lose') + '\nShould I Move, a free How to Think tool: thehowtothink.com/move';
}
const scopeNow = () => inUS(state.from) ? state.scope : 'world';
let picked = [];
function drawWhere() {
  const A = state.from, scope = scopeNow(), ctx = scope === 'world' ? 'world' : 'us', F = inUS(A), nA = nameOf(A), hs = stOf(A), hc = coOf(A), first = state.pri[0]; jobCtx = ctx; cross = scope === 'world';
  let cands;
  if (scope === 'us') cands = STREF.filter(s => s !== hs).map(id => ({ t: 's', id }));
  else if (scope === 'world') cands = COREF.filter(k => k !== hc && (CO[k].pop || 0) >= 1e6 && CO[k].ll).map(id => ({ t: 'c', id }));
  else { const mine = A.t === 'p' && A.fp ? US.t.find(r => r[0] === A.fp) : null, home = mine ? mine[13] : null; cands = US.t.filter(r => A.t === 'p' ? (r[0] !== A.fp && (!home || r[13] !== home)) : r[3] !== hs).map(candP); }
  const all = cands.map(p => { const c = compare(A, p, ctx), fl = first ? c.lines.find(l => l.key === first) : null; return { p, c, n: c.avail.length, miss: fl && !fl.none && fl.pb < fl.pa - (first === 'people' ? 25 : 5) ? 1 : 0 }; });   // a place about an hour away still keeps your people near
  const full = all.reduce((n, x) => Math.max(n, x.n), 0), fit = all.filter(x => x.n === full);   // only places with every line, so one home score fits them all
  fit.sort((x, y) => (x.miss - y.miss) || (y.c.lead - x.c.lead) || (y.c.scoreB - x.c.scoreB));
  const seen = new Set(), metro = x => x.p.cbsa || 'c' + x.p.fp, uniq = scope === 'city' ? fit.filter(x => !seen.has(metro(x)) && seen.add(metro(x))) : fit, ten = uniq.slice(0, 10), top = ten.slice(0, 3);
  const need = top.length ? top[0].c.need : needOf(), clear = top.length > 0 && top[0].c.lead >= need && !top[0].miss, kind = scope === 'us' ? 'states' : scope === 'world' ? 'countries' : 'cities', one = scope === 'us' ? 'state' : scope === 'world' ? 'country' : 'city';
  picked = ten.map(t => t.p);
  $('w-route').textContent = 'Leaving ' + the(nA) + '?'; typeWord($('w-word'), clear ? 'Start here.' : 'Stay put.');
  $('w-why').innerHTML = !top.length ? 'We do not have enough numbers for ' + esc(the(nA)) + ' yet.' : (clear ? '<b>Your best three ' + kind + '</b> on ' + usd(state.pay) + ' a year' + (state.pri.length ? ', with ' + esc(list(state.pri.slice(0, 3).map(k => LABEL[k].toLowerCase()))) + ' counted first.' : '.')
    : '<b>No ' + one + ' beats ' + esc(the(nA)) + ' by a clear margin' + (state.pri.length ? ' on what you picked' : '') + '.</b> These three come closest.') + ' ' + esc(Cap(the(nA))) + ' scores ' + top[0].c.scoreA + ' out of 100. A move needs a lead of ' + need + '.' +
    (scope === 'city' ? ' One city stands for each of ' + US.t.length + ' big counties.' : '') + (state.people === 'unset' ? ' Tell us if your people are here and nearby places will count for more.' : '');
  $('picks').innerHTML = top.map((t, i) => {
    const m = moneyTell(t.c), lines = told(t.c, F, m).filter(l => !l.none && l.w > 0), gains = lines.filter(l => l.status === 'gain' && l.key !== 'money').sort((p, q) => sizeOf(q) - sizeOf(p)).slice(0, 3), lost = lines.filter(l => l.status === 'lose').sort((p, q) => sizeOf(q) - sizeOf(p)).slice(0, 4).map(l => LABEL[l.key].toLowerCase());
    const buys = m ? (m.r != null ? m.big : 'Money: ' + lower(m.big) + (ctx === 'us' ? '' : ', before taxes')) : '', mi = milesBetween(A, t.p), tr = mi != null ? trip(mi, F) : null;
    return '<article class="pick">' + printCard(t.p, 'to', 'No. ' + (i + 1), t.c.scoreB, '') + '<div><h3>' + esc(nameOf(t.p)) + '</h3>' + (t.p.metro && t.p.metro !== t.p.n ? '<p class="pick-sub">' + esc(t.p.metro) + ' area</p>' : '') + (buys ? '<p class="pick-buys">' + esc(buys) + '.</p>' : '') +
      '<ul>' + gains.map(l => '<li>' + esc(l.big) + '</li>').join('') + (lost.length ? '<li class="less">You give up ' + esc(list(lost)) + '.</li>' : '') + (tr ? '<li class="less">' + esc(Cap(tr.d)) + ' away, ' + esc(tr.t) + '.</li>' : '') + '</ul>' +
      '<button type="button" class="btn line" data-full="' + i + '">Full card</button></div></article>';
  }).join('');
  $('also').innerHTML = ten.length > 3 ? '<span class="lbl">Also close</span>' + ten.slice(3).map((t, i) => '<button type="button" class="btn" data-full="' + (i + 3) + '">' + (i + 4) + '. ' + esc(nameOf(t.p)) + (t.p.st && scope === 'city' ? ', ' + t.p.st : '') + ' <b>' + t.c.scoreB + '</b></button>').join('') : '';
  const stp = (t, i) => slide(i === 0 ? 'green' : i === 1 ? 'paper' : 'dark', 'No. ' + (i + 1), esc(nameOf(t.p)), '<p class="st-s">' + (t.p.st && scope === 'city' ? esc(ST[t.p.st].name) + '. ' : '') + 'It scores ' + t.c.scoreB + '. Home scores ' + t.c.scoreA + '.</p>');
  story = top.length < 3 ? [] : [
    slide('dark', 'You asked', 'Where should I go from <span class="bar">' + esc(the(nA)) + '?</span>', '<p class="st-s">' + askLine() + ' We lined up ' + (scope === 'city' ? US.t.length + ' cities' : scope === 'us' ? 'every other state' : 'every country with a million people') + '.</p>'),
    stp(top[2], 2), stp(top[1], 1), stp(top[0], 0),
    '<div class="st-slide st-dark st-end"><p class="st-l">Leaving ' + esc(the(nA)) + '?</p><p class="st-b st-v disp"><span class="bar">' + (clear ? 'Start here.' : 'Stay put.') + '</span></p><ol class="st-list st-rank">' + top.map((t, i) => '<li><em>' + (i + 1) + '. ' + esc(nameOf(t.p)) + '</em><b>' + t.c.scoreB + '</b></li>').join('') +
      '</ol><p class="st-s">' + esc(Cap(the(nA))) + ' scores ' + top[0].c.scoreA + '. A move needs a lead of ' + need + '.</p></div>'];
  shareS = 'Where should I move from ' + the(nA) + '? ' + top.map((t, i) => (i + 1) + '. ' + nameOf(t.p)).join(', ') + '. Should I Move, a free How to Think tool: thehowtothink.com/move @thehowtothink';
  share = 'Should I move? Leaving ' + the(nA) + ' on ' + usd(state.pay) + ' a year: ' + (clear ? 'start here' : 'stay put') + '. ' + top.map((t, i) => (i + 1) + '. ' + nameOf(t.p) + ' ' + t.c.scoreB).join(', ') + '. ' + Cap(the(nA)) + ' ' + (top[0] ? top[0].c.scoreA : '') + ', out of 100.\nShould I Move, a free How to Think tool: thehowtothink.com/move';
}
function drawTax() {              // just the taxes, in straight numbers
  const A = state.from, B = state.to, nA = nameOf(A), nB = nameOf(B), sa = stOf(A), sb = stOf(B), pay = state.pay, k = state.status, rows = [], notes = []; cross = coOf(A) !== coOf(B); let word, why;
  const row = (label, x, y, note) => rows.push('<div class="tx-l">' + esc(label) + (note ? '<small>' + esc(note) + '</small>' : '') + '</div><div class="tx-v">' + esc(x) + '</div><div class="tx-v">' + esc(y) + '</div>');
  if (sa && sb) {
    const inc = s => at(TX.st[s][k], pay), pr = s => at(TX.pr[s], pay), tot = s => inc(s) + pr(s), d = tot(sb) - tot(sa), mo = Math.abs(d) / 12, mg = s => stateTax(s, Math.min(TOP, pay + 1000), k) - stateTax(s, Math.min(TOP, pay + 1000) - 1000, k);
    $('t-route').textContent = 'State taxes on ' + usd(pay) + ' a year';
    word = sa === sb ? 'The same.' : mo < 15 ? 'About even.' : usd(mo) + (d < 0 ? ' less.' : ' more.');
    why = sa === sb ? '<b>Both places are in ' + esc(ST[sa].name) + ', so the state takes the same.</b> What differs is local: the property tax bill, and city sales taxes we do not have.'
      : mo < 15 ? '<b>' + esc(ST[sb].name) + ' and ' + esc(ST[sa].name) + ' take about the same</b> in state income tax and payroll deductions on ' + usd(pay) + ' a year' + (k === 'm' ? ', married' : '') + '.'
      : '<b>' + esc(ST[sb].name) + ' takes ' + usd(mo) + ' a month ' + (d < 0 ? 'less' : 'more') + ' than ' + esc(ST[sa].name) + '</b> in state income tax and payroll deductions on ' + usd(pay) + ' a year' + (k === 'm' ? ', married' : '') + '. That is ' + usd(Math.abs(d)) + ' a year.';
    row('State income tax', usd(inc(sa)), usd(inc(sb)));
    if (pr(sa) >= 1 || pr(sb) >= 1) row('State payroll deductions', usd(pr(sa)), usd(pr(sb)), 'Disability and family leave insurance');
    row('Total to the state', usd(tot(sa)), usd(tot(sb)), f1(100 * tot(sa) / pay) + '% and ' + f1(100 * tot(sb) / pay) + '% of your pay');
    row('On your next $1,000', usd(mg(sa)), usd(mg(sb)));
    const sl = SIM.sales || {}; if (sa !== sb && sl[sa] && sl[sb]) row('Sales tax', sl[sa][2].toFixed(2) + '%', sl[sb][2].toFixed(2) + '%', 'State plus the average local rate');
    const ua = usPlace(A), ub = usPlace(B); if (ua.ptax && ub.ptax) row('Property tax on a typical home', (ua.ptax >= 10000 ? 'over $10,000' : usd(ua.ptax)), (ub.ptax >= 10000 ? 'over $10,000' : usd(ub.ptax)), 'A year, in ' + two(ua.ptaxN, ub.ptaxN) + (ua.home && ub.home && ua.ptaxN === ua.hN && ub.ptaxN === ub.hN && ua.ptax < 10000 && ub.ptax < 10000 ? ': ' + f1(100 * ua.ptax / ua.home) + '% and ' + f1(100 * ub.ptax / ub.home) + '% of its value' : ''));
    notes.push('Federal income tax and payroll taxes come to about ' + usd(Math.round((at(TX.fed[k], pay) + at(TX.fica[k], pay)) / 100) * 100) + ' in both.');
    if (sa !== sb) notes.push(ST[sb].name + ' against ' + ST[sa].name + ' at other pay: ' + [50000, 100000, 250000, 500000, 1000000].filter(p => p !== pay).map(p => { const x = (stateTax(sb, p, k) - stateTax(sa, p, k)) / 12; return (Math.abs(x) < 15 ? 'about even' : usd(Math.abs(x)) + ' a month ' + (x < 0 ? 'less' : 'more')) + ' on ' + usd(p); }).join(', ') + '.');
    notes.push('State and county income tax and state payroll deductions on wages, tax year 2026, one adult or a married couple with one earner, no children (PolicyEngine). City income taxes are not counted.');
    share = 'State taxes on ' + usd(pay) + ': ' + ST[sb].name + ' ' + usd(tot(sb)) + ' a year, ' + ST[sa].name + ' ' + usd(tot(sa)) + '. ' + (mo < 15 ? 'About even.' : usd(mo) + ' a month ' + (d < 0 ? 'less' : 'more') + ' in ' + ST[sb].name + '.') + '\nA tax is a price. Judge it by what it buys. Should I Move, a free How to Think tool: thehowtothink.com/move';
  } else {
    const wa = worldPlace(A), wb = worldPlace(B), t = wa.tax != null && wb.tax != null ? wb.tax - wa.tax : null, ta = (CO[wa.co] || {}).tw, tb = (CO[wb.co] || {}).tw, cA = the((CO[wa.co] || {}).n || nA), cB = the((CO[wb.co] || {}).n || nB);
    $('t-route').textContent = 'Taxes, ' + nA + ' to ' + the(nB);
    word = wa.co === wb.co ? 'Same country.' : t == null ? 'No number yet.' : Math.abs(t) < 2 ? 'About even.' : Math.round(Math.abs(t)) + ' points ' + (t < 0 ? 'less.' : 'more.');
    why = wa.co === wb.co ? '<b>Both places are in ' + esc(cA) + '</b>, and outside the United States we only have national tax numbers.' : t == null ? 'We have no tax numbers for one of the two.' : '<b>' + esc(Cap(cB)) + ' collects ' + Math.round(wb.tax) + '% of its economy in taxes, against ' + Math.round(wa.tax) + '% in ' + esc(cA) + '.</b> That is everything each country collects, not your own bill.';
    if (wa.tax != null && wb.tax != null) row('Taxes as a share of the economy', Math.round(wa.tax) + '%', Math.round(wb.tax) + '%', 'All taxes and social contributions');
    if (ta && tb) { ['On two thirds of the average wage', 'On the average wage', 'On 1.67 times the average wage'].forEach((lb, i) => row(lb, ta[i].toFixed(1) + '%', tb[i].toFixed(1) + '%', i === 1 ? 'Income tax and employee social contributions' : '')); row('The average wage', usd(ta[3]), usd(tb[3]), 'A year, in US dollars at local prices');
      notes.push('Wage taxes are for a single worker with no children, as a share of gross pay (OECD Taxing Wages). They leave out sales taxes and what employers pay.'); }
    else if (wa.co !== wb.co) notes.push('The OECD publishes what a worker pays on an average wage for about 40 countries. One of these two is not among them.');
    [[sa, A], [sb, B]].forEach(([s]) => { if (s) notes.push('In ' + ST[s].name + ', state taxes on ' + usd(pay) + ' come to ' + usd(stateTax(s, pay, k)) + ' a year, on top of federal tax.'); });
    share = 'Taxes, ' + nA + ' to ' + the(nB) + ': ' + (t == null ? '' : Math.round(wb.tax) + '% of the economy against ' + Math.round(wa.tax) + '%.') + '\nA tax is a price. Judge it by what it buys. Should I Move, a free How to Think tool: thehowtothink.com/move';
  }
  story = []; typeWord($('t-word'), word); $('t-why').innerHTML = why;
  const hA = sa && sb ? nA : (CO[coOf(A)] || {}).n || nA, hB = sa && sb ? nB : (CO[coOf(B)] || {}).n || nB;   // across a border the numbers are national, so the columns are too
  $('tx').innerHTML = rows.length ? '<div class="tx-h"></div><div class="tx-h">' + esc(hA) + '</div><div class="tx-h">' + esc(hB) + '</div>' + rows.join('') : '';
  $('t-notes').innerHTML = notes.map(n => '<p>' + esc(n) + '</p>').join('');
}

// ---------- the story: the answer as a few slides to screenshot and share ----------
let story = [], stI = 0, stT = 0, shareS = '';   // shareS: the short line for a post, without what the viewer earns
const slide = (tone, label, big, sub) => '<div class="st-slide st-' + tone + '"><p class="st-l">' + label + '</p><p class="st-b disp">' + big + '</p>' + (sub || '') + '</div>';
const askLine = () => 'On ' + usd(state.pay) + ' a year. ' + (state.pri.length ? 'What matters most: ' + esc(list(state.pri.slice(0, 4).map(k => LABEL[k].toLowerCase()))) + (state.pri.length > 4 ? ' and more' : '') + '.' : 'Nothing picked, so the research decides.');
function showSlide(i) {
  stI = Math.max(0, Math.min(story.length - 1, i)); clearTimeout(stT); const last = stI === story.length - 1;
  $('st-body').innerHTML = story[stI];
  $('st-bars').innerHTML = story.map((x, j) => '<i class="' + (j < stI ? 'done' : j === stI ? 'now' : '') + '"></i>').join('');
  $('st-foot').hidden = !last; $('st-hint').hidden = last;
  if (last) { const q = encodeURIComponent(shareS); $('sh-x').href = 'https://twitter.com/intent/tweet?text=' + q; $('sh-th').href = 'https://www.threads.net/intent/post?text=' + q; $('sh-wa').href = 'https://wa.me/?text=' + q; $('st-note').textContent = 'Screenshot this slide, then pick where to post it.'; }
  $('story').className = 'story ' + (/st-(dark|paper|green)/.exec(story[stI]) || ['', 'dark'])[1];
  if (!last && !calm()) stT = setTimeout(() => showSlide(stI + 1), 5200);
}
function playStory() { if (!story.length) return; $('story').hidden = false; document.body.classList.add('in-story'); showSlide(0); }
function endStory() { clearTimeout(stT); $('story').hidden = true; document.body.classList.remove('in-story'); }

// ---------- the question screen ----------
const MARKS = ['Fairbanks', 'Anchorage', 'Fargo', 'Minneapolis', 'Chicago', 'Denver', 'Boston', 'New York City', 'Seattle', 'Washington, D.C.', 'San Francisco', 'Atlanta', 'Los Angeles', 'Austin', 'Phoenix', 'Miami', 'Honolulu',
  'Reykjavik', 'Oslo', 'Moscow', 'London', 'Paris', 'Toronto', 'Madrid', 'Tokyo', 'Lisbon', 'Sydney', 'Cairo', 'Dubai', 'Bangkok', 'Singapore'];
const MARKW = SIM.stations.filter(w => w[6] != null && MARKS.includes(w[0]));
function tempWords() {
  const f = Math.round(C2F(state.ideal)), us = inUS(state.from), pool = MARKW.filter(w => (w[1] === 'US') === us), list2 = pool.length ? pool : MARKW;
  const nearest = list2.reduce((b, w) => !b || Math.abs(w[6] - state.ideal) < Math.abs(b[6] - state.ideal) ? w : b, null);
  return '<b>' + (us ? f + '°F' : Math.round(state.ideal) + '°C') + '</b> ' + (us ? Math.round(state.ideal) + '°C' : f + '°F') + ' on average over the year' + (nearest ? ', like ' + esc(nearest[0]) : '') + '.';
}
let thinking = false, thinkT = [];
function sync() {
  const res = state.view === 'result', where = state.mode === 'where', tax = state.mode === 'tax', us = inUS(state.from);
  $('ask').hidden = res || thinking; $('res').hidden = !res || thinking; $('think').hidden = !thinking; $('again').hidden = !res || thinking;
  [['tab-compare', !where && !tax], ['tab-where', where], ['tab-tax', tax]].forEach(([id, on]) => $(id).setAttribute('aria-selected', String(on)));
  $('to-box').hidden = where; $('swap').hidden = where; $('scope-box').hidden = !(where && us); $('go-text').textContent = where ? 'Find my places' : tax ? 'Show the numbers' : 'Add it up';
  $('people-box').hidden = tax; $('pri').hidden = tax; $('temp-box').hidden = tax; $('kids-row').hidden = tax; $('home-row').hidden = tax; $('p-there').hidden = where; $('p-both').hidden = where;
  ['from', 'to'].forEach(k => { if (document.activeElement !== $(k)) $(k).value = labelOf(state[k]); });
  if (document.activeElement !== $('pay')) $('pay').value = state.pay.toLocaleString('en-US');
  $('mine').hidden = !state.mine; $('mine-toggle').setAttribute('aria-expanded', String(state.mine));
  const pn = where ? (state.people === 'here' || state.people === 'both' ? 'here' : state.people === 'unset' ? 'unset' : 'far') : state.people;
  document.querySelectorAll('[data-set]').forEach(b => { const k = b.dataset.set; b.setAttribute('aria-pressed', String((k === 'scope' ? scopeNow() : k === 'job' ? (state.job === 'none' ? 'none' : jobNow(jobCtx)) : k === 'people' ? pn : state[k]) === b.dataset.val)); });
  document.querySelectorAll('[data-pri]').forEach(b => { const i = state.pri.indexOf(b.dataset.pri); b.setAttribute('aria-pressed', String(i >= 0)); b.querySelector('i').textContent = i >= 0 ? String(i + 1) : ''; });
  $('pri-clear').hidden = !state.pri.length; $('people-hint').hidden = !(state.pri.includes('people') && !['here', 'there', 'both'].includes(peopleNow())); $('wscope').hidden = !us;
  if (document.activeElement !== $('temp')) $('temp').value = Math.round(C2F(state.ideal)); $('temp-out').innerHTML = tempWords();
  $('view-compare').hidden = where || tax; $('view-where').hidden = !where; $('view-tax').hidden = !tax;
}
const needUS = () => inUS(state.from) || (state.mode !== 'where' && inUS(state.to));
const needREG = () => !REG && !regDone && [state.from, state.mode !== 'where' ? state.to : null].some(p => p && p.t === 'p' && (p.r2 || p.r3));
function draw() {
  sync(); if (state.view !== 'result' || thinking) return;
  const wait = id => { $('fan').innerHTML = ''; $(id).textContent = usFail ? 'We could not load the local numbers. Reload the page.' : 'Adding it up…'; };
  if (!US && needUS()) { wait(state.mode === 'where' ? 'w-route' : state.mode === 'tax' ? 't-route' : 'v-route'); if (!usFail) USP.then(() => { if (US) draw(); }); return; }
  if (needREG()) { wait(state.mode === 'tax' ? 't-route' : 'v-route'); REGP.then(() => draw()); return; }
  (state.mode === 'where' ? drawWhere : state.mode === 'tax' ? drawTax : drawCompare)(); sync();
}
function change(patch) { Object.assign(state, patch); draw(); setHash(false); }
const tempShort = () => inUS(state.from) ? Math.round(C2F(state.ideal)) + '°F' : Math.round(state.ideal) + '°C';
function thinkLines() {           // what the page is weighing, in the viewer's own places
  const A = state.from, picks = state.pri.map(k => LABEL[k].toLowerCase()), L = [];
  const pick = picks.length ? 'Putting ' + picks[0] + ' first' + (picks.length > 1 ? ', then ' + list(picks.slice(1, 4)) + (picks.length > 4 ? ' and ' + (picks.length - 4) + ' more' : '') : '') : 'Weighing what people say against what makes life better';
  if (state.mode === 'where') {
    const sc = scopeNow();
    L.push('Lining up ' + (sc === 'us' ? 'all 50 states' : sc === 'world' ? 'every country with a million people' : 'one city in each of ' + (US ? US.t.length : 600) + ' big counties') + ' against ' + the(nameOf(A)), 'Weighing taxes and prices on ' + usd(state.pay) + ' a year', 'Measuring opportunity, safety and schools', pick, 'Checking the weather against your ' + tempShort(), 'Adding it up');
    return L;
  }
  const B = state.to, us = ctxOf(A, B) === 'us', a = us ? usPlace(A) : worldPlace(A), b = us ? usPlace(B) : worldPlace(B);
  if (state.mode === 'tax') return us ? ['Looking up state income tax in ' + two(ST[a.st].name, ST[b.st].name) + ' on ' + usd(state.pay), 'Adding state payroll deductions', 'Checking sales tax and property tax in ' + two(a.ptaxN, b.ptaxN), 'Adding it up']
    : ['Looking up what ' + two(the(a.N.tax), the(b.N.tax)) + ' collect in taxes', 'Checking what a worker pays on an average wage', 'Adding it up'];
  if (us) L.push(a.st === b.st ? 'Weighing ' + ST[a.st].name + ' taxes on ' + usd(state.pay) : 'Weighing taxes in ' + ST[a.st].name + ' and ' + ST[b.st].name + ' on ' + usd(state.pay), 'Checking prices, rent and pay in ' + two(a.hN, b.hN), 'Measuring opportunity in ' + two(a.oppN, b.oppN), 'Reading safety, schools and doctors in ' + two(a.pcpN, b.pcpN));
  else L.push('Weighing taxes and prices in ' + two(the(a.N.pl), the(b.N.pl)), 'Measuring opportunity, jobs and health in ' + two(a.N.le, b.N.le));
  if (a.w && b.w) L.push('Counting sunshine in ' + two(a.w.sunAt, b.w.sunAt) + ' against your ' + tempShort());
  L.push(pick, 'Shaking the weights 600 times to see if it holds');
  return L;
}
function contemplate(lines, done) {   // a short pause to think, one line at a time; a tap skips it
  thinking = true; document.body.classList.add('thinking'); sync(); scrollTo(0, 0);
  const box = $('think'), L = $('think-list'), w = $('think-word'); L.innerHTML = lines.map(t => '<li><i aria-hidden="true"></i><span>' + esc(t) + '</span></li>').join('');
  w.dataset.w = ''; typeWord(w, 'Thinking');
  const items = [].slice.call(L.children), step = 340, lead = 600;
  const finish = () => { thinkT.forEach(clearTimeout); thinkT = []; box.removeEventListener('click', finish); thinking = false; document.body.classList.remove('thinking'); done(); };
  items.forEach((li, i) => thinkT.push(setTimeout(() => { li.classList.add('on'); if (i) items[i - 1].classList.add('done'); }, lead + i * step)));
  thinkT.push(setTimeout(() => items[items.length - 1].classList.add('done'), lead + items.length * step));
  thinkT.push(setTimeout(finish, lead + items.length * step + 420));
  box.addEventListener('click', finish);
}
let warmed = false;
function warm() {
  if (warmed || !US) return; warmed = true; let i = 0;
  const step = () => { const end = Math.min(US.t.length, i + 50); for (; i < end; i++) weatherAt([US.t[i][4], US.t[i][5]]); if (i < US.t.length) setTimeout(step, 40); };
  step();
}
function open(view, push, think) {   // go to the other screen; from the question, think first
  state.view = view;
  const go = () => { draw(); setHash(push); scrollTo(0, 0); if (view === 'result' && !calm()) { const r = $('res'); r.classList.remove('in'); void r.offsetWidth; r.classList.add('in'); } if (view === 'result' && think) playStory(); };
  if (view !== 'result' || !think || calm()) { go(); return; }
  Promise.all([needUS() || state.mode === 'where' ? USP : null, REGP]).then(() => {
    let lines; try { lines = thinkLines(); } catch (e) { lines = ['Adding it up']; }
    ['v-word', 'w-word', 't-word'].forEach(id => { $(id).dataset.w = ''; }); contemplate(lines, go);
    if (state.mode === 'where' && scopeNow() === 'city') setTimeout(warm, 200);
  });
}

// ---------- the link: #ca-ok, #t5402961-e5024825, #ca-ok-tax, #ca-cities, #ca-any or #ca-world. It never carries what the viewer earns unless someone types it in by hand. ----------
function hashName() { return state.view !== 'result' ? '' : tok(state.from) + '-' + (state.mode === 'where' ? (scopeNow() === 'world' ? 'world' : scopeNow() === 'us' ? 'any' : 'cities') : tok(state.to) + (state.mode === 'tax' ? '-tax' : '')); }
function setHash(push) { const n = hashName(); if (location.hash.slice(1) === n) return; try { if (push) location.hash = n; else location.replace('#' + n); } catch (e) { /* the link stays as it was */ } }
function placeOfTok(t) {
  const U = t.toUpperCase(); if (/^[a-z]{2}$/.test(t)) return Promise.resolve(ST[U] ? { t: 's', id: U } : null); if (/^[a-z]{3}$/.test(t)) return Promise.resolve(CO[U] ? { t: 'c', id: U } : null);
  const m = /^([a-z0])(\d{3,9})$/.exec(t); if (!m) return Promise.resolve(null);
  return loadShard(m[1]).then(a => { const hit = a.find(x => x.r[0] === +m[2]); return hit ? cityP(hit.r) : null; });
}
function readHash() {             // by hand a link may add -<pay> and -<flags>: m married, k kids, o own, n new job, r retired, w<°F>, h t b f for where your people are, A to U what matters most in order
  const m = /^([a-z0-9]{2,10})-([a-z0-9]{2,10})(?:-(tax))?(?:-(\d{4,7}))?(?:-([A-Za-z0-9]{1,40}))?$/.exec(location.hash.slice(1)); if (!m) return Promise.resolve(null);
  const scope = { any: 'us', world: 'world', cities: 'city' }[m[2]], where = !!scope, f = m[5] || '';
  return Promise.all([placeOfTok(m[1]), where ? null : placeOfTok(m[2])]).then(r => {
    if (!r[0] || (!where && (!r[1] || sameP(r[0], r[1])))) return null;
    const o = { view: 'result', mode: where ? 'where' : m[3] ? 'tax' : 'compare', from: r[0] }; if (where) o.scope = scope; else o.to = r[1];
    if (m[4]) o.pay = Math.max(10000, Math.min(TOP, +m[4]));
    if (f) { const t = /w(\d{2})/.exec(f), lo = f.replace(/w\d{2}/, ''), pe = /[htbf]/.exec(lo);
      Object.assign(o, { status: /m/.test(lo) ? 'm' : 's', kids: /k/.test(lo) ? 'yes' : 'no', home: /o/.test(lo) ? 'own' : 'rent', job: /r/.test(lo) ? 'none' : /n/.test(lo) ? 'new' : 'auto', people: pe ? { h: 'here', t: 'there', b: 'both', f: 'far' }[pe[0]] : 'unset',
        pri: lo.replace(/[^A-U]/g, '').split('').map(ch => LINES[ch.charCodeAt(0) - 65]).filter((p, i, a) => p && a.indexOf(p) === i) });
      if (t) o.ideal = F2C(Math.max(40, Math.min(80, +t[1]))); }
    return o;
  });
}

// ---------- autofill: states and countries are here, cities load by first letter ----------
const SH = {};
function loadShard(k) {
  if (SH[k]) return SH[k].p; const o = SH[k] = {};
  o.p = fetch('c/' + k + '.json').then(r => r.ok ? r.json() : []).then(a => (o.a = a.map(r => ({ r, f: fold(r[1]) }))), () => (o.a = []));
  return o.p;
}
const FIXED = [];
STREF.forEach(id => FIXED.push({ p: { t: 's', id }, keys: [fold(ST[id].name)], w: 8.2 }));
Object.keys(CO).forEach(id => { const c = CO[id]; FIXED.push({ p: { t: 'c', id }, keys: [fold(c.n)].concat((c.alt || []).map(fold)), w: Math.log10((c.pop || 1000) + 1) + 1.2 }); });
SIM.alias.forEach(a => FIXED.push({ p: cityP(a.slice(1)), keys: [fold(a[0])], w: Math.log10(a[7] + 1) + 0.4 }));
function search(f) {
  const out = [];
  FIXED.forEach(o => { let r = 0; o.keys.forEach((k, i) => { const x = k === f ? 3 : k.startsWith(f) ? 2 : i === 0 && (' ' + k).includes(' ' + f) ? 1 : 0; if (x > r) r = x; }); if (r) out.push({ p: o.p, s: r * 100 + o.w }); });
  const sh = SH[/^[a-z]/.test(f) ? f[0] : '0'];
  if (sh && sh.a) { let n = 0; for (const c of sh.a) { if (c.f.startsWith(f)) { out.push({ p: cityP(c.r), s: (c.f === f ? 300 : 200) + Math.log10(c.r[6] + 1) }); if (++n >= 60) break; } } }
  const seen = {}; return out.sort((a, b) => b.s - a.s).filter(o => { const k = tok(o.p); if (seen[k]) return false; seen[k] = 1; return true; }).slice(0, 7).map(o => o.p);
}
const TA = {};
function closeOpts(k) { const t = TA[k]; t.list.hidden = true; t.items = []; t.hi = -1; t.input.setAttribute('aria-expanded', 'false'); t.input.removeAttribute('aria-activedescendant'); }
function mark(k) { const t = TA[k]; [...t.list.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === t.hi))); if (t.hi >= 0) t.input.setAttribute('aria-activedescendant', k + '-o' + t.hi); }
function showOpts(k) {
  const t = TA[k], q = t.input.value, f = fold(q); if (!f) { closeOpts(k); return; }
  const key = /^[a-z]/.test(f) ? f[0] : '0', ready = SH[key] && SH[key].a;
  if (!ready) loadShard(key).then(() => { if (document.activeElement === t.input && t.input.value === q) showOpts(k); });
  t.items = search(f); t.hi = t.items.length ? 0 : -1;
  t.list.innerHTML = t.items.map((p, i) => '<li role="option" id="' + k + '-o' + i + '" data-i="' + i + '">' + esc(nameOf(p)) + '<span>' + esc(subOf(p)) + '</span></li>').join('') +
    (!ready ? '<li class="note">Looking up cities…</li>' : t.items.length ? '' : '<li class="note">No place by that name. Try the nearest city.</li>');
  t.list.hidden = false; t.input.setAttribute('aria-expanded', 'true'); mark(k);
}
function choose(k, p) {
  const other = k === 'from' ? 'to' : 'from', patch = {}; if (sameP(p, state[other])) patch[other] = state[k]; patch[k] = p;
  closeOpts(k); TA[k].input.blur(); change(patch);
}
function wireTA(k) {
  const t = TA[k] = { input: $(k), list: $(k + '-list'), items: [], hi: -1 };
  t.input.addEventListener('focus', () => { try { t.input.select(); } catch (e) { /* fine */ } });
  t.input.addEventListener('input', () => showOpts(k));
  t.input.addEventListener('keydown', e => {
    if (t.list.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (t.items.length) { t.hi = (t.hi + (e.key === 'ArrowDown' ? 1 : -1) + t.items.length) % t.items.length; mark(k); } }
    else if (e.key === 'Enter') { e.preventDefault(); if (t.hi >= 0) choose(k, t.items[t.hi]); }
    else if (e.key === 'Escape') { closeOpts(k); t.input.value = labelOf(state[k]); }
  });
  t.input.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== t.input) { closeOpts(k); t.input.value = labelOf(state[k]); } }, 160));
  t.list.addEventListener('pointerdown', e => { const li = e.target.closest('[data-i]'); if (li) { e.preventDefault(); choose(k, t.items[+li.dataset.i]); } });
}

// ---------- the research table, drawn from the numbers the score uses ----------
function drawResearch() {
  const avg = k => (RES[k][0] + RES[k][1] + RES[k][2]) / 3, rows = LINES.filter(k => avg(k) > 0).sort((p, q) => avg(q) - avg(p));
  $('res-table').innerHTML = '<thead><tr><th>Line</th><th>People say</th><th>People do</th><th>Life after</th><th>Counts</th></tr></thead><tbody>' +
    rows.map(k => '<tr><td>' + LABEL[k] + '</td><td>' + RES[k][0] + '</td><td>' + RES[k][1] + '</td><td>' + RES[k][2] + '</td><td><b>' + f1(avg(k)) + '</b></td></tr>').join('') + '</tbody>';
  $('bar-n').textContent = BAR;
}

// ---------- controls ----------
function wire() {
  wireTA('from'); wireTA('to');
  [['tab-compare', 'compare'], ['tab-where', 'where'], ['tab-tax', 'tax']].forEach(([id, mode]) => $(id).addEventListener('click', () => change({ mode })));
  const flip = () => change({ from: state.to, to: state.from, people: state.people === 'here' ? 'there' : state.people === 'there' ? 'here' : state.people }); $('swap').addEventListener('click', flip); $('flip').addEventListener('click', flip); $('t-flip').addEventListener('click', flip);
  const typed = e => +e.target.value.replace(/\D/g, '').slice(0, 8);
  $('pay').addEventListener('input', e => { const n = typed(e); e.target.value = n ? n.toLocaleString('en-US') : ''; $('pay-hint').hidden = n <= TOP; if (n >= 10000) change({ pay: Math.min(TOP, n) }); });
  $('pay').addEventListener('blur', e => { const n = typed(e); $('pay-hint').hidden = n >= 10000 && n <= TOP; e.target.value = state.pay.toLocaleString('en-US'); });
  $('mine-toggle').addEventListener('click', () => { state.mine = !state.mine; sync(); });
  document.querySelectorAll('[data-set]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.set, v = b.dataset.val; change({ [k]: k === 'people' && b.getAttribute('aria-pressed') === 'true' ? 'unset' : v }); }));
  document.querySelectorAll('[data-pri]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.pri; change({ pri: state.pri.includes(k) ? state.pri.filter(x => x !== k) : state.pri.concat(k) }); }));
  $('pri-clear').addEventListener('click', () => change({ pri: [] }));
  let raf = 0; $('temp').addEventListener('input', e => { state.ideal = F2C(+e.target.value); $('temp-out').innerHTML = tempWords(); cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (state.view === 'result') draw(); }); });
  $('ask-form').addEventListener('submit', e => { e.preventDefault(); ['from', 'to'].forEach(k => { const t = TA[k]; if (!t.list.hidden && t.hi >= 0 && document.activeElement === t.input) choose(k, t.items[t.hi]); }); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); open('result', true, true); });
  $('again').addEventListener('click', () => open('ask', false));
  $('best').addEventListener('click', () => { state.mode = 'where'; open('result', false, true); });
  $('buys-btn').addEventListener('click', () => { state.mode = 'compare'; open('result', false, true); });
  const full = e => { const b = e.target.closest('[data-full]'); if (b && picked[+b.dataset.full]) { state.mode = 'compare'; state.to = picked[+b.dataset.full]; open('result', false); } };
  $('picks').addEventListener('click', full); $('also').addEventListener('click', full);
  const copy = b => b.addEventListener('click', () => { const done = () => { const t = b.textContent; b.textContent = 'Copied'; setTimeout(() => { b.textContent = t; }, 1600); };
    const old = () => { const ta = document.createElement('textarea'); ta.value = share; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); try { if (document.execCommand('copy')) done(); } catch (e) { /* nothing copied */ } ta.remove(); };
    try { navigator.clipboard.writeText(share).then(done, old); } catch (e) { old(); } });
  copy($('copy')); copy($('copy-w')); copy($('copy-t')); copy($('st-copy'));
  $('story').addEventListener('click', e => { if (e.target.closest('button, a')) return; const r = $('story').getBoundingClientRect(); showSlide(stI + (e.clientX - r.left < r.width / 3 ? -1 : 1)); });
  $('st-close').addEventListener('click', endStory); $('st-more').addEventListener('click', endStory); $('st-again').addEventListener('click', () => { endStory(); open('ask', false); });
  ['sh-ig', 'sh-tt'].forEach(id => $(id).addEventListener('click', () => { const say = () => { $('st-note').textContent = 'Caption copied. Screenshot this slide, post it as a story, and paste the caption.'; }; try { navigator.clipboard.writeText(shareS).then(say, say); } catch (e) { say(); } }));
  $('replay').addEventListener('click', playStory); $('replay-w').addEventListener('click', playStory);
  addEventListener('keydown', e => { if ($('story').hidden) return; if (e.key === 'Escape') endStory(); else if (e.key === 'ArrowRight') showSlide(stI + 1); else if (e.key === 'ArrowLeft') showSlide(stI - 1); });
  addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h === hashName()) return; if (!h) { state.view = 'ask'; draw(); scrollTo(0, 0); return; } readHash().then(o => { if (o) { Object.assign(state, o); draw(); scrollTo(0, 0); } }); });
}
function start(saved) {           // put back what the viewer had, then what the link asks for
  const ok = { view: ['ask', 'result'], mode: ['compare', 'where', 'tax'], scope: ['city', 'us', 'world'], status: ['s', 'm'], kids: ['no', 'yes'], home: ['rent', 'own'], job: ['auto', 'same', 'new', 'none'], people: ['unset', 'here', 'there', 'both', 'far'] };
  if (saved && typeof saved === 'object') {
    Object.keys(ok).forEach(key => { if (ok[key].includes(saved[key])) state[key] = saved[key]; });
    if (okPlace(saved.from)) state.from = saved.from; if (okPlace(saved.to) && !sameP(saved.to, state.from)) state.to = saved.to;
    if (saved.pay >= 10000 && saved.pay <= TOP) state.pay = Math.round(saved.pay);
    if (typeof saved.ideal === 'number' && saved.ideal >= F2C(40) - 0.01 && saved.ideal <= F2C(80) + 0.01) state.ideal = saved.ideal;
    if (Array.isArray(saved.pri)) state.pri = saved.pri.filter((p, i, a) => LINES.includes(p) && a.indexOf(p) === i);
    state.mine = saved.mine === true;
  }
  if (sameP(state.to, state.from)) state.to = state.from.id === 'OK' ? { t: 's', id: 'CA' } : { t: 's', id: 'OK' };
  ['from', 'to'].forEach(k => { const p = state[k]; if (p.t === 'p' && (p.cc === 'US' ? !('ptx' in p) : !('r2' in p))) placeOfTok(tok(p)).then(q => { if (q && sameP(q, state[k])) { state[k] = q; draw(); } }); });   // older saved cities get their local numbers
  wire(); drawResearch(); draw();
  if (location.hash.length > 1) readHash().then(o => { if (o) { Object.assign(state, o); draw(); } });
}
window.shouldIMove = { state, compare, measure, weights, sure, moneyTell, usYard, worldYard, usPlace, worldPlace, candP, needOf, BAR, draw: () => draw(), place: t => placeOfTok(t), ready: () => Promise.all([USP, REGP]), top: () => US.t };   // for checks from the console
if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => state);
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
})();
