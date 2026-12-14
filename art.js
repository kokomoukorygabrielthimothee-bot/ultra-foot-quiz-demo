/* Ultra Foot Quiz : illustrations vectorielles (style affiche : aplats, contour brun, éclats).
   Logo, icônes de navigation foot, ballon, étoiles, écussons, gazon. Tout est dessiné par code. */
(function () {
  const C = { ink: '#3b0d07', blue: '#3a3aff', lime: '#d4f43c', cream: '#fffbe3', red: '#ff3b1f', brick: '#c8461b', grass: '#5fae3a', grass2: '#6fc046', gold: '#ffc93c', sky: '#8fb6ff' };
  const DISPLAY = "font-family:'Archivo',sans-serif;font-weight:900;font-stretch:125%";
  const COND = "font-family:'Archivo',sans-serif;font-weight:900;font-stretch:62%";
  let uid = 0;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const svg = (vb, inner, cls, label) => `<svg class="art ${cls || ''}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}>${inner}</svg>`;

  // étoile à 4 branches
  function sparklePath(cx, cy, r) {
    const k = r * 0.16;
    return `M${cx} ${cy - r} C${cx + k} ${cy - k} ${cx + k} ${cy - k} ${cx + r} ${cy} C${cx + k} ${cy + k} ${cx + k} ${cy + k} ${cx} ${cy + r} C${cx - k} ${cy + k} ${cx - k} ${cy + k} ${cx - r} ${cy} C${cx - k} ${cy - k} ${cx - k} ${cy - k} ${cx} ${cy - r}Z`;
  }
  function sparkle(cx, cy, r, fill, sw) { return `<path d="${sparklePath(cx, cy, r)}" fill="${fill || C.lime}" stroke="${C.ink}" stroke-width="${sw || 2.5}" stroke-linejoin="round"/>`; }

  // ballon de foot (cx, cy, r) avec reflet
  function ballShape(cx, cy, r, sw) {
    sw = sw || r * 0.09;
    const p = (a, rr) => [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
    const pent = [0, 1, 2, 3, 4].map((i) => p(-Math.PI / 2 + i * 2 * Math.PI / 5, r * 0.36));
    const out = [0, 1, 2, 3, 4].map((i) => p(-Math.PI / 2 + i * 2 * Math.PI / 5, r * 0.98));
    const outer = [0, 1, 2, 3, 4].map((i) => {
      const a = -Math.PI / 2 + i * 2 * Math.PI / 5;
      const c1 = p(a - 0.32, r * 1.02), c2 = p(a + 0.32, r * 1.02), m = p(a, r * 0.8);
      return `<path d="M${c1} L${m} L${c2}Z" fill="${C.ink}"/>`;
    }).join('');
    const id = 'bc' + (uid++);
    return `<g>
      <defs><clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.cream}"/>
      <g clip-path="url(#${id})">${outer}</g>
      ${pent.map((pt, i) => `<line x1="${pt[0]}" y1="${pt[1]}" x2="${out[i][0]}" y2="${out[i][1]}" stroke="${C.ink}" stroke-width="${sw * 0.8}"/>`).join('')}
      <polygon points="${pent.map((x) => x.join(',')).join(' ')}" fill="${C.ink}"/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.ink}" stroke-width="${sw}"/>
      <path d="M${cx - r * 0.62} ${cy - r * 0.2} A${r * 0.66} ${r * 0.66} 0 0 1 ${cx - r * 0.2} ${cy - r * 0.62}" fill="none" stroke="#fff" stroke-width="${sw * 0.9}" stroke-linecap="round"/>
    </g>`;
  }
  const ball = (cls) => svg('0 0 100 100', ballShape(50, 50, 44, 5), cls);

  // ---------------------------------------------------------------- logo "ULTRA FOOT QUIZ"
  // écharpe de supporters (référence aux ultras) + FOOT avec deux ballons + QUIZ en condensé
  function scarf(x, y, w, h) {
    const n = 9, sw = w / n;
    let stripes = '';
    for (let i = 0; i < n; i++) stripes += `<rect x="${x + i * sw}" y="${y}" width="${sw + 0.5}" height="${h}" fill="${i % 2 ? C.lime : C.blue}"/>`;
    let fr = '';
    for (let i = 0; i < 6; i++) { fr += `<line x1="${x - 4}" y1="${y + 8 + i * (h - 16) / 5}" x2="${x - 26}" y2="${y + 8 + i * (h - 16) / 5 + 4}" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>`; fr += `<line x1="${x + w + 4}" y1="${y + 8 + i * (h - 16) / 5}" x2="${x + w + 26}" y2="${y + 8 + i * (h - 16) / 5 - 4}" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>`; }
    const id = 'sc' + (uid++);
    return `<g>${fr}<defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/></clipPath></defs><g clip-path="url(#${id})">${stripes}</g>
      <rect x="${x + w * 0.22}" y="${y}" width="${w * 0.56}" height="${h}" fill="${C.cream}"/>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="none" stroke="${C.ink}" stroke-width="5"/>
      <text x="${x + w / 2}" y="${y + h * 0.78}" text-anchor="middle" textLength="${w * 0.48}" lengthAdjust="spacingAndGlyphs" style="${COND}" font-size="${h * 0.86}" fill="${C.red}" stroke="${C.ink}" stroke-width="3" paint-order="stroke">ULTRA</text></g>`;
  }
  function logo(opts) {
    opts = opts || {};
    const big = (txt, x, y, w, size) => `<text x="${x}" y="${y}" textLength="${w}" lengthAdjust="spacingAndGlyphs" style="${DISPLAY}" font-size="${size}" fill="${C.lime}" stroke="${C.ink}" stroke-width="7" paint-order="stroke" stroke-linejoin="round">${txt}</text>`;
    const inner = `
      <g class="lg-scarf">${scarf(130, 10, 340, 62)}</g>
      <g class="lg-foot">
        <g transform="translate(6 8)" opacity="1">${big('F', 18, 250, 118, 210).replace(C.lime, C.ink).replace('stroke-width="7"', 'stroke-width="0"')}${big('T', 466, 250, 122, 210).replace(C.lime, C.ink).replace('stroke-width="7"', 'stroke-width="0"')}
          <circle cx="216" cy="178" r="74" fill="${C.ink}"/><circle cx="374" cy="178" r="74" fill="${C.ink}"/></g>
        ${big('F', 18, 250, 118, 210)}${big('T', 466, 250, 122, 210)}
        <g class="lg-ball lg-b1">${ballShape(216, 178, 74, 7)}</g><g class="lg-ball lg-b2">${ballShape(374, 178, 74, 7)}</g>
      </g>
      <g class="lg-quiz">
        <rect x="150" y="270" width="300" height="104" rx="14" fill="${C.blue}" stroke="${C.ink}" stroke-width="6" transform="rotate(-3 300 322)"/>
        <text x="300" y="356" text-anchor="middle" textLength="250" lengthAdjust="spacingAndGlyphs" style="${COND}" font-size="104" fill="${C.cream}" stroke="${C.ink}" stroke-width="5" paint-order="stroke" transform="rotate(-3 300 322)">QUIZ ?</text>
      </g>
      <g class="lg-sparks">${sparkle(560, 60, 30, C.lime)}${sparkle(42, 92, 22, C.cream)}${sparkle(520, 330, 20, C.cream)}${sparkle(90, 330, 28, C.lime)}</g>`;
    return svg('0 0 600 390', inner, 'logo ' + (opts.cls || ''), 'Ultra Foot Quiz');
  }
  // écusson compact (favicon, petit logo)
  function crest(cls) {
    return svg('0 0 120 140', `
      <path d="M10 12 H110 V70 C110 104 84 124 60 134 C36 124 10 104 10 70Z" fill="${C.blue}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M10 12 H110 V40 H10Z" fill="${C.lime}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>
      <text x="60" y="34" text-anchor="middle" textLength="80" lengthAdjust="spacingAndGlyphs" style="${COND}" font-size="26" fill="${C.ink}">ULTRA</text>
      ${ballShape(60, 84, 30, 4)}
      ${sparkle(98, 112, 9, C.cream, 2)}`, 'crest ' + (cls || ''), 'Ultra Foot Quiz');
  }

  // ---------------------------------------------------------------- icônes de navigation (références foot)
  const ICON = {
    // Jouer : le ballon posé sur le point de coup d'envoi
    play: () => svg('0 0 100 100', `<ellipse cx="50" cy="88" rx="32" ry="7" fill="${C.ink}" opacity=".25"/>${ballShape(50, 48, 36, 5)}`),
    // Classement : tableau d'affichage du stade
    board: () => svg('0 0 100 100', `<rect x="30" y="70" width="8" height="22" fill="${C.cream}" stroke="${C.ink}" stroke-width="4"/><rect x="62" y="70" width="8" height="22" fill="${C.cream}" stroke="${C.ink}" stroke-width="4"/>
      <rect x="8" y="16" width="84" height="58" rx="8" fill="${C.blue}" stroke="${C.ink}" stroke-width="5"/>
      <rect x="17" y="27" width="28" height="36" rx="4" fill="${C.ink}"/><rect x="55" y="27" width="28" height="36" rx="4" fill="${C.ink}"/>
      <text x="31" y="56" text-anchor="middle" style="${COND}" font-size="32" fill="${C.lime}">3</text><text x="69" y="56" text-anchor="middle" style="${COND}" font-size="32" fill="${C.lime}">1</text>
      <circle cx="50" cy="38" r="2.6" fill="${C.cream}"/><circle cx="50" cy="50" r="2.6" fill="${C.cream}"/>
      <path d="M16 22 h20" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`),
    // Succès : la coupe
    badges: () => svg('0 0 100 100', `<path d="M28 18 H72 V40 C72 56 62 64 50 64 C38 64 28 56 28 40Z" fill="${C.gold}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M28 26 H16 C14 44 24 50 32 50 M72 26 H84 C86 44 76 50 68 50" fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/>
      <path d="M44 64 H56 V76 H44Z" fill="${C.gold}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/>
      <rect x="30" y="76" width="40" height="14" rx="3" fill="${C.blue}" stroke="${C.ink}" stroke-width="5"/>
      <path d="M36 26 C36 40 40 48 44 52" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
      ${sparkle(78, 12, 9, C.lime, 2)}`),
    // Paramètres : le sifflet de l'arbitre
    settings: () => svg('0 0 100 100', `<path d="M70 30 C78 18 88 22 90 12" fill="none" stroke="${C.red}" stroke-width="5" stroke-linecap="round"/>
      <path d="M40 34 H82 V52 H62 A26 26 0 1 1 40 34Z" fill="${C.cream}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/>
      <circle cx="40" cy="60" r="10" fill="${C.ink}"/><rect x="64" y="36" width="14" height="6" rx="2" fill="${C.blue}"/>
      <path d="M24 50 A18 18 0 0 1 36 40" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
      <path d="M8 26 l8 6 M12 16 l6 10" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>`),
    whistle: () => ICON.settings(),
    user: () => svg('0 0 100 100', `<path d="M22 92 C22 70 34 60 50 60 C66 60 78 70 78 92Z" fill="${C.blue}" stroke="${C.ink}" stroke-width="5"/><text x="50" y="88" text-anchor="middle" style="${COND}" font-size="22" fill="${C.cream}">10</text><circle cx="50" cy="36" r="18" fill="${C.brick}" stroke="${C.ink}" stroke-width="5"/>`),
  };

  // écusson de succès
  function badgeCrest(icon, color, locked) {
    const fill = locked ? '#e8e2cf' : color;
    return svg('0 0 120 140', `
      <path d="M12 16 Q60 2 108 16 V72 C108 104 84 124 60 134 C36 124 12 104 12 72Z" fill="${fill}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M24 26 Q60 16 96 26 V70 C96 94 80 110 60 118 C40 110 24 94 24 70Z" fill="${locked ? '#f4efdc' : C.cream}" stroke="${C.ink}" stroke-width="3"/>
      ${locked ? '' : `<path d="M30 34 Q46 28 58 28" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>${sparkle(104, 18, 11, C.lime, 2.5)}`}
      <text x="60" y="84" text-anchor="middle" font-size="40" ${locked ? 'opacity=".35" style="filter:grayscale(1)"' : ''}>${icon}</text>`, 'crest-badge');
  }

  // ---------------------------------------------------------------- gazon (motif de fond)
  function grassTile(dark) {
    const g1 = dark ? '#1f4a2a' : C.grass, g2 = dark ? '#245431' : C.grass2, blade = dark ? '#173a20' : '#3f8a2a', hi = dark ? '#2f6a3c' : '#9be06a';
    const tuft = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0 C2 -10 3 -16 1 -22 C5 -15 6 -8 6 0 C8 -8 11 -14 16 -18 C12 -10 11 -5 11 0Z" fill="${blade}" stroke="${C.ink}" stroke-width="1.6" stroke-linejoin="round" opacity=".9"/>`;
    const dots = (x, y) => `<circle cx="${x}" cy="${y}" r="1.6" fill="${hi}"/>`;
    const inner = `<rect width="240" height="120" fill="${g1}"/><rect y="120" width="240" height="120" fill="${g2}"/>
      ${tuft(30, 70, 1)}${tuft(150, 40, 0.8)}${tuft(200, 100, 1.1)}${tuft(80, 190, 0.9)}${tuft(180, 210, 1)}${tuft(20, 160, 0.7)}${tuft(120, 140, 0.8)}
      ${dots(60, 30)}${dots(110, 90)}${dots(220, 60)}${dots(40, 220)}${dots(140, 200)}${dots(210, 160)}${dots(90, 130)}`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">${inner}</svg>`);
  }
  function pitchLines() {
    return svg('0 0 1000 1400', `<g fill="none" stroke="rgba(255,251,227,.55)" stroke-width="6">
      <rect x="40" y="40" width="920" height="1320"/><line x1="40" y1="700" x2="960" y2="700"/><circle cx="500" cy="700" r="150"/>
      <rect x="260" y="40" width="480" height="220"/><rect x="380" y="40" width="240" height="80"/><path d="M400 260 A110 110 0 0 0 600 260"/>
      <rect x="260" y="1140" width="480" height="220"/><rect x="380" y="1280" width="240" height="80"/><path d="M400 1140 A110 110 0 0 1 600 1140"/></g>
      <circle cx="500" cy="700" r="8" fill="rgba(255,251,227,.6)"/>`, 'pitch-lines');
  }

  // grand titre façon affiche : MOT + suffixe condensé
  function posterTitle(word, suffix) {
    return `<h1 class="poster-title"><span class="pt-word">${esc(word)}</span>${suffix ? `<span class="pt-suf">${esc(suffix)}</span>` : ''}</h1>`;
  }

  window.Art = { C, ball, ballShape, logo, crest, ICON, sparkle, sparklePath, badgeCrest, grassTile, pitchLines, posterTitle,
    sparkleSVG: (fill) => svg('0 0 100 100', sparkle(50, 50, 46, fill || C.lime, 5), 'spark') };
})();
