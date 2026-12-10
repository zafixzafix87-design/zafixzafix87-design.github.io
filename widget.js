// Mon coach d'échecs — widget pour l'écran d'accueil (Scriptable)
// Chargé par le petit script « Coach echecs » dans Scriptable.
const APP = 'https://zafixzafix87-design.github.io/';
const CFG = (typeof config !== 'undefined' && config) || {};
const ARGS = (typeof args !== 'undefined' && args) || {};
try {
const fm = FileManager.local();
const path = fm.joinPath(fm.documentsDirectory(), 'coach-echecs.json');
const pad = n => String(n).padStart(2, '0');
const keyOf = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const T = keyOf(new Date());
let st = {};
try { if (fm.fileExists(path)) st = JSON.parse(fm.readString(path)); } catch (e) {}
const q = ARGS.queryParameters || {};
if (q.d) { try { st = JSON.parse(q.d); st.at = Date.now(); fm.writeString(path, JSON.stringify(st)); } catch (e) {} }
const fresh = st.day === T;

// Parties et Elo en direct depuis chess.com
let elo = st.elo || null, games = (fresh && st.g) || [];
const DRAWS = ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'];
if (st.u) {
  const u = String(st.u).toLowerCase();
  try { const s = await new Request('https://api.chess.com/pub/player/' + u + '/stats').loadJSON(); if (s.chess_rapid) elo = s.chess_rapid.last.rating; } catch (e) {}
  try {
    const d = new Date();
    const a = await new Request('https://api.chess.com/pub/player/' + u + '/games/' + d.getFullYear() + '/' + pad(d.getMonth() + 1)).loadJSON();
    const live = (a.games || []).filter(g => g.time_class === 'rapid' && keyOf(new Date(g.end_time * 1000)) === T).sort((x, y) => x.end_time - y.end_time)
      .map(g => { const me = g.white.username.toLowerCase() === u ? g.white : g.black; return me.result === 'win' ? 'V' : DRAWS.includes(me.result) ? 'N' : 'D'; });
    if (live.length) games = live;
  } catch (e) {}
}
const les = fresh ? (st.les || 0) : 0;
const items = [
  ['puzzlepiece.fill', 'Puzzle', fresh && !!st.pz, fresh && st.pz ? 'fait' : 'à faire'],
  ['play.rectangle.fill', 'Vidéo', fresh && !!st.vd, fresh && st.vd ? 'vue' : 'à voir'],
  ['graduationcap.fill', 'Leçon', les >= 1, Math.min(les, 3) + '/1'],
  ['checkerboard.rectangle', 'Parties', games.length >= 3, Math.min(games.length, 3) + '/3'],
];
const doneCount = items.filter(i => i[2]).length;
const streak = (st.s || 0) + (!fresh && doneCount ? 1 : 0);

const VIOLET = new Color('#8b5cf6'), LIGHT = new Color('#c4b5fd'), MUTE = new Color('#c6badb'), TILE = new Color('#2e2442'), ORANGE = new Color('#fb923c');
const fam = CFG.widgetFamily || 'medium';
const W = new ListWidget();
const bg = new LinearGradient(); bg.colors = [new Color('#3b1d6e'), new Color('#17111f')]; bg.locations = [0, 1]; W.backgroundGradient = bg;
W.url = st.url || APP;
W.setPadding(12, 14, 12, 14);
W.refreshAfterDate = new Date(Date.now() + 20 * 60 * 1000);

function addSym(stack, name, size, color) { const s = SFSymbol.named(name); if (!s) return; s.applyFont(Font.boldSystemFont(size)); const im = stack.addImage(s.image); im.tintColor = color; im.imageSize = new Size(size, size); return im; }

// En-tête : flamme + série, Elo
const head = W.addStack(); head.centerAlignContent();
addSym(head, 'flame.fill', fam === 'small' ? 18 : 20, streak ? ORANGE : MUTE);
head.addSpacer(4);
const sn = head.addText(String(streak)); sn.font = Font.heavyRoundedSystemFont(fam === 'small' ? 20 : 22); sn.textColor = Color.white();
if (fam !== 'small') { head.addSpacer(4); const sj = head.addText(streak > 1 ? 'jours' : 'jour'); sj.font = Font.semiboldSystemFont(12); sj.textColor = MUTE; }
head.addSpacer();
const el = head.addText(elo ? String(elo) : '—'); el.font = Font.heavyRoundedSystemFont(fam === 'small' ? 15 : 18); el.textColor = Color.white();
if (fam !== 'small') { head.addSpacer(3); const et = head.addText('Elo'); et.font = Font.semiboldSystemFont(11); et.textColor = MUTE; }
W.addSpacer(fam === 'small' ? 8 : 10);

function goal(stack, it, compact) {
  const col = stack.addStack(); col.layoutVertically(); col.centerAlignContent();
  const c = col.addStack(); c.size = new Size(compact ? 34 : 40, compact ? 34 : 40); c.cornerRadius = compact ? 17 : 20;
  c.backgroundColor = it[2] ? VIOLET : TILE; c.centerAlignContent();
  c.addSpacer(); addSym(c, it[2] ? 'checkmark' : it[0], compact ? 15 : 17, it[2] ? Color.white() : LIGHT); c.addSpacer();
  if (!compact) {
    col.addSpacer(4);
    const l = col.addText(it[1]); l.font = Font.semiboldSystemFont(11); l.textColor = it[2] ? Color.white() : MUTE; l.centerAlignText();
    const v = col.addText(it[3]); v.font = Font.boldRoundedSystemFont(11); v.textColor = it[2] ? LIGHT : MUTE; v.centerAlignText();
  }
}
if (fam === 'small') {
  for (const pair of [[0, 1], [2, 3]]) { const r = W.addStack(); r.addSpacer(); for (const k of pair) { goal(r, items[k], true); r.addSpacer(); } W.addSpacer(6); }
  const t = W.addText(doneCount + '/4 objectifs'); t.font = Font.semiboldSystemFont(11); t.textColor = MUTE; t.centerAlignText();
} else {
  const r = W.addStack(); for (const it of items) { r.addSpacer(); goal(r, it, false); } r.addSpacer();
  if (fam === 'large') {
    W.addSpacer(12);
    const t = W.addText(doneCount === 4 ? 'Journée complète, bravo !' : 'Encore ' + (4 - doneCount) + ' objectif' + (4 - doneCount > 1 ? 's' : '') + ' aujourd\'hui');
    t.font = Font.boldRoundedSystemFont(15); t.textColor = Color.white(); t.centerAlignText();
    if (games.length) { W.addSpacer(6); const g = W.addText('Parties du jour : ' + games.map(x => ({ V: '1', N: '½', D: '0' })[x]).join('  ')); g.font = Font.semiboldSystemFont(13); g.textColor = MUTE; g.centerAlignText(); }
  }
}
W.addSpacer();
if (st.at && fam !== 'small') { const u = W.addText('Mis à jour ' + new Date(st.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })); u.font = Font.systemFont(9); u.textColor = MUTE; u.rightAlignText(); }

Script.setWidget(W);
if (!CFG.runsInWidget) { try { if (fam === 'small') await W.presentSmall(); else await W.presentMedium(); } catch (e) {} }
} catch (err) {
  const E = new ListWidget(); E.backgroundColor = new Color('#17111f');
  const t = E.addText('Coach échecs'); t.font = Font.boldSystemFont(14); t.textColor = Color.white();
  E.addSpacer(6); const m = E.addText('Erreur : ' + String(err && err.message || err)); m.font = Font.systemFont(11); m.textColor = new Color('#f9a8b8');
  Script.setWidget(E); if (!CFG.runsInWidget) { try { await E.presentSmall(); } catch (e) {} }
}
Script.complete();
