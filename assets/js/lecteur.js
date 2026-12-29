/* ---------- Lecteur de schéma : le schéma entier, puis bloc par bloc ----------
   Boutons « Bloc précédent / suivant », liste des blocs, zoom, glisser quand on a zoomé, clavier
   (flèches gauche et droite, + et -, Échap pour revenir à la vue d'ensemble).
   Des points se touchent sur le schéma : chacun explique un choix (liste .lecteur-choix de la page,
   data-bloc et data-place="x,y" en pourcentages de l'image). Sur un petit écran, ils n'apparaissent
   que dans le bloc agrandi, où il y a la place pour un doigt ; toucher un bloc l'agrandit.
   Sans JavaScript, le schéma reste une image entière avec sa liste de blocs et la liste des choix. */
(() => {
  const { $, $$, limite, dire } = Site;
  class Lecteur {
    constructor(racine) {
      this.racine = racine; this.vue = $(".lecteur-vue", racine); this.plan = $(".lecteur-plan", racine);
      this.zones = $$(".lecteur-zone", racine); this.etapes = $$(".lecteur-etapes [data-zone]", racine);
      this.texte = $(".lecteur-texte", racine); this.compte = $(".lecteur-compte", racine);
      this.i = -1; this.e = 1; this.x = 0; this.y = 0; this.choix = -1;
      this.points = $$(".lecteur-choix li", racine).map((li, j) => {
        const b = document.createElement("button"), [px, py] = li.dataset.place.split(",");
        b.type = "button"; b.className = "lecteur-point"; b.dataset.point = j; b.style.left = px + "%"; b.style.top = py + "%";
        b.setAttribute("aria-label", dire("Mon choix\u00a0: ", "My choice: ") + $("strong", li).textContent.replace(/\.$/, "")); b.setAttribute("aria-pressed", "false");
        this.plan.append(b); return { b, li, bloc: Number(li.dataset.bloc) };
      });
      racine.classList.add("lecteur-actif");
      racine.addEventListener("click", (ev) => {
        const b = ev.target.closest("[data-zone],[data-lecteur],[data-point]");
        if (!b) { if (this.i < 0 && this.e <= 1.01 && ev.target.closest(".lecteur-vue")) this.viser(ev); return; }
        if (b.dataset.point !== undefined) return this.expliquer(Number(b.dataset.point));
        if (b.dataset.zone !== undefined) return this.montrer(Number(b.dataset.zone));
        const o = b.dataset.lecteur, n = this.zones.length;
        if (o === "ensemble") this.montrer(-1);
        if (o === "suivant") this.montrer(this.i >= n - 1 ? -1 : this.i + 1);
        if (o === "precedent") this.montrer(this.i <= -1 ? n - 1 : this.i - 1);
        if (o === "plus") this.zoomer(1.35);
        if (o === "moins") this.zoomer(1 / 1.35);
      });
      this.vue.addEventListener("keydown", (ev) => {
        const n = this.zones.length, k = ev.key;
        if (k === "ArrowRight") this.montrer(this.i >= n - 1 ? -1 : this.i + 1);
        else if (k === "ArrowLeft") this.montrer(this.i <= -1 ? n - 1 : this.i - 1);
        else if (k === "+" || k === "=") this.zoomer(1.35);
        else if (k === "-") this.zoomer(1 / 1.35);
        else if (k === "Escape" || k === "Home") this.montrer(-1);
        else return;
        ev.preventDefault();
      });
      let depart = null;
      this.vue.addEventListener("pointerdown", (ev) => {
        if (this.e <= 1.01 || ev.target.closest("button")) return;
        depart = { x: ev.clientX, y: ev.clientY, px: this.x, py: this.y };
        this.vue.setPointerCapture(ev.pointerId); this.plan.style.transitionDuration = "0s"; this.vue.classList.add("tire");
      });
      this.vue.addEventListener("pointermove", (ev) => { if (!depart) return; this.x = depart.px + ev.clientX - depart.x; this.y = depart.py + ev.clientY - depart.y; this.borner(); this.poser(); });
      const fin = () => { depart = null; this.plan.style.transitionDuration = ""; this.vue.classList.remove("tire"); };
      this.vue.addEventListener("pointerup", fin); this.vue.addEventListener("pointercancel", fin);
      Site.surTaille(() => this.montrer(this.i, true));
      const img = $("img", this.plan); if (img && !img.complete) img.addEventListener("load", () => this.montrer(this.i, true));
      this.montrer(-1, true);
    }
    borner() {
      const l = this.vue.clientWidth, h = this.vue.clientHeight, pl = this.plan.offsetWidth * this.e, ph = (this.plan.firstElementChild.offsetHeight || h) * this.e;
      this.x = pl <= l ? (l - pl) / 2 : limite(this.x, l - pl, 0); this.y = ph <= h ? (h - ph) / 2 : limite(this.y, h - ph, 0);
    }
    /* Toucher le schéma entier : on s'approche du bloc visé */
    viser(ev) {
      const p = this.plan.getBoundingClientRect(), h = $("img", this.plan).getBoundingClientRect().height, x = (ev.clientX - p.left) / p.width * 100, y = (ev.clientY - p.top) / h * 100;
      const z = this.zones.findIndex((q) => { const [a, b, l, c] = q.dataset.cadre.split(",").map(Number); return x >= a && x <= a + l && y >= b && y <= b + c; });
      if (z >= 0) this.montrer(z);
    }
    /* Un point : son explication remplace celle du bloc ; le toucher de nouveau la retire */
    expliquer(j) {
      const { bloc, li } = this.points[j], retirer = this.choix === j;
      if (this.i !== bloc) this.montrer(bloc);
      this.choisir(retirer ? -1 : j);
      if (retirer) this.texte.textContent = this.etapes[bloc].dataset.texte; else this.texte.innerHTML = li.innerHTML;
      /* L'explication se lit sans perdre le point de vue : on descend juste ce qu'il faut */
      const haut = Site.grand() ? 96 : 142, bas = Site.grand() ? 14 : 92;
      const d = Math.min(this.texte.getBoundingClientRect().bottom + bas - innerHeight, this.vue.getBoundingClientRect().top - haut);
      if (d > 0) scrollBy({ top: d, behavior: Site.anim ? "smooth" : "auto" });
    }
    choisir(j) { this.choix = j; this.points.forEach((p, k) => p.b.setAttribute("aria-pressed", String(k === j))); }
    poser() { this.plan.style.setProperty("--e", this.e); this.plan.style.transform = `translate(${this.x}px,${this.y}px) scale(${this.e})`; this.vue.classList.toggle("zoome", this.e > 1.01); }
    zoomer(f) {
      const l = this.vue.clientWidth, h = this.vue.clientHeight, e2 = limite(this.e * f, 1, 5), cx = (l / 2 - this.x) / this.e, cy = (h / 2 - this.y) / this.e;
      this.e = e2; this.x = l / 2 - cx * e2; this.y = h / 2 - cy * e2; this.borner(); this.poser();
    }
    montrer(i, muet) {
      if (!muet || i !== this.i) this.choisir(-1);
      this.i = i;
      const l = this.vue.clientWidth, h = this.vue.clientHeight, pl = this.plan.offsetWidth, ph = this.plan.firstElementChild.offsetHeight || h;
      if (i < 0) { this.e = 1; this.x = 0; this.y = 0; }
      else {
        const [zx, zy, zl, zh] = this.zones[i].dataset.cadre.split(",").map(Number), bx = zx / 100 * pl, by = zy / 100 * ph, bl = zl / 100 * pl, bh = zh / 100 * ph;
        this.e = limite(Math.min(l / (bl * 1.06), h / (bh * 1.1)), 1, 5); this.x = l / 2 - (bx + bl / 2) * this.e; this.y = h / 2 - (by + bh / 2) * this.e;
      }
      this.borner(); this.poser();
      this.zones.forEach((z, j) => z.classList.toggle("active", j === i));
      this.etapes.forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.zone) === i)));
      for (const p of this.points) p.b.classList.toggle("vu", i < 0 ? pl >= 600 : p.bloc === i);
      this.racine.dataset.etape = String(i);
      if (this.compte) this.compte.textContent = document.documentElement.lang === "en"
        ? (i < 0 ? "Overview" : `Block ${i + 1} of ${this.zones.length}`)
        : (i < 0 ? "Vue d’ensemble" : `Bloc ${i + 1} sur ${this.zones.length}`);
      if (this.texte && this.choix < 0) { const s = i < 0 ? this.texte.dataset.defaut : this.etapes[i] && this.etapes[i].dataset.texte; if (s) this.texte.textContent = s; }
      if (muet) return;
      /* Le schéma reste entièrement visible pendant la visite */
      const v = this.vue.getBoundingClientRect(), haut = Site.grand() ? 96 : 142, bas = Site.grand() ? 14 : 92, comportement = Site.anim ? "smooth" : "auto";
      if (v.top < haut) scrollBy({ top: v.top - haut, behavior: comportement });
      else if (v.bottom > innerHeight - bas && v.height < innerHeight - haut - bas) scrollBy({ top: v.bottom - (innerHeight - bas), behavior: comportement });
    }
  }
  for (const r of $$(".lecteur")) new Lecteur(r); /* script différé : la page est déjà lue */
})();
