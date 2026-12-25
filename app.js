import { THEMES } from './themes.js';
import { ROUNDS, MIN, MAX, start, next, nextChef, canChange, moreThemes, pick, showAnswers, takeOver, reveal, isWrong } from './game.js';
import { Table, newCode, cleanCode, validCode } from './net.js';

const app = document.getElementById('app'), net = document.getElementById('net'), toast = document.getElementById('toast');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('crescendo:' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('crescendo:' + k, JSON.stringify(v)); } catch { /* navigation privée */ } },
};
const plural = (n, un, des) => `${n} ${n > 1 ? des : un}`;

let table = null;      // la table ouverte, ou null à l'accueil
let peek = null;       // clé de la manche dont je regarde le numéro
let chosen = null;     // ce que le chef a touché : un défi à jouer, ou un joueur à dévoiler
let busy = false;      // un geste est parti, on attend son retour

// ---------- Affichage : des blocs fixes, réécrits seulement quand leur contenu change,
// pour ne pas effacer une réponse en cours de frappe ----------
const SLOTS = ['tete', 'corps', 'numero', 'reponse', 'gens', 'actions', 'aide'];
const shown = {};
function paint(parts) {
  if (!document.getElementById('s-tete')) app.innerHTML = SLOTS.map(s => `<section id="s-${s}"></section>`).join('');
  for (const s of SLOTS) {
    const html = parts[s] || '';
    if (shown[s] !== html) { shown[s] = html; document.getElementById('s-' + s).innerHTML = html; }
  }
}

const wedge = n => {
  const x = n * 30, h = 26 * n / 10;
  return `<svg class="soufflet" viewBox="0 0 300 56" preserveAspectRatio="none" aria-hidden="true">
    ${n ? `<path class="plein" d="M0 28 ${x} ${28 - h}V${28 + h}z"/>` : ''}<path class="trait" d="M300 2 0 28 300 54"/></svg>`;
};

function strings(g) {
  const gap = 9, h = g.strings * gap + 6;
  const rows = Array.from({ length: g.strings }, (_, i) => {
    const y = 6 + i * gap;
    return i < g.strings - g.broken
      ? `<path d="M0 ${y}H350"/>`
      : `<path class="cassee" d="M0 ${y}H${70 + i * 9}c16 0 20 -9 12 -12s-14 6 -4 11M350 ${y}H${250 - i * 7}c-16 0 -20 9 -12 11s14 -6 4 -10"/>`;
  }).join('');
  const left = g.strings - g.broken;
  return `<svg class="cordes" viewBox="0 0 350 ${h}" role="img" aria-label="${plural(left, 'corde intacte', 'cordes intactes')} sur ${g.strings}">${rows}</svg>
    <p class="etat"><span>Manche ${g.round} sur ${ROUNDS}</span><span>${plural(left, 'corde intacte', 'cordes intactes')} sur ${g.strings}</span></p>`;
}

const rules = `<details><summary>Comment on joue</summary><ol>
  <li>Le chef choisit un défi parmi trois, ou parmi ceux que vous écrivez.</li>
  <li>Chacun reçoit un numéro secret, de 1 à 10. Tous les numéros sont différents.</li>
  <li>Invente une réponse aussi intense que ton numéro : 1 tout doux, 10 au maximum. Interdit de dire ton numéro, même par allusion.</li>
  <li>Les réponses restent cachées, puis s'affichent toutes ensemble quand tout le monde a répondu.</li>
  <li>Le chef répond aussi, puis dévoile tout le monde du plus petit au plus grand, lui compris.</li>
  <li>Un numéro plus petit que le précédent est une fausse note : une corde casse.</li>
  <li>Vous jouez ensemble. S'il reste une corde après ${ROUNDS} manches, c'est gagné. La baguette change de main à chaque manche.</li>
</ol></details>`;

function home(message) {
  const code = cleanCode(location.hash.slice(1)), invited = validCode(code), name = esc(store.get('nom') || '');
  net.hidden = true;
  paint({
    tete: `<h1 class="titre" aria-label="Crescendo">${[...'Crescendo'].map((c, i) => `<span aria-hidden="true" style="--i:${i}">${c}</span>`).join('')}</h1>${wedge(0)}`,
    corps: message ? `<p class="accroche">${esc(message)}</p>` : `<p class="accroche">Inventez des réponses, de la plus douce à la plus forte. Le chef doit les remettre dans l'ordre.</p>`,
    reponse: `<form data-form="${invited ? 'join' : 'create'}">
      <div class="champ"><label for="nom">Ton prénom</label><input id="nom" maxlength="14" autocomplete="given-name" enterkeyhint="go" value="${name}"></div>
      ${invited ? `<input type="hidden" id="code" value="${code}"><button class="grand">Rejoindre la table ${code}</button>
        <button type="button" class="lien" data-act="forget">Ouvrir une autre table</button>`
      : `<button class="grand">Ouvrir une table</button>`}</form>`,
    actions: invited ? '' : `<form data-form="join"><div class="champ"><label for="code">Tu as un code ?</label>
      <input id="code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" placeholder="Les 5 lettres de la table"></div>
      <button class="grand second">Rejoindre</button></form>`,
    aide: rules + `<p class="pied">De ${MIN} à ${MAX}, chacun sur son téléphone. Sans compte, rien à installer.</p>`,
  });
}

function qr(url) {
  const q = qrcode(0, 'M'); q.addData(url); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return `<svg class="qr" viewBox="0 0 ${n} ${n}" role="img" aria-label="QR code pour rejoindre la table" shape-rendering="crispEdges"><path d="${d}"/></svg>`;
}

const link = () => location.origin + location.pathname + '#' + table.code;
const mine = p => p.id === table.me.id;
const num = (g, id) => `<span class="num${g.nums[id] > 5 ? ' fort' : ''}" style="--n:${g.nums[id]}">${g.nums[id]}</span>`;
const answerOf = (g, id) => { const p = table.players.get(id); return p && p.key === g.key ? p.ans : undefined; };
const discreet = a => `<em>${a === undefined ? 'cherche encore' : 'a répondu'}</em>`;
const said = a => a === undefined ? '<em>cherche encore</em>' : a === '' ? '<em>répond à voix haute</em>' : `<q>${esc(a)}</q>`;
const who = (g, id) => `<strong>${esc(g.names[id])}</strong>${id === g.chef ? '<span class="chef">chef</span>' : ''}`;

function troubles(g) {
  const others = table.list().filter(p => !mine(p)), playing = g?.phase === 'manche' || g?.phase === 'choix';
  const takes = playing && g.chef !== table.me.id && g.seats.includes(table.me.id);
  return `<details><summary>Quelqu'un est parti ?</summary>
    ${takes ? `<button class="lien" data-act="baton">Diriger à la place de ${esc(g.names[g.chef])}</button>` : ''}
    ${others.map(p => `<div><button class="lien" data-act="kick" data-id="${esc(p.id)}">Retirer ${esc(p.name)}</button></div>`).join('')}
    <button class="lien" data-act="leave">Quitter la table</button></details>`;
}

const goLabel = (n, text) => n < MIN ? `Encore ${plural(MIN - n, 'personne', 'personnes')} pour jouer` : text;

function lobby() {
  const ps = table.list();
  paint({
    tete: `<h2>Code de la table</h2><p class="codegeant">${table.code}</p>${qr(link())}
      <button class="grand second" data-act="share">Envoyer le lien</button>`,
    gens: `<h2>${plural(ps.length, 'personne', 'personnes')} à la table</h2><ul class="gens">${ps.map((p, i) =>
      `<li><div class="ligne"><span><strong>${esc(p.name)}</strong>${mine(p) ? ' (toi)' : ''}${i >= MAX ? `<em>la table est pleine à ${MAX}</em>` : ''}</span></div></li>`).join('')}</ul>`,
    actions: `<button class="grand" data-act="start" ${ps.length < MIN ? 'disabled' : ''}>${goLabel(ps.length, 'Commencer la partie')}</button>
      ${ps.length === 1 ? '<p class="doux" style="margin-top:.6rem">Tu pensais trouver du monde ? Vérifie les lettres du code.</p>' : ''}`,
    aide: rules + troubles(null),
  });
}

function sequence(g) {
  return g.shown.map((id, i) => `<li><div class="ligne">${num(g, id)}<span>${who(g, id)}${said(answerOf(g, id) ?? '')}${isWrong(g, i) ? '<span class="fausse">Fausse note, une corde casse</span>' : ''}</span></div></li>`).join('');
}

// Les défis en jeu : les trois tirés, puis ceux que les joueurs ont écrits pour cette manche.
const optionsOf = g => [
  ...g.offers.map(i => ({ id: 'defi-' + i, theme: THEMES[i] })),
  ...table.list().filter(p => p.turn === g.turn && p.idea).map(p => ({ id: 'idee-' + p.id, theme: p.idea, by: mine(p) ? 'toi' : p.name })),
];

function choosing(g) {
  const me = table.me.id, chef = g.chef === me, options = optionsOf(g);
  if (chosen && !options.some(o => o.id === chosen)) chosen = null;
  const wrote = table.players.get(me)?.turn === g.turn && table.players.get(me)?.idea;
  const text = o => `<span><strong>${esc(o.theme[0])}</strong><em>1 : ${esc(o.theme[1])}</em><em>10 : ${esc(o.theme[2])}</em>${o.by ? `<span class="chef par">proposé par ${esc(o.by)}</span>` : ''}</span>`;
  paint({
    tete: strings(g),
    corps: `<h1 class="theme">${chef ? 'Choisis le défi' : `${esc(g.names[g.chef])} choisit le défi`}</h1>
      <p class="doux" style="margin-bottom:.6rem">${chef ? 'Tout le monde voit cette liste, demande l\'avis des autres.' : 'Dis lequel te fait envie, ou écris le tien.'}</p>
      <ul class="gens defis">${options.map(o => chef
        ? `<li><button class="ligne" data-act="choose" data-id="${esc(o.id)}" aria-pressed="${chosen === o.id}">${text(o)}</button></li>`
        : `<li><div class="ligne">${text(o)}</div></li>`).join('')}</ul>`,
    numero: chef ? `<button class="grand" data-act="pick" ${chosen ? '' : 'disabled'}>${chosen ? 'Jouer ce défi' : 'Touche un défi de la liste'}</button>
      <button class="grand second" data-act="more">Trois autres défis</button>` : '',
    reponse: wrote ? '<button class="lien" data-act="unwrite">Retirer mon défi</button>'
      : `<details><summary>Écrire un défi</summary><form data-form="idea" data-turn="${g.turn}">
        <div class="champ"><label for="i-ask">Le défi</label><input id="i-ask" maxlength="90" autocomplete="off" placeholder="Une excuse pour rater le repas de Noël"></div>
        <div class="champ"><label for="i-low">Un 1, c'est…</label><input id="i-low" maxlength="50" autocomplete="off" placeholder="personne ne se vexe"></div>
        <div class="champ"><label for="i-high">Un 10, c'est…</label><input id="i-high" maxlength="50" autocomplete="off" placeholder="on ne t'invite plus jamais"></div>
        <button class="grand second">Proposer ce défi</button></form></details>`,
    aide: rules + troubles(g),
  });
}

function playing(g) {
  const me = table.me.id, seated = g.seats.includes(me), chef = g.chef === me, [ask, low, high] = g.theme;
  const seen = seated && (peek === g.key || g.shown.includes(me)), n = g.nums[me], ans = answerOf(g, me);
  const left = g.seats.filter(id => !g.shown.includes(id)), missing = left.filter(id => answerOf(g, id) === undefined);
  if (chosen && !left.includes(chosen)) chosen = null;
  // Personne ne voit les réponses des autres avant que tout le monde ait répondu.
  const open = g.open === g.key || g.shown.length > 0 || !missing.length, line = id => (open ? said : discreet)(answerOf(g, id));
  const late = missing.map(id => esc(g.names[id])).join(', ');
  const waiting = missing.length ? `Pas encore de réponse : ${late}.${open ? '' : ' Les réponses s\'afficheront toutes ensemble.'}` : 'Tout le monde a répondu.';
  paint({
    tete: strings(g),
    corps: `<h1 class="theme">${esc(ask)}</h1>${wedge(seen ? n : 0)}
      <div class="bornes"><span><b>1</b>${esc(low)}</span><span><b>10</b>${esc(high)}</span></div>
      ${chef && canChange(g) ? '<button class="lien" data-act="more">Changer de défi</button>' : ''}`,
    numero: !seated ? '<p class="accroche">La manche est en cours. Tu joues dès la prochaine.</p>'
      : seen ? `<button class="carte vue${n > 5 ? ' fort' : ''}" style="--n:${n}" data-act="peek" aria-label="Ton numéro est ${n}. Touche pour le cacher."><b>${n}</b></button>`
      : '<button class="carte" data-act="peek">Touche pour voir ton numéro</button>',
    reponse: !seated ? '' : ans === undefined
      ? `<form data-form="answer" data-key="${g.key}"><label for="rep">Ta réponse</label><div class="rep"><input id="rep" maxlength="120" autocomplete="off" enterkeyhint="send"><button class="grand">Envoyer</button></div>
        <button type="button" class="lien" data-act="aloud">Je la dis à voix haute</button></form>`
      : g.shown.includes(me) ? '' : `<p class="dit">${ans !== '' ? `Ta réponse : «&nbsp;${esc(ans)}&nbsp;»` : open ? 'À toi de dire ta réponse à voix haute.' : 'Garde ta réponse pour toi, tu la diras quand tout le monde sera prêt.'}</p>${open ? '' : '<button class="lien" data-act="edit">Modifier</button>'}`,
    gens: `${g.shown.length ? `<h2>Déjà dévoilés</h2><ul class="gens" style="margin-bottom:1.5rem">${sequence(g)}</ul>` : ''}
      <h2>${chef ? (!open ? 'Tu diriges' : g.shown.length ? 'Qui vient juste après ?' : 'Tu diriges. Qui a le plus petit numéro ?') : `${esc(g.names[g.chef])} dirige`}</h2>
      <p class="doux" style="margin-bottom:.6rem">${waiting}</p>
      <ul class="gens">${left.map(id => chef && open
        ? `<li><button class="ligne" data-act="choose" data-id="${esc(id)}" aria-pressed="${chosen === id}"><span>${who(g, id)}${id === me ? ' (toi)' : ''}${line(id)}</span></button></li>`
        : `<li><div class="ligne"><span>${who(g, id)}${id === me ? ' (toi)' : ''}${line(id)}</span></div></li>`).join('')}</ul>`,
    actions: !chef ? '' : !open ? `<button class="grand second" data-act="open">Afficher les réponses sans attendre ${late}</button>`
      : `<button class="grand" data-act="reveal" ${chosen ? '' : 'disabled'}>${chosen ? `Dévoiler ${chosen === me ? 'mon numéro' : esc(g.names[chosen])}` : "Choisis quelqu'un dans la liste"}</button>`,
    aide: rules + troubles(g),
  });
}

function wrongs(g) { return g.shown.filter((_, i) => isWrong(g, i)).length; }

function between(g) {
  const ps = table.list(), w = wrongs(g), chef = ps.length ? nextChef(g, ps) : null;
  paint({
    tete: strings(g),
    corps: `<h1 class="verdict">${w ? plural(w, 'fausse note', 'fausses notes') : 'Accord parfait'}</h1><p class="doux">${esc(g.theme[0])}</p>`,
    gens: `<ul class="gens">${sequence(g)}</ul>`,
    actions: `<button class="grand" data-act="next" ${ps.length < MIN ? 'disabled' : ''}>${goLabel(ps.length, 'Manche suivante')}</button>
      ${chef ? `<p class="doux" style="margin-top:.6rem">${chef === table.me.id ? 'Tu prends la baguette.' : `${esc(table.players.get(chef).name)} prend la baguette.`}</p>` : ''}`,
    aide: rules + troubles(g),
  });
}

function over(g) {
  const ps = table.list(), left = g.strings - g.broken;
  const [title, text] = !left ? ['Silence dans la salle', `Plus une seule corde à la manche ${g.round}. Vous connaissez la partition, rejouez-la.`]
    : left === g.strings ? ['Ovation debout', 'Cinq manches sans une fausse note. Le public refuse de partir.']
    : left * 2 >= g.strings ? ['Beau concert', `Il vous reste ${plural(left, 'corde', 'cordes')} sur ${g.strings}. Le public applaudit.`]
    : ['Gagné de justesse', `Il vous reste ${plural(left, 'corde', 'cordes')} sur ${g.strings}. Ça grinçait, mais vous êtes allés au bout.`];
  paint({
    tete: strings(g),
    corps: `<h1 class="verdict">${title}</h1><p class="accroche">${text}</p>`,
    gens: `<h2>Dernière manche</h2><p class="doux" style="margin-bottom:.6rem">${esc(g.theme[0])}</p><ul class="gens">${sequence(g)}</ul>`,
    actions: `<button class="grand" data-act="start" ${ps.length < MIN ? 'disabled' : ''}>${goLabel(ps.length, 'Rejouer')}</button>`,
    aide: rules + troubles(g),
  });
}

function render() {
  if (!table) return home();
  const g = table.game;
  net.hidden = table.online; net.textContent = table.ready ? 'Connexion perdue, on te reconnecte…' : 'Connexion à la table…';
  if (!table.ready) return paint({ corps: `<p class="accroche">Table ${table.code}</p>` });
  if (g) store.set('partie:' + table.code, { at: Date.now(), game: g });
  (!g ? lobby : { choix: choosing, manche: playing, bilan: between, fin: over }[g.phase])(g);
}

// ---------- Gestes ----------
let toastTimer;
function say(text) { toast.textContent = text; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toast.textContent = ''; }, 3500); }

function sit(change) { const me = { ...table.me, ...change }; store.set('moi:' + table.code, me); return table.sit(me); }

function enter(code, name) {
  store.set('nom', name);
  const before = store.get('moi:' + code), kept = store.get('partie:' + code);
  const me = { id: before?.id || crypto.randomUUID().slice(0, 8), at: before?.at || Date.now(), key: before?.key, ans: before?.ans, turn: before?.turn, idea: before?.idea, name };
  store.set('moi:' + code, me); store.set('table', code);
  history.replaceState(null, '', '#' + code);
  peek = chosen = null; busy = false;
  table = new Table(code, me, () => { busy = false; render(); }, () => leave('Tu as quitté la table.'));
  if (kept && Date.now() - kept.at < 6 * 3600e3) table.game = kept.game;
  render(); table.open(); awake();
}

function leave(message) { table = null; store.set('table', null); history.replaceState(null, '', location.pathname); home(message); }

// Un geste sur la partie part de l'état affiché ; l'écran change quand le relais l'a confirmé.
function play(f) {
  if (busy) return;
  if (!table.online) return say('Pas de connexion. Attends un instant.');
  const g = f(table.game);
  if (!g || g === table.game) return;
  busy = true; setTimeout(() => { busy = false; }, 3000);
  table.play(g);
}

const acts = {
  start: () => play(g => table.list().length >= MIN && start(table.list(), g?.used)),
  next: () => play(g => table.list().length >= MIN && g.phase === 'bilan' && next(g, table.list())),
  more: () => play(moreThemes),
  pick: () => { const o = optionsOf(table.game).find(o => o.id === chosen); if (o) play(g => pick(g, o.theme)); },
  unwrite: () => write(null),
  open: () => play(showAnswers),
  baton: () => play(g => takeOver(g, table.me.id)),
  reveal: () => { const id = chosen; if (id) play(g => reveal(g, id)); },
  choose: id => { chosen = chosen === id ? null : id; render(); },
  peek: () => { peek = peek === table.game.key ? null : table.game.key; render(); },
  aloud: () => answer(''),
  edit: () => answer(undefined),
  kick: id => { const p = table.players.get(id); if (p && confirm(`Retirer ${p.name} de la table ?`)) table.remove(id); },
  leave: () => { 
    if (!confirm('Quitter la table ?')) return;
    if (table.online) table.remove(table.me.id); else { table.close(); leave('Tu as quitté la table.'); }
  },
  forget: () => { history.replaceState(null, '', location.pathname); home(); },
  async share() {
    const url = link();
    if (navigator.share) { try { await navigator.share({ title: 'Crescendo', text: `Rejoins ma table Crescendo, code ${table.code}`, url }); } catch { /* annulé */ } return; }
    try { await navigator.clipboard.writeText(url); say('Lien copié'); } catch { say(url); }
  },
};

function answer(ans) {
  if (!table.online) return say('Pas de connexion. Attends un instant.');
  sit({ key: table.game.key, ans });
}

function write(idea) {
  if (!table.online) return say('Pas de connexion. Attends un instant.');
  sit({ turn: table.game.turn, idea });
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled) acts[b.dataset.act](b.dataset.id);
});

document.addEventListener('submit', async e => {
  e.preventDefault();
  const kind = e.target.dataset.form;
  if (kind === 'answer') {
    const text = document.getElementById('rep').value.trim();
    return text ? answer(text) : say('Écris ta réponse, ou dis-la à voix haute.');
  }
  if (kind === 'idea') {
    const idea = ['i-ask', 'i-low', 'i-high'].map(id => document.getElementById(id).value.trim());
    return idea.every(Boolean) ? write(idea) : say('Remplis les trois cases : le défi, le 1 et le 10.');
  }
  const field = document.getElementById('nom'), name = field.value.trim();
  if (!name) { field.focus(); return say('Écris ton prénom.'); }
  if (kind === 'join') {
    const code = cleanCode(document.getElementById('code').value);
    return validCode(code) ? enter(code, name) : say('Le code fait 5 lettres, sans I ni O.');
  }
  const b = e.target.querySelector('.grand'); b.disabled = true; b.textContent = 'Ouverture de la table…';
  const code = await newCode();
  if (code) return enter(code, name);
  b.disabled = false; b.textContent = 'Ouvrir une table';
  say('Aucun relais ne répond. Vérifie ta connexion ou change de réseau.');
});

// ---------- Le téléphone s'endort, revient ----------
let lock, hiddenAt = 0;
async function awake() { try { lock = await navigator.wakeLock?.request('screen'); } catch { /* refusé */ } }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (!table) return;
  awake();
  if (Date.now() - hiddenAt > 5000 && table.key) table.connect();
});
addEventListener('online', () => { if (table?.key) table.connect(); });
addEventListener('hashchange', () => { if (!table) home(); else if (cleanCode(location.hash.slice(1)) !== table.code) location.reload(); });

// Rechargement en pleine partie : on reprend sa place.
const again = store.get('table'), hash = cleanCode(location.hash.slice(1));
if (again && again === hash && store.get('nom')) enter(again, store.get('nom')); else home();
