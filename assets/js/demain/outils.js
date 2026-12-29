/* ---------- « Et demain ? » : la boîte à outils ----------
   Petites fonctions de calcul et chargement des images. */
import * as THREE from "./three.js";

export const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const doux = (a, b, v) => { const t = borne((v - a) / (b - a || 1)); return t * t * (3 - 2 * t); };
export const mele = (a, b, t) => a + (b - a) * t;

/* ---------- Chargement ---------- */
export class Magasin {
  constructor(base) { this.base = base; this.tex = {}; this.total = 0; this.faits = 0; this.surAvance = null; }
  suivre(p) { this.total++; return p.then((x) => { this.faits++; this.surAvance?.(this.faits / this.total); return x; }); }
  json(nom) { return this.suivre(fetch(this.base + nom).then((r) => { if (!r.ok) throw new Error(nom + " " + r.status); return r.json(); })); }
  image(nom, { couleur = false, repete = false, retourne = false } = {}) {
    const cle = nom + couleur + repete; if (this.tex[cle]) return this.tex[cle];
    const t = (this.tex[cle] = new THREE.Texture()); t.flipY = retourne; t.colorSpace = couleur ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 6;
    if (repete) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    (this.attente = this.attente || []).push(this.suivre(new Promise((ok, non) => { const i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; ok(); }; i.onerror = () => non(new Error("image " + nom)); i.src = this.base + nom; })));
    return t;
  }
  async pret() { let n; do { n = this.attente?.length || 0; await Promise.all(this.attente || []); } while ((this.attente?.length || 0) !== n); }
}
