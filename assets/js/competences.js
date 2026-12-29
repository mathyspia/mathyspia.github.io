/* ---------- Compétences : mise sous tension des jauges ----------
   Chaque groupe de jauges ([data-jauges] : le tableau de la tête, la jauge d'un niveau, une
   compétence de la synthèse) s'allume une fois, quand il arrive à l'écran, segment par segment
   (competences.css). Animations coupées ou impression : les jauges sont pleines d'emblée. */
(() => {
  const groupes = Site.$$("[data-jauges]"), allumer = (g) => g.classList.add("allume");
  if (!("IntersectionObserver" in window)) { groupes.forEach(allumer); return; }
  const io = new IntersectionObserver((vus) => vus.forEach((v) => {
    if (!v.isIntersecting) return;
    allumer(v.target); io.unobserve(v.target);
  }), { rootMargin: "0px 0px -12% 0px" });
  groupes.forEach((g) => io.observe(g));
})();
