// Les règles, sans écran ni réseau : chaque fonction prend une partie et en rend une nouvelle.
import { THEMES } from './themes.js';

export const ROUNDS = 5, MIN = 3, MAX = 8;

const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;

export function shuffle(xs) {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function pickTheme(used) {
  const all = THEMES.map((_, i) => i), free = all.filter(i => !used.includes(i));
  const pool = free.length ? free : all;
  return pool[rnd(pool.length)];
}

const newKey = () => String(rnd(4294967295));

function withTheme(g) {
  const theme = pickTheme(g.used);
  return { ...g, theme, used: [...g.used, theme].slice(-THEMES.length + 1), key: newKey() };
}

function deal(g, players) {
  const cards = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  return withTheme({
    ...g, phase: 'manche', shown: [],
    names: Object.fromEntries(g.seats.map(id => [id, players.find(p => p.id === id).name])),
    nums: Object.fromEntries(g.seats.map((id, i) => [id, cards[i]])),
  });
}

// players : [{id, name}] dans l'ordre d'arrivée
export function start(players, used = []) {
  const seats = shuffle(players.slice(0, MAX).map(p => p.id));
  return deal({ round: 1, seats, chef: seats[0], strings: seats.length, broken: 0, used }, players);
}

export function nextChef(g, players) {
  const here = id => players.some(p => p.id === id), n = g.seats.length, at = g.seats.indexOf(g.chef);
  for (let i = 1; i <= n; i++) { const id = g.seats[(at + i) % n]; if (here(id)) return id; }
  return players[0].id;
}

export function next(g, players) {
  const stay = g.seats.filter(id => players.some(p => p.id === id));
  const fresh = players.map(p => p.id).filter(id => !stay.includes(id));
  return deal({ ...g, round: g.round + 1, chef: nextChef(g, players), seats: [...stay, ...fresh].slice(0, MAX) }, players);
}

export const otherTheme = g => g.phase === 'manche' && !g.shown.length ? withTheme(g) : g;

// Le chef n'attend plus les retardataires. La clé change avec le thème, et tout se recache.
export const showAnswers = g => ({ ...g, open: g.key });

export const takeOver = (g, id) => g.seats.includes(id) ? { ...g, chef: id } : g;

// Fausse note : la carte dévoilée est plus petite que la précédente.
export const isWrong = (g, i) => i > 0 && g.nums[g.shown[i]] < g.nums[g.shown[i - 1]];

export function reveal(g, id) {
  if (g.phase !== 'manche' || !g.seats.includes(id) || g.shown.includes(id)) return g;
  const shown = [...g.shown, id], h = { ...g, shown };
  const broken = g.broken + (isWrong(h, shown.length - 1) ? 1 : 0);
  const done = shown.length === g.seats.length;
  const phase = broken >= g.strings || (done && g.round >= ROUNDS) ? 'fin' : done ? 'bilan' : 'manche';
  return { ...h, broken, phase };
}
