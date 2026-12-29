/* ---------- La brume : une matière légère que le curseur repousse ----------
   Un petit calcul de fluide déplace la matière ; la matière revient ensuite d'elle-même à sa place.
   Sans WebGL 2, ou animations coupées, la page garde un fond fixe : rien ne manque à la lecture. */
class Brume {
  constructor(toile) {
    this.toile = toile; this.ok = false; this.t = 40; this.def = 0; this.foyers = []; this.puissance = 1; this.allure = 1; /* 0 : la dérive s'arrête (repos) */
    this.souffle = { x: 0, y: 0, vx: 0, vy: 0, force: 0 }; this.vent = 0;
    const gl = this.gl = toile.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
    if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) return;
    const sommet = `#version 300 es
      out vec2 uv; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); uv = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
    const tete = `#version 300 es
      precision highp float; precision highp sampler2D; in vec2 uv; out vec4 o; uniform float A; uniform vec2 px;\n`;
    const prog = (corps) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, sommet], [gl.FRAGMENT_SHADER, tete + corps]]) {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const nom = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[nom] = gl.getUniformLocation(p, nom); }
      return { p, u };
    };
    this.P = {
      avance: prog(`uniform sampler2D V; uniform float dt, perte; void main(){ vec2 v = texture(V, uv).xy; o = texture(V, uv - v * dt / vec2(A, 1.)) * perte; }`),
      pousse: prog(`uniform sampler2D V; uniform vec2 c, f; uniform float r, vent, t;
        void main(){ vec2 d = (uv - c) * vec2(A, 1.); float g = exp(-dot(d, d) / (r * r)); vec2 v = texture(V, uv).xy + g * f;
          v.y += vent * (.7 + .5 * sin(uv.x * A * 5. + t)); v.x += vent * .35 * sin(uv.y * 7. + t * 1.3); o = vec4(v, 0., 1.); }`),
      diverge: prog(`uniform sampler2D V; void main(){ o = vec4(.5 * (texture(V, uv + vec2(px.x, 0.)).x - texture(V, uv - vec2(px.x, 0.)).x + texture(V, uv + vec2(0., px.y)).y - texture(V, uv - vec2(0., px.y)).y), 0., 0., 1.); }`),
      pression: prog(`uniform sampler2D Q, V; void main(){ o = vec4((texture(Q, uv + vec2(px.x, 0.)).x + texture(Q, uv - vec2(px.x, 0.)).x + texture(Q, uv + vec2(0., px.y)).x + texture(Q, uv - vec2(0., px.y)).x - texture(V, uv).x) * .25, 0., 0., 1.); }`),
      projette: prog(`uniform sampler2D Q, V; void main(){ o = vec4(texture(V, uv).xy - .5 * vec2(texture(Q, uv + vec2(px.x, 0.)).x - texture(Q, uv - vec2(px.x, 0.)).x, texture(Q, uv + vec2(0., px.y)).x - texture(Q, uv - vec2(0., px.y)).x), 0., 1.); }`),
      carte: prog(`uniform sampler2D V, D; uniform float dt, retour, ecarte, r; uniform vec2 c;
        void main(){ vec2 v = texture(V, uv).xy; vec2 d = (uv - c) * vec2(A, 1.); float l = length(d) + 1e-4; vec2 e = d / l * exp(-l * l / (r * r)) * ecarte * smoothstep(0., r * .35, l);
          vec2 n = (texture(D, uv - (v + e) * dt / vec2(A, 1.)).xy + (v + e) * dt) * retour; float m = length(n); n *= m > .16 ? (.16 + .2 * (1. - exp(-(m - .16) / .2))) / m : 1.; o = vec4(n, 0., 1.); }`),
      peint: prog(`uniform sampler2D D; uniform float t, def, puissance; uniform vec3 fond, c1, c2, c3; uniform vec4 foy[6]; uniform vec4 foc[6]; uniform vec4 fil[32]; uniform vec2 ds;
        vec3 perm(vec3 x){ return mod(((x * 34.) + 1.) * x, 289.); }
        float sn(vec2 v){ const vec4 C = vec4(.211324865405187, .366025403784439, -.577350269189626, .024390243902439); vec2 i = floor(v + dot(v, C.yy)), x0 = v - i + dot(i, C.xx); vec2 i1 = x0.x > x0.y ? vec2(1., 0.) : vec2(0., 1.); vec4 x12 = x0.xyxy + C.xxzz; x12.xy -= i1; i = mod(i, 289.);
          vec3 p = perm(perm(i.y + vec3(0., i1.y, 1.)) + i.x + vec3(0., i1.x, 1.)); vec3 m = max(.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.); m = m * m; m = m * m; vec3 x = 2. * fract(p * C.www) - 1., h = abs(x) - .5, a0 = x - floor(x + .5); m *= 1.79284291400159 - .85373472095314 * (a0 * a0 + h * h); vec3 g; g.x = a0.x * x0.x + h.x * x0.y; g.yz = a0.yz * x12.xz + h.yz * x12.yw; return 130. * dot(m, g); }
        const mat2 R = mat2(.8, .6, -.6, .8);
        float f3(vec2 p){ float s = .55 * sn(p); p = R * p * 2.03 + 7.1; s += .28 * sn(p); p = R * p * 2.01 + 3.3; return s + .14 * sn(p); }
        float f4(vec2 p){ float s = .52 * sn(p); p = R * p * 2.03 + 7.1; s += .27 * sn(p); p = R * p * 2.01 + 3.3; s += .14 * sn(p); p = R * p * 2.02 + 5.7; return s + .07 * sn(p); }
        vec2 lit(vec2 q){ vec2 s = q / ds - .5, f = fract(s); s = (floor(s) + .5 + f * f * (3. - 2. * f)) * ds; return texture(D, s).xy; }
        void main(){
          vec2 p0 = uv * vec2(A, 1.), p = p0 - lit(uv), q = p + vec2(0., -def);
          vec2 w = vec2(f3(q * .72 + vec2(t * .020, t * .012)), f3(q * .72 + vec2(5.2, 1.3 - t * .016)));
          float n = f4(q * vec2(.95, 1.3) + w * .95 + vec2(1.7 - t * .012, 9.2 + t * .016)) * .5 + .5;
          float voile = smoothstep(.2, .86, n);
          float couv = 0., chaud = 0., pres = 1e3, sp = 0., sf = 0.; vec2 pw = p + w * .085;
          for (int i = 0; i < 31; i++) { vec4 a = fil[i], b = fil[i + 1]; if (a.z <= 0. || b.z <= 0.) continue; vec2 ab = b.xy - a.xy, ap = pw - a.xy; float k = clamp(dot(ap, ab) / max(dot(ab, ab), 1e-6), 0., 1.), d = length(ap - ab * k) / mix(a.z, b.z, k); float q2 = exp(-1.7 * d * d); sp += q2; sf += q2 * mix(a.w, b.w, k); pres = min(pres, d); }
          float bande = exp(-pres * pres); couv += bande * .85; chaud += bande * sf / max(sp, 1e-5);
          for (int i = 0; i < 6; i++) { vec2 e = (pw - foy[i].xy) / max(foy[i].zw, vec2(1e-3)); float g = exp(-dot(e, e)) * foc[i].x; couv += g; chaud += g * foc[i].y; }
          chaud /= max(couv, .001); couv = 1. - exp(-couv * 1.25);
          float dens = clamp((.22 + .95 * voile) * couv * puissance, 0., 1.);
          /* Du froid au chaud en passant par le clair : jamais de mélange grisâtre */
          float tiede = clamp(chaud * (.5 + .95 * smoothstep(-.25, .35, w.y)), 0., 1.); vec3 c = mix(mix(c1, c2, smoothstep(-.3, .4, w.x)), c3, smoothstep(.3, .7, tiede));
          dens *= mix(.3, 1., pow(abs(2. * tiede - 1.), .8));
          vec3 col = mix(fond, c, dens);
          col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 170.;
          o = vec4(col, 1.); }`),
    };
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    this.ok = true; this.tailler();
  }
  cible(l, h, f = [this.gl.RG16F, this.gl.RG]) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, f[0], l, h, 0, f[1], gl.HALF_FLOAT, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    return { t, b, l, h };
  }
  double(l, h) { return [this.cible(l, h), this.cible(l, h)]; }
  tailler() {
    if (!this.ok) return;
    const L = this.toile.clientWidth || innerWidth, H = this.toile.clientHeight || innerHeight, e = innerWidth < 700 ? .7 : .55, gl = this.gl;
    this.L = L; this.H = H; this.A = L / H; this.toile.width = Math.round(L * e); this.toile.height = Math.round(H * e);
    for (const c of [...(this.v || []), ...(this.d || []), ...(this.q || []), this.dv].filter(Boolean)) { gl.deleteTexture(c.t); gl.deleteFramebuffer(c.b); }
    const gh = 88, gl_ = Math.max(24, Math.round(gh * this.A)); this.v = this.double(gl_, gh); this.d = this.double(gl_, gh); this.q = this.double(gl_, gh); this.dv = this.cible(gl_, gh);
  }
  passe(nom, vers, textures, valeurs = {}) {
    const gl = this.gl, { p, u } = this.P[nom]; gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, vers ? vers.b : null);
    const l = vers ? vers.l : this.toile.width, h = vers ? vers.h : this.toile.height; gl.viewport(0, 0, l, h);
    if (u.A) gl.uniform1f(u.A, this.A); if (u.px) gl.uniform2f(u.px, 1 / l, 1 / h);
    Object.entries(textures).forEach(([n, c], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, c.t); gl.uniform1i(u[n], i); });
    for (const n in valeurs) { const v = valeurs[n]; if (!u[n]) continue; if (typeof v === "number") gl.uniform1f(u[n], v); else if (n === "foy" || n === "foc" || n === "fil") gl.uniform4fv(u[n], v); else if (v.length === 2) gl.uniform2f(u[n], ...v); else gl.uniform3f(u[n], ...v); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  couleurs(fond, c1, c2, c3) { const c = (h) => [1, 3, 5].map((i) => parseInt(h.trim().slice(i, i + 2), 16) / 255); this.coul = { fond: c(fond), c1: c(c1), c2: c(c2), c3: c(c3) }; }
  /* Le curseur : position et vitesse en pixels */
  curseur(x, y, vx, vy) { const s = this.souffle; s.x = x; s.y = y; s.vx += vx; s.vy += vy; s.force = 1; }
  pas(dt) {
    if (!this.ok) return;
    dt = Math.min(dt, .034); this.t += dt * this.allure; const s = this.souffle, H = this.H, c = [s.x / this.L, 1 - s.y / H];
    const borne = (v) => Math.max(-1.5, Math.min(1.5, v)), vit = [borne(s.vx / H / dt * .27), borne(-s.vy / H / dt * .27)];
    this.passe("avance", this.v[1], { V: this.v[0] }, { dt, perte: Math.exp(-1.15 * dt) }); this.v.reverse();
    this.passe("pousse", this.v[1], { V: this.v[0] }, { c, f: vit, r: .105, vent: this.vent * dt * 5, t: this.t }); this.v.reverse();
    this.passe("diverge", this.dv, { V: this.v[0] });
    for (let i = 0; i < 12; i++) { this.passe("pression", this.q[1], { Q: this.q[0], V: this.dv }); this.q.reverse(); }
    this.passe("projette", this.v[1], { Q: this.q[0], V: this.v[0] }); this.v.reverse();
    this.passe("carte", this.d[1], { V: this.v[0], D: this.d[0] }, { dt, retour: Math.exp(-.42 * dt), ecarte: s.force * .16, r: .16, c }); this.d.reverse();
    s.vx = s.vy = 0; s.force *= Math.exp(-1.6 * dt); this.vent *= Math.exp(-5 * dt);
  }
  peindre() {
    if (!this.ok || !this.coul) return;
    const foy = new Float32Array(24), foc = new Float32Array(24), H = this.H;
    this.foyers.slice(0, 6).forEach((f, i) => { foy.set([f.x / H, 1 - f.y / H, f.rx / H, f.ry / H], i * 4); foc.set([f.force, f.chaud || 0, 0, 0], i * 4); });
    this.passe("peint", null, { D: this.d[0] }, { ...this.coul, t: this.t, def: this.def, puissance: this.puissance, foy, foc, fil: this.points || new Float32Array(128), ds: [1 / this.d[0].l, 1 / this.d[0].h] });
  }
}
