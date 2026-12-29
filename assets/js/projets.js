/* ---------- Page Projets : le fil, colonne vertébrale de la page ----------
   Grand écran : le fil descend au milieu de la page. Les visuels des trois grands projets, tour à
   tour à droite puis à gauche, s'arrêtent sur lui et le texte est de l'autre côté. Le synoptique
   du S3CS n'est jamais coupé : le fil passe à côté du dessin.
   Tablette et téléphone : chaque visuel est au-dessus de son texte ; le fil borde son bas, d'un
   côté puis de l'autre. Sans JavaScript, la page reste complète, sans fil. */
(() => {
  const { $, $$, cadre } = Site;
  Site.trajet((F) => {
    const { W, V, va, lire, xg, xd, smax, baies, foyers } = F;
    const tete = $(".page-tete"), suite = $(".visite-suite"), autres = $(".autres");
    if (!tete || !autres) return;
    const T = cadre(tete), A = cadre(autres), titreA = cadre($("h2", autres));
    const rangs = $$(".projet").map((sec) => {
      const el = $(".baie", sec);
      return { el, r: { el, ...cadre(el) }, droite: sec.dataset.cote === "droite", plan: el.classList.contains("baie-plan") };
    });

    if (F.grand) {
      /* Le fil descend à droite du sommaire : sur un écran de 1121 à 1230 px, il s'écarte pour ne pas toucher le dernier titre */
      const mots = document.createRange(), bout = Math.max(0, ...$$(".sommaire li:last-child span").map((e) => { mots.selectNodeContents(e); return mots.getBoundingClientRect().right; }));
      const m = W / 2, xt = Math.min(W - 40, Math.max(W * .87, bout + 44));
      va(W + 40, T.y + 40, 172, { b: .2 });
      va(xt, T.y + T.h * .42, 94, { b: .22, s: 0 });
      /* Il passe au-dessus de la première photo, en arrondit le coin, puis ondule doucement au milieu de la page */
      const r0 = rangs[0].r, yh = r0.y - 14;
      va(xt, yh - 110, 90, { k: .39, b: .18 });
      va(xt - 104, yh - 6, 180, { k: .39, b: .16, s: V * .04 });
      rangs.forEach(({ el, r, droite, plan }, i) => {
        /* sg : côté du visuel. Le fil entre, s'enfonce un peu dans la photo, puis ressort vers l'autre côté */
        const sg = droite ? 1 : -1, creux = plan ? 22 : 46;
        if (!i) { va(m + 116, yh, 180, { nom: "h0", k: .39, b: .13, s: V * .08 }); va(m + 12, yh + 104, 90, { k: .39, b: .13, s: Math.max(V * .12, lire(yh + 104)) }); }
        else va(m + sg * 3, r.y - 4, 90 - sg * 9, { nom: "h" + i, b: .13, s: lire(r.y) });
        va(m + sg * creux, r.y + r.h * .5, 90, { k: .5, b: .12, s: lire(r.y + r.h * .5) });
        va(m + sg * 3, r.y + r.h + 4, i < rangs.length - 1 ? 90 + sg * 9 : 90, { k: .39, nom: "b" + i, b: .13, s: lire(r.y + r.h) });
        const bord = droite ? r.l + 4 : -4;
        baies.push({ el, cadre: r, de: "h" + i, a: "b" + i, coins: [[bord, r.h + 6], [bord, -6]] });
      });
      /* Les autres projets : le fil rejoint la marge de gauche au-dessus du titre */
      const yv = titreA.y - 60, rv = Math.max(40, Math.min(110, yv - A.y));
      va(m - rv, yv, 180, { k: .39, b: .14, s: lire(yv) });
      va(xg + 84, yv + 4, 180, { k: .39, b: .13, s: lire(yv + 40) });
      va(xg, yv + 88, 90, { k: .39, b: .12, s: lire(yv + 88) });
    } else {
      va(W + 30, T.y + 10, 184, { b: .16 });
      va(xd, T.y + 90, 90, { k: .5, b: .14, s: 0 });
      let cote = "d";
      rangs.forEach(({ el, r }, i) => {
        const xs = cote === "d" ? xd : xg, xo = cote === "d" ? xg : xd, h = r.h - 10;
        va(xs, r.y, 90, { nom: "h" + i, b: .12, s: lire(r.y) });
        va(xs + (cote === "d" ? -4 : 4), r.y + h - Math.min(130, h * .42), 90, { k1: .4, k2: .5, s: lire(r.y + h * .6) });
        va(W * (cote === "d" ? .54 : .46), r.y + h - 12, cote === "d" ? 177 : 3, { k1: .56, k2: .42, b: .12, s: lire(r.y + h - 12) });
        va(xo, r.y + h + 54, 90, { k: .5, nom: "b" + i, s: lire(r.y + h + 54) });
        const bord = cote === "d" ? -4 : r.l + 4;
        baies.push({ el, cadre: r, de: "h" + i, a: "b" + i, coins: [[bord, h + 54], [bord, -6], [xs - r.x, -6]] });
        cote = cote === "d" ? "g" : "d";
      });
      const x = cote === "d" ? xd : xg;
      va(x, titreA.y + titreA.h + 10, 90, { s: lire(titreA.y + titreA.h) });
    }
    va(xg, A.y + A.h - 30, 90, { b: .1, s: lire(A.y + A.h - 30) });

    /* La suite de la visite : le fil fait le tour du bouton « Expériences » */
    if (suite) {
      const S = cadre(suite);
      va(xg, S.y - 60, 90, { b: .14, s: lire(S.y - 60, .7) });
      F.rejoindre(suite);
      F.entourer(suite, { s: Math.min(lire(S.y + S.h, .8), smax - V * .14) });
      foyers[1] = { px: S.x + S.l * .6, py: S.y + 10, rx: Math.max(W * .4, 300), ry: V * .4, force: .85, chaud: .44 };
    }
    foyers[0] = { px: W * (F.grand ? .84 : .9), py: T.y + T.h * .42, rx: Math.max(W * .3, 220), ry: V * .42, force: .8, chaud: .35 };
  });
})();
