/* ---------- « Et demain ? » : le chef d'orchestre ----------
   Le défilement est la télécommande de l'histoire : il avance, il recule, il s'arrête quand on s'arrête.
   Les durées sont en « écrans » (une hauteur de fenêtre). Sans WebGL 2 ou sans JavaScript, la page reste
   lisible : chaque moment s'affiche avec une image fixe et le même texte. */
import { Rendu } from "./rendu.js";
import { Magasin, borne, doux, mele } from "./outils.js";
import { SceneFilms } from "./film.js";

const D = { lampe: 2.7, tunnel: 1.15, invention: 1.5, descente: 1.8, drone: 3.4, pique: 1.3, mer: 3.5, batterie: 4.4, sortie: .4, vport: .6, aport: 1, port: 3.2, dport: .8, vville: .8, aville: .5, borne: 1.1, recharge: 3.4, liaison: .45, zero: 5, envol: .7, matin: 3, fin: .75 };
const T0 = D.lampe, T1 = T0 + D.tunnel, T2 = T1 + D.invention * 5, TD = T2 + D.descente, TC = TD + D.drone, T3 = TC + D.pique, T4 = T3 + D.mer, T5 = T4 + D.batterie + D.sortie + D.vport + D.aport, T6 = T5 + D.port + D.dport + D.vville + D.aville + D.borne, T7 = T6 + D.recharge + D.liaison, T8 = T7 + D.zero + D.envol, T9 = T8 + D.matin, TOTAL = T9 + D.fin;
/* L'avancée de chaque film, [défilement, film] : on ralentit là où il y a à lire */
const RYTHME = { batterie: [[0, 0], [.74, .885], [1, 1]], port: [[0, 0], [1, 1]], recharge: [[0, 0], [1, 1]], zero: [[0, 0], [.80, .885], [1, 1]], matin: [[0, 0], [1, 1]] };
const film = (n, p) => { const K = RYTHME[n]; let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++; const [a, x] = K[i], [b, y] = K[i + 1]; return mele(x, y, borne((p - a) / (b - a))); };
/* La batterie de l'histoire, à la fin de chaque scène : vide à « Zéro », pleine au matin */
/* Après la mer, une seule caméra, celle du drone, va d'un lieu à l'autre. Chaque ligne est un plan : film, partie du film,
   durée, et la façon d'aller au suivant : « monte » et « descend » sautent d'un palier à l'autre, « fond » mélange deux
   images prises exactement du même endroit, sans rien, le mouvement continue. */
const PLANS = [["batterie", "", D.batterie], ["batterie", "sortie", D.sortie, "monte"], ["port", "vport", D.vport, "descend"], ["port", "aport", D.aport], ["port", "", D.port], ["port", "dport", D.dport, "monte"], ["recharge", "vville", D.vville, "descend"], ["recharge", "aville", D.aville, "descend"], ["recharge", "borne", D.borne], ["recharge", "", D.recharge, "fond"], ["zero", "liaison", D.liaison], ["zero", "", D.zero], ["zero", "envol", D.envol, "fond"], ["matin", "", D.matin]].map(([n, partie, d, lien]) => ({ n, partie, d, lien }));
PLANS.reduce((s, x) => ((x.de = s), s + x.d), T4);
const CHARGE = [[T0 * .4, 100], [T2, 84], [T3, 70], [T4, 56], [T5, 42], [T6, 28], [T7, 14], [T7 + D.zero * .05, 0], [T8 + D.matin * .06, 0], [T8 + D.matin * .5, 100]];
/* L'écran de chargement : place des dix cellules et du boîtier dans l'image de la batterie (en part de l'image, tools/demain/blender/batterie-charge.py) */
const PILE = { x: [[.1074, .1754], [.1837, .2516], [.26, .3279], [.3363, .4042], [.4126, .4805], [.4889, .5568], [.5652, .6331], [.6415, .7094], [.7178, .7857], [.7941, .862]], pas: .0083, haut: .2124, bas: .7098, cadre: [.0531, .0708, .9162, .9375] };
const racine = document.documentElement, section = document.querySelector(".histoire"), vue = section?.querySelector(".histoire-vue"), toile = section?.querySelector("canvas");
const telephone = matchMedia("(max-width: 760px), (pointer: coarse)").matches;

function possible() { try { const g = document.createElement("canvas").getContext("webgl2"); if (!g) return false; const ok = !!g.getExtension("EXT_color_buffer_float") || !!g.getExtension("EXT_color_buffer_half_float"); g.getExtension("WEBGL_lose_context")?.loseContext(); return ok; } catch (e) { return false; } }

async function lancer() {
  /* La forme de la page est déjà posée par ouverture.js, avant l'affichage ; la hauteur exacte reste décidée ici */
  section.dataset.lancee = "oui"; section.classList.add("vive"); section.style.setProperty("--ecrans", (TOTAL + 1).toFixed(2)); racine.classList.add("nuit"); Site.mesurer();
  if (section.dataset.ecrans !== (TOTAL + 1).toFixed(2)) console.warn("demain.html : data-ecrans doit valoir " + (TOTAL + 1).toFixed(2));
  const mots = [...section.querySelectorAll("[data-mot]")].map((el) => ({ el, de: +el.dataset.mot })), textes = [...section.querySelectorAll("[data-de]")].map((el) => ({ el, de: +el.dataset.de, a: +el.dataset.a, o: -1 }));
  const jauge = section.querySelector(".h-jauge"), jt = jauge.querySelector("b"), guide = section.querySelector(".h-guide"), compteur = section.querySelector(".h-compteur"), passer = section.querySelector(".h-passer"), commandes = section.querySelector(".h-commandes"), bouton = section.querySelector(".h-lecture"), tour_ = bouton.querySelector(".h-avance"), pile = section.querySelector(".h-pile"), pleine = pile.querySelector(".h-pile-pleine"), taux = section.querySelector(".h-pile-etat b"), voile = section.querySelector(".h-voile");
  const rendu = new Rendu(toile, { mobile: telephone }), mag = new Magasin(section.dataset.base);
  const tailler = () => rendu.tailler(vue.clientWidth, vue.clientHeight, devicePixelRatio);
  tailler();
  /* La batterie se remplit au rythme du vrai chargement, cellule par cellule. Une fois pleine, elle va prendre sa place
     en haut à gauche : c'est la jauge de l'histoire. L'histoire, elle, est déjà là : rien ne la retarde */
  let but = 0, plein01 = 0, suite01 = null; const pc = (n) => n + (Site.en ? "%" : "\u00a0%");
  const remplir = (p) => {
    const k = Math.min(9, Math.floor(p * 10)), f = p * 10 - k, [a, b] = PILE.x[k], g = PILE.pas / 2, x0 = a - g, l = b - a + 2 * g, y = (1 - PILE.bas + (PILE.bas - PILE.haut) * f) * 100;
    pile.classList.toggle("monte", p > .012); pile.style.setProperty("--p", p.toFixed(3)); taux.textContent = pc(Math.round(p * 100)); const m = p >= .999 ? "none" : `linear-gradient(90deg, #000 ${((x0 - g) * 100).toFixed(2)}%, transparent ${((x0 + g) * 100).toFixed(2)}%), linear-gradient(0deg, #000 ${y.toFixed(1)}%, transparent ${(y + 5).toFixed(1)}%) ${(x0 / (1 - l) * 100).toFixed(2)}% 0 / ${(l * 100).toFixed(2)}% 100% no-repeat`;
    if (p > .012) pleine.style.webkitMask = pleine.style.mask = m;
  };
  (function pousser(avant) { requestAnimationFrame((t) => { const dt = Math.min(.1, (t - (avant || t)) / 1000); plein01 = suite01 ? Math.min(1, plein01 + dt / .4) : plein01 + (but - plein01) * (1 - Math.exp(-dt * 7)); remplir(plein01); if (suite01 && plein01 >= 1) suite01(); else if (section.classList.contains("vive")) pousser(t); }); })(0);
  const ranger = () => { suite01 = () => {
    const d = pile.getBoundingClientRect(), v = jauge.querySelector("span").getBoundingClientRect(), [x, y, x2, y2] = PILE.cadre, kx = v.width / (d.width * (x2 - x)), ky = v.height / (d.height * (y2 - y)), fini = () => section.classList.add("pile-posee");
    pile.animate([{ transform: "none", opacity: 1 }, { opacity: 1, offset: .82 }, { transform: `translate(${v.left - d.left - x * d.width * kx}px, ${v.top - d.top - y * d.height * ky}px) scale(${kx}, ${ky})`, opacity: 0 }], { duration: 950, easing: "cubic-bezier(.55, 0, .2, 1)", fill: "forwards" }); setTimeout(() => section.classList.add("jauge-la"), 780); setTimeout(fini, 960);
  }; };
  /* On commence dès que la première scène est là ; les autres films arrivent pendant qu'on la regarde */
  const tables = await mag.json("films/films.json"), films = new SceneFilms(rendu, mag, tables, telephone); let photos = 0, film1 = 0; const avance = () => { but = Math.max(but, photos * .3 + film1 * .7); };
  mag.surAvance = (k) => { photos = k; avance(); }; await Promise.all([mag.pret(), films.lampe.charger((k) => { film1 = k; avance(); })]);

  let haut = 0, cible = 0, pos = 0, avant = 0, dernier = performance.now(), visible = true, jourAvant = null, bouge = performance.now(), force = null;
  /* La brume et le fil du site se reposent tant que l'histoire remplit l'écran */
  let plein = false, repos = null; const reposer = (oui) => { if (oui !== repos) { repos = oui; Site.pause(oui); } };
  const mesurer = () => { haut = section.getBoundingClientRect().top + scrollY; };
  const lire = () => borne((scrollY - haut) / vue.clientHeight, 0, TOTAL + 1);
  function dessiner(s, t, dt) {
    const u = rendu.u; u.flash = u.noir = 0; rendu.blanc = doux(T9 - .12, T9 + D.fin * .6, s);
    /* La lampe s'allume, la caméra entre dans l'ampoule, file dans le filament et ressort sur l'établi de 1800 */
    if (s < T2) {
      films.garder(s < T1 ? ["lampe", "inventions"] : ["lampe", "inventions", "ville"]);
      if (s < T0) { const p = s / T0; u.flash = .9 * Math.pow(doux(.965, 1, p), 2); u.teinteFlash.setRGB(1, .62, .26); films.scene("lampe", "", p, u, dt); }
      else if (s < T1) { const p = (s - T0) / D.tunnel; u.flash = .9 * Math.pow(1 - doux(0, .12, p), 2) + .95 * Math.pow(doux(.84, 1, p), 2); u.teinteFlash.setRGB(1, mele(.62, .9, doux(.5, 1, p)), mele(.26, .8, doux(.5, 1, p))); if (p > .3) films.inventions.demander(0); films.scene("lampe", "fil", p, u, dt); }
      else { const p = (s - T1) / D.invention; u.flash = .95 * Math.pow(1 - doux(0, .13, p), 2); u.teinteFlash.setRGB(1, .9, .8); if (p > 4.6) { films.ville.demander(0); u.flash = .95 * Math.pow(doux(4.86, 5, p), 2); u.teinteFlash.setRGB(1, .7, .38); } films.scene("inventions", "", p / 5, u, dt); }
      return;
    }
    /* La lumière de l'élément s'ouvre sur Toulon vu de haut, on descend par paliers jusqu'au drone, on en fait le tour,
       puis il pique vers la mer et traverse la surface */
    u.teinteFlash.setRGB(1, .7, .38);
    films.garder(s < TD ? ["inventions", "ville", "drone"] : s < T3 ? ["ville", "drone", "mer"] : s < T4 ? ["ville", "mer", "batterie"] : s < T5 ? ["mer", "batterie", "port"] : s < T6 ? ["batterie", "port", "recharge"] : s < T7 ? ["port", "recharge", "zero"] : s < T8 ? ["recharge", "zero", "matin"] : ["zero", "matin"]);
    const suite = () => { const i = Math.max(0, PLANS.findLastIndex((x) => s >= x.de)), x = PLANS[i], q = borne((s - x.de) / x.d); films.voyage(PLANS[i - 1], x, PLANS[i + 1], x.partie ? q : film(x.n, q), q, u, dt); };
    if (s < TD) { const p = (s - T2) / D.descente; u.flash = .95 * Math.pow(1 - doux(0, .16, p), 2); films.descente(p, u, dt); }
    else if (s < TC) films.tour360((s - TD) / D.drone, u, dt, t);
    else if (s < T3 - .06) films.pique((s - TC) / (D.pique + .06), u, dt);
    else if (s < T4) { const x = s - T3; if (x > D.mer - .8) films.batterie.demander(0); films.sousLeau(borne((x + .06) / .22), borne((s - TC) / (D.pique + .06)), Math.max(0, x), doux(D.mer - .16, D.mer, x), u, dt, t); }
    else suite();
  }
  function habiller(s, dt = 0) {
    /* Pendant la lecture automatique, un texte long peut rester un peu plus loin que sa place (x.plus), le temps d'être lu */
    for (const x of textes) { if (x.plus) { if (s < x.de || s > x.a + x.plus) x.tenu = 0; else if (lecture !== null) { if (s <= x.a) x.tenu = Math.min(1, (x.tenu || 0) + dt * 3); } else if (x.tenu) x.tenu = Math.max(0, x.tenu - dt * 2.5); }
      const fin = x.a + (x.plus || 0) * (x.tenu || 0), m = Math.min(.16, (x.a - x.de) * .22), o = doux(x.de, x.de + m, s) * (1 - doux(fin - m, fin, s)); if (Math.abs(o - x.o) < .004 && (o > 0) === (x.o > 0)) continue; x.o = o; x.el.style.opacity = o.toFixed(3); x.el.style.translate = `0 ${((1 - doux(x.de, x.de + m, s)) * 34 - doux(fin - m, fin, s) * 26).toFixed(1)}px`; x.el.classList.toggle("la", o > .01); }
    for (const x of mots) x.el.classList.toggle("dit", s >= x.de);
    /* La batterie de l'histoire : pleine à la fin du chargement, elle se vide au fil des scènes */
    let n = 100; for (let i = 1; i < CHARGE.length; i++) { const [a, x] = CHARGE[i - 1], [b, y] = CHARGE[i]; if (s > a) n = mele(x, y, borne((s - a) / (b - a))); } n = Math.round(n); const vu = 1 - doux(T9 - .05, T9 + .2, s); jauge.style.opacity = vu.toFixed(3); if (jauge.dataset.n !== String(n)) { jauge.dataset.n = n; jauge.style.setProperty("--n", n / 100); jt.textContent = pc(n); }
    /* Les rayons du soleil : ils s'allument à mesure que l'histoire avance */
    const lu01 = borne(s / T9).toFixed(3); if (tour_.dataset.n !== lu01) { tour_.dataset.n = lu01; tour_.setAttribute("stroke-dasharray", lu01 + " 1"); }
    const p = borne((s - T0) / D.tunnel), an = Math.round(mele(2026, 1800, doux(.1, .93, p))); if (compteur.textContent !== String(an)) compteur.textContent = an;
    voile.style.opacity = Math.max(0, 1 - rendu.u.flash * 1.5 - rendu.u.eblouit - rendu.blanc * 2).toFixed(2); const la = (1 - doux(T9, T9 + .3, s)).toFixed(2); if (commandes.dataset.o !== la) { commandes.dataset.o = la; commandes.style.opacity = la; commandes.style.visibility = +la ? "" : "hidden"; }
    /* À la fin, l'image s'efface sur la page : la brume et le fil prennent le relais */
    const reste = 1 - doux(T9 + D.fin * .62, TOTAL, s); if (vue.dataset.o !== reste.toFixed(2)) { vue.dataset.o = reste.toFixed(2); vue.style.opacity = vue.dataset.o; } reposer(plein && reste === 1);
    section.classList.toggle("jour", s > T8 - D.zero * .03);
    const jour = rendu.blanc > .55; if (jour !== jourAvant) { jourAvant = jour; racine.classList.toggle("nuit", !jour); }
  }
  /* ---------- Lecture automatique ----------
     Le bouton fait avancer la page tout seul, comme une main qui défile : l'histoire avance à la cadence de ses vraies images,
     sans jamais en inventer entre deux. Elle ralentit sur les textes, mais ne s'arrête jamais (un arrêt passait pour une panne). C'est toujours le
     défilement qui mène : dès que le lecteur défile, touche l'écran ou se sert du clavier, il reprend la main là où il est. */
  const CADENCE = 24, TUNNEL = 30, VITE = .8, DOUX = .55, FREIN = 1.9, FIN = TOTAL + .96, PRETS = [[0, "lampe"], [T1, "inventions"], [T2, "ville"], [TD, "drone"], [T3, "mer"], [T4, "batterie"], [PLANS.find((x) => x.partie === "vport").de, "port"], [PLANS.find((x) => x.partie === "vville").de, "recharge"], [PLANS.find((x) => x.partie === "liaison").de, "zero"], [T8, "matin"]];
  /* L'image réelle montrée à chaque instant, puis la vitesse qui en fait défiler CADENCE par seconde */
  const imageA = (s) => { if (s < T0) return ["lampe", films.place("lampe", "", s / T0)]; if (s < T1) return ["lampe", films.place("lampe", "fil", (s - T0) / D.tunnel)]; if (s < T2) return ["inventions", films.place("inventions", "", (s - T1) / D.invention / 5)]; if (s < TD) return ["ville", films.palier((s - T2) / D.descente).v]; if (s < TC) return ["drone", (s - TD) / D.drone * (films.drone.duree - 1)]; if (s < T3 - .06) return ["ville", tables.chute.de + (tables.chute.n - 1) * (s - TC) / (D.pique + .06)]; if (s < T4) return ["mer", films.fond(Math.max(0, s - T3))]; const x = PLANS.findLast((y) => s >= y.de), q = borne((s - x.de) / x.d); return [x.n, films.place(x.n, x.partie, x.partie ? q : film(x.n, q))]; };
  const PAS = .01, N = Math.ceil(FIN / PAS), DENSITE = (() => { const pas = []; let av = null; for (let i = 0; i <= N; i++) { const [n, v] = imageA(Math.min(i * PAS, T9)), r = films[n].rang(v), e = av && av[0] === n ? Math.abs(r - av[1]) : 0; pas.push(e < 6 ? e : pas.at(-1) || 0); av = [n, r]; } return pas.map((_, i) => { const L = pas.slice(Math.max(1, i - 6), i + 7); return L.reduce((a, b) => a + b, 0) / (L.length || 1) / PAS; }); })();
  const ALLURES = DENSITE.map((d, i) => (i * PAS > T9 ? DOUX : Math.min(VITE, (i * PAS >= T0 && i * PAS < T1 ? TUNNEL : CADENCE) / Math.max(1, d))));
  /* Le temps de lire chaque texte : s'il manque, le texte reste affiché un peu plus loin, puis l'avancée ralentit. Jamais moins de
     LENT images par seconde : on voit toujours que l'histoire avance */
  const LENT = 5, PLUS = .6;
  textes.forEach((x, n) => {
    if (x.de < 0) return; const i0 = Math.round(x.de / PAS), i1 = Math.round(x.a / PAS); if (x.el.querySelector("[data-mot], .h-compteur")) { for (let i = i0; i < i1; i++) ALLURES[i] = Math.min(ALLURES[i], DOUX); return; }
    const m = Math.min(.16, (x.a - x.de) * .22) * .6, lire = .8 + .25 * x.el.textContent.trim().split(/\s+/).length, limite = Math.min(x.a + PLUS, (textes[n + 1]?.de ?? T9) - .06) - m, de = Math.round((x.de + m) / PAS); let i = de, vu = 0, im = 0;
    for (; i * PAS < x.a - m || (vu < lire && i * PAS < limite); i++) { const t = PAS / ALLURES[i]; vu += t; im += ALLURES[i] * DENSITE[i] * t; }
    x.plus = Math.max(0, i * PAS + m - x.a); if (vu < lire) { const k = Math.min(1, Math.max(vu / lire, LENT / Math.max(LENT, im / vu))); for (let j = de; j < i; j++) ALLURES[j] *= k; }
  });
  const VITESSES = ALLURES.map((_, i) => { const L = ALLURES.slice(Math.max(0, i - 5), i + 6); return L.reduce((a, b) => a + b, 0) / L.length; }), allure = (s) => VITESSES[borne(Math.round(s / PAS), 0, N)];
  let lecture = null, vitesse = 0, pose = null, elan = 0, attente = 0, souris = 0, cran = 0, perdue = false;
  function jouer(oui) {
    if (oui === (lecture !== null)) return; lecture = oui ? lire() : null; vitesse = attente = cran = 0; pose = null; elan = .4; souris = performance.now(); bouton.classList.toggle("joue", oui); bouton.classList.remove("h-patience");
    if (oui) films.ouvrirSuite(); else bouge = performance.now();
  }
  function avancer(dt) {
    /* Au départ, on laisse finir un défilement déjà lancé ; ensuite, un écart veut dire que le lecteur a bougé la page */
    if (elan > 0) { elan -= dt; if (pose !== null && Math.abs(scrollY - pose) > 4) lecture = lire(); } else if (pose !== null && Math.abs(scrollY - pose) > 24) return jouer(false);
    if (document.querySelector("dialog[open]")) return jouer(false);
    /* Un film pas encore arrivé : on l'attend un peu plutôt que de montrer une image fixe, et le bouton le dit */
    const film = films[PRETS.findLast(([de]) => lecture + .3 >= de)[1]], manque = !film.pret && attente < 15; attente = manque ? attente + dt : film.pret ? 0 : attente;
    bouton.classList.toggle("h-patience", manque && attente > .4); cran = Math.max(0, cran - dt * 40);
    vitesse += ((manque ? 0 : allure(lecture)) - vitesse) * (1 - Math.exp(-dt * 3.5)); vitesse = Math.min(vitesse, (FIN - lecture) * 1.4 + .03); lecture = Math.min(FIN, lecture + vitesse * dt);
    scrollTo({ top: haut + lecture * vue.clientHeight, behavior: "instant" }); pose = scrollY;
    if (lecture >= FIN - .002) { const ici = [bouton, document.body].includes(document.activeElement); jouer(false); if (ici) document.getElementById("suite").focus({ preventScroll: true }); }
  }
  bouton.addEventListener("click", () => jouer(lecture === null));
  const main = () => { if (lecture !== null) jouer(false); };
  /* Un pavé tactile envoie encore de tout petits mouvements quand on le quitte : il faut un vrai geste pour reprendre la main */
  addEventListener("wheel", (e) => { if (e.ctrlKey || lecture === null) return; cran += Math.abs(e.deltaY) * (e.deltaMode ? 30 : 1); if (cran > 14) main(); }, { passive: true }); addEventListener("pointermove", () => { souris = performance.now(); }, { passive: true }); addEventListener("touchmove", main, { passive: true });
  addEventListener("keydown", (e) => {
    if (lecture === null || e.ctrlKey || e.altKey || e.metaKey) return; if (e.key === " " && e.target.closest("a, button, summary")) return;
    if (e.key === " ") e.preventDefault(); if ([" ", "Escape", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(e.key)) main();
  });
  function tour(maintenant) {
    requestAnimationFrame(tour); const dt = Math.min(.1, (maintenant - dernier) / 1000); dernier = maintenant; if (perdue) return; if (lecture !== null && !document.hidden) avancer(dt); if (!visible || document.hidden) return;
    if (pos > T0) films.ouvrirSuite();
    cible = force ?? lecture ?? lire(); if (Math.abs(cible - avant) > .001) { bouge = maintenant; avant = cible; }
    /* La caméra suit le doigt ou la molette avec un peu d'inertie, comme sur un rail */
    pos += (cible - pos) * (1 - Math.exp(-dt * 5.2)); if (Math.abs(cible - pos) < .0004) pos = cible;
    const s = Math.min(pos, TOTAL); dessiner(s, maintenant / 1000, dt); habiller(s, dt); rendu.adapter(dt);
    const attend = bouton.classList.contains("h-patience"); guide.classList.toggle("la", attend || (lecture === null && maintenant - bouge > 300 && s < .1)); guide.classList.toggle("h-patience", attend);
    commandes.classList.toggle("h-calme", lecture !== null && !attend && maintenant - souris > 2500);
  }
    mesurer(); pos = cible = avant = lire();
  rendu.calibrer(() => dessiner(1.2, 1, .016));
  const retailler = () => { tailler(); mesurer(); pose = null; }; Site.surTaille(retailler); addEventListener("resize", retailler);
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; plein = visible && e[0].intersectionRatio > .98; if (!visible) reposer(false); }, { threshold: [0, .5, .985, 1] }).observe(vue);
  toile.addEventListener("webglcontextlost", (e) => { e.preventDefault(); jouer(false); perdue = true; figer(); });
  /* À l'impression, les images fixes remplacent la 3D : on les charge en douce, une fois l'histoire prête (400 Ko) */
  const papier = () => section.querySelectorAll(".h-image").forEach((i) => { i.loading = "eager"; }); setTimeout(papier, 5000); addEventListener("beforeprint", papier);
  /* « Passer l'histoire » : on y va d'un coup, sans tout faire défiler */
  passer.addEventListener("click", (e) => { const s = document.getElementById("suite"); e.preventDefault(); s.scrollIntoView({ behavior: "instant" }); s.focus({ preventScroll: true }); pos = cible = lire(); });
  /* Pour les contrôles : aller à un moment précis et y rester */
  window.Histoire = { T0, T1, T2, TD, TC, T3, T4, T5, T6, T7, T8, T9, TOTAL, rendu, films, aller(s, t = 3) { force = s; pos = s; dessiner(s, t, .016); habiller(s); }, liberer() { force = null; }, get etat() { return { pos, lecture, vitesse }; } };
  requestAnimationFrame((t) => { dernier = t; tour(t); section.classList.add("prete"); but = 1; ranger(); });
  /* Les films suivants arrivent pendant que l'on regarde la première scène. En attendant, une image fixe. */
  films.charger().catch((e) => console.warn("Films :", e));
}
/* Pas de 3D possible : la version illustrée, avec les mêmes textes */
function figer() { section.dataset.lancee = "oui"; section.classList.remove("vive", "prete", "pile-posee", "jauge-la"); vue.style.opacity = ""; section.classList.add("fixe"); racine.classList.remove("nuit"); section.querySelectorAll("[data-de]").forEach((el) => el.removeAttribute("style")); Site.pause(false); Site.mesurer(); }

if (section) {
  if (!possible()) figer(); else lancer().catch((e) => { console.warn("Histoire :", e); figer(); });
}
