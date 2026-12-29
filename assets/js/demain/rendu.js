/* ---------- « Et demain ? » : l'écran ----------
   Les images de l'histoire sont calculées à l'avance. Ici, la carte graphique les assemble (fondus, éblouissements,
   ligne d'eau, drone devant le panorama). La finesse s'adapte seule à la puissance de l'appareil. */
import * as THREE from "./three.js";

export class Rendu {
  constructor(toile, { mobile = false } = {}) {
    this.mobile = mobile; const r = (this.r = new THREE.WebGLRenderer({ canvas: toile, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance" }));
    r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.info.autoReset = false; r.setPixelRatio(1);
    this.qualite = 1; this.lents = 0; this.vites = 0; this.blanc = 0; this.u = { flash: 0, teinteFlash: new THREE.Color(1, .72, .38), noir: 0 };
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.quad); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  tailler(L, H, dpr) {
    if (L) { this.L = L; this.H = H; this.dpr = Math.min(dpr || 1, this.mobile ? 1.6 : 1.5); }
    /* Jamais plus de 2,3 millions de points (1,1 sur téléphone) : la finesse au-delà ne se voit pas */
    const max = this.mobile ? 1.1e6 : 2.3e6, k = Math.min(this.dpr, Math.sqrt(max / (this.L * this.H))) * this.qualite, l = Math.max(2, Math.round(this.L * k)), h = Math.max(2, Math.round(this.H * k));
    if (this.l === l && this.h === h) return; this.l = l; this.h = h; this.r.setSize(l, h, false);
  }
  passer(m, vers) { this.quad.material = m; this.r.setRenderTarget(vers); this.r.render(this.scene, this.cam); }
  /* Avant de commencer, on chronomètre quelques images et on choisit la finesse qui tient la cadence */
  calibrer(dessiner, but = 14) {
    const g = this.r.getContext(), px = new Uint8Array(4), chrono = () => { const t = performance.now(); for (let i = 0; i < 4; i++) dessiner(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return (performance.now() - t) / 4; };
    chrono(); /* la carte graphique se réveille : cette mesure ne compte pas */
    const t = (this.mesure = chrono()); if (t > but) { this.qualite = Math.max(.6, Math.sqrt(but / t)); this.tailler(); }
  }
  /* Appareil trop lent : on baisse la finesse par paliers, jamais la fluidité */
  adapter(dt) {
    if (dt > .2) return; if (dt > .037) { this.lents++; this.vites = 0; } else if (dt < .0195) { this.vites++; this.lents = Math.max(0, this.lents - .5); }
    if (this.lents > 20 && this.qualite > .55) { this.plafond = this.qualite * .96; this.qualite = Math.max(.55, this.qualite * .9); this.lents = 0; this.tailler(); }
    else if (this.vites > 150 && this.qualite < Math.min(1, this.plafond || 1) - .02) { this.qualite = Math.min(1, this.plafond || 1, this.qualite * 1.1); this.vites = 0; this.tailler(); }
  }
}
