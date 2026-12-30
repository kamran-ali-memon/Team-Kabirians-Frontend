// The 3D stage: one camera crew, three lit sets (opening line-up, team circle, results podium).
// A single WebGL canvas moves to whichever set is on screen, also between pages.
// Loaded on demand by lib/site/crew.ts, so visitors only download three.js where it is used.
import * as T from 'three';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  mix = (a, b, k) => a + (b - a) * k,
  ease = (x) => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  },
  settle = (x) => 1 - Math.pow(1 - clamp(x), 3);
const still = typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion:reduce)').matches;
export const createStage = (fontFamily) => {
  const R = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }),
    cv = R.domElement;
  R.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  R.localClippingEnabled = true;
  const BLUE = new T.Color(0x2f6bff),
    RED = new T.Color(0xff1f35),
    WHITE = new T.Color(0xcfdcff);
  const paint = (w, h, f) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    f(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  };
  const seed = (
    (a) => () =>
      (a = (a * 16807) % 2147483647) / 2147483647
  )(7);

  // ---- shared kit: beams, smoke, dust ----
  const beamT = paint(128, 512, (c, w, h) => {
    const im = c.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const v = y / h,
          s = 0.06 + v * 0.44,
          d = Math.abs(x / w - 0.5) / s,
          a = Math.max(0, 1 - d * d) * Math.pow(1 - v, 1.35),
          i = (y * w + x) * 4;
        im.data[i] = im.data[i + 1] = im.data[i + 2] = 255;
        im.data[i + 3] = a * 255;
      }
    c.putImageData(im, 0, 0);
  });
  const shaftT = paint(128, 512, (c, w, h) => {
    const im = c.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const v = y / h,
          s = 0.07 + v * 0.33,
          d = Math.abs(x / w - 0.5) / s,
          a = Math.pow(Math.max(0, 1 - d * d), 1.3) * (0.3 + 0.7 * Math.pow(1 - v, 1.6)) * Math.min(1, (1 - v) * 22),
          i = (y * w + x) * 4;
        im.data[i] = im.data[i + 1] = im.data[i + 2] = 255;
        im.data[i + 3] = a * 255;
      }
    c.putImageData(im, 0, 0);
  });
  const glowT = paint(128, 128, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.12, '#ffffffcc');
    g.addColorStop(0.4, '#ffffff22');
    g.addColorStop(1, '#fff0');
    c.fillStyle = g;
    c.fillRect(0, 0, w, w);
  });
  const smokeT = paint(256, 256, (c, w) => {
    for (let i = 0; i < 70; i++) {
      const a = seed() * 6.28,
        d = Math.pow(seed(), 0.8) * w * 0.27,
        r = w * (0.07 + seed() * 0.14),
        x = w / 2 + Math.cos(a) * d,
        y = w / 2 + Math.sin(a) * d,
        g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,.085)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, w, w);
    }
  });
  const add = (m, c, o) =>
    new T.MeshBasicMaterial({
      map: m,
      color: c,
      transparent: true,
      opacity: o,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
    });
  const side = (k) => (k < -0.3 ? BLUE : k > 0.3 ? RED : WHITE);
  const cone = (S, c, w, len, o) => {
    const g = new T.PlaneGeometry(w, len);
    g.translate(0, -len / 2, 0);
    const piv = new T.Group(),
      m = new T.Mesh(g, add(beamT, c, o));
    piv.add(m);
    S.add(piv);
    return { piv, m };
  };
  const beams = (S, { n = 9, gap = 1.35, y = 5.6, z = -4.2 } = {}) => {
    const L = [];
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * gap,
        k = x / ((gap * (n - 1)) / 2 || 1),
        c = side(k),
        b = cone(S, c, 3.4, 8.5, 0),
        l = new T.Mesh(new T.PlaneGeometry(1.5, 1.5), add(glowT, c.clone().lerp(new T.Color(0xffffff), 0.45), 0.95));
      b.piv.position.set(x, y, z);
      b.piv.add(l);
      L.push({ ...b, l, k, i, x });
    }
    for (const [x, c] of [
      [-3.4, BLUE],
      [3.4, RED],
    ]) {
      const m = new T.Mesh(new T.PlaneGeometry(10, 8), add(glowT, c, 0.36));
      m.position.set(x, 1.7, z - 0.8);
      S.add(m);
      L.push({ wash: m, k: Math.sign(x), i: 0 });
    }
    return (t, power = 1, open = 0) => {
      for (const b of L) {
        if (b.wash) {
          b.wash.material.opacity = 0.36 * power;
          continue;
        }
        b.piv.rotation.z = -b.x * 0.085 + Math.sin(t * 0.35 + b.i * 1.9) * 0.16 + b.k * open * 0.3;
        b.m.material.opacity =
          (Math.abs(b.k) < 0.3 ? 0.26 : 0.46) * (0.85 + 0.15 * Math.sin(t * 1.7 + b.i * 2.3)) * power;
        b.l.material.opacity = 0.95 * Math.min(1, power);
      }
    };
  };
  const smoke = (S, { n = 34, w = 11, near = 1, base = 0 } = {}) => {
    const L = [];
    for (let i = 0; i < n; i++) {
      const f = near && i % 3 === 0,
        x = (seed() - 0.5) * w,
        c = new T.Color(0x9fb3e6).lerp(x < 0 ? BLUE : RED, Math.min(0.75, Math.abs(x) / 5)),
        s = 2.4 + seed() * 2.6;
      const m = new T.Mesh(
        new T.PlaneGeometry(1, 1),
        new T.MeshBasicMaterial({
          map: smokeT,
          color: c.multiplyScalar(f ? 0.42 : 0.6),
          transparent: true,
          opacity: f ? 0.62 : 0.7,
          depthWrite: false,
        }),
      );
      m.scale.set(s * 1.5, s, 1);
      m.position.set(x, base + 0.05 + seed() * 0.55, f ? 1.5 + seed() * 0.8 : -3.4 + seed() * 3);
      m.renderOrder = f ? 60 : m.position.z < -1.1 ? 5 : 13;
      m.userData = { x, v: (seed() - 0.5) * 0.24, r: (seed() - 0.5) * 0.1, y: m.position.y };
      S.add(m);
      L.push(m);
    }
    return (t, dt, push = 0) => {
      for (const p of L) {
        const d = p.userData;
        d.x += (d.v + Math.sign(d.x) * push) * dt;
        if (Math.abs(d.x) > w * 0.55) d.x *= -0.98;
        p.position.x = d.x;
        p.rotation.z += d.r * dt;
        p.position.y = d.y + Math.sin(t * 0.4 + d.x) * 0.06;
      }
    };
  };
  const dust = (S, N = 260) => {
    const pos = new Float32Array(N * 3),
      col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (seed() - 0.5) * 12;
      pos[i * 3 + 1] = seed() * 5;
      pos[i * 3 + 2] = -4 + seed() * 7;
      new T.Color(0xffffff).lerp(pos[i * 3] < 0 ? BLUE : RED, seed() * 0.8).toArray(col, i * 3);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    const m = new T.Points(
      g,
      new T.PointsMaterial({
        size: 0.055,
        map: glowT,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    m.renderOrder = 61;
    m.frustumCulled = false;
    S.add(m);
    return (t, dt) => {
      const P = g.attributes.position;
      for (let i = 0; i < N; i++) {
        let y = P.getY(i) + dt * (0.08 + (i % 5) * 0.03);
        if (y > 5) y = 0;
        P.setY(i, y);
        P.setX(i, P.getX(i) + Math.sin(t * 0.5 + i) * dt * 0.05);
      }
      P.needsUpdate = true;
    };
  };

  // ---- people: photographs cut out, stood on curved planes and relit ----
  // photo: width, height, eye position, pixels per unit, height of the eyes in the scene
  const FIG = {
    38: [708, 1265, 378, 153, 412, 2.68],
    37: [714, 1259, 395, 202, 450, 2.76],
    42: [902, 1279, 344, 222, 450, 2.72],
    39: [640, 815, 312, 169, 439, 2.68],
    35: [580, 883, 245, 173, 347, 2.68],
    34: [516, 858, 223, 115, 316, 2.46],
    33: [661, 1094, 339, 165, 395, 2.66],
    36: [613, 906, 237, 130, 330, 2.74],
    40: [802, 1269, 449, 212, 450, 2.7],
    41: [611, 1227, 314, 170, 450, 2.5],
    43: [703, 1150, 347, 167, 419, 2.74],
    61: [661, 1156, 330, 122, 450, 2.7],
  };
  const PAD = 0.7;
  const vs =
    'varying vec2 u;varying float y;void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);y=w.y;gl_Position=projectionMatrix*viewMatrix*w;}';
  const fs = `varying vec2 u;varying float y;uniform sampler2D m,s;uniform vec2 fall,sz;uniform vec3 L,Rr;uniform float b,rim,on,t,cut;
vec2 S(vec2 d){return texture2D(s,(u*sz+${PAD}+d)/(sz+${2 * PAD})).rg;}
void main(){vec4 c=texture2D(m,u);if(c.a<.02)discard;
 float g=dot(c.rgb,vec3(.3,.59,.11));vec3 k=pow(mix(vec3(g),c.rgb,.9),vec3(1.2));
 // the blurred outline tells which way the body turns: shade it like a round form, not a flat print
 vec2 n=vec2(S(vec2(-.13,0.)).g-S(vec2(.13,0.)).g,S(vec2(0.,-.13)).g-S(vec2(0.,.13)).g);
 float turn=smoothstep(.94,.42,S(vec2(0.)).g);
 k*=1.-.5*turn;
 k*=mix(vec3(1.),L*1.1+.4,smoothstep(.55,0.,u.x)*.35);k*=mix(vec3(1.),Rr*1.1+.4,smoothstep(.45,1.,u.x)*.35);k*=b;
 k+=(L*max(-n.x,0.)+Rr*max(n.x,0.))*rim*turn*(.05+g)*1.5+vec3(.75,.82,1.)*max(n.y,0.)*(.02+g)*.5*b;
 k*=smoothstep(fall.x,fall.y,y);
 gl_FragColor=vec4(k,smoothstep(.12,.96,c.a)*on*smoothstep(fall.x-.25,fall.x+.3,y)*smoothstep(-.001,cut,u.x)*smoothstep(1.001,1.-cut,u.x));
 #include <colorspace_fragment>
}`;
  // the shadow each person throws on whoever and whatever is behind: a tight dark contact and a wide soft fall
  const ss = `varying vec2 u;varying float y;uniform sampler2D s;uniform vec2 fall;uniform float on,dir;
void main(){float a=1.-(1.-texture2D(s,u+vec2(-dir*.015,.012)).r*.62)*(1.-texture2D(s,u+vec2(-dir*.05,.03)).g*.72);
 gl_FragColor=vec4(.004,.006,.02,a*on*smoothstep(fall.x-.35,fall.x+.5,y));}`;
  const soft = (img, w, h, p) => {
    const Q = 44,
      W = Math.round((w / p + 2 * PAD) * Q),
      H = Math.round((h / p + 2 * PAD) * Q),
      c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, PAD * Q, PAD * Q, (w / p) * Q, (h / p) * Q);
    const d = x.getImageData(0, 0, W, H),
      A = new Float32Array(W * H);
    for (let i = 0; i < A.length; i++) A[i] = d.data[i * 4 + 3];
    const pass = (a, r, n, step, lines, stride) => {
      const o = new Float32Array(a.length);
      for (let l = 0; l < lines; l++) {
        const at = l * stride;
        let v = 0;
        for (let i = -r; i <= r; i++) v += i >= 0 && i < n ? a[at + i * step] : 0;
        for (let i = 0; i < n; i++) {
          o[at + i * step] = v / (2 * r + 1);
          v += (i + r + 1 < n ? a[at + (i + r + 1) * step] : 0) - (i - r >= 0 ? a[at + (i - r) * step] : 0);
        }
      }
      return o;
    };
    const blur = (a, r) => {
        for (let i = 0; i < 3; i++) a = pass(pass(a, r, W, 1, H, W), r, H, W, W, 1);
        return a;
      },
      a = blur(A, 2),
      b = blur(A, 7);
    const o = new Uint8Array(W * H * 4);
    for (let yy = 0; yy < H; yy++)
      for (let i = 0; i < W; i++) {
        const f = yy * W + i,
          q = ((H - 1 - yy) * W + i) * 4;
        o[q] = a[f];
        o[q + 1] = b[f];
        o[q + 3] = 255;
      }
    const tx = new T.DataTexture(o, W, H);
    tx.minFilter = tx.magFilter = T.LinearFilter;
    tx.needsUpdate = true;
    return tx;
  };
  const ld = new T.TextureLoader(),
    texs = {},
    geos = {},
    softs = {};
  const layer = (o, n, dir) => {
    o.renderOrder = n;
    o.userData.sh.renderOrder = n - 0.5;
    o.userData.sh.material.uniforms.dir.value = dir;
  };
  const tex = (i) =>
    texs[i] ||
    (texs[i] = new Promise((ok) =>
      ld.load(
        `/assets/tk/p${i}.webp`,
        (tx) => {
          tx.colorSpace = T.SRGBColorSpace;
          tx.anisotropy = 8;
          R.initTexture(tx);
          ok(tx);
        },
        undefined,
        () => ok(null),
      ),
    ));
  const body = (i) => {
    if (geos[i]) return geos[i];
    const [w, h, ex, ey, p, eye] = FIG[i],
      W = w / p,
      H = h / p,
      g = new T.PlaneGeometry(W, H, 24, 1),
      q = g.attributes.position;
    for (let j = 0; j < q.count; j++) {
      const x = q.getX(j) / (W / 2);
      q.setZ(j, 0.34 * Math.sqrt(Math.max(0, 1 - x * x * 0.92)));
    }
    g.translate((w / 2 - ex) / p, eye + (ey - h / 2) / p, 0);
    return (geos[i] = g);
  };
  const figure = (S, i) => {
    i = +i;
    const [w, h, ex, ey, p, eye] = FIG[i],
      foot = eye - (h - ey) / p;
    const M = new T.ShaderMaterial({
      vertexShader: vs,
      fragmentShader: fs,
      transparent: true,
      depthWrite: false,
      uniforms: {
        m: { value: null },
        s: { value: null },
        sz: { value: new T.Vector2(w / p, h / p) },
        fall: { value: new T.Vector2() },
        L: { value: BLUE.clone() },
        Rr: { value: RED.clone() },
        b: { value: 1 },
        rim: { value: 1 },
        on: { value: 0 },
        t: { value: 0 },
        cut: { value: i === 39 ? 0.11 : 0.001 },
      },
    });
    const o = new T.Mesh(body(i), M);
    o.visible = false;
    const U = M.uniforms,
      sg = new T.PlaneGeometry(w / p + 2 * PAD, h / p + 2 * PAD);
    sg.translate((w / 2 - ex) / p, eye + (ey - h / 2) / p, 0);
    const sh = new T.Mesh(
      sg,
      new T.ShaderMaterial({
        vertexShader: vs,
        fragmentShader: ss,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        uniforms: { s: U.s, fall: U.fall, on: U.on, dir: { value: 1 } },
      }),
    );
    o.add(sh);
    o.userData = { i, foot, eye, ready: false, sh };
    S.add(o);
    tex(i).then((tx) => {
      if (!tx) return;
      U.m.value = tx;
      U.s.value = softs[i] || (softs[i] = soft(tx.image, w, h, p));
      o.userData.ready = true;
      if (still) draw();
    });
    return o;
  };
  // the light stops under the chest; short photographs lose it a little sooner
  const fall = (o, lo, hi) => {
    const f = Math.max(lo, o.userData.foot + 0.28 + o.position.y);
    o.material.uniforms.fall.value.set(f, Math.max(hi, f + 0.55));
  };

  let W = 0,
    H = 0,
    wide = true,
    px = 0,
    py = 0,
    sx = 0,
    sy = 0,
    t = 0,
    last = 0,
    raf = 0,
    cur = null;
  const spot = new T.Vector3();
  const project = (cam, x, y, z) => {
    spot.set(x, y, z).project(cam);
    return [((spot.x + 1) / 2) * W, ((1 - spot.y) / 2) * H];
  };

  const gloomT = paint(4, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(4,8,24,0)');
    g.addColorStop(0.42, 'rgba(4,8,24,.93)');
    g.addColorStop(1, 'rgba(4,8,24,1)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  const gloom = (S, top, z, order) => {
    const m = new T.Mesh(
      new T.PlaneGeometry(30, 4),
      new T.MeshBasicMaterial({ map: gloomT, transparent: true, depthWrite: false }),
    );
    m.position.set(0, top - 2, z);
    m.renderOrder = order;
    S.add(m);
    return m;
  };

  // ---- set 1: the opening ----
  const makeHero = () => {
    let stage = null,
      tags = {};
    const S = new T.Scene(),
      cam = new T.PerspectiveCamera(32, 1, 0.1, 60),
      light = beams(S),
      fog = smoke(S),
      motes = dust(S);
    const key = cone(S, WHITE, 4.6, 9, 0),
      shade = gloom(S, 2.3, -2, 15);
    key.piv.position.set(0, 6.4, -1.2);
    key.m.renderOrder = 6;
    // who: [line-up x, z, lift], [final x, z, lift] on wide and on tall screens, order of entry
    const CAST = {
      39: {
        w: [
          [0.72, 0.5, 0],
          [1.78, -0.35, 0],
        ],
        n: [
          [0.36, 0.35, 0],
          [0.74, -0.9, 0.2],
        ],
        o: 0,
      },
      37: {
        w: [
          [2.02, 0.05, 0],
          [3.12, -1.05, 0],
        ],
        n: [
          [1.04, -0.5, 0.1],
          [1.36, -1.7, 0.42],
        ],
        o: 1,
      },
      42: {
        w: [
          [-2.1, 0.05, 0],
          [-3.2, -1.05, 0],
        ],
        n: [
          [-1.1, -0.5, 0.1],
          [-1.42, -1.7, 0.42],
        ],
        o: 2,
      },
      35: {
        w: [
          [-0.72, 0.5, 0],
          [-1.8, -0.35, 0],
        ],
        n: [
          [-0.36, 0.35, 0],
          [-0.76, -0.9, 0.2],
        ],
        o: 3,
      },
      38: {
        w: [
          [0, -1.75, 0.5],
          [0, 1.2, 0],
        ],
        n: [
          [0, -1.4, 0.86],
          [0, 1.2, 0],
        ],
        o: 4,
      },
    };
    const men = {};
    for (const i in CAST) {
      men[i] = figure(S, i);
      const c = CAST[i];
      men[i].material.uniforms.L.value = c.w[1][0] > 0 ? new T.Color(0x5a1420) : BLUE.clone();
      men[i].material.uniforms.Rr.value = c.w[1][0] < 0 ? new T.Color(0x16307a) : RED.clone();
    }
    let clock = still ? 99 : -1,
      rate = 1,
      sp = 0,
      wait = 0;
    const cue = () => {
        if (clock < 0) clock = 0;
      },
      rush = () => {
        if (clock >= 0 && clock < 6) rate = 4;
      };
    return {
      S,
      cam,
      host: null,
      bind(el, arena) {
        stage = el;
        this.host = arena;
        sp = 0;
        tags = Object.fromEntries([...stage.querySelectorAll('.tag')].map((e) => [e.dataset.i, e]));
        if (clock > 3.75) stage.classList.remove('pre');
      },
      cue,
      rush,
      size() {
        cam.aspect = W / H;
        cam.updateProjectionMatrix();
      },
      frame(dt, real) {
        const ready = Object.values(men).every((o) => o.userData.ready);
        wait += real;
        if (clock >= 0 && (ready || wait > 6)) clock += real * rate;
        const q = Math.max(0, clock),
          run = Math.max(1, stage.offsetHeight - H),
          want = still ? 0 : clamp((scrollY - stage.offsetTop + 72) / run);
        sp += (want - sp) * Math.min(1, dt * 7);
        if (want > 0.02) rush();
        const a = ease(sp / 0.8),
          part = ease((q - 3) / 1.35),
          come = ease((q - 3.1) / 1.5),
          hit = Math.exp(-Math.pow((q - 4.15) * 2.6, 2));
        if (q > 3.75 && stage.classList.contains('pre')) stage.classList.remove('pre');
        for (const i in men) {
          const o = men[i],
            c = CAST[i],
            [A, B] = wide ? c.w : c.n,
            u = o.material.uniforms,
            master = i === '38',
            s = Math.sign(B[0]);
          const enter = still ? 1 : master ? ease((q - 1.05) / 0.9) : settle((q - 0.15 - c.o * 0.24) / 0.85),
            k = master ? come : ease((q - 3 - (Math.abs(B[0]) < 2 ? 0.12 : 0)) / 1.3);
          o.visible = o.userData.ready && enter > 0;
          u.t.value = t;
          u.on.value = Math.min(1, enter * 1.6);
          const far = Math.abs(B[0]) > (wide ? 2.4 : 1);
          o.position.set(
            mix(A[0], B[0], k) + s * (1 - enter) * 0.9 + s * a * (far ? 3.6 : 3) * (wide ? 1 : 0.7),
            mix(A[2], B[2], k) + Math.sin(t * 0.9 + c.o) * 0.012,
            mix(A[1], B[1], k) - (1 - enter) * 1.9,
          );
          o.rotation.y = (master ? 0 : -s * 0.17 * k) - s * a * 0.35 + sx * 0.05;
          const flash = still ? 0 : Math.exp(-Math.pow((q - 0.62 - c.o * 0.24) * 4.2, 2)) * 0.55;
          u.b.value = master ? mix(0.2, 1, come) + hit * 0.22 : mix(1, wide ? 0.66 : 0.58, k) + flash;
          u.rim.value = master ? mix(1.5, 1, come) : 1.05 + flash;
          fall(o, master ? mix(1.2, 0.3, Math.max(a, 0)) : 0.95, master ? 1.7 : 1.75);
          layer(o, 20 + Math.round((o.position.z + 4) * 4), s);
          const e = tags[i];
          if (e) {
            const [X, Y] = project(cam, o.position.x, o.userData.eye + 0.63 + o.position.y, o.position.z);
            e.style.transform = `translate(-50%,-100%) translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`;
            e.style.opacity = (
              clamp(master ? (q - 4.3) * 2 : (q - 1.1 - c.o * 0.24) * 2.5) * clamp(1 - sp * 7)
            ).toFixed(2);
          }
        }
        light(t, still ? 1 : mix(0.5, 1, ease(q / 1.2)) + hit * 0.5, come * 0.35);
        fog(t, dt, Math.exp(-Math.pow((q - 3.9) * 1.9, 2)) * 2.6);
        motes(t, dt);
        key.m.material.opacity = come * 0.5 * (1 - a * 0.4) + hit * 0.25;
        key.piv.position.z = mix(-1.5, 0.6, come);
        const far = wide
            ? mix(mix(7.15, 6.75, ease(q / 3)), 7.6, part)
            : Math.max(7.8, 4.9 / cam.aspect) * mix(0.97, 1, part),
          near = wide ? 5.75 : Math.max(6.1, 3.2 / cam.aspect + 1.75),
          off = wide ? a * 0.95 : 0;
        cam.position.set(sx * 0.55 + off, 1.75 + a * 0.35 - sy * 0.18 + Math.sin(t * 0.5) * 0.02, mix(far, near, a));
        cam.lookAt(sx * 0.1 + off, (wide ? mix(1.9, 1.72, part) : 1.35) + a * (wide ? 0.42 : 0.25), -1);
        shade.material.opacity = 1 - a * 0.6;
        stage.style.setProperty('--s', sp.toFixed(3));
        stage.classList.toggle('two-on', sp > 0.5);
      },
    };
  };

  // ---- set 2: the team stands in a circle in the dark; whoever is picked turns into the light ----
  const makeTeam = () => {
    let host = null,
      TS = null;
    const S = new T.Scene(),
      cam = new T.PerspectiveCamera(32, 1, 0.1, 60),
      light = beams(S, { y: 5.8, z: -7.2, gap: 1.7 }),
      fog = smoke(S, { n: 30, w: 13 }),
      motes = dust(S, 200),
      men = {};
    gloom(S, 2.2, -6.4, 15);
    const key = cone(S, WHITE, 3.8, 8, 0.0);
    key.piv.position.set(0, 6.2, -0.9);
    key.m.renderOrder = 6;
    let ids = '',
      N = 0,
      pos = 0,
      vel = 0,
      grab = null;
    const near = (d) => {
      d %= N;
      return d > N / 2 ? d - N : d < -N / 2 ? d + N : d;
    };
    const press = (e) => {
      if (e.button) return;
      grab = { x: e.clientX, p: pos, moved: 0, id: e.pointerId };
    };
    addEventListener('pointermove', (e) => {
      if (!grab || e.pointerId !== grab.id) return;
      const d = e.clientX - grab.x;
      if (Math.abs(d) > 8 && !grab.moved) {
        grab.moved = 1;
        host.setPointerCapture?.(e.pointerId);
      }
      if (grab.moved) {
        pos = grab.p - d / (wide ? W * 0.16 : W * 0.42);
        vel = 0;
        go();
      }
    });
    const drop = (e) => {
      if (!grab || e.pointerId !== grab.id) return;
      const g = grab;
      grab = null;
      if (g.moved) TS.pick(((Math.round(pos) % N) + N) % N);
      else if (e.type === 'pointerup') {
        const r = cv.getBoundingClientRect(),
          x = e.clientX - r.left;
        let best = -1,
          bd = 1e9;
        TS.ids.forEach((i, n) => {
          const o = men[i];
          if (!o) return;
          const [X] = project(cam, o.position.x, 2, o.position.z),
            d = Math.abs(X - x) - o.position.z * 14;
          if (d < bd) {
            bd = d;
            best = n;
          }
        });
        if (best >= 0) TS.pick(best);
      }
    };
    addEventListener('pointerup', drop);
    addEventListener('pointercancel', drop);
    return {
      S,
      cam,
      host: null,
      bind(el, state) {
        host = this.host = el;
        TS = state;
        ids = '';
        grab = null;
        el.addEventListener('pointerdown', press);
      },
      unbind() {
        host.removeEventListener('pointerdown', press);
        grab = null;
        TS = null;
      },
      size() {
        cam.aspect = W / H;
        if (wide) cam.setViewOffset(W, H, -W * 0.17, 0, W, H);
        else cam.clearViewOffset();
        cam.updateProjectionMatrix();
      },
      frame(dt) {
        if (!TS) return;
        if (ids !== TS.ids.join()) {
          ids = TS.ids.join();
          N = TS.ids.length;
          pos = TS.at;
          vel = 0;
          for (const i in men) men[i].visible = false;
          TS.ids.forEach((i) => men[i] || (men[i] = figure(S, i)));
        }
        if (!grab?.moved) {
          const d = near(TS.at - pos);
          if (still) pos = TS.at;
          else {
            vel += (d * 34 - vel * 11) * dt;
            pos += vel * dt;
            if (Math.abs(d) < 0.0005 && Math.abs(vel) < 0.001) {
              pos = TS.at;
              vel = 0;
            }
          }
        }
        const rx = wide ? 3.5 : 2.6,
          rz = wide ? 2.7 : 2.4;
        TS.ids.forEach((i, n) => {
          const o = men[i],
            d = near(n - pos),
            th = (d / N) * Math.PI * 2,
            w = ease(1 - Math.abs(d) / 0.85),
            u = o.material.uniforms,
            back = (1 - Math.cos(th)) / 2;
          o.visible = o.userData.ready;
          u.on.value = o.userData.on = Math.min(1, (o.userData.on || 0) + (still ? 1 : dt * 1.6));
          u.t.value = t + n;
          o.position.set(Math.sin(th) * rx, Math.sin(t * 0.8 + n) * 0.012, -rz + Math.cos(th) * rz + w * 0.35);
          o.rotation.y = -Math.sin(th) * 0.35 + sx * 0.05;
          u.b.value = mix(mix(0.2, 0.07, back), 1, w);
          u.rim.value = mix(mix(0.95, 0.6, back), 1, w);
          fall(o, wide ? 0.75 : 1, wide ? 1.55 : 1.75);
          layer(o, 20 + Math.round((o.position.z + 6) * 4), Math.sin(th));
        });
        const spin = Math.min(1, Math.abs(vel) / 6);
        light(t, 0.75 + spin * 0.5, 0.1);
        fog(t, dt, 0);
        motes(t, dt);
        key.m.material.opacity = 0.42 * (1 - spin * 0.7);
        const z = wide ? 6.7 : Math.max(6.2, 3.1 / cam.aspect);
        cam.position.set(sx * 0.4, 1.95 - sy * 0.12, z);
        cam.lookAt(sx * 0.08, wide ? 1.86 : 1.98, -1);
      },
    };
  };

  // ---- set 3: an empty podium under three lamps ----
  const makePodium = () => {
    const S = new T.Scene(),
      cam = new T.PerspectiveCamera(30, 1, 0.1, 60),
      light = beams(S, { n: 7, gap: 1.9, y: 6.2, z: -5 }),
      fog = smoke(S, { n: 20, w: 13, near: 0, base: -0.35 }),
      motes = dust(S, 180);
    const up = new T.Plane(new T.Vector3(0, 1, 0), 0),
      down = new T.Plane(new T.Vector3(0, -1, 0), 0),
      grp = new T.Group(),
      low = new T.Group();
    S.add(grp, low);
    S.add(new T.AmbientLight(0x4a62c0, 0.3));
    const lamp = (c, x, y, z, p) => {
      const l = new T.PointLight(c, p, 0, 1.6);
      l.position.set(x, y, z);
      S.add(l);
      return l;
    };
    lamp(BLUE, -4.8, 2.4, 2.2, 34);
    lamp(RED, 4.8, 2.4, 2.2, 30);
    lamp(0xffffff, 0, 5.2, 1.6, 11);
    const num = (n, c) => {
      const f = (x, w) => {
          x.fillStyle = '#040817';
          x.fillRect(0, 0, w, w);
          const g = x.createLinearGradient(0, 0, 0, w);
          g.addColorStop(0, (n === 1 ? '#4f74e8' : c) + '66');
          g.addColorStop(0.7, (n === 1 ? '#4f74e8' : c) + '00');
          x.fillStyle = g;
          x.fillRect(0, 0, w, w);
          x.fillStyle = c;
          x.fillRect(0, 0, w, 10);
          x.save();
          x.translate(w / 2, w * 0.52);
          x.scale(0.78, 1);
          x.font = `900 400px ${fontFamily},Arial Black,sans-serif`;
          x.textAlign = 'center';
          x.textBaseline = 'middle';
          x.fillStyle = '#fff';
          x.fillText(n, 0, 0);
          x.restore();
        },
        tx = paint(512, 512, f);
      // the club typeface can arrive after the first paint
      document.fonts?.load(`900 400px ${fontFamily}`).then(
        () => {
          f(tx.image.getContext('2d'), 512);
          tx.needsUpdate = true;
          if (still) draw();
        },
        () => {},
      );
      return tx;
    };
    const STEP = [
      [2, -1.56, 1.06, '#3b74ff', 0.25],
      [1, 0, 1.56, '#ffffff', 0.5],
      [3, 1.56, 0.74, '#ff3048', 0],
    ].map(([n, x, h, c, wait]) => {
      const w = 1.5,
        face = num(n, c);
      face.repeat.set(1, h / w);
      face.offset.set(0, 1 - h / w < 0 ? 0 : (1 - h / w) / 2);
      const mats = (clip) => {
        const s = () =>
            new T.MeshStandardMaterial({ color: 0x0c1536, roughness: 0.32, metalness: 0.35, clippingPlanes: [clip] }),
          top = new T.MeshStandardMaterial({
            color: 0x24356f,
            roughness: 0.25,
            metalness: 0.3,
            emissive: new T.Color(c),
            emissiveIntensity: 0.16,
            clippingPlanes: [clip],
          }),
          f = new T.MeshStandardMaterial({
            map: face,
            roughness: 0.5,
            metalness: 0.55,
            emissive: 0xffffff,
            emissiveMap: face,
            emissiveIntensity: 0.85,
            clippingPlanes: [clip],
          });
        return [s(), s(), top, s(), f, s()];
      };
      const g = new T.BoxGeometry(w, h, 1.5),
        a = new T.Mesh(g, mats(up)),
        b = new T.Mesh(g, mats(down));
      b.scale.y = -1;
      grp.add(a);
      low.add(b);
      a.position.x = b.position.x = x;
      const ray = cone(S, n === 1 ? WHITE : n === 2 ? BLUE : RED, 2.1, 5.45, 0);
      ray.m.material.map = shaftT;
      ray.piv.position.set(x, h + 5.4, 0);
      ray.m.renderOrder = 30;
      const pool = new T.Mesh(new T.PlaneGeometry(1.9, 1.9), add(glowT, n === 1 ? 0xffffff : n === 2 ? BLUE : RED, 0));
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(x, h + 0.012, 0);
      S.add(pool);
      return { a, b, h, ray, pool, wait, x };
    });
    const floor = new T.Mesh(
      new T.PlaneGeometry(40, 24),
      new T.MeshBasicMaterial({ color: 0x050a1c, transparent: true, opacity: 0.8, depthWrite: false }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.renderOrder = 2;
    S.add(floor);
    let q = still ? 9 : 0;
    return {
      S,
      cam,
      host: null,
      bind(el) {
        this.host = el;
        q = still ? 9 : 0;
      },
      size() {
        cam.aspect = W / H;
        if (wide) cam.setViewOffset(W, H, -W * 0.2, 0, W, H);
        else cam.clearViewOffset();
        cam.updateProjectionMatrix();
      },
      frame(dt, real) {
        q += real;
        for (const s of STEP) {
          const k = settle((q - 0.35 - s.wait) / 1);
          s.a.position.y = mix(-s.h / 2, s.h / 2, k);
          s.b.position.y = -s.a.position.y;
          s.a.visible = s.b.visible = k > 0.004;
          const on = ease((q - 1.35 - s.wait) / 0.6);
          s.ray.m.material.opacity = on * (s.x ? 0.62 : 0.4) * (1 + 0.08 * Math.sin(t * 1.4 + s.x));
          s.ray.piv.rotation.z = (1 - on) * 0.5 * Math.sign(s.x || 1) + Math.sin(t * 0.5 + s.x) * 0.012;
          s.pool.material.opacity = on * 0.8;
        }
        light(t, 0.62, 0.1);
        fog(t, dt, 0);
        motes(t, dt);
        const swing = Math.sin(t * 0.22) * 0.2 + sx * 0.35,
          z = wide ? 8.6 : Math.max(8.4, 9.6 / cam.aspect);
        cam.position.set(Math.sin(swing) * z, 2.15 - sy * 0.35, Math.cos(swing) * z);
        cam.lookAt(0, wide ? 1.35 : 1.1, 0);
      },
    };
  };

  // ---- the crew: put the canvas where it is needed and film ----
  const sets = [],
    built = {};
  // on a slow phone, trade sharpness for a steady picture; if that brings nothing, go back and stop trying
  const LV = [1.75, 1.3, 1, 0.75];
  let lv = 0,
    avg = 0.016,
    cnt = 0,
    was = 1,
    done = still;
  const pace = (gap) => {
    if (done || !gap || gap > 0.25) return;
    avg += (gap - avg) * 0.06;
    if (++cnt < 50) return;
    cnt = 0;
    if (lv && avg > was * 0.92) {
      lv--;
      done = true;
    } else if (avg > 0.025 && lv < 3) {
      was = avg;
      lv++;
    } else return;
    R.setPixelRatio(Math.min(devicePixelRatio, LV[lv]));
  };
  let beat = 0;
  const draw = (now) => {
    cancelAnimationFrame(raf);
    raf = 0;
    if (!cur) return;
    if (now && document.querySelector('dialog.pass[open]') && beat++ % 3) return go(); // the pass has the floor: the stage behind it idles
    const gap = now ? (now - last) / 1000 || 0 : 0,
      dt = Math.min(0.05, gap);
    if (now) last = now;
    t += dt;
    pace(gap);
    sx += (px - sx) * 0.05;
    sy += (py - sy) * 0.05;
    cur.frame(dt, Math.min(0.2, gap));
    R.render(cur.S, cur.cam);
    go();
  };
  const go = () => {
    if (!raf && cur && !still && !document.hidden) raf = requestAnimationFrame(draw);
  };
  const size = () => {
    if (!cur) return;
    const r = cur.host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    W = r.width;
    H = r.height;
    wide = W / H > 1.15;
    R.setSize(W, H, false);
    cur.size();
    draw();
  };
  const seen = new Map(),
    choose = () => {
      let best = null,
        b = 0;
      for (const s of sets) {
        const v = seen.get(s.host) || 0;
        if (v > b) {
          b = v;
          best = s;
        }
      }
      if (best !== cur) {
        cur = best;
        if (cur) {
          cur.host.prepend(cv);
          cv.setAttribute('aria-hidden', 'true');
          last = performance.now();
          size();
        }
      } else if (cur) {
        last = performance.now();
        go();
      }
    };
  const io = new IntersectionObserver(
    (es) => {
      es.forEach((e) => seen.set(e.target, e.isIntersecting ? e.intersectionRect.height + 1 : 0));
      choose();
    },
    { rootMargin: '200px 0px', threshold: [0, 0.1, 0.3, 0.6, 1] },
  );
  const ro = new ResizeObserver(size);
  document.addEventListener('visibilitychange', () => {
    last = performance.now();
    go();
  });
  addEventListener(
    'pointermove',
    (x) => {
      if (x.pointerType === 'touch') return;
      px = (x.clientX / innerWidth) * 2 - 1;
      py = (x.clientY / innerHeight) * 2 - 1;
    },
    { passive: true },
  );
  for (const k of ['pointerdown', 'keydown', 'wheel'])
    addEventListener(
      k,
      () => {
        if (built.hero?.host && !document.querySelector('dialog[open]')) built.hero.rush();
      },
      { passive: true },
    );

  // each set is built once and kept, so coming back to a page is instant; only its place on the page changes
  const attach = (name, make, ...els) => {
    const s = (built[name] ||= make());
    s.bind(...els);
    sets.push(s);
    io.observe(s.host);
    ro.observe(s.host);
    return () => {
      const h = s.host;
      io.unobserve(h);
      ro.unobserve(h);
      seen.delete(h);
      sets.splice(sets.indexOf(s), 1);
      if (cur === s) {
        cur = null;
        cancelAnimationFrame(raf);
        raf = 0;
        cv.remove();
      }
      s.unbind?.();
      s.host = null;
      choose();
    };
  };
  return {
    redraw() {
      if (still) draw();
    },
    cue() {
      built.hero?.cue();
    },
    hero: (stage, arena) => attach('hero', makeHero, stage, arena),
    team: (host, state) => attach('team', makeTeam, host, state),
    podium: (host) => attach('podium', makePodium, host),
  };
};
