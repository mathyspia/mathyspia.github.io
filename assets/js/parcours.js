/* ---------- Parcours : la frise s'allume, étape par étape ----------
   Une étape s'allume quand la lecture l'atteint (son haut passe aux quatre cinquièmes de l'écran),
   et toutes celles d'avant avec elle, une à une : le fil gagne le jalon suivant (.relie), puis le
   jalon se remplit (.vu). Une seule fois ; arriver plus bas, par le rail ou un lien, allume aussi
   ce qui précède. Animations coupées ou pas de JavaScript : la frise est allumée d'emblée (parcours.css). */
(() => {
  const etapes = Site.$$(".frise-etape");
  if (!etapes.length) return;
  let hauts = [], cible = -1, fait = -1, minuteur = 0;
  const avancer = () => {
    if (fait >= cible) { minuteur = 0; return; }
    fait++;
    etapes[fait].classList.add("vu");
    if (fait > 0) etapes[fait - 1].classList.add("relie");
    minuteur = setTimeout(avancer, Site.anim ? 300 : 0);
  };
  Site.surMesure(() => { hauts = etapes.map((e) => Site.cadre(e).y); });
  Site.surImage((dt, s) => {
    if (cible >= etapes.length - 1) return;
    const lu = s + innerHeight * .8; let i = cible;
    while (i + 1 < hauts.length && hauts[i + 1] < lu) i++;
    if (i > cible) { cible = i; if (!minuteur) avancer(); }
  });
})();
