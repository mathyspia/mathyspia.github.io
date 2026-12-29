/* ---------- La visionneuse ----------
   Un lien a.voir (autour d'une photo ou d'un schéma) ouvre l'image par-dessus la page, avec sa légende.
   On ferme avec Échap, la croix, un clic à côté ou un glissement du doigt vers le bas ; on passe d'une
   image à l'autre dans la même partie de la page. Sans JavaScript, le lien ouvre simplement l'image. */
(() => {
  const { $, $$, dire } = Site;
  if (typeof HTMLDialogElement !== "function") return;
  const LIENS = "a.voir, a.lecteur-grand", main = $("main");
  if (!main || !$(LIENS, main)) return;
  for (const a of $$(LIENS, main)) a.setAttribute("aria-haspopup", "dialog");

  const icone = (d) => `<svg class="icone" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
  const f = document.createElement("dialog");
  f.className = "vis-fenetre";
  f.setAttribute("aria-label", dire("Image en grand", "Full-size image"));
  f.innerHTML = `
    <div class="vis-tete">
      <p class="vis-compte" aria-live="polite"></p>
      <button type="button" class="vis-zoom" aria-pressed="false">${icone("M4 10.5a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0M15.5 15.5L21 21M7.8 10.5h5.4").replace("</svg>", '<path class="vis-plus" d="M10.5 7.8v5.4"/></svg>')}<span></span></button>
      <button type="button" class="vis-fermer" aria-label="${dire("Fermer l’image", "Close the image")}">${icone("M6 6l12 12M18 6L6 18")}</button>
    </div>
    <div class="vis-scene" role="group" aria-label="${dire("Image", "Image")}" tabindex="0"><img alt="" draggable="false"></div>
    <div class="vis-pied">
      <button type="button" class="vis-pas" data-sens="-1" aria-label="${dire("Image précédente", "Previous image")}">${icone("M19 12H5M11 6l-6 6 6 6")}</button>
      <p class="vis-legende"></p>
      <button type="button" class="vis-pas" data-sens="1" aria-label="${dire("Image suivante", "Next image")}">${icone("M5 12h14M13 6l6 6-6 6")}</button>
    </div>`;
  document.body.append(f);
  const scene = $(".vis-scene", f), img = $("img", scene), legende = $(".vis-legende", f), compte = $(".vis-compte", f), zoom = $(".vis-zoom", f), pas = $$(".vis-pas", f);
  let liste = [], rang = 0;
  const grande = () => scene.classList.contains("grande");

  /* Agrandir garde sous le curseur (ou au centre) l'endroit que l'on regardait */
  function agrandir(oui, x, y) {
    const a = img.getBoundingClientRect(), s = scene.getBoundingClientRect();
    x ??= s.left + s.width / 2; y ??= s.top + s.height / 2;
    const u = (x - a.left) / (a.width || 1), v = (y - a.top) / (a.height || 1);
    img.style.setProperty("--ajuste", a.width + "px");
    scene.classList.toggle("grande", oui); zoom.setAttribute("aria-pressed", String(oui));
    $("span", zoom).textContent = oui ? dire("Réduire", "Zoom out") : dire("Agrandir", "Zoom in");
    if (oui) { const b = img.getBoundingClientRect(); scene.scrollLeft += b.left + u * b.width - x; scene.scrollTop += b.top + v * b.height - y; }
  }
  function montrer(i) {
    rang = (i + liste.length) % liste.length;
    const a = liste[rang], fig = a.closest("figure"), vue = $("img", a) || (fig && $("img", fig)), texte = fig && $("figcaption", fig), url = a.getAttribute("href");
    agrandir(false); scene.scrollTo(0, 0); scene.classList.remove("erreur");
    if (img.getAttribute("src") !== url) { scene.classList.add("attend"); img.src = url; }
    img.alt = vue ? vue.alt : "";
    legende.innerHTML = texte ? texte.innerHTML : "";
    compte.textContent = liste.length > 1 ? dire(`Image ${rang + 1} sur ${liste.length}`, `Image ${rang + 1} of ${liste.length}`) : "";
    for (const b of pas) b.hidden = liste.length < 2;
    if (liste.length > 1) new Image().src = liste[(rang + 1) % liste.length].getAttribute("href"); /* la suivante est prête */
  }
  /* À l'ouverture, l'image doit être plus grande que dans la page : si elle ne l'est pas une fois
     ajustée à l'écran (photo haute, grand schéma), on l'ouvre déjà agrandie, par le haut */
  let dansLaPage = 0;
  function assezGrande() {
    if (dansLaPage && img.offsetWidth < dansLaPage * 1.1) agrandir(true, undefined, scene.getBoundingClientRect().top);
    dansLaPage = 0;
  }
  img.addEventListener("load", () => {
    img.style.setProperty("--l", img.naturalWidth); img.style.setProperty("--r", img.naturalWidth / img.naturalHeight);
    assezGrande(); scene.classList.remove("attend");
  });
  img.addEventListener("error", () => { scene.classList.remove("attend"); scene.classList.add("erreur"); compte.textContent = dire("L’image ne s’affiche pas.", "The image cannot be displayed."); });

  function ouvrir(a) {
    liste = $$(LIENS, a.closest(".fiche-comp, .autres-projets > li, section") || main).filter((x) => x === a || x.getClientRects().length);
    dansLaPage = 0; montrer(liste.indexOf(a));
    f.showModal(); scene.focus({ preventScroll: true });
    dansLaPage = $("img", a)?.offsetWidth || 0;
    if (!scene.classList.contains("attend")) assezGrande(); /* déjà chargée : « load » ne viendra pas */
  }
  /* En phase de capture : avant le retour visuel de site.js, qui croirait à un changement de page */
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.(LIENS);
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); ouvrir(a);
  }, true);

  /* ---------- Boutons, clavier, souris ---------- */
  let tire = null, aTire = false;
  zoom.addEventListener("click", () => agrandir(!grande()));
  $(".vis-fermer", f).addEventListener("click", () => f.close());
  for (const b of pas) b.addEventListener("click", () => montrer(rang + Number(b.dataset.sens)));
  img.addEventListener("click", (e) => { if (aTire) { aTire = false; return; } agrandir(!grande(), e.clientX, e.clientY); });
  f.addEventListener("click", (e) => { if (e.target === f || (e.target === scene && !grande()) || e.target.closest("a")) f.close(); });
  f.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const bouton = e.target.closest("button, a"), h = scene.clientHeight * .85;
    const vers = { ArrowUp: [0, -70], ArrowDown: [0, 70], PageUp: [0, -h], PageDown: [0, h], Home: [0, -1e5], End: [0, 1e5] }[e.key];
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      const sens = e.key === "ArrowLeft" ? -1 : 1;
      e.preventDefault(); if (grande()) scene.scrollBy(70 * sens, 0); else if (liste.length > 1) montrer(rang + sens);
    } else if (vers) { e.preventDefault(); if (grande()) scene.scrollBy(...vers); } /* la page derrière ne bouge pas */
    else if (!bouton && (e.key === " " || e.key === "Enter" || e.key === "+" || e.key === "-")) { e.preventDefault(); agrandir(e.key === "+" ? true : e.key === "-" ? false : !grande()); }
  });
  f.addEventListener("wheel", (e) => { if (!e.ctrlKey && !(grande() && e.target.closest(".vis-scene")) && !e.target.closest(".vis-legende")) e.preventDefault(); }, { passive: false });
  /* Image agrandie : on la déplace en la tirant à la souris (le doigt, lui, la fait défiler) */
  scene.addEventListener("pointerdown", (e) => { aTire = false; if (e.pointerType === "mouse" && e.button === 0 && grande()) tire = { x: e.clientX, y: e.clientY, g: scene.scrollLeft, h: scene.scrollTop }; });
  addEventListener("pointermove", (e) => { if (!tire) return; const x = e.clientX - tire.x, y = e.clientY - tire.y; if (Math.hypot(x, y) > 5) aTire = true; scene.scrollTo(tire.g - x, tire.h - y); });
  addEventListener("pointerup", () => { tire = null; });

  /* ---------- Au doigt : vers le bas on ferme, de côté on change d'image ---------- */
  let doigt = null;
  const pincee = () => (window.visualViewport?.scale || 1) > 1.02;
  const lacher = () => { doigt = null; scene.style.translate = ""; };
  scene.addEventListener("touchstart", (e) => { doigt = e.touches.length === 1 && !grande() && !pincee() ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
  scene.addEventListener("touchmove", (e) => {
    if (!doigt) return; if (e.touches.length > 1) return lacher();
    const x = e.touches[0].clientX - doigt.x, y = e.touches[0].clientY - doigt.y;
    scene.style.translate = Math.abs(y) > Math.abs(x) ? `0 ${Math.max(0, y)}px` : liste.length > 1 ? `${x}px 0` : "";
  }, { passive: true });
  scene.addEventListener("touchend", (e) => {
    if (!doigt) return;
    const x = e.changedTouches[0].clientX - doigt.x, y = e.changedTouches[0].clientY - doigt.y; lacher();
    if (y > 90 && y > 1.4 * Math.abs(x)) f.close(); else if (Math.abs(x) > 60 && Math.abs(x) > 1.4 * Math.abs(y) && liste.length > 1) montrer(rang + (x < 0 ? 1 : -1));
  }, { passive: true });
  scene.addEventListener("touchcancel", lacher, { passive: true });
  window.visualViewport?.addEventListener("resize", () => f.classList.toggle("pincee", pincee()));
})();
