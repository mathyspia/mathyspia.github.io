/* ---------- Révision A contre révision B ----------
   Deux schémas de mêmes dimensions, l'un sur l'autre : le curseur découvre la révision B par-dessus la A.
   On le règle au clavier, à la souris ou au doigt, directement sur l'image aussi ; les deux boutons mènent
   d'un bout à l'autre. Sans JavaScript, les deux schémas restent l'un sous l'autre. */
(() => {
  const { $, $$, limite, dire } = Site;
  for (const bloc of $$(".revisions")) {
    const vue = $(".rev-vue", bloc), commande = $(".rev-commande", bloc), curseur = $("input", commande), boutons = $$("[data-rev]", commande);
    const noms = [dire("Révision A", "Revision A"), dire("Révision B", "Revision B")];
    let image = 0;
    vue.insertAdjacentHTML("beforeend", '<span class="rev-ligne" aria-hidden="true"></span><span class="rev-prise" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/></svg></span>');
    bloc.classList.add("rev-actif"); commande.hidden = false;

    function poser(v) {
      v = limite(v, 0, 100); curseur.value = v; bloc.style.setProperty("--p", v + "%");
      bloc.classList.toggle("rev-entre", v > 0 && v < 100);
      curseur.setAttribute("aria-valuetext", v <= 0 ? noms[0] : v >= 100 ? noms[1] : dire(`${Math.round(v)} % de la révision B`, `${Math.round(v)}% of revision B`));
      for (const b of boutons) b.setAttribute("aria-pressed", String(Number(b.dataset.rev) === v));
      return v;
    }
    function glisser(but) {
      cancelAnimationFrame(image);
      const de = Number(curseur.value), debut = performance.now(), duree = Site.anim ? 260 + 6 * Math.abs(but - de) : 1;
      const pas = (t) => { const k = limite((t - debut) / duree, 0, 1); poser(de + (but - de) * (k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k))); if (k < 1) image = requestAnimationFrame(pas); };
      image = requestAnimationFrame(pas);
    }
    curseur.addEventListener("input", () => { cancelAnimationFrame(image); poser(Number(curseur.value)); });
    for (const b of boutons) b.addEventListener("click", () => glisser(Number(b.dataset.rev)));

    /* Sur l'image : tirer de côté règle le passage, toucher sans tirer va à l'autre révision */
    let depart = null;
    const place = (e) => { const r = vue.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 100; };
    vue.addEventListener("pointerdown", (e) => { if (e.button === 0) depart = { x: e.clientX, y: e.clientY, tire: false }; });
    vue.addEventListener("pointermove", (e) => {
      if (!depart) return;
      if (!depart.tire && Math.abs(e.clientX - depart.x) > 6) { depart.tire = true; cancelAnimationFrame(image); vue.setPointerCapture(e.pointerId); }
      if (depart.tire) poser(place(e));
    });
    vue.addEventListener("pointerup", (e) => {
      if (depart && !depart.tire && Math.hypot(e.clientX - depart.x, e.clientY - depart.y) < 6) glisser(Number(curseur.value) < 50 ? 100 : 0);
      depart = null;
    });
    vue.addEventListener("pointercancel", () => { depart = null; });
    poser(0);
  }
})();
