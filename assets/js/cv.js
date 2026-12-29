/* ---------- L'aperçu du CV ----------
   Un lien data-cv ouvre le CV dans un panneau, sur une partie de la page : on le lit sur place, on
   change de langue, on l'agrandit, on le télécharge. Les CV proposés viennent de la liste CVS de
   tools/synchroniser.mjs (un onglet par CV). Sans JavaScript, le lien ouvre simplement le PDF.
   Un lien data-cv-telecharger télécharge, où qu'il soit. */
(() => {
  const { $, $$, dire } = Site;
  const f = $(".cv-fenetre");
  if (!f || typeof f.showModal !== "function") return;
  const page = $(".cv-fen-page", f), img = $("img", f), choix = $$(".cv-fen-langues button", f), zoom = $("[data-cv-zoom]", f), enregistrer = $("[data-cv-telecharger]", f), etat = $(".cv-fen-etat", f);

  /* Visionneuse de Claude : la page n'y télécharge jamais elle-même, elle confie le fichier au lecteur.
     Ailleurs (site hébergé, fichier local), le lien de téléchargement ordinaire fait le travail. */
  const visionneuse = () => typeof window.claude?.use === "function";
  let service = null;
  const demander = () => (service ||= window.claude.use("downloads").catch(() => null));
  if (visionneuse()) demander();
  const fichiers = new Map();
  const charger = (url) => { if (!fichiers.has(url)) fichiers.set(url, fetch(url).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(r.status)))).catch((e) => { fichiers.delete(url); throw e; })); return fichiers.get(url); };
  const annoncer = (texte) => { etat.textContent = texte; };

  function agrandir(oui) {
    page.classList.toggle("grand", oui); zoom.setAttribute("aria-pressed", String(oui));
    $("span", zoom).textContent = oui ? dire("Réduire", "Zoom out") : dire("Agrandir", "Zoom in");
  }
  function montrer(b) {
    for (const x of choix) x.setAttribute("aria-pressed", String(x === b));
    enregistrer.href = b.dataset.pdf; enregistrer.setAttribute("download", b.dataset.fichier);
    annoncer(""); agrandir(false); page.scrollTo(0, 0);
    if (img.getAttribute("src") !== b.dataset.image) { page.classList.add("attend"); img.src = b.dataset.image; }
    img.alt = b.dataset.alt;
    if (visionneuse()) charger(b.dataset.pdf).catch(() => {});
  }
  img.addEventListener("load", () => page.classList.remove("attend"));
  img.addEventListener("error", () => { page.classList.remove("attend"); annoncer(dire("L’aperçu ne s’affiche pas. Vous pouvez télécharger le CV.", "The preview cannot be displayed. You can download the CV.")); });

  function ouvrir() {
    const voulue = document.documentElement.lang;
    montrer(choix.find((b) => b.lang === voulue) || choix[0]);
    f.showModal(); page.focus({ preventScroll: true });
  }
  /* Un échec se lit dans le panneau : on l'ouvre si le bouton cliqué était dans la page */
  const echec = (texte) => { if (!f.open) ouvrir(); annoncer(texte); };
  async function telecharger(a) {
    annoncer(dire("Préparation du fichier…", "Preparing the file…"));
    const ns = await Promise.race([demander(), new Promise((r) => setTimeout(r, 8000, null))]);
    if (!ns) return echec(dire("Le téléchargement n’est pas disponible ici.", "Downloading is not available here."));
    try { await ns.save({ filename: a.getAttribute("download"), data: await charger(a.getAttribute("href")) }); annoncer(dire("CV téléchargé.", "CV downloaded.")); }
    catch (e) { if (e && e.code === "declined") annoncer(""); else echec(dire("Le téléchargement n’a pas abouti.", "The download did not go through.")); }
  }

  /* En phase de capture : avant le retour visuel de site.js, qui croirait à un changement de page */
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.("a[data-cv], a[data-cv-telecharger]");
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.hasAttribute("data-cv")) { e.preventDefault(); ouvrir(); }
    else if (visionneuse()) { e.preventDefault(); telecharger(a); }
  }, true);
  for (const b of choix) b.addEventListener("click", () => montrer(b));
  zoom.addEventListener("click", () => agrandir(!page.classList.contains("grand")));
  $("[data-cv-fermer]", f).addEventListener("click", () => f.close());
  /* Clic à côté du panneau : on ferme ; la molette n'y fait pas défiler la page derrière */
  f.addEventListener("click", (e) => { if (e.target === f) f.close(); });
  f.addEventListener("wheel", (e) => { if (!e.target.closest(".cv-fen-page")) e.preventDefault(); }, { passive: false });
})();
