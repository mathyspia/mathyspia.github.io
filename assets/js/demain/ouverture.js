/* « Et demain ? » : la page prend sa forme définitive (nuit, hauteur de l'histoire) avant le premier
   affichage. histoire.js, plus lourd, arrive ensuite et prend le relais. Sans lui, la page s'affichait
   en clair et courte, puis passait d'un coup en sombre. Ouverte depuis le disque, ou sans WebGL 2,
   la page garde sa version illustrée. */
(() => {
  const racine = document.documentElement, section = document.querySelector(".histoire");
  if (!section) return;
  /* Le fil de la page : il n'existe qu'après l'histoire, du titre de la suite au bouton de fin */
  Site.trajet((F) => { const b = document.querySelector(".page-demain .visite-suite"), t = document.querySelector(".h-suite h2"); if (!b || !t) return; const c = F.cadre(t), x = F.xg; F.va(x, c.y - 150, 90, { s: F.lire(c.y - 150, .95) }); const D = F.cadre(document.querySelector(".h-credits")), yb = D.y + D.h + 14; F.va(x, yb, 90, { s: F.lire(yb, .85) }); const S = F.cadre(b); F.entourer(b, { s: Math.min(F.lire(S.y + S.h, .8), F.smax - F.V * .14) }); });
  if (!/^https?:$/.test(location.protocol) || !window.WebGL2RenderingContext) return;
  section.classList.add("vive"); section.style.setProperty("--ecrans", section.dataset.ecrans); racine.classList.add("nuit");
  /* Le titre est là dès la première image, sauf si l'on revient au milieu de l'histoire */
  let pose = false;
  Site.surImage((dt, s) => { if (pose) return; pose = true; const t = section.querySelector(".h-ouverture"); if (t && !section.dataset.lancee && s < innerHeight * .4) { t.style.opacity = "1"; t.classList.add("la"); } });
  /* Le module n'a pas pu se charger : retour à la version illustrée */
  addEventListener("load", () => {
    if (section.dataset.lancee) return;
    section.classList.remove("vive"); racine.classList.remove("nuit"); section.querySelector(".h-ouverture")?.removeAttribute("style"); Site.mesurer();
  });
})();
