/* ---------- Accueil ----------
   Les quatre compétences à mettre sous tension, la galerie des huit projets et le trajet du fil.
   Sans JavaScript : chaque niveau reste un lien vers sa page, la galerie défile à la main. */
(() => {
  const { $, $$, cadre, milieu, grand, lisse, limite, dire } = Site;

  /* ---------- Compétences : un interrupteur par ligne, un bouton par niveau ---------- */
  const grilleComp = $(".comp-grille"), panneau = $("#panneau-competences"), rangees = $$(".rangee"), fiches = $$(".fiche-comp"), annonce = $("[data-annonce]");
  for (const r of rangees) {
    const p = $(".rangee-nom", r), b = document.createElement("button"), s = document.createElement("span");
    b.type = "button"; b.className = "rangee-inter"; b.setAttribute("aria-pressed", "false"); b.setAttribute("aria-controls", panneau.id);
    s.className = "rangee-nom"; s.innerHTML = p.innerHTML; b.innerHTML = '<span class="bascule" aria-hidden="true"></span>'; b.append(s); p.replaceWith(b);
  }
  const niveaux = $$(".niveaux a").map((a) => {
    const b = document.createElement("button");
    b.type = "button"; b.innerHTML = a.innerHTML; b.dataset.href = a.getAttribute("href"); b.dataset.n = a.dataset.n;
    b.setAttribute("aria-pressed", "false"); b.setAttribute("aria-controls", panneau.id); a.replaceWith(b); return b;
  });
  panneau.insertAdjacentHTML("beforeend", `<p class="panneau-vide">${dire("Allumez une compétence pour voir sa preuve.", "Switch on a skill to see its evidence.")}</p>`);
  let pret = false;
  function rangerPanneau() { const on = $(".rangee.on"), hote = grand() || !on ? grilleComp : on; if (panneau.parentElement !== hote) hote.append(panneau); }
  function choisir(i) {
    const b = niveaux[i], r = b ? b.closest(".rangee") : null, id = r ? r.dataset.comp : null;
    niveaux.forEach((x, j) => x.setAttribute("aria-pressed", String(j === i)));
    rangees.forEach((x) => { const on = x === r; x.classList.toggle("on", on); $(".rangee-inter", x).setAttribute("aria-pressed", String(on)); });
    fiches.forEach((f) => f.classList.toggle("active", f.dataset.comp === id));
    panneau.classList.toggle("eteint", !b);
    if (b) {
      const f = fiches.find((x) => x.dataset.comp === id), n = b.dataset.n, t = $("b", b).textContent;
      for (const p of $$(".niv-preuve", f)) p.hidden = p.dataset.n !== n;
      $(".fiche-taux b", f).textContent = t; $(".fiche-taux span", f).textContent = dire("Niveau ", "Level ") + n; $(".fiche-lien", f).href = b.dataset.href;
      if (pret) annonce.textContent = Site.en ? `${$("h3", f).textContent}, level ${n}: ${t}` : `${$("h3", f).textContent}, niveau ${n} : ${t}`;
    } else if (pret) annonce.textContent = "";
    rangerPanneau();
    if (pret) { Site.mesurer(); Site.demander(); }
  }
  $(".comp-tableau").addEventListener("click", (e) => {
    const n = e.target.closest(".niveaux button"), t = e.target.closest(".rangee-inter");
    if (n) return choisir(niveaux.indexOf(n));
    if (!t) return;
    const r = t.closest(".rangee"), siens = $$(".niveaux button", r);
    choisir(r.classList.contains("on") ? -1 : niveaux.indexOf(siens[siens.length - 1]));
  });
  choisir(2); pret = true;
  Site.surTaille(rangerPanneau);

  /* ---------- Galerie des projets : précédent, suivant, une gare par projet, glisser à la souris ---------- */
  const piste = $("#galerie-piste"), cartes = $$(".carte-projet", piste), n = cartes.length, gares = $(".galerie-stations"), compte = $(".galerie-compte");
  const [prec, suiv] = $$(".galerie-btn"), arrets = $$(".galerie-stations button"), filG = $(".galerie-fil");
  $(".galerie-commandes").hidden = false; gares.hidden = false;
  for (const x of $$("a, img", piste)) x.draggable = false;
  let pas = 1, maxi = 1, bord = 0, posG = [], texte = "", vus = 1, premier = 0;
  function mesurerGalerie() {
    pas = cartes[1].offsetLeft - cartes[0].offsetLeft || 1; maxi = Math.max(1, piste.scrollWidth - piste.clientWidth); bord = parseFloat(getComputedStyle(piste).paddingLeft) || 0;
    vus = Math.max(1, Math.floor((piste.clientWidth - 2 * bord + (pas - cartes[0].offsetWidth)) / pas + .02));
    const g = gares.getBoundingClientRect(); posG = arrets.map((b) => { const r = b.getBoundingClientRect(); return r.left + r.width / 2 - g.left; });
    if (filG && g.width) { filG.style.setProperty("--g", posG[0].toFixed(1) + "px"); filG.style.setProperty("--l", (posG[n - 1] - posG[0]).toFixed(1) + "px"); }
    suivre();
  }
  /* Le fil des gares s'allume jusqu'au dernier projet visible ; les projets à l'écran sont en gras */
  function suivre() {
    const l = piste.scrollLeft, fin = l >= maxi - 2;
    premier = fin ? n - vus : Math.min(n - vus, Math.round(l / pas));
    const t = vus === 1 ? dire(`Projet ${premier + 1} sur ${n}`, `Project ${premier + 1} of ${n}`) : dire(`Projets ${premier + 1} à ${premier + vus} sur ${n}`, `Projects ${premier + 1} to ${premier + vus} of ${n}`);
    if (t !== texte) { texte = t; compte.textContent = t; }
    prec.disabled = l <= 2; suiv.disabled = fin;
    const k = Math.min(n - 1, (fin ? n - vus : l / pas) + vus - 1);
    if (posG.length > 1) { const j = Math.min(n - 2, Math.floor(k)); filG.style.setProperty("--p", (posG[j] + (posG[j + 1] - posG[j]) * (k - j) - posG[0]).toFixed(1) + "px"); }
    arrets.forEach((b, i) => { b.classList.toggle("passe", i <= k + .02); b.classList.toggle("vue", i >= premier && i < premier + vus); });
  }
  const aller = (i) => piste.scrollTo({ left: Math.min(maxi, cartes[limite(i, 0, n - 1)].offsetLeft - cartes[0].offsetLeft), behavior: Site.anim ? "smooth" : "auto" });
  /* Une gare amène son projet à l'écran en bougeant le moins possible, puis le signale */
  function montrer(i) {
    if (i < premier) aller(i); else if (i > premier + vus - 1) aller(i - vus + 1);
    const c = cartes[i]; c.classList.remove("signal"); void c.offsetWidth; c.classList.add("signal");
    clearTimeout(c.minuterie); c.minuterie = setTimeout(() => c.classList.remove("signal"), 1600);
  }
  prec.addEventListener("click", () => aller(premier - 1));
  suiv.addEventListener("click", () => aller(premier + 1));
  gares.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) montrer(Number(b.dataset.i)); });
  let prevu = false;
  piste.addEventListener("scroll", () => { if (prevu) return; prevu = true; requestAnimationFrame(() => { prevu = false; suivre(); }); }, { passive: true });
  /* Glisser à la souris (au doigt, le défilement natif suffit) */
  let tir = null, juste = 0;
  piste.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" || e.button !== 0) return; tir = { x: e.clientX, l: piste.scrollLeft, bouge: false, id: e.pointerId }; });
  piste.addEventListener("pointermove", (e) => {
    if (!tir) return; const dx = e.clientX - tir.x;
    if (!tir.bouge && Math.abs(dx) > 6) { tir.bouge = true; piste.classList.add("glisse"); piste.setPointerCapture(tir.id); }
    if (tir.bouge) piste.scrollLeft = tir.l - dx;
  });
  const lacher = () => { if (!tir) return; const bouge = tir.bouge; tir = null; if (!bouge) return; juste = performance.now(); piste.classList.remove("glisse"); aller(Math.round(piste.scrollLeft / pas)); };
  piste.addEventListener("pointerup", lacher); piste.addEventListener("pointercancel", lacher);
  piste.addEventListener("click", (e) => { if (performance.now() - juste < 300) { e.preventDefault(); e.stopPropagation(); } }, true);
  /* Molette au-dessus de la galerie : elle fait défiler les projets de gauche à droite ; arrivée au
     bout (ou au début en remontant), elle fait défiler la page, sans jamais rester bloquée.
     Un geste horizontal du pavé tactile garde le comportement natif. */
  let roule = 0;
  piste.addEventListener("wheel", (e) => {
    if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    const unite = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1, dy = e.deltaY * unite;
    const max = piste.scrollWidth - piste.clientWidth, l = piste.scrollLeft;
    e.preventDefault();
    if ((dy > 0 && l < max - 1) || (dy < 0 && l > 1)) {
      piste.classList.add("roule");
      piste.scrollLeft = limite(l + dy, 0, max);
      clearTimeout(roule);
      roule = setTimeout(() => {
        piste.classList.remove("roule");
        const fin = piste.scrollLeft >= max - 2;
        if (!fin && piste.scrollLeft > 2) aller(Math.round(piste.scrollLeft / pas));
      }, 160);
    } else scrollBy({ top: dy, behavior: "instant" });
  }, { passive: false });
  mesurerGalerie(); Site.surTaille(mesurerGalerie);
  /* Arrivée par « Résumé » depuis une page de projet : sa carte est amenée à l'écran et se signale */
  const viser = () => cartes.findIndex((c) => "#" + c.id === location.hash);
  const arrivee = viser();
  if (arrivee >= 0) { piste.scrollTo({ left: Math.min(maxi, cartes[limite(arrivee - vus + 1, 0, n - 1)].offsetLeft - cartes[0].offsetLeft), behavior: "instant" }); suivre(); montrer(arrivee); }
  addEventListener("hashchange", () => { const i = viser(); if (i >= 0) requestAnimationFrame(() => montrer(i)); });

  /* ---------- Le parcours s'allume quand le fil atteint chaque jalon ---------- */
  const etapesLi = $$(".etapes li");
  Site.surImage((dt, s, fil, avenir) => {
    const N = fil.n && fil.noms;
    if (!N || !N.j3) { etapesLi.forEach((li) => li.classList.add("vu")); avenir.vue = 1; return; }
    etapesLi.forEach((li, i) => li.classList.toggle("vu", fil.lu >= N["j" + Math.min(i, 3)].l - 4));
    avenir.vue = lisse(N.j3.l - 60, N.j3.l + 90, fil.lu);
  });

  /* ---------- Le trajet du fil ---------- */
  Site.trajet((F) => {
    const { W, V, va, lire, xg, xd, x0, bus, smax, avenir, foyers, baies } = F;
    const g = cadre($(".parcours .grille")), rond = cadre($(".guide svg")), P = cadre($(".heros-portrait")), parc = cadre($(".parcours")), comp = cadre($(".competences"));
    const cont = cadre($(".contact")), T = cadre($(".comp-tableau")), ol = cadre($(".etapes")), gal = cadre($(".galerie"));
    const J = $$(".etapes .jalon").map(milieu), E = etapesLi.map(cadre), R = rangees.map(cadre);
    /* Les quatre boutons « voir plus » : le fil s'enroule autour de chacun, pour montrer qu'il y a une suite */
    const bParc = $(".parcours-suite .bouton"), bComp = $(".comp-suite .bouton"), bProj = $(".galerie-pied .bouton"), bExp = $(".exp-texte .bouton");
    const pb = cadre(bParc), cb = cadre(bComp), gb = cadre(bProj), eb = cadre(bExp);
    $(".competences").style.setProperty("--bus", bus.toFixed(1) + "px");
    if (F.grand) {
      va(rond.x + rond.l + 3, rond.y + rond.h / 2, 0, { k2: .34, fixe: 22, b: .12 });
      va(P.x + P.l * .10, P.y + P.h * .745, -11, { b: .16 });
      va(P.x + P.l * .80, P.y + P.h * .6, -20, { b: .2, s: 0 });
      va(Math.min(W - 26, P.x + P.l + 46), P.y + P.h * .79, 90, { k: .5, b: .2, s: V * .08 });
      va(W * .6, parc.y + 38, 180, { b: .15, s: V * .2 });
      va(x0 + 130, parc.y + 24, 180, { b: .12, s: V * .3 });
      va(xg, parc.y + 140, 90, { k: .5, s: V * .36 });
      va(xg, Math.max(parc.y + 150, J[0].y - 80), 90, { k: .5, s: V * .4 });
      const sa = parc.y - V * .46, sb = parc.y - V * .16;
      for (let i = 0; i < 4; i++) va(J[i].x, J[i].y, 0, { k: .42, fixe: 34, nom: "j" + i, b: .11, s: sa + (sb - sa) * i / 3 });
      const xb = E[4].x - 17;
      va(xb, J[3].y + 124, 90, { k: .46, s: parc.y - V * .04 });
      va(xb, ol.y + ol.h - 76, 90, { k: .39, s: lire(ol.y + ol.h - 40) });
      va(xb - 100, ol.y + ol.h + 24, 180, { k: .39, s: lire(ol.y + ol.h) });
      /* Sous la frise, il revient vers « Mon parcours et mon projet pro » et l'entoure par la droite */
      va(pb.x + pb.l + 70, ol.y + ol.h + 24, 180, { k1: .3, k2: .5 });
      const lp = F.boucler(bParc, { de: 2, sens: 1, k1: .5 });
      va(Math.min(x0 + g.l * .3, pb.x + pb.l - 90), comp.y + 20, 180, { k: .39, b: .15, s: Math.max(lire(comp.y + 10), lp.fin + V * .04) });
      va(x0 + 40, comp.y + 20, 180, { b: .12, s: Math.max(lire(comp.y + 60), lp.fin + V * .08) });
      va(xg, comp.y + 118, 90, { k: .52, s: Math.max(lire(comp.y + 120), lp.fin + V * .12) });
    } else {
      /* Tablette et téléphone : le fil sort de derrière l'épaule, jamais derrière le texte */
      if (W > 620) va(P.x + P.l * .45, P.y + P.h * .7, -14, { b: .13 }); else va(-30, P.y + P.h * .82, -14, { b: .13 });
      va(P.x + P.l * .80, P.y + P.h * .6, -18, { b: .16, s: 0 });
      va(xd, P.y + P.h * .84, 90, { k: .5, b: .12, s: V * .06 });
      va(xd, Math.max(P.y + P.h * .9, rond.y - 30), 90, { s: lire(rond.y - 30) });
      va(W * .5, parc.y + 26, 180, { b: .12, s: lire(parc.y) });
      const rp = Math.min(70, W * .12);
      va(xg + rp, parc.y + 26, 180, { k: .39, s: lire(parc.y + 40) });
      va(xg, parc.y + 26 + rp, 90, { k: .39, s: lire(parc.y + 90) });
      /* Il reste dans la marge le long du titre et de la phrase d'introduction, puis rejoint le premier jalon */
      const tete = cadre($(".parcours-tete")), yT = tete.y + tete.h + 6;
      if (yT > parc.y + 120 && yT < J[0].y - 30) va(xg, yT, 90, { k2: .3, s: lire(yT) });
      for (let i = 0; i < 4; i++) va(J[i].x, J[i].y, 90, { fixe: 30, nom: "j" + i, s: lire(J[i].y) });
      va(xg, J[3].y + 130, 90, { s: lire(J[3].y + 130) });
      const lp = pb.y > J[3].y + 150 ? F.boucler(bParc, { de: 5, sens: -1 }) : { fin: -1e9 };
      va(xg, comp.y + 40, 90, { s: Math.max(lire(comp.y + 40), lp.fin + V * .04) });
    }
    R.forEach((r, i) => va(xg, F.grand ? r.y + r.h / 2 : r.y + 56, 90, { nom: "r" + i, fixe: 16, b: .085, s: lire(r.y + 56) }));
    /* « Toutes mes compétences » : le fil descend la marge, rejoint le bouton par la gauche, en fait un tour
       complet (dessous, droite, dessus) comme pour les autres boutons, puis redescend vers les projets */
    va(xg, cb.y - 30, 90, { k2: .5 });
    const lc = F.boucler(bComp, { de: 5, sens: -1, marge: 11, k1: .5, k2: .5 });
    const finComp = Math.max(T.y + T.h, cb.y + cb.h) + 40;
    if (F.grand) va(xg, finComp, 90, { k1: .4, s: Math.max(lire(finComp), lc.fin + V * .05) });
    else { const bas = cadre(grilleComp), yb = Math.max(bas.y + bas.h, cb.y + cb.h) + 24; va(xg, yb, 90, { s: Math.max(lire(bas.y + bas.h), lc.fin + V * .05) }); }
    va(xg, gal.y + gal.h * .55, 90, { b: .1, s: Math.max(lire(gal.y + gal.h * .55), lc.fin + V * .1) });
    /* La photo de l'incendie s'arrête au fil ; le texte est de l'autre côté */
    const el = $(".baie-feu"), r = { el, ...cadre(el) }, X = (p) => r.x + r.l * (1 - p);
    /* « Tous les projets » est dans la marge, comme les autres boutons entourés. Le fil n'a donc qu'une
       traversée à faire : sous le bouton, vers la droite, jusqu'au bord de la photo. Il ne revient jamais sur ses pas. */
    const lg = F.boucler(bProj, { de: 5, sens: -1, k2: .39 }), basProj = gb.y + gb.h;
    const yB = Math.max(basProj + 44, r.y - 12);
    const apresProj = (s, d = .12) => Math.max(s, lg.fin + V * d);
    /* « Toutes les expériences » : sur grand écran, le fil quitte le bord de la photo à la hauteur du bouton,
       l'entoure, puis repart en un seul arrondi vers la marge, au-dessus du contact */
    const yEb = eb.y + eb.h / 2, xB = X(.04), expBoucle = F.grand && yEb - 46 > r.y + r.h * .6 && eb.x < xB + 120;
    let finExp = -1e9;
    if (F.grand) {
      const d1 = yB - gb.y - gb.h / 2, R = 104;
      va(gb.x - 9 + d1, yB + 6, 0, { k: .39, s: apresProj(lire(yB), .05) });
      va(xB - R, yB - 6, 0, { nom: "h0", k: .39, b: .13, s: apresProj(lire(yB + 30), .16) });
      va(xB, yB - 6 + R, 90, { k: .39, b: .13, s: apresProj(lire(yB + R), .22) });
      if (expBoucle) {
        va(xB, yEb - 130, 90, { nom: "b0", k2: .45 });
        baies.push({ el, cadre: r, de: "h0", a: "b0", coins: [[xB - r.x, r.h + 6], [-4, r.h + 6], [-4, -6]] });
        finExp = F.boucler(bExp, { de: 5, sens: -1, k1: .45, k2: .39 }).fin;
      } else {
        va(xB, r.y + r.h - 10, 90, { nom: "b0", k: .39, b: .13, s: lire(r.y + r.h) });
        baies.push({ el, cadre: r, de: "h0", a: "b0", coins: [[xB - r.x, r.h + 6], [-4, r.h + 6], [-4, -6]] });
      }
    } else {
      const h = r.h - 60, R = Math.min(70, W * .12);
      va(xg + R, yB, 0, { k: .39, s: apresProj(lire(yB), .05) });
      va(xd - R, yB - 4, 0, { nom: "h0", k: .39, b: .12, s: apresProj(lire(yB + 20), .1) });
      va(xd, yB - 4 + R, 90, { k: .39, b: .12, s: apresProj(lire(yB + R), .14) });
      va(xd - 4, r.y + h - Math.min(130, h * .42), 90, { k1: .4, k2: .5, s: apresProj(lire(r.y + h * .6), .18) });
      va(W * .54, r.y + h - 12, 177, { k1: .56, k2: .42, b: .12, s: lire(r.y + h - 12) });
      va(xg, r.y + h + 54, 90, { k: .5, nom: "b0", s: lire(r.y + h + 54) });
      baies.push({ el, cadre: r, de: "h0", a: "b0", coins: [[-4, h + 54], [-4, -6]] });
      if (eb.y > r.y + h + 80) finExp = F.boucler(bExp, { de: 5, sens: -1 }).fin;
    }
    /* Fin du parcours : le fil fait le tour du bouton « M'écrire un courriel » */
    const f = cadre($(".bouton-final"));
    const apresExp = (s, d = .05) => Math.max(s, finExp + V * d);
    if (F.grand) {
      const yc = Math.max(cont.y + 64, r.y + r.h + 24), dep = expBoucle ? eb.x - 9 : xB, rc = Math.max(60, Math.min(170, yc - (expBoucle ? yEb : r.y + r.h - 10)));
      va(dep - rc, yc, 180, { k: .39, b: .2, s: Math.min(apresExp(lire(yc), .06), smax - V * .4) });
      va(xg + 112, yc + 8, 180, { k: .39, b: .2, s: Math.min(apresExp(lire(yc + 40), .1), smax - V * .34) });
      va(xg, yc + 120, 90, { k: .39, b: .18, s: Math.min(apresExp(lire(yc + 120), .14), smax - V * .28) });
      va(xg, f.y - 20, 90, { k: .39, b: .18, s: smax - V * .2 });
    }
    else va(xg, f.y - 70, 90, { b: .16, s: Math.min(apresExp(lire(f.y - 70)), smax - V * .2) });
    F.entourer($(".bouton-final"), { s: smax - V * .16 });
    avenir.poser([3, 4, 5].map((i) => ({ x: J[i].x, y: J[i].y, a: F.grand ? 0 : 90, k: .42 })));
    foyers[0] = { px: P.x + P.l * .5, py: P.y + P.h * .46, rx: P.l * .74, ry: P.h * .46, force: .8, chaud: .12 };
    foyers[1] = { px: f.x + f.l * .7, py: f.y + 10, rx: Math.max(W * .42, 300), ry: V * .42, force: .9, chaud: .44 };
  });
})();
