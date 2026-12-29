/* Lu avant le premier affichage : JavaScript est là. Les animations sont toujours actives
   (l'interrupteur « Animations » a été retiré le 19/12/2026).
   html.prepare : la page se met en place. Rien n'est caché : le navigateur garde l'ancienne page à
   l'écran jusqu'à ce que celle-ci soit complète (pret.js), puis passe directement de l'une à l'autre.
   Si un navigateur affiche la page plus tôt, seul le fil attend d'être mesuré, puis apparaît en fondu.
   html.arrive : on vient d'un clic dans le site, la ligne du haut se termine. */
(() => {
  const racine = document.documentElement;
  racine.classList.add("js", "prepare");
  setTimeout(() => racine.classList.remove("prepare"), 4000); /* sécurité */
  try {
    if (sessionStorage.getItem("chargement")) { sessionStorage.removeItem("chargement"); racine.classList.add("arrive"); }
    localStorage.removeItem("animations"); sessionStorage.removeItem("animations"); sessionStorage.removeItem("fil-menu"); /* anciens réglages */
  } catch (e) { /* pas de mémoire : rien à lire ni à effacer */ }
  /* Les polices sont écrites dans polices.css, déjà lue ici. Le navigateur ne les décode qu'au moment de
     s'en servir, juste après le premier affichage : le texte changeait alors de taille et la page de
     hauteur. Données telles quelles, elles servent tout de suite. Si la feuille ne peut pas être relue
     (site ouvert depuis le disque), le navigateur les charge à sa façon. */
  try {
    const feuille = [...document.styleSheets].find((f) => /\/polices\.css$/.test(f.href || ""));
    for (const { style: s } of feuille.cssRules) {
      const texte = atob(/base64,([^")]+)/.exec(s.getPropertyValue("src"))[1]), octets = new Uint8Array(texte.length);
      for (let i = 0; i < texte.length; i++) octets[i] = texte.charCodeAt(i);
      document.fonts.add(new FontFace(s.getPropertyValue("font-family").replace(/["']/g, ""), octets.buffer, { weight: s.getPropertyValue("font-weight"), unicodeRange: s.getPropertyValue("unicode-range") }));
    }
  } catch (e) { /* chargement ordinaire */ }
})();
