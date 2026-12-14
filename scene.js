/* Ultra Foot Quiz — illustration du jour (page d'accueil)
   Scène de stade en aplats saturés et texture granuleuse : tribunes colorées, pelouse,
   et un n°10 debout en bord de terrain, ballon à côté, dessiné façon gouache / sérigraphie éditoriale. Tout est généré en SVG à partir
   d'une graine = jour UTC : la scène change chaque jour (ciel, stade, public, maillot,
   joueur, pose, accessoires) et reste identique pour tout le monde pendant la journée. */
(function () {
  const W = 1600, H = 1700, OFF = 600;          // scène principale 1600x1000, +600 de ciel au-dessus (cadrage portrait)

  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  const SKIES = [
    { k: 'day', sky: '#2438c4' }, { k: 'day', sky: '#1f56d8' }, { k: 'day', sky: '#2b2fa8' },
    { k: 'sunset', sky: '#ff6a3d', sky2: '#ffb04a' }, { k: 'sunset', sky: '#ff5a7a', sky2: '#ffa45c' },
  ];
  const NIGHT = { k: 'night', sky: '#131a4e' };
  const STADIUMS = [
    { roof: '#ff4a1c', fascia: '#d8350f', pole: '#f4b731', stand: '#ff4a1c', aisle: '#2f3fd1', b1: '#1e9a4a', b2: '#ffd21f' },
    { roof: '#1e9a4a', fascia: '#137a3a', pole: '#ffd21f', stand: '#2f3fd1', aisle: '#ff4a1c', b1: '#ff4a1c', b2: '#fffbe3' },
    { roof: '#ffd21f', fascia: '#e9b20a', pole: '#2f3fd1', stand: '#e8336b', aisle: '#2f3fd1', b1: '#2f3fd1', b2: '#ffd21f' },
    { roof: '#7a3fd1', fascia: '#5d2bb0', pole: '#ffd21f', stand: '#ff7a1c', aisle: '#1e9a4a', b1: '#fffbe3', b2: '#7a3fd1' },
    { roof: '#f4efe0', fascia: '#d9d2bd', pole: '#ff4a1c', stand: '#2f3fd1', aisle: '#ff4a1c', b1: '#ff4a1c', b2: '#ffd21f' },
    { roof: '#ff4fa3', fascia: '#d9327f', pole: '#ffd21f', stand: '#1e9a4a', aisle: '#ffd21f', b1: '#2f3fd1', b2: '#ff4fa3' },
  ];
  const CROWD = ['#1e9a4a', '#ffd21f', '#ff4fa3', '#2f3fd1', '#ff4a1c', '#0f6b38', '#fffbe3', '#8fd3ff', '#ff9a1c', '#7a3fd1'];
  // maillot : [maillot, numéro, short, chaussettes, crampons, rayures?]
  const KITS = [
    ['#ffd21f', '#1f3fbf', '#1f3fbf', '#fffbe3', '#111111'],
    ['#fffbe3', '#e52d1a', '#fffbe3', '#e52d1a', '#111111'],
    ['#8fd3ff', '#111111', '#111111', '#fffbe3', '#111111', '#fffbe3'],
    ['#1e9a4a', '#fffbe3', '#fffbe3', '#1e9a4a', '#ff7a1c'],
    ['#2438c4', '#fffbe3', '#fffbe3', '#e52d1a', '#fffbe3'],
    ['#ff7a1c', '#111111', '#fffbe3', '#ff7a1c', '#111111'],
    ['#7a3fd1', '#ffd21f', '#7a3fd1', '#ffd21f', '#111111'],
    ['#111111', '#ffd21f', '#111111', '#111111', '#ffd21f', '#ffd21f'],
    ['#e52d1a', '#ffd21f', '#e52d1a', '#e52d1a', '#fffbe3'],
    ['#fffbe3', '#111111', '#111111', '#fffbe3', '#e52d1a', '#e52d1a'],
  ];
  const SKINS = ['#5a2d1a', '#7a3e22', '#9a5530', '#c26a3d', '#e09a6e', '#f2c39b'];
  const HAIRS = ['#120a07', '#2a160c', '#5a3218', '#a0582a', '#e8b84a', '#120a07'];
  const NAMES = ['ULTRA', 'MAESTRO', 'CRACK', 'MAGIC', 'GÉNIE', 'ARTISTE', 'LE DIX', 'CAPITANO', 'NUMÉRO', 'GOLAZO'];

  function build(day, night) {
    const r = rng(day * 2654435761 + 7);
    const pick = (a) => a[Math.floor(r() * a.length)];
    const rand = (a, b) => a + r() * (b - a);
    const f = (n) => Math.round(n * 10) / 10;

    const sky = night ? NIGHT : pick(SKIES);
    const st = pick(STADIUMS);
    const crowdCols = CROWD.filter((c) => c !== st.stand && c !== st.aisle).sort(() => r() - 0.5).slice(0, 5);
    const kit = pick(KITS);
    const skin = pick(SKINS), hairC = pick(HAIRS);
    const hairStyle = pick(['flat', 'buzz', 'afro', 'bun', 'tail', 'curls', 'flat', 'buzz']);
    const pose = pick(['raise', 'hips', 'relax', 'raise', 'hips', 'relax']);
    const r2 = r();
    const longSleeves = r() < 0.3;
    const name = pick(NAMES);
    const PX = Math.round(rand(1250, 1300));
    const S = 0.92;
    const lightFromLeft = r() < 0.6;
    const pitch = pick([['#2c8a3c', '#349a44', '#22702f'], ['#2a7f39', '#33903f', '#1f6a2d'], ['#3b9a3a', '#44a842', '#2c7e2e']]);
    const props = { ball: r() < 0.65, flag: r() < 0.45, bottle: r() < 0.3, scarf: false, trees: r() < 0.5, flags: r() < 0.7 };
    const U = 'sc' + day;

    // ---------------------------------------------------------------- defs (grain, ombres)
    const defs = `
      <filter id="${U}-fuzz" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${day % 97}"/><feDisplacementMap in="SourceGraphic" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter>
      <filter id="${U}-soft" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="1" seed="${day % 61}"/><feDisplacementMap in="SourceGraphic" scale="3.5" xChannelSelector="R" yChannelSelector="G"/></filter>
      <filter id="${U}-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="${day % 89}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="38" xChannelSelector="R" yChannelSelector="G"/></filter>
      <filter id="${U}-noise" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
      <filter id="${U}-white"><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"/></filter>
      <linearGradient id="${U}-shade" x1="${lightFromLeft ? 0 : 1}" x2="${lightFromLeft ? 1 : 0}" y1="0" y2="0"><stop offset=".38" stop-color="#1a0a20" stop-opacity="0"/><stop offset="1" stop-color="#1a0a20" stop-opacity=".55"/></linearGradient>
      <linearGradient id="${U}-standshade" x1="${lightFromLeft ? 1 : 0}" x2="${lightFromLeft ? 0 : 1}" y1="0" y2="0"><stop offset=".45" stop-color="#1a0a20" stop-opacity="0"/><stop offset="1" stop-color="#1a0a20" stop-opacity=".45"/></linearGradient>
      <linearGradient id="${U}-sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${sky.sky}"/><stop offset="1" stop-color="${sky.sky2 || sky.sky}"/></linearGradient>
      <linearGradient id="${U}-pitchshade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0a1a10" stop-opacity=".35"/><stop offset=".5" stop-color="#0a1a10" stop-opacity="0"/></linearGradient>`;

    let out = '';
    // ---------------------------------------------------------------- ciel
    out += `<rect x="0" y="${-OFF}" width="${W}" height="${H}" fill="url(#${U}-sky)"/>`;
    if (sky.k === 'night') {
      let stars = '';
      for (let i = 0; i < 70; i++) stars += `<circle cx="${f(rand(0, W))}" cy="${f(rand(-OFF, 250))}" r="${f(rand(1.2, 3.2))}" fill="#fffbe3" opacity="${f(rand(.4, 1))}"/>`;
      out += stars + `<circle cx="${f(rand(200, 1400))}" cy="-150" r="55" fill="#fff4c8"/>`;
    } else if (sky.k === 'sunset') {
      out += `<circle cx="${f(rand(300, 1300))}" cy="120" r="150" fill="#ffe06a" opacity=".9" filter="url(#${U}-fuzz)"/>`;
    } else {
      // petits nuages plats
      for (let i = 0; i < 4; i++) { const cx = rand(0, W), cy = rand(-250, 40); out += `<g fill="#fffbe3" opacity=".16"><ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rand(90, 160))}" ry="26"/><ellipse cx="${f(cx + 60)}" cy="${f(cy - 18)}" rx="70" ry="30"/></g>`; }
    }

    // ---------------------------------------------------------------- arbres derrière la tribune
    if (props.trees) {
      let tr = '';
      for (let x = -40; x < 620; x += rand(40, 70)) {
        const y = 250 + rand(-20, 30), rr = rand(40, 70);
        tr += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rr)}" fill="${r() < .5 ? '#0f5a2e' : '#1a7a3a'}"/>`;
      }
      out += `<g filter="url(#${U}-fuzz)">${tr}</g>`;
    }

    // ---------------------------------------------------------------- tribune
    out += `<rect x="0" y="292" width="${W}" height="280" fill="${st.stand}"/>`;
    // allées (escaliers en diagonale)
    const aisles = [];
    for (let x = rand(60, 200); x < W + 100; x += rand(230, 300)) aisles.push(x);
    const aisleX = (ax, y) => ax + (y - 292) * 0.28;
    let ais = '';
    aisles.forEach((ax) => {
      ais += `<path d="M${f(ax)} 292 L${f(ax + 30)} 292 L${f(aisleX(ax, 572) + 30)} 572 L${f(aisleX(ax, 572))} 572 Z" fill="${st.aisle}"/>`;
      for (let y = 300; y < 570; y += 12) ais += `<line x1="${f(aisleX(ax, y))}" y1="${y}" x2="${f(aisleX(ax, y) + 30)}" y2="${y}" stroke="#fffbe3" stroke-opacity=".35" stroke-width="2"/>`;
    });
    out += ais;
    // balcon entre les deux anneaux
    out += `<rect x="0" y="414" width="${W}" height="14" fill="${st.aisle}" opacity=".85"/>`;
    // public
    let crowd = '';
    for (let y = 306, row = 0; y < 566; y += 19, row++) {
      if (y > 404 && y < 436) continue;
      for (let x = (row % 2) * 12 - 10; x < W + 10; x += 24 + rand(-3, 3)) {
        if (aisles.some((ax) => x > aisleX(ax, y) - 12 && x < aisleX(ax, y) + 42)) continue;
        if (r() < 0.08) continue;
        const c = pick(crowdCols), jx = f(x + rand(-3, 3)), jy = f(y + rand(-2, 2));
        crowd += `<ellipse cx="${jx}" cy="${f(jy + 9)}" rx="12" ry="9" fill="${c}"/><circle cx="${jx}" cy="${jy}" r="8.5" fill="${c}"/>`;
        if (r() < 0.07) crowd += `<line x1="${jx}" y1="${f(jy + 4)}" x2="${f(jx + rand(-10, 10))}" y2="${f(jy - 22)}" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`;
      }
      if (r() < 0.35) { const sx = rand(0, W - 200); crowd += `<rect x="${f(sx)}" y="${y - 4}" width="${f(rand(80, 200))}" height="8" rx="3" fill="${pick(crowdCols)}"/>`; }
    }
    if (props.flags) {
      for (let i = 0; i < 6; i++) {
        const x = rand(40, W - 80), y = rand(320, 520), c1 = pick(crowdCols), c2 = pick(crowdCols);
        crowd += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x)}" y2="${f(y - 70)}" stroke="#2a160c" stroke-width="3"/><path d="M${f(x)} ${f(y - 70)} q30 -10 58 4 l0 30 q-28 -14 -58 -4 z" fill="${c1}"/><path d="M${f(x)} ${f(y - 55)} q30 -10 58 4 l0 8 q-28 -14 -58 -4 z" fill="${c2}"/>`;
      }
    }
    out += `<g filter="url(#${U}-fuzz)">${crowd}</g>`;
    out += `<rect x="0" y="292" width="${W}" height="280" fill="url(#${U}-standshade)" filter="url(#${U}-grain)"/>`;

    // ---------------------------------------------------------------- toit (bandeau incurvé) + poteaux
    let poles = '';
    for (let x = rand(-20, 60); x < W; x += rand(100, 130)) poles += `<rect x="${f(x)}" y="200" width="12" height="100" fill="${st.pole}"/>`;
    out += poles;
    out += `<path d="M-60 -40 Q 520 150 1660 175 L1660 252 Q 520 236 -60 110 Z" fill="${st.roof}"/>`;
    out += `<path d="M-60 92 Q 520 220 1660 236 L1660 252 Q 520 236 -60 110 Z" fill="${st.fascia}"/>`;
    out += `<path d="M-60 -40 Q 520 150 1660 175 L1660 252 Q 520 236 -60 110 Z" fill="url(#${U}-standshade)" filter="url(#${U}-grain)" opacity=".8"/>`;
    if (sky.k === 'night') {
      let lights = '';
      for (let x = 120; x < W; x += 210) { const y = 110 + (x / W) * 110; lights += `<circle cx="${x}" cy="${f(y)}" r="60" fill="#fff6c0" opacity=".18"/><circle cx="${x}" cy="${f(y)}" r="16" fill="#fffbe3"/>`; }
      out += `<g filter="url(#${U}-fuzz)">${lights}</g>`;
    }

    // ---------------------------------------------------------------- panneaux publicitaires
    let boards = '';
    for (let x = -20, i = 0; x < W; x += 230, i++) {
      const bg = i % 2 ? st.b1 : st.b2, fg = i % 2 ? st.b2 : st.b1;
      boards += `<rect x="${x}" y="572" width="230" height="34" fill="${bg}"/><text x="${x + 115}" y="597" text-anchor="middle" font-family="Archivo, sans-serif" font-weight="900" font-stretch="62%" font-size="24" letter-spacing="3" fill="${fg}">${i % 3 === 1 ? '★ ★ ★' : 'ULTRA FOOT QUIZ'}</text>`;
    }
    out += boards;

    // ---------------------------------------------------------------- pelouse
    out += `<rect x="0" y="606" width="${W}" height="500" fill="${pitch[0]}"/>`;
    const bands = [606, 628, 654, 686, 726, 776, 838, 914, 1006, 1110];
    for (let i = 0; i < bands.length - 1; i += 2) out += `<rect x="0" y="${bands[i]}" width="${W}" height="${bands[i + 1] - bands[i]}" fill="${pitch[1]}"/>`;
    out += `<rect x="0" y="606" width="${W}" height="200" fill="url(#${U}-pitchshade)"/>`;
    // lignes du terrain
    const line = `fill="none" stroke="#f4eef8" stroke-width="7" stroke-linecap="round" opacity=".92"`;
    const midX = lightFromLeft ? rand(380, 560) : rand(300, 480);
    out += `<g filter="url(#${U}-fuzz)">
      <line x1="-20" y1="624" x2="${W + 20}" y2="624" ${line} stroke-width="5"/>
      <line x1="${f(midX + 40)}" y1="624" x2="${f(midX - 150)}" y2="1010" ${line}/>
      <ellipse cx="${f(midX - 40)}" cy="745" rx="250" ry="52" ${line}/>
      <circle cx="${f(midX - 40)}" cy="745" r="6" fill="#f4eef8"/>
      <path d="M${W - 260} 624 L${W - 330} 700 L${W + 20} 700" ${line} stroke-width="5"/>
      <path d="M${W - 330} 700 Q ${W - 420} 735 ${W - 470} 700" ${line} stroke-width="5"/>
      <line x1="-20" y1="905" x2="${W + 20}" y2="912" ${line} stroke-width="9"/>
    </g>`;
    // but au loin (à droite)
    let net = '';
    for (let x = W - 210; x <= W; x += 16) net += `<line x1="${x}" y1="520" x2="${x}" y2="618" stroke="#fffbe3" stroke-width="2" opacity=".75"/>`;
    for (let y = 528; y <= 618; y += 14) net += `<line x1="${W - 210}" y1="${y}" x2="${W}" y2="${y}" stroke="#fffbe3" stroke-width="2" opacity=".75"/>`;
    out += `<g>${net}<path d="M${W - 214} 622 L${W - 214} 514 L${W + 10} 514" fill="none" stroke="#fffbe3" stroke-width="9"/></g>`;

    // touffes au premier plan
    let blades = '';
    for (let i = 0; i < 640; i++) {
      const x = rand(-10, W + 10), y = rand(918, 1104), h = rand(10, 26), c = r() < .5 ? pitch[2] : pitch[1];
      blades += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x + rand(-5, 5))}" y2="${f(y - h)}" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`;
    }
    out += `<rect x="0" y="914" width="${W}" height="192" fill="${pitch[2]}" opacity=".45"/>` + blades;

    // ---------------------------------------------------------------- accessoires (arrière)
    if (props.flag) {
      const fx = lightFromLeft ? rand(90, 260) : rand(140, 300);
      const fc = pick(crowdCols);
      out += `<g filter="url(#${U}-fuzz)"><ellipse cx="${f(fx + 30)}" cy="968" rx="40" ry="7" fill="#0a1a10" opacity=".3"/><line x1="${f(fx)}" y1="970" x2="${f(fx)}" y2="770" stroke="#fffbe3" stroke-width="7"/><path d="M${f(fx)} 772 l64 22 l-64 26 z" fill="${fc}"/></g>`;
    }

    // ---------------------------------------------------------------- joueur n°10
    out += player();

    // ---------------------------------------------------------------- accessoires (avant)
    if (props.bottle) {
      const bx = PX + 150;
      out += `<g filter="url(#${U}-fuzz)"><rect x="${bx}" y="868" width="30" height="62" rx="9" fill="${pick(['#2f3fd1', '#ff4a1c', '#ffd21f', '#fffbe3'])}"/><rect x="${bx + 6}" y="855" width="18" height="16" rx="4" fill="#111"/><rect x="${bx + 4}" y="888" width="8" height="30" rx="4" fill="#fffbe3" opacity=".4"/></g>`;
    }
    if (props.scarf) {
      const c1 = kit[0], c2 = kit[1];
      out += `<g filter="url(#${U}-fuzz)">
        <path d="M-40 1010 Q 60 900 230 930 Q 320 950 360 1010 Z" fill="${c1}"/>
        <path d="M-40 1010 Q 60 935 220 958 Q 300 972 330 1010 Z" fill="${c2}"/>
        <path d="M-40 1010 Q 60 965 210 985 Q 270 995 300 1010 Z" fill="${c1}"/>
        <path d="M-40 1010 Q 60 900 230 930 Q 320 950 360 1010 Z" fill="url(#${U}-shade)" filter="url(#${U}-grain)"/>
      </g>`;
    }

    // voile de nuit
    if (sky.k === 'night') out += `<rect x="0" y="${-OFF}" width="${W}" height="${H}" fill="#0b1040" opacity=".18"/>`;
    if (sky.k === 'sunset') out += `<rect x="0" y="${-OFF}" width="${W}" height="${H}" fill="#ff7a3a" opacity=".1"/>`;
    // grain global
    out += `<rect x="0" y="${-OFF}" width="${W}" height="${H}" filter="url(#${U}-noise)" opacity=".16" style="mix-blend-mode:overlay"/>`;

    return { svg: `<defs>${defs}</defs><g transform="translate(0 ${OFF})">${out}</g>`, px: PX };

    // ------------------------------------------------------------ joueur : gouache & sérigraphie éditoriale
    // Formes construites (articulations lisibles, vêtements qui épousent le corps), aplats opaques en deux tons,
    // bords légèrement découpés à la main, grain de papier fin. Debout, de 3/4 vers le texte, ballon à côté.
    function player() {
      // identité fixe du personnage (maillot crème, n°10 et col rouges, cheveux blonds ras) ; seule la pose varie
      const [shirt, num, shorts, socks, boots, stripe] = ['#f4ecdb', '#e2412b', '#f4ecdb', '#e2412b', '#17110d', null];
      const skin = '#5a2c1b', hairC = '#ecc35e', hairStyle = 'buzz', longSleeves = false;
      const acc = num;
      const sh = (c, k) => shadeHex(c, k === undefined ? -0.13 : k);
      const skinD = sh(skin, -0.24), cheek = '#e8403a', INK = '#1a0d08';
      const pt = (p) => `${f(p[0])} ${f(p[1])}`;
      const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const beard = false;

      // ---- membre effilé : capsule organique (rayon de départ, d'arrivée, galbe) + bande d'ombre côté droit
      function limb(a, b, ra, rb, bulge, col, shade, flat) {
        const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
        let nx = -uy, ny = ux;
        if (nx < 0 || (Math.abs(nx) < 0.15 && ny < 0)) { nx = -nx; ny = -ny; } // n pointe vers l'ombre (droite / bas)
        const m = lerp(a, b, 0.42), rm = (ra + rb) / 2 + (bulge || 0);
        const off = (p, r, s) => [p[0] + nx * r * s, p[1] + ny * r * s];
        const ctrl = (s, k) => { const A = off(a, ra * k, s), B = off(b, rb * k, s), M = off(m, rm * k, s); return [2 * M[0] - (A[0] + B[0]) / 2, 2 * M[1] - (A[1] + B[1]) / 2]; };
        const A1 = off(a, ra, 1), B1 = off(b, rb, 1), A2 = off(a, ra, -1), B2 = off(b, rb, -1), K = 1.33;
        const d = `M${pt(A1)} Q${pt(ctrl(1, 1))} ${pt(B1)} ` + (flat ? `L${pt(B2)}` : `C${pt([B1[0] + ux * rb * K, B1[1] + uy * rb * K])} ${pt([B2[0] + ux * rb * K, B2[1] + uy * rb * K])} ${pt(B2)}`)
          + ` Q${pt(ctrl(-1, 1))} ${pt(A2)} C${pt([A2[0] - ux * ra * K, A2[1] - uy * ra * K])} ${pt([A1[0] - ux * ra * K, A1[1] - uy * ra * K])} ${pt(A1)} Z`;
        const s = `M${pt(A1)} Q${pt(ctrl(1, 1))} ${pt(B1)} L${pt(off(b, rb * 0.15, 1))} Q${pt(ctrl(1, 0.15))} ${pt(off(a, ra * 0.15, 1))} Z`;
        return `<path d="${d}" fill="${col}"/>` + (shade === false ? '' : `<path d="${s}" fill="${sh(col)}"/>`);
      }

      const band = (a, b, r, col) => {
        const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * r, ny = dx / L * r;
        return `<path d="M${pt([a[0] + nx, a[1] + ny])} L${pt([b[0] + nx, b[1] + ny])} L${pt([b[0] - nx, b[1] - ny])} L${pt([a[0] - nx, a[1] - ny])} Z" fill="${col}"/>`;
      };

      // ---- squelette (pieds au sol = y 0)
      const SH = [[-80, -488], [76, -486]];
      const ARMS = {
        relax: [[[-92, -396], [-98, -312]], [[90, -396], [96, -312]]],
        hips: [[[-136, -412], [-80, -340]], [[132, -412], [76, -340]]],
        raise: [[[-92, -396], [-98, -312]], [[126, -570], [138, -662]]],
      }[pose] || null;
      const arms = ARMS || [[[-92, -396], [-98, -312]], [[90, -396], [96, -312]]];
      const LEGS = [[[-34, -300], [-40, -168], [-42, -46]], [[30, -300], [38, -168], [44, -46]]];
      const [hx, hy] = [-6, -592];

      // ---- jambes : cuisse, genou, mollet galbé, chaussette qui suit la jambe, revers
      const leg = ([hip, knee, ankle]) => {
        const sTop = lerp(knee, ankle, 0.2), bEnd = lerp(knee, ankle, 0.3);
        return limb(hip, knee, 36, 25, 3, skin)
          + limb(knee, ankle, 24, 15, 7, skin)
          + `<path d="M${f(knee[0] - 14)} ${f(knee[1] + 2)} Q${f(knee[0] - 2)} ${f(knee[1] - 10)} ${f(knee[0] + 12)} ${f(knee[1] + 2)}" fill="none" stroke="${skinD}" stroke-width="4.5" stroke-linecap="round"/>`
          + limb(sTop, ankle, 26, 17, 7, socks, true)
          + band(lerp(sTop, bEnd, 0.35), bEnd, 27, sh(socks, -0.28));
      };
      // crampon de profil (pointe vers la gauche) : tige, semelle, bande, lacets, crampons
      const boot = (x) => {
        const B = boots, Bd = sh(boots, -0.35), Ba = acc === boots ? '#fdf6ec' : acc;
        return `<g transform="translate(${x} 0) scale(.8 .85)">
          <path d="M24 -50 Q34 -26 28 -8 L-58 -6 Q-80 -6 -78 -20 Q-74 -34 -42 -40 Q-14 -46 -6 -56 Q8 -62 24 -50 Z" fill="${B}"/>
          <path d="M28 -8 L-58 -6 Q-80 -6 -78 -18 Q-60 -14 -30 -16 L28 -20 Z" fill="${Bd}"/>
          <path d="M-62 -6 L30 -8 L30 0 L-62 0 Q-70 0 -70 -4 Z" fill="${INK}"/>
          <path d="M-46 0 l6 8 l6 -8 M-6 0 l6 8 l6 -8 M16 0 l6 8 l6 -8" fill="${INK}"/>
          <path d="M-36 -24 Q-6 -42 20 -30" fill="none" stroke="${Ba}" stroke-width="7" stroke-linecap="round"/>
          <path d="M-38 -40 l10 -4 M-28 -45 l10 -5" stroke="#fdf6ec" stroke-width="4" stroke-linecap="round" opacity=".85"/>
        </g>`;
      };
      // ---- bras : épaule, coude, poignet ; manche qui enveloppe le haut du bras ; main avec pouce
      const arm = (side, [el, wr]) => {
        const s0 = SH[side], d = [wr[0] - el[0], wr[1] - el[1]], L = Math.hypot(d[0], d[1]), u = [d[0] / L, d[1] / L];
        const hc = [wr[0] + u[0] * 20, wr[1] + u[1] * 20], ang = Math.atan2(u[1], u[0]) * 180 / Math.PI - 90;
        const fist = pose === 'raise' && side === 1;
        const hand = fist
          ? `<circle cx="${f(hc[0])}" cy="${f(hc[1])}" r="22" fill="${skin}"/><path d="M${f(hc[0] - 14)} ${f(hc[1] - 6)} h22 M${f(hc[0] - 14)} ${f(hc[1] + 4)} h22" stroke="${skinD}" stroke-width="4" stroke-linecap="round"/>`
          : `<g transform="translate(${f(hc[0])} ${f(hc[1])}) rotate(${f(ang)})"><ellipse rx="16" ry="23" fill="${skin}"/><path d="M4 -22 Q16 -10 12 12 L16 4 Q20 -14 4 -22 Z" fill="${skinD}"/><ellipse cx="${side ? -14 : 14}" cy="-8" rx="7" ry="13" transform="rotate(${side ? 25 : -25} ${side ? -14 : 14} -8)" fill="${skin}"/></g>`;
        const cuff = lerp(s0, el, 0.62);
        return limb(s0, el, 22, 17, 3, skin) + limb(el, wr, 18, 13, 3, skin)
          + `<circle cx="${f(el[0])}" cy="${f(el[1])}" r="7" fill="${skinD}" opacity=".3"/>` + hand
          + (longSleeves
            ? limb(s0, el, 30, 23, 2, shirt) + limb(el, lerp(el, wr, 0.92), 23, 19, 1, shirt) + limb(lerp(el, wr, 0.84), lerp(el, wr, 0.96), 20, 20, 0, acc, false)
            : limb(lerp(s0, el, 0.08), cuff, 29, 27, 3, shirt, true, true) + band(lerp(s0, el, 0.54), cuff, 27, acc));
      };

      // ---- tête & visage
      const head = `M${hx - 48} ${hy - 10} Q${hx - 52} ${hy - 64} ${hx - 2} ${hy - 68} Q${hx + 48} ${hy - 66} ${hx + 50} ${hy - 14} L${hx + 46} ${hy + 26} Q${hx + 40} ${hy + 56} ${hx + 14} ${hy + 70} L${hx - 12} ${hy + 76} Q${hx - 34} ${hy + 72} ${hx - 44} ${hy + 46} Q${hx - 52} ${hy + 24} ${hx - 48} ${hy - 10} Z`;
      const faceShade = `M${hx + 22} ${hy - 50} Q${hx + 48} ${hy - 40} ${hx + 50} ${hy - 12} L${hx + 46} ${hy + 30} Q${hx + 38} ${hy + 64} ${hx + 4} ${hy + 72} Q${hx + 30} ${hy + 40} ${hx + 30} ${hy} Q${hx + 30} ${hy - 30} ${hx + 22} ${hy - 50} Z`;
      const cap = `M${hx - 54} ${hy - 10} Q${hx - 58} ${hy - 70} ${hx - 2} ${hy - 72} Q${hx + 52} ${hy - 70} ${hx + 52} ${hy - 12} Q${hx + 10} ${hy - 40} ${hx - 54} ${hy - 10} Z`;
      const short = `M${hx - 56} ${hy - 4} Q${hx - 62} ${hy - 76} ${hx - 2} ${hy - 80} Q${hx + 56} ${hy - 78} ${hx + 54} ${hy - 6} L${hx + 44} ${hy - 30} Q${hx + 10} ${hy - 44} ${hx - 44} ${hy - 30} Z`;
      const HAIR = {
        flat: `<path d="M${hx - 56} ${hy - 6} L${hx - 56} ${hy - 92} L${hx + 54} ${hy - 96} L${hx + 54} ${hy - 8} L${hx + 44} ${hy - 32} Q${hx + 10} ${hy - 44} ${hx - 44} ${hy - 32} Z" fill="${hairC}"/>`,
        buzz: `<path d="${cap}" fill="${hairC}"/>`,
        tail: `<path d="${short}" fill="${hairC}"/>`,
        curls: `<path d="${cap}" fill="${hairC}"/>${[-46, -24, -2, 20, 42].map((dx, i) => `<circle cx="${hx + dx}" cy="${hy - 66 - (i % 2) * 10 + Math.abs(dx) * 0.3}" r="${22 - (i % 2) * 3}" fill="${hairC}"/>`).join('')}`,
        bun: `<path d="${cap}" fill="${hairC}"/><circle cx="${hx + 6}" cy="${hy - 86}" r="26" fill="${hairC}"/>`,
        afro: `<path d="${short}" fill="${hairC}"/>`,
      };
      const afroBack = hairStyle === 'afro' ? `<circle cx="${hx}" cy="${hy - 40}" r="88" fill="${hairC}"/>` : '';
      const face = `
        <path d="M${hx - 50} ${hy - 20} Q${hx - 40} ${hy - 26} ${hx - 28} ${hy - 18}" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
        <path d="M${hx - 4} ${hy - 18} Q${hx + 10} ${hy - 28} ${hx + 22} ${hy - 22}" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
        <ellipse cx="${hx - 37}" cy="${hy}" rx="7" ry="5" fill="${INK}"/><ellipse cx="${hx + 7}" cy="${hy}" rx="7" ry="5" fill="${INK}"/>
        <path d="M${hx - 14} ${hy + 2} Q${hx - 28} ${hy + 22} ${hx - 22} ${hy + 30} Q${hx - 14} ${hy + 33} ${hx - 8} ${hy + 28}" fill="${skinD}"/>
        <ellipse cx="${hx - 44}" cy="${hy + 27}" rx="13" ry="10" fill="${cheek}" opacity=".8"/><ellipse cx="${hx + 18}" cy="${hy + 25}" rx="13" ry="10" fill="${cheek}" opacity=".8"/>
        ${pose === 'raise'
          ? `<path d="M${hx - 34} ${hy + 44} Q${hx - 12} ${hy + 38} ${hx + 8} ${hy + 44} Q${hx - 12} ${hy + 72} ${hx - 34} ${hy + 44} Z" fill="#5a1410"/><path d="M${hx - 26} ${hy + 44} Q${hx - 12} ${hy + 41} ${hx + 2} ${hy + 44} L${hx - 2} ${hy + 49} L${hx - 24} ${hy + 49} Z" fill="#fdf6ec"/>`
          : `<path d="M${hx - 32} ${hy + 47} Q${hx - 16} ${hy + 56} ${hx - 2} ${hy + 45}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`}
        ${beard ? `<path d="M${hx - 46} ${hy + 44} Q${hx - 20} ${hy + 64} ${hx + 6} ${hy + 60} Q${hx + 30} ${hy + 56} ${hx + 42} ${hy + 36} L${hx + 40} ${hy + 50} Q${hx + 30} ${hy + 72} ${hx + 2} ${hy + 76} Q${hx - 30} ${hy + 78} ${hx - 46} ${hy + 52} Z" fill="${hairC}" opacity=".9"/>` : ''}`;

      // ---- maillot : épaules, encolure en V, buste qui s'affine à la taille, ourlet arrondi, plis
      const torso = `M-22 -522 Q-52 -518 -80 -508 Q-100 -500 -98 -478 L-86 -464 Q-72 -400 -64 -346 Q-62 -326 -68 -310 Q0 -298 66 -310 Q60 -326 62 -346 Q68 -400 82 -464 L94 -478 Q96 -500 76 -508 Q48 -518 20 -522 L0 -478 Z`;
      const torsoShade = `M46 -514 Q66 -510 80 -504 Q96 -496 94 -478 L82 -464 Q68 -400 62 -346 Q60 -326 66 -310 Q52 -305 40 -303 Q50 -380 50 -460 Q50 -492 46 -514 Z`;
      const folds = `<path d="M-70 -458 Q-46 -444 -36 -420 Q-52 -438 -72 -446 Z M66 -456 Q44 -444 34 -420 Q48 -440 68 -444 Z M-56 -318 Q-30 -334 -10 -322 Q-34 -326 -54 -312 Z M14 -320 Q34 -334 54 -320 Q34 -326 16 -316 Z" fill="${sh(shirt)}"/>`;
      const stripes = stripe ? `<clipPath id="${U}-torso"><path d="${torso}"/></clipPath><g clip-path="url(#${U}-torso)">${[-72, -36, 0, 36, 72].map((x) => `<path d="M${x - 9} -530 L${x + 9} -530 L${x + 7} -290 L${x - 7} -290 Z" fill="${stripe}"/>`).join('')}<path d="${torsoShade}" fill="#000" opacity=".14"/></g>` : '';

      // ---- short : ceinture, hanches, deux jambes séparées, ourlets, plis d'entrejambe
      const shortsD = `M-70 -330 L70 -330 Q82 -284 94 -226 Q56 -212 8 -222 L2 -262 L-4 -262 L-10 -222 Q-56 -212 -94 -226 Q-82 -284 -70 -330 Z`;
      const shortsShade = `M44 -330 L70 -330 Q82 -284 94 -226 Q78 -220 62 -218 Q62 -280 44 -330 Z M2 -262 L8 -222 Q20 -219 30 -219 Q20 -246 2 -262 Z M-4 -262 L-10 -222 Q-20 -220 -26 -220 Q-16 -246 -4 -262 Z`;
      const shadowC = 'rgba(8, 30, 14, .45)';

      // ---- ballon posé à côté du joueur (côté texte), deux tons
      const ball = `<ellipse cx="-168" cy="4" rx="52" ry="9" fill="${shadowC}"/>
        <g transform="translate(-172 -44)"><circle r="44" fill="#fdf6ec"/><path d="M14 -42 A44 44 0 0 1 14 42 Q34 0 14 -42 Z" fill="#d9cfbd"/>
        <path d="M-2 -16 L16 -4 L10 18 L-12 18 L-20 -4 Z M-30 -30 Q-20 -40 -6 -42 L-6 -30 L-22 -22 Z M30 -28 Q40 -14 42 0 L30 2 L24 -16 Z M-42 6 Q-38 26 -26 36 L-22 24 L-32 8 Z M8 40 Q24 36 34 26 L22 20 L10 28 Z" fill="${INK}"/></g>`;

      return `<g transform="translate(${PX} 930) scale(${S})">
        <defs><filter id="${U}-gouache" x="-12%" y="-8%" width="124%" height="116%">
          <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="${day % 97}" result="w"/>
          <feDisplacementMap in="SourceGraphic" in2="w" scale="5" xChannelSelector="R" yChannelSelector="G" result="d"/>
          <feTurbulence type="fractalNoise" baseFrequency="1.9" numOctaves="1" seed="${day % 53}" result="g"/>
          <feColorMatrix in="g" type="matrix" values="0 0 0 0 .1  0 0 0 0 .05  0 0 0 0 .03  .55 0 0 0 -.2" result="ga"/>
          <feComposite in="ga" in2="d" operator="in" result="gi"/>
          <feMerge><feMergeNode in="d"/><feMergeNode in="gi"/></feMerge>
        </filter></defs>
        <g filter="url(#${U}-gouache)">
          <ellipse cx="0" cy="4" rx="124" ry="14" fill="${shadowC}"/>
          ${ball}
          ${afroBack}
          ${leg(LEGS[1])}${boot(LEGS[1][2][0])}
          ${leg(LEGS[0])}${boot(LEGS[0][2][0])}
          <path d="${shortsD}" fill="${shorts}"/><path d="${shortsShade}" fill="${sh(shorts)}"/>
          <path d="M-92 -232 Q-54 -218 -10 -228 M8 -228 Q54 -218 92 -232" fill="none" stroke="${sh(shorts, -0.3)}" stroke-width="5" stroke-linecap="round" opacity=".7"/>
          <text x="50" y="-244" text-anchor="middle" font-family="Archivo, sans-serif" font-weight="900" font-stretch="80%" font-size="32" fill="${shorts === acc ? INK : acc}">10</text>
          <path d="M-19 -552 L19 -552 L24 -470 L-24 -470 Z" fill="${skin}"/><path d="M-19 -552 L19 -552 L20 -532 Q0 -522 -20 -532 Z" fill="${skinD}"/>
          <path d="${torso}" fill="${shirt}"/>${stripes}
          <path d="${torsoShade}" fill="${sh(shirt)}" opacity="${stripe ? 0 : 1}"/>${folds}
          <path d="M-22 -522 L0 -478 L20 -522" fill="none" stroke="${acc}" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/>
          <path d="M-22 -522 Q0 -530 20 -522" fill="none" stroke="${acc}" stroke-width="7" stroke-linecap="round"/>
          <text x="4" y="-386" text-anchor="middle" font-family="Archivo, sans-serif" font-weight="900" font-stretch="80%" font-size="64" fill="${acc}">10</text>
          <path d="M-54 -466 l20 0 l0 15 q-10 11 -20 0 z" fill="${acc}"/><path d="M-50 -462 l12 0 l0 9 q-6 6 -12 0 z" fill="${shirt}"/>
          ${arm(0, arms[0])}${arm(1, arms[1])}
          <g transform="translate(${hx} ${hy + 70}) scale(.86) translate(${-hx} ${-(hy + 70)})">
          <ellipse cx="${hx + 48}" cy="${hy + 4}" rx="11" ry="18" fill="${skin}"/><ellipse cx="${hx + 49}" cy="${hy + 6}" rx="5" ry="10" fill="${skinD}"/>
          <path d="${head}" fill="${skin}"/><path d="${faceShade}" fill="${skinD}" opacity=".55"/>
          ${HAIR[hairStyle] || HAIR.buzz}
          ${face}
          </g>
        </g>
      </g>`;
    }
  }

  function shadeHex(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const m = (c) => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k)));
    return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => m(c).toString(16).padStart(2, '0')).join('');
  }

  // --------------------------------------------------------------------------- montage
  const dayIndex = () => Math.floor(Date.now() / 86400000);
  let current = null;
  function render(host, night) {
    const day = dayIndex(), key = day + (night ? 'n' : 'd');
    if (current && current.key === key && host.firstChild) return fit(host);
    const { svg, px } = build(day, !!night);
    host.innerHTML = `<svg class="scene-svg" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration du jour">${svg}</svg>`;
    current = { key, px };
    fit(host);
  }
  // cadrage : paysage = bas de la scène ; portrait = toute la hauteur, centré sur le joueur
  function fit(host) {
    const el = host.querySelector('svg'); if (!el || !current) return;
    const a = (host.clientWidth || innerWidth) / (host.clientHeight || innerHeight);
    if (a >= 1.15) { el.setAttribute('viewBox', `0 ${OFF} ${W} 1000`); return; }
    const vh = Math.min(H, W / a), vw = vh * a;
    const x0 = Math.max(0, Math.min(W - vw, current.px - vw * 0.5));
    el.setAttribute('viewBox', `${f2(x0)} ${f2(H - vh)} ${f2(vw)} ${f2(vh)}`);
  }
  const f2 = (n) => Math.round(n * 10) / 10;
  window.Scene = { render, fit, dayIndex };
})();
