  // ══ 放長線：星空、線、鏡頭 ═══════════════════════════════════════════════════════
  // 只負責畫，不管規則。22,302 顆星一格都不重傳：暗下來、亮起來、拖尾巴全用 uniform 算；只有每咬住一口更新一次 asn（走過沒有）。
  // 接法：buildScene() 裡 pmat 的 uniforms 換成 SKY、vertexShader 換成 SKY_VS（fragmentShader 不動），geo 的 psize 設好之後叫 skyInit(geo)。
  // 用到引擎既有的：THREE、scene、camera、controls、renderer、CARDS、N、S3、mix、VIEW、el。座標一律用 S3(c)（−1～+1 的立方體）。
  const SKY = {
    uScale: { value: 1 }, uZ: { value: 1 },                                                   // uZ＝現在的 camera.zoom，星點跟著放大一點
    uA: { value: null }, uB: { value: null }, uS: { value: -1 }, uR: { value: .07 },          // 正在飛的那段：A→B、進度 uS（到 1 之後繼續加到 1.6，尾巴才會滅）、多近的星會亮
    uDark: { value: 0 }, uOrg: { value: null }, uLow: { value: .10 }, uSeen: { value: .45 },   // uDark 0→1＝從 uOrg 由近到遠熄；沒去過 .10、走過 .45（平常就是 .45）
    uTint: { value: null }, uTk: { value: 0 },                                                // 大牌要咬了：沿路的星改成牌色（uTk 0→1）
  };
  const SKY_VS = `attribute float psize,ah,asn;attribute vec3 color;varying vec3 vC;uniform float uScale,uZ,uS,uR,uDark,uLow,uSeen,uTk;uniform vec3 uA,uB,uOrg,uTint;
void main(){vec3 ab=uB-uA;float L2=max(dot(ab,ab),1e-6),L=sqrt(L2),t=clamp(dot(position-uA,ab)/L2,0.,1.),d=distance(position,uA+ab*t);
float w=clamp(uDark*2.8-distance(position,uOrg)*.42-ah*.3,0.,1.),lo=mix(1.,mix(uLow,uSeen,asn)/.45,w),g=0.;
if(uS>=0.&&d<uR&&t<=uS){float x=(uS-t)*L;g=exp(-x*x/.02)*(1.-d/uR*.45);}
vC=color*lo+mix(color*2.2,uTint*1.5,uTk)*g+vec3(.35)*g*step(3.,psize);vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=(psize+5.8*g*step(3.,psize))*uScale*(1.+(uZ-1.)*.16)/-mv.z;gl_Position=projectionMatrix*mv;}`;
  const DOT_VS = 'attribute float psize;attribute vec3 color;varying vec3 vC;uniform float uPx;void main(){vC=color;gl_PointSize=psize*uPx;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const DOT_FS = 'varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);}';   // 方點，不做圓邊：跟面板同一種像素感
  const V3 = a => new THREE.Vector3(a[0], a[1], a[2]);
  // 一組「螢幕大小固定」的方點：WebGL 的線在手機上只有半個 px 粗，看不見，所以線都用點排
  function dots(n, order) {
    const g = new THREE.BufferGeometry(), d = { n, p: new Float32Array(n * 3), c: new Float32Array(n * 3), s: new Float32Array(n) };
    g.setAttribute('position', new THREE.BufferAttribute(d.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(d.c, 3)); g.setAttribute('psize', new THREE.BufferAttribute(d.s, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uPx: { value: renderer.getPixelRatio() } }, vertexShader: DOT_VS, fragmentShader: DOT_FS });
    d.o = new THREE.Points(g, m); d.o.frustumCulled = false; d.o.renderOrder = order; scene.add(d.o);
    d.put = (i, x, y, z, r, gr, b, s) => { d.p[i * 3] = x; d.p[i * 3 + 1] = y; d.p[i * 3 + 2] = z; d.c[i * 3] = r; d.c[i * 3 + 1] = gr; d.c[i * 3 + 2] = b; d.s[i] = s; };
    d.up = () => { for (const k of ['position', 'color', 'psize']) g.attributes[k].needsUpdate = true; };
    d.off = i => { for (; i < n; i++) d.s[i] = 0; };
    return d;
  }
  const LN_M = 72, SK = { ln: null, path: null, big: null, seen: null };
  function skyInit(g) {
    for (const k of ['uA', 'uB', 'uOrg', 'uTint']) SKY[k].value = new THREE.Vector3();   // 第一格畫之前一定要有值，不然整張星圖建不起來
    const n = CARDS.length, h = new Float32Array(n), a = new Float32Array(n); for (let i = 0; i < n; i++) h[i] = (mix(CARDS[i].h || i) & 1023) / 1023;
    g.setAttribute('ah', new THREE.BufferAttribute(h, 1)); g.setAttribute('asn', new THREE.BufferAttribute(a, 1)); SK.seen = a; SK.g = g;
    SK.path = dots(640, 18); SK.ln = dots(LN_M * 3, 20); SK.big = dots(64, 22);
  }
  // 鏡頭：看著 c、放大 z 倍、方位角 az（度）。放線時每格叫；controls 還是同一個，玩家照樣可以拖著轉
  const LOOK = { D: 3.92, el: 26 };
  function skyLook(c, z, az) {
    const a = az * Math.PI / 180, e = LOOK.el * Math.PI / 180, D = LOOK.D; controls.target.set(c[0], c[1], c[2]);
    camera.position.set(c[0] + D * Math.cos(e) * Math.sin(a), c[1] + D * Math.sin(e), c[2] + D * Math.cos(e) * Math.cos(a)); camera.lookAt(controls.target);
    VIEW.z = VIEW.ztarget = z; camera.zoom = z; SKY.uZ.value = z; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  // 1 倍時這段線在螢幕上多長（css px），推到要的長度需要幾倍（夾在 3～9）
  const scr = v => { const p = V3(v).project(camera); return [(p.x + 1) / 2 * el.gl.clientWidth, (1 - p.y) / 2 * el.gl.clientHeight, p.z]; };
  function skyZoom(A, B, px, az) {
    const a = az * Math.PI / 180, e = LOOK.el * Math.PI / 180, r = [Math.cos(a), 0, -Math.sin(a)], u = [-Math.sin(e) * Math.sin(a), Math.cos(e), -Math.sin(e) * Math.cos(a)], d = B.map((v, i) => v - A[i]);
    const k = el.gl.clientHeight / (2 * LOOK.D * Math.tan(camera.fov * Math.PI / 360)), x = d[0] * r[0] + d[2] * r[2], y = d[0] * u[0] + d[1] * u[1] + d[2] * u[2], len = Math.hypot(x, y) * k;
    return { len, z: Math.max(3, Math.min(9, px / Math.max(1, len))) };
  }
  // 三股線：A→B 畫到 s（0～1），還剩 left 股，red＝紅字（0 黑字、1 剛翻紅、2 剩一股）
  const HOT = [[1, .93, .72], [1, .62, .36], [1, .30, .23]];
  function lineDraw(A, B, s, left, red = 0) {
    const L = SK.ln; if (!L) return; if (s <= 0 || !left) { L.off(0); L.up(); return; }
    const a = scr(A), b = scr(B), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, unit = 2 * camera.position.distanceTo(V3(A)) * Math.tan(camera.fov * Math.PI / 360) / (el.gl.clientHeight * camera.zoom);
    const R = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), U = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), nx = -dy / l * 3 * unit, ny = -dx / l * 3 * unit, col = HOT[red], rows = left === 3 ? [-1, 0, 1] : left === 2 ? [-.5, .5] : [0];
    let j = 0; for (const k of rows) for (let i = 0; i < LN_M; i++) { const t = i / (LN_M - 1) * s, head = i === LN_M - 1, v = head ? 1 : .5 + .5 * i / LN_M;
      L.put(j++, A[0] + (B[0] - A[0]) * t + (R.x * nx + U.x * ny) * k, A[1] + (B[1] - A[1]) * t + (R.y * nx + U.y * ny) * k, A[2] + (B[2] - A[2]) * t + (R.z * nx + U.z * ny) * k, head ? 1 : col[0] * v, head ? 1 : col[1] * v, head ? 1 : col[2] * v, head ? 4 : 1.7); }
    L.off(j); L.up();
  }
  // 走過的路：每段 24 點、淡淡的；星座也用這支（bright＝結尾那次，亮而且粗）
  function pathDraw(P, bright) {
    const L = SK.path; if (!L) return; let j = 0; const v = bright ? 1 : .34, m = bright ? 40 : 24;
    for (let k = 0; k + 1 < P.length; k++) for (let i = 0; i < m && j < L.n; i++) { const t = i / (m - 1); L.put(j++, P[k][0] + (P[k + 1][0] - P[k][0]) * t, P[k][1] + (P[k + 1][1] - P[k][1]) * t, P[k][2] + (P[k + 1][2] - P[k][2]) * t, v, v * .93, v * .72, bright ? 2.2 : 1.4); }
    L.off(j); L.up();
  }
  // 大星：[{ g:座標, rgb:[r,g,b], s:大小 px, tail:尾巴 }]，最多 64 點。彗星＝白、7 px、10 節尾巴往立方體外甩；噹過的＝牌色、6 px
  function bigDraw(list) {
    const L = SK.big; if (!L) return; let j = 0;
    for (const b of list) { if (j >= L.n) break; const [r, g, bl] = b.rgb; L.put(j++, b.g[0], b.g[1], b.g[2], r, g, bl, b.s);
      if (b.tail) { const l = Math.hypot(...b.g) || 1; for (let i = 1; i <= 10 && j < L.n; i++) { const q = i * .022, f = 1 - i / 11; L.put(j++, b.g[0] + b.g[0] / l * q, b.g[1] + b.g[1] / l * q + q * .35, b.g[2] + b.g[2] / l * q, r * f, g * f, bl * f, Math.max(1.2, b.s * f * .7)); } } }
    L.off(j); L.up();
  }
  // 在不在畫面裡；不在就給貼邊 10 px 的位置（彗星指路用）
  function skyEdge(g) { const [x, y, z] = scr(g), w = el.gl.clientWidth, h = el.gl.clientHeight, inside = z < 1 && x > 10 && x < w - 10 && y > 10 && y < h - 10; if (inside) return { inside, x, y }; const cx = w / 2, cy = h / 2; let dx = x - cx, dy = y - cy; if (z >= 1) { dx = -dx; dy = -dy; } const k = Math.min((cx - 10) / Math.max(1, Math.abs(dx)), (cy - 10) / Math.max(1, Math.abs(dy))); return { inside, x: cx + dx * k, y: cy + dy * k }; }
  // ── 走過的天空：原始分數空間切 25×25×25 格，一格一個 bit（1,954 bytes，base64 約 2.6 KB）──
  const SEEN = new Uint8Array(1954), cellAt = g => { const k = v => Math.max(0, Math.min(24, Math.floor((v + 1) * 12.5))); return k(g[0]) * 625 + k(g[1]) * 25 + k(g[2]); };
  // 這一口的線（A→B）碰到的星：回傳沿路順序的 [索引, 進度, 去過沒]（配叮聲用），並把那幾格記成走過。放手那刻叫一次
  // 半徑先用 .07；星星稀的地方不到 24 顆就放大到 .12，不然線像射進空房間
  function seenMark(A, B, r = .07) {
    const ab = B.map((v, i) => v - A[i]), L2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1e-6, hit = [];
    for (let i = 0; i < N; i++) { const p = S3(CARDS[i]), t = Math.max(0, Math.min(1, ((p[0] - A[0]) * ab[0] + (p[1] - A[1]) * ab[1] + (p[2] - A[2]) * ab[2]) / L2)), d = (p[0] - A[0] - ab[0] * t) ** 2 + (p[1] - A[1] - ab[1] * t) ** 2 + (p[2] - A[2] - ab[2] * t) ** 2; if (d < r * r) hit.push([i, t, SK.seen ? SK.seen[i] : 0]); }
    if (hit.length < 24 && r < .12) return seenMark(A, B, .12); SKY.uR.value = r;
    for (const [i] of hit) { const k = cellAt(S3(CARDS[i])); SEEN[k >> 3] |= 1 << (k & 7); }
    return hit.sort((a, b) => a[1] - b[1]);
  }
  function seenPaint() { if (!SK.seen) return; for (let i = 0; i < N; i++) { const k = cellAt(S3(CARDS[i])); SK.seen[i] = SEEN[k >> 3] >> (k & 7) & 1; } SK.g.attributes.asn.needsUpdate = true; }
  const seenSave = () => { let s = ''; for (const b of SEEN) s += String.fromCharCode(b); return btoa(s); };
  function seenLoad(s) { try { const b = atob(s); if (b.length === SEEN.length) for (let i = 0; i < b.length; i++) SEEN[i] = b.charCodeAt(i); } catch (_) {} }
