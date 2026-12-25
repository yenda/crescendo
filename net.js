// La table partagée. Aucun serveur à nous : les téléphones passent par un relais MQTT public,
// et tout ce qui y circule est chiffré avec une clé tirée du code de la table.
// `keeps` : le relais garde le dernier état, et sait l'oublier. Au second, qui n'oublie pas,
// on ne laisse rien : les téléphones se répètent la partie. (public/public est son accès libre.)
const RELAYS = [
  { url: 'wss://broker.hivemq.com:8884/mqtt', keeps: true, options: { protocolVersion: 5 } },
  { url: 'wss://public.cloud.shiftr.io', keeps: false, options: { protocolVersion: 4, username: 'public', password: 'public' } },
];
const BEAT = 4000, SILENT = 25000;
const KEEP = 24 * 3600; // le relais oublie la table un jour après le dernier geste
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // sans I ni O, qui se confondent avec 1 et 0

export const cleanCode = s => (s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
export const validCode = s => s.length === 5 && [...s].every(c => LETTERS.includes(c));

const answers = url => new Promise(ok => {
  const ws = new WebSocket(url, 'mqtt'), end = v => { clearTimeout(t); ws.close(); ok(v); };
  const t = setTimeout(() => end(false), 5000);
  ws.onopen = () => end(true);
  ws.onerror = () => end(false);
});

// La première lettre du code dit quel relais utiliser : tout le monde arrive au même endroit.
export async function newCode() {
  for (let r = 0; r < RELAYS.length; r++) {
    if (!await answers(RELAYS[r].url)) continue;
    const pick = xs => xs[crypto.getRandomValues(new Uint32Array(1))[0] % xs.length];
    const first = pick([...LETTERS].filter((_, i) => i % RELAYS.length === r));
    return first + Array.from({ length: 4 }, () => pick(LETTERS)).join('');
  }
  return null;
}

const b64 = u8 => btoa(String.fromCharCode(...u8));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export class Table {
  // onChange(table) à chaque changement ; onGone() quand on n'est plus à la table
  constructor(code, me, onChange, onGone) {
    Object.assign(this, { code, me, onChange, onGone });
    this.players = new Map(); this.game = undefined; this.online = false; this.ready = false;
    this.queue = Promise.resolve();
    this.gone = new Set(); // partis : un message en retard ne les fait pas revenir
    this.heard = 0; // nombre d'états de partie reçus
  }

  async open() {
    const enc = new TextEncoder();
    const base = await crypto.subtle.importKey('raw', enc.encode(this.code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('crescendo-v2'), iterations: 150000 }, base, 384));
    this.topic = 'crescendo/' + [...bits.slice(0, 16)].map(b => b.toString(16).padStart(2, '0')).join('');
    this.key = await crypto.subtle.importKey('raw', bits.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']);
    this.connect();
  }

  // Une connexion neuve relit l'état gardé par le relais, ou le redemande aux autres téléphones.
  connect() {
    if (this.closed) return;
    this.client?.end(true);
    this.setOnline(false);
    const { url, keeps, options } = RELAYS[LETTERS.indexOf(this.code[0]) % RELAYS.length];
    this.keeps = keeps;
    const c = this.client = mqtt.connect(url, { ...options, keepalive: 20, reconnectPeriod: 1500, connectTimeout: 8000, clean: true });
    const mine = f => (...a) => { if (c === this.client && !this.closed) f(...a); };
    c.on('connect', mine(() => { const heard = this.heard, seen = this.seen = new Set(); c.subscribe(this.topic + '/#', { qos: 1 }, mine(err => {
      if (err) return;
      this.setOnline(true);
      this.sit(this.me);
      this.hello(true);
      // Un relais qui ne garde rien peut aussi perdre un message : on se répète, tout se rattrape.
      clearInterval(this.beat);
      this.beat = setInterval(mine(() => { if (this.online && !this.keeps) { this.hello(false); this.onChange(this); } }), BEAT);
      setTimeout(mine(() => { this.ready = true; this.onChange(this); }), 1500);
      // Le relais a tout oublié (redémarrage) : on lui rend la partie.
      const kept = this.game;
      if (kept) setTimeout(mine(() => { if (this.heard === heard) this.send('jeu', kept); }), 3000);
      // Parti pendant notre absence : un relais qui garde l'état ne le connaît plus.
      setTimeout(mine(() => {
        if (this.seen !== seen || !this.keeps || !this.online) return;
        for (const id of [...this.players.keys()]) if (!seen.has(id)) this.players.delete(id);
        this.onChange(this);
      }), 3000);
    })); }));
    c.on('message', mine((topic, payload) => {
      const text = payload.toString();
      this.queue = this.queue.then(() => this.receive(topic.slice(this.topic.length + 1), text)).catch(() => {});
    }));
    c.on('close', mine(() => this.setOnline(false)));
    c.on('error', () => {});
  }

  setOnline(v) { if (this.online !== v) { this.online = v; this.onChange(this); } }

  async receive(name, text) {
    if (this.closed) return;
    const value = text ? await this.decrypt(text) : null;
    if (name === 'jeu') {
      if (!value) return;
      this.heard++; this.ready = true;
      if ((value.rev || 0) >= (this.game?.rev || 0)) this.game = value; // jamais de retour en arrière
    } else if (name === 'coucou') {
      // Quelqu'un arrive ou revient : on se présente, et l'un de nous lui renvoie la partie.
      if (!value || value.id === this.me.id) return;
      if (value.first) this.gone.delete(value.id);
      if (this.gone.has(value.id)) return;
      this.players.set(value.id, { ...value.me, last: Date.now() }); this.seen.add(value.id);
      const heard = this.heard, behind = value.rev < (this.game?.rev || 0);
      setTimeout(() => {
        if (this.closed) return;
        if (value.first) this.hello(false);
        if (behind && this.heard === heard) this.send('jeu', this.game);
      }, 100 + Math.random() * 500);
    } else if (name.startsWith('j/')) {
      const id = name.slice(2); this.seen.add(id);
      if (value) { this.gone.delete(id); this.players.set(id, { ...value, id, last: Date.now() }); }
      else { this.players.delete(id); this.gone.add(id); if (id === this.me.id) { this.close(); return this.onGone(); } }
    }
    this.onChange(this);
  }

  async encrypt(value) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, new TextEncoder().encode(JSON.stringify(value)));
    return b64(iv) + '.' + b64(new Uint8Array(data));
  }

  async decrypt(text) {
    const [iv, data] = text.split('.').map(unb64);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, this.key, data)));
  }

  async send(name, value, retain = true) {
    const c = this.client, text = value === null ? '' : await this.encrypt(value);
    if (c !== this.client || !this.online) return;
    c.publish(`${this.topic}/${name}`, text, this.keeps ? { qos: 1, retain, properties: { messageExpiryInterval: KEEP } } : { qos: 1 });
  }

  hello(first) { return this.send('coucou', { id: this.me.id, me: this.me, rev: this.game?.rev || 0, first }, false); }
  play(game) { return this.send('jeu', { ...game, rev: (this.game?.rev || 0) + 1 }); }
  sit(me) { this.me = me; return this.send('j/' + me.id, me); }
  remove(id) { return this.send('j/' + id, null); }
  close() { this.closed = true; clearInterval(this.beat); const c = this.client; setTimeout(() => c?.end(), 300); }

  // Par ordre d'arrivée, le même sur tous les téléphones. Sans mémoire du relais, un long silence vaut un départ.
  list() {
    const here = p => this.keeps || p.id === this.me.id || Date.now() - p.last < SILENT;
    return [...this.players.values()].filter(here).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
  }
}
