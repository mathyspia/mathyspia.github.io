/* ---------- Le fil : une paire torsadée très fine ----------
   Deux brins qui se croisent. Ils s'allument avec la lecture et s'écartent quand le curseur approche.
   Un fil peut sauter d'un endroit à l'autre de la page (ancre « saut ») : ce bout-là n'est pas dessiné,
   mais il compte dans la lecture, pour que le fil reprenne plus bas là où l'œil arrive. */
const lisse = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a || 1))); return t * t * (3 - 2 * t); };

class Trait {
  constructor(options = {}) { Object.assign(this, { pas: 7, n: 0, lu: 0, total: 0, souple: 1, genre: "fil" }, options); }

  /* Ancres : { x, y, a (direction en degrés, 0 vers la droite, 90 vers le bas), k ou k1/k2 (rondeur),
     s (défilement auquel la lecture l'atteint), b (largeur du souffle), fixe (ne vibre pas près d'ici),
     saut (le bout qui mène à cette ancre est invisible), nom } */
  poser(ancres) {
    const rad = Math.PI / 180, brut = [[ancres[0].x, ancres[0].y]], rangs = [0];
    for (let i = 1; i < ancres.length; i++) {
      const p = ancres[i - 1], q = ancres[i], D = Math.hypot(q.x - p.x, q.y - p.y), k1 = (p.k2 ?? p.k ?? .42) * D, k2 = (q.k1 ?? q.k ?? .42) * D;
      const x1 = p.x + Math.cos(p.a * rad) * k1, y1 = p.y + Math.sin(p.a * rad) * k1, x2 = q.x - Math.cos(q.a * rad) * k2, y2 = q.y - Math.sin(q.a * rad) * k2, m = Math.max(4, Math.ceil(D / 5));
      for (let j = 1; j <= m; j++) { const t = j / m, r = 1 - t, b0 = r * r * r, b1 = 3 * r * r * t, b2 = 3 * r * t * t, b3 = t * t * t; brut.push([b0 * p.x + b1 * x1 + b2 * x2 + b3 * q.x, b0 * p.y + b1 * y1 + b2 * y2 + b3 * q.y]); }
      rangs.push(brut.length - 1);
    }
    const cum = [0]; for (let i = 1; i < brut.length; i++) cum.push(cum[i - 1] + Math.hypot(brut[i][0] - brut[i - 1][0], brut[i][1] - brut[i - 1][1]));
    const total = this.total = cum[cum.length - 1], n = Math.max(3, Math.ceil(total / this.pas) + 1), e = total / (n - 1), neuf = n !== this.n;
    this.e = e; this.n = n; this.X = new Float32Array(n); this.Y = new Float32Array(n); this.NX = new Float32Array(n); this.NY = new Float32Array(n); this.lib = new Float32Array(n).fill(1); this.cache = new Uint8Array(n);
    if (neuf || !this.u) { this.u = new Float32Array(n); this.w = new Float32Array(n); }
    for (let i = 0, j = 0; i < n; i++) { const l = Math.min(total, i * e); while (j < cum.length - 2 && cum[j + 1] < l) j++; const t = (l - cum[j]) / (cum[j + 1] - cum[j] || 1); this.X[i] = brut[j][0] + (brut[j + 1][0] - brut[j][0]) * t; this.Y[i] = brut[j][1] + (brut[j + 1][1] - brut[j][1]) * t; }
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = this.X[b] - this.X[a], dy = this.Y[b] - this.Y[a], l = Math.hypot(dx, dy) || 1; this.NX[i] = -dy / l; this.NY[i] = dx / l; }
    this.ancres = ancres.map((a, i) => ({ ...a, l: cum[rangs[i]] })); this.noms = {};
    for (const a of this.ancres) { if (a.nom) this.noms[a.nom] = a; if (a.fixe) for (let i = Math.max(0, Math.floor((a.l - 110) / e)); i < Math.min(n, (a.l + 110) / e); i++) this.lib[i] = Math.min(this.lib[i], lisse(a.fixe === true ? 16 : a.fixe, 105, Math.abs(i * e - a.l))); }
    for (let k = 1; k < this.ancres.length; k++) {
      if (!this.ancres[k].saut) continue;
      const de = this.ancres[k - 1].l, a = this.ancres[k].l;
      for (let i = Math.max(0, Math.floor(de / e)); i < n && i * e < a - .5; i++) if (i * e > de + .5) { this.cache[i] = 1; this.lib[i] = 0; }
    }
    this.S = []; let s0 = -1e9; for (const a of this.ancres) { if (a.s === undefined) continue; s0 = Math.max(a.s, s0 + .5); this.S.push([s0, a.l]); }
  }
  /* Longueur atteinte par la lecture pour un défilement donné */
  longueur(s) { const S = this.S; if (!S.length) return this.total; if (s <= S[0][0]) return S[0][1]; for (let i = 1; i < S.length; i++) if (s <= S[i][0]) { const [a, la] = S[i - 1], [b, lb] = S[i]; return la + (lb - la) * (s - a) / (b - a || 1); } return S[S.length - 1][1]; }
  point(l) { const i = Math.max(0, Math.min(this.n - 1, Math.round(l / this.e))); return { x: this.X[i] + this.NX[i] * this.u[i] * this.lib[i], y: this.Y[i] + this.NY[i] * this.u[i] * this.lib[i] }; }

  /* Corde vibrante : repoussée par le curseur, rappelée à sa place, amortie.
     Les vitesses sont toutes calculées avant les positions : sinon la corde s'emballe. */
  bouger(dt, m, haut, bas) {
    const { n, X, Y, NX, NY, u, w, lib } = this, R = m.r, T = 2300, K = 70, C = 7.5, MAX = this.max || 24, h = dt / 2; let vif = false;
    for (let tour = 0; tour < 2; tour++) {
      for (let i = 1; i < n - 1; i++) {
        if (Y[i] < haut || Y[i] > bas) { w[i] = 0; continue; }
        let f = 0;
        if (m.force > .02) { const dx = X[i] + NX[i] * u[i] - m.x, dy = Y[i] + NY[i] * u[i] - m.y, d2 = dx * dx + dy * dy; if (d2 < R * R) { const q = 1 - Math.sqrt(d2) / R; f = ((X[i] - m.x) * NX[i] + (Y[i] - m.y) * NY[i] >= 0 ? 1 : -1) * q * q * 3400 * m.force * lib[i] * this.souple; } }
        w[i] += (T * (u[i - 1] - 2 * u[i] + u[i + 1]) - K * u[i] - C * w[i] + f) * h;
      }
      for (let i = 1; i < n - 1; i++) {
        if (Y[i] < haut || Y[i] > bas) { u[i] = 0; continue; }
        u[i] += w[i] * h; if (u[i] > MAX || u[i] < -MAX) { u[i] = u[i] > 0 ? MAX : -MAX; w[i] *= .5; }
        if (Math.abs(u[i]) > .04 || Math.abs(w[i]) > 1) vif = true;
      }
    }
    if (!vif) { u.fill(0); w.fill(0); }
    return vif;
  }

  dessiner(c, t, cam, coul) {
    const { n, X, Y, NX, NY, u, lib, e, cache } = this, onde = 2 * Math.PI / (this.onde || 78), lu = this.lu, bas = cam.y + cam.h + 40, haut = cam.y - 40;
    const brin = (sens, i0, i1) => {
      c.beginPath(); let dedans = false;
      for (let i = i0; i <= i1; i++) {
        if (cache[i] || Y[i] < haut || Y[i] > bas || X[i] < -60 || X[i] > cam.l + 60) { dedans = false; continue; }
        const l = i * e, d = u[i] * lib[i], pres = (l - lu) / 95, a = (this.ampl ?? 2.1) + Math.min(6, Math.abs(d) * .2) + (this.genre === "fil" ? 2.1 * Math.exp(-pres * pres) * cam.vie : 0), z = d + sens * a * Math.sin(l * onde - t * 2.4);
        const x = X[i] + NX[i] * z, y = Y[i] + NY[i] * z - cam.y; if (dedans) c.lineTo(x, y); else { c.moveTo(x, y); dedans = true; }
      }
      c.stroke();
    };
    c.lineWidth = this.trait || 1.7; c.lineCap = c.lineJoin = "round";
    const iL = Math.max(0, Math.min(n - 1, Math.round(lu / e)));
    if (this.genre === "avenir") { c.setLineDash([.1, 9]); c.lineWidth = 3.4; c.strokeStyle = coul.fil; c.globalAlpha = this.vue ?? 1; this.ampl = 0; brin(1, 0, n - 1); c.globalAlpha = 1; c.setLineDash([]); return; }
    if (iL < n - 1) { c.strokeStyle = coul.pale; brin(1, iL, n - 1); brin(-1, iL, n - 1); }
    if (iL > 0) { c.strokeStyle = coul.fil2; brin(-1, 0, iL); c.strokeStyle = coul.fil; brin(1, 0, iL); }
  }

  /* Contour d'une photo bordée par le fil : renvoie une forme CSS dans le repère de l'élément */
  contour(de, a, cadre, coins) {
    const i0 = Math.round(de / this.e), i1 = Math.round(a / this.e), p = []; let agite = false;
    for (let i = i0; i <= i1; i += 2) { const d = this.u[i] * this.lib[i]; if (Math.abs(d) > .05) agite = true; p.push(`${(this.X[i] + this.NX[i] * d - cadre.x).toFixed(1)}px ${(this.Y[i] + this.NY[i] * d - cadre.y).toFixed(1)}px`); }
    for (const [x, y] of coins) p.push(`${x.toFixed(1)}px ${y.toFixed(1)}px`);
    return { forme: `polygon(${p.join(",")})`, agite };
  }
}
