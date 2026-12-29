/* ---------- Moteur commun du site ----------
   La brume, le fil, la bille du menu, le rail des pages longues,
   les aperçus qui se déplient et les petites réactions au curseur.
   Une page décrit le trajet de son fil avec Site.trajet(f) et ajoute son travail à chaque image
   avec Site.surImage(f). Sans JavaScript, chaque page reste complète et lisible. */
const Site = (() => {
  const racine = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const limite = (v, a, b) => Math.min(b, Math.max(a, v));
  const cadre = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, l: r.width, h: r.height }; };
  const milieu = (el) => { const r = cadre(el); return { x: r.x + r.l / 2, y: r.y + r.h / 2 }; };
  const grand = () => innerWidth > 1120;
  const crochets = { anim: [], taille: [], image: [], mesure: [] };
  /* Langue de la page (dossier en/ : anglais) : les quelques mots écrits par les scripts suivent */
  const en = racine.lang === "en";
  const dire = (fr, anglais) => (en ? anglais : fr);
  /* Les animations sont toujours actives : l'interrupteur « Animations » a été retiré (19/12/2026),
     le mode sans animation faisait dévier le fil un instant au défilement. À la place, la page se pose
     d'elle-même quand personne n'y touche (voir « Repos »). */
  const anim = true;
  let trajetPage = null;
  const anime = () => anim;
  function appliquerAnim() { racine.classList.remove("calme"); }

  /* ---------- Retour visuel : un clic vers une autre page se voit tout de suite ----------
     Le lien cliqué reste enfoncé et une ligne se remplit en haut de l'écran ; rien d'autre ne bouge.
     La page suivante remplace celle-ci d'un coup, déjà complète, et termine la ligne. Rien ne change pour
     un lien qui ouvre un autre onglet, un courriel, un téléchargement ou une ancre de la même page.
     Les deux états s'appellent « vers-page » et « lien-clique » : des noms que rien d'autre n'utilise.
     Nommés « part » et « en-cours », ils recevaient les styles des jauges et de la frise, et la page
     entière se repliait dans une colonne de 96 px à chaque clic (corrigé le 25/12/2026). */
  const ligne = document.createElement("div");
  ligne.className = "chargement"; ligne.setAttribute("aria-hidden", "true");
  let enCours = null;
  function partir(a) {
    if (enCours) enCours.classList.remove("lien-clique");
    enCours = a; a.classList.add("lien-clique"); racine.classList.add("vers-page"); document.body.setAttribute("aria-busy", "true");
    try { sessionStorage.setItem("chargement", "1"); } catch (e) { /* la ligne ne sera pas terminée à l'arrivée */ }
  }
  function revenir() {
    racine.classList.remove("vers-page"); document.body.removeAttribute("aria-busy");
    if (enCours) enCours.classList.remove("lien-clique"); enCours = null;
    try { sessionStorage.removeItem("chargement"); } catch (e) { /* rien */ }
  }
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.("a[href]");
    if (!a || a.hasAttribute("download") || (a.target && a.target !== "_self")) return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || !/^https?:$/.test(u.protocol)) return;
    if (u.pathname === location.pathname && u.search === location.search) return; /* ancre de la même page */
    /* La page suivante est souvent déjà prête (« speculationrules ») : sans ces deux images d'attente (environ
       30 ms), on partait avant que la ligne et le lien enfoncé soient dessinés, et le clic ne se voyait pas */
    e.preventDefault(); partir(a);
    let parti = false; const aller = () => { if (!parti) { parti = true; location.assign(u.href); } };
    requestAnimationFrame(() => requestAnimationFrame(aller)); setTimeout(aller, 150);
  });
  /* Retour arrière (page gardée en mémoire par le navigateur) : plus rien en cours */
  addEventListener("pageshow", (e) => { if (e.persisted) revenir(); });

  /* ---------- Boutons Précédent, Suivant et Actualiser : on retrouve la page là où on l'avait laissée ----------
     Le navigateur s'en charge quand il a gardé la page en mémoire. Quand il la recharge, il la replace
     avant que sa hauteur soit connue : on revenait alors presque en haut. La position est donc notée en
     quittant la page, une par étape de la visite, et rétablie avant l'affichage. Le navigateur est alors
     prié de ne plus y toucher : juste après le chargement, il remettait parfois une position plus ancienne. */
  const cleDefil = () => "defil:" + ((window.navigation && navigation.currentEntry && navigation.currentEntry.key) || location.pathname);
  addEventListener("pagehide", () => { try { sessionStorage.setItem(cleDefil(), String(Math.round(scrollY))); } catch (e) { /* le navigateur fera au mieux */ } });
  const reglerDefil = (v) => { try { history.scrollRestoration = v; } catch (e) { /* le navigateur garde son réglage */ } };
  let touchee = false; /* le visiteur a déjà pris la main : on ne le déplace plus */
  for (const g of ["wheel", "touchstart", "pointerdown", "keydown"]) addEventListener(g, () => { touchee = true; }, { passive: true, once: true });
  function replacer() {
    if (touchee) return;
    const n = performance.getEntriesByType("navigation")[0];
    if (n && /^(back_forward|reload)$/.test(n.type)) {
      let y = NaN; try { y = parseFloat(sessionStorage.getItem(cleDefil())); } catch (e) { /* rien de noté */ }
      if (y >= 0) { reglerDefil("manual"); if (Math.abs(y - scrollY) > 1) scrollTo({ top: y, behavior: "instant" }); return; }
    }
    /* Lien vers un endroit précis (« #carte-borne ») : la page y est déjà quand elle s'affiche */
    let but = null; try { but = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) { /* adresse mal formée */ }
    if (but) but.scrollIntoView({ block: "start", behavior: "instant" });
  }

  /* ---------- Taille de la fenêtre et de la page ---------- */
  let minuteur, largeur = innerWidth, hauteur = innerHeight;
  const prevenirTaille = () => { clearTimeout(minuteur); minuteur = setTimeout(() => crochets.taille.forEach((f) => f()), 90); };
  addEventListener("resize", () => { if (innerWidth !== largeur || Math.abs(innerHeight - hauteur) > 140) { largeur = innerWidth; hauteur = innerHeight; prevenirTaille(); } });
  if (window.ResizeObserver) new ResizeObserver(prevenirTaille).observe(document.body);

  /* ---------- Couleurs et brume ---------- */
  let brume = { ok: false, foyers: [] }, coul = {};
  function lancerBrume() {
    const t = $(".brume");
    if (t && typeof Brume !== "undefined") { try { brume = new Brume(t); } catch (e) { brume = { ok: false, foyers: [] }; } }
    racine.classList.toggle("sans-brume", !brume.ok);
  }
  function lireCouleurs() {
    const s = getComputedStyle(racine), v = (n) => s.getPropertyValue(n).trim();
    coul = { fil: v("--fil"), fil2: v("--fil2"), pale: v("--pale") };
    if (brume.ok) brume.couleurs(v("--fond"), v("--c1"), v("--c2"), v("--c3"));
  }

  /* ---------- Le fil ---------- */
  const toile = $(".toile-fil"), c = toile ? toile.getContext("2d") : null, RESERVE = 240;
  const fil = new Trait(), avenir = new Trait({ genre: "avenir", pas: 5 });
  const cam = { x: 0, y: 0, l: 0, h: 0, r: 1, vie: 1 };
  let W = 0, V = 0, pageH = 0, smax = 1, baies = [], largeurs = new Float32Array(1), proches = [], photos = [], suiviJusqua = 0;

  /* Ce que reçoit la page pour décrire son fil */
  function contexte() {
    const A = [], rang = $(".tete-rang"), x0 = rang ? cadre(rang).x : 26, bus = Math.min(34, x0 * .47), xg = x0 - bus;
    return {
      A, W, V, smax, x0, bus, xg, xd: W - xg, grand: grand(), foyers: brume.foyers, baies, avenir, cadre, milieu, $, $$,
      lire: (y, f = .62) => y - V * f,
      va: (x, y, a, o = {}) => A.push({ x, y, a, b: .1, ...o }),
      /* Du bord gauche au bouton « étape suivante » posé à droite : un arrondi sous le bouton de retour, puis une ligne presque droite */
      rejoindre(el) {
        const f = cadre(el), bas = f.y + f.h; if (f.x - xg < 260) return;
        A.push({ x: xg, y: f.y + f.h / 2, a: 90, k: .39, b: .14, s: Math.min(f.y - V * .62, smax - V * .3) }, { x: xg + 104, y: bas + 30, a: 0, k: .39, b: .16, s: Math.min(f.y - V * .56, smax - V * .24) });
      },
      /* Le fil fait le tour d'un bouton, puis s'arrête dessous */
      entourer(el, o = {}) {
        const f = cadre(el), x = f.x - 8, y = f.y - 8, l = f.l + 16, h = f.h + 16, r = h / 2, b = o.b ?? .3;
        A.push({ x: x + r, y: y + h, a: 0, k1: o.k1 ?? .42, k2: .3, b, fixe: 20, s: o.s, nom: o.nom }, { x: x + l - r, y: y + h, a: 0, k1: .3, k2: .39, b, fixe: 20 }, { x: x + l, y: y + r, a: -90, k: .39, b, fixe: 20 },
          { x: x + l - r, y, a: 180, k1: .39, k2: .3, b, fixe: 20 }, { x: x + r, y, a: 180, k1: .3, k2: .39, b, fixe: 20 }, { x, y: y + r, a: 90, k: .39, b, fixe: 20 }, { x: x + r, y: y + h, a: 0, k: .39, b, nom: "fin", fixe: 20, s: o.fin ?? smax - 8 });
        return f;
      },
      /* Le fil s'enroule une fois autour d'un bouton « voir plus » de l'accueil, puis repart.
         Repères du contour : 0 haut gauche, 1 haut droit, 2 droite, 3 bas droit, 4 bas gauche, 5 gauche.
         de : où il arrive ; a : d'où il repart (par défaut le même) ; sens : 1 horaire, -1 antihoraire. */
      boucler(el, o = {}) {
        const f = cadre(el), m = o.marge ?? 9, x = f.x - m, y = f.y - m, l = f.l + 2 * m, h = f.h + 2 * m, r = h / 2, b = o.b ?? .14, sens = o.sens ?? 1;
        const P = [[x + r, y, 0], [x + l - r, y, 0], [x + l, y + r, 90], [x + l - r, y + h, 180], [x + r, y + h, 180], [x, y + r, 270]];
        const de = o.de ?? 5, a = o.a ?? de, pas = ((a - de) * sens % 6 + 6) % 6 || 6, k = .39;
        /* L'enroulement se dessine pendant le défilement : il commence quand le bouton arrive aux trois quarts
           de l'écran et se termine quand il atteint un peu moins de la moitié. Chaque repère du contour a sa part. */
        /* Jamais avant le repère précédent : sinon le début de la boucle s'allumerait d'un coup */
        let avant = -1e9; for (let i = A.length - 1; i >= 0; i--) if (A[i].s !== undefined) { avant = A[i].s; break; }
        const s0 = Math.max(o.s0 ?? f.y - V * .78, avant + V * .03), s1 = Math.min(Math.max(o.s1 ?? f.y - V * .4, s0 + V * .3), smax - 4);
        const point = (i, extra = {}) => { const [px, py, an] = P[((i % 6) + 6) % 6]; A.push({ x: px, y: py, a: sens > 0 ? an : an + 180, k, b, fixe: 18, ...extra }); };
        point(de, { k1: o.k1 ?? .45, s: s0, nom: o.nom });
        for (let j = 1; j <= pas; j++) point(de + j * sens, { s: s0 + (s1 - s0) * j / pas, ...(j === pas ? { k2: o.k2 ?? .45 } : {}) });
        f.fin = s1;
        return f;
      },
    };
  }

  /* Trajet par défaut d'une page intérieure : il traverse la tête de page à droite, rejoint le
     rail (ou descend le long de la marge), puis reprend plus bas pour entourer l'étape suivante. */
  function trajetDefaut(F) {
    const { W, V, va, lire, xg, smax } = F, tete = $(".page-tete"), dossier = $(".dossier"), rf = $(".rail-fil"), suite = $$(".visite-suite").find((el) => el.getClientRects().length);
    if (!tete) return;
    const T = cadre(tete), D = dossier && rf ? cadre(dossier) : null, cote = $(".page-tete-cote", tete);
    /* Le fil traverse la page sous le dernier bloc de la tête (chapeau, niveaux de lecture) : jamais sur le texte */
    const fond = Math.max(...[...tete.children].map((e) => { const c = cadre(e); return c.y + c.h; }));
    const ym = fond + Math.max(14, Math.min(34, (T.y + T.h - fond) / 2));
    let bas;
    if (F.grand) {
      va(W + 40, T.y + 40, 172, { b: .2 });
      if (cote) {
        /* Un bloc occupe la droite de la tête (le tableau des jauges) : le fil descend dans la marge, à côté */
        const C = cadre(cote), xr = C.x + C.l + Math.max(14, (W - C.x - C.l) / 2);
        va(xr, C.y + 24, 90, { k: .5, b: .2 });
        va(xr, C.y + C.h - 24, 90, { b: .18 });
        va(xr - 34, ym, 180, { k: .5, b: .16 });
      } else va(W * .84, T.y + T.h * .46, 100, { b: .22 });
      va(W * .62, ym, 180, { b: .15, s: 0 });
      /* Puis il entre dans le rail par le haut (ou descend le long de la marge) */
      const x = D ? D.x + 13 : xg; bas = D ? D.y + rf.offsetTop : ym + 90;
      va(x + 56, ym, 180, { b: .12 });
      va(x, bas, 90, { k: .5, b: .1, s: lire(bas, .5) });
    } else {
      va(W + 30, T.y + 10, 184, { b: .16 });
      va(F.xd, T.y + 90, 90, { k: .5, b: .14 });
      va(F.xd, ym - 44, 90, { k: .39, b: .12, s: 0 });
      va(F.xd - 44, ym, 180, { k: .39, b: .12 });
      /* Sur téléphone, le rail est une barre sous le bandeau : le fil y entre par la gauche */
      if (D) { bas = D.y + rf.offsetTop + rf.offsetHeight / 2 - 5; va(xg + 34, ym, 180, { k: .39 }); va(xg, Math.min(ym + 34, bas - 12), 90, { k: .39 }); va(D.x, bas, 0, { k: .5, b: .1, s: lire(bas, .5) }); }
      else { const r = Math.min(76, W * .12); bas = ym + r; va(xg + r, ym, 180, { k: .39, b: .12 }); va(xg, bas, 90, { k: .39, b: .12, s: lire(bas) }); }
    }
    F.foyers[0] = { px: W * (F.grand ? .84 : .9), py: T.y + T.h * .42, rx: Math.max(W * .3, 220), ry: V * .42, force: .8, chaud: .35 };
    if (D) bas = D.y + D.h;
    else for (const h of $$("main > section > .grille > h2, main > section > h2, main .colonne > section > h2")) { const y = cadre(h).y + 30; if (y > bas + 80) { va(xg, y, 90, { b: .1, s: lire(y) }); bas = y; } }
    if (suite) {
      const S = cadre(suite);
      if (D && F.grand) {
        /* En fin de lecture, le rail est poussé en bas du dossier : le fil repart de son dernier repère */
        const yf = D.y + D.h - 26;
        va(D.x + 13, yf, 90, { saut: true, b: .1, s: lire(yf, .7) });
        if (S.y - yf > 330) va(xg, yf + 170, 90, { k: .45, b: .12, s: lire(yf + 170, .7) });
      } else if (D) va(xg, Math.max(bas + 30, S.y - 260), 90, { saut: true, b: .12, s: lire(bas) });
      if (!(D && F.grand) || S.y - bas > 160) va(xg, S.y - 60, 90, { b: .14, s: lire(S.y - 60, .7) });
      F.rejoindre(suite);
      F.entourer(suite, { s: Math.min(lire(S.y + S.h, .8), smax - V * .14) });
      F.foyers[1] = { px: S.x + S.l * .6, py: S.y + 10, rx: Math.max(W * .4, 300), ry: V * .4, force: .85, chaud: .44 };
    }
  }

  function mesurer() {
    if (!toile) return;
    W = racine.clientWidth; V = innerHeight;
    crochets.mesure.forEach((f) => f());
    pageH = racine.scrollHeight; smax = Math.max(1, pageH - V);
    const l = W, h = Math.min(V + 2 * RESERVE, pageH), r = Math.min(devicePixelRatio || 1, 2);
    if (cam.l !== l || cam.h !== h || cam.r !== r) { Object.assign(cam, { l, h, r }); toile.width = Math.round(l * r); toile.height = Math.round(h * r); toile.style.width = l + "px"; toile.style.height = h + "px"; cam.pose = undefined; }
    if (brume.ok && (brume.L !== brume.toile.clientWidth || brume.H !== brume.toile.clientHeight)) brume.tailler();
    baies.length = 0; brume.foyers.length = 0; avenir.n = 0;
    const F = contexte();
    try { (trajetPage || trajetDefaut)(F); } catch (e) { F.A.length = 0; console.warn("Fil :", e.message); }
    if (F.A.length > 1) {
      fil.poser(F.A);
      const an = fil.ancres; largeurs = new Float32Array(fil.n);
      for (let i = 0, k = 0; i < fil.n; i++) { const d = i * fil.e; while (k < an.length - 2 && an[k + 1].l < d) k++; const t = limite((d - an[k].l) / (an[k + 1].l - an[k].l || 1), 0, 1); largeurs[i] = an[k].b + (an[k + 1].b - an[k].b) * t; }
      for (let i = baies.length - 1; i >= 0; i--) { const b = baies[i]; if (fil.noms[b.de] && fil.noms[b.a]) { b.de = fil.noms[b.de].l; b.a = fil.noms[b.a].l; } else baies.splice(i, 1); }
    } else fil.n = 0;
    for (const q of lettres) { const p = milieu(q.el); q.x = p.x - q.u; q.y = p.y - q.v; }
    mesurerMenu(); mesurerRail();
    proches = $$("main :is(.jalon, .bouton:not(.bouton-final), .pas, .guide svg)").map((el) => { const p = milieu(el), d = el._p || { x: 0, y: 0, e: 1 }; return { el, x: p.x - d.x, y: p.y - d.y, noeud: el.matches(".jalon, svg"), large: el.offsetWidth || 52, d: (el._p = d) }; });
    photos = $$("main :is(.baie img, .heros-portrait img)").map((el) => { const r2 = cadre(el.parentElement); return { el, y: r2.y, h: r2.h, f: el.closest(".baie") ? 9 : 5, d: (el._d = el._d || { x: 0, y: 0 }) }; });
    decouper(true);
  }
  /* Une photo bordée par le fil suit le fil quand il vibre */
  function decouper(force) {
    if (!fil.n) return;
    for (const b of baies) {
      if (!force && (b.cadre.y > scrollY + V + 80 || b.cadre.y + b.cadre.h < scrollY - 80)) continue;
      const { forme, agite } = fil.contour(b.de, b.a, b.cadre, b.coins);
      if (force || agite || b.agite) b.el.style.clipPath = forme;
      b.agite = agite;
    }
  }

  /* ---------- La bille du menu : posée sur la page ouverte, dès le premier affichage ---------- */
  const menuFil = $(".menu-fil"), liens = $$(".menu li a"), etapes = $$("main [data-etape]").sort((a, b) => a.dataset.etape - b.dataset.etape);
  const ici = Math.max(0, liens.findIndex((a) => a.hasAttribute("aria-current")));
  const DER = Math.max(1, liens.length - 1); /* dernier arrêt : le bouton CV & Contact */
  let arrets = liens.map((a, i) => i), hauts = [], posMenu = ici, montre = -1;
  function mesurerMenu() {
    if (!menuFil) return;
    const m = $(".menu").getBoundingClientRect();
    arrets = liens.map((a) => { const r = a.getBoundingClientRect(); return r.width ? (a.closest(".menu-cv") ? r.left - m.left - 2 : r.left + r.width / 2 - m.left) : 0; });
    if (!arrets[DER]) arrets[DER] = Math.min(m.width - 14, arrets[DER - 1] + (arrets[DER - 1] - arrets[DER - 2]) * .8);
    menuFil.style.setProperty("--g", arrets[0].toFixed(1) + "px"); menuFil.style.setProperty("--l", (arrets[DER] - arrets[0]).toFixed(1) + "px");
    hauts = etapes.map((el) => cadre(el).y - V * .42);
  }
  function repererMenu() {
    if (!menuFil) return;
    /* La bille dit toujours la page ouverte : elle ne suit pas le défilement de l'accueil (elle laissait
       croire qu'on avait changé de page) et ne glisse pas d'une rubrique à l'autre entre deux pages. */
    const k = Math.min(DER - 1, Math.floor(posMenu)), p = arrets[k] + (arrets[k + 1] - arrets[k]) * (posMenu - k) - arrets[0];
    menuFil.style.setProperty("--p", p.toFixed(1) + "px"); menuFil.classList.toggle("fini", posMenu > DER - .06);
    const n = liens.filter((a, i) => i < posMenu - .02).length; if (n !== montre) { montre = n; liens.forEach((a, i) => a.classList.toggle("passe", i < n)); }
  }

  /* ---------- Le rail des pages longues : « Partie 2 sur 6 » et sa bille ---------- */
  let rail = null;
  function mesurerRail() {
    const f = $(".rail-fil"); if (!f) { rail = null; return; }
    const li = $$(".rail li a"), cibles = li.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
    if (li.length < 2 || cibles.some((x) => !x)) { rail = null; return; }
    const r = f.getBoundingClientRect(), debout = grand(), n = li.length, ys = cibles.map((x) => cadre(x).y - V * .42);
    ys[0] = -1e9;
    for (let i = n - 1, lim = smax - 3; i > 0; i--) { ys[i] = Math.min(ys[i], lim); lim = ys[i] - Math.min(90, V * .12); }
    rail = { f, li, ys, n, p: li.map((a, i) => { if (!debout) return r.width * i / (n - 1); const q = a.getBoundingClientRect(); return q.top + q.height / 2 - r.top; }), k: -1, pos: rail ? rail.pos : 0, compte: $(".rail-compte"), debout };
  }
  function repererRail(s, dt) {
    if (!rail) return; const { ys, p, li, n } = rail;
    let k = 0; while (k < n - 1 && s >= ys[k + 1]) k++;
    const but = k === n - 1 ? k : k + lisse(ys[k + 1] - V * .25, ys[k + 1], s);
    rail.pos += (but - rail.pos) * (dt ? 1 - Math.exp(-dt * 11) : 1);
    const j = Math.min(n - 2, Math.floor(rail.pos)); rail.f.style.setProperty("--p", (p[j] + (p[j + 1] - p[j]) * (rail.pos - j)).toFixed(1) + "px");
    const ici2 = Math.round(but); if (ici2 === rail.k) return; rail.k = ici2;
    li.forEach((a, i) => { a.classList.toggle("passe", i < ici2); if (i === ici2) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    if (rail.compte) rail.compte.textContent = `${dire("Partie", "Part")} ${ici2 + 1} ${dire("sur", "of")} ${n}${rail.debout ? "" : dire("\u00a0: ", ": ") + ($(".nom", li[ici2]) || li[ici2]).textContent.trim()}`;
  }

  /* ---------- Résumé, aperçu, projet complet : un aperçu se déplie sur place ---------- */
  function deplier(ap, ouvrir, retour, direct) {
    const b = $(`button[aria-controls="${ap.id}"]`); if (!b || ap.classList.contains("ouvert") === ouvrir) return;
    b.setAttribute("aria-expanded", String(ouvrir)); ap.classList.toggle("ouvert", ouvrir);
    const res = b.previousElementSibling, petit = $("small", b);
    if (res && petit) {
      petit.dataset.duree = petit.dataset.duree || petit.textContent;
      petit.textContent = ouvrir ? dire("vous êtes ici", "you are here") : petit.dataset.duree;
      const pr = $("small", res); if (pr) { pr.dataset.duree = pr.dataset.duree || pr.textContent; pr.textContent = ouvrir ? dire("lu", "read") : pr.dataset.duree; }
      res.classList.toggle("passe", ouvrir);
      for (const [x, la] of [[res, !ouvrir], [b, ouvrir]]) if (la) x.setAttribute("aria-current", "step"); else x.removeAttribute("aria-current");
    }
    if (direct) return; /* à l'arrivée sur la page : ouvert avant l'affichage, sans mouvement */
    suiviJusqua = performance.now() + 620; if (!anime()) mesurer();
    setTimeout(() => {
      mesurer();
      if (ouvrir) { const r = ap.getBoundingClientRect(), trop = r.bottom + 16 - (V - (grand() ? 0 : 84)), place = b.getBoundingClientRect().top - (grand() ? 110 : 90); if (trop > 0 && place > 0) scrollBy({ top: Math.min(trop, place), behavior: anime() ? "smooth" : "auto" }); }
      else if (retour) { b.focus({ preventScroll: true }); const q = b.getBoundingClientRect(); if (q.top < 100) scrollBy({ top: q.top - 260, behavior: anime() ? "smooth" : "auto" }); }
    }, anime() ? 490 : 0);
  }
  document.addEventListener("click", (e) => {
    const f = e.target.closest("[data-fermer]"); if (f && f.closest(".apercu")) return deplier(f.closest(".apercu"), false, true);
    const b = e.target.closest("button.pas[aria-controls]"); if (b) return deplier(document.getElementById(b.getAttribute("aria-controls")), b.getAttribute("aria-expanded") !== "true");
  });
  /* Arriver sur « #borne-apercu » ouvre l'aperçu demandé */
  function ouvrirDepuisAdresse(direct) { const id = decodeURIComponent(location.hash.slice(1)); const ap = id && document.getElementById(id); if (ap && ap.classList.contains("apercu")) deplier(ap, true, false, direct); }
  addEventListener("hashchange", () => ouvrirDepuisAdresse());

  /* ---------- Le nom : chaque lettre s'écarte un peu du curseur ---------- */
  const lettres = [];
  function preparerLettres() {
    for (const h of $$("[data-lettres]")) {
      const lignes = h.innerHTML.split(/<br\s*\/?>/).map((l) => l.trim());
      h.innerHTML = `<span class="masque">${lignes.join(" ")}</span>` + lignes.map((l) => `<span class="ligne" aria-hidden="true">${[...l].map((x) => `<span class="lettre">${x}</span>`).join("")}</span>`).join("");
      for (const el of $$(".lettre", h)) lettres.push({ el, x: 0, y: 0, u: 0, v: 0, du: 0, dv: 0 });
    }
  }

  /* ---------- Curseur : un souffle dans la brume, le fil s'écarte, les boutons s'approchent ---------- */
  const doigt = { x: -9e3, y: -9e3, r: 140, force: 0, souffle: 0 }, sillage = { x: 0, y: 0, f: 0, elan: 0 }, halo = { x: 0, y: 0, rx: 60, ry: 40, f: 0, but: 0, el: null };
  let avant = null, dernierGeste = 0;
  const souffler = (x, y) => { if (avant && brume.ok) brume.curseur(x, y, limite(x - avant[0], -90, 90), limite(y - avant[1], -90, 90)); if (avant) sillage.elan += Math.hypot(x - avant[0], y - avant[1]); else { sillage.x = x; sillage.y = y; } avant = [x, y]; sillage.bx = x; sillage.by = y; dernierGeste = performance.now(); };
  addEventListener("pointermove", (e) => { if (e.pointerType === "touch" || !anime()) return; souffler(e.clientX, e.clientY); doigt.x = e.clientX; doigt.y = e.clientY; doigt.force = 1; lancer(); }, { passive: true });
  addEventListener("touchmove", (e) => { if (anime() && e.touches[0]) souffler(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  addEventListener("touchend", () => { avant = null; }, { passive: true });
  document.addEventListener("mouseleave", () => { avant = null; doigt.force = 0; doigt.x = doigt.y = -9e3; halo.but = 0; });
  const viser = (e) => { const el = e.target.closest?.("main :is(a, button)"); halo.el = el; halo.but = el ? .62 : 0; };
  document.addEventListener("pointerover", viser); document.addEventListener("focusin", viser);

  /* ---------- Repos ----------
     Sans geste ni défilement pendant deux secondes, ce qui bougeait tout seul (la dérive de la brume,
     la torsion du fil, la flèche de l'accueil) ralentit puis s'arrête, en moins de cinq secondes en tout : la
     norme d'accessibilité demande de pouvoir lire sans mouvement permanent (WCAG 2.2.2). Le moindre geste
     relance tout. Le dessin est le même, à l'arrêt ou en mouvement : seule la vitesse change. */
  let eveil = 1, derniereVie = performance.now();
  function veiller(dt, bouge) {
    const t = performance.now(); if (bouge || t - dernierGeste < 300 || Math.abs(halo.but - halo.f) > .02) derniereVie = t;
    const but = t - derniereVie < 2000 ? 1 : 0; eveil += (but - eveil) * Math.min(1, dt * (but ? 6 : 2.2));
    if (!but && eveil < .01) eveil = 0;
    racine.classList.toggle("au-repos", eveil === 0); brume.allure = eveil;
  }

  /* ---------- Une image ---------- */
  let lecture = 0, entree = 1, /* le fil est déjà entier quand la page s'affiche */ phase = 0, activite = 1, sAvant = 0, heure = 0, tourne = false, saut = 0;
  const pts = new Float32Array(128);
  function semer(s) {
    pts.fill(0); if (!fil.n) { brume.points = pts; return; }
    const { n, X, Y, e, lu, cache } = fil, haut = s - V * .3, bas = s + V * 1.3; let vus = 0, nb = 0, dedans = false;
    for (let i = 0; i < n; i += 4) if (!cache[i] && Y[i] > haut && Y[i] < bas) vus += 4;
    const pas = Math.max(6, Math.ceil(vus / 26));
    for (let i = 0; i < n && nb < 32; i += pas) {
      if (cache[i] || Y[i] < haut || Y[i] > bas) { if (dedans) { nb++; dedans = false; } continue; }
      const d = (i * e - lu) / 340; pts.set([X[i] / V, 1 - (Y[i] - s) / V, largeurs[i], Math.exp(-d * d)], nb * 4); nb++; dedans = true;
    }
    brume.points = pts;
  }
  function image(dt) {
    const s = scrollY, vif = dt > 0, fx = vif && anim; /* fx : effets de mouvement (animations sur « oui ») */
    const calme = (performance.now() - dernierGeste) / 1000; doigt.souffle = doigt.force * (calme < .3 ? 1 : Math.exp((.3 - calme) * 2.4));
    if (fx && sillage.bx !== undefined) { const k = Math.min(1, dt * 4.2), but = Math.min(1, sillage.elan / dt / 1300) * .62; sillage.x += (sillage.bx - sillage.x) * k; sillage.y += (sillage.by - sillage.y) * k; sillage.f += (but - sillage.f) * Math.min(1, dt * (but > sillage.f ? 5 : .95)); sillage.elan = 0; }
    /* La lecture : le fil s'allume jusqu'à la hauteur de l'œil */
    lecture = vif ? lecture + (s - lecture) * (1 - Math.exp(-dt * 6.5)) : s; entree = fx ? Math.min(1, entree + dt / 1.7) : 1;
    const e1 = 1 - Math.pow(1 - entree, 3);
    activite += ((Math.abs(s - sAvant) > 1 || performance.now() - dernierGeste < 300 ? 1 : 0) - activite) * Math.min(1, dt * 2.2); if (activite < .002) activite = 0; if (fx) { veiller(dt, Math.abs(s - sAvant) > 1); phase += dt * (.25 * eveil + 2.1 * activite); }
    if (fx && brume.ok) brume.vent = limite(brume.vent + (s - sAvant) / V * .5, -.22, .22); sAvant = s;
    if (fil.n && c) {
      fil.lu = fil.longueur(lecture) * e1;
      const bouge = fx && fil.bouger(Math.min(dt, .032), { x: doigt.x, y: doigt.y + s, r: doigt.r, force: doigt.souffle }, s - 60, s + V + 60);
      /* La toile suit la page : elle n'est déplacée que lorsqu'elle approche de son bord */
      const ymax = Math.max(0, pageH - cam.h);
      if (s < cam.y + 30 && cam.y > 0 || s + V > cam.y + cam.h - 30 && cam.y < ymax || cam.y > ymax || cam.pose === undefined) { cam.y = limite(s - RESERVE, 0, ymax); cam.pose = 1; toile.style.transform = `translate3d(0,${cam.y}px,0)`; }
      c.setTransform(cam.r, 0, 0, cam.r, 0, 0); c.clearRect(0, 0, cam.l, cam.h); cam.vie = fx ? 1 : .5;
      crochets.image.forEach((f) => f(dt, s, fil, avenir));
      if (avenir.n) avenir.dessiner(c, 0, cam, coul);
      fil.dessiner(c, phase / 2.4, cam, coul);
      if (bouge || vif) decouper(false);
    } else crochets.image.forEach((f) => f(dt, s, fil, avenir));
    repererMenu(); repererRail(s, fx ? dt : 0);
    if (fx) { ecarterLettres(dt, s); approcher(dt, s); }
    /* La brume */
    if (!brume.ok) return;
    const f = brume.foyers; for (const q of f) if (q && q.px !== undefined) { q.x = q.px; q.y = q.py - s; }
    if (halo.el && halo.el.isConnected) { const r = halo.el.getBoundingClientRect(); halo.x = r.left + r.width / 2; halo.y = r.top + r.height / 2; halo.rx = r.width * .62 + 36; halo.ry = r.height * .7 + 34; }
    halo.f += (halo.but - halo.f) * Math.min(1, (dt || 1) * 5);
    f[2] = { x: halo.x, y: halo.y, rx: halo.rx, ry: halo.ry, force: anime() ? halo.f : 0, chaud: .25 }; f[3] = { x: sillage.x, y: sillage.y, rx: 150, ry: 120, force: fx ? sillage.f : 0, chaud: .08 };
    for (let i = 0; i < 2; i++) if (!f[i]) f[i] = { x: -9e3, y: -9e3, rx: 1, ry: 1, force: 0 };
    /* La brume défile avec la page, animations ou non : figée à l'écran pendant que le fil défile,
       le halo du fil se tordait à chaque coup de molette (animations coupées) */
    brume.def = s / V * .82; semer(s); if (fx) brume.pas(dt); brume.peindre();
  }
  function ecarterLettres(dt, s) {
    if (!lettres.length || s > V * 1.2) return; const my = doigt.y + s, R = 150;
    for (const q of lettres) {
      const dx = q.x - doigt.x, dy = q.y - my, d = Math.hypot(dx, dy) || 1, p = d < R && doigt.souffle > .02 ? Math.pow(1 - d / R, 2) * 13 * doigt.souffle : 0, bu = dx / d * p, bv = dy / d * p;
      q.du += ((bu - q.u) * 90 - q.du * 13) * dt; q.dv += ((bv - q.v) * 90 - q.dv * 13) * dt; q.u += q.du * dt; q.v += q.dv * dt;
      const fixe = Math.abs(q.u) + Math.abs(q.v) < .05 && !p; if (fixe) { if (q.pose) { q.el.style.transform = ""; q.pose = false; q.u = q.v = q.du = q.dv = 0; } continue; }
      q.el.style.transform = `translate(${q.u.toFixed(2)}px,${q.v.toFixed(2)}px) rotate(${(q.u * .35).toFixed(2)}deg)`; q.pose = true;
    }
  }
  function approcher(dt, s) {
    const my = doigt.y + s, k = Math.min(1, dt * 9);
    for (const q of proches) {
      const dx = doigt.x - q.x, dy = my - q.y, R = q.noeud ? 130 : q.large * .5 + 70, d = Math.hypot(dx, dy), p = d < R && doigt.force ? 1 - d / R : 0, o = q.d;
      const bx = q.noeud ? 0 : limite(dx * .05, -4, 4) * Math.min(1, p * 2.4), by = q.noeud ? 0 : limite(dy * .09, -3, 3) * Math.min(1, p * 2.4), be = q.noeud ? 1 + .17 * p : 1;
      if (!p && Math.abs(o.x) < .03 && Math.abs(o.y) < .03 && Math.abs(o.e - 1) < .002) { if (o.on) { q.el.style.translate = q.el.style.scale = ""; o.x = o.y = 0; o.e = 1; o.on = false; } continue; }
      o.x += (bx - o.x) * k; o.y += (by - o.y) * k; o.e += (be - o.e) * k; o.on = true; if (q.noeud) q.el.style.scale = o.e.toFixed(3); else q.el.style.translate = `${o.x.toFixed(2)}px ${o.y.toFixed(2)}px`;
    }
    const nx = doigt.force ? limite(doigt.x / W - .5, -.5, .5) * 2 : 0, ny = doigt.force ? limite(doigt.y / V - .5, -.5, .5) * 2 : 0, kk = Math.min(1, dt * 3);
    for (const q of photos) { if (q.y > s + V || q.y + q.h < s) continue; const bx = -nx * q.f, by = -ny * q.f * .7; if (Math.abs(bx - q.d.x) + Math.abs(by - q.d.y) < .05) continue; q.d.x += (bx - q.d.x) * kk; q.d.y += (by - q.d.y) * kk; q.el.style.translate = `${q.d.x.toFixed(2)}px ${q.d.y.toFixed(2)}px`; }
  }

  /* ---------- Cadence : 60 images par seconde en mouvement, moitié moins au repos, cinq quand tout est posé ----------
     La boucle tourne aussi animations coupées : le fil est alors dessiné exactement comme avec les
     animations, sans les effets (vibration, torsion, curseur). Redessiné seulement à chaque coup de
     molette, il prenait un instant une autre trajectoire. */
  /* La page « Et demain ? » remplit l'écran avec sa propre image : la brume et le fil se reposent alors */
  let enPause = false;
  function tour(t) {
    requestAnimationFrame(tour);
    if (enPause) { heure = t; repererMenu(); return; }
    const repos = activite < .03 && entree >= 1 && t - dernierGeste > 2500 && t > suiviJusqua;
    if (repos && ++saut % 2) return;
    /* Tout est posé depuis longtemps : cinq images par seconde suffisent, la batterie d'un téléphone est ménagée */
    if (repos && eveil === 0 && t - derniereVie > 12000 && t - heure < 200 && Math.abs(scrollY - sAvant) < 1 && Math.abs(halo.but - halo.f) < .02) return;
    const dt = limite((t - heure) / 1000, .001, .05); heure = t;
    if (t < suiviJusqua) mesurer();
    image(dt);
  }
  let prevu = false;
  function demander() { if (tourne || prevu) return; prevu = true; requestAnimationFrame(() => { prevu = false; if (!tourne) image(0); }); }
  function lancer() { if (tourne) return; tourne = true; heure = performance.now(); requestAnimationFrame(tour); }
  addEventListener("scroll", () => { if (!tourne) demander(); }, { passive: true });

  /* ---------- Démarrage ----------
     Appelé par pret.js, le dernier script lu, avant le premier affichage : styles et polices sont déjà là
     (polices.css), la page est entière. Le fil est mesuré, dessiné et à sa place ; la page peut alors
     remplacer la précédente. Les photos ont leur place réservée : elles arrivent sans rien déplacer. */
  let demarre = false;
  function demarrer() {
    if (demarre) return; demarre = true;
    const dejaVue = performance.getEntriesByName("first-paint").length > 0; /* navigateur qui n'attend pas pret.js */
    document.body.append(ligne);
    lancerBrume(); lireCouleurs(); appliquerAnim(); preparerLettres(); ouvrirDepuisAdresse(true);
    mesurer(); replacer(); lecture = sAvant = scrollY; image(0); lancer();
    if (dejaVue) racine.classList.add("fondu");
    void document.body.offsetWidth; /* l'état de départ est pris en compte : aucune transition ne part de l'ancien */
    racine.classList.remove("prepare");
    if (racine.classList.contains("arrive")) setTimeout(() => racine.classList.remove("arrive"), 700);
    crochets.taille.push(() => { mesurer(); demander(); });
  }
  addEventListener("DOMContentLoaded", demarrer); /* sans pret.js */
  /* Le défilement doux ne sert qu'aux liens cliqués dans la page, jamais à l'arrivée */
  addEventListener("load", () => { replacer(); setTimeout(() => { racine.classList.add("pose"); reglerDefil("auto"); }, 300); });
  addEventListener("load", prevenirTaille);
  if (document.fonts) document.fonts.ready.then(prevenirTaille);

  return {
    $, $$, limite, cadre, milieu, grand, lisse, en, dire,
    get anim() { return anim; },
    trajet(f) { trajetPage = f; },
    surImage(f) { crochets.image.push(f); },
    surMesure(f) { crochets.mesure.push(f); },
    surTaille(f) { crochets.taille.push(f); },
    surAnim(f) { crochets.anim.push(f); },
    mesurer, demander, lancer, deplier, demarrer,
    pause(oui) { enPause = oui; if (!oui) lancer(); },
    suivre(ms) { suiviJusqua = performance.now() + ms; lancer(); },
    etat: () => ({ fil, avenir, brume, posMenu, rail, baies, lu: fil.lu, total: fil.total }),
    avancer(sec) { for (let i = 0; i < sec * 60; i++) image(1 / 60); },
  };
})();
