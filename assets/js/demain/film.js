/* ---------- « Et demain ? » : les images calculées à l'avance ----------
   Les neuf scènes ont été calculées image par image dans Blender, avec de vraies lumières. Ici, le défilement
   choisit l'image à montrer, en avant comme en arrière. Le drone est un calque transparent posé en direct
   sur le panorama de Toulon : il peut passer à droite du texte ou au-dessus, selon l'écran. */
import * as THREE from "./three.js";
import { borne, doux, mele } from "./outils.js";

/* ---------- Un film dont chaque image se décode à la demande ---------- */
class Film {
  constructor(r, table, url, places = 14) {
    this.r = r; this.t = table; this.n = table.n; this.x = table.x || null; this.url = url; this.cles = new Set(table.k); this.cache = new Map(); this.route = new Set(); this.tete = -9; this.voulu = 0; this.sens = 1; this.montree = null;
    this.places = Array.from({ length: places }, () => this.texture());
  }
  texture() { const t = new THREE.Texture(); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; return t; }
  async charger(avance) {
    const rep = await fetch(this.url); if (!rep.ok) throw new Error(this.url + " " + rep.status);
    const lect = rep.body?.getReader(), total = this.t.o; if (!lect) this.b = new Uint8Array(await rep.arrayBuffer());
    else { const b = new Uint8Array(total); let p = 0; for (;;) { const { done, value } = await lect.read(); if (done) break; b.set(value, p); p += value.length; avance?.(p / total); } this.b = b; }
    await this.ouvrir();
  }
  async ouvrir() {
    const d = atob(this.t.desc), description = new Uint8Array(d.length); for (let i = 0; i < d.length; i++) description[i] = d.charCodeAt(i);
    this.conf = { codec: this.t.codec, codedWidth: this.t.l, codedHeight: this.t.h, description, optimizeForLatency: true };
    if (typeof VideoDecoder === "function") { const ok = await VideoDecoder.isConfigSupported(this.conf).catch(() => null); if (ok?.supported) { this.pret = true; return; } }
    /* Navigateur sans décodeur à la demande : une vidéo ordinaire, que l'on déplace à la bonne image */
    const v = (this.video = document.createElement("video")); v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = this.url; await new Promise((ok, non) => { v.onloadeddata = ok; v.onerror = () => non(new Error("vidéo " + this.url)); });
    v.onseeked = () => { this.ranger(this.vise, v); this.cherche = false; this.pomper(); }; this.pret = true; this.viser(this.voulu);
  }
  decodeur() {
    this.dec = new VideoDecoder({ output: (f) => { const i = Math.round(f.timestamp / 1000); this.route.delete(i); const e = (i - this.voulu) * this.sens; if (!this.cache.size || (e >= -1 && e < this.places.length * .7)) this.ranger(i, f); /* une image déjà dépassée ne sert plus */ f.close(); this.pomper(); }, error: (e) => { console.warn("Film :", e.message); this.route.clear(); this.tete = -9; if ((this.pannes = (this.pannes || 0) + 1) < 4) this.decodeur(); } });
    this.dec.configure(this.conf); this.route.clear(); this.tete = -9;
  }
  /* L'image décodée prend la place de la plus éloignée du moment présent */
  ranger(i, source) {
    let t = this.cache.get(i); if (!t) { t = this.places.find((x) => x.im === undefined); if (!t) { let loin = -1; for (const [k, x] of this.cache) { const e = Math.abs(k - this.voulu); if (e > loin && x !== this.montree) { loin = e; t = x; } } this.cache.delete(t.im); } }
    t.im = i; t.image = source; t.needsUpdate = true; this.r.initTexture(t); t.image = { width: this.t.l, height: this.t.h }; this.cache.set(i, t);
  }
  /* Loin de l'écran, un film rend sa mémoire ; il se rouvre tout seul quand on y revient */
  dormir() { if (this.video || (!this.dec && !this.cache.size)) return; clearTimeout(this.garde); if (this.dec) { if (this.dec.state !== "closed") this.dec.close(); this.dec = null; } this.route.clear(); this.tete = -9; this.cache.clear(); this.montree = null; for (const t of this.places) { t.dispose(); t.im = undefined; } }
  /* Des images ont pu être ajoutées entre celles d'origine : table.x donne la place de chacune, comptée en images d'origine.
     Toute l'histoire parle en images d'origine ; rang() donne l'image réelle, viser() la fait venir */
  get duree() { return this.x ? this.x.at(-1) + 1 : this.n; }
  rang(v) { const X = this.x; if (!X) return borne(v, 0, this.n - 1); let a = 0, b = X.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (X[m] <= v) a = m; else b = m; } return a + borne((v - X[a]) / (X[b] - X[a])); }
  demander(v) { this.viser(this.rang(v)); }
  viser(i) { i = borne(Math.round(i), 0, this.n - 1); if (i !== this.voulu) this.sens = i > this.voulu ? 1 : -1; this.voulu = i; if (this.pret) { if (!this.dec && !this.video) this.decodeur(); this.pomper(); } }
  pomper() {
    const i = this.voulu, s = this.sens; if (this.video) { if (this.cherche) return; const k = [i, i + s, i + 2 * s].find((x) => x >= 0 && x < this.n && !this.cache.has(x)); if (k === undefined) return; this.cherche = true; this.vise = k; this.video.currentTime = (k + .5) / 24; return; }
    if (!this.dec || this.dec.state !== "configured" || this.dec.decodeQueueSize > 8 || this.route.size > 12) return;
    const k = [i, i + s, i + 2 * s, i + 3 * s, i - s].find((x) => x >= 0 && x < this.n && !this.cache.has(x) && !this.route.has(x)); if (k === undefined) return;
    let cle = k; while (!this.cles.has(cle)) cle--; const de = this.tete >= cle && this.tete < k ? this.tete + 1 : cle;
    for (let x = de; x <= k; x++) { this.route.add(x); this.dec.decode(new EncodedVideoChunk({ type: this.cles.has(x) ? "key" : "delta", timestamp: x * 1000, data: this.b.subarray(this.t.p[x], this.t.p[x] + this.t.t[x]) })); }
    this.tete = k; clearTimeout(this.garde); this.garde = setTimeout(() => { if (!this.route.size || this.dec.state !== "configured") return; const parties = [...this.route]; this.tete = -9; this.dec.flush().then(() => { parties.forEach((x) => this.route.delete(x)); this.pomper(); }).catch(() => {}); }, 160); /* certains décodeurs gardent la dernière image : on la réclame */
  }
  /* La texture la plus proche de l'image demandée (l'exacte presque toujours) */
  image(v) { this.demander(v); const i = this.voulu; let t = this.cache.get(i); if (!t) { let e = 1e9; for (const [k, x] of this.cache) { const d = Math.abs(k - i); if (d < e) { e = d; t = x; } } } if (t) this.montree = t; return t || null; }
}

/* ---------- Les passes d'affichage ---------- */
const SOMMET = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const COMMUN = `
  varying vec2 v; uniform float ratio, flash, noir, blanc, temps; uniform vec3 tf;
  float bruit(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + temps) * 43758.5453); }
  /* Éblouissement, fondu vers le blanc de la page et grain : comme dans les scènes précédentes */
  vec3 finir(vec3 c){
    vec2 o = v - .5; float fl = flash * mix(1. - smoothstep(.02, .62, length(o * vec2(ratio, 1.))), 1., flash * flash), b = pow(blanc * mix(1. - smoothstep(.05, .75, length(o * vec2(ratio, 1.))), 1., blanc), 2.);
    vec3 e = 1. - exp(-tf * 9. * fl * fl * fl); c = 1. - (1. - c) * (1. - e); c = 1. - (1. - c) * (1. - vec3(.93, 1., 1.) * clamp(b * 1.6, 0., 1.));
    c += (bruit(v * 997.) - .5) * .030 * (1. - .6 * dot(c, vec3(.33))); c *= 1. - noir; return mix(c, vec3(.9725, .9843, .9843), smoothstep(.5, 1., blanc));
  }`;
const passe = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms: { ratio: { value: 1 }, flash: { value: 0 }, noir: { value: 0 }, blanc: { value: 0 }, temps: { value: 0 }, tf: { value: new THREE.Color() }, ...uniforms }, vertexShader: SOMMET, fragmentShader: COMMUN + fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });

/* Les cinq dernières scènes. Sur un écran en hauteur, le cadre suit le sujet : [avancée, place du sujet de 0 à 1] */
const SUITE = ["batterie", "port", "recharge", "zero", "matin"];
const SUIVI = {
  lampe: [[0, .52], [.25, .6], [.42, .67], [.75, .64], [.92, .56], [1, .5]],
  fil: [[0, .5], [1, .5]],
  inventions: [[0, .5], [.03, .67], [.97, .67], [1, .67]],
  batterie: [[0, .45], [.2, .5], [.42, .58], [.47, .5], [.55, .36], [.66, .45], [.74, .52], [.8, .48], [.87, .76], [.94, .5], [1, .5]],
  port: [[0, .56], [.24, .6], [.32, .64], [.4, .85], [.46, .62], [.53, .6], [.62, .64], [.7, .63], [.78, .55], [.84, .5], [.9, .72], [1, .56]],
  recharge: [[0, .55], [.22, .5], [.32, .82], [.37, .7], [.425, .37], [.48, .75], [.56, .6], [.63, .62], [.7, .48], [1, .5]],
  zero: [[0, .5], [.1, .46], [.21, .5], [.27, .4], [.35, .42], [.42, .24], [.48, .42], [.8, .42], [.88, .36], [1, .52]],
  matin: [[0, .3], [.45, .35], [.72, .78], [1, .74]],
};
/* Les plans de voyage, au début et à la fin */
const BORDS = { sortie: [.5, .5], vport: [.5, .5], aport: [.5, .56], dport: [.56, .5], vville: [.5, .5], aville: [.5, .5], borne: [.5, .55], liaison: [.5, .5], envol: [.52, .3] };
const suivre = (K, p) => { let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++; const [a, x] = K[i], [b, y] = K[i + 1]; return mele(x, y, doux(a, b, p)); };

export class SceneFilms {
  constructor(rendu, mag, films, telephone) {
    this.rendu = rendu; this.films = films; this.tel = telephone; /* Téléphone tenu droit : des films en hauteur, plus légers, où le cadre suit déjà le sujet. Une tablette garde les films entiers */
    const droit = telephone && innerWidth < innerHeight * .72, nouveau = (n, places) => { const u = films[n + "-p"] && (n === "drone" ? telephone : droit) ? "-p" : ""; return new Film(rendu.r, films[n + u], mag.base + "films/" + n + u + ".mp4", places); };
    this.lampe = nouveau("lampe", 12); this.inventions = nouveau("inventions", 12); this.ville = nouveau("ville", 12); this.drone = nouveau("drone", telephone ? 10 : 12); this.mer = nouveau("mer", 12); for (const n of SUITE) this[n] = nouveau(n, 12); this.tous = ["lampe", "inventions", "ville", "drone", "mer", ...SUITE]; this.attente = new Promise((r) => (this.ouvrirSuite = r));
    this.fixes = Object.fromEntries(["lampe", "inventions", "ville", "drone", "mer", ...SUITE].map((n) => [n, mag.image("films/" + n + "-attente.webp")])); this.pano = mag.image("films/panorama.webp"); this.pano.wrapS = THREE.RepeatWrapping; this.rien = new THREE.DataTexture(new Uint8Array(4), 1, 1); this.rien.needsUpdate = true; for (const t of [this.pano, ...Object.values(this.fixes)]) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.anisotropy = 1; }
    this.mVille = passe({ a: { value: null }, b: { value: null }, cadreA: { value: new THREE.Vector4() }, cadreB: { value: new THREE.Vector4() }, zoom: { value: 1 }, but: { value: new THREE.Vector2(.5, .5) }, file: { value: 0 }, fondu: { value: 0 }, eau: { value: -1 }, t: { value: 0 }, haut: { value: 0 } }, `
      uniform sampler2D a, b; uniform vec4 cadreA, cadreB; uniform vec2 but; uniform float zoom, file, fondu, eau, t, haut;
      vec2 miroir(vec2 u){ u = abs(u); return 1. - abs(1. - mod(u, 2.)); }
      vec3 lire(sampler2D s, vec4 k, vec2 u){ return texture2D(s, miroir((u - .5) * k.xy + k.zw)).rgb; }
      /* Le saut d'un palier à l'autre : l'image file vers l'endroit où vole le drone */
      vec3 filer(vec2 u){ vec2 d = u - but; u = but + d / zoom; vec3 s = lire(a, cadreA, u); if (file < .002) return s; s = vec3(0.); float w = 0., g = bruit(v * 613.); for (int i = 0; i < 18; i++) { float q = (float(i) + g) / 18. - .5, p = 1. - abs(q) * 1.2; s += lire(a, cadreA, but + d / zoom * (1. + q * file)) * p; w += p; } return s / w; }
      /* La ligne d'eau qui monte devant l'objectif */
      float vague(float x){ return .022 * sin(x * 5.1 + t * 1.9) + .012 * sin(x * 11.7 - t * 2.7 + 1.) + .006 * sin(x * 23. + t * 4.1); }
      void main(){
        vec3 c; vec2 u = vec2(v.x, 1. - v.y);
        if (eau < -.5) { c = filer(u); if (fondu > .001) c = mix(c, lire(b, cadreB, u), fondu); }
        else {
          float x = (v.x - .5) * ratio, l = eau + vague(x) * (1. + .6 * sin(eau * 3.1)), e = v.y - l, m = .030 + .012 * sin(x * 3. - t);
          if (e > 0.) { c = lire(a, cadreA, vec2(u.x, u.y + haut)); c *= 1. - .35 * exp(-e * 60.); }
          else if (e > -m) { float q = -e / m; vec2 r = vec2(u.x + sin(x * 9. + t * 2.) * .012, u.y + haut - .10 - q * .22); c = lire(a, cadreA, r) * (.55 + .5 * q) * vec3(.62, .95, 1.); c += vec3(.55, .80, .85) * pow(1. - abs(q - .12) * 1.1, 14.) * .55; c = mix(c, lire(b, cadreB, u), smoothstep(.45, 1., q)); }
          else { float q = exp((e + m) * 9.); c = lire(b, cadreB, u + vec2(sin(v.y * 34. + t * 3.) * .010, cos(x * 21. - t * 2.) * .008) * q); }
        }
        gl_FragColor = vec4(finir(c), 1.);
      }`);
    this.mDrone = passe({ c: { value: null }, p: { value: null }, a: { value: null }, cadreA: { value: new THREE.Vector4() }, vue: { value: new THREE.Vector4() }, R: { value: new THREE.Matrix3() }, q: { value: new THREE.Vector2() }, plume: { value: 0 }, net: { value: 0 }, k: { value: 1 } }, `
      uniform sampler2D c, p, a; uniform vec4 cadreA, vue; uniform mat3 R; uniform vec2 q; uniform float plume, net, k;
      void main(){
        vec2 u = vec2(v.x, 1. - v.y), f = (u - .5) * vue.xy + vue.zw; /* place dans l'image calculée, de -1 à 1 */
        vec3 d = normalize(R * vec3((f.x - q.y) * q.x, -f.y * q.x * .5625, -1.)); vec2 e = vec2(.5 + atan(d.x, d.y) / 6.2831853, .5 - asin(clamp(d.z, -1., 1.)) / 3.14159265);
        vec3 fond = textureLod(p, e, 0.).rgb; if (net > .001) fond = mix(fond, texture2D(a, (u - .5) * cadreA.xy + cadreA.zw).rgb, net);
        vec2 s = f * .5 + .5; float in_ = step(0., s.x) * step(s.x, 1.) * step(0., s.y) * step(s.y, 1.); if (plume > .5) { vec2 b = min(s, 1. - s); in_ *= smoothstep(0., .05, b.x) * smoothstep(0., .07, b.y); }
        float y = clamp(s.y, .0015, .9985) * .5, al = clamp((texture2D(c, vec2(s.x, y + .5)).g - .02) / .95, 0., 1.) * in_ * k; vec3 o = max(texture2D(c, vec2(s.x, y)).rgb - .012, 0.) * in_ * k;
        vec3 r = o + fond * (1. - al); vec2 w = (v - .5) * vec2(min(ratio, 1.5), 1.); r *= 1. - .34 * smoothstep(.10, .85, dot(w, w));
        gl_FragColor = vec4(finir(r), 1.);
      }`);
  }
  /* Les films arrivent pendant que l'on regarde les premières scènes, dans l'ordre de l'histoire. Les cinq derniers
     attendent que le lecteur ait vraiment commencé (ouvrirSuite) : rien de trop à télécharger pour qui passe son chemin. */
  async charger() { for (const f of [this.inventions, this.ville, this.drone, this.mer]) { await f.charger(); f.viser(f.voulu); } await this.attente; for (const n of SUITE) await this[n].charger(); this.complet = true; }
  /* Seuls les films du moment gardent leurs images en mémoire ; le suivant se prépare avant d'être montré */
  garder(noms) { for (const n of this.tous) { const f = this[n]; if (!noms.includes(n)) f.dormir(); else if (f.pret && !f.dec && !f.video) f.viser(f.voulu); } }
  /* L'image remplit l'écran ; sur un écran étroit, on garde la partie utile. Un film en hauteur est déjà cadré ;
     l'image fixe qui l'attend (sans numéro d'image) reste en largeur : elle a son propre cadre */
  couvrir(vec, f, cx = .5, tex = null, forme = 0) { const r = this.rendu.l / this.rendu.h, fixe = tex && tex !== this.rien && tex.im === undefined, i = forme || (fixe ? 16 / 9 : f.t.l / f.t.h); if (!forme && !fixe && f.t.h > f.t.l) cx = .5; if (r > i) vec.set(1, i / r, .5, .5); else { const w = r / i; vec.set(w, 1, borne(cx, w / 2, 1 - w / 2), .5); } }
  afficher(m, u, dt) { const x = m.uniforms, { rendu } = this; if (m === this.mVille && x.eau.value < -.5 && !(x.fondu.value > .001)) x.b.value = this.rien; x.ratio.value = rendu.l / rendu.h; x.flash.value = u.flash; x.tf.value.copy(u.teinteFlash); x.noir.value = u.noir; x.blanc.value = rendu.blanc || 0; x.temps.value = (x.temps.value + dt * 7.1) % 10; rendu.r.info.reset(); rendu.passer(m, null); }
  /* La place d'une image dans son film : une partie d'un bout à l'autre, le palier de la descente, le moment sous l'eau */
  place(n, partie, p) { const [de, nb] = this.films[n].s[partie]; return de + (nb - 1) * borne(p); }
  palier(p) { const P = this.films.plans, i = Math.max(0, P.findLastIndex((x) => p >= x.de01)), fin = i < P.length - 1 ? P[i + 1].de01 : 1, q = borne((p - P[i].de01) / (fin - P[i].de01)), l = P[i]; return { i, q, l, v: l.de + (l.n - 1) * q }; }
  fond(s) { const K = this.films.mer.temps; let i = 0; while (i < K.length - 2 && s > K[i + 1][0]) i++; return mele(K[i][1], K[i + 1][1], borne((s - K[i][0]) / (K[i + 1][0] - K[i][0]))); }
  /* Scènes 1 et 2 : une partie d'un film, d'un bout à l'autre */
  scene(n, partie, p, u, dt) { const x = this.mVille.uniforms, f = this[n]; x.a.value = f.image(this.place(n, partie, p)) || this.fixes[n]; this.couvrir(x.cadreA.value, f, suivre(SUIVI[partie || n], p), x.a.value); x.but.value.set(.5, .5); x.zoom.value = 1; x.file.value = 0; x.eau.value = -1; x.haut.value = 0; x.fondu.value = 0; this.afficher(this.mVille, u, dt); }
  /* Descente sur Toulon : trois paliers, un saut entre chaque */
  descente(p, u, dt) {
    const x = this.mVille.uniforms, { i, q, l, v } = this.palier(p), S = .20;
    const part = q > 1 - S ? Math.pow((q - 1 + S) / S, 2) : 0, vient = i > 0 && q < S * 1.3 ? Math.pow(1 - q / (S * 1.3), 2.4) : 0;
    x.a.value = this.ville.image(v) || this.fixes.ville; this.couvrir(x.cadreA.value, this.ville, .5, x.a.value); const k = x.cadreA.value, tel = this.ville.t.h > this.ville.t.l; if (part > 0) x.but.value.set(tel ? .5 : borne(.5 + (l.but[0] - .5) / k.x), borne(.5 + (l.but[1] - .5) / k.y)); else x.but.value.set(.5, .5); x.zoom.value = (1 + part * 1.15) * (1 - vient * .34); x.file.value = part * .62 + vient * .55; x.eau.value = -1; x.haut.value = 0; u.flash = Math.max(u.flash, 0); this.afficher(this.mVille, u, dt);
  }
  tour360(p, u, dt, t = 0) {
    if (!this.drone.pret || !this.drone.cache.size) { this.drone.demander(borne(p) * (this.drone.duree - 1)); const y = this.mVille.uniforms; y.a.value = this.fixes.drone; this.couvrir(y.cadreA.value, this.drone, .5, null, 16 / 9); y.zoom.value = 1; y.file.value = 0; y.eau.value = -1; y.haut.value = 0; this.afficher(this.mVille, u, dt); return; }
    const x = this.mDrone.uniforms, D = this.drone, L = this.films.cameras, f = borne(p) * (D.duree - 1), im = D.image(f), v = D.rang(f), r = this.rendu.l / this.rendu.h;
    /* Le panorama suit la caméra en continu, même entre deux images du drone */
    const k = im && Math.abs(im.im - v) < .51 ? im.im : v, j = borne(k, 0, D.n - 1), a = L[Math.floor(j)], b = L[Math.min(D.n - 1, Math.floor(j) + 1)], h = j - Math.floor(j), R = a.R.map((v, z) => mele(v, b.R[z], h)); x.R.value.fromArray(R); x.q.value.set(18 / mele(a.f, b.f, h), mele(a.dx, b.dx, h));
    const dx = x.q.value.y; if (r > 1.15) { const i2 = 16 / 9; r > i2 ? x.vue.value.set(2, 2 * i2 / r, 0, 0) : x.vue.value.set(2 * r / i2, 2, (1 - r / i2) * dx / .3 * .55, 0); x.plume.value = 0; } else { const w = mele(1.24, 1.5, borne((r - .45) / .7)); x.vue.value.set(w, w * (16 / 9) / r, dx, .02 + (r < .8 ? .42 : .2) * doux(.1, .3, p) * (1 - doux(.88, 1, p))); x.plume.value = 1; }
    const vol = 1 - doux(.9, .99, p); x.vue.value.z += (Math.sin(t * .83) * .004 + Math.sin(t * 1.9 + 1) * .0015) * vol; x.vue.value.w += (Math.sin(t * 1.13 + 2) * .006 + Math.sin(t * 2.3) * .002) * vol;
    x.c.value = im || this.rien; x.p.value = this.pano; x.k.value = im ? 1 : 0; const net = doux(.95, .995, p); x.net.value = net; x.a.value = this.rien; if (p > .85) { const s = this.ville.image(this.films.chute.de); x.a.value = s || this.rien; if (!s) x.net.value = 0; this.couvrir(x.cadreA.value, this.ville, .5, x.a.value); } this.afficher(this.mDrone, u, dt);
  }
  /* Le drone s'incline, vire vers le large et pique jusqu'à la surface */
  pique(p, u, dt) { const x = this.mVille.uniforms, C = this.films.chute; x.a.value = this.ville.image(C.de + (C.n - 1) * p) || this.fixes.ville; this.couvrir(x.cadreA.value, this.ville, .5, x.a.value); x.zoom.value = 1; x.file.value = .12 * doux(.35, .75, p); x.eau.value = -1; x.haut.value = 0; if (p > .4) this.mer.demander(0); this.afficher(this.mVille, u, dt); }
  /* e : montée de l'eau devant l'objectif (0 à 1), p : fin du piqué, s : avancée sous l'eau en écrans, f : fondu vers la batterie */
  sousLeau(e, p, s, f, u, dt, t) {
    const x = this.mVille.uniforms, C = this.films.chute, m = this.mer.image(this.fond(s)) || this.fixes.mer; x.zoom.value = 1; x.file.value = 0; x.t.value = t;
    if (e < 1) { x.a.value = this.ville.image(C.de + (C.n - 1) * p) || this.fixes.ville; this.couvrir(x.cadreA.value, this.ville, .5, x.a.value); x.b.value = m; this.couvrir(x.cadreB.value, this.mer, .5, x.b.value); x.eau.value = mele(-.12, 1.14, e); x.haut.value = .10 * e; }
    else { x.a.value = m; this.couvrir(x.cadreA.value, this.mer, .5, x.a.value); x.eau.value = -1; x.haut.value = 0; if (f > 0) { x.b.value = this.batterie.image(0) || this.fixes.batterie; this.couvrir(x.cadreB.value, this.batterie, SUIVI.batterie[0][1], x.b.value); x.fondu.value = f; x.zoom.value = 1 + .10 * f; } } this.afficher(this.mVille, u, dt); x.fondu.value = 0;
  }
  /* Un plan du voyage. p : avancée dans le film, q : avancée du plan. Entre deux paliers, l'image file vers l'avant ou vers l'arrière */
  voyage(avant, plan, apres, p, q, u, dt) {
    const x = this.mVille.uniforms, { n, partie } = plan, f = this[n], S = .18, part = apres && (plan.lien === "monte" || plan.lien === "descend") && q > 1 - S ? Math.pow((q - 1 + S) / S, 2) : 0, vient = avant && (avant.lien === "monte" || avant.lien === "descend") && q < S * 1.2 ? Math.pow(1 - q / (S * 1.2), 2.4) : 0;
    x.a.value = f.image(this.place(n, partie, p)) || this.fixes[n]; this.couvrir(x.cadreA.value, f, partie ? mele(...BORDS[partie], q) : suivre(SUIVI[n], p), x.a.value); x.but.value.set(.5, .5); x.eau.value = -1; x.haut.value = 0;
    x.zoom.value = (plan.lien === "monte" ? 1 - .30 * part : 1 + 1.15 * part) * (avant?.lien === "monte" ? 1 + 1.15 * vient : 1 - .30 * vient); x.file.value = .62 * part + .55 * vient; x.fondu.value = 0;
    if (apres && q > .6) { const g = this[apres.n], d = this.films[apres.n].s[apres.partie][0]; if (g !== f) { const im = g.image(d) || this.fixes[apres.n]; if (plan.lien === "fond") { const w = doux(.90, 1, q); if (w > 0) { x.b.value = im; this.couvrir(x.cadreB.value, g, apres.partie ? BORDS[apres.partie][0] : SUIVI[apres.n][0][1], im); x.fondu.value = w; } } } }
    this.afficher(this.mVille, u, dt); x.fondu.value = 0;
  }
}
