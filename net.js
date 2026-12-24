// La table partagée. Aucun serveur à nous : les téléphones passent par un relais MQTT public,
// et tout ce qui y circule est chiffré avec une clé tirée du code de la table.
const RELAYS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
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
    if (!await answers(RELAYS[r])) continue;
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
  }

  async open() {
    const enc = new TextEncoder();
    const base = await crypto.subtle.importKey('raw', enc.encode(this.code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('crescendo-v1'), iterations: 150000 }, base, 384));
    this.topic = 'crescendo/' + [...bits.slice(0, 16)].map(b => b.toString(16).padStart(2, '0')).join('');
    this.key = await crypto.subtle.importKey('raw', bits.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']);
    this.connect();
  }

  // Une connexion neuve relit toujours l'état gardé par le relais.
  connect() {
    if (this.closed) return;
    this.client?.end(true);
    this.setOnline(false);
    const seen = this.seen = { game: false };
    const url = RELAYS[LETTERS.indexOf(this.code[0]) % RELAYS.length];
    const c = this.client = mqtt.connect(url, { protocolVersion: 5, keepalive: 20, reconnectPeriod: 1500, connectTimeout: 8000, clean: true });
    const mine = f => (...a) => { if (c === this.client && !this.closed) f(...a); };
    c.on('connect', mine(() => c.subscribe(this.topic + '/#', { qos: 1 }, mine(err => {
      if (err) return;
      this.setOnline(true);
      this.sit(this.me);
      setTimeout(mine(() => { this.ready = true; this.onChange(this); }), 1500);
      // Le relais a tout oublié (redémarrage) : on lui rend la partie.
      const kept = this.game;
      if (kept) setTimeout(mine(() => { if (!seen.game) this.play(kept); }), 3000);
    }))));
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
    if (name === 'jeu') { if (value) { this.game = value; this.seen.game = this.ready = true; } }
    else if (name.startsWith('j/')) {
      const id = name.slice(2);
      if (value) this.players.set(id, { ...value, id });
      else { this.players.delete(id); if (id === this.me.id) { this.close(); return this.onGone(); } }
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

  async send(name, value) {
    const c = this.client, text = value === null ? '' : await this.encrypt(value);
    if (c !== this.client || !this.online) return;
    c.publish(`${this.topic}/${name}`, text, { qos: 1, retain: true, properties: { messageExpiryInterval: KEEP } });
  }

  play(game) { return this.send('jeu', game); }
  sit(me) { this.me = me; return this.send('j/' + me.id, me); }
  remove(id) { return this.send('j/' + id, null); }
  close() { this.closed = true; const c = this.client; setTimeout(() => c?.end(), 300); }

  // Par ordre d'arrivée, le même sur tous les téléphones.
  list() { return [...this.players.values()].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)); }
}
