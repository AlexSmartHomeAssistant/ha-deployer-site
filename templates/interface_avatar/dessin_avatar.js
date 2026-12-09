/* templates/interface_avatar/dessin_avatar.js
 *
 * Pack Interface / Avatar IA — les 21 avatars DESSINES, plein ecran (scene carree 400 x 400).
 * SOURCE UNIQUE : ressource Lovelace de la carte (televersee par le deploiement), page du site
 * (chargee a la demande), outils de recette (Node, Chromium).
 *
 * JavaScript ES2017 SANS module. UNE seule globale, `AvatarIADessin` (window, ou globalThis
 * sous Node) :
 *   ids                       l'ordre du catalogue (templates/interface_avatar/<id>/)
 *   svg(id, prefixe)          '<svg class="av-svg av-<id>" viewBox="0 0 400 400">...</svg>'
 *   css(id, ancetre)          feuille CSS : regles communes + regles de l'avatar
 *   scene(id, options)        le contenu d'une scene : <style>, le dessin, les 4 videos
 *   monter(hote, cfg)         remplit la scene d'une carte (racine d'ombre de button-card)
 *
 * Regles tenues :
 *  - DETERMINISTE : ni Math.random ni Date. Tout ce qui est « seme » (etoiles, pluie de code,
 *    voyants) l'est par un generateur a graine fixe (mulberry32), graine tiree de l'id : la
 *    meme chaine sort a chaque appel. button-card ne recree un champ que si sa chaine change,
 *    et une scene qui changerait a chaque rendu relancerait ses animations.
 *  - Les id SVG sont prefixes (`prefixe` + id de l'avatar) : deux avatars rendus dans la meme
 *    page ne se marchent pas dessus (lecon du pack Piscine : `url(#eau)` se resolvait sur le
 *    PREMIER bassin de la page).
 *  - Aucun fichier externe, aucun <script>, aucun filtre SVG : les lueurs sont des couches
 *    d'opacite (traits larges translucides, degrades radiaux). Seules polices : celles du
 *    systeme (sans-serif, monospace), pour les rares inscriptions (HAL 9000, WOPR, MU/TH/UR).
 *  - Les ETATS ne changent que des attributs de l'ancetre (data-etat, data-audio) et la
 *    variable --bouche (amplitude reelle de la voix, posee par le pilote) : tout mouvement est
 *    en CSS. Un groupe ANIME ne porte JAMAIS d'attribut transform (le CSS l'ecraserait) : le
 *    placement statique se fait sur un groupe parent.
 *  - Vitesse qui change avec l'etat : on CROISE deux couches (une lente toujours la, une
 *    rapide en fondu), on ne change jamais la duree d'une animation en cours (elle sauterait).
 *  - Les noms d'animation sont prefixes « avc- » (communs) ou « <id>- » (propres a l'avatar) :
 *    deux @keyframes du meme nom dans une racine d'ombre, c'est la DERNIERE qui gagne partout
 *    (piege paye le 29/09/2026).
 */
(function (G) {
  'use strict';

  var VERSION = '2026.12.09b';
  var ORDRE = ['jarvis', 'vision', 'skynet', 'hal_9000', 'c3po', 'baymax', 'glados', 'robocop',
    'agent_smith', 'cortana', 'walle', 'daft_punk', 'ava', 'tars', 'm3gan', 'sonny'];
  var ETATS = ['idle', 'listening', 'processing', 'speaking'];
  /* palette officielle du pack */
  var BL = '#FFFFFF', VE = '#52BE80', JA = '#F8C471', RO = '#EC7063', CY = '#5DADE2', VI = '#BF71B2', GR = '#333333';
  /* le vert phosphore de la pluie de code (Agent Smith) : son serpentin et sa lueur le reprennent */
  var MX = '#00FF41', MX2 = '#03A062';

  /* ------------------------------------------------------------------ outils */
  function f(v) { var r = Math.round(v * 10) / 10; return String(r === 0 ? 0 : r); }
  function pt(x, y) { return f(x) + ' ' + f(y); }
  function stops(a) {
    return a.map(function (s) {
      return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' +
        (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>';
    }).join('');
  }
  function graine(a) {
    return function () {
      a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function at(o) {
    var s = '';
    for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k) && o[k] != null && o[k] !== false) s += ' ' + k + '="' + o[k] + '"';
    return s;
  }
  function el(tag, o, inner) { return '<' + tag + at(o || {}) + (inner == null ? '/>' : '>' + inner + '</' + tag + '>'); }
  function cercle(cx, cy, r, o) { return el('circle', Object.assign({ cx: f(cx), cy: f(cy), r: f(r) }, o || {})); }
  function ellipse(cx, cy, rx, ry, o) { return el('ellipse', Object.assign({ cx: f(cx), cy: f(cy), rx: f(rx), ry: f(ry) }, o || {})); }
  function rect(x, y, w, h, o) { return el('rect', Object.assign({ x: f(x), y: f(y), width: f(w), height: f(h) }, o || {})); }
  function chemin(d, o) { return el('path', Object.assign({ d: d }, o || {})); }
  function ligne(x1, y1, x2, y2, o) { return el('line', Object.assign({ x1: f(x1), y1: f(y1), x2: f(x2), y2: f(y2) }, o || {})); }
  function g(o, inner) { return el('g', o, inner || ''); }
  function texte(x, y, t, o) { return el('text', Object.assign({ x: f(x), y: f(y) }, o || {}), t); }
  /* style d'un groupe anime : origine et parametres en variables CSS */
  function sty(o) {
    var s = [];
    for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) s.push(k + ':' + o[k]);
    return s.join(';');
  }
  function origine(x, y) { return 'transform-origin:' + f(x) + 'px ' + f(y) + 'px'; }
  /* groupe qui tourne sur lui-meme (repere de la vue) */
  function tourne(cx, cy, duree, inner, inverse, cls) {
    return g({ 'class': 'av-rot' + (inverse ? ' av-rot-inv' : '') + (cls ? ' ' + cls : ''),
      style: origine(cx, cy) + ';--d:' + duree + 's' }, inner);
  }
  function arcD(cx, cy, r, a0, a1) {
    var p = Math.PI / 180, x0 = cx + r * Math.cos(a0 * p), y0 = cy + r * Math.sin(a0 * p),
      x1 = cx + r * Math.cos(a1 * p), y1 = cy + r * Math.sin(a1 * p);
    return 'M' + pt(x0, y0) + 'A' + f(r) + ' ' + f(r) + ' 0 ' + (a1 - a0 > 180 ? 1 : 0) + ' 1 ' + pt(x1, y1);
  }
  /* miroir gauche -> droite d'un trace absolu (M L H V C Q Z) autour de x = ax */
  function miroir(d, ax) {
    var out = [], cmd = '', i = 0;
    d.replace(/[MLHVCQZA]|-?\d*\.?\d+/g, function (t) {
      if (/[A-Z]/.test(t)) { cmd = t; i = 0; out.push(t); return t; }
      var v = parseFloat(t);
      if (cmd === 'H' || (cmd !== 'V' && cmd !== 'A' && i % 2 === 0)) v = 2 * ax - v;
      i++; out.push(f(v)); return t;
    });
    return out.join(' ').replace(/ ?([A-Z]) ?/g, '$1');
  }
  function sym(d, ax) { return d + miroir(d, ax == null ? 200 : ax); }
  function points(l) { return l.map(function (p) { return 'M' + pt(p[0], p[1]) + 'h0'; }).join(''); }

  /* le « kit » d'un rendu : prefixe des id, degrades, generateur a graine */
  function kit(id, prefixe) {
    var P = String(prefixe == null ? 'av' : prefixe).replace(/[^A-Za-z0-9_-]/g, '') + '-' + id + '-';
    var k = {
      id: id, P: P, R: graine(hash(id) || 1),
      u: function (n) { return 'url(#' + P + n + ')'; },
      rg: function (n, attrs, a) { return '<radialGradient id="' + P + n + '"' + (attrs || '') + '>' + stops(a) + '</radialGradient>'; },
      lg: function (n, attrs, a) { return '<linearGradient id="' + P + n + '"' + (attrs || '') + '>' + stops(a) + '</linearGradient>'; },
      clip: function (n, inner) { return '<clipPath id="' + P + n + '">' + inner + '</clipPath>'; },
      motif: function (n, w, h, inner) {
        return '<pattern id="' + P + n + '" width="' + w + '" height="' + h + '" patternUnits="userSpaceOnUse">' + inner + '</pattern>';
      }
    };
    return k;
  }

  /* ------------------------------------------------------- briques partagees */
  /* ondes d'ecoute (cercles qui s'ouvrent) */
  function ondes(cx, cy, r, col) {
    var o = '';
    [0, 1, 2].forEach(function (i) {
      o += g({ 'class': 'av-onde av-o' + (i + 1), style: origine(cx, cy) },
        cercle(cx, cy, r + i * 12, { fill: 'none', stroke: col, 'stroke-width': 6, 'stroke-opacity': '.18' }) +
        cercle(cx, cy, r + i * 12, { fill: 'none', stroke: col, 'stroke-width': f(1.8 - i * .4) }));
    });
    return g({ 'class': 'av-ondes' }, o);
  }
  /* champ d'etoiles scintillantes */
  function etoiles(R, n, x, y, w, h, col, rmax) {
    var s = '';
    for (var i = 0; i < n; i++) {
      var d = (2 + R() * 4).toFixed(1), r = .4 + R() * (rmax || 1.3);
      s += cercle(x + R() * w, y + R() * h, r, { fill: col, 'class': 'av-scintille',
        style: '--d:' + d + 's;animation-delay:-' + (R() * 6).toFixed(1) + 's' });
    }
    return s;
  }
  /* particules qui montent lentement */
  function poussieres(R, n, col, rmax, x0, w) {
    var s = '';
    for (var i = 0; i < n; i++) {
      var x = (x0 || 0) + R() * (w || 400), y = 40 + R() * 380, r = .6 + R() * (rmax || 1.6);
      s += cercle(x, y, r, { fill: col, 'fill-opacity': f(.35 + R() * .5), 'class': 'av-monte',
        style: '--d:' + (9 + R() * 12).toFixed(1) + 's;--h:-' + Math.round(60 + R() * 120) + 'px;animation-delay:-' + (R() * 20).toFixed(1) + 's' });
    }
    return s;
  }
  /* sol en perspective : lignes fuyantes + horizontales */
  function solGrille(hy, col, op, ecart, larg) {
    var s = '', i, cx = 200;
    for (i = -9; i <= 9; i++) s += ligne(cx + i * 10, hy, cx + i * (larg || 70), 420, { stroke: col, 'stroke-opacity': op, 'stroke-width': 1 });
    var y = hy + 6, e = ecart || 6;
    for (i = 0; i < 14 && y < 420; i++) { s += ligne(0, y, 400, y, { stroke: col, 'stroke-opacity': op, 'stroke-width': 1 }); e *= 1.32; y += e; }
    return s;
  }
  /* fond plein : degrade radial */
  function fondPlein(k, a) {
    return k.rg('fond', ' cx=".5" cy=".42" r=".75"', a);
  }

  /* --------------------------------------------------------------- registre */
  var DESSINS = {};

  /* =====================================================================
   *  VISAGE PARAMETRE — repris de la « Cyber IA » du 28/09/2026 (dessinee et
   *  validee a l'ecran), en coordonnees d'origine (290 x 196, centre 145) :
   *  forme feminine ou masculine, peau, yeux, bouche, circuits. Les avatars
   *  qui ont un visage (Cortana, Ava, M3GAN, Sonny, Vision, Agent Smith) le
   *  placent dans la scene 400 x 400 par un groupe parent STATIQUE.
   * ===================================================================== */
  var PLACE_VISAGE = 'translate(-17.5 46) scale(1.5)';   /* 145 -> 200, yeux a y = 175 */
  var COU = 'M128 136C129 151 128 162 120 172L118 192L118 240L172 240L172 192L170 172C162 162 161 151 162 136Z';
  var BUSTE = 'M20 196C36 182 76 174 116 171Q145 199 174 171C214 174 254 182 270 196V250H20Z';

  function visage(k, o) {
    o = o || {};
    var u = k.u, M = o.forme === 'm';
    function scl(cx, cy, s) {
      return 'M' + pt(cx - s * 14, cy + 1.5) + 'Q' + pt(cx - s * 1, cy - 12) + ' ' + pt(cx + s * 15, cy - 1) +
        'Q' + pt(cx + s * 1, cy + 9) + ' ' + pt(cx - s * 14, cy + 1.5) + 'Z';
    }
    function trait(d, c, w, op) {
      return '<path d="' + d + '" stroke="' + c + '" stroke-width="' + w + '"' + (op != null ? ' stroke-opacity="' + op + '"' : '') + '/>';
    }
    var forme = M
      ? 'M145 24C174 24 195 43 197 70C199 93 196 114 187 130C177 147 161 157 145 158C129 157 113 147 103 130C94 114 91 93 93 70C95 43 116 24 145 24Z'
      : 'M145 26C171 26 191 43 193 69C195 92 189 113 178 129C168 144 157 154 145 155C133 154 122 144 112 129C101 113 95 92 97 69C99 43 119 26 145 26Z';
    var kO = o.oeilK || 1;
    var trc = o.trait || '#150a0e';
    function oeil(cx, cy, s, clip) {
      var sc = scl(cx, cy, s);
      var dedans = '<g class="av-oeil av-cligne" style="--d:' + (o.cligne || 6.5) + 's">' +
        '<path d="' + sc + '" fill="' + (o.sclere || '#edf3f6') + '"/>' +
        '<g clip-path="url(#' + k.P + clip + ')"><g class="av-iris">' +
        cercle(cx, cy - .6, 6.7, { fill: u('viris'), stroke: o.irisBord || '#0b3350', 'stroke-width': '.6' }) +
        cercle(cx, cy - .6, 6.7, { fill: u('virisf'), 'class': 'av-irisf' }) +
        g({ 'class': 'av-pupille', style: origine(cx, cy - .6) }, cercle(cx, cy - .6, 2.7, { fill: o.pupille || '#03121a' })) +
        cercle(cx - 2.4, cy - 3.1, 1.7, { fill: '#fff' }) +
        cercle(cx + 2.4, cy + 1.5, .8, { fill: '#fff', 'fill-opacity': '.7' }) +
        '</g><path d="' + sc + '" fill="' + u('vpaup') + '"/></g>' +
        '<g fill="none" stroke-linecap="round">' +
        trait('M' + pt(cx - s * 14.5, cy + 1.3) + 'Q' + pt(cx - s * 1, cy - 12.9) + ' ' + pt(cx + s * 15.6, cy - 1.3), trc, M ? 1.5 : 2.2) +
        (o.cils === false ? '' :
          trait('M' + pt(cx + s * 14.2, cy - 1.3) + 'Q' + pt(cx + s * 18, cy - 2) + ' ' + pt(cx + s * 21, cy - 5.8), trc, 1.5) +
          trait('M' + pt(cx + s * 6, cy - 5.6) + 'l' + pt(s * 1.2, -2.6) + 'M' + pt(cx + s * 9.5, cy - 4.4) + 'l' + pt(s * 1.8, -2.4) +
            'M' + pt(cx + s * 12.5, cy - 2.8) + 'l' + pt(s * 2.3, -1.9), trc, .8)) +
        trait('M' + pt(cx - s * 10, cy + 4.2) + 'Q' + pt(cx + s * 3, cy + 7.8) + ' ' + pt(cx + s * 14.5, cy - .4), o.paupiere || '#4a2821', .7, .75) +
        '</g></g>';
      return kO === 1 ? dedans : '<g transform="translate(' + cx + ' ' + cy + ') scale(' + kO + ') translate(' + (-cx) + ' ' + (-cy) + ')">' + dedans + '</g>';
    }
    function sourcil(cx, cy, s) {
      if (M) {
        return 'M' + pt(cx - s * 15, cy - 11.5) + 'Q' + pt(cx, cy - 18.5) + ' ' + pt(cx + s * 18, cy - 13.5) +
          'L' + pt(cx + s * 17.5, cy - 10.5) + 'Q' + pt(cx, cy - 14.5) + ' ' + pt(cx - s * 15, cy - 8.2) + 'Z';
      }
      return 'M' + pt(cx - s * 14, cy - 11) + 'Q' + pt(cx - s * 1, cy - 21.5) + ' ' + pt(cx + s * 17.5, cy - 12.5) +
        'Q' + pt(cx + s * 1, cy - 17.8) + ' ' + pt(cx - s * 14, cy - 9) + 'Z';
    }
    function paupiere(cx, cy, s) {
      return 'M' + pt(cx - s * 12, cy - 6.4) + 'Q' + pt(cx + s * 1, cy - 16) + ' ' + pt(cx + s * 15, cy - 6.4);
    }
    var nez = o.nez || ['#8a4b32', '#f2c6a8', '#763c26', '#95553a', '#57291b', '#f4c7a9'];
    var lv = o.levres || [[[0, '#b3605e'], [1, '#86403f']], [[0, '#d5827d'], [1, '#a14f4e']]];
    var defs =
      k.rg('vpeau', ' cx=".46" cy=".4" r=".64"', o.peau || [[0, '#ecb693'], [.42, '#d49571'], [.78, '#ad6a45'], [1, '#7e4429']]) +
      k.rg('vomb', ' cx=".5" cy=".38" r=".62"', [[.62, o.ombre || '#4d2415', 0], [1, o.ombre || '#3a170b', .6]]) +
      (o.bord ? k.lg('vbord', '', [[0, o.bord, .95], [.22, o.bord, 0], [.78, o.bord, 0], [1, o.bord, .95]]) : '') +
      k.rg('viris', '', o.iris || [[0, '#f2fdff'], [.25, '#9be6ff'], [.6, '#5DADE2'], [.88, '#1d6a98'], [1, '#0c3653']]) +
      k.rg('virisf', '', [[0, '#e8fdff', .9], [.7, o.lueurOeil || '#8fe6ff', .5], [1, o.lueurOeil || CY, 0]]) +
      k.rg('vlueur', '', [[0, '#ffffff', .9], [.3, o.lueurOeil || CY, .6], [1, o.lueurOeil || CY, 0]]) +
      k.rg('vjoue', '', [[0, o.joue || '#e46f7e', .4], [1, o.joue || '#e46f7e', 0]]) +
      k.rg('vfard', '', [[0, o.fard || '#5a2c55', .6], [1, o.fard || '#5a2c55', 0]]) +
      k.rg('vlum', '', [[0, o.lum || '#fbd9c2', .55], [1, o.lum || '#fbd9c2', 0]]) +
      k.lg('vlv1', ' x2="0" y2="1"', lv[0]) + k.lg('vlv2', ' x2="0" y2="1"', lv[1]) +
      k.lg('vpaup', ' x2="0" y2="1"', [[0, o.paupiere || '#3b1d19', .6], [.5, o.paupiere || '#3b1d19', 0]]) +
      k.clip('vcg', '<path d="' + scl(124, 86, -1) + '"/>') +
      k.clip('vcd', '<path d="' + scl(166, 86, 1) + '"/>');
    var levres =
      '<g class="av-v-sy"><path d="M129.5 131.3Q145 130 160.5 131.3Q153 140 145 140.6Q137 140 129.5 131.3Z" fill="' + (o.bouche || '#2a0e13') + '"/>' +
      '<path d="M134 131.3Q145 130.6 156 131.3L155 133.7Q145 134.5 135 133.7Z" fill="' + (o.dents || '#f4eeea') + '"/>' +
      ellipse(145, 138.4, 6, 1.8, { fill: o.langue || '#a3474f' }) + '</g>' +
      '<g class="av-v-y" style="--k:6px"><path d="M128 131.2Q136 132.6 145 132.8Q154 132.6 162 131.2Q157 139.4 145 140.6Q133 139.4 128 131.2Z" fill="' + u('vlv2') + '"/>' +
      '<path d="M139 135.5Q145 134.4 151 135.5" fill="none" stroke="#ffe6de" stroke-opacity=".5" stroke-width="1.1" stroke-linecap="round"/></g>' +
      '<path d="M128 131.2Q133 126.4 138.6 126Q142.6 125.7 145 127.3Q147.4 125.7 151.4 126Q157 126.4 162 131.2Q154 132.5 145 132.7Q136 132.5 128 131.2Z" fill="' + u('vlv1') + '"/>' +
      '<path d="M128.5 131.3Q145 133.3 161.5 131.3" fill="none" stroke="' + (o.ligneLevres || '#561f25') + '" stroke-width=".7" stroke-opacity=".8"/>';
    if (M) levres = '<g transform="translate(145 131) scale(.92 .78) translate(-145 -131)">' + levres + '</g>';
    var yeux = o.sansYeux ? '' :
      (o.lueurOeil ? cercle(124, 85.5, 17, { fill: u('vlueur'), 'class': 'av-lueur' }) + cercle(166, 85.5, 17, { fill: u('vlueur'), 'class': 'av-lueur' }) : '') +
      oeil(124, 86, -1, 'vcg') + oeil(166, 86, 1, 'vcd');
    var s = '<path d="' + forme + '" fill="' + u('vpeau') + '"' + (o.opacite ? ' fill-opacity="' + o.opacite + '"' : '') + '/>' +
      '<path d="' + forme + '" fill="' + u('vomb') + '"/>' +
      ellipse(145, 54, 22, 11, { fill: u('vlum') }) +
      ellipse(112, 97, 9, 5, { fill: u('vlum') }) + ellipse(178, 97, 9, 5, { fill: u('vlum') }) +
      (o.joue === null ? '' : ellipse(117, 109, 14, 9, { fill: u('vjoue') }) + ellipse(173, 109, 14, 9, { fill: u('vjoue') })) +
      (o.fard === null ? '' : ellipse(123, 80, 17, 9, { fill: u('vfard') }) + ellipse(167, 80, 17, 9, { fill: u('vfard') })) +
      (o.sourcil === null ? '' : '<path d="' + sourcil(124, 86, -1) + sourcil(166, 86, 1) + '" fill="' + (o.sourcil || '#3a2117') + '"/>') +
      (o.sansYeux ? '' : '<g fill="none" stroke-linecap="round">' + trait(paupiere(124, 86, -1) + paupiere(166, 86, 1), o.paupiere || '#5a2d22', .9, .5) + '</g>') +
      yeux +
      '<g fill="none" stroke-linecap="round">' +
      trait('M140 91Q137.6 102 137.4 110', nez[0], 1.5, .3) + trait('M150 92Q151.3 102 151.2 108', nez[1], 1, .4) +
      trait('M134.5 111.5Q137 117.6 145 117.9Q153 117.6 155.5 111.5', nez[2], 1, .45) +
      trait('M143 120L143.7 126M147 120L146.3 126', nez[3], .8, .3) + '</g>' +
      ellipse(145, 109.6, 4.4, 3, { fill: nez[5], 'fill-opacity': '.55' }) +
      '<path d="' + sym('M137.5 113.6Q140.6 117 143.5 114.9Q140.6 112.6 137.5 113.6Z', 145) + '" fill="' + nez[4] + '" fill-opacity=".75"/>' +
      levres +
      ellipse(145, 147, 7, 3.4, { fill: o.menton || '#eeb592', 'fill-opacity': '.35' }) +
      (o.bord ? '<path d="' + forme + '" fill="none" stroke="' + u('vbord') + '" stroke-width="1.3"/>' : '');
    return { defs: defs, visage: s, forme: forme };
  }

  /* circuits lumineux du visage (cote gauche, le droit est le miroir autour de 145) */
  function circuitsVisage(col, clair) {
    var k1 = 'M127 97L127 105L121 111L121 127L126 136L126 145L135 152', k2 = 'M116 96L112 100L112 116L106 122',
      k3 = 'M108 91L104 95L104 106', k4 = 'M121 118L115 124L115 133';
    function c(n, d, pts) {
      var dl = sym(d, 145), dp = points(pts) + points(pts.map(function (p) { return [290 - p[0], p[1]]; }));
      return '<g class="av-k av-k' + n + '" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="' + dl + '" stroke="' + col + '" stroke-width="3.4" stroke-opacity=".3"/>' +
        '<path d="' + dp + '" stroke="' + col + '" stroke-width="6.2" stroke-opacity=".3"/>' +
        '<path d="' + dl + '" stroke="' + clair + '" stroke-width="1"/>' +
        '<path d="' + dp + '" stroke="' + clair + '" stroke-width="3"/>' +
        '<path class="av-flux" d="' + dl + '" stroke="#fff" stroke-width="1.5"/></g>';
    }
    return c(3, k3, [[104, 106]]) + c(2, k2, [[106, 122], [116, 96]]) + c(1, k1, [[135, 152], [127, 97]]) + c(4, k4, [[115, 133]]);
  }
  function cssCircuits(S) {
    return [
      '.av-k{animation:avk-circ 4.5s ease-in-out infinite}',
      '@keyframes avk-circ{0%,100%{opacity:.62}50%{opacity:.95}}',
      S.PR + '.av-k{animation:avk-seq 1.3s linear infinite}',
      S.PR + '.av-k2{animation-delay:.18s}', S.PR + '.av-k1{animation-delay:.36s}', S.PR + '.av-k4{animation-delay:.54s}',
      '@keyframes avk-seq{0%,55%,100%{opacity:.3}18%{opacity:1}}',
      S.AU + '.av-k{animation:none;opacity:calc(.55 + var(--bouche,0) * .45)}',
      '.av-flux{opacity:0;stroke-dasharray:2.5 21;transition:opacity .4s}',
      S.PR + '.av-flux{opacity:1;animation:avk-flux 1.1s linear infinite}',
      '@keyframes avk-flux{to{stroke-dashoffset:-23.5}}'
    ].join('\n');
  }
  /* yeux : saccades en reflexion, iris eclaire a l'ecoute (repris de la Cyber IA) */
  function cssYeux(S) {
    return [
      '.av-irisf{opacity:0;transition:opacity .5s}', S.L + '.av-irisf{opacity:.5}', S.PR + '.av-irisf{opacity:.3}',
      S.PR + '.av-iris{animation:avy-saccade 1.1s steps(1,end) infinite}',
      '@keyframes avy-saccade{0%{transform:translate(0,0)}18%{transform:translate(1.7px,-.3px)}36%{transform:translate(-1.3px,.3px)}52%{transform:translate(.6px,.6px)}70%{transform:translate(-1.8px,-.4px)}86%{transform:translate(1px,.2px)}}',
      '.av-pupille{transform-box:view-box;transition:transform .6s}', S.L + '.av-pupille{transform:scale(1.25)}'
    ].join('\n');
  }

  /* ---------------------------------------------------------------- CORTANA */
  DESSINS.cortana = {
    dessin: function (k) {
      var R = k.R, u = k.u;
      var v = visage(k, {
        forme: 'f', opacite: '.86',
        peau: [[0, '#d6f1ff'], [.45, '#7fc2ef'], [.8, '#4a76cf'], [1, '#3a3f9e']],
        ombre: '#1b1f63', lum: '#e9f8ff', joue: null, fard: '#6b4fc0',
        iris: [[0, '#ffffff'], [.3, '#bdf0ff'], [.65, '#5DADE2'], [1, '#2a4fa0']], lueurOeil: CY,
        trait: '#141a4a', sourcil: '#27306e', paupiere: '#2a2f7a',
        nez: ['#2b3c8c', '#dff4ff', '#2b3c8c', '#2b3c8c', '#1d2a6b', '#cbeaff'],
        levres: [[[0, '#8b7fd6'], [1, '#5c4fb0']], [[0, '#a99be6'], [1, '#6c5fc4']]],
        bouche: '#141a46', dents: '#dff2ff', langue: '#6c5fc4', ligneLevres: '#2a2f7a', menton: '#cbeaff', bord: CY
      });
      /* lignes de donnees qui montent (sur le cou et les epaules) */
      var montee = '';
      for (var i = 0; i < 22; i++) {
        var x = 40 + R() * 210, y = 150 + R() * 90, h = 6 + R() * 14;
        montee += rect(x, y, 1.2, h, { fill: i % 3 ? CY : VI, 'fill-opacity': '.8', 'class': 'av-monte',
          style: '--d:' + (3 + R() * 4).toFixed(1) + 's;--h:-' + Math.round(40 + R() * 60) + 'px;animation-delay:-' + (R() * 6).toFixed(1) + 's' });
      }
      /* glyphes : petits traits anguleux qui circulent */
      var glyphes = '';
      for (i = 0; i < 9; i++) {
        var gx = 108 + R() * 74, gy = 40 + R() * 110;
        glyphes += chemin('M' + pt(gx, gy) + 'h' + f(3 + R() * 5) + 'v' + f(2 + R() * 4) + 'h' + f(3 + R() * 4),
          { stroke: '#e6f8ff', 'stroke-width': '.7', fill: 'none', 'class': 'av-pulse',
            style: '--d:' + (1.5 + R() * 3).toFixed(1) + 's;animation-delay:-' + (R() * 3).toFixed(1) + 's;--o0:.1;--o1:.9' });
      }
      var cheveux = 'M145 12C186 12 207 42 205 84C204 108 201 124 195 137C190 128 188 114 189 98C190 80 186 64 180 56' +
        'C170 48 120 48 110 56C104 64 100 80 101 98C102 114 100 128 95 137C89 124 86 108 85 84C83 42 104 12 145 12Z';
      var frange = 'M97 72C100 42 122 26 150 28C172 30 188 42 194 62C183 52 166 47 148 50C128 53 110 60 97 72Z';
      var defs = v.defs +
        fondPlein(k, [[0, '#0b1636'], [.55, '#060b20'], [1, '#02030a']]) +
        k.lg('holo', ' x2="0" y2="1"', [[0, CY, .55], [1, VI, .06]]) +
        k.lg('chev', ' x2="0" y2="1"', [[0, '#3c3f9e', .95], [.6, '#26307a', .9], [1, '#5a4fb0', .5]]) +
        k.motif('tr', 6, 3, '<rect width="6" height=".8" fill="#e0f6ff" fill-opacity=".28"/>');
      /* anneaux de donnees (Forerunner) : ellipses inclinees qui tournent */
      var anneaux = '';
      [[150, 46, 0, 40], [190, 60, 1, 64], [120, 34, 0, 30]].forEach(function (a, i) {
        anneaux += g({ transform: 'translate(200 150) rotate(' + (i * 28 - 18) + ')' },
          tourne(0, 0, a[3], ellipse(0, 0, a[0], a[1], { fill: 'none', stroke: i === 1 ? VI : CY, 'stroke-width': 1.4,
            'stroke-opacity': '.45', 'stroke-dasharray': '18 6 3 6' }), a[2]));
      });
      var fond = rect(0, 0, 400, 400, { fill: u('fond') }) + etoiles(R, 46, 0, 0, 400, 400, '#cfe9ff', 1.1) +
        g({ 'class': 'av-repos' }, anneaux) +
        g({ 'class': 'av-actif' }, g({ transform: 'translate(200 150)' },
          tourne(0, 0, 9, ellipse(0, 0, 170, 52, { fill: 'none', stroke: CY, 'stroke-width': 2, 'stroke-opacity': '.6', 'stroke-dasharray': '30 10 4 10' }))) +
          rect(0, 0, 400, 400, { fill: CY, 'fill-opacity': '.05' }));
      var corps = g({ transform: PLACE_VISAGE },
        '<path d="' + COU + '" fill="' + u('holo') + '"/>' +
        '<path d="' + BUSTE + '" fill="' + u('holo') + '"/><path d="' + BUSTE + '" fill="' + u('tr') + '"/>' +
        '<path d="M20 196C36 182 76 174 116 171M174 171C214 174 254 182 270 196" fill="none" stroke="#bfeaff" stroke-width="1" stroke-opacity=".85"/>' +
        g({}, montee) +
        g({ 'class': 'av-pose', style: origine(145, 150) },
          g({ 'class': 'av-tete', style: origine(145, 150) },
            '<path d="' + cheveux + '" fill="' + u('chev') + '"/>' +
            v.visage + '<path d="' + v.forme + '" fill="' + u('tr') + '"/>' +
            circuitsVisage(VI, '#e9d6ff') + glyphes +
            '<path d="' + frange + '" fill="' + u('chev') + '"/>' +
            '<path d="M104 64Q128 50 158 50M118 58Q140 46 170 52" fill="none" stroke="#9aa6ff" stroke-width=".8" stroke-opacity=".6"/>')) +
        g({ 'class': 'av-calc' }, g({ 'class': 'av-balayage' }, rect(60, 0, 170, 6, { fill: CY, 'fill-opacity': '.35' }) +
          rect(60, 5, 170, 1, { fill: '#e6f8ff' }))));
      return { defs: defs, fond: fond, corps: ondes(200, 175, 128, CY) + corps };
    },
    css: function (S) {
      return [cssCircuits(S), cssYeux(S),
        '.av-cortana .av-balayage{transform-box:view-box;animation:cortana-balai 1.6s linear infinite}',
        '@keyframes cortana-balai{0%{transform:translateY(20px)}100%{transform:translateY(170px)}}',
        S.REP + '.av-cortana .av-corps{animation:avc-souffle 5.2s ease-in-out infinite,cortana-holo 7s steps(1,end) infinite}',
        '@keyframes cortana-holo{0%,100%{opacity:1}43%{opacity:.86}44%{opacity:1}71%{opacity:.92}72%{opacity:1}}'
      ].join('\n');
    }
  };

  /* -------------------------------------------------------------------- AVA */
  DESSINS.ava = {
    dessin: function (k) {
      var R = k.R, u = k.u, i;
      var v = visage(k, {
        forme: 'f',
        peau: [[0, '#f7dccb'], [.45, '#e8bba2'], [.8, '#cf9479'], [1, '#a46d55']],
        ombre: '#5a3022', lum: '#fff0e6', joue: '#e08a86', fard: '#8a6f78',
        iris: [[0, '#f6e7d6'], [.3, '#b88a5c'], [.65, '#6e4a2c'], [1, '#2e1d10']], lueurOeil: null,
        sourcil: '#6a4a36', nez: ['#9a6450', '#fbe2d2', '#87533f', '#a26a54', '#6b3a2a', '#fbe0d0'],
        levres: [[[0, '#c78077'], [1, '#a05e58']], [[0, '#d9938a'], [1, '#b06a63']]], menton: '#f6cdb7'
      });
      var crane = 'M145 6C181 6 205 32 206 70C207 98 199 118 190 132L186 104C188 86 184 66 176 52C166 40 124 40 114 52' +
        'C106 66 102 86 104 104L100 132C91 118 83 98 84 70C85 32 109 6 145 6Z';
      var hexa = 'M0 4.6L4 2.3L8 4.6L8 9.2L4 11.5L0 9.2Z';
      var defs = v.defs +
        fondPlein(k, [[0, '#d9e2e6'], [.5, '#9fb0b7'], [1, '#5d6e75']]) +
        k.motif('maille', 8, 6.9, '<path d="' + hexa + '" fill="none" stroke="#5f6f78" stroke-width=".6" stroke-opacity=".8"/>') +
        k.motif('maille2', 6, 5.2, '<path d="M0 3.5L3 1.7L6 3.5L6 6.9L3 8.7L0 6.9Z" fill="none" stroke="#c9d2d8" stroke-width=".5" stroke-opacity=".7"/>') +
        k.rg('verre', ' cx=".5" cy=".4" r=".6"', [[0, '#ffffff', .1], [.8, '#9fb4c0', .14], [1, '#5f7480', .3]]) +
        k.rg('pense', '', [[0, '#e8fbff', .95], [.35, CY, .55], [1, CY, 0]]) +
        k.lg('brume', ' x2="0" y2="1"', [[0, '#ffffff', 0], [.5, '#eef3f5', .55], [1, '#ffffff', 0]]) +
        k.lg('vitre', '', [[0, '#ffffff', .0], [.5, '#ffffff', .18], [1, '#ffffff', 0]]) +
        k.clip('crane', '<path d="' + crane + '"/>');
      /* foret brumeuse derriere les vitres */
      var foret = '';
      for (i = 0; i < 30; i++) {
        var x = R() * 420 - 10, h = 120 + R() * 170, w = 14 + R() * 26, y0 = 400 - h * (.4 + R() * .3);
        foret += chemin('M' + pt(x, y0) + 'L' + pt(x - w, 420) + 'L' + pt(x + w, 420) + 'Z',
          { fill: i % 2 ? '#3f5f4e' : '#567a63', 'fill-opacity': f(.35 + R() * .45) });
      }
      var vitres = '';
      [8, 112, 288, 392].forEach(function (x) { vitres += rect(x - 3, 0, 6, 400, { fill: '#46545a' }); });
      var fond = rect(0, 0, 400, 400, { fill: u('fond') }) + g({}, foret) +
        g({ 'class': 'av-glisse', style: '--d:28s;--h:-160px' }, rect(0, 180, 800, 90, { fill: u('brume') }) + rect(120, 250, 800, 70, { fill: u('brume') })) +
        vitres + rect(0, 0, 400, 400, { fill: u('vitre') }) + rect(0, 58, 400, 4, { fill: '#46545a' }) +
        g({ 'class': 'av-actif' }, rect(0, 0, 400, 400, { fill: CY, 'fill-opacity': '.08' }));
      /* structure interne visible sous la maille du crane */
      var interne = '';
      for (i = 0; i < 7; i++) interne += chemin(arcD(145, 70, 14 + i * 6, 200 + i * 9, 330 - i * 7), { fill: 'none', stroke: '#3d4c55', 'stroke-width': '1', 'stroke-opacity': '.55' });
      var pensees = '';
      for (i = 0; i < 6; i++) {
        pensees += cercle(112 + R() * 66, 22 + R() * 50, 9 + R() * 10, { fill: u('pense'), 'class': 'av-pulse',
          style: '--d:' + (.8 + R() * 1.2).toFixed(1) + 's;animation-delay:-' + (R() * 2).toFixed(1) + 's;--o0:.2;--o1:1' });
      }
      var corps = g({ transform: PLACE_VISAGE },
        /* cou et epaules : maille translucide, colonne argentee */
        '<path d="' + BUSTE + '" fill="#7b878d"/><path d="' + BUSTE + '" fill="' + u('maille2') + '"/>' +
        '<path d="' + COU + '" fill="#c9d4d9" fill-opacity=".45"/><path d="' + COU + '" fill="' + u('maille2') + '"/>' +
        '<path d="M145 140V196" stroke="#e9eef1" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="' + points([[145, 150], [145, 162], [145, 174], [145, 186]]) + '" stroke="' + CY + '" stroke-width="3.4" stroke-linecap="round" class="av-lueur"/>' +
        g({ 'class': 'av-pose', style: origine(145, 150) },
          g({ 'class': 'av-tete', style: origine(145, 150) },
            '<path d="' + crane + '" fill="' + u('verre') + '"/>' +
            g({ 'clip-path': u('crane') }, interne + '<path d="' + crane + '" fill="' + u('maille') + '"/>' + g({ 'class': 'av-calc' }, pensees)) +
            '<path d="' + crane + '" fill="none" stroke="#3d4c55" stroke-width="1.1" stroke-opacity=".7"/>' +
            v.visage +
            '<path d="M99 70C104 48 122 36 145 35C168 36 186 48 191 70" fill="none" stroke="#f5e1d4" stroke-width="1.2" stroke-opacity=".7"/>')));
      return { defs: defs, fond: fond, corps: ondes(200, 175, 128, CY) + corps };
    },
    css: function (S) { return cssYeux(S); }
  };

  /* ------------------------------------------------------------------ M3GAN */
  DESSINS.m3gan = {
    dessin: function (k) {
      var R = k.R, u = k.u, i;
      var v = visage(k, {
        forme: 'f', oeilK: 1.28, cligne: 9,
        peau: [[0, '#fbe6da'], [.45, '#f1cdb8'], [.8, '#dcaa92'], [1, '#b98068']],
        ombre: '#6a3a2a', lum: '#ffffff', joue: '#f08f9c', fard: '#b48fa8',
        iris: [[0, '#f0fbff'], [.3, '#a8dcfa'], [.65, '#4a8fd0'], [1, '#1c3e74']], lueurOeil: null,
        sourcil: '#7a5136', paupiere: '#5a3a30', nez: ['#b07a64', '#fff0e8', '#9a6450', '#b07a64', '#7a4636', '#fff0e8'],
        levres: [[[0, '#d98a8f'], [1, '#b66a70']], [[0, '#e8a2a5'], [1, '#c47a7f']]], menton: '#fbe0d2'
      });
      var dos = 'M145 9C190 9 211 40 212 82C213 126 214 166 224 206L226 250H64L66 206C76 166 77 126 78 82C79 40 100 9 145 9Z';
      var meches = 'M145 16C116 16 99 36 96 66C94 98 99 128 92 168C86 150 85 112 87 78C89 40 110 16 145 16Z' +
        'M145 16C174 16 191 36 194 66C196 98 191 128 198 168C204 150 205 112 203 78C201 40 180 16 145 16Z' +
        'M145 16C128 18 112 30 106 52C122 38 134 30 145 26C156 30 168 38 184 52C178 30 162 18 145 16Z';
      var defs = v.defs +
        fondPlein(k, [[0, '#2a1840'], [.55, '#120a24'], [1, '#05040c']]) +
        k.lg('chev', ' x2="0" y2="1"', [[0, '#c99566'], [.5, '#a8744a'], [1, '#7c5234']]) +
        k.lg('robe', ' x2="0" y2="1"', [[0, '#5d6a86'], [1, '#2b3346']]);
      /* couloir high-tech : lignes fuyantes et bandeaux neon */
      var couloir = '', fx = 200, fy = 168;
      [[-1, 0], [1, 0], [-1, 1], [1, 1]].forEach(function (c, i) {
        var x = c[0] < 0 ? 0 : 400, y = c[1] ? 400 : 0;
        couloir += ligne(fx + c[0] * 40, fy + (c[1] ? 30 : -30), x, y, { stroke: i % 2 ? VI : CY, 'stroke-width': 2.4, 'stroke-opacity': '.7' });
      });
      for (i = 0; i < 6; i++) {
        var t = .18 + i * .14, w = 40 + t * 360, h = 60 + t * 340;
        couloir += rect(fx - w / 2, fy - h / 2, w, h, { fill: 'none', stroke: i % 2 ? CY : VI, 'stroke-opacity': f(.18 + t * .25), 'stroke-width': 1 });
      }
      var fond = rect(0, 0, 400, 400, { fill: u('fond') }) + g({ 'class': 'av-repos' }, couloir) +
        g({ 'class': 'av-actif' }, g({ 'class': 'av-pulse', style: '--d:1.4s;--o0:.4;--o1:1' }, couloir) + rect(0, 0, 400, 400, { fill: VI, 'fill-opacity': '.06' }));
      var brins = '';
      for (i = 0; i < 26; i++) {
        var bx = R() < .5 ? 80 + R() * 20 : 190 + R() * 20, top = 40 + R() * 30;
        brins += chemin('M' + pt(bx, top) + 'Q' + pt(bx + (bx < 145 ? -6 : 6), top + 80) + ' ' + pt(bx + (bx < 145 ? -4 : 4), 196),
          { fill: 'none', stroke: i % 3 ? '#d9a77a' : '#6e462c', 'stroke-width': '.7', 'stroke-opacity': '.55' });
      }
      var noeud = '<path d="M145 172C130 162 112 160 108 170C106 180 128 184 145 176Z" fill="#8f9bb5"/>' +
        '<path d="M145 172C160 162 178 160 182 170C184 180 162 184 145 176Z" fill="#8f9bb5"/>' +
        '<path d="M140 176L130 206L138 205L145 182L152 205L160 206L150 176Z" fill="#76829c"/>' +
        ellipse(145, 174, 6, 5.5, { fill: '#6c7792' });
      var corps = g({ transform: PLACE_VISAGE },
        '<path d="' + dos + '" fill="' + u('chev') + '"/>' +
        '<path d="' + BUSTE + '" fill="' + u('robe') + '"/>' +
        '<path d="' + COU + '" fill="#e9bfa6"/>' +
        '<path d="M108 178L145 196L182 178L176 170L145 184L114 170Z" fill="#e8ecf2"/>' + noeud +
        g({ 'class': 'av-pose', style: origine(145, 150) },
          g({ 'class': 'av-tete m3gan-incline', style: origine(145, 150) },
            v.visage + '<path d="' + meches + '" fill="' + u('chev') + '"/>' + brins)));
      return { defs: defs, fond: fond, corps: ondes(200, 175, 128, VI) + corps };
    },
    css: function (S) {
      return [cssYeux(S),
        S.REP + '.av-m3gan .av-tete{animation:m3gan-incline 9s steps(1,end) infinite}',
        '@keyframes m3gan-incline{0%,100%{transform:rotate(0)}30%{transform:rotate(1.6deg)}62%{transform:rotate(-1deg)}}',
        S.L + '.av-m3gan .av-pupille{transform:scale(1.45)}',
        S.L + '.av-m3gan .av-pose{transform:rotate(-3deg) translateY(2px)}'].join('\n');
    }
  };

  /* ------------------------------------------------------------------ SONNY */
  DESSINS.sonny = {
    dessin: function (k) {
      var R = k.R, u = k.u, i;
      var v = visage(k, {
        forme: 'm', oeilK: 1.08, opacite: '.93', cils: false,
        peau: [[0, '#ffffff'], [.5, '#eef2f5'], [.85, '#cdd7df'], [1, '#a9b6c1']],
        ombre: '#5a6878', lum: '#ffffff', joue: null, fard: '#9fb0c2',
        iris: [[0, '#ffffff'], [.3, '#bfe8ff'], [.65, '#5DADE2'], [1, '#1d5a8a']], lueurOeil: CY,
        sourcil: null, trait: '#5b6c7c', paupiere: '#8796a5', sclere: '#f7fbff',
        nez: ['#a3b0bc', '#ffffff', '#93a1ae', '#a3b0bc', '#7a8896', '#ffffff'],
        levres: [[[0, '#c7d1da'], [1, '#a7b4c0']], [[0, '#d6dee5'], [1, '#b1bdc8']]],
        bouche: '#3d4a58', dents: '#e9eef2', langue: '#8d9aa7', ligneLevres: '#7a8896', menton: '#ffffff'
      });
      var tete = 'M145 8C186 8 207 38 206 76C205 104 198 124 188 138L102 138C92 124 85 104 84 76C83 38 104 8 145 8Z';
      var defs = v.defs +
        fondPlein(k, [[0, '#2a4256'], [.55, '#121e2a'], [1, '#04070b']]) +
        k.rg('coque', ' cx=".42" cy=".3" r=".75"', [[0, '#ffffff', .95], [.7, '#dfe7ee', .9], [1, '#9aa9b6', .85]]) +
        k.rg('col', '', [[0, '#d6f2ff', .95], [.4, CY, .6], [1, CY, 0]]) +
        k.lg('torse', ' x2="0" y2="1"', [[0, '#f4f7f9'], [1, '#b8c4ce']]);
      /* dome de verre et d'acier : meridiens et paralleles */
      var dome = '';
      for (i = -6; i <= 6; i++) dome += chemin('M200 -20Q' + pt(200 + i * 60, 160) + ' ' + pt(200 + i * 34, 420), { fill: 'none', stroke: '#9fd0ee', 'stroke-width': 1, 'stroke-opacity': '.35' });
      for (i = 0; i < 6; i++) dome += ellipse(200, -20, 60 + i * 70, 40 + i * 50, { fill: 'none', stroke: '#9fd0ee', 'stroke-width': 1, 'stroke-opacity': '.25' });
      var fond = rect(0, 0, 400, 400, { fill: u('fond') }) + dome +
        g({ 'class': 'av-actif' }, ellipse(200, 60, 180, 110, { fill: CY, 'fill-opacity': '.12' }));
      /* servomoteurs entrevus sous la coque */
      var servos = '';
      [[118, 54, 10], [172, 54, 10], [145, 34, 8], [108, 92, 7], [182, 92, 7]].forEach(function (s, j) {
        servos += g({ 'class': 'av-sonny-servo av-servo' + j, style: origine(s[0], s[1]) },
          cercle(s[0], s[1], s[2], { fill: 'none', stroke: '#7d8b98', 'stroke-width': 1.4 }) +
          ligne(s[0] - s[2], s[1], s[0] + s[2], s[1], { stroke: '#7d8b98', 'stroke-width': .8 }));
      });
      var corps = g({ transform: PLACE_VISAGE },
        '<path d="' + BUSTE + '" fill="' + u('torse') + '"/>' +
        '<path d="M70 196C96 184 120 180 145 182C170 180 194 184 220 196" fill="none" stroke="#9aa8b4" stroke-width="1"/>' +
        '<path d="' + COU + '" fill="#8e9ba7"/>' +
        '<path d="M134 140V186M145 140V190M156 140V186" stroke="#5f6c78" stroke-width="2.2" stroke-linecap="round"/>' +
        ellipse(145, 182, 34, 9, { fill: u('col'), 'class': 'av-lueur' }) +
        g({ 'class': 'av-pose', style: origine(145, 150) },
          g({ 'class': 'av-tete', style: origine(145, 150) },
            '<path d="' + tete + '" fill="' + u('coque') + '"/>' + servos +
            v.visage +
            '<path d="' + v.forme + '" fill="none" stroke="#8796a5" stroke-width=".9" stroke-opacity=".8"/>' +
            '<path d="M145 10V24M108 26L116 36M182 26L174 36" stroke="#b9c6d1" stroke-width="1" fill="none"/>')));
      return { defs: defs, fond: fond, corps: ondes(200, 175, 128, CY) + corps };
    },
    css: function (S) {
      return [cssYeux(S),
        '.av-sonny-servo{transform-box:view-box;opacity:.55;transition:opacity .4s}',
        S.PR + '.av-sonny-servo{opacity:1;animation:avc-rot 1.4s linear infinite}',
        S.PR + '.av-servo1,' + S.PR + '.av-servo3{animation-direction:reverse}',
        S.L + '.av-sonny .av-pose{transform:rotate(-4deg) translateY(2px)}'].join('\n');
    }
  };

  /* ----------------------------------------------------------------- VISION */
  DESSINS.vision = {
    dessin: function (k) {
      var R = k.R, u = k.u, i;
      var v = visage(k, {
        forme: 'm', cils: false,
        peau: [[0, '#e0688f'], [.42, '#b8456f'], [.78, '#86284f'], [1, '#521633']],
        ombre: '#2a0716', lum: '#ffb3cd', joue: null, fard: '#4a1030',
        iris: [[0, '#ffffff'], [.35, '#d6f4ff'], [.7, '#8fd3f2'], [1, '#3d86b5']], lueurOeil: CY,
        sourcil: null, trait: '#3a0a20', paupiere: '#3a0a20', sclere: '#1c0610', pupille: '#eaf9ff',
        nez: ['#5a1232', '#f08ab0', '#4a0e28', '#5a1232', '#3a0a20', '#f59ab9'],
        levres: [[[0, '#7a1d40'], [1, '#5a1230']], [[0, '#8f2a4f'], [1, '#64163a']]],
        bouche: '#1f0410', dents: '#f0c6d6', langue: '#7a1d40', ligneLevres: '#2a0716', menton: '#f08ab0'
      });
      var crane = 'M145 8C184 8 204 36 202 74C201 100 196 118 188 132L102 132C94 118 89 100 88 74C86 36 106 8 145 8Z';
      var sillons = sym('M118 40Q126 30 140 26M108 60Q116 52 128 50M104 100Q110 112 116 124M122 118Q128 130 136 140', 145);
      var dores = sym('M138 32L130 22M126 46L112 40M110 74L98 70M116 120L106 132', 145);
      var defs = v.defs +
        fondPlein(k, [[0, '#2c1036'], [.55, '#13061a'], [1, '#050208']]) +
        k.rg('crane', ' cx=".45" cy=".35" r=".7"', [[0, '#d6608a'], [.5, '#a43a64'], [1, '#5a1838']]) +
        k.rg('gemme', ' cx=".4" cy=".35" r=".7"', [[0, '#fffbe0'], [.35, '#ffe27a'], [.75, '#F8C471'], [1, '#c8902a']]) +
        k.rg('halo', '', [[0, '#fff6c8', .95], [.3, JA, .6], [1, JA, 0]]) +
        k.lg('rai', ' x2="0" y2="1"', [[0, JA, 0], [.5, JA, .55], [1, JA, 0]]) +
        k.lg('cape', ' x2="0" y2="1"', [[0, '#2f5a3e'], [1, '#13281a']]);
      var rides = '';
      for (i = 0; i < 5; i++) rides += g({ 'class': 'av-onde-q', style: origine(200, 175) + ';animation-delay:-' + (i * 1.6) + 's' },
        cercle(200, 175, 60, { fill: 'none', stroke: VI, 'stroke-width': 1.2, 'stroke-opacity': '.5' }));
      var rais = '';
      for (i = 0; i < 7; i++) {
        var x = 20 + i * 60 + R() * 20;
        rais += rect(x, 0, 2 + R() * 3, 400, { fill: u('rai'), 'class': 'av-pulse', style: '--d:' + (3 + R() * 4).toFixed(1) + 's;animation-delay:-' + (R() * 4).toFixed(1) + 's;--o0:.15;--o1:.8' });
      }
      var fond = rect(0, 0, 400, 400, { fill: u('fond') }) + rides + rais + poussieres(R, 30, '#f6c3ff', 1.2) +
        g({ 'class': 'av-actif' }, rect(0, 0, 400, 400, { fill: VI, 'fill-opacity': '.08' }) + rais.replace(/--o1:\.8/g, '--o1:1'));
      var corps = g({ transform: PLACE_VISAGE },
        '<path d="' + BUSTE + '" fill="#3b0f24"/>' +
        '<path d="M40 196C58 172 92 160 112 150L120 196ZM250 196C232 172 198 160 178 150L170 196Z" fill="' + u('cape') + '"/>' +
        '<path d="M40 196C58 172 92 160 112 150M250 196C232 172 198 160 178 150" fill="none" stroke="' + JA + '" stroke-width="1.6"/>' +
        '<path d="' + COU + '" fill="#8a2a55"/>' +
        g({ 'class': 'av-pose', style: origine(145, 150) },
          g({ 'class': 'av-tete', style: origine(145, 150) },
            '<path d="' + crane + '" fill="' + u('crane') + '"/>' + v.visage +
            '<path d="' + sillons + '" fill="none" stroke="#3a0a20" stroke-width="1.4" stroke-linecap="round" stroke-opacity=".8"/>' +
            '<path class="av-vision-or" d="' + dores + '" fill="none" stroke="' + JA + '" stroke-width="1" stroke-linecap="round"/>' +
            cercle(145, 40, 22, { fill: u('halo'), 'class': 'av-lueur av-vision-halo' }) +
            '<path d="M145 30L151 40L145 50L139 40Z" fill="' + u('gemme') + '" stroke="#a87418" stroke-width=".6"/>' +
            '<path d="M145 32L148 38L145 40Z" fill="#fff" fill-opacity=".8"/>')));
      return { defs: defs, fond: fond, corps: ondes(200, 175, 128, JA) + corps };
    },
    css: function (S) {
      return [cssYeux(S),
        '.av-onde-q{transform-box:view-box;animation:vision-onde 8s linear infinite}',
        '@keyframes vision-onde{0%{transform:scale(.4);opacity:0}20%{opacity:.6}100%{transform:scale(3.4);opacity:0}}',
        '.av-vision-or{stroke-dasharray:3 14;animation:avc-dash 3s linear infinite;--o:-34;opacity:.7}',
        S.PR + '.av-vision-or{opacity:1;animation-duration:.8s}',
        '.av-vision-halo{transform-box:fill-box;transform-origin:50% 50%}',
        S.PR + '.av-vision-halo{animation:vision-gemme 1s ease-in-out infinite}',
        '@keyframes vision-gemme{0%,100%{transform:scale(1);opacity:.75}50%{transform:scale(1.5);opacity:1}}'].join('\n');
    }
  };

  /* ------------------------------------------------------------ AGENT SMITH */
  DESSINS.agent_smith = {
    dessin: function (k) {
      var R = k.R, u = k.u, i, j;
      var v = visage(k, {
        forme: 'm', sansYeux: true,
        peau: [[0, '#f0caae'], [.45, '#d9a685'], [.8, '#b07b5c'], [1, '#7f5240']],
        ombre: '#3e2216', lum: '#ffe6d4', joue: null, fard: null, sourcil: '#3a2a20',
        nez: ['#8a5a44', '#fbe0cc', '#7a4a36', '#8a5a44', '#5a3020', '#f8dac6'],
        levres: [[[0, '#a86a5c'], [1, '#86504a']], [[0, '#b97a6c'], [1, '#93594f']]], menton: '#e8c0a6'
      });
      var cheveux = 'M93 70C92 40 112 20 145 19C178 20 198 40 197 70C192 58 186 48 176 42C162 36 128 36 114 42C104 48 98 58 93 70Z';
      var defs = v.defs +
        k.lg('verre', ' x2="0" y2="1"', [[0, '#0d1a12'], [.6, '#030805'], [1, '#0a1f12']]) +
        k.lg('veste', ' x2="0" y2="1"', [[0, '#1c1f22'], [1, '#050607']]) +
        k.lg('pluie', ' x2="0" y2="1"', [[0, MX2, 0], [.85, MX, .8], [1, '#d9ffe6', 1]]) +
        k.clip('lunettes', '<path d="M100 79H140V94Q138 99 128 99H108Q101 98 100 92ZM150 79H190V92Q189 98 182 99H162Q152 99 150 94Z"/>');
      /* pluie de code : colonnes de caracteres qui tombent */
      /* chiffres, capitales et katakana demi-chasse : les glyphes de la pluie de code */
      var GLY = '0123456789ABCDEFHKLMNRTXZ\uFF8A\uFF90\uFF8B\uFF70\uFF73\uFF7C\uFF85\uFF93\uFF86\uFF7B\uFF9C\uFF82\uFF75\uFF98\uFF71\uFF8E\uFF83\uFF8F\uFF79\uFF92\uFF74\uFF76\uFF77\uFF91\uFF95\uFF97\uFF7E\uFF88\uFF7D\uFF80\uFF87\uFF8D';
      var pluie = '', pluie2 = '';
      for (i = 0; i < 26; i++) {
        var x = 6 + i * 15.4, col = '', n = 10 + Math.floor(R() * 14);
        for (j = 0; j < n; j++) col += texte(x, -j * 16, GLY.charAt(Math.floor(R() * GLY.length)),
          { fill: j === 0 ? '#d9ffe6' : (j < 4 ? MX : MX2), 'fill-opacity': f(Math.max(.14, 1 - j / n)) });
        var d = (4 + R() * 6).toFixed(1), dl = (R() * 8).toFixed(1);
        pluie += g({ 'class': 'av-tombe', style: '--d:' + d + 's;--h:' + (420 + n * 16) + 'px;animation-delay:-' + dl + 's' }, col);
        if (i % 2 === 0) pluie2 += g({ 'class': 'av-tombe', style: '--d:' + (d / 2.5).toFixed(1) + 's;--h:' + (420 + n * 16) + 'px;animation-delay:-' + dl + 's' }, col);
      }
      var police = { 'font-family': 'ui-monospace, Menlo, Consolas, monospace', 'font-size': 13, 'font-weight': 700 };
      var fond = rect(0, 0, 400, 400, { fill: '#010402' }) +
        g(Object.assign({ 'class': 'av-repos' }, police), pluie) +
        g(Object.assign({ 'class': 'av-actif' }, police), pluie2);
      /* reflets de code dans les verres */
      var reflets = '';
      for (i = 0; i < 9; i++) {
        reflets += rect(100 + i * 10, -20, 1.4, 14, { fill: u('pluie'), 'class': 'av-tombe',
          style: '--d:' + (1 + R() * 1.6).toFixed(1) + 's;--h:140px;animation-delay:-' + (R() * 2).toFixed(1) + 's' });
      }
      var spirale = '';
      for (i = 0; i < 7; i++) spirale += 'M' + pt(197 + (i % 2 ? 2 : -1), 104 + i * 6) + 'q' + pt(4, 2) + ' ' + pt(0, 4);
      var corps = g({ transform: PLACE_VISAGE },
        '<path d="' + BUSTE + '" fill="' + u('veste') + '"/>' +
        '<path d="M116 171L145 200L174 171L168 166L145 186L122 166Z" fill="#f4f4f2"/>' +
        '<path d="M141 184L149 184L152 196L145 250L138 196Z" fill="#0b0c0d"/>' +
        '<path d="M141 184L149 184L147 190L143 190Z" fill="#1a1c1e"/>' +
        '<path d="M70 196L116 171L130 186L118 196ZM220 196L174 171L160 186L172 196Z" fill="#0d0f10"/>' +
        '<path d="' + COU + '" fill="#c9926f"/>' +
        g({ 'class': 'av-pose', style: origine(145, 150) },
          g({ 'class': 'av-tete', style: origine(145, 150) },
            v.visage + '<path d="' + cheveux + '" fill="#3a2a20"/>' +
            '<path d="M100 66Q122 54 145 56Q168 54 190 66" fill="none" stroke="#5a4232" stroke-width="1" stroke-opacity=".6"/>' +
            /* lunettes noires, reflets verts */
            '<path d="M100 79H140V94Q138 99 128 99H108Q101 98 100 92ZM150 79H190V92Q189 98 182 99H162Q152 99 150 94Z" fill="' + u('verre') + '"/>' +
            g({ 'clip-path': u('lunettes') }, reflets) +
            '<path d="M140 82Q145 79 150 82M100 81L92 78M190 81L198 78" fill="none" stroke="#0a0a0a" stroke-width="2.2"/>' +
            '<path d="M104 82H124" stroke="#9fffc2" stroke-opacity=".35" stroke-width="1"/>' +
            /* oreillette */
            '<path d="M196 92Q203 94 201 102' + spirale + '" fill="none" stroke="#c9d1cf" stroke-width="1.3" stroke-opacity=".9"/>')) +
        g({ 'class': 'av-calc smith-dissout' }, rect(80, 0, 130, 250, { fill: MX, 'fill-opacity': '.12' })));
      return { defs: defs, fond: fond, corps: corps };
    },
    css: function (S) {
      return [
        S.PR + '.av-agent_smith .av-corps{animation:avc-souffle 5.2s ease-in-out infinite,smith-glitch .9s steps(1,end) infinite}',
        '@keyframes smith-glitch{0%,100%{opacity:1}22%{opacity:.62}24%{opacity:1}61%{opacity:.75}63%{opacity:1}}',
        S.L + '.av-agent_smith .av-pose{transform:rotate(-2deg) translateY(1px)}'].join('\n');
    }
  };

  /* =====================================================================
   *  TETES DE METAL — le T-800 (avatar `skynet`, repris du dessin du 28/09/2026),
   *  RoboCop, C-3PO. Coordonnees d'origine 290 x 196 comme les visages,
   *  placees par PLACE_VISAGE.
   * ===================================================================== */
  function trait(d, c, w, o) {
    return '<path d="' + d + '" stroke="' + c + '" stroke-width="' + w + '"' + (o != null ? ' stroke-opacity="' + o + '"' : '') + '/>';
  }
  function rivets(l, clair) {
    return '<path d="' + points(l) + '" stroke="#1b1f24" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="' + points(l) + '" stroke="' + (clair || '#d9dfe5') + '" stroke-width="2" stroke-linecap="round"/>';
  }
  /* code en filigrane qui defile vers le haut, en boucle sans couture (contenu double) */
  function codeDefilant(R, x, n, lignes, col, op, taille, duree) {
    var s = '', h = n * (taille + 3);
    for (var rep = 0; rep < 2; rep++) {
      for (var i = 0; i < n; i++) s += texte(x, 14 + rep * h + i * (taille + 3), lignes(R, i), { fill: col, 'fill-opacity': op });
    }
    return g({ 'class': 'av-tombe', style: '--d:' + duree + 's;--h:-' + h + 'px', 'font-family': 'ui-monospace, Menlo, Consolas, monospace', 'font-size': taille }, s);
  }
  function asm(R) {
    var ops = ['MOV', 'JMP', 'CMP', 'XOR', 'PUSH', 'POP', 'CALL', 'LEA', 'SHL', 'INT'],
      regs = ['EAX', 'EBX', 'ECX', 'EDX', 'ESI', 'EDI', 'ESP'];
    var o = ops[Math.floor(R() * ops.length)];
    var hex = (Math.floor(R() * 65535) + 4096).toString(16).toUpperCase();
    return o + ' ' + regs[Math.floor(R() * regs.length)] + ', 0x' + hex;
  }

  /* ---------------------------------------------------------------- SKYNET */
  DESSINS.skynet = {
    dessin: function (k) {
      var R = k.R, u = k.u, i;
      function rct(x, y, w, h, fill, extra) {
        return '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(w) + '" height="' + f(h) + '" fill="' + fill + '"' + (extra || '') + '/>';
      }
      function optique(cx, cy) {
        return '<circle class="sk-glow" cx="' + cx + '" cy="' + cy + '" r="15" fill="' + u('rouge') + '"/>' +
          '<g class="sk-oeil" style="' + origine(cx, cy) + '">' +
          '<circle cx="' + cx + '" cy="' + cy + '" r="5.4" fill="#2a0806" stroke="#7a2219" stroke-width="1.1"/>' +
          '<circle cx="' + cx + '" cy="' + cy + '" r="3.7" fill="' + RO + '"/>' +
          '<circle class="sk-coeur" cx="' + cx + '" cy="' + cy + '" r="1.8" fill="#fff1ec"/>' +
          '<circle cx="' + f(cx - 1.7) + '" cy="' + f(cy - 1.7) + '" r=".8" fill="#fff" fill-opacity=".85"/></g>';
      }
      var crane = 'M145 8C177 8 199 30 200 60C201 76 197 88 191 97L180 104L110 104L99 97C93 88 89 76 90 60C91 30 113 8 145 8Z';
      var dents = '', dentsB = '';
      for (i = 0; i < 10; i++) dents += 'M' + pt(121 + i * 4.85, 115.5) + 'h4.3v8q-2.15 2.4-4.3 0z';
      for (i = 0; i < 10; i++) dentsB += 'M' + pt(122 + i * 4.6, 134.2) + 'v-6.8q2.15-2.2 4.3 0v6.8z';
      var data = '';
      [187.5, 190.5, 193.5].forEach(function (y, r) {
        var x = 68, segs = [];
        while (x < 108) { var w = 2 + R() * 7; if (x + w > 110) break; segs.push([x, w]); x += w + 1.4 + R() * 2; }
        var d = segs.map(function (s) { return 'M' + pt(s[0], y) + 'h' + f(s[1]) + 'M' + pt(290 - s[0] - s[1], y) + 'h' + f(s[1]); }).join('');
        data += '<path class="sk-d sk-d' + (r + 1) + '" d="' + d + '" stroke="' + (r === 1 ? JA : RO) + '" stroke-width="1.3"/>';
      });
      var cables = 'M130 152C125 165 116 173 98 181M136 155C134 168 128 177 118 186';
      var defs =
        fondPlein(k, [[0, '#2b0907'], [.55, '#120303'], [1, '#030101']]) +
        k.rg('dome', ' cx=".38" cy=".22" r=".85"', [[0, '#ffffff'], [.12, '#e2e7ec'], [.36, '#9ba4ae'], [.66, '#4a525b'], [1, '#1e2227']]) +
        k.lg('chrome', ' x2="0" y2="1"', [[0, '#f1f4f7'], [.25, '#c2c9d1'], [.46, '#7b858f'], [.52, '#2c3238'], [.6, '#5b646e'], [.82, '#a9b2bb'], [1, '#4b535c']]) +
        k.lg('acier', '', [[0, '#23272c'], [.3, '#a3acb5'], [.46, '#eef2f5'], [.62, '#838c95'], [1, '#1f2327']]) +
        k.lg('sombre', ' x2="0" y2="1"', [[0, '#4a525b'], [.35, '#262b30'], [1, '#0b0d0f']]) +
        k.lg('plaque', ' x2="1" y2="1"', [[0, '#e3e8ed'], [.4, '#8e98a2'], [.56, '#363d44'], [.8, '#7c8691'], [1, '#bcc4cc']]) +
        k.rg('orbite', '', [[0, '#000'], [.55, '#08090b'], [.85, '#24292f'], [1, '#4d555e']]) +
        k.rg('rouge', '', [[0, '#ffb3a4'], [.22, RO, .9], [.55, RO, .3], [1, RO, 0]]) +
        k.lg('dent', ' x2="0" y2="1"', [[0, '#f5f7f9'], [.6, '#bcc3ca'], [1, '#6a727b']]) +
        k.lg('cav', ' x2="0" y2="1"', [[0, '#000'], [1, '#1a0706']]) +
        k.lg('scan', ' x2="0" y2="1"', [[0, RO, 0], [.85, RO, .3], [1, '#ffb3a4', .9]]) +
        k.rg('aura', '', [[0, RO, .38], [.55, RO, .1], [1, RO, 0]]);
      /* trame radar de ciblage : cercles, graduations, balayage, cibles */
      var radar = '';
      for (i = 1; i <= 5; i++) radar += cercle(200, 175, i * 44, { fill: 'none', stroke: RO, 'stroke-opacity': f(.32 - i * .03), 'stroke-width': 1 });
      radar += ligne(0, 175, 400, 175, { stroke: RO, 'stroke-opacity': '.25' }) + ligne(200, 0, 200, 400, { stroke: RO, 'stroke-opacity': '.25' });
      var grad = '';
      for (i = 0; i < 72; i++) {
        var a = i * 5 * Math.PI / 180, r2 = i % 6 ? 186 : 176;
        grad += 'M' + pt(200 + 192 * Math.cos(a), 175 + 192 * Math.sin(a)) + 'L' + pt(200 + r2 * Math.cos(a), 175 + r2 * Math.sin(a));
      }
      radar += chemin(grad, { stroke: RO, 'stroke-opacity': '.45', 'stroke-width': 1 });
      function balai(duree, op) {
        var w = '';
        for (var j = 0; j < 8; j++) {
          var a0 = -j * 4, a1 = -(j + 1) * 4;
          w += chemin('M200 175L' + pt(200 + 260 * Math.cos(a0 * Math.PI / 180), 175 + 260 * Math.sin(a0 * Math.PI / 180)) +
            'A260 260 0 0 0 ' + pt(200 + 260 * Math.cos(a1 * Math.PI / 180), 175 + 260 * Math.sin(a1 * Math.PI / 180)) + 'Z',
            { fill: RO, 'fill-opacity': f(op * (1 - j / 8)) });
        }
        return tourne(200, 175, duree, w + ligne(200, 175, 460, 175, { stroke: '#ff9c8c', 'stroke-width': 1.4 }));
      }
      var cibles = '';
      for (i = 0; i < 7; i++) {
        var cx = 30 + R() * 340, cy = 30 + R() * 330;
        cibles += g({ 'class': 'av-pulse', style: '--d:' + (1.5 + R() * 2).toFixed(1) + 's;animation-delay:-' + (R() * 3).toFixed(1) + 's;--o0:0;--o1:.9' },
          chemin('M' + pt(cx - 9, cy - 4) + 'v-5h5M' + pt(cx + 4, cy - 9) + 'h5v5M' + pt(cx + 9, cy + 4) + 'v5h-5M' + pt(cx - 4, cy + 9) + 'h-5v-5',
            { fill: 'none', stroke: RO, 'stroke-width': 1.2 }) + cercle(cx, cy, 1.6, { fill: '#ffb3a4' }));
      }
      var fond = rect(0, 0, 400, 400, { fill: u('fond') }) +
        codeDefilant(R, 8, 26, asm, RO, '.2', 9, 40) + g({ transform: 'translate(306 0)' }, codeDefilant(graine(77), 0, 26, asm, RO, '.16', 9, 52)) +
        radar + g({ 'class': 'av-repos' }, balai(7, .22)) + cibles +
        g({ 'class': 'av-actif' }, balai(1.8, .3) + rect(0, 0, 400, 400, { fill: RO, 'fill-opacity': '.07' }));
      var tete =
        '<circle cx="93" cy="94" r="7" fill="' + u('acier') + '" stroke="#15181b" stroke-width=".8"/><circle cx="197" cy="94" r="7" fill="' + u('acier') + '" stroke="#15181b" stroke-width=".8"/>' +
        '<path d="' + crane + '" fill="' + u('dome') + '"/>' +
        '<path d="M91 50C112 43 178 43 199 50L199 55C178 48 112 48 91 55Z" fill="#14181c" fill-opacity=".45"/>' +
        '<ellipse cx="123" cy="27" rx="17" ry="6.5" fill="#fff" fill-opacity=".5" transform="rotate(-28 123 27)"/>' +
        '<ellipse cx="171" cy="22" rx="8" ry="2.6" fill="#fff" fill-opacity=".25" transform="rotate(25 171 22)"/>' +
        '<g fill="none">' + trait(crane, '#e6ebef', .7, .45) +
        trait('M145 10L145 58', '#1b1f24', .9) + trait('M146.3 12L146.3 56', '#fff', .5, .45) +
        trait(sym('M104 38C111 50 112 63 107 76', 145), '#1b1f24', .9) + trait(sym('M105.3 38C112.3 50 113.3 63 108.3 76', 145), '#fff', .5, .35) + '</g>' +
        rivets([[114, 44], [176, 44], [104, 72], [186, 72]]) +
        rct(112, 116, 66, 32, u('cav')) +
        '<g class="av-v-y" style="--k:8px">' +
        rct(104.2, 110, 3.6, 26, u('acier')) + rct(182.2, 110, 3.6, 26, u('acier')) +
        '<g fill="none">' + trait(sym('M106 136L113 138', 145), '#23272c', 2.4) + '</g>' +
        '<circle cx="106" cy="136" r="3.2" fill="' + u('acier') + '" stroke="#15181b" stroke-width=".6"/><circle cx="184" cy="136" r="3.2" fill="' + u('acier') + '" stroke="#15181b" stroke-width=".6"/>' +
        '<path d="M113 126L177 126L180 139C178 151 165 160 145 161C125 160 112 151 110 139Z" fill="' + u('chrome') + '" stroke="#15181b" stroke-width=".6"/>' +
        '<path d="' + dentsB + '" fill="' + u('dent') + '" stroke="#2e3439" stroke-width=".35"/>' +
        '<g fill="none">' + trait('M126 151L164 151', '#1b1f24', .9) + trait('M126 152.2L164 152.2', '#fff', .5, .35) + '</g>' +
        rivets([[121, 141], [169, 141]]) + '</g>' +
        '<path d="M117 102C129 98 161 98 173 102L175 125L115 125Z" fill="' + u('chrome') + '" stroke="#15181b" stroke-width=".5"/>' +
        '<path d="M145 94C150 97 153 105 152 112C150 115 147 114 145 111C143 114 140 115 138 112C137 105 140 97 145 94Z" fill="#06080a" stroke="#5a636c" stroke-width=".6"/>' +
        '<path d="' + sym('M104 91C108 100 118 104 132 104L137 110L126 117C113 117 104 111 99 101Z', 145) + '" fill="' + u('plaque') + '" stroke="#15181b" stroke-width=".5"/>' +
        '<path d="' + dents + '" fill="' + u('dent') + '" stroke="#2e3439" stroke-width=".35"/>' +
        rct(102, 98, 8, 20, u('acier'), ' rx="1.6" stroke="#15181b" stroke-width=".5"') + rct(180, 98, 8, 20, u('acier'), ' rx="1.6" stroke="#15181b" stroke-width=".5"') +
        '<path d="M98 66C112 57 132 58 145 64C158 58 178 57 192 66L190 74C177 68 160 69 145 75C130 69 113 68 100 74Z" fill="' + u('chrome') + '" stroke="#15181b" stroke-width=".5"/>' +
        '<path d="' + sym('M105 75C113 70 131 70 141 78C144 87 139 98 127 99C114 99 106 90 105 75Z', 145) + '" fill="' + u('orbite') + '" stroke="#c9d0d7" stroke-opacity=".55" stroke-width=".7"/>' +
        optique(124, 85) + optique(166, 85) +
        g({ 'class': 'av-calc' }, g({ 'class': 'sk-balai' }, rct(86, 0, 118, 10, u('scan')) + rct(86, 9.4, 118, .9, '#ffd2c8')));
      var corps = g({ transform: PLACE_VISAGE },
        cercle(145, 84, 132, { fill: u('aura'), 'class': 'av-lueur' }) +
        '<path d="M14 196C30 184 70 178 104 177L120 171L170 171L186 177C220 178 260 184 276 196V250H14Z" fill="' + u('sombre') + '"/>' +
        '<g fill="none" stroke-linecap="round">' + trait(sym('M14 196C30 184 70 178 104 177L120 171', 145), '#b3bbc3', 1, .6) + '</g>' +
        '<path d="' + sym('M60 184L108 178L112 183L64 189Z', 145) + '" fill="' + u('plaque') + '" stroke="#15181b" stroke-width=".5"/>' +
        '<path d="M127 178L163 178L159 222L131 222Z" fill="' + u('chrome') + '" stroke="#15181b" stroke-width=".5"/>' +
        '<path d="' + sym('M70 204L118 200L120 210L72 216Z', 145) + '" fill="' + u('plaque') + '" stroke="#15181b" stroke-width=".5" fill-opacity=".7"/>' +
        rivets([[40, 190], [88, 185], [250, 190], [202, 185]]) +
        g({ 'class': 'av-calc' }, data) +
        '<g fill="none" stroke-linecap="round">' +
        trait(sym(cables, 145), '#101215', 3.3) + trait(sym(cables, 145), '#6f7a85', .8) +
        '<path class="sk-flux av-calc" d="' + sym(cables, 145) + '" stroke="#ff8a78" stroke-width="1.3"/>' +
        trait(sym('M121 163L114 178', 145), '#191c20', 7.6) + trait(sym('M121 163L114 178', 145), '#7f8993', 5.4) +
        trait(sym('M119.8 162.6L112.8 177.6', 145), '#eef2f5', 1.2, .7) +
        trait(sym('M128 149L121 163', 145), '#1a1d21', 3.6) + trait(sym('M128 149L121 163', 145), '#d4dae0', 2.2) + '</g>' +
        [0, 1, 2, 3, 4, 5].map(function (n) { return rct(137, 149 + n * 7.6, 16, 6, u('acier'), ' rx="2" stroke="#131619" stroke-width=".5"'); }).join('') +
        g({ 'class': 'av-pose', style: origine(145, 150) }, g({ 'class': 'av-tete sk-tete', style: origine(145, 150) }, tete)));
      return { defs: defs, fond: fond, corps: ondes(200, 175, 128, RO) + corps };
    },
    css: function (S) {
      return [
        '.sk-glow{transform-box:fill-box;transform-origin:50% 50%;animation:skynet-optique 4.5s ease-in-out infinite}',
        '@keyframes skynet-optique{0%,100%{opacity:.5}50%{opacity:.9}}',
        S.L + '.sk-glow{animation:skynet-optique-e 1.3s ease-in-out infinite}',
        '@keyframes skynet-optique-e{0%,100%{opacity:.85;transform:scale(1)}50%{opacity:1;transform:scale(1.3)}}',
        S.PR + '.sk-glow{animation:skynet-optique-p .5s linear infinite}',
        '@keyframes skynet-optique-p{0%,100%{opacity:.95}50%{opacity:.6}}',
        S.S + '.sk-glow{animation:none;opacity:.9}',
        S.AU + '.sk-glow{opacity:calc(.6 + var(--bouche,0) * .4)}',
        '.sk-oeil{transform-box:view-box;transition:transform .5s}',
        S.L + '.sk-oeil{transform:scale(1.12)}',
        S.PR + '.sk-oeil{animation:avy-saccade .9s steps(1,end) infinite}',
        '@keyframes avy-saccade{0%{transform:translate(0,0)}18%{transform:translate(1.7px,-.3px)}36%{transform:translate(-1.3px,.3px)}52%{transform:translate(.6px,.6px)}70%{transform:translate(-1.8px,-.4px)}86%{transform:translate(1px,.2px)}}',
        '.sk-coeur{opacity:.8;transition:opacity .4s}', S.ACT + '.sk-coeur{opacity:1}',
        '.sk-balai{transform-box:view-box}',
        S.PR + '.sk-balai{animation:skynet-balai 1.9s linear infinite}',
        '@keyframes skynet-balai{0%{transform:translateY(0);opacity:0}8%,90%{opacity:1}100%{transform:translateY(158px);opacity:0}}',
        S.PR + '.sk-d{animation:skynet-data .8s steps(1,end) infinite}',
        S.PR + '.sk-d2{animation-delay:.2s}', S.PR + '.sk-d3{animation-delay:.4s}',
        '@keyframes skynet-data{0%{opacity:1}35%{opacity:.25}60%{opacity:.9}80%{opacity:.4}}',
        '.sk-flux{stroke-dasharray:2 13}', S.PR + '.sk-flux{animation:skynet-flux .7s linear infinite}',
        '@keyframes skynet-flux{to{stroke-dashoffset:-15}}',
        /* micro-rotation mecanique SECHE de la tete (paliers, pas de fondu) */
        S.REP + '.sk-tete{animation:skynet-tete 9s steps(1,end) infinite}',
        '@keyframes skynet-tete{0%,100%{transform:rotate(0)}22%{transform:rotate(1.4deg)}47%{transform:rotate(-.8deg)}71%{transform:rotate(.5deg)}}'
      ].join('\n');
    }
  };

  /* --------------------------------------------------------------- ROBOCOP */
  DESSINS.robocop = {
    dessin: function (k) {
      var R = k.R, u = k.u, i;
      var v = visage(k, {
        forme: 'm', sansYeux: true, sourcil: null, joue: null, fard: null,
        peau: [[0, '#ecc7ad'], [.45, '#d4a283'], [.8, '#a9765a'], [1, '#7a4d38']],
        ombre: '#3a1e12', lum: '#ffe6d6',
        nez: ['#8a5a44', '#fbe0cc', '#7a4a36', '#8a5a44', '#5a3020', '#f8dac6'],
        levres: [[[0, '#a6685c'], [1, '#844c46']], [[0, '#b77a6c'], [1, '#90584e']]], menton: '#e8c0a6'
      });
      /* casque : couvre le haut du visage jusque sous les pommettes */
      var casque = 'M145 4C188 4 210 34 209 74C208 96 204 112 197 124L186 126L182 108L108 108L104 126L93 124C86 112 82 96 81 74C80 34 102 4 145 4Z';
      var visiere = 'M92 74C112 68 178 68 198 74L196 96C176 102 114 102 94 96Z';
      var defs = v.defs +
        fondPlein(k, [[0, '#0c2033'], [.55, '#061018'], [1, '#020407']]) +
        k.rg('titane', ' cx=".38" cy=".25" r=".85"', [[0, '#f4f7fa'], [.25, '#c4cdd6'], [.55, '#7d8a97'], [.8, '#46525e'], [1, '#232a31']]) +
        k.lg('brosse', ' x2="0" y2="1"', [[0, '#d8dee4'], [.5, '#8995a1'], [1, '#3c4650']]) +
        k.lg('visiere', ' x2="0" y2="1"', [[0, '#1c2229'], [.5, '#05070a'], [1, '#14191f']]) +
        k.lg('laser', '', [[0, RO, 0], [.5, '#ffd1c9', 1], [1, RO, 0]]) +
        k.lg('ville', ' x2="0" y2="1"', [[0, '#0e2236'], [1, '#03070c']]) +
        k.clip('cvisiere', '<path d="' + visiere + '"/>');
      /* ville de nuit : immeubles, fenetres allumees */
      var ville = '', fen = '';
      for (i = 0; i < 18; i++) {
        var x = i * 24 - 10 + R() * 8, w = 18 + R() * 20, h = 90 + R() * 170, y = 400 - h;
        ville += rect(x, y, w, h, { fill: i % 2 ? '#0b1a29' : '#102538' });
        for (var j = 0; j < 8; j++) {
          if (R() < .55) continue;
          fen += rect(x + 3 + R() * (w - 6), y + 6 + R() * (h - 20), 2.2, 3, { fill: R() < .7 ? JA : CY, 'class': 'av-scintille',
            style: '--d:' + (3 + R() * 5).toFixed(1) + 's;animation-delay:-' + (R() * 6).toFixed(1) + 's' });
        }
      }
      /* trame de telemetrie : grille vectorielle, reperes */
      var trame = '';
      for (i = 0; i <= 10; i++) trame += ligne(i * 40, 0, i * 40, 400, { stroke: CY, 'stroke-opacity': '.12' }) + ligne(0, i * 40, 400, i * 40, { stroke: CY, 'stroke-opacity': '.12' });
      var reperes = texte(14, 22, 'UNIT-01 // SCAN', { fill: CY, 'fill-opacity': '.7' }) + texte(14, 36, 'THERMAL 34.6°C', { fill: RO, 'fill-opacity': '.7' }) +
        texte(270, 22, 'PATROL 01', { fill: CY, 'fill-opacity': '.7' });
      var fond = rect(0, 0, 400, 400, { fill: u('fond') }) + trame + ville + fen +
        g({ 'font-family': 'ui-monospace, Menlo, Consolas, monospace', 'font-size': 9 }, reperes) +
        g({ 'class': 'av-glisse', style: '--d:9s;--h:400px' }, rect(-400, 0, 3, 400, { fill: CY, 'fill-opacity': '.35' })) +
        g({ 'class': 'av-actif' }, g({ 'class': 'av-tombe', style: '--d:1.6s;--h:420px' }, rect(0, -20, 400, 2, { fill: RO, 'fill-opacity': '.55' })) +
          rect(0, 0, 400, 400, { fill: CY, 'fill-opacity': '.06' }));
      /* reticule de ciblage autour de la tete (ecoute et calcul) */
      var cible = chemin('M60 30v-16h16M214 14h16v16M230 214v16h-16M76 230H60v-16', { fill: 'none', stroke: VE, 'stroke-width': 1.6 }) +
        ligne(145, 6, 145, 18, { stroke: RO, 'stroke-width': 1.2 }) + ligne(145, 222, 145, 234, { stroke: RO, 'stroke-width': 1.2 }) +
        texte(232, 120, 'LOCK', { fill: VE, 'font-size': 7, 'font-family': 'ui-monospace, monospace' });
      var corps = g({ transform: PLACE_VISAGE },
        /* epaules blindees */
        '<path d="M12 200C26 182 70 172 112 170L178 170C220 172 264 182 278 200V250H12Z" fill="' + u('brosse') + '"/>' +
        '<path d="' + sym('M24 200C40 186 76 178 108 176L112 196L30 214Z', 145) + '" fill="' + u('titane') + '" stroke="#2a323a" stroke-width=".8"/>' +
        '<path d="M118 176H172L166 212H124Z" fill="#2c343c" stroke="#5c6772" stroke-width=".8"/>' +
        rivets([[44, 196], [92, 186], [246, 196], [198, 186]], '#c9d2db') +
        '<path d="' + COU + '" fill="#3a434c"/>' +
        '<path d="M126 150H164M124 160H166M124 170H166" stroke="#7d8996" stroke-width="3"/>' +
        g({ 'class': 'av-pose', style: origine(145, 150) },
          g({ 'class': 'av-tete', style: origine(145, 150) },
            v.visage +
            '<path d="' + casque + '" fill="' + u('titane') + '"/>' +
            '<path d="M145 6V66M118 14Q112 40 112 66M172 14Q178 40 178 66" fill="none" stroke="#2c343c" stroke-width="1" stroke-opacity=".7"/>' +
            cercle(83, 92, 13, { fill: u('brosse'), stroke: '#2c343c', 'stroke-width': 1 }) + cercle(207, 92, 13, { fill: u('brosse'), stroke: '#2c343c', 'stroke-width': 1 }) +
            cercle(83, 92, 6, { fill: '#2c343c' }) + cercle(207, 92, 6, { fill: '#2c343c' }) +
            '<path d="' + visiere + '" fill="' + u('visiere') + '" stroke="#0a0d10" stroke-width="1"/>' +
            '<path d="M97 86H193" stroke="' + RO + '" stroke-width="5" stroke-opacity=".25" class="av-lueur"/>' +
            '<path d="M97 86H193" stroke="' + RO + '" stroke-width="1.2"/>' +
            g({ 'clip-path': u('cvisiere') }, g({ 'class': 'rc-laser' }, rect(70, 74, 30, 26, { fill: u('laser') }))) +
            '<path d="M96 76C116 71 174 71 194 76" fill="none" stroke="#9fb3c4" stroke-width=".8" stroke-opacity=".6"/>')) +
        g({ 'class': 'av-ecoute' }, cible) + g({ 'class': 'av-calc' }, cible));
      return { defs: defs, fond: fond, corps: corps };
    },
    css: function (S) {
      return [
        '.rc-laser{transform-box:view-box;animation:robocop-laser 3.2s ease-in-out infinite alternate}',
        '@keyframes robocop-laser{from{transform:translateX(0)}to{transform:translateX(120px)}}',
        S.PR + '.rc-laser{animation-duration:.7s}',
        S.REP + '.av-robocop .av-tete{animation:robocop-tete 11s steps(1,end) infinite}',
        '@keyframes robocop-tete{0%,100%{transform:rotate(0)}40%{transform:rotate(-1.2deg)}70%{transform:rotate(.8deg)}}'
      ].join('\n');
    }
  };

  /* ------------------------------------------------------------------ C-3PO */
  DESSINS.c3po = {
    dessin: function (k) {
      var R = k.R, u = k.u, i;
      var tete = 'M145 10C180 10 200 34 202 66C203 90 199 108 192 122C186 134 176 144 164 148L126 148C114 144 104 134 98 122C91 108 87 90 88 66C90 34 110 10 145 10Z';
      var defs =
        k.lg('fond', ' x2="0" y2="1"', [[0, '#e8ecf0'], [.6, '#c4cbd2'], [1, '#8d969f']]) +
        k.rg('or', ' cx=".38" cy=".25" r=".85"', [[0, '#fff6cf'], [.22, '#f6d77a'], [.5, '#d4a03a'], [.78, '#8f6418'], [1, '#4f340a']]) +
        k.lg('orL', ' x2="0" y2="1"', [[0, '#ffe9a3'], [.45, '#d9a43c'], [.55, '#8f6418'], [1, '#c99232']]) +
        k.rg('oeil', '', [[0, '#fffbe6'], [.35, '#ffe68a'], [.7, JA], [1, '#b8781e']]) +
        k.rg('lueur', '', [[0, '#fff3c0', .9], [.4, JA, .5], [1, JA, 0]]) +
        k.lg('panneau', ' x2="0" y2="1"', [[0, '#ffffff', .95], [1, '#dfe6ec', .9]]);
      /* couloir blanc du Tantive IV : cloisons arrondies retro-eclairees */
      var couloir = '';
      for (i = 0; i < 5; i++) {
        var t = .25 + i * .18, w = 80 + t * 380, h = 100 + t * 340, x = 200 - w / 2, y = 168 - h / 2;
        couloir += rect(x, y, w, h, { rx: f(30 * t), fill: 'none', stroke: '#9aa4ad', 'stroke-width': f(2 + t * 6), 'stroke-opacity': '.55' });
      }
      var lumieres = '';
      for (i = 0; i < 12; i++) {
        var lx = i < 6 ? 10 + i * 10 : 330 + (i - 6) * 10, ly = 130 + (i % 6) * 18;
        lumieres += rect(lx, ly, 6, 12, { rx: 2, fill: '#ffffff', 'class': 'av-pulse', style: '--d:' + (3 + R() * 3).toFixed(1) + 's;animation-delay:-' + (R() * 3).toFixed(1) + 's;--o0:.4;--o1:1' });
      }
      var fond = rect(0, 0, 400, 400, { fill: u('fond') }) + couloir +
        rect(0, 340, 400, 60, { fill: '#7d8790', 'fill-opacity': '.4' }) + lumieres +
        g({ 'class': 'av-actif' }, rect(0, 0, 400, 400, { fill: JA, 'fill-opacity': '.08' }) +
          g({ 'class': 'av-glisse', style: '--d:2.4s;--h:460px' }, rect(-60, 120, 40, 160, { fill: '#ffffff', 'fill-opacity': '.25' })));
      function oeil(cx) {
        return cercle(cx, 84, 20, { fill: u('lueur'), 'class': 'av-lueur' }) +
          cercle(cx, 84, 12, { fill: '#3a2608', stroke: '#6e4c14', 'stroke-width': 1.5 }) +
          g({ 'class': 'c3-oeil' }, cercle(cx, 84, 9.5, { fill: u('oeil') }) +
            /* grille de l'oeil (pupille divisee) */
            '<path d="M' + pt(cx - 9.5, 84) + 'h19M' + pt(cx, 74.5) + 'v19M' + pt(cx - 6.7, 77.3) + 'l13.4 13.4M' + pt(cx + 6.7, 77.3) + 'l-13.4 13.4" stroke="#a46a12" stroke-width=".6" stroke-opacity=".7"/>' +
            cercle(cx, 84, 3, { fill: '#fff6d0' }) + cercle(cx - 3.5, 80.5, 1.6, { fill: '#fff' }));
      }
      var corps = g({ transform: PLACE_VISAGE },
        /* torse dore, plastron et cablage */
        '<path d="M14 204C28 184 72 174 112 172L178 172C218 174 262 184 276 204V250H14Z" fill="' + u('orL') + '"/>' +
        '<path d="M98 180H192L186 230H104Z" fill="' + u('or') + '" stroke="#6e4c14" stroke-width="1"/>' +
        '<path d="M120 192H170M122 204H168M126 216H164" stroke="#6e4c14" stroke-width="1.2" stroke-opacity=".7"/>' +
        cercle(145, 222, 6, { fill: '#5a8fc0', stroke: '#2a3a4a', 'stroke-width': 1 }) +
        /* cou : verins et cables apparents */
        '<path d="M130 140L126 176M160 140L164 176" stroke="#5a5048" stroke-width="5"/>' +
        '<path d="M130 140L126 176M160 140L164 176" stroke="#c9b48a" stroke-width="2"/>' +
        '<path d="M138 144C134 156 140 166 136 176M152 144C156 156 150 166 154 176M145 146V176" fill="none" stroke="#c0392b" stroke-width="1.6"/>' +
        '<path d="M141 146V176M149 146V176" fill="none" stroke="#2c3e50" stroke-width="1.4"/>' +
        g({ 'class': 'av-pose', style: origine(145, 150) },
          g({ 'class': 'av-tete c3-tete', style: origine(145, 150) },
            '<path d="' + tete + '" fill="' + u('or') + '"/>' +
            /* arcade, front et oreilles */
            '<path d="M100 66C116 56 174 56 190 66L188 72C172 64 118 64 102 72Z" fill="#8f6418" fill-opacity=".7"/>' +
            '<path d="M120 30Q145 22 170 30" fill="none" stroke="#fff6cf" stroke-width="2" stroke-opacity=".6"/>' +
            cercle(90, 92, 12, { fill: u('or'), stroke: '#6e4c14', 'stroke-width': 1 }) + cercle(200, 92, 12, { fill: u('or'), stroke: '#6e4c14', 'stroke-width': 1 }) +
            cercle(90, 92, 5, { fill: '#6e4c14' }) + cercle(200, 92, 5, { fill: '#6e4c14' }) +
            oeil(124) + oeil(166) +
            /* nez et fente de la bouche (s'eclaire en parlant) */
            '<path d="M145 92L139 112H151Z" fill="#b8862c" stroke="#6e4c14" stroke-width=".8"/>' +
            rect(127, 120, 36, 12, { rx: 3, fill: '#2a1a05', stroke: '#6e4c14', 'stroke-width': 1 }) +
            g({ 'class': 'av-v-o', style: '--o0:.15' }, rect(129, 122, 32, 8, { rx: 2, fill: JA })) +
            '<path d="M130 124H160M130 126.5H160M130 129H160" stroke="#3a2608" stroke-width=".8"/>' +
            '<path d="M112 136Q145 152 178 136" fill="none" stroke="#6e4c14" stroke-width="1.2"/>')));
      return { defs: defs, fond: fond, corps: ondes(200, 175, 128, JA) + corps };
    },
    css: function (S) {
      return [
        '.c3-oeil{animation:c3po-oeil 5s steps(1,end) infinite}',
        '@keyframes c3po-oeil{0%,100%{opacity:1}61%{opacity:.55}63%{opacity:1}64%{opacity:.6}66%{opacity:1}}',
        S.PR + '.c3-oeil{animation:c3po-oeil .7s steps(1,end) infinite}',
        /* tressaillements robotiques du cou */
        S.REP + '.c3-tete{animation:c3po-tete 7s steps(1,end) infinite}',
        '@keyframes c3po-tete{0%,100%{transform:rotate(0)}18%{transform:rotate(2deg)}19%{transform:rotate(1.6deg)}52%{transform:rotate(-1.4deg)}53%{transform:rotate(-1deg)}80%{transform:translateY(-1px)}}',
        S.L + '.av-c3po .av-pose{transform:rotate(4deg) translateY(2px)}'
      ].join('\n');
    }
  };

  /* =====================================================================
   *  MACHINES — HAL 9000, WOPR, MU/TH/UR 6000, GLaDOS, Baymax, TARS.
   *  Dessinees directement dans la scene 400 x 400.
   * ===================================================================== */
  /* sinusoide horizontale de periode p, sur [x0, x1] */
  function sinus(x0, x1, y, amp, p, ph) {
    var d = '', n = Math.ceil((x1 - x0) / 4);
    for (var i = 0; i <= n; i++) {
      var x = x0 + i * 4;
      d += (i ? 'L' : 'M') + pt(x, y + amp * Math.sin((x / p) * 2 * Math.PI + (ph || 0)));
    }
    return d;
  }
  /* rangee de voyants qui clignotent chacun a leur rythme */
  function voyants(R, x, y, n, pas, w, h, cols, rapide) {
    var s = '';
    for (var i = 0; i < n; i++) {
      s += rect(x + i * pas, y, w, h, { rx: '.6', fill: cols[Math.floor(R() * cols.length)], 'class': 'av-led',
        style: '--d:' + ((rapide ? .25 : 1.2) + R() * (rapide ? .5 : 3)).toFixed(2) + 's;animation-delay:-' + (R() * 3).toFixed(2) + 's' });
    }
    return s;
  }
  var MONO = 'ui-monospace, Menlo, Consolas, monospace';

  /* -------------------------------------------------------------- HAL 9000 */
  DESSINS.hal_9000 = {
    dessin: function (k) {
      var R = k.R, u = k.u, i, j;
      var defs =
        fondPlein(k, [[0, '#1a0a08'], [.6, '#080303'], [1, '#010101']]) +
        k.lg('alu', '', [[0, '#3a3d42'], [.18, '#16181b'], [.5, '#0b0c0e'], [.82, '#16181b'], [1, '#3a3d42']]) +
        k.motif('brosse', 3, 400, '<rect width=".6" height="400" fill="#ffffff" fill-opacity=".035"/>') +
        k.rg('bague', ' cx=".4" cy=".35" r=".7"', [[0, '#f2f4f6'], [.4, '#9aa1a8'], [.75, '#3c4146'], [1, '#c9ced3']]) +
        k.rg('rouge', ' cx=".5" cy=".5" r=".5"', [[0, '#fff6c2'], [.08, '#ffd65c'], [.2, '#ff8a3d'], [.42, '#e0291b'], [.72, '#7a0b06'], [1, '#2a0302']]) +
        k.rg('halo', '', [[0, '#ff6a4a', .55], [.5, RO, .2], [1, RO, 0]]) +
        k.rg('coeur', '', [[0, '#ffffff'], [.4, '#ffe68a', .9], [1, '#ffb347', 0]]) +
        k.motif('grille', 7, 7, '<circle cx="3.5" cy="3.5" r="1.6" fill="#000"/>');
      /* oscilloscope : traces qui defilent (contenu double, boucle sans couture) */
      var osc = '';
      [[90, 18, 120, JA, .35], [310, 14, 80, VE, .3], [345, 9, 50, RO, .3]].forEach(function (o, n) {
        osc += g({ 'class': 'av-glisse', style: '--d:' + (8 + n * 3) + 's;--h:-' + o[2] * 2 + 'px' },
          chemin(sinus(0, 400 + o[2] * 4, o[0], o[1], o[2], n), { fill: 'none', stroke: o[3], 'stroke-width': 1.4, 'stroke-opacity': o[4] }));
      });
      var trame = '';
      for (i = 0; i <= 10; i++) trame += ligne(i * 40, 0, i * 40, 400, { stroke: VE, 'stroke-opacity': '.06' }) + ligne(0, i * 40, 400, i * 40, { stroke: VE, 'stroke-opacity': '.06' });
      /* baies informatiques : grilles de voyants de part et d'autre, SOUS le HUD (ses textes, en haut a
         gauche et a droite, restent lisibles : aucun voyant au-dessus de y = 120) */
      var baies = '';
      for (j = 4; j < 14; j++) {
        baies += voyants(R, 10, 30 + j * 24, 6, 14, 8, 5, [RO, JA, VE, BL]) + voyants(R, 316, 30 + j * 24, 6, 14, 8, 5, [RO, JA, VE, BL]);
      }
      var baiesRapides = '';
      for (j = 4; j < 14; j++) baiesRapides += voyants(R, 10, 30 + j * 24, 6, 14, 8, 5, [RO, JA], true) + voyants(R, 316, 30 + j * 24, 6, 14, 8, 5, [RO, JA], true);
      var fond = rect(0, 0, 400, 400, { fill: u('fond') }) + trame + osc +
        g({ 'class': 'av-repos', 'fill-opacity': '.8' }, baies) +
        g({ 'class': 'av-actif' }, baiesRapides + rect(0, 0, 400, 400, { fill: RO, 'fill-opacity': '.05' }));
      /* platine d'aluminium noir brosse */
      var platine = rect(112, -10, 176, 430, { rx: 10, fill: u('alu') }) + rect(112, -10, 176, 430, { rx: 10, fill: u('brosse') }) +
        rect(112, -10, 176, 430, { rx: 10, fill: 'none', stroke: '#4a4e54', 'stroke-width': 1.2 }) +
        rect(140, 42, 120, 26, { fill: '#050506', stroke: '#2c2f33', 'stroke-width': 1 }) +
        texte(150, 61, 'HAL', { fill: BL, 'font-family': 'Helvetica, Arial, sans-serif', 'font-size': 17, 'font-weight': 700 }) +
        rect(196, 46, 58, 18, { fill: '#2a5b9a' }) +
        texte(202, 61, '9000', { fill: BL, 'font-family': 'Helvetica, Arial, sans-serif', 'font-size': 15, 'font-weight': 700 }) +
        rect(140, 300, 120, 74, { rx: 4, fill: '#1a1c1f' }) + rect(140, 300, 120, 74, { rx: 4, fill: u('grille') });
      var oeil = g({ 'class': 'hal-halo' }, cercle(200, 186, 112, { fill: u('halo') })) +
        cercle(200, 186, 66, { fill: u('bague') }) + cercle(200, 186, 58, { fill: '#050505' }) +
        g({ 'class': 'hal-focus' }, cercle(200, 186, 50, { fill: u('rouge') }) +
          cercle(200, 186, 50, { fill: 'none', stroke: '#2a0302', 'stroke-width': 3 }) +
          cercle(200, 186, 34, { fill: 'none', stroke: '#ff7a5a', 'stroke-width': .8, 'stroke-opacity': '.35' })) +
        g({ 'class': 'av-v-s', style: '--k:.55' }, cercle(200, 186, 11, { fill: u('coeur') })) +
        cercle(200, 186, 4.2, { fill: '#fffbe8' }) +
        /* reflets du verre fisheye */
        chemin(arcD(200, 186, 44, 200, 250), { fill: 'none', stroke: '#fff', 'stroke-width': 5, 'stroke-opacity': '.28', 'stroke-linecap': 'round' }) +
        chemin(arcD(200, 186, 38, 30, 50), { fill: 'none', stroke: '#fff', 'stroke-width': 2.5, 'stroke-opacity': '.18', 'stroke-linecap': 'round' }) +
        ellipse(176, 160, 9, 4, { fill: '#fff', 'fill-opacity': '.35', transform: 'rotate(-40 176 160)' });
      return { defs: defs, fond: fond, corps: platine + ondes(200, 186, 74, RO) + oeil };
    },
    css: function (S) {
      return [
        '.hal-halo{transform-box:view-box;transform-origin:200px 186px;opacity:.55;transition:opacity .6s,transform .6s}',
        S.REP + '.hal-halo{animation:hal-respire 6s ease-in-out infinite}',
        '@keyframes hal-respire{0%,100%{opacity:.4}50%{opacity:.7}}',
        S.L + '.hal-halo{opacity:1;transform:scale(1.15)}',
        S.PR + '.hal-halo{opacity:.85}', S.S + '.hal-halo{opacity:.75}',
        S.AU + '.hal-halo{opacity:calc(.45 + var(--bouche,0) * .55);transition:opacity .08s}',
        /* la mise au point varie pendant le calcul */
        '.hal-focus{transform-box:view-box;transform-origin:200px 186px}',
        S.PR + '.hal-focus{animation:hal-focus 1.6s ease-in-out infinite}',
        '@keyframes hal-focus{0%,100%{transform:scale(1)}30%{transform:scale(.9)}65%{transform:scale(1.06)}}'
      ].join('\n');
    }
  };

  /* ---------------------------------------------------------------- GLADOS */
  DESSINS.glados = {
    dessin: function (k) {
      var R = k.R, u = k.u, i, j;
      var defs =
        /* sous le portrait (le module blanc et sombre de la photo), la salle s'assombrit : il s'en detache */
        k.lg('fond', ' x2="0" y2="1"', k.portrait ? [[0, '#23272b'], [.6, '#16191c'], [1, '#0b0d0f']] : [[0, '#e9ecef'], [.6, '#c9ced3'], [1, '#8e959c']]) +
        k.lg('panneau', ' x2="1" y2="1"', k.portrait ? [[0, '#2c3136'], [1, '#1d2125']] : [[0, '#ffffff'], [1, '#dfe3e7']]) +
        k.rg('coque', ' cx=".35" cy=".3" r=".9"', [[0, '#ffffff'], [.55, '#e2e6ea'], [1, '#9aa2aa']]) +
        k.lg('noir', ' x2="0" y2="1"', [[0, '#4a4f55'], [1, '#16191c']]) +
        k.rg('oeil', '', [[0, '#fffbe0'], [.3, '#ffe58a'], [.65, JA], [1, '#b8781e']]) +
        k.rg('lueur', '', [[0, '#fff3c0', .9], [.35, JA, .5], [1, JA, 0]]);
      /* panneaux modulaires d'Aperture qui s'articulent */
      var panneaux = '';
      for (j = 0; j < 6; j++) {
        for (i = 0; i < 6; i++) {
          var x = i * 68 - 8, y = j * 68 - 8, anim = R() < .3;
          var p = rect(x + 3, y + 3, 62, 62, { rx: 3, fill: u('panneau'), stroke: k.portrait ? '#3d434a' : '#aab1b8', 'stroke-width': 1 });
          panneaux += anim ? g({ 'class': 'av-flotte', style: '--d:' + (5 + R() * 6).toFixed(1) + 's;--h:' + (R() < .5 ? -6 : 6) + 'px;animation-delay:-' + (R() * 6).toFixed(1) + 's' }, p) : p;
        }
      }
      var fond = rect(0, 0, 400, 400, { fill: u('fond') }) + panneaux +
        g({ 'class': 'av-actif' }, rect(0, 0, 400, 400, { fill: JA, 'fill-opacity': '.1' }) +
          g({ 'class': 'av-glisse', style: '--d:2s;--h:480px' }, rect(-80, 0, 50, 400, { fill: '#ffffff', 'fill-opacity': '.4' })));
      /* bras et cables qui descendent du plafond */
      var bras = '<path d="M262 -10C266 40 270 70 254 104C240 132 222 144 214 150" fill="none" stroke="#2a2e33" stroke-width="30" stroke-linecap="round"/>' +
        '<path d="M262 -10C266 40 270 70 254 104C240 132 222 144 214 150" fill="none" stroke="#5a6068" stroke-width="18" stroke-linecap="round"/>' +
        '<path d="M244 -10C246 40 236 80 222 112M282 -10C286 50 284 90 266 120" fill="none" stroke="#1a1d20" stroke-width="5"/>';
      for (i = 0; i < 5; i++) bras += ellipse(258 - i * 4, 30 + i * 22, 17, 6, { fill: '#3a3f45', stroke: '#1a1d20', 'stroke-width': 1 });
      /* le module : coque blanche, ventre sombre, oeil jaune unique */
      var tete = '<path d="M120 160C130 128 176 116 222 126C262 136 286 162 282 196C276 230 236 250 192 248C150 246 116 226 112 196C110 182 114 170 120 160Z" fill="' + u('noir') + '"/>' +
        '<path d="M124 156C138 126 182 116 224 126C258 134 280 156 282 182C252 168 216 160 182 162C156 164 134 170 120 180C118 170 120 162 124 156Z" fill="' + u('coque') + '"/>' +
        '<path d="M134 214C160 232 210 238 248 222" fill="none" stroke="#5a6068" stroke-width="3"/>' +
        cercle(176, 202, 40, { fill: u('lueur'), 'class': 'av-lueur' }) +
        cercle(176, 202, 22, { fill: '#121417', stroke: '#6a7078', 'stroke-width': 2 }) +
        g({ 'class': 'av-v-s', style: '--k:-.45' }, cercle(176, 202, 14, { fill: u('oeil') }) + cercle(176, 202, 5, { fill: '#fffbe8' }));
      /* obturateur : lamelles autour de l'oeil */
      var lam = '';
      for (i = 0; i < 6; i++) {
        var a = i * 60;
        lam += g({ transform: 'rotate(' + a + ' 176 202)' }, chemin('M176 180L188 186L183 190L176 188Z', { fill: '#2a2e33' }));
      }
      var corps = bras + g({ 'class': 'gl-balance' }, tete + g({ 'class': 'gl-iris', style: origine(176, 202) }, lam));
      return { defs: defs, fond: fond, corps: ondes(176, 202, 60, JA) + corps };
    },
    css: function (S) {
      return [
        /* balancement gyroscopique autour de l'accroche */
        '.gl-balance{transform-box:view-box;transform-origin:250px 110px;animation:glados-balance 7s ease-in-out infinite}',
        '@keyframes glados-balance{0%,100%{transform:rotate(0)}30%{transform:rotate(2.6deg)}70%{transform:rotate(-2deg)}}',
        S.L + '.gl-balance{animation:none;transform:rotate(-5deg) translateY(4px);transition:transform .8s}',
        '.gl-iris{transform-box:view-box;transition:transform .5s}',
        S.PR + '.gl-iris{animation:avc-rot 2.2s linear infinite}',
        S.S + '.gl-iris{transform:scale(.9)}'
      ].join('\n');
    }
  };

  /* ---------------------------------------------------------------- BAYMAX */
  DESSINS.baymax = {
    dessin: function (k) {
      var R = k.R, u = k.u, i;
      var defs =
        fondPlein(k, [[0, '#123a2c'], [.55, '#072018'], [1, '#020806']]) +
        k.rg('blanc', ' cx=".4" cy=".3" r=".85"', [[0, '#ffffff'], [.6, '#eef2f4'], [1, '#c3ccd2']]) +
        k.rg('tete', ' cx=".42" cy=".32" r=".8"', [[0, '#ffffff'], [.65, '#f0f3f5'], [1, '#cfd6db']]) +
        k.rg('pictogramme', '', [[0, '#d6ffe6'], [.5, VE], [1, '#2a7a4e']]);
      /* electrocardiogramme : motif periodique de 100 px, defile en boucle */
      function ecg(y, amp, x0, n) {
        var d = 'M' + pt(x0, y);
        for (var p = 0; p < n; p++) {
          var b = x0 + p * 100;
          d += 'L' + pt(b + 34, y) + 'L' + pt(b + 40, y - amp * .2) + 'L' + pt(b + 44, y) + 'L' + pt(b + 48, y + amp * .25) +
            'L' + pt(b + 52, y - amp) + 'L' + pt(b + 56, y + amp * .45) + 'L' + pt(b + 60, y) + 'L' + pt(b + 70, y - amp * .25) +
            'L' + pt(b + 78, y) + 'L' + pt(b + 100, y);
        }
        return d;
      }
      function onde(y, amp, duree, op, w) {
        return g({ 'class': 'av-glisse', style: '--d:' + duree + 's;--h:-100px' },
          chemin(ecg(y, amp, 0, 6), { fill: 'none', stroke: VE, 'stroke-width': w * 4, 'stroke-opacity': op * .25, 'stroke-linejoin': 'round' }) +
          chemin(ecg(y, amp, 0, 6), { fill: 'none', stroke: '#b9ffd2', 'stroke-width': w, 'stroke-opacity': op, 'stroke-linejoin': 'round' }));
      }
      var fond = rect(0, 0, 400, 400, { fill: u('fond') }) + onde(90, 40, 4, .7, 1.6) + onde(320, 28, 6, .45, 1.2) +
        poussieres(R, 34, '#b9ffd2', 1.8) +
        g({ 'class': 'av-actif' }, onde(205, 60, 1.3, .9, 1.8) + rect(0, 0, 400, 400, { fill: VE, 'fill-opacity': '.06' }));
      var corps = '<path d="M30 420C24 330 70 250 200 244C330 250 376 330 370 420Z" fill="' + u('blanc') + '"/>' +
        '<path d="M120 300Q200 284 280 300" fill="none" stroke="#c3ccd2" stroke-width="2" stroke-opacity=".7"/>' +
        /* pictogramme d'etat vert sur le torse */
        g({ transform: 'translate(266 318)' }, cercle(0, 0, 15, { fill: '#ffffff', stroke: '#c3ccd2', 'stroke-width': 1.5 }) +
          g({ 'class': 'av-v-o', style: '--o0:.55' }, cercle(0, 0, 11, { fill: u('pictogramme') }) +
            chemin('M-6 0H6M0 -6V6', { stroke: '#ffffff', 'stroke-width': 3, 'stroke-linecap': 'round' }))) +
        g({ 'class': 'av-pose', style: origine(200, 230) },
          g({ 'class': 'bx-tete', style: origine(200, 236) },
            ellipse(200, 186, 82, 58, { fill: u('tete') }) +
            ellipse(200, 186, 82, 58, { fill: 'none', stroke: '#c3ccd2', 'stroke-width': 1.2 }) +
            ligne(168, 184, 232, 184, { stroke: '#121416', 'stroke-width': 2.4 }) +
            g({ 'class': 'av-cligne', style: '--d:7.5s' }, cercle(166, 184, 10, { fill: '#121416' })) +
            g({ 'class': 'av-cligne', style: '--d:7.5s' }, cercle(234, 184, 10, { fill: '#121416' }))));
      return { defs: defs, fond: fond, corps: ondes(200, 186, 96, VE) + corps };
    },
    css: function (S) {
      return [
        '.bx-tete{transform-box:view-box;animation:baymax-tete 9s ease-in-out infinite}',
        '@keyframes baymax-tete{0%,100%{transform:rotate(0)}40%{transform:rotate(-4deg)}75%{transform:rotate(2deg)}}',
        S.L + '.bx-tete{animation:none;transform:rotate(-12deg);transition:transform .9s cubic-bezier(.3,1.4,.5,1)}',
        S.PR + '.bx-tete{animation:baymax-tete 3s ease-in-out infinite}'
      ].join('\n');
    }
  };

  /* ------------------------------------------------------------------ TARS */
  DESSINS.tars = {
    dessin: function (k) {
      var R = k.R, u = k.u, i;
      var defs =
        k.rg('fond', ' cx=".75" cy=".44" r=".8"', [[0, '#1a1208'], [.5, '#06040a'], [1, '#000']]) +
        k.lg('disque', '', [[0, JA, 0], [.18, '#ffdb8f', .7], [.5, '#fff4d6', 1], [.82, '#ffdb8f', .7], [1, JA, 0]]) +
        k.rg('lueurtrou', '', [[.4, '#000', 1], [.52, '#ffcf7a', .5], [.7, JA, .15], [1, JA, 0]]) +
        k.lg('acier', '', [[0, '#3a3f45'], [.25, '#7c858e'], [.5, '#4a5158'], [.78, '#2a2f34'], [1, '#5a626b']]) +
        k.motif('brosse', 400, 3, '<rect width="400" height=".6" fill="#ffffff" fill-opacity=".05"/>') +
        k.lg('ecran', ' x2="0" y2="1"', [[0, '#0e1a12'], [1, '#04080a']]);
      var gargantua =
        cercle(200, 132, 150, { fill: u('lueurtrou') }) +
        ellipse(200, 132, 200, 30, { fill: 'none', stroke: u('disque'), 'stroke-width': 16 }) +
        /* anneau deforme par la lentille gravitationnelle (passe au-dessus et au-dessous) */
        cercle(200, 132, 74, { fill: 'none', stroke: '#ffdfa0', 'stroke-width': 7, 'stroke-opacity': '.85' }) +
        cercle(200, 132, 74, { fill: 'none', stroke: '#fff7e2', 'stroke-width': 2 }) +
        cercle(200, 132, 64, { fill: '#000' }) +
        chemin('M0 132Q200 118 400 132', { fill: 'none', stroke: u('disque'), 'stroke-width': 12, 'stroke-opacity': '.9' });
      var flux = function (d, o) {
        return ellipse(200, 132, 200, 30, { fill: 'none', stroke: '#fff4d6', 'stroke-width': 2, 'stroke-opacity': o, 'stroke-dasharray': '10 40', 'class': 'av-dash', style: '--d:' + d + 's;--o:-50' });
      };
      /* le trou noir DECENTRE, a droite sous le HUD (jamais derriere ses textes), son disque incline
         (une scene moins symetrique ; le monolithe en masque le bord gauche) */
      /* A GAUCHE, sous le HUD : le voyage -- une geante gazeuse a anneaux (eclairee par le disque du
         trou noir, a droite), un passage sphérique pres d'elle (une bulle qui deforme les etoiles) et,
         plus bas, une station en anneau qui tourne lentement sur elle-meme, vue de biais. Dessins
         originaux : aucune forme recopiee. */
      defs += k.rg('planete', ' cx=".72" cy=".38" r=".85"', [[0, '#f3e2b4'], [.45, '#cdb27a'], [.8, '#6e5a36'], [1, '#2a2116']]) +
        k.rg('passage', ' cx=".42" cy=".38" r=".7"', [[0, '#eaf6ff', .95], [.35, '#9cc4e6', .55], [.75, '#3a5f86', .35], [1, '#0b1626', 0]]);
      var anneau = function (moitie) {
        /* l'anneau en deux moities : celle de derriere (haut) passe sous la planete, l'autre devant */
        var d = moitie ? 'M-62 0A62 12 0 0 0 62 0' : 'M-62 0A62 12 0 0 1 62 0';
        return chemin(d, { fill: 'none', stroke: '#e9d6a6', 'stroke-width': 5, 'stroke-opacity': moitie ? '.8' : '.45' }) +
          chemin(d.replace(/62/g, '52').replace(/12/g, '10'), { fill: 'none', stroke: '#b89a63', 'stroke-width': 2.4, 'stroke-opacity': moitie ? '.75' : '.4' });
      };
      var bandes = '';
      [-12, -4, 5, 13].forEach(function (y, n) {
        bandes += ellipse(0, y, 27, 2 + (n % 2), { fill: '#8a6f45', 'fill-opacity': '.28' });
      });
      var planete = g({ transform: 'translate(66 128) rotate(-16)' },
        anneau(false) + cercle(0, 0, 28, { fill: u('planete') }) +
        g({ 'clip-path': u('clipplanete') }, bandes) +
        /* l'ombre de l'anneau sur la planete */
        ellipse(0, 4, 28, 3, { fill: '#000', 'fill-opacity': '.22' }) + anneau(true));
      defs += k.clip('clipplanete', '<circle cx="0" cy="0" r="28"/>');
      var passage = g({ transform: 'translate(136 88)' },
        cercle(0, 0, 13, { fill: '#000', 'fill-opacity': '.55' }) +
        cercle(0, 0, 11, { fill: u('passage') }) +
        cercle(0, 0, 11.5, { fill: 'none', stroke: '#cfe6ff', 'stroke-width': .8, 'stroke-opacity': '.7' }) +
        g({ 'class': 'av-actif' }, cercle(0, 0, 17, { fill: 'none', stroke: '#9cc4e6', 'stroke-width': 1, 'stroke-opacity': '.5', 'class': 'tars-passage' })));
      var roue = '';
      for (i = 0; i < 12; i++) {
        var a = i * Math.PI / 6;
        roue += g({ transform: 'rotate(' + (i * 30) + ')' },
          rect(-4.2, -33, 8.4, 6, { rx: 1, fill: i % 3 ? '#b7bec5' : '#d9dee2', stroke: '#2a2f34', 'stroke-width': .7 }));
        if (i % 3 === 0) roue += ligne(0, 0, 27 * Math.cos(a), 27 * Math.sin(a), { stroke: '#7c858e', 'stroke-width': 1.2 });
      }
      roue = cercle(0, 0, 29, { fill: 'none', stroke: '#7c858e', 'stroke-width': 1.6 }) + roue +
        cercle(0, 0, 5, { fill: '#c9cfd5', stroke: '#2a2f34', 'stroke-width': .8 });
      var station = g({ transform: 'translate(56 300) rotate(-22) scale(1.25 .58)' },
        g({ 'class': 'tars-station' }, roue)) +
        /* le soleil lointain qu'elle accroche : un reflet qui palpite */
        cercle(74, 285, 1.8, { fill: '#fff6e0', 'class': 'tars-feu' });
      var fond = rect(0, 0, 400, 400, { fill: u('fond') }) + etoiles(R, 70, 0, 0, 400, 400, '#fff6e0', 1) +
        g({ transform: 'translate(100 56) rotate(-17 200 132)' }, gargantua +
          g({ 'class': 'av-repos' }, flux(4, '.6')) +
          g({ 'class': 'av-actif' }, flux(.9, '.9') + cercle(200, 132, 160, { fill: JA, 'fill-opacity': '.07' }))) +
        planete + passage + station;
      /* le monolithe : quatre blocs articules */
      var blocs = '';
      for (i = 0; i < 4; i++) {
        var x = 118 + i * 42;
        var b = rect(x, 168, 38, 260, { fill: u('acier') }) + rect(x, 168, 38, 260, { fill: u('brosse') }) +
          rect(x, 168, 38, 260, { fill: 'none', stroke: '#15181b', 'stroke-width': 1 }) +
          ligne(x + 4, 300, x + 34, 300, { stroke: '#15181b', 'stroke-width': 1 });
        if (i === 1 || i === 2) {
          /* les deux ecrans de donnees */
          var lignes = '';
          for (var j = 0; j < 12; j++) lignes += rect(x + 6, 192 + j * 6, 6 + R() * 20, 2.2, { fill: j % 3 ? JA : VE, 'fill-opacity': '.85' });
          b += rect(x + 4, 180, 30, 56, { rx: 1.5, fill: u('ecran'), stroke: '#0a0c0e', 'stroke-width': 1 }) +
            g({ 'clip-path': u('clip' + i) }, g({ 'class': 'av-tombe', style: '--d:' + (3 + i) + 's;--h:-36px' }, lignes)) +
            g({ 'class': 'av-parle' }, [0, 1, 2, 3, 4].map(function (n) {
              return g({ 'class': 'av-v-sy', style: 'animation-delay:-' + (n * .17).toFixed(2) + 's' }, rect(x + 7 + n * 5, 216, 3.4, 16, { fill: VE }));
            }).join(''));
          defs += k.clip('clip' + i, '<rect x="' + (x + 5) + '" y="181" width="28" height="54"/>');
        }
        blocs += g({ 'class': 'tars-b tars-b' + i }, b);
      }
      return { defs: defs, fond: fond, corps: ondes(200, 230, 100, JA) + blocs };
    },
    css: function (S) {
      return [
        '.tars-b{transform-box:view-box;transition:transform .35s cubic-bezier(.5,0,.2,1)}',
        S.REP + '.tars-b1{animation:tars-repos 8s steps(1,end) infinite}',
        '@keyframes tars-repos{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}',
        S.PR + '.tars-b0,' + S.PR + '.tars-b2{animation:tars-calc 1s steps(1,end) infinite}',
        S.PR + '.tars-b1,' + S.PR + '.tars-b3{animation:tars-calc 1s steps(1,end) infinite;animation-delay:-.5s}',
        '@keyframes tars-calc{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}',
        S.L + '.tars-b0{transform:translateX(-5px)}', S.L + '.tars-b3{transform:translateX(5px)}',
        /* la station tourne sur elle-meme (un tour en 48 s), plus vite quand TARS reflechit */
        '.tars-station{transform-box:view-box;transform-origin:0 0;animation:tars-station 48s linear infinite}',
        S.PR + '.tars-station{animation-duration:16s}',
        '@keyframes tars-station{to{transform:rotate(360deg)}}',
        '.tars-feu{animation:tars-feu 3.2s ease-in-out infinite}',
        '@keyframes tars-feu{0%,100%{opacity:.25}50%{opacity:1}}',
        '.tars-passage{transform-box:fill-box;transform-origin:center;animation:tars-passage 2.4s ease-out infinite}',
        '@keyframes tars-passage{0%{transform:scale(.7);opacity:1}100%{transform:scale(1.5);opacity:0}}'
      ].join('\n');
    }
  };

  /* =====================================================================
   *  LUMIERES — J.A.R.V.I.S., Samantha / OS1, V.I.K.I., Tron, WALL-E,
   *  Daft Punk. Dessines directement dans la scene 400 x 400.
   * ===================================================================== */
  /* sphere en fil de fer : un cercle, des paralleles, des meridiens */
  function sphere(cx, cy, r, col, op) {
    var s = cercle(cx, cy, r, { fill: 'none', stroke: col, 'stroke-width': 1.4, 'stroke-opacity': op });
    for (var i = 1; i < 6; i++) {
      var y = -r + i * r / 3, rx = Math.sqrt(Math.max(0, r * r - y * y));
      s += ellipse(cx, cy + y, rx, rx * .18, { fill: 'none', stroke: col, 'stroke-width': .8, 'stroke-opacity': op * .7 });
    }
    return s;
  }
  function meridiens(cx, cy, r, col, op) {
    var s = '';
    for (var i = 0; i < 6; i++) s += ellipse(cx, cy, r * Math.abs(Math.cos(i * Math.PI / 6)) + .1, r, { fill: 'none', stroke: col, 'stroke-width': .8, 'stroke-opacity': op });
    return s;
  }

  /* L'ATELIER HOLOGRAPHIQUE (sous le portrait de J.A.R.V.I.S. : la sphere de l'image du client) : une salle de
     travail nuit, bleue -- sol en grille fuyante sous le socle, grands cadrans d'interface qui tournent derriere
     la sphere (graduations, arcs, balayage radar), colonnes de releves qui clignotent sur les cotes, nid
     d'abeilles a peine visible, poussieres de lumiere. En activite : cadrans plus vifs et plus rapides, balayage
     plus net. Centre des cadrans = la sphere du portrait (0,391 de l'image a l'echelle 0,88 : 186 px), sol a
     l'horizon du socle. Dessin ORIGINAL : aucun embleme, aucun mot. */
  function atelierHolo(k) {
    var R = k.R, u = k.u, i, B = '#2A8CFF', C = '#5AD3FF', CX = 200, CY2 = 186;
    var defs = fondPlein(k, [[0, '#0b2038'], [.55, '#05101e'], [1, '#01050b']]) +
      k.motif('ruche', 24, 41.6, '<path d="M12 0L24 6.9V20.8L12 27.7L0 20.8V6.9ZM12 27.7V41.6" fill="none" stroke="' + B + '" stroke-width=".6"/>');
    /* les cadrans : graduations (longues tous les 30 degres), arcs coupes, crochets */
    function graduations(r, n, long) {
      var d = '';
      for (var j = 0; j < n; j++) {
        var a = j * 2 * Math.PI / n, l = j % (n / 12) === 0 ? long : long * 0.4;
        d += 'M' + pt(r * Math.cos(a), r * Math.sin(a)) + 'L' + pt((r - l) * Math.cos(a), (r - l) * Math.sin(a));
      }
      return chemin(d, { stroke: C, 'stroke-width': .8, fill: 'none' });
    }
    function arcs(r, l, w, op) {
      var d = '';
      l.forEach(function (x) { d += arcD(0, 0, r, x[0], x[1]); });
      return chemin(d, { fill: 'none', stroke: C, 'stroke-width': w, 'stroke-opacity': op, 'stroke-linecap': 'round' });
    }
    var cadran1 = g({ opacity: '.32' }, graduations(152, 72, 9) + cercle(0, 0, 152, { fill: 'none', stroke: B, 'stroke-width': .6 }));
    var cadran2 = arcs(132, [[-20, 32], [70, 118], [160, 212], [250, 298]], 2.2, '.3') + arcs(126, [[0, 360]], .5, '.18');
    var cadran3 = arcs(174, [[-60, -20], [-14, -8], [40, 95], [120, 128], [200, 262]], 1.2, '.22');
    for (i = 0; i < 4; i++) cadran3 += g({ transform: 'rotate(' + (i * 90 + 45) + ')' }, chemin('M168 -6L176 0L168 6', { fill: 'none', stroke: C, 'stroke-opacity': '.35', 'stroke-width': 1 }));
    /* le balayage radar : un rayon vif et sa trainee de rayons qui s'eteignent */
    var balai = '';
    for (i = 0; i < 14; i++) {
      var ab = -i * 0.035;
      balai += ligne(0, 0, 170 * Math.cos(ab), 170 * Math.sin(ab), { stroke: C, 'stroke-width': i ? 1.4 : 1.2, 'stroke-opacity': f(i ? 0.22 * Math.pow(1 - i / 14, 2) : 0.7) });
    }
    function cadrans(v, op) {
      return g({ transform: 'translate(' + CX + ' ' + CY2 + ')', opacity: op },
        tourne(0, 0, 90 / v, cadran1) + tourne(0, 0, 40 / v, cadran2, true) + tourne(0, 0, 120 / v, cadran3) +
        g({ opacity: '.6' }, tourne(0, 0, 9 / v, balai)));
    }
    /* les colonnes de releves : des barres de longueurs tirees au sort, chacune a son rythme */
    function releves(x0, sens) {
      var s2 = '';
      for (var j = 0; j < 16; j++) {
        var y = 112 + j * 11, l = 8 + R() * 30;
        s2 += rect(sens > 0 ? x0 : x0 - l, y, l, 2.2, { fill: j % 5 === 0 ? C : B, 'class': 'av-pulse',
          style: '--d:' + (1.2 + R() * 2.6).toFixed(1) + 's;animation-delay:-' + (R() * 3).toFixed(1) + 's;--o0:.12;--o1:.55' });
      }
      return s2 + rect(sens > 0 ? x0 - 5 : x0 + 3, 108, 2, 180, { fill: C, 'fill-opacity': '.25' });
    }
    var sol = solGrille(318, B, '.13', 5, 58);
    var fond = rect(0, 0, 400, 400, { fill: u('fond') }) +
      rect(0, 0, 400, 300, { fill: u('ruche'), opacity: '.07' }) + sol +
      cadrans(1, '1') + releves(20, 1) + releves(380, -1) + poussieres(R, 20, C, 0.9) +
      g({ 'class': 'av-actif' }, cadrans(3, '.9') + rect(0, 0, 400, 400, { fill: B, 'fill-opacity': '.05' }));
    return { defs: defs, fond: fond };
  }

  /* --------------------------------------------------------------- JARVIS */
  DESSINS.jarvis = {
    dessin: function (k) {
      var R = k.R, u = k.u, i;
      /* sous un portrait (la sphere de l'image du client), l'atelier holographique ; le personnage dessine reste
         dessous, pour un portrait absent */
      var at = k.portrait ? atelierHolo(k) : null;
      var defs = (at ? at.defs : fondPlein(k, [[0, '#12161f'], [.55, '#070a10'], [1, '#020305']])) +
        k.rg('coeur', '', [[0, '#ffffff', .95], [.25, '#ffe9b8', .7], [.6, JA, .25], [1, JA, 0]]) +
        k.rg('bleu', '', [[0, '#dff4ff', .6], [.5, CY, .18], [1, CY, 0]]);
      /* grille holographique doree : sol et voute en fil de fer */
      var grille = solGrille(250, JA, '.22', 6, 64);
      for (i = 0; i < 9; i++) grille += chemin('M0 ' + (20 + i * 26) + 'Q200 ' + (60 + i * 22) + ' 400 ' + (20 + i * 26), { fill: 'none', stroke: JA, 'stroke-opacity': '.08' });
      /* reacteur Arc en fil de fer, en rotation lente derriere */
      var arc = cercle(0, 0, 150, { fill: 'none', stroke: JA, 'stroke-opacity': '.25', 'stroke-width': 2 }) +
        cercle(0, 0, 118, { fill: 'none', stroke: JA, 'stroke-opacity': '.2', 'stroke-width': 1, 'stroke-dasharray': '4 6' });
      for (i = 0; i < 10; i++) {
        var a = i * 36 * Math.PI / 180;
        arc += chemin('M' + pt(118 * Math.cos(a - .12), 118 * Math.sin(a - .12)) + 'L' + pt(150 * Math.cos(a - .08), 150 * Math.sin(a - .08)) +
          'L' + pt(150 * Math.cos(a + .08), 150 * Math.sin(a + .08)) + 'L' + pt(118 * Math.cos(a + .12), 118 * Math.sin(a + .12)) + 'Z',
          { fill: 'none', stroke: JA, 'stroke-opacity': '.3' });
      }
      arc += chemin('M0 -96L83 48L-83 48Z', { fill: 'none', stroke: JA, 'stroke-opacity': '.22' });
      var fond = at ? at.fond : rect(0, 0, 400, 400, { fill: u('fond') }) + grille +
        g({ transform: 'translate(200 180)' }, tourne(0, 0, 60, arc)) + poussieres(R, 26, JA, 1.2) +
        g({ 'class': 'av-actif' }, g({ transform: 'translate(200 180)' }, tourne(0, 0, 8, arc, true)) + rect(0, 0, 400, 400, { fill: JA, 'fill-opacity': '.05' }));
      /* anneaux orbitaux : chacun incline, tourne dans son plan */
      function anneaux(vit) {
        var s = '';
        [[118, 34, -18, CY, 14], [104, 28, 26, JA, 10], [132, 22, 64, BL, 18], [92, 18, -54, JA, 8]].forEach(function (o, n) {
          s += g({ transform: 'translate(200 180) rotate(' + o[2] + ')' },
            tourne(0, 0, o[4] / vit, ellipse(0, 0, o[0], o[1], { fill: 'none', stroke: o[3], 'stroke-width': 1.6, 'stroke-opacity': '.75', 'stroke-dasharray': (n % 2 ? '50 14 4 14' : '90 12') }) +
              cercle(o[0], 0, 3, { fill: o[3] }), n % 2));
        });
        return s;
      }
      var holo = cercle(200, 180, 120, { fill: u('bleu') }) +
        g({ 'class': 'jv-sphere', style: origine(200, 180) }, sphere(200, 180, 64, CY, .6) + tourne(200, 180, 30, meridiens(200, 180, 64, CY, .45))) +
        cercle(200, 180, 40, { fill: u('coeur'), 'class': 'av-lueur' }) +
        g({ 'class': 'av-v-s', style: '--k:.35' }, cercle(200, 180, 22, { fill: 'none', stroke: '#fff3d6', 'stroke-width': 2 })) +
        g({ 'class': 'av-parle' }, [0, 1, 2].map(function (n) {
          return g({ 'class': 'jv-onde', style: origine(200, 180) + ';animation-delay:-' + (n * .5) + 's' }, cercle(200, 180, 70, { fill: 'none', stroke: JA, 'stroke-width': 2 }));
        }).join('')) +
        g({ 'class': 'av-hors-calc' }, anneaux(1)) + g({ 'class': 'av-calc' }, anneaux(4));
      return { defs: defs, fond: fond, corps: ondes(200, 180, 140, CY) + holo };
    },
    css: function (S) {
      return [
        '.jv-sphere{transform-box:view-box;animation:jarvis-sphere 6s ease-in-out infinite}',
        '@keyframes jarvis-sphere{0%,100%{transform:scale(1)}50%{transform:scale(1.03)}}',
        '.jv-onde{transform-box:view-box;opacity:0}',
        S.S + '.jv-onde{animation:jarvis-onde 1.5s ease-out infinite}',
        '@keyframes jarvis-onde{0%{transform:scale(.6);opacity:.9}100%{transform:scale(2.2);opacity:0}}'
      ].join('\n');
    }
  };

  /* ----------------------------------------------------------------- WALL-E */
  DESSINS.walle = {
    dessin: function (k) {
      var R = k.R, u = k.u, i;
      var defs =
        k.lg('fond', ' x2="0" y2="1"', [[0, '#04060f'], [.6, '#0b1024'], [1, '#2a1c10']]) +
        k.lg('jaune', ' x2="0" y2="1"', [[0, '#f0c25a'], [.5, '#d49a2e'], [1, '#8a5a1c']]) +
        k.lg('acier', '', [[0, '#5a6068'], [.5, '#b9c0c7'], [1, '#4a5058']]) +
        k.rg('boitier', ' cx=".4" cy=".3" r=".8"', [[0, '#d2d6da'], [.6, '#8a9198'], [1, '#4a5056']]) +
        k.rg('lentille', ' cx=".4" cy=".35" r=".6"', [[0, '#3a4a58'], [.5, '#10161c'], [1, '#020304']]) +
        k.motif('rouille', 9, 7, '<circle cx="2" cy="2" r="1.2" fill="#6a3c14" fill-opacity=".35"/><circle cx="6" cy="5" r=".8" fill="#4a2a0c" fill-opacity=".3"/>');
      /* le fond : un crepuscule de poussiere sur une ville abandonnee -- ciel ambre voile, soleil bas
         qui palpite derriere la brume, tours de cubes compactes empiles au loin (plus pales, donc plus
         lointaines, a mesure qu'elles s'eloignent), bandes de brume qui derivent, poussieres qui montent.
         Dessin original : aucune forme recopiee. */
      defs += k.lg('ciel', ' x2="0" y2="1"', [[0, '#120d0b'], [.38, '#3b2614'], [.7, '#8a5a26'], [.86, '#c08640'], [1, '#3a2512']]) +
        k.rg('soleil', '', [[0, '#ffe6b0', .95], [.25, '#f6c070', .55], [.6, '#d98c38', .18], [1, '#d98c38', 0]]) +
        k.lg('brume', '', [[0, '#e0a860', 0], [.3, '#e0a860', .22], [.5, '#f0c080', .3], [.7, '#e0a860', .22], [1, '#e0a860', 0]]);
      var Rv = graine(4207);
      var tour = function (x, w, base, n, col, op) {
        var t = '', y = base;
        for (var j = 0; j < n; j++) {
          var cw = w * (.82 + Rv() * .3), ch = w * (.62 + Rv() * .22), cx = x + (Rv() - .5) * w * .22;
          y -= ch;
          t += rect(cx - cw / 2, y, cw, ch, { fill: col, 'fill-opacity': op, stroke: '#120a05', 'stroke-opacity': f(op * .6), 'stroke-width': .8 });
          if (Rv() < .5) t += ligne(cx - cw / 2 + 2, y + ch * .5, cx + cw / 2 - 2, y + ch * .5, { stroke: '#120a05', 'stroke-opacity': f(op * .35), 'stroke-width': .6 });
        }
        return t;
      };
      var villes = '';
      [[18, 26, 362, 9, '#6e4a26', .55], [372, 30, 362, 8, '#6e4a26', .55], [-6, 34, 372, 7, '#4a2f17', .8],
       [58, 22, 368, 6, '#5a3a1c', .7], [338, 24, 368, 6, '#5a3a1c', .7], [406, 36, 374, 8, '#3a2410', .9],
       [96, 18, 370, 4, '#6e4a26', .5], [306, 18, 370, 4, '#6e4a26', .5]].forEach(function (t) {
        villes += tour(t[0], t[1], t[2], t[3], t[4], t[5]);
      });
      var brume = function (y, h, d) {
        return g({ 'class': 'we-brume', style: '--d:' + d + 's' },
          rect(-400, y, 800, h, { fill: u('brume') }) + rect(400, y, 800, h, { fill: u('brume') }));
      };
      /* le sol remonte de 30 px (09/12/2026) : le bas des chenilles du portrait tombe a 340 px de la carte
         (echelle 0,78, dy -0,1) ; la dune du premier plan passe a 336 px sous lui, une ombre de contact
         sous les chenilles (x 77 a 325 px, mesures sur l'alpha du portrait) : il pose au sol, il ne vole plus */
      var fond = rect(0, 0, 400, 400, { fill: u('ciel') }) + etoiles(R, 40, 0, 0, 400, 140, '#fff0d0', .9) +
        g({ transform: 'translate(0 -30)' },
          g({ 'class': 'we-soleil', style: origine(292, 296) }, cercle(292, 296, 96, { fill: u('soleil') })) +
          villes + brume(300, 40, 70) + brume(338, 30, 46) +
          chemin('M0 372Q60 360 130 368T260 364T400 370V440H0Z', { fill: '#2a1a0c' }) +
          chemin('M0 386Q90 376 190 384T400 382V440H0Z', { fill: '#1a1008' })) +
        '<ellipse class="we-ombre" cx="201" cy="341" rx="134" ry="7" fill="#0c0703" fill-opacity=".6"/>' +
        poussieres(R, 34, '#f0c27a', 1.4) +
        g({ 'class': 'av-actif' }, poussieres(graine(31), 30, '#ffe2a0', 1.8) + rect(0, 0, 400, 400, { fill: JA, 'fill-opacity': '.05' }));
      function oeil(cx, cls, rot) {
        return g({ transform: 'rotate(' + rot + ' ' + cx + ' 150)' },
          g({ 'class': 'we-oeil ' + cls, style: origine(cx, 176) },
            '<path d="M' + pt(cx - 40, 130) + 'L' + pt(cx + 34, 124) + 'Q' + pt(cx + 44, 124) + ' ' + pt(cx + 44, 134) + 'L' + pt(cx + 42, 168) +
            'Q' + pt(cx + 42, 178) + ' ' + pt(cx + 32, 178) + 'L' + pt(cx - 30, 178) + 'Q' + pt(cx - 42, 178) + ' ' + pt(cx - 42, 166) + 'Z" fill="' + u('boitier') + '" stroke="#2a2e33" stroke-width="1.5"/>' +
            cercle(cx, 152, 21, { fill: '#1a1d21' }) +
            g({ 'class': 'av-cligne', style: '--d:6s' }, cercle(cx, 152, 17, { fill: u('lentille') }) +
              cercle(cx + 5, 147, 4.5, { fill: '#ffffff', 'fill-opacity': '.8' }) + cercle(cx - 6, 158, 2, { fill: '#ffffff', 'fill-opacity': '.5' }))));
      }
      /* jauge de charge solaire : segments verts */
      var jauge = rect(252, 300, 22, 62, { rx: 3, fill: '#2a2e33', stroke: '#15181b', 'stroke-width': 1 }), seg = '';
      for (i = 0; i < 6; i++) seg += rect(256, 352 - i * 9.4, 14, 6.6, { rx: 1, fill: VE, 'class': 'we-seg', style: 'animation-delay:-' + (i * .25).toFixed(2) + 's' });
      jauge += g({ 'class': 'av-v-o', style: '--o0:.85' }, seg);
      var corps =
        /* chassis et chenilles */
        rect(110, 274, 180, 140, { rx: 6, fill: u('jaune') }) + rect(110, 274, 180, 140, { rx: 6, fill: u('rouille') }) +
        rect(110, 274, 180, 140, { rx: 6, fill: 'none', stroke: '#5a3a14', 'stroke-width': 2 }) +
        rect(126, 288, 112, 60, { rx: 4, fill: 'none', stroke: '#8a5a1c', 'stroke-width': 2 }) + jauge +
        rect(70, 380, 260, 40, { rx: 18, fill: '#2a2c30', stroke: '#15181b', 'stroke-width': 2 }) +
        /* cou articule */
        '<path d="M200 274V214" stroke="' + u('acier') + '" stroke-width="12" stroke-linecap="round"/>' +
        '<path d="M200 214L200 192" stroke="#3a3f45" stroke-width="16" stroke-linecap="round"/>' +
        g({ 'class': 'av-pose', style: origine(200, 214) },
          g({ 'class': 'av-tete', style: origine(200, 214) },
            rect(178, 172, 44, 18, { rx: 6, fill: '#4a5056' }) + oeil(152, 'we-g', -6) + oeil(248, 'we-d', 6)));
      return { defs: defs, fond: fond, corps: ondes(200, 160, 120, JA) + corps };
    },
    css: function (S) {
      return [
        /* inclinaisons independantes des deux optiques */
        '.we-oeil{transform-box:view-box;transition:transform .6s cubic-bezier(.3,1.4,.5,1)}',
        S.REP + '.we-g{animation:walle-g 7s ease-in-out infinite}', S.REP + '.we-d{animation:walle-d 8s ease-in-out infinite}',
        '@keyframes walle-g{0%,100%{transform:rotate(0)}40%{transform:rotate(-8deg)}60%{transform:rotate(-8deg)}}',
        '@keyframes walle-d{0%,100%{transform:rotate(0)}55%{transform:rotate(10deg)}75%{transform:rotate(10deg)}}',
        S.L + '.we-g{transform:rotate(12deg) translateY(-6px)}', S.L + '.we-d{transform:rotate(-12deg) translateY(-6px)}',
        S.PR + '.we-g{animation:walle-calc .9s ease-in-out infinite}', S.PR + '.we-d{animation:walle-calc .9s ease-in-out infinite reverse}',
        '@keyframes walle-calc{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}',
        '.we-seg{animation:walle-charge 3s steps(1,end) infinite}',
        /* le fond : brume qui derive, soleil qui palpite derriere elle (plus vite quand il reflechit) */
        '.we-brume{transform-box:view-box;animation:walle-brume var(--d,60s) linear infinite}',
        '@keyframes walle-brume{to{transform:translateX(-400px)}}',
        '.we-soleil{transform-box:view-box;animation:walle-soleil 9s ease-in-out infinite}',
        S.PR + '.we-soleil{animation-duration:3s}',
        '@keyframes walle-soleil{0%,100%{opacity:.85;transform:scale(1)}50%{opacity:1;transform:scale(1.06)}}',
        '@keyframes walle-charge{0%,60%{opacity:1}61%,100%{opacity:.25}}'
      ].join('\n');
    }
  };

  /* ------------------------------------------------------------- DAFT PUNK */
  DESSINS.daft_punk = {
    dessin: function (k) {
      var R = k.R, u = k.u, i;
      var COULS = [BL, VE, JA, RO, CY, VI];
      var defs =
        fondPlein(k, [[0, '#14081e'], [.55, '#07030c'], [1, '#000']]) +
        k.rg('argent', ' cx=".35" cy=".25" r=".9"', [[0, '#ffffff'], [.3, '#cfd5db'], [.6, '#7c8690'], [1, '#2a3036']]) +
        k.rg('or', ' cx=".35" cy=".25" r=".9"', [[0, '#fff5cf'], [.3, '#f2cc6a'], [.62, '#a8761c'], [1, '#4a3008']]) +
        k.lg('noir', ' x2="0" y2="1"', [[0, '#1a1c20'], [.5, '#050506'], [1, '#121418']]) +
        k.lg('cuir', ' x2="0" y2="1"', [[0, '#1c1c1e'], [1, '#050505']]);
      /* pyramide laser (Alive 2007) */
      var pyr = '<path d="M200 40L392 330H8Z" fill="none" stroke="' + CY + '" stroke-width="2" stroke-opacity=".5"/>';
      for (i = 1; i < 8; i++) {
        var y = 40 + i * 36.25, dx = (y - 40) * 192 / 290;
        pyr += ligne(200 - dx, y, 200 + dx, y, { stroke: COULS[i % 6], 'stroke-opacity': '.35', 'stroke-width': 1.2 });
      }
      for (i = 0; i < 11; i++) pyr += ligne(200, 40, 8 + i * 38.4, 330, { stroke: CY, 'stroke-opacity': '.12' });
      function lasers(duree, op) {
        var s = '';
        for (var n = 0; n < 12; n++) {
          var a = -70 + n * 13 + R() * 6;
          s += g({ 'class': 'av-pulse', style: '--d:' + (duree + R() * duree).toFixed(1) + 's;animation-delay:-' + (R() * 3).toFixed(1) + 's;--o0:0;--o1:' + op },
            ligne(200, 40, 200 + 520 * Math.sin(a * Math.PI / 180), 40 + 520 * Math.cos(a * Math.PI / 180), { stroke: COULS[n % 6], 'stroke-width': 1.6 }));
        }
        return s;
      }
      var fond = rect(0, 0, 400, 400, { fill: u('fond') }) + g({ 'class': 'av-repos' }, pyr) + lasers(3, '.5') +
        g({ 'class': 'av-actif' }, g({ 'class': 'av-pulse', style: '--d:.8s;--o0:.4;--o1:1' }, pyr) + lasers(.6, '.9'));
      /* matrice de LED de la visiere : colonnes qui montent en egaliseur */
      function matrice(x, y, cols, rangs, pas) {
        var s = '';
        for (var c = 0; c < cols; c++) {
          var col = '';
          for (var r = 0; r < rangs; r++) col += rect(x + c * pas, y + r * pas, pas - 1.4, pas - 1.4, { rx: '.6' });
          s += g({ 'class': 'dp-col', fill: COULS[c % 6], style: 'animation-delay:-' + (R() * 2).toFixed(2) + 's;--k:' + f(.5 + R() * .9) }, col);
        }
        return s;
      }
      /* Thomas : chrome argente, visiere en bande */
      var thomas = g({ transform: 'translate(-6 0)' },
        '<path d="M70 420C74 350 100 324 128 318C156 324 182 350 186 420Z" fill="' + u('cuir') + '"/>' +
        ellipse(128, 190, 66, 86, { fill: u('argent') }) +
        '<path d="M70 160C90 148 166 148 186 160L184 222C164 234 92 234 72 222Z" fill="' + u('noir') + '"/>' +
        matrice(80, 168, 12, 6, 8.6) +
        '<path d="M86 118Q128 98 170 118" fill="none" stroke="#ffffff" stroke-width="5" stroke-opacity=".45" stroke-linecap="round"/>' +
        rect(118, 268, 20, 30, { fill: '#5a6068' }));
      /* Guy-Manuel : or, visiere en goutte */
      var guy = g({ transform: 'translate(6 0)' },
        '<path d="M214 420C218 350 244 324 272 318C300 324 326 350 330 420Z" fill="' + u('cuir') + '"/>' +
        ellipse(272, 192, 64, 84, { fill: u('or') }) +
        '<path d="M214 150C240 132 304 132 330 150L322 206C300 236 244 236 222 206Z" fill="' + u('noir') + '"/>' +
        matrice(230, 158, 10, 5, 8.6) +
        '<path d="M232 114Q272 96 312 114" fill="none" stroke="#fff8e0" stroke-width="5" stroke-opacity=".5" stroke-linecap="round"/>' +
        rect(262, 270, 20, 30, { fill: '#8a6420' }));
      var corps = g({ 'class': 'av-pose', style: origine(200, 300) }, thomas + guy);
      return { defs: defs, fond: fond, corps: ondes(200, 190, 140, VI) + corps };
    },
    css: function (S) {
      return [
        '.dp-col{transform-box:fill-box;transform-origin:50% 100%;opacity:.85;animation:daftpunk-eq 2.4s ease-in-out infinite}',
        '@keyframes daftpunk-eq{0%,100%{transform:scaleY(.2)}50%{transform:scaleY(.6)}}',
        S.L + '.dp-col{animation:daftpunk-eq 1.2s ease-in-out infinite}',
        S.PR + '.dp-col{animation:daftpunk-calc .45s steps(2,end) infinite}',
        '@keyframes daftpunk-calc{0%{transform:scaleY(1)}50%{transform:scaleY(.15)}100%{transform:scaleY(.7)}}',
        S.S + '.dp-col{animation:daftpunk-parle 1.1s linear infinite}',
        kfParole('daftpunk-parle', function (v) { return 'transform:scaleY(calc(.12 + ' + v + ' * var(--k,1)))'; }),
        S.AU + '.dp-col{animation:none;transform:scaleY(calc(.12 + var(--bouche,0) * var(--k,1)));transition:transform .08s linear}'
      ].join('\n');
    }
  };

  /* =====================================================================
   *  CSS COMMUN — etats, voix, mouvements generiques
   * ===================================================================== */
  /* profil de parole irregulier : 7 ouvertures par cycle (~6-7 Hz a 1,1 s) */
  var PAROLE = [[0, 0], [7, .55], [13, .15], [21, .8], [27, .25], [34, .6], [40, .05], [48, .9], [55, .3], [62, .7],
    [68, .1], [76, .55], [83, .2], [91, .75], [100, 0]];
  function kfParole(nom, prop) {
    return '@keyframes ' + nom + '{' + PAROLE.map(function (p) { return p[0] + '%{' + prop(p[1]) + '}'; }).join('') + '}';
  }
  function selecteurs(A) {
    return {
      L: A('[data-etat="listening"]') + ' ', PR: A('[data-etat="processing"]') + ' ',
      S: A('[data-etat="speaking"]') + ' ', AU: A('[data-etat="speaking"][data-audio]') + ' ',
      ACT: A('[data-etat]') + ' ', REP: A(':not([data-etat])') + ' '
    };
  }
  function cssCommun(S) {
    return [
      '.av-svg{display:block;width:100%;height:100%}',
      /* PORTRAIT DETOURE (photo du catalogue) pose sur le fond anime dessine : il remplace le
         personnage dessine des qu'il est charge ; sans lui (fichier absent, rendu « Vectoriel »)
         le dessin reste. Le cadrage (echelle, decalage) vient du catalogue. */
      '.av-portrait{position:absolute;inset:0;z-index:1;pointer-events:none;transform-origin:50% 100%;'
        + 'transform:translateY(var(--pdy,0%)) scale(var(--pech,1))}',
      '.av-portrait[data-ko]{display:none}',
      /* LE TORSE QUI RESPIRE : l'image deformee (WebGL) remplace la photo fixe, qui reste la source des calques */
      '.av-chair{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;'
        + 'filter:drop-shadow(0 0 7px var(--av-lueur-portrait,rgba(0,0,0,0)))}',
      '.av-portrait-in[data-chair]>img{opacity:0!important}',
      '.av-calque{position:absolute;inset:0;pointer-events:none;transform-origin:0 0}',
      /* l'HOLOGRAMME VIVANT (`portrait.holo`) : un canevas sur tout le cadre ; des qu'il tourne, l'image fixe
         (la meme sphere a l'instant zero) s'efface sous lui ; une sphere sur PHOTO (`photo`) garde son image */
      '.av-holo{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;'
        + 'filter:drop-shadow(0 0 3px var(--av-lueur-portrait,rgba(0,0,0,0)))}',
      '.av-portrait[data-holo-vivant="cache"] .av-portrait-in>img{opacity:0!important}',
      /* un cadre CARRE, cale en bas : l'image, ses reflets et sa bouche y partagent le meme repere */
      '.av-portrait-in{position:absolute;left:0;right:0;bottom:0;aspect-ratio:1/1;transform-origin:50% 72%;'
        + 'will-change:transform;animation:avc-psouffle 5.6s ease-in-out infinite}',
      '.av-portrait img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%;'
        + 'opacity:0;transition:opacity .35s ease;-webkit-user-drag:none;user-select:none;'
        + 'filter:drop-shadow(0 0 7px var(--av-lueur-portrait,rgba(0,0,0,0)))}',
      /* SYNTHESE LABIALE : un canevas pose sur la bouche de la photo, redessine a chaque image
         pendant que l'avatar parle (voir `animerLevres`). Ses bords se fondent : il ne montre
         que ce qui bouge. */
      '.av-levres{position:absolute;pointer-events:none;opacity:0;'
        + '-webkit-mask-image:radial-gradient(ellipse 50% 50% at 50% 46%,#000 82%,transparent 100%);'
        + 'mask-image:radial-gradient(ellipse 50% 50% at 50% 46%,#000 82%,transparent 100%)}',
      '.av-portrait[data-pret] .av-levres{opacity:1}',
      '.av-portrait[data-pret] img{opacity:1}',
      '.av-portrait svg{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .35s ease}',
      '.av-portrait[data-pret] svg{opacity:.55}', S.ACT + '.av-portrait[data-pret] svg{opacity:.95}',
      '.av-scene:has(.av-portrait[data-pret]) .av-svg .av-corps,.av-scene:has(.av-portrait[data-pret]) .av-svg .av-dessus{visibility:hidden}',
      '@keyframes avc-psouffle{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-1.6px) scale(1.006)}}',
      S.L + '.av-portrait-in{animation:avc-pecoute 2.6s ease-in-out infinite}',
      '@keyframes avc-pecoute{0%,100%{transform:scale(1.014)}50%{transform:scale(1.022)}}',
      S.PR + '.av-portrait-in{animation:avc-pcalcul .9s steps(1,end) infinite}',
      '@keyframes avc-pcalcul{0%,100%{opacity:1;transform:translateX(0)}22%{opacity:.66;transform:translateX(-2px)}'
        + '24%{opacity:1;transform:translateX(0)}61%{opacity:.78;transform:translateX(1.5px)}63%{opacity:1;transform:translateX(0)}}',
      S.S + '.av-portrait-in{animation:avc-pparle 1.1s ease-in-out infinite}',
      '@keyframes avc-pparle{0%,100%{transform:scale(1)}30%{transform:scale(1.009)}55%{transform:scale(1.003)}80%{transform:scale(1.011)}}',
      S.AU + '.av-portrait-in{animation:none;transform:scale(calc(1 + var(--bouche,0) * .005))}',
      /* LE CORPS (`animerCorps`) pilote le cadre a l'horloge : plus d'animation CSS (repli seulement
         sans script) ; en reflexion, le seul scintillement « calcul » reste en CSS (opacite). */
      '.av-portrait[data-corps] .av-portrait-in{animation:none!important;transform-origin:0 0!important}',
      S.PR + '.av-portrait[data-corps] .av-portrait-in{animation:avc-pcalcul-o .9s steps(1,end) infinite!important}',
      '@keyframes avc-pcalcul-o{0%,100%{opacity:1}22%{opacity:.7}24%{opacity:1}61%{opacity:.82}63%{opacity:1}}',
      /* une TETE MOBILE (deux cadres qui se recouvrent sous le col) : le scintillement porte sur le portrait
         ENTIER -- par cadre, le cou cache transparaitrait a travers le col */
      S.PR + '.av-portrait[data-tete-mobile] .av-portrait-in{animation:none!important}',
      S.PR + '.av-portrait[data-tete-mobile]{animation:avc-pcalcul-o .9s steps(1,end) infinite}',
      /* des BRAS (cadres qui se recouvrent sur la jointure) : de meme, le scintillement sur le portrait entier */
      S.PR + '.av-portrait[data-bras-mobiles] .av-portrait-in{animation:none!important}',
      S.PR + '.av-portrait[data-bras-mobiles]{animation:avc-pcalcul-o .9s steps(1,end) infinite}',
      /* les OBJECTIFS (`portrait.objectifs`) : la vitre de chaque optique, la meme photo grossie dans son cercle
         (`animerCorps` pose le grossissement) ; sans halo : elle est opaque */
      '.av-objectif{position:absolute;inset:0;pointer-events:none}',
      '.av-portrait .av-objectif img{filter:none}',
      '.av-sourcils,.av-paupieres{position:absolute;pointer-events:none;opacity:0}',
      '.av-portrait[data-pret] .av-sourcils,.av-portrait[data-pret] .av-paupieres{opacity:1}',
      /* les lueurs d'un portrait (Ava : la maille du crane) : de la lumiere AJOUTEE a la photo */
      '.av-portrait svg.av-lueurs{mix-blend-mode:screen}',
      /* VISIERES LED : de la lumiere sous le verre ; les colonnes se revelent de bas en haut (`--k` :
         l'amplitude propre a chaque colonne) */
      '.av-portrait svg.av-leds{mix-blend-mode:screen}',
      /* le faisceau d'une visiere (`lueurs.balayage`) : un aller-retour, a la vitesse de l'etat */
      '.av-scan{transform-box:view-box;opacity:.4;animation:avc-scan 6s ease-in-out infinite alternate}',
      '@keyframes avc-scan{from{transform:translateX(0)}to{transform:translateX(var(--course,0px))}}',
      S.L + '.av-scan{opacity:.75;animation-duration:2.6s}',
      S.S + '.av-scan{opacity:.85;animation-duration:2s}',
      S.PR + '.av-scan{opacity:1;animation-duration:.9s}',
      '.av-scan-voix{opacity:0;transition:opacity .1s linear}',
      S.AU + '.av-scan-voix{opacity:calc(var(--bouche,0) * .45)}',
      /* les optiques (`lueurs.optiques`) : repos 4,5 s, ecoute avivee, reflexion qui vacille, parole */
      '.av-optique{transform-box:fill-box;transform-origin:50% 50%;opacity:.5;animation:avc-optique 4.5s ease-in-out infinite}',
      '@keyframes avc-optique{0%,100%{opacity:.4}50%{opacity:.75}}',
      S.L + '.av-optique{animation:avc-optique-e 1.3s ease-in-out infinite}',
      '@keyframes avc-optique-e{0%,100%{opacity:.85;transform:scale(1)}50%{opacity:1;transform:scale(1.15)}}',
      S.PR + '.av-optique{animation:avc-optique-p .5s linear infinite}',
      '@keyframes avc-optique-p{0%,100%{opacity:.95}50%{opacity:.55}}',
      S.S + '.av-optique{opacity:.8;animation-duration:2.2s}',
      S.AU + '.av-optique{animation:none;opacity:calc(.6 + var(--bouche,0) * .4);transition:opacity .08s linear}',
      '.av-led-fond{opacity:.07}',
      '.av-led-col{clip-path:inset(calc(100% - var(--k,1) * 22%) 0 0 0);animation:avc-led-eq 2.4s ease-in-out infinite}',
      '@keyframes avc-led-eq{0%,100%{clip-path:inset(calc(100% - var(--k,1) * 12%) 0 0 0)}50%{clip-path:inset(calc(100% - var(--k,1) * 36%) 0 0 0)}}',
      S.L + '.av-led-col{animation:avc-led-ecoute 1.2s ease-in-out infinite}',
      '@keyframes avc-led-ecoute{0%,100%{clip-path:inset(calc(100% - var(--k,1) * 22%) 0 0 0)}50%{clip-path:inset(calc(100% - var(--k,1) * 58%) 0 0 0)}}',
      S.PR + '.av-led-col{animation:avc-led-calc .45s steps(2,end) infinite}',
      '@keyframes avc-led-calc{0%{clip-path:inset(0 0 0 0)}50%{clip-path:inset(85% 0 0 0)}100%{clip-path:inset(30% 0 0 0)}}',
      S.S + '.av-led-col{animation:avc-led-parle 1.1s linear infinite}',
      kfParole('avc-led-parle', function (v) { return 'clip-path:inset(calc(100% - (10% + ' + v + ' * var(--k,1) * 90%)) 0 0 0)'; }),
      S.AU + '.av-led-col{animation:none;clip-path:inset(calc(100% - (8% + var(--bouche,0) * var(--k,1) * 92%)) 0 0 0);transition:clip-path .08s linear}',
      '.av-corps{transform-box:view-box;animation:avc-souffle 5.2s ease-in-out infinite}',
      '@keyframes avc-souffle{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.8px)}}',
      '.av-pose{transform-box:view-box;transition:transform .8s cubic-bezier(.25,.8,.3,1)}',
      S.L + '.av-pose{transform:translateY(3px) scale(1.03)}',
      S.PR + '.av-pose{transform:rotate(1deg)}',
      '.av-tete{transform-box:view-box;animation:avc-tete 8s ease-in-out infinite}',
      '@keyframes avc-tete{0%,100%{transform:rotate(0)}30%{transform:rotate(.9deg) translateX(.5px)}65%{transform:rotate(-.7deg) translateX(-.3px)}}',
      /* le fond s'intensifie des que l'avatar agit (couche active en fondu) */
      '.av-actif{opacity:0;transition:opacity .8s}', S.ACT + '.av-actif{opacity:1}',
      '.av-repos{transition:opacity .8s}', S.ACT + '.av-repos{opacity:.45}',
      '.av-calc{opacity:0;transition:opacity .4s}', S.PR + '.av-calc{opacity:1}',
      '.av-hors-calc{transition:opacity .4s}', S.PR + '.av-hors-calc{opacity:0}',
      '.av-ecoute{opacity:0;transition:opacity .5s}', S.L + '.av-ecoute{opacity:1}',
      '.av-parle{opacity:0;transition:opacity .25s}', S.S + '.av-parle{opacity:1}',
      '.av-lueur{opacity:.3;transition:opacity .5s}',
      S.L + '.av-lueur{opacity:1}', S.PR + '.av-lueur{opacity:.75}', S.S + '.av-lueur{opacity:.6}',
      S.AU + '.av-lueur{opacity:calc(.35 + var(--bouche,0) * .65);transition:opacity .08s}',
      '.av-ondes{opacity:0;transition:opacity .6s}', S.L + '.av-ondes{opacity:1}',
      '.av-onde{opacity:0;transform-box:view-box}',
      S.L + '.av-onde{animation:avc-onde 1.8s ease-out infinite}',
      S.L + '.av-o2{animation-delay:.3s}', S.L + '.av-o3{animation-delay:.6s}',
      '@keyframes avc-onde{0%{opacity:0;transform:scale(.92)}25%{opacity:1}100%{opacity:0;transform:scale(1.1)}}',
      '.av-rot{transform-box:view-box;animation:avc-rot var(--d,20s) linear infinite}',
      '.av-rot-inv{animation-direction:reverse}',
      '@keyframes avc-rot{to{transform:rotate(360deg)}}',
      '.av-pulse{animation:avc-pulse var(--d,3s) ease-in-out infinite}',
      '@keyframes avc-pulse{0%,100%{opacity:var(--o0,.45)}50%{opacity:var(--o1,1)}}',
      '.av-scintille{animation:avc-scintille var(--d,4s) ease-in-out infinite}',
      '@keyframes avc-scintille{0%,100%{opacity:.25}50%{opacity:1}}',
      '.av-led{animation:avc-led var(--d,2s) steps(1,end) infinite}',
      '@keyframes avc-led{0%{opacity:1}50%{opacity:.16}}',
      '.av-monte{transform-box:view-box;animation:avc-monte var(--d,12s) linear infinite}',
      '@keyframes avc-monte{0%{transform:translateY(0);opacity:0}12%{opacity:1}85%{opacity:1}100%{transform:translateY(var(--h,-120px));opacity:0}}',
      '.av-tombe{transform-box:view-box;animation:avc-tombe var(--d,6s) linear infinite}',
      '@keyframes avc-tombe{from{transform:translateY(0)}to{transform:translateY(var(--h,400px))}}',
      '.av-glisse{transform-box:view-box;animation:avc-glisse var(--d,6s) linear infinite}',
      '@keyframes avc-glisse{from{transform:translateX(0)}to{transform:translateX(var(--h,400px))}}',
      '.av-dash{animation:avc-dash var(--d,3s) linear infinite}',
      '@keyframes avc-dash{to{stroke-dashoffset:var(--o,-100)}}',
      '.av-flotte{transform-box:view-box;animation:avc-flotte var(--d,6s) ease-in-out infinite}',
      '@keyframes avc-flotte{0%,100%{transform:translateY(0)}50%{transform:translateY(var(--h,-4px))}}',
      '.av-cligne{transform-box:fill-box;transform-origin:50% 50%;animation:avc-cligne var(--d,6.5s) ease-in-out infinite}',
      '@keyframes avc-cligne{0%,91%,97%,100%{transform:scaleY(1)}94%{transform:scaleY(.06)}}',
      /* la voix : amplitude REELLE (--bouche, posee par le pilote) quand le son passe par la
         carte, profil de parole sinon (satellite, enceinte de secours) */
      '.av-v-y{transform-box:fill-box;transition:transform .09s linear}',
      S.S + '.av-v-y{animation:avc-vy 1.1s linear infinite}',
      S.AU + '.av-v-y{animation:none;transform:translateY(calc(var(--bouche,0) * var(--k,6px)))}',
      '.av-v-sy{transform-box:fill-box;transform-origin:50% 0;transform:scaleY(0);transition:transform .09s linear}',
      S.S + '.av-v-sy{animation:avc-vsy 1.1s linear infinite}',
      S.AU + '.av-v-sy{animation:none;transform:scaleY(var(--bouche,0))}',
      '.av-v-s{transform-box:fill-box;transform-origin:50% 50%;transition:transform .09s linear}',
      S.S + '.av-v-s{animation:avc-vs 1.1s linear infinite}',
      S.AU + '.av-v-s{animation:none;transform:scale(calc(1 + var(--bouche,0) * var(--k,.12)))}',
      '.av-v-o{opacity:var(--o0,.25);transition:opacity .09s linear}',
      S.S + '.av-v-o{animation:avc-vo 1.1s linear infinite}',
      S.AU + '.av-v-o{animation:none;opacity:calc(var(--o0,.25) + var(--bouche,0) * (1 - var(--o0,.25)))}',
      kfParole('avc-vy', function (v) { return 'transform:translateY(calc(' + v + ' * var(--k,6px)))'; }),
      kfParole('avc-vsy', function (v) { return 'transform:scaleY(' + v + ')'; }),
      kfParole('avc-vs', function (v) { return 'transform:scale(calc(1 + ' + v + ' * var(--k,.12)))'; }),
      kfParole('avc-vo', function (v) { return 'opacity:calc(var(--o0,.25) + ' + v + ' * (1 - var(--o0,.25)))'; }),
      '@media (prefers-reduced-motion:reduce){.av-svg *{animation:none!important}}'
    ].join('\n');
  }

  /* =====================================================================
   *  API
   * ===================================================================== */
  var TETE = 'viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"';

  function idValide(id) { return DESSINS[id] ? id : ORDRE[0]; }

  function svg(id, prefixe, avecPortrait) {
    id = idValide(id);
    var kt = kit(id, prefixe);
    kt.portrait = !!avecPortrait; /* un portrait couvre le corps : le fond peut se caler sur lui */
    var r = DESSINS[id].dessin(kt);
    return '<svg class="av-svg av-' + id + '" ' + TETE + '><defs>' + (r.defs || '') + '</defs>' +
      '<g class="av-fond">' + (r.fond || '') + '</g><g class="av-corps">' + (r.corps || '') + '</g>' +
      (r.dessus ? '<g class="av-dessus">' + r.dessus + '</g>' : '') + '</svg>';
  }

  function css(id, ancetre) {
    id = idValide(id);
    var A = typeof ancetre === 'function' ? ancetre : function (c) { return ':host(' + c + ')'; };
    var S = selecteurs(A);
    return cssCommun(S) + '\n' + (DESSINS[id].css ? DESSINS[id].css(S) : '');
  }

  /* Le contenu d'une scene : la feuille de l'avatar, son dessin, et SES quatre videos (si le
     deploiement en a trouve : `v` est leur version, « 0 » = aucune). Seule leur OPACITE
     changera ensuite : la carte bascule d'etat sans recharger une source. */
  /* Le portrait detoure d'un avatar : l'image, et les reflets de son fond anime dans ses verres
     (`lun` : polygones releves sur la photo, en fractions de l'image). `p` = { u: adresse, ech, dy,
     lun, teinte } -- pose par le deploiement dans le catalogue de la carte. */
  function portrait(id, p, prefixe) {
    if (!p || !p.u) return '';
    var P = String(prefixe || 'avp').replace(/[^A-Za-z0-9_-]/g, '') + '-' + id + '-';
    var R = graine(hash(id + 'portrait') || 1);
    var reflets = '';
    var lun = p.lun || [];
    if (lun.length) {
      var clips = '', x0 = 1, x1 = 0, y0 = 1, y1 = 0;
      lun.forEach(function (poly) {
        clips += '<polygon points="' + poly.map(function (q) {
          x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]);
          return f(q[0] * 1000) + ',' + f(q[1] * 1000);
        }).join(' ') + '"/>';
      });
      var haut = (y1 - y0) * 1000, traits = '', n = Math.max(6, Math.round((x1 - x0) * 46));
      for (var i = 0; i < n; i++) {
        var x = x0 * 1000 + (i + .5) * (x1 - x0) * 1000 / n + (R() - .5) * 6;
        traits += rect(x, y0 * 1000 - 46, 3.2, 40, { fill: 'url(#' + P + 'trait)', 'class': 'av-tombe',
          style: '--d:' + (1.1 + R() * 1.7).toFixed(1) + 's;--h:' + Math.round(haut + 60) + 'px;animation-delay:-' + (R() * 2.4).toFixed(1) + 's' });
      }
      reflets = '<svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">' +
        '<defs><linearGradient id="' + P + 'trait" x2="0" y2="1">' + stops([[0, p.teinte || MX, 0], [.8, p.teinte || MX, .75], [1, '#eafff0', 1]]) +
        '</linearGradient><clipPath id="' + P + 'verres">' + clips + '</clipPath></defs>' +
        '<g clip-path="url(#' + P + 'verres)">' + traits + '</g></svg>';
    }
    /* la bouche : un canevas cale sur la zone relevee (`bouche` du catalogue, en fractions de l'image) */
    var levres = '', b = p.bouche;
    if (b && b.ligne && b.ligne.length > 2) {
      levres = '<canvas class="av-levres" width="2" height="2" style="left:' + f2(b.gauche * 100) + '%;top:' + f2(b.haut * 100) +
        '%;width:' + f2((b.droite - b.gauche) * 100) + '%;height:' + f2((b.bas - b.haut) * 100) + '%" data-bouche="' +
        JSON.stringify(b).replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"></canvas>';
    }
    /* les sourcils : un canevas sur le front, du haut de la zone au haut des verres (`sourcils`) */
    var sourcils = '', so = p.sourcils;
    if (so && zoneSourcils(so)) {
      sourcils = '<canvas class="av-sourcils" width="2" height="2" style="left:' + f2(so.gauche * 100) + '%;top:' + f2(so.haut * 100) +
        '%;width:' + f2((so.droite - so.gauche) * 100) + '%;height:' + f2((zoneSourcils(so) - so.haut) * 100) + '%" data-sourcils="' +
        JSON.stringify(so).replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"></canvas>';
    }
    /* les paupieres : un canevas sur les deux yeux (`yeux` : pli, bord de la paupiere, bas de l'oeil) */
    var paupieres = '', ye = p.yeux;
    if (ye && ye.length) {
      var bo = boiteYeux(ye);
      paupieres = '<canvas class="av-paupieres" width="2" height="2" style="left:' + f2(bo[0] * 100) + '%;top:' + f2(bo[1] * 100) +
        '%;width:' + f2((bo[2] - bo[0]) * 100) + '%;height:' + f2((bo[3] - bo[1]) * 100) + '%" data-yeux="' +
        JSON.stringify(ye).replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"></canvas>';
    }
    /* les lueurs : des pulsations de la teinte de l'avatar dans une zone de la photo (Ava : la maille
       du crane), en reflexion ; une lueur fixe et faible a l'ecoute */
    var lueurs = '', lu = p.lueurs;
    if (lu && lu.zones && lu.zones.length) {
      var lx0 = 1, lx1 = 0, ly0 = 1, ly1 = 0, clipL = '';
      lu.zones.forEach(function (poly) {
        clipL += '<polygon points="' + poly.map(function (q) {
          lx0 = Math.min(lx0, q[0]); lx1 = Math.max(lx1, q[0]); ly0 = Math.min(ly0, q[1]); ly1 = Math.max(ly1, q[1]);
          return f(q[0] * 1000) + ',' + f(q[1] * 1000);
        }).join(' ') + '"/>';
      });
      var bulles = '', degrade = '', optiques = '';
      if (lu.optiques) {
        /* des OPTIQUES (le T-800 : ses deux yeux rouges) : un halo centre sur chaque zone, deborde un peu
           sur le metal (lumiere AJOUTEE, mode ecran) ; il respire au repos, s'avive a l'ecoute, vacille en
           reflexion et suit la voix quand l'avatar parle */
        var co = lu.optiques.couleur || p.teinte || CY;
        degrade = '<radialGradient id="' + P + 'opt">' + stops([[0, '#fff2ee', .95], [.2, co, .9], [.5, co, .4], [1, co, 0]]) + '</radialGradient>';
        lu.zones.forEach(function (poly) {
          var ox0 = 1, ox1 = 0, oy0 = 1, oy1 = 0;
          poly.forEach(function (q) { ox0 = Math.min(ox0, q[0]); ox1 = Math.max(ox1, q[0]); oy0 = Math.min(oy0, q[1]); oy1 = Math.max(oy1, q[1]); });
          optiques += cercle((ox0 + ox1) * 500, (oy0 + oy1) * 500, Math.max(ox1 - ox0, oy1 - oy0) * 500 * 2.4,
            { fill: 'url(#' + P + 'opt)', 'class': 'av-optique' });
        });
      } else if (lu.balayage) {
        /* un FAISCEAU qui parcourt la zone (une fente de visiere) : lent au repos, plus vif a l'ecoute et
           en parole, rapide en reflexion ; quand l'avatar parle, la fente s'eclaire aussi avec sa voix */
        var cb = lu.balayage.couleur || p.teinte || CY, lb = Math.max(18, (lx1 - lx0) * 1000 * .16);
        degrade = '<linearGradient id="' + P + 'scan">' + stops([[0, cb, 0], [.4, cb, .8], [.5, '#fff4f2', 1], [.6, cb, .8], [1, cb, 0]]) + '</linearGradient>';
        bulles = rect(lx0 * 1000, ly0 * 1000, lb, (ly1 - ly0) * 1000, { fill: 'url(#' + P + 'scan)', 'class': 'av-scan',
          style: '--course:' + f((lx1 - lx0) * 1000 - lb) + 'px' }) +
          rect(lx0 * 1000, ly0 * 1000, (lx1 - lx0) * 1000, (ly1 - ly0) * 1000, { fill: cb, 'class': 'av-scan-voix' });
      } else {
        for (var j = 0; j < 9; j++) {
          bulles += cercle(lx0 * 1000 + R() * (lx1 - lx0) * 1000, ly0 * 1000 + R() * (ly1 - ly0) * 1000, 45 + R() * 70,
            { fill: 'url(#' + P + 'lu)', 'class': 'av-pulse', style: '--d:' + (.9 + R() * 1.4).toFixed(1) + 's;animation-delay:-' +
              (R() * 2).toFixed(1) + 's;--o0:.1;--o1:.95' });
        }
      }
      lueurs = '<svg class="av-lueurs" data-yc="' + f4(hauteurZones(lu.zones)) + '" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">' +
        '<defs><radialGradient id="' + P + 'lu">' + stops([[0, '#eafaff', .95], [.4, p.teinte || CY, .7], [1, p.teinte || CY, 0]]) +
        '</radialGradient>' + degrade + '<clipPath id="' + P + 'crane">' + clipL + '</clipPath></defs>' +
        (optiques || '<g clip-path="url(#' + P + 'crane)">' + (lu.balayage ? bulles : '<g class="av-calc">' + bulles + '</g>') +
        '<g class="av-ecoute"><rect x="0" y="0" width="1000" height="1000" fill="' + (p.teinte || CY) + '" fill-opacity=".16"/></g></g>') + '</svg>';
    }
    /* les VISIERES LED (`leds` : Daft Punk) : derriere le verre de chaque zone, une matrice de diodes
       en colonnes d'egaliseur qui s'allument de bas en haut (des diodes ENTIERES, decoupees, jamais
       ecrasees) : au repos elles ondulent a peine, a l'ecoute plus vite, en reflexion elles clignotent
       par paliers, et quand l'avatar parle elles suivent sa voix (`--bouche`). */
    var lp = p.leds || {}, zonesLed = (lp.zones || []).filter(function (z) { return z && z.length > 2; });
    var ledsSvg = function (zones, suffixe) {
      if (!zones.length) return '';
      var pas = Math.max(4, (+lp.pas || 0.011) * 1000), couls = lp.couleurs && lp.couleurs.length ? lp.couleurs : [p.teinte || CY];
      var Rl = graine(hash(id + 'leds' + suffixe) || 1), clipL = '', fondL = '', cols = '';
      zones.forEach(function (poly) {
        var zx0 = 1, zx1 = 0, zy0 = 1, zy1 = 0;
        clipL += '<polygon points="' + poly.map(function (q) {
          zx0 = Math.min(zx0, q[0]); zx1 = Math.max(zx1, q[0]); zy0 = Math.min(zy0, q[1]); zy1 = Math.max(zy1, q[1]);
          return f(q[0] * 1000) + ',' + f(q[1] * 1000);
        }).join(' ') + '"/>';
        var nc = Math.floor((zx1 - zx0) * 1000 / pas), nr = Math.floor((zy1 - zy0) * 1000 / pas);
        var mx = zx0 * 1000 + ((zx1 - zx0) * 1000 - nc * pas) / 2, my = zy0 * 1000 + ((zy1 - zy0) * 1000 - nr * pas) / 2;
        for (var c = 0; c < nc; c++) {
          var diodes = '';
          for (var j = 0; j < nr; j++) diodes += rect(mx + c * pas + pas * .14, my + j * pas + pas * .14, pas * .72, pas * .72, { rx: f(pas * .16) });
          fondL += diodes;
          cols += g({ 'class': 'av-led-col', fill: couls[c % couls.length],
            style: 'animation-delay:-' + (Rl() * 2.4).toFixed(2) + 's;--k:' + f1(.55 + Rl() * .85) }, diodes);
        }
      });
      return '<svg class="av-leds" data-yc="' + f4(hauteurZones(zones)) + '" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">' +
        '<defs><clipPath id="' + P + 'leds' + suffixe + '">' + clipL + '</clipPath></defs>' +
        '<g clip-path="url(#' + P + 'leds' + suffixe + ')"><g class="av-led-fond" fill="#ffffff">' + fondL + '</g>' + cols + '</g></svg>';
    };
    var image = '<img alt="" decoding="async" draggable="false" src="' + p.u + '"' +
      ' onload="this.parentNode.parentNode.setAttribute(\'data-pret\', \'\')"' +
      ' onerror="this.parentNode.parentNode.setAttribute(\'data-ko\', \'\')">';
    /* les OBJECTIFS (`objectifs`) : la vitre de chaque optique (cercle releve sur la photo : son
       centre et le bord interieur de l'anneau de metal) est la meme photo, grossie DANS son cercle autour
       de son centre -- l'objectif zoome, l'anneau reste net. Au repos (x 1), la photo au pixel pres. */
    var objectifs = '', ob = p.objectifs || {}, zm = Math.max(0, Math.min(0.5, +ob.zoom || 0));
    (ob.cercles || []).forEach(function (o) {
      if (!o || o.length < 3 || !(+o[2] > 0) || !zm) return;
      var oc = f2(o[0] * 100) + '% ' + f2(o[1] * 100) + '%';
      objectifs += '<div class="av-objectif" data-zoom="' + f1(zm) + '" style="clip-path:circle(' + f2(o[2] * 100) + '% at ' + oc + ')">' +
        '<img alt="" decoding="async" draggable="false" src="' + p.u + '" style="transform-origin:' + oc + '"></div>';
    });
    /* l'hologramme vivant : son canevas, ses parametres (dessine par `animerCorps`) */
    var holoCv = p.holo ? '<canvas class="av-holo" width="2" height="2" data-holo="' +
      JSON.stringify(p.holo).replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"></canvas>' : '';
    /* le TORSE (`torse`) : ses reperes et son souffle, lus par `animerCorps` (respiration du haut du torse) */
    var torse = p.torse ? ' data-torse="' + JSON.stringify(p.torse).replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"' : '';
    var cadre = '<div class="av-portrait"' + torse + ' style="--pdy:' + f((p.dy || 0) * 100) + '%;--pech:' + f1(p.ech || 1) + '">';
    /* un DUO (`figures` : [[x0, x1], ...], en fractions de la largeur) : chaque personnage est la meme
       photo decoupee a sa bande, dans son propre cadre -- le corps les anime chacun a son rythme.
       Les canevas (bouche, sourcils, paupieres) restent au premier : un duo n'en porte pas. */
    var figs = (p.figures || []).filter(function (q) { return q && q.length === 2 && q[1] > q[0]; });
    /* une TETE MOBILE (`tete` : C-3PO) : la meme photo en deux cadres -- la tete et son cou au-dessus de
       la COUPE relevee sur la photo (le haut de l'anneau du col), le corps en dessous. Le cadre de la tete
       est DERRIERE : sous la coupe, sa « langue » (le bas du cou, sur la largeur `cou`) reste cachee par
       le col du corps ; au repos, les deux cadres refont la photo au pixel pres, en mouvement le cou
       tourne DANS le col. Les yeux, leurs lueurs et les canevas du visage suivent la tete. */
    var dtete = figs.length < 2 ? decoupeTete(p.tete) : null;
    if (dtete) {
      /* les diodes SOUS le pivot du cou (la jauge du torse de WALL-E) restent dans le cadre du corps :
         celui de la tete est coupe a la ligne du col */
      var pyT = p.tete.pivot && isFinite(+p.tete.pivot[1]) ? +p.tete.pivot[1] : 2;
      var cyZ = function (z) { return z.reduce(function (a, pt) { return a + pt[1]; }, 0) / z.length; };
      var ledTete = zonesLed.filter(function (z) { return cyZ(z) < pyT; });
      var ledCorps = zonesLed.filter(function (z) { return cyZ(z) >= pyT; });
      return cadre.replace('<div class="av-portrait"', '<div class="av-portrait" data-tete-mobile') +
        '<div class="av-portrait-in" data-tete="' + dtete.pivot + '" data-amp="' + dtete.amp + '" style="clip-path:' +
        dtete.tete + '">' + image + objectifs + sourcils + paupieres + reflets + lueurs + ledsSvg(ledTete, '') + levres + '</div>' +
        '<div class="av-portrait-in" style="clip-path:' + dtete.corps + '">' + image + ledsSvg(ledCorps, 'c') + '</div></div>';
    }
    /* des BRAS (`bras` : TARS) : les blocs exterieurs sont la meme photo, chacun dans son cadre DERRIERE le
       corps (le corps deborde d'un demi-pixel sur leur jointure : au repos, la photo au pixel pres) ; quand
       l'avatar parle, chaque bloc glisse et bascule autour de l'articulation (`matriceBras`). */
    var dbras = figs.length < 2 ? decoupeBras(p.bras) : null;
    if (dbras) {
      var blocsHtml = dbras.blocs.map(function (b, k) {
        return '<div class="av-portrait-in" data-bras="' + k + '" data-cote="' + b.cote + '" data-pivot="' + b.pivot + '" data-amp="' +
          dbras.amp + '" style="clip-path:' + b.clip + '">' + image + '</div>';
      }).join('');
      return cadre.replace('<div class="av-portrait"', '<div class="av-portrait" data-bras-mobiles') + blocsHtml +
        '<div class="av-portrait-in" style="clip-path:' + dbras.corps + '">' + image + objectifs + sourcils + paupieres + reflets +
        lueurs + ledsSvg(zonesLed, '') + levres + '</div></div>';
    }
    if (figs.length < 2) {
      /* un corps SUSPENDU (`suspendu` : GLaDOS) : son attache et ses amplitudes, lues par `animerCorps` */
      var su = p.suspendu && p.suspendu.pivot ? ' data-susp="' + [p.suspendu.pivot[0], p.suspendu.pivot[1], p.suspendu.balance,
        p.suspendu.incline, p.suspendu.hoche].map(function (v) { return f2(+v || 0); }).join(',') + '"' : '';
      return cadre + '<div class="av-portrait-in"' + su + '>' + image + holoCv + objectifs + sourcils + paupieres + reflets + lueurs + ledsSvg(zonesLed, '') +
        levres + '</div></div>';
    }
    var interieur = '';
    figs.forEach(function (q, k) {
      var siennes = zonesLed.filter(function (z) {
        var cx = z.reduce(function (a, pt) { return a + pt[0]; }, 0) / z.length;
        return cx >= q[0] && cx < q[1];
      });
      interieur += '<div class="av-portrait-in" data-figure="' + k + '" data-cx="' + f1((q[0] + q[1]) / 2) + '" style="clip-path:inset(0 ' +
        f2((1 - q[1]) * 100) + '% 0 ' + f2(q[0] * 100) + '%)">' + image + (k ? '' : sourcils + paupieres + reflets + lueurs + levres) +
        ledsSvg(siennes, String(k)) + '</div>';
    });
    return cadre + interieur + '</div>';
  }
  function f2(v) { return String(Math.round(v * 100) / 100); }
  /* la hauteur moyenne (fraction) des centres de zones -- un calque du torse suit le torse a cette hauteur */
  function hauteurZones(zones) {
    var t = 0, n = 0;
    (zones || []).forEach(function (z) {
      if (!z || !z.length) return;
      t += z.reduce(function (a, q) { return a + q[1]; }, 0) / z.length;
      n++;
    });
    return n ? t / n : 0;
  }
  function f4(v) { return String(Math.round(v * 10000) / 10000); }
  /* Les decoupes des BRAS d'un portrait (`bras` du catalogue, fractions de l'image) : `blocs` [[x0, x1], ...]
     (un a quatre blocs verticaux, sans recouvrement ; a gauche du milieu : un bras gauche, sinon droit),
     `pivot` (hauteur de l'articulation, defaut 0,5), `glisse` (course verticale, fraction de la largeur du
     cadre, defaut 0,025), `ecrase` (raccourci vu de face quand le bloc bascule, defaut 0,05), `ombre`
     (assombrissement du bloc bascule, defaut 0,12), `angle` (degres dans le plan, defaut 0). Renvoie les
     clip-path du corps et de chaque bloc, le pivot de chaque bloc (le bord interieur, a l'articulation) et
     les amplitudes -- ou null. PURE. */
  function decoupeBras(b) {
    if (!b || !b.blocs || !b.blocs.length || b.blocs.length > 4) return null;
    var nb = function (v, d, lo, hi) { v = +v; return isFinite(v) && v >= lo && v <= hi ? v : d; };
    var blocs = b.blocs.filter(function (q) { return q && q.length === 2 && isFinite(+q[0]) && isFinite(+q[1]) && 0 <= +q[0] && +q[0] < +q[1] && +q[1] <= 1; })
      .map(function (q) { return [+q[0], +q[1]]; }).sort(function (u, v) { return u[0] - v[0]; });
    if (blocs.length !== b.blocs.length) return null;
    for (var i = 1; i < blocs.length; i++) if (blocs[i][0] < blocs[i - 1][1] - 1e-9) return null;
    var py = nb(b.pivot, 0.5, 0, 1), gauche = 0, droite = 1, D = 0.004;
    var sortie = blocs.map(function (q) {
      var cote = (q[0] + q[1]) / 2 < 0.5 ? -1 : 1;
      if (cote < 0) gauche = Math.max(gauche, q[1]); else droite = Math.min(droite, q[0]);
      return { cote: cote, pivot: f4(cote < 0 ? q[1] : q[0]) + ',' + f4(py),
        clip: 'inset(0 ' + f2((1 - q[1]) * 100) + '% 0 ' + f2(q[0] * 100) + '%)' };
    });
    if (!(droite > gauche)) return null;
    var amp = [nb(b.glisse, 0.025, 0, 0.1), nb(b.ecrase, 0.05, 0, 0.3), nb(b.ombre, 0.12, 0, 0.5), nb(b.angle, 0, 0, 10)];
    return { blocs: sortie, amp: amp.map(f4).join(','),
      corps: 'inset(0 ' + f2(Math.max(0, 1 - droite - D) * 100) + '% 0 ' + f2(Math.max(0, gauche - D) * 100) + '%)' };
  }

  /* Les deux decoupes d'une TETE MOBILE (`tete` du catalogue, fractions de l'image) : `coupe` [[x, y], ...]
     de gauche a droite (prolongee jusqu'aux bords), `cou` [x0, x1] la largeur du cou sur la coupe,
     `langue` la profondeur du cadre de la tete sous la coupe (cachee par le col), `pivot` [x, y] (par
     defaut le milieu du cou sur la coupe), `angle` (degres), `decalage` et `ecrase` (fractions), `ecoute`
     (0..1, facultatif : la tete penchee a l'ecoute). Renvoie les clip-path CSS des deux cadres (polygones
     en %), le pivot et les amplitudes -- ou null. PURE. */
  function decoupeTete(t) {
    if (!t || !t.coupe || !t.cou || t.cou.length !== 2) return null;
    var c = t.coupe.map(function (q) { return [+q[0], +q[1]]; })
      .filter(function (q) { return isFinite(q[0]) && isFinite(q[1]); })
      .sort(function (a, b) { return a[0] - b[0]; });
    var x0 = Math.max(0, Math.min(+t.cou[0], +t.cou[1])), x1 = Math.min(1, Math.max(+t.cou[0], +t.cou[1]));
    if (c.length < 2 || !(x1 > x0)) return null;
    if (c[0][0] > 0) c.unshift([0, c[0][1]]);
    if (c[c.length - 1][0] < 1) c.push([1, c[c.length - 1][1]]);
    var y = function (x) {
      for (var i = 1; i < c.length; i++) {
        if (x <= c[i][0]) {
          var a = c[i - 1], b = c[i], u = b[0] > a[0] ? (x - a[0]) / (b[0] - a[0]) : 0;
          return a[1] + u * (b[1] - a[1]);
        }
      }
      return c[c.length - 1][1];
    };
    var fond = Math.max(y(x0), y(x1));
    c.forEach(function (q) { if (q[0] > x0 && q[0] < x1) fond = Math.max(fond, q[1]); });
    fond += Math.max(0, isFinite(+t.langue) && t.langue != null ? +t.langue : 0.02);
    var pc = function (q) { return f2(q[0] * 100) + '% ' + f2(q[1] * 100) + '%'; };
    var tete = [[0, 0], [1, 0]], i;
    for (i = c.length - 1; i >= 0; i--) if (c[i][0] > x1) tete.push(c[i]);
    tete.push([x1, y(x1)], [x1, fond], [x0, fond], [x0, y(x0)]);
    for (i = c.length - 1; i >= 0; i--) if (c[i][0] < x0) tete.push(c[i]);
    var pv = t.pivot && t.pivot.length === 2 && isFinite(+t.pivot[0]) && isFinite(+t.pivot[1])
      ? [+t.pivot[0], +t.pivot[1]] : [(x0 + x1) / 2, y((x0 + x1) / 2)];
    var nb = function (v, d) { return v != null && isFinite(+v) ? +v : d; };
    /* `ecoute` (0..1) : a l'ecoute, la tete se penche d'un cote et y reste (une fraction de `angle`) */
    var ec = Math.max(0, Math.min(1, nb(t.ecoute, 0)));
    return {
      tete: 'polygon(' + tete.map(pc).join(',') + ')',
      corps: 'polygon(' + c.concat([[1, 1], [0, 1]]).map(pc).join(',') + ')',
      pivot: f4(pv[0]) + ',' + f4(pv[1]),
      amp: f1(nb(t.angle, 4)) + ',' + f1(nb(t.decalage, 0.01)) + ',' + f1(nb(t.ecrase, 0.03)) + (ec > 0 ? ',' + f1(ec) : '')
    };
  }
  /* La boite (fractions de l'image) qui contient les yeux et leurs paupieres. PURE. */
  function boiteYeux(ye) {
    var x0 = 1, x1 = 0, y0 = 1, y1 = 0;
    ye.forEach(function (o) {
      ['pli', 'marge', 'bas'].forEach(function (k) {
        (o[k] || []).forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
      });
    });
    return [Math.max(0, x0 - 0.004), Math.max(0, y0 - 0.004), Math.min(1, x1 + 0.004), Math.min(1, y1 + 0.004)];
  }

  /* =====================================================================
   *  SYNTHESE LABIALE SUR UN PORTRAIT (photo detouree)
   *  La bouche de la photo s'OUVRE le long de sa propre ligne des levres (relevee sur l'image :
   *  `portrait.bouche.ligne`). A chaque image, le canevas redessine le bas du visage colonne par
   *  colonne : au-dessus de la ligne, la levre superieure remonte un peu ; au-dessous, la levre
   *  inferieure, le menton et la machoire descendent (le deplacement s'eteint au bas de la zone,
   *  dans l'ombre du cou) ; entre les deux, l'interieur de la bouche (cavite, dents du haut,
   *  langue quand elle s'ouvre grand) aux couleurs MESUREES sur la photo. L'ouverture suit
   *  l'amplitude REELLE de la voix (`--bouche`, posee par le pilote) ; sans son dans la carte
   *  (satellite, enceinte), un profil de parole. Ferme, le canevas est vide : la photo seule.
   *  Ce pilote d'animation lit l'horloge (requestAnimationFrame) : il ne produit aucune chaine,
   *  la regle « deterministe » des scenes ne le concerne pas.
   * ===================================================================== */
  function preparerLevres(cv, img) {
    var B;
    try { B = JSON.parse(cv.getAttribute('data-bouche')); } catch (e) { return null; }
    var N = img.naturalWidth, M = img.naturalHeight;
    if (!N || !M) return null;
    var x0 = Math.round(B.gauche * N), y0 = Math.round(B.haut * M);
    var W = Math.max(2, Math.round((B.droite - B.gauche) * N)), H = Math.max(2, Math.round((B.bas - B.haut) * M));
    cv.width = W;
    cv.height = H;
    var pts = B.ligne.map(function (q) { return [q[0] * N - x0, q[1] * M - y0]; });
    var xa = pts[0][0], xb = pts[pts.length - 1][0], cx = (xa + xb) / 2, hw = (xb - xa) / 2;
    var L = new Float32Array(W), P = new Float32Array(W);
    for (var c = 0; c < W; c++) {
      var y;
      if (c <= xa) y = pts[0][1];
      else if (c >= xb) y = pts[pts.length - 1][1];
      else {
        var i = 0;
        while (pts[i + 1][0] < c) i++;
        y = pts[i][1] + (c - pts[i][0]) / (pts[i + 1][0] - pts[i][0]) * (pts[i + 1][1] - pts[i][1]);
      }
      L[c] = y;
      var u = (c - cx) / hw;
      P[c] = Math.abs(u) < 1 ? Math.pow(1 - u * u, 0.85) : 0;      /* ouverture en amande, nulle aux commissures */
    }
    return { B: B, x0: x0, y0: y0, W: W, H: H, L: L, P: P, xa: xa, xb: xb, cx: cx, hw: hw, G: B.ouverture * M,
      ctx: cv.getContext('2d') };
  }

  /* La forme de la bouche : { o: ouverture 0..1, w: largeur (1 = naturelle, < 1 arrondie, > 1
     etiree), tu / td : dents du haut / du bas visibles 0..1, la : langue 0..1 }. Un nombre seul
     est une ouverture (dents et langue en suivent l'ampleur : l'ancienne bouche). */
  function parametresLevres(q) {
    if (typeof q === 'number' || q == null) {
      var a = Math.max(0, Math.min(1, +q || 0));
      return { o: a, w: 1, tu: a > 0.06 ? 0.75 : 0, td: 0, la: a > 0.45 ? Math.min(1, (a - 0.45) * 2.2) : 0 };
    }
    return { o: Math.max(0, Math.min(1, +q.o || 0)), w: Math.max(0.6, Math.min(1.1, +q.w || 1)),
      tu: Math.max(0, Math.min(1, +q.tu || 0)), td: Math.max(0, Math.min(1, +q.td || 0)), la: Math.max(0, Math.min(1, +q.la || 0)) };
  }

  /* Dessine la bouche de la photo dans la forme `q` (voir `parametresLevres`).
     - LARGEUR : les colonnes du bas du visage sont deplacees horizontalement vers le centre (bouche
       arrondie, lèvres en avant) ou vers l'exterieur (bouche etiree) ; le deplacement s'eteint aux
       bords de la zone (`k(u) = (1 - u²)²`, toujours croissant pour une largeur > 0,45) ;
     - OUVERTURE : la levre superieure remonte un peu, la levre inferieure, le menton et la machoire
       descendent, le long de la ligne des levres de la photo ; plus la bouche s'arrondit, plus
       l'ouverture prend la forme d'un ovale (exposant du profil de 0,85 vers 0,5) ;
     - l'interieur : la cavite, les dents du haut (sous la levre superieure), du bas (sur la levre
       inferieure : dents serrees des consonnes), la langue (au fond, ou levee pour un L), aux
       couleurs relevees sur la photo. Fermee et a sa largeur naturelle, la bouche est la photo
       seule (canevas vide). */
  function dessinerLevres(g, img, q) {
    var ctx = g.ctx, W = g.W, H = g.H, B = g.B, pas = 2, c, i;
    var p = parametresLevres(q);
    /* MACHOIRE RIGIDE (`bouche.rigide` : un crane de metal) : les dents du haut tiennent au crane,
       la machoire seule descend, d'une ouverture presque egale sur la rangee (charniere) ; ni levres
       qui s'arrondissent, ni dents ni langue dessinees : celles de la photo suffisent. */
    var rigide = !!B.rigide, leve = rigide ? 0 : 0.16;
    if (rigide) p.w = 1;
    ctx.clearRect(0, 0, W, H);
    if (!(p.o > 0.015) && Math.abs(p.w - 1) < 0.02) return;
    var G = g.G * p.o, alpha = 1 / p.w - 1, R = Math.max(g.cx, W - g.cx);
    var gam = rigide ? 0.4 : Math.max(0.5, 0.85 - (1 - Math.min(1, p.w)) * 1.15);
    var source = function (x) {
      var u = (x - g.cx) / R, k = Math.abs(u) < 1 ? (1 - u * u) * (1 - u * u) : 0;
      return x + (x - g.cx) * alpha * k;
    };
    var ligne = function (s) {
      var a = Math.max(0, Math.min(W - 1, Math.floor(s))), b = Math.min(W - 1, a + 1), f = s - a;
      return g.L[a] * (1 - f) + g.L[b] * f;
    };
    var profil = function (s) {
      var u = (s - g.cx) / g.hw;
      return Math.abs(u) < 1 ? Math.pow(1 - u * u, gam) : 0;
    };
    /* les colonnes : source, ligne des levres, ouverture */
    var cols = [];
    for (c = 0; c <= W; c += pas) {
      var s0 = source(c), s1 = source(Math.min(W, c + pas));
      cols.push({ c: c, s: s0, sw: Math.max(0.5, s1 - s0), L: ligne(s0), o: G * profil(s0) });
    }
    var ouv = cols.filter(function (x) { return x.o > 0.05; });
    if (ouv.length > 1) {
      var mil = ouv[Math.floor(ouv.length / 2)];
      var haut = function (x) { return x.L - leve * x.o; };
      var bas = function (x) { return x.L + x.o; };
      /* 1. la cavite */
      ctx.beginPath();
      ctx.moveTo(ouv[0].c, haut(ouv[0]));
      for (i = 0; i < ouv.length; i++) ctx.lineTo(ouv[i].c, haut(ouv[i]) - 1);
      for (i = ouv.length - 1; i >= 0; i--) ctx.lineTo(ouv[i].c, bas(ouv[i]) + 1);
      ctx.closePath();
      var cav = ctx.createLinearGradient(0, haut(mil), 0, bas(mil));
      cav.addColorStop(0, B.trait || '#551108');
      cav.addColorStop(0.4, B.cavite || '#3a0f08');
      cav.addColorStop(1, B.cavite || '#3a0f08');
      ctx.fillStyle = cav;
      ctx.fill();
      if (G > 1.2 && !rigide) {
        ctx.save();
        ctx.clip();
        var dents = function (part, epais, du_bas) {
          var sel = ouv.filter(function (x) { return Math.abs(x.s - g.cx) < g.hw * part; });
          if (sel.length < 2 || !(epais > 0.05)) return;
          ctx.beginPath();
          for (i = 0; i < sel.length; i++) {
            var y = du_bas ? bas(sel[i]) : haut(sel[i]);
            if (i === 0) ctx.moveTo(sel[i].c, y); else ctx.lineTo(sel[i].c, y);
          }
          for (i = sel.length - 1; i >= 0; i--) {
            var r = (sel[i].s - g.cx) / (g.hw * part), h = Math.min(sel[i].o, epais) * Math.sqrt(Math.max(0, 1 - r * r));
            ctx.lineTo(sel[i].c, du_bas ? bas(sel[i]) - h : haut(sel[i]) + h);
          }
          ctx.closePath();
          ctx.fill();
        };
        ctx.fillStyle = B.dents || '#d9d5cf';
        /* 2. les dents du haut, sous la levre superieure */
        if (p.tu > 0.03) {
          ctx.globalAlpha = Math.min(0.94, p.tu * Math.min(1, G / (g.G * 0.18)));
          dents(0.62, Math.min(G * 0.58 * Math.max(0.4, p.tu), g.G * 0.3), false);
        }
        /* 3. les dents du bas, sur la levre inferieure (dents serrees) */
        if (p.td > 0.03) {
          ctx.globalAlpha = Math.min(0.88, p.td);
          dents(0.5, Math.min(G * 0.36 * p.td, g.G * 0.2), true);
        }
        /* 4. la langue : au fond (bouche grande ouverte) ou levee derriere les dents (L) */
        if (p.la > 0.05 && G > 2.5) {
          ctx.globalAlpha = Math.min(0.85, p.la);
          ctx.fillStyle = B.langue || '#8f6053';
          ctx.beginPath();
          if (p.tu > 0.4 && p.la > 0.8 && p.o < 0.7) {
            ctx.ellipse(mil.c, haut(mil) + mil.o * 0.42, g.hw * 0.34 * p.w, mil.o * 0.3, 0, 0, 2 * Math.PI);
          } else {
            ctx.ellipse(mil.c, bas(mil) + 1, g.hw * 0.46 * p.w, mil.o * 0.42, 0, Math.PI, 2 * Math.PI);
          }
          ctx.fill();
        }
        ctx.restore();
      }
    }
    /* 5. les levres et le bas du visage, colonne par colonne (un demi-pixel de recouvrement) */
    for (i = 0; i < cols.length; i++) {
      var x = cols[i];
      if (x.c >= W) break;
      if (x.o < 0.05) { ctx.drawImage(img, g.x0 + x.s, g.y0, x.sw, H, x.c, 0, pas + 0.5, H); continue; }
      ctx.drawImage(img, g.x0 + x.s, g.y0, x.sw, x.L, x.c, 0, pas + 0.5, x.L - leve * x.o);
      ctx.drawImage(img, g.x0 + x.s, g.y0 + x.L, x.sw, H - x.L, x.c, x.L + x.o, pas + 0.5, H - x.L - x.o);
    }
  }

  /* Profil de parole quand la voix ne passe pas par la carte : cinq syllabes par seconde,
     l'intensite d'une phrase, des respirations. */
  function paroleSynthetique(t) {
    var syllabe = Math.abs(Math.sin(t * 15.7));
    var phrase = 0.55 + 0.45 * Math.sin(t * 2.1 + 0.7);
    return Math.sin(t * 0.9) > -0.75 ? Math.max(0, syllabe * phrase * 0.9) : 0;
  }

  /* L'ouverture de la bouche pour une enveloppe de voix (0..1) : la parole courante ouvre a
     demi, seule une syllabe appuyee ouvre en grand. */
  function ouvertureLevres(voix) { return Math.min(1, Math.pow(Math.max(0, voix), 1.2) * 0.9); }

  /* La forme de la bouche a chaque image. Source, par ordre de preference :
     1. `hote.__avViseme`, pose par le pilote : reperes de Rhubarb de la replique jouee (son en
        memoire), ou estimation temps reel sur le spectre de la voix (reponses libres) ;
     2. sinon, voix jouee par la carte sans forme (ancien pilote) : l'enveloppe `--levres` ;
     3. sinon (satellite, enceinte : le son ne passe pas par la carte) : un profil de parole.
     Chaque parametre rejoint sa cible par un RESSORT CRITIQUE integre sur le temps reel (meme geste a
     30, 60 ou 120 images par seconde) : une levre a une masse -- elle accelere, puis se pose, sans
     sauter d'une forme a l'autre. Temps (s) a l'ouverture / a la fermeture : l'ouverture et les dents
     vite, la largeur (l'arrondi des levres) plus lentement ; le pilote ANTICIPE les reperes d'autant. */
  var TEMPS_LEVRES = { o: [0.085, 0.075], w: [0.15, 0.15], tu: [0.08, 0.09], td: [0.08, 0.09], la: [0.1, 0.12] };

  function cibleLevres(hote, t) {
    var v = hote.__avViseme;
    if (v && G.performance && G.performance.now() - (v.t || 0) < 250) return v;
    if (hote.hasAttribute('data-audio')) {
      var lu = hote.style.getPropertyValue('--levres');
      return parametresLevres(ouvertureLevres(parseFloat(lu !== '' ? lu : hote.style.getPropertyValue('--bouche')) || 0));
    }
    var o = ouvertureLevres(paroleSynthetique(t / 1000));
    return { o: o, w: o > 0.2 ? 1 - 0.22 * Math.max(0, Math.sin(t / 1000 * 3.3)) : 1, tu: o > 0.1 ? 0.7 : 0, td: 0,
      la: o > 0.6 ? 0.5 : 0 };
  }

  function animerLevres(hote) {
    if (!hote || hote.__avLevres || typeof MutationObserver !== 'function' || !G.requestAnimationFrame) return;
    var e = hote.__avLevres = { g: null, q: { o: 0, w: 1, tu: 0, td: 0, la: 0 }, a: 0, tourne: false, img: null, cv: null, t: 0, r: {} };
    var ressorts = function () { for (var k in TEMPS_LEVRES) e.r[k] = { x: e.q[k], v: 0 }; };
    ressorts();
    var pas = function (t) {
      var racine = hote.shadowRoot || hote;
      var cv = racine.querySelector('.av-levres');
      if (!cv) { e.tourne = false; e.cv = null; e.g = null; return; }
      if (cv !== e.cv) {
        e.cv = cv;
        e.g = null;
        /* la photo du cadre (le canevas peut etre dans un calque du torse) */
        var cadreL = cv.closest ? cv.closest('.av-portrait-in') : null;
        e.img = (cadreL || cv.parentNode).querySelector('img');
      }
      if (!e.g && e.img && e.img.naturalWidth) e.g = preparerLevres(cv, e.img);
      var parle = hote.getAttribute('data-etat') === 'speaking';
      var cible = parle ? cibleLevres(hote, t) : { o: 0, w: 1, tu: 0, td: 0, la: 0 };
      var dt = e.t ? Math.max(0, Math.min(0.05, (t - e.t) / 1000)) : 1 / 60;
      e.t = t;
      for (var k in TEMPS_LEVRES) {
        var vise = cible[k] == null ? (k === 'w' ? 1 : 0) : +cible[k], rk = e.r[k];
        ressort(rk, vise, dt, TEMPS_LEVRES[k][vise >= rk.x ? 0 : 1]);
        e.q[k] = k === 'w' ? Math.max(0.55, Math.min(1.15, rk.x)) : Math.max(0, Math.min(1, rk.x));
      }
      e.a = e.q.o;
      if (e.g) dessinerLevres(e.g, e.img, e.q);
      var repos = e.q.o < 0.012 && Math.abs(e.q.w - 1) < 0.01;
      if (parle || !repos) G.requestAnimationFrame(pas);
      else {
        e.tourne = false;
        e.q = { o: 0, w: 1, tu: 0, td: 0, la: 0 };
        e.t = 0;
        ressorts();
        e.a = 0;
        if (e.g) dessinerLevres(e.g, e.img, 0);
      }
    };
    e.lancer = function () {
      if (!e.tourne && hote.getAttribute('data-etat') === 'speaking') { e.tourne = true; G.requestAnimationFrame(pas); }
    };
    new MutationObserver(e.lancer).observe(hote, { attributes: true, attributeFilter: ['data-etat'] });
    e.lancer();
  }
  /* =====================================================================
   *  LE CORPS D'UN PORTRAIT (19/11/2026) : respiration, posture, visage
   *  La photo detouree respire et bouge EN PERMANENCE, selon l'etat de l'avatar :
   *    - RESPIRATION, toujours : un cycle asymetrique (inspiration 38 %, apnee 7 %, expiration
   *      43 %, pause 12 %) qui souleve les epaules et la tete (echelle depuis le bas du cadre :
   *      la tete monte de 1,6 px, les epaules s'elargissent de 0,8 %). Sa periode change sans
   *      a-coup (phase integree) : repos 5,8 s (10 respirations par minute) ; ecoute 6,6 s,
   *      souffle retenu ; reflexion 5,0 s ; parole 4,4 s, un peu plus vite ;
   *    - REPOS : un balancement a peine visible (quatre oscillateurs de 7 a 17 s : jamais deux
   *      fois le meme mouvement) et, toutes les 6 a 14 s, un petit reajustement de la tete ;
   *    - ECOUTE : il se penche vers vous (+2,2 %), incline la tete, LEVE LES SOURCILS, se fige
   *      (balancement divise par trois) et acquiesce imperceptiblement sur votre voix (`--micro`) ;
   *    - REFLEXION : menton un peu baisse, tete inclinee de l'autre cote, sourcils fronces ;
   *    - PAROLE : respiration plus rapide, balancement plus vif, et la tete marque les accents de
   *      sa voix (enveloppe `--bouche` : hochement, sourcils sur les syllabes fortes).
   *  Chaque grandeur rejoint sa cible par un ressort critique : aucun rebond, aucun saut d'un etat
   *  a l'autre. Le modele est PUR (`modeleCorps`, hasard a graine) ; `animerCorps` le fait tourner
   *  a l'horloge (30 images/s au repos, a l'arret quand la page est cachee) et pose la matrice du
   *  cadre `.av-portrait-in` : la photo, ses reflets, sa bouche et ses sourcils bougent ensemble.
   *  Mouvements reduits au tiers si le systeme le demande (prefers-reduced-motion).
   * ===================================================================== */
  var CORPS = {
    repos: { periode: 5.8, souffle: 1, balance: 1, vitesse: 1, penche: 1, incline: 0, baisse: 0, sourcils: 0 },
    listening: { periode: 6.6, souffle: 0.6, balance: 0.35, vitesse: 0.7, penche: 1.022, incline: -1.1, baisse: 0.6, sourcils: 0.006 },
    processing: { periode: 5.0, souffle: 0.8, balance: 0.5, vitesse: 1, penche: 1.008, incline: 0.7, baisse: 1, sourcils: -0.003 },
    speaking: { periode: 4.4, souffle: 0.75, balance: 1.35, vitesse: 1.35, penche: 1.01, incline: 0, baisse: 0, sourcils: 0 }
  };
  var BALANCE = [13.1, 7.7, 17.3, 9.4];          /* periodes (s) des oscillateurs du balancement */
  /* LE CLIGNEMENT (portraits aux yeux visibles) : l'intervalle (s, min..max) entre deux clignements
     par etat -- moins souvent a l'ecoute (attention), plus souvent en reflexion, parfois double ;
     fermeture 90 ms, paupiere close 50 ms, ouverture 140 ms. */
  var CLIGNE = { repos: [3.2, 6.5, 0.12], listening: [5, 9, 0.05], processing: [1.8, 3.6, 0.35], speaking: [2.8, 5.5, 0.1] };
  var CLIGNE_DUREES = [0.09, 0.05, 0.14];

  /* La forme d'un cycle de respiration, 0..1, a la phase `phi` (0..1). PURE. */
  function souffleForme(phi) {
    phi -= Math.floor(phi);
    if (phi < 0.38) return 0.5 - 0.5 * Math.cos(Math.PI * phi / 0.38);
    if (phi < 0.45) return 1;
    if (phi < 0.88) return 0.5 + 0.5 * Math.cos(Math.PI * (phi - 0.45) / 0.43);
    return 0;
  }

  /* Ressort critique integre EXACTEMENT sur dt (stable a tout pas) : r.x rejoint `cible` en
     ~tau secondes, sans rebond. */
  function ressort(r, cible, dt, tau) {
    var w = 4.6 / tau, y = r.x - cible, c2 = r.v + w * y, e = Math.exp(-w * dt);
    r.x = cible + (y + c2 * dt) * e;
    r.v = (r.v - w * c2 * dt) * e;
  }

  /* Ressort SOUS-AMORTI d'un servomoteur (frequence propre `f` Hz, amortissement `z` < 1) : il part vite,
     depasse un peu sa consigne et s'y pose -- le mouvement d'une piece mecanique, pas d'un muscle. Euler
     semi-implicite par sous-pas de 4 ms (stable a tout pas d'image). */
  function servoRessort(r, cible, dt, f, z) {
    var w = 2 * Math.PI * f, n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
    for (var i = 0; i < n; i++) { r.v += (w * w * (cible - r.x) - 2 * z * w * r.v) * h; r.x += r.v * h; }
  }

  /* Le modele : `m.pas(dt, etat, bouche, micro)` -> la pose de l'instant { souffle 0..1,
     echelle (respiration, depuis le bas), rotation (degres, balancement autour du bassin),
     decalage (px), penche (echelle autour du cou), tete (inclinaison, degres), baisse (px),
     sourcils (fraction de la hauteur de l'image, + = leves) }. Les px valent pour un cadre de
     300 px (`matriceCorps` les met a l'echelle). PUR (hasard a graine). */
  function modeleCorps(germe) {
    var R = graine(germe || 7), r = {};
    ['souffle', 'balance', 'vitesse', 'penche', 'incline', 'baisse', 'sourcils', 'hoche', 'flash'].forEach(function (k) {
      r[k] = { x: CORPS.repos[k] == null ? 0 : CORPS.repos[k], v: 0 };
    });
    var m = { phi: R(), periode: CORPS.repos.periode, osc: [R(), R(), R(), R()], r: r,
      vite: 0, lent: 0, microV: 0, microL: 0, ajuste: 0, prochain: 3 + R() * 6,
      cligne: { t: -1, prochain: 1.2 + R() * 3, double: false } };
    /* la tete mobile tire son propre hasard : le reste du corps garde exactement le sien */
    var Rt = graine(((germe || 7) * 31 + 5) % 2147483647 || 5);
    r.tourne = { x: 0, v: 0 };
    m.tete = { cible: 0, attente: 0.4, depuis: 9, cote: 0 };
    /* `m.ecoute` (0..1) : la tete penchee a l'ecoute -- pose par `animerCorps` depuis le catalogue */
    m.ecoute = 0;
    /* `m.servo` : la tete est celle d'un ROBOT (tete mobile, ou `torse.servo`) -- elle bouge aussi au repos
       (coups d'oeil) et en reflexion (balayage), par un servomoteur (ressort sous-amorti) ; `m.souffleMax`
       (`torse.souffle`, 0..1) : 0 = un robot qui ne respire pas */
    m.servo = 0;
    m.souffleMax = 1;
    /* les OBJECTIFS tirent eux aussi leur propre hasard */
    var Ro = graine(((germe || 7) * 53 + 11) % 2147483647 || 11);
    r.objectif = { x: 0, v: 0 };
    m.obj = { t: 0, prochain: 4 + 8 * Ro(), cible: 0, tenue: 0 };
    /* les BRAS tirent eux aussi leur propre hasard */
    var Rb = graine(((germe || 7) * 71 + 13) % 2147483647 || 13);
    r.bras0 = { x: 0, v: 0 };
    r.bras1 = { x: 0, v: 0 };
    m.bras = { cibles: [0, 0], attente: 0.3, depuis: 9, t: 0 };
    m.pas = function (dt, etat, bouche, micro) {
      dt = Math.max(0, Math.min(0.05, +dt || 0));
      if (!CORPS[etat]) etat = 'repos';
      var c = CORPS[etat], i;
      m.periode += (c.periode - m.periode) * Math.min(1, dt / 1.5);
      m.phi = (m.phi + dt / m.periode) % 1;
      for (i = 0; i < 4; i++) m.osc[i] = (m.osc[i] + dt * r.vitesse.x / BALANCE[i]) % 1;
      m.prochain -= dt;
      if (m.prochain <= 0) { m.ajuste = (R() * 2 - 1) * 0.45; m.prochain = 6 + R() * 8; }
      bouche = Math.max(0, Math.min(1, +bouche || 0));
      micro = Math.max(0, Math.min(1, +micro || 0));
      m.vite += (bouche - m.vite) * Math.min(1, dt / (bouche > m.vite ? 0.03 : 0.12));
      m.lent += (bouche - m.lent) * Math.min(1, dt / 0.45);
      m.microV += (micro - m.microV) * Math.min(1, dt / (micro > m.microV ? 0.04 : 0.15));
      m.microL += (micro - m.microL) * Math.min(1, dt / 0.6);
      var accent = etat === 'speaking' ? Math.min(1, Math.max(0, m.vite - m.lent) * 3) : 0;
      var acquiesce = etat === 'listening' ? Math.min(1, Math.max(0, m.microV - m.microL) * 3) : 0;
      var libre = etat === 'repos' || etat === 'speaking';
      /* un robot qui ne respire pas (`souffleMax` 0) : aucun souffle, des la premiere image */
      if (!(m.souffleMax > 0)) { r.souffle.x = 0; r.souffle.v = 0; }
      else ressort(r.souffle, c.souffle * Math.min(1, m.souffleMax), dt, 1.2);
      ressort(r.balance, c.balance, dt, 1);
      ressort(r.vitesse, c.vitesse, dt, 1);
      ressort(r.penche, c.penche, dt, 0.7);
      ressort(r.incline, c.incline + (libre ? m.ajuste : 0), dt, 0.9);
      ressort(r.baisse, c.baisse, dt, 0.7);
      ressort(r.sourcils, c.sourcils, dt, 0.5);
      ressort(r.hoche, accent * 0.6 + acquiesce * 0.3, dt, 0.18);
      ressort(r.flash, accent > 0.35 ? 0.003 : 0, dt, 0.25);
      /* LA TETE MOBILE (C-3PO, « comme dans le film ») : quand il parle, des mouvements de servomoteur
         d'un cote a l'autre -- sur un accent fort de la voix (au plus tot 0,9 s apres le precedent) ou apres
         une tenue de 1,1 a 2,4 s, une nouvelle position : du cote oppose le plus souvent (amplitude 0,45 a 1),
         parfois du meme cote, parfois de face. Tout autre etat la ramene de face, plus lentement. */
      var tt = m.tete;
      tt.attente -= dt;
      tt.depuis += dt;
      if (etat === 'speaking') {
        if ((accent > 0.45 && tt.depuis > 0.9) || tt.attente <= 0) {
          var de = Rt();
          if (de < 0.15 && tt.cible !== 0) tt.cible = 0;
          else {
            var cote = tt.cible === 0 ? (Rt() < 0.5 ? -1 : 1) : (de < 0.85 ? (tt.cible > 0 ? -1 : 1) : (tt.cible > 0 ? 1 : -1));
            tt.cible = cote * (0.45 + 0.55 * Rt());
          }
          tt.attente = 1.1 + 1.3 * Rt();
          tt.depuis = 0;
        }
        tt.cote = 0;
      } else if (etat === 'listening' && m.ecoute > 0) {
        /* A L'ECOUTE (`tete.ecoute`) : la tete se penche d'un cote, tiree au sort, et y reste */
        if (!tt.cote) tt.cote = Rt() < 0.5 ? -1 : 1;
        tt.cible = tt.cote * m.ecoute;
        tt.attente = 0.15 + 0.3 * Rt();
      } else if (m.servo && etat === 'repos') {
        /* AU REPOS, un robot jette des coups d'oeil : toutes les 2,5 a 6 s, une petite position tenue 1,2 a
           3,5 s, puis le plus souvent le retour de face */
        if (tt.attente <= 0) {
          if (tt.cible !== 0 && Rt() < 0.55) { tt.cible = 0; tt.attente = 2.5 + 3.5 * Rt(); }
          else { tt.cible = (Rt() < 0.5 ? -1 : 1) * (0.2 + 0.35 * Rt()); tt.attente = 1.2 + 2.3 * Rt(); }
        }
        tt.cote = 0;
      } else if (m.servo && etat === 'processing') {
        /* EN REFLEXION, il balaie : de petits pas d'un cote a l'autre, toutes les 0,6 a 1,1 s */
        if (tt.attente <= 0) {
          tt.cible = (tt.cible > 0 ? -1 : 1) * (0.15 + 0.3 * Rt());
          tt.attente = 0.6 + 0.5 * Rt();
        }
        tt.cote = 0;
      } else {
        tt.cible = 0;
        tt.cote = 0;
        tt.attente = 0.15 + 0.3 * Rt();
      }
      if (m.servo) {
        /* le servomoteur : vif en parole et en reflexion (il depasse un peu), plus doux a l'ecoute */
        if (etat === 'speaking') servoRessort(r.tourne, tt.cible, dt, 2.4, 0.5);
        else if (etat === 'processing') servoRessort(r.tourne, tt.cible, dt, 2.1, 0.55);
        else if (etat === 'listening') servoRessort(r.tourne, tt.cible, dt, 1.1, 0.75);
        else servoRessort(r.tourne, tt.cible, dt, 1.5, 0.62);
      } else ressort(r.tourne, tt.cible, dt, etat === 'speaking' ? 0.26 : (etat === 'listening' && m.ecoute > 0 ? 0.5 : 0.7));
      /* LES OBJECTIFS (`portrait.objectifs`) : 0 = au repos, 1 = grossis au maximum. Ils s'ouvrent a l'ecoute (et suivent
         un peu la voix entendue), cherchent leur mise au point en reflexion (un va-et-vient irregulier),
         fremissent avec la voix en parole ; au repos, une rare mise au point (toutes les 6 a 14 s, un
         leger zoom tenu 0,8 a 1,8 s). */
      var ob = m.obj, cibleO, tauO;
      ob.t += dt;
      /* hors du repos, une mise au point en cours est abandonnee (sinon, de retour au repos, l'objectif
         resterait grossi jusqu'a la suivante) */
      if (etat !== 'repos') { ob.tenue = 0; ob.cible = 0; }
      if (etat === 'listening') { cibleO = 0.8 + 0.2 * m.microV; tauO = 0.3; }
      else if (etat === 'processing') {
        cibleO = 0.4 + 0.22 * Math.sin(2 * Math.PI * ob.t / 1.1) + 0.12 * Math.sin(2 * Math.PI * ob.t / 0.37);
        tauO = 0.12;
      } else if (etat === 'speaking') { cibleO = 0.15 + 0.7 * m.vite; tauO = 0.06; }
      else {
        ob.prochain -= dt;
        if (ob.tenue > 0) { ob.tenue -= dt; if (ob.tenue <= 0) ob.cible = 0; }
        else if (ob.prochain <= 0) { ob.cible = 0.2 + 0.25 * Ro(); ob.tenue = 0.8 + Ro(); ob.prochain = 6 + 8 * Ro(); }
        cibleO = ob.cible;
        tauO = 0.45;
      }
      ressort(r.objectif, cibleO, dt, tauO);
      /* LES BRAS (`portrait.bras` : TARS) : quand il parle, ses blocs exterieurs gesticulent -- sur un accent
         de la voix (au plus tot 0,35 s apres le precedent) ou apres 0,45 a 1,1 s, chaque bloc prend une
         nouvelle position (-1..1), le plus souvent a l'oppose de l'autre, plus ample quand la voix est forte ;
         a l'ecoute ils se levent a peine, en reflexion ils oscillent lentement en alternance, au repos ils
         reviennent au corps. Des servomoteurs : rapides en parole, doux sinon. */
      var mb = m.bras;
      mb.attente -= dt;
      mb.depuis += dt;
      mb.t += dt;
      if (etat === 'speaking') {
        if ((accent > 0.35 && mb.depuis > 0.35) || mb.attente <= 0) {
          var fort = 0.45 + 0.55 * Math.min(1, m.lent * 1.6), sens = Rb() < 0.5 ? -1 : 1;
          mb.cibles[0] = sens * fort * (0.4 + 0.6 * Rb());
          mb.cibles[1] = (Rb() < 0.75 ? -sens : sens) * fort * (0.4 + 0.6 * Rb());
          if (Rb() < 0.12) mb.cibles[Rb() < 0.5 ? 0 : 1] = 0;
          mb.attente = 0.45 + 0.65 * Rb();
          mb.depuis = 0;
        }
      } else if (etat === 'listening') { mb.cibles[0] = mb.cibles[1] = 0.12; mb.attente = 0.2; }
      else if (etat === 'processing') {
        var al = 0.22 * Math.sin(2 * Math.PI * mb.t / 1.8);
        mb.cibles[0] = al; mb.cibles[1] = -al; mb.attente = 0.2;
      } else if (mb.attente <= 0) {
        /* AU REPOS, un bloc se reajuste de temps en temps (tenu 0,9 a 2,1 s, puis 3 a 7 s immobile) */
        if (mb.cibles[0] || mb.cibles[1]) { mb.cibles[0] = mb.cibles[1] = 0; mb.attente = 3 + 4 * Rb(); }
        else { mb.cibles[Rb() < 0.5 ? 0 : 1] = (Rb() < 0.5 ? -1 : 1) * (0.1 + 0.12 * Rb()); mb.attente = 0.9 + 1.2 * Rb(); }
      }
      var tauB = etat === 'speaking' ? 0.12 : 0.45;
      ressort(r.bras0, mb.cibles[0], dt, tauB);
      ressort(r.bras1, mb.cibles[1], dt, tauB);
      /* le clignement */
      var cl = m.cligne, ferme = 0;
      cl.prochain -= dt;
      if (cl.t < 0 && cl.prochain <= 0) {
        var iv = CLIGNE[etat];
        cl.t = 0;
        cl.double = R() < iv[2];
        cl.prochain = iv[0] + R() * (iv[1] - iv[0]);
      }
      if (cl.t >= 0) {
        cl.t += dt;
        var F = CLIGNE_DUREES[0], T = CLIGNE_DUREES[1], O = CLIGNE_DUREES[2], u;
        if (cl.t < F) { u = cl.t / F; ferme = u * u * (3 - 2 * u); }
        else if (cl.t < F + T) ferme = 1;
        else if (cl.t < F + T + O) { u = (cl.t - F - T) / O; ferme = 1 - u * u * (3 - 2 * u); }
        else {
          cl.t = -1;
          if (cl.double) { cl.double = false; cl.prochain = 0.12; }
        }
      }
      var b = souffleForme(m.phi) * r.souffle.x, bal = r.balance.x, P2 = 2 * Math.PI;
      return {
        souffle: b,
        echelle: 1 + 0.008 * b,
        rotation: bal * 0.3 * (0.62 * Math.sin(P2 * m.osc[0]) + 0.38 * Math.sin(P2 * m.osc[1])),
        decalage: bal * 0.6 * (0.55 * Math.sin(P2 * m.osc[2]) + 0.45 * Math.sin(P2 * m.osc[3])),
        penche: r.penche.x + r.hoche.x * 0.004,
        tete: r.incline.x,
        baisse: r.baisse.x + r.hoche.x * 1.3,
        sourcils: r.sourcils.x + r.flash.x,
        paupieres: ferme,
        tourne: Math.max(-1, Math.min(1, r.tourne.x)),
        objectif: Math.max(0, Math.min(1, r.objectif.x)),
        bras: [Math.max(-1, Math.min(1, r.bras0.x)), Math.max(-1, Math.min(1, r.bras1.x))]
      };
    };
    return m;
  }

  /* La pose attenuee (mouvements reduits). PURE. */
  function attenuerCorps(s, k) {
    return { souffle: s.souffle * k, echelle: 1 + (s.echelle - 1) * k, rotation: s.rotation * k, decalage: s.decalage * k,
      penche: 1 + (s.penche - 1) * k, tete: s.tete * k, baisse: s.baisse * k, sourcils: s.sourcils * k,
      paupieres: s.paupieres || 0, tourne: (s.tourne || 0) * k, objectif: (s.objectif || 0) * k,
      bras: (s.bras || [0, 0]).map(function (v) { return v * k; }) };
  }

  /* La matrice CSS du cadre (repere : son coin haut-gauche, cote W px) : balancement autour d'un
     pivot sous le cadre (le bassin), respiration depuis le bas (les epaules), la tete autour du
     cou (inclinaison, penche), puis le hochement. PURE. */
  function matriceCorps(s, W, cx) {
    W = W || 300;
    /* `cx` : le centre du personnage, en fraction de la largeur (un duo : chacun autour du sien) */
    var k = W / 300, M = [1, 0, 0, 1, 0, 0], X = (cx == null || isNaN(cx) ? 0.5 : +cx) * W;
    function fois(B) {
      M = [M[0] * B[0] + M[2] * B[1], M[1] * B[0] + M[3] * B[1], M[0] * B[2] + M[2] * B[3], M[1] * B[2] + M[3] * B[3],
        M[0] * B[4] + M[2] * B[5] + M[4], M[1] * B[4] + M[3] * B[5] + M[5]];
    }
    function autour(px, py, B) { fois([1, 0, 0, 1, px, py]); fois(B); fois([1, 0, 0, 1, -px, -py]); }
    function rot(deg) { var a = deg * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a); return [c, sn, -sn, c, 0, 0]; }
    fois([1, 0, 0, 1, (s.decalage || 0) * k, 0]);
    autour(X, 1.6 * W, rot(s.rotation || 0));
    autour(X, W, [s.echelle || 1, 0, 0, s.echelle || 1, 0, 0]);
    autour(X, 0.78 * W, rot(s.tete || 0));
    autour(X, 0.78 * W, [s.penche || 1, 0, 0, s.penche || 1, 0, 0]);
    fois([1, 0, 0, 1, 0, (s.baisse || 0) * k]);
    return M;
  }

  /* La matrice CSS d'un corps SUSPENDU (GLaDOS) : tout tourne autour de l'ATTACHE (`a.pivot`, fractions du cadre) --
     le balancement lent devient un pendule (`balance` degres par unite), l'inclinaison d'ecoute ou de reflexion la
     penche (`incline`), le hochement des accents de la voix la fait plonger un peu (`hoche`) ; la respiration est une
     tres legere echelle depuis l'attache. PURE. */
  function matriceSuspendu(s, W, a) {
    W = W || 300;
    a = a || {};
    var nb = function (v, d) { return v != null && isFinite(+v) ? +v : d; };
    var px = nb(a.pivot && a.pivot[0], 0.5) * W, py = nb(a.pivot && a.pivot[1], 0) * W;
    var deg = (s.rotation || 0) * nb(a.balance, 5) + (s.tete || 0) * nb(a.incline, 1.2) + (s.baisse || 0) * nb(a.hoche, 1.5);
    var an = deg * Math.PI / 180, co = Math.cos(an), sn = Math.sin(an), e = 1 + ((s.echelle || 1) - 1) * 0.6;
    var A = co * e, B = sn * e, C2 = -sn * e, D2 = co * e;
    return [A, B, C2, D2, px - (A * px + C2 * py), py - (B * px + D2 * py)];
  }

  /* La matrice CSS du cadre de la TETE MOBILE : celle du corps, puis la tete autour de son pivot (le bas
     du cou) -- decalee de cote, inclinee (le haut suit le decalage) et un peu etroite, comme une tete qui
     se tourne. `a` : { pivot [x, y] (fractions), angle (degres), decalage (fraction de W), ecrase }. PURE. */
  function matriceTete(s, W, cx, a) {
    W = W || 300;
    a = a || {};
    var nb = function (v, d) { return v != null && isFinite(+v) ? +v : d; };
    var M = matriceCorps(s, W, cx), t = Math.max(-1, Math.min(1, nb(s.tourne, 0)));
    var px = nb(a.pivot && a.pivot[0], 0.5) * W, py = nb(a.pivot && a.pivot[1], 0.5) * W;
    var ang = nb(a.angle, 4) * t * Math.PI / 180, co = Math.cos(ang), sn = Math.sin(ang);
    var sx = 1 - nb(a.ecrase, 0.03) * Math.abs(t), dx = nb(a.decalage, 0.01) * W * t;
    var L = [co * sx, sn * sx, -sn, co, 0, 0];
    L[4] = px + dx - (L[0] * px + L[2] * py);
    L[5] = py - (L[1] * px + L[3] * py);
    return [M[0] * L[0] + M[2] * L[1], M[1] * L[0] + M[3] * L[1], M[0] * L[2] + M[2] * L[3], M[1] * L[2] + M[3] * L[3],
      M[0] * L[4] + M[2] * L[5] + M[4], M[1] * L[4] + M[3] * L[5] + M[5]];
  }

  /* La matrice CSS du cadre d'un BRAS (bloc `k` de `bras`, cote -1 a gauche, +1 a droite) : celle du corps,
     puis le bloc autour de son articulation (`pivot` [x, y], fractions) -- il glisse verticalement
     (`glisse` x position), se raccourcit vu de face en basculant (`ecrase` x |position|) et tourne un peu
     dans le plan (`angle`, le haut vers l'exterieur). `a` : [glisse, ecrase, ombre, angle]. PURE. */
  function matriceBras(s, W, cx, k, cote, pivot, a) {
    W = W || 300;
    a = a || [];
    var nb = function (v, d) { return v != null && isFinite(+v) ? +v : d; };
    var M = matriceCorps(s, W, cx), b = Math.max(-1, Math.min(1, nb((s.bras || [])[k], 0)));
    var px = nb(pivot && pivot[0], 0.5) * W, py = nb(pivot && pivot[1], 0.5) * W;
    var sy = 1 - nb(a[1], 0.05) * Math.abs(b), dy = nb(a[0], 0.025) * W * b;
    var ang = nb(a[3], 0) * b * (cote < 0 ? -1 : 1) * Math.PI / 180, co = Math.cos(ang), sn = Math.sin(ang);
    var L = [co, sn, -sn * sy, co * sy, 0, 0];
    L[4] = px - (L[0] * px + L[2] * py);
    L[5] = py + dy - (L[1] * px + L[3] * py);
    return [M[0] * L[0] + M[2] * L[1], M[1] * L[0] + M[3] * L[1], M[0] * L[2] + M[2] * L[3], M[1] * L[2] + M[3] * L[3],
      M[0] * L[4] + M[2] * L[5] + M[4], M[1] * L[4] + M[3] * L[5] + M[5]];
  }

  /* =====================================================================
   *  LE TORSE QUI RESPIRE (09/12/2026, `portrait.torse`) : plus de zoom de tout l'avatar. L'image est
   *  posee sur un maillage (WebGL) que la respiration DEFORME, comme un corps :
   *    - le HAUT DU TORSE se souleve (`leve`, fraction de l'image) : tout ce qui est au-dessus des epaules
   *      monte d'autant, la montee s'eteint jusqu'a la taille (la poitrine s'etire, le ventre reste) ;
   *    - les EPAULES se haussent un peu plus sur les cotes (`epaule` x `leve`) ;
   *    - la POITRINE s'elargit (`gonfle`), en cloche du cou a la taille, centree sur la poitrine ;
   *    - la TETE est portee (rigide au-dessus du `menton`) : elle s'incline, se penche, hoche et, pour un
   *      robot (`servo` [degres, decalage]), tourne par son servomoteur -- le COU, du menton au `cou`,
   *      fait la jonction (la tete ne tourne plus avec tout le corps).
   *  Les reperes (menton, cou, epaules, poitrine, taille, `cx`) sont RELEVES sur l'image, en fractions.
   *  Les calques du visage (bouche, sourcils, paupieres, lueurs, reflets) suivent la tete par la MEME
   *  transformation (`calqueTorse`) ; ceux du torse suivent le torse a leur hauteur. PUR et teste sous Node.
   * ===================================================================== */
  function lisseTorse(a, b, x) {
    if (!(b > a)) return x < a ? 0 : 1;
    var u = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return u * u * (3 - 2 * u);
  }
  /* La pose du torse a l'instant, depuis la sortie du corps `s` (`modeleCorps`) : R (montee, fraction),
     E (haussement des epaules), G (elargissement), A (la tete : matrice [a, b, c, d, e, f] en fractions,
     autour du pied du cou). PURE. */
  function poseTorse(T, s) {
    var b = Math.max(0, +s.souffle || 0), nb = function (v, d) { return v != null && isFinite(+v) ? +v : d; };
    var leve = nb(T.leve, 0.0045), sv = T.servo || null, t = Math.max(-1, Math.min(1, nb(s.tourne, 0)));
    var ang = (nb(s.tete, 0) * 0.9 + (sv ? nb(sv[0], 0) * t : 0)) * Math.PI / 180;
    var sig = 1 + (nb(s.penche, 1) - 1) * 0.6, sx = 1 - (sv ? 0.02 * Math.abs(t) : 0);
    var co = Math.cos(ang), sn = Math.sin(ang), px = nb(T.cx, 0.5), py = nb(T.cou, 0.7);
    var A = [sig * co * sx, sig * sn * sx, -sig * sn, sig * co, 0, 0];
    A[4] = px - (A[0] * px + A[2] * py) + (sv ? nb(sv[1], 0) * t : 0);
    A[5] = py - (A[1] * px + A[3] * py) + nb(s.baisse, 0) / 300;
    return { R: leve * b, E: leve * nb(T.epaule, 0.4) * b, G: nb(T.gonfle, 0.007) * b, A: A };
  }
  /* Le champ : ou va le point (x, y) de l'image (fractions) sous la pose `P`. PUR. */
  function champTorse(T, P, x, y) {
    var taille = Math.min(1, T.taille), poi = Math.min(T.poitrine, taille - 0.02);
    var monte = P.R * (1 - lisseTorse(T.epaules, taille, y));
    var hausse = P.E * lisseTorse(T.cou, T.epaules, y) * (1 - lisseTorse(T.epaules, poi, y)) *
      Math.pow(Math.min(1, Math.abs(x - T.cx) / 0.35), 1.5);
    var cloche = lisseTorse(T.cou, poi, y) * (1 - lisseTorse(poi, Math.max(taille, poi + 0.03), y));
    var x1 = T.cx + (x - T.cx) * (1 + P.G * cloche), y1 = y - monte - hausse;
    var wH = 1 - lisseTorse(T.menton, T.cou, y);
    if (wH > 0) {
      var A = P.A, hx = A[0] * x1 + A[2] * y1 + A[4], hy = A[1] * x1 + A[3] * y1 + A[5];
      x1 += (hx - x1) * wH;
      y1 += (hy - y1) * wH;
    }
    return [x1, y1];
  }
  /* La matrice CSS (px, cadre de cote W) d'un calque pose sur l'image a la hauteur `yc` (fraction) : la tete
     (au-dessus du menton) suit exactement le champ ; plus bas, l'approximation affine du torse a sa hauteur. PURE. */
  function calqueTorse(T, P, W, yc) {
    var A = P.A;
    if (yc < T.menton) {
      return [A[0], A[1], A[2], A[3], (A[4] - A[2] * P.R) * W, (A[5] - A[3] * P.R) * W];
    }
    var q = champTorse(T, P, T.cx, yc), k = champTorse(T, P, T.cx + 0.1, yc)[0] - q[0];
    k = k / 0.1;
    return [k, 0, 0, 1, (q[0] - T.cx * k) * W, (q[1] - yc) * W];
  }
  /* Le torse est-il deformable (reperes valables, dans l'ordre) ? PURE. */
  function torseValable(T) {
    if (!T) return false;
    var r = [T.menton, T.cou, T.epaules, T.poitrine, T.taille];
    for (var i = 0; i < r.length; i++) if (!(isFinite(+r[i]) && +r[i] > 0 && (!i || +r[i] > +r[i - 1]))) return false;
    return isFinite(+T.cx);
  }

  /* LE MAILLAGE (WebGL) : l'image du cadre en texture, une grille de 48 x 48 mailles dont les sommets suivent
     `champTorse`. Rend null si WebGL manque, si l'image n'est pas carree ou si elle ne peut servir de texture
     (autre origine) : le cadre garde alors sa photo et son ancien souffle. */
  var MAILLES_TORSE = 48;
  function preparerChair(cadre, img) {
    var doc = cadre.ownerDocument, N = img.naturalWidth;
    if (!doc || !N || N !== img.naturalHeight) return null;
    var cv = doc.createElement('canvas'), gl = null;
    cv.className = 'av-chair';
    try { gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, depth: false, stencil: false }); } catch (e) { gl = null; }
    if (!gl) return null;
    var nuance = function (type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
    };
    var vs = nuance(gl.VERTEX_SHADER, 'attribute vec2 p;attribute vec2 t;varying vec2 v;' +
      'void main(){v=t;gl_Position=vec4(p.x*2.0-1.0,1.0-p.y*2.0,0.0,1.0);}');
    var fs = nuance(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,v);}');
    if (!vs || !fs) return null;
    var pr = gl.createProgram();
    gl.attachShader(pr, vs);
    gl.attachShader(pr, fs);
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    var n = MAILLES_TORSE, nv = (n + 1) * (n + 1), uv = new Float32Array(nv * 2), idx = new Uint16Array(n * n * 6), i, j, k = 0;
    for (j = 0; j <= n; j++) for (i = 0; i <= n; i++) { uv[k++] = i / n; uv[k++] = j / n; }
    k = 0;
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) {
      var a = j * (n + 1) + i;
      idx[k++] = a; idx[k++] = a + 1; idx[k++] = a + n + 1;
      idx[k++] = a + 1; idx[k++] = a + n + 2; idx[k++] = a + n + 1;
    }
    var bt = gl.createBuffer(), bp = gl.createBuffer(), bi = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bt);
    gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
    var lt = gl.getAttribLocation(pr, 't'), lp = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(lt);
    gl.vertexAttribPointer(lt, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bp);
    gl.bufferData(gl.ARRAY_BUFFER, uv, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(lp);
    gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bi);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    var ch = { cv: cv, gl: gl, img: img, uv: uv, pos: new Float32Array(nv * 2), bp: bp, nIdx: idx.length, tex: gl.createTexture(),
      cote: 0, perdu: false };
    gl.bindTexture(gl.TEXTURE_2D, ch.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.clearColor(0, 0, 0, 0);
    cv.addEventListener('webglcontextlost', function (e) { ch.perdu = true; try { e.preventDefault(); } catch (x) { /* */ } });
    return ch;
  }
  /* La texture a la taille d'affichage (le cadre x la densite de l'ecran, au plus 2) : l'image reduite par le
     navigateur en haute qualite, comme il l'aurait affichee. Rend false si elle ne peut servir (autre origine). */
  function texturerChair(ch, largeur) {
    var dpr = Math.min(2, Math.max(1, (G.devicePixelRatio || 1))), cote = Math.max(64, Math.min(2048, Math.round(largeur * dpr)));
    if (Math.abs(cote - ch.cote) < Math.max(8, ch.cote * 0.08)) return true;
    var N = ch.img.naturalWidth, src = ch.img;
    if (cote < N) {
      var c2 = ch.cv.ownerDocument.createElement('canvas'), x = c2.getContext('2d');
      c2.width = c2.height = cote;
      if (!x) return false;
      x.imageSmoothingEnabled = true;
      x.imageSmoothingQuality = 'high';
      x.drawImage(ch.img, 0, 0, cote, cote);
      src = c2;
    }
    var gl = ch.gl;
    try {
      gl.bindTexture(gl.TEXTURE_2D, ch.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    } catch (e) { return false; }
    if (gl.getError() !== gl.NO_ERROR) return false;
    ch.cv.width = ch.cv.height = cote;
    ch.cote = cote;
    return true;
  }
  function dessinerChair(ch, T, P) {
    var gl = ch.gl, uv = ch.uv, pos = ch.pos;
    for (var k = 0; k < uv.length; k += 2) {
      var q = champTorse(T, P, uv[k], uv[k + 1]);
      pos[k] = q[0];
      pos[k + 1] = q[1];
    }
    gl.viewport(0, 0, ch.cv.width, ch.cv.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, ch.bp);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
    gl.drawElements(gl.TRIANGLES, ch.nIdx, gl.UNSIGNED_SHORT, 0);
  }

  /* LES SOURCILS d'un portrait (`portrait.sourcils` : `haut` du front, `ligne` des sourcils, `bas`
     = haut des verres, en fractions de l'image ; `gauche`..`droite`) : un canevas redessine le
     front colonne par colonne quand les sourcils se levent (> 0) ou se froncent (< 0) -- le front
     se tasse au-dessus, la peau s'etire sous les sourcils ; les verres ne bougent jamais. Au repos,
     le canevas est vide : la photo seule. */
  /* Une cote de la zone des sourcils (`ligne`, `pied`, `bas`) : un nombre (une droite) ou une courbe
     [[x, y], ...] relevee colonne par colonne -- des sourcils bas sur de longs cils (Cortana) ne
     laissent qu'une mince bande de peau, qui ne suit pas une droite. */
  function coteSourcils(v, x) {
    if (typeof v === 'number') return v;
    return v && v.length > 1 ? interpolerLigne(v, x) : NaN;
  }
  /* la zone est valable (ligne sous le haut, bas sous la ligne) : rend le plus bas de `bas`, sinon 0.
     Jugee COLONNE PAR COLONNE (aux points releves et sur 64 colonnes) : sur une tete penchee (M3GAN),
     le bas d'un sourcil est plus haut que le haut de l'autre -- chacun reste sous sa propre ligne. */
  function zoneSourcils(so) {
    if (!so || !(so.droite > so.gauche) || typeof so.haut !== 'number') return 0;
    var xs = [], k, bas = -Infinity;
    for (k = 0; k <= 64; k++) xs.push(so.gauche + (so.droite - so.gauche) * k / 64);
    [so.ligne, so.bas].forEach(function (v) {
      if (v && typeof v !== 'number' && v.length) v.forEach(function (q) { if (q && q[0] > so.gauche && q[0] < so.droite) xs.push(q[0]); });
    });
    for (k = 0; k < xs.length; k++) {
      var li = coteSourcils(so.ligne, xs[k]), ba = coteSourcils(so.bas, xs[k]);
      if (!(li > so.haut) || !(ba > li)) return 0;
      bas = Math.max(bas, ba);
    }
    return bas;
  }
  function preparerSourcils(cv, img) {
    var B;
    try { B = JSON.parse(cv.getAttribute('data-sourcils')); } catch (e) { return null; }
    var N = img.naturalWidth, M = img.naturalHeight;
    if (!N || !M || !B || !zoneSourcils(B)) return null;
    var x0 = Math.round(B.gauche * N), y0 = Math.round(B.haut * M);
    var W = Math.max(2, Math.round((B.droite - B.gauche) * N)), H = 2;
    /* chaque colonne : ligne (haut des sourcils), pied (bas des sourcils epais), bas (haut de la peau
       immobile), en rangees entieres de l'image (aucune demi-rangee au raccord) */
    var L = new Float32Array(W), D = new Float32Array(W), Bc = new Float32Array(W);
    var rampe = Math.max(1, 0.05 * N), P = new Float32Array(W);
    for (var c = 0; c < W; c++) {
      var u = Math.min(1, c / rampe, (W - 1 - c) / rampe), x = (x0 + c + 0.5) / N;
      P[c] = u <= 0 ? 0 : u * u * (3 - 2 * u);
      L[c] = Math.round(coteSourcils(B.ligne, x) * M) - y0;
      Bc[c] = Math.round(coteSourcils(B.bas, x) * M) - y0;
      var pied = B.pied == null ? NaN : Math.round(coteSourcils(B.pied, x) * M) - y0;
      D[c] = pied > L[c] && pied < Bc[c] ? pied : 0;
      H = Math.max(H, Bc[c]);
    }
    cv.width = W;
    cv.height = H;
    /* le canevas exactement sur ses pixels (la zone arrondie au pixel de l'image) */
    if (cv.style) {
      cv.style.left = (x0 / N * 100) + '%'; cv.style.top = (y0 / M * 100) + '%';
      cv.style.width = (W / N * 100) + '%'; cv.style.height = (H / M * 100) + '%';
    }
    return { x0: x0, y0: y0, W: W, H: H, L: L, D: D, B: Bc, M: M, P: P, ctx: cv.getContext('2d') };
  }
  function dessinerSourcils(g, img, delta) {
    var ctx = g.ctx, n = 0;
    ctx.clearRect(0, 0, g.W, g.H);
    var d0 = (+delta || 0) * g.M;                         /* en pixels de l'image, + = leves */
    if (Math.abs(d0) < 0.05) return 0;
    for (var c = 0; c < g.W; c++) {
      var L = g.L[c], D = g.D[c], H = g.B[c], d = d0 * g.P[c];
      /* froncés, la peau sous les sourcils se tasse : jamais plus que sa hauteur */
      if (d < 0) d = Math.max(d, -((D || L) < H ? H - (D || L) - 0.5 : 0));
      else d = Math.min(d, L - 0.5);
      if (Math.abs(d) < 0.05 || L < 1) continue;
      ctx.drawImage(img, g.x0 + c, g.y0, 1, L, c, 0, 1, L - d);
      if (D) {
        /* des sourcils EPAIS (`pied`) montent d'un bloc ; la peau s'etire entre eux et le pli des paupieres */
        ctx.drawImage(img, g.x0 + c, g.y0 + L, 1, D - L, c, L - d, 1, D - L);
        ctx.drawImage(img, g.x0 + c, g.y0 + D, 1, H - D, c, D - d, 1, H - D + d);
      } else {
        ctx.drawImage(img, g.x0 + c, g.y0 + L, 1, H - L, c, L - d, 1, H - L + d);
      }
      n++;
    }
    return n;
  }

  /* LES PAUPIERES d'un portrait aux yeux visibles (`portrait.yeux` : pour chaque oeil, le `pli` de la
     paupiere, sa `marge` -- la ligne des cils -- et le `bas` de l'ouverture, en points de l'image) :
     au clignement, la paupiere (du pli a la ligne des cils) glisse et s'etire jusqu'au bas de l'oeil,
     colonne par colonne ; ouverte, le canevas est vide : la photo seule. */
  function interpolerLigne(pts, x) {
    if (x <= pts[0][0]) return pts[0][1];
    for (var i = 1; i < pts.length; i++) {
      if (x <= pts[i][0]) return pts[i - 1][1] + (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]) * (pts[i][1] - pts[i - 1][1]);
    }
    return pts[pts.length - 1][1];
  }
  function preparerPaupieres(cv, img) {
    var Y;
    try { Y = JSON.parse(cv.getAttribute('data-yeux')); } catch (e) { return null; }
    var N = img.naturalWidth, M = img.naturalHeight;
    if (!N || !M || !Y || !Y.length) return null;
    var b = boiteYeux(Y), X0 = Math.floor(b[0] * N), Y0 = Math.floor(b[1] * M);
    var W = Math.max(2, Math.ceil(b[2] * N) - X0), H = Math.max(2, Math.ceil(b[3] * M) - Y0);
    cv.width = W;
    cv.height = H;
    /* le canevas exactement sur ses pixels (la boite arrondie au pixel de l'image) */
    if (cv.style) {
      cv.style.left = (X0 / N * 100) + '%'; cv.style.top = (Y0 / M * 100) + '%';
      cv.style.width = (W / N * 100) + '%'; cv.style.height = (H / M * 100) + '%';
    }
    var col = [];
    for (var c = 0; c < W; c++) {
      var x = (X0 + c + 0.5) / N;
      col[c] = null;
      for (var k = 0; k < Y.length; k++) {
        var o = Y[k], m = o.marge;
        if (x < m[0][0] || x > m[m.length - 1][0]) continue;
        var yp = interpolerLigne(o.pli, x) * M - Y0, ym = interpolerLigne(m, x) * M - Y0;
        /* la frange de cils (`cils`, epaisseur en fraction de l'image : un nombre, ou une courbe
           [[x, epaisseur], ...] quand les cils s'allongent vers le coin de l'oeil) descend d'un bloc ;
           seule la peau s'etire */
        var ep = typeof o.cils === 'number' ? o.cils : (o.cils && o.cils.length > 1 ? interpolerLigne(o.cils, x) : 0.006);
        col[c] = { p: yp, c: Math.max(yp, ym - (ep || 0.006) * M), m: ym, b: interpolerLigne(o.bas, x) * M - Y0 };
      }
    }
    /* la peau de la paupiere ADOUCIE : etiree jusqu'a huit fois a la fermeture, le grain de la peau
       ferait des stries verticales ; la frange de cils, elle, reste nette (lue sur la photo) */
    var doux = null, mg = 4;
    try {
      var oc = G.document && G.document.createElement ? G.document.createElement('canvas') : null;
      var octx = oc && oc.getContext ? oc.getContext('2d') : null;
      if (octx && 'filter' in octx) {
        oc.width = W + 2 * mg; oc.height = H + 2 * mg;
        octx.filter = 'blur(' + Math.max(1, N / 520).toFixed(2) + 'px)';
        octx.drawImage(img, X0 - mg, Y0 - mg, W + 2 * mg, H + 2 * mg, 0, 0, W + 2 * mg, H + 2 * mg);
        /* `doux` (fraction de la largeur de l'image, M3GAN) : une paupiere fardee, mince et etiree jusqu'a six fois,
           se strie colonne par colonne -- sa peau est en plus lissee a l'HORIZONTALE (reduite puis rendue a sa
           largeur), jamais en hauteur : la frange de cils ne s'y melange pas */
        var dh = 0;
        for (var q = 0; q < Y.length; q++) dh = Math.max(dh, +Y[q].doux || 0);
        var kx = Math.round(dh * N);
        if (kx >= 2) {
          var tc = G.document.createElement('canvas'), tx = tc.getContext && tc.getContext('2d');
          if (tx) {
            tc.width = Math.max(1, Math.round((W + 2 * mg) / kx)); tc.height = H + 2 * mg;
            tx.imageSmoothingQuality = 'high';
            tx.drawImage(oc, 0, 0, W + 2 * mg, H + 2 * mg, 0, 0, tc.width, tc.height);
            octx.filter = 'none';
            octx.clearRect(0, 0, W + 2 * mg, H + 2 * mg);
            octx.imageSmoothingQuality = 'high';
            octx.drawImage(tc, 0, 0, tc.width, tc.height, 0, 0, W + 2 * mg, H + 2 * mg);
          }
        }
        doux = oc;
      }
    } catch (e) { doux = null; }
    return { X0: X0, Y0: Y0, W: W, H: H, col: col, doux: doux, mg: mg, ctx: cv.getContext('2d') };
  }
  function dessinerPaupieres(g, img, fermeture) {
    var ctx = g.ctx, n = 0, f = Math.max(0, Math.min(1, +fermeture || 0));
    ctx.clearRect(0, 0, g.W, g.H);
    if (f < 0.01) return 0;
    for (var c = 0; c < g.W; c++) {
      var k = g.col[c];
      if (!k || k.b - k.m < 0.3 || k.m - k.p < 0.5) continue;
      /* la course : jusqu'au bas de l'oeil, un pixel au-dela une fois close (aucun blanc ne reste) */
      var course = f * (k.b - k.m + 1);
      if (k.c - k.p >= 0.5) {
        if (g.doux) ctx.drawImage(g.doux, g.mg + c, g.mg + k.p, 1, k.c - k.p, c, k.p, 1, k.c - k.p + course);
        else ctx.drawImage(img, g.X0 + c, g.Y0 + k.p, 1, k.c - k.p, c, k.p, 1, k.c - k.p + course);
      }
      ctx.drawImage(img, g.X0 + c, g.Y0 + k.c, 1, k.m - k.c, c, k.c + course, 1, k.m - k.c);
      n++;
    }
    return n;
  }

  /* ---------------------------------------------------------------- HOLOGRAMME VIVANT
   * `portrait.holo` (J.A.R.V.I.S.) : un ANNEAU DE RUBANS DE PARTICULES, dessine en direct sur un canevas, autour
   * d'une petite sphere de points. Chaque ruban est une bande de points (rangees en travers, bords plus denses)
   * qui fait le tour du noyau : son rayon ONDULE (trois harmoniques entieres qui glissent, d'une graine), sa
   * largeur se TORD (sinus entier : la bande se retourne, s'amincit en un fil vif puis s'elargit), et il tourne
   * lentement, chacun a sa vitesse et dans son sens ; une poussiere de points s'echappe des bords.
   * Les points s'accumulent en lumiere ADDITIVE dans un tampon a la resolution REELLE de l'ecran (pixels du
   * peripherique, echelle CSS comprise) puis passent par une rampe de couleurs (sombre -> clair -> coeur) : nets
   * au pixel, plus vifs ou les bandes se croisent. Etats : repos lent ; ecoute : l'anneau s'ouvre et ondule avec
   * la voix entendue (`--micro`) ; reflexion : tout accelere, les bandes se tordent, la sphere scintille ;
   * parole : les ondes gonflent et courent avec la voix (`--bouche`), le noyau s'allume.
   * `holoImage` rend le meme anneau a un instant donne (le portrait fixe, la vignette).
   * Parametres : centre [x, y] et rayon (fractions du cadre), couleur / clair / coeur, graine, points (par ruban),
   * travers (rangees), poussiere ; brins [[largeur, ondulation (x rayon), torsions par tour, vitesse rad/s,
   * eclat 0..1], ...] ; noyau [rayon (x anneau), points] ; cercles [rayon (x anneau), ...] (cercles d'interface).
   *
   * SPHERE SUR PHOTO (`photo: true`, J.A.R.V.I.S. depuis le 08/12/2026) : l'image du client reste visible (fond
   * rendu transparent) et le canevas l'ANIME par-dessus, en lumiere additive, sur ses reperes RELEVES : centre et
   * rayon = la sphere ; `noyau` [1, n] = des points qui tournent sur sa surface ; `orbites` [[cx, cy, a, b, angle
   * (degres), vitesse rad/s, cometes, eclat], ...] = des cometes qui parcourent les anneaux (masquees derriere la
   * sphere) ; `faisceau` [x, y haut, y bas, demi-largeur haut, demi-largeur bas, particules] = des grains qui
   * montent du socle a la sphere ; `socle` [cx, cy, rayon, aplatissement] = des ondes qui s'ouvrent sur le socle.
   * Etats : repos (cometes lentes, coeur qui respire, une onde du socle de temps en temps) ; ecoute (des ondes
   * sortent de la sphere avec la voix entendue `--micro`, les anneaux s'ouvrent) ; reflexion (tout accelere, une
   * ligne de balayage parcourt la sphere de haut en bas, la surface scintille) ; parole (le coeur s'allume et
   * lance des ondes sur les accents de `--bouche`, le faisceau monte plus vite et plus vif). */
  var HOLO_ETATS = {
    repos: { vit: 1, eclat: 0.9, ampl: 1, taille: 1, scintille: 0, torsion: 1, balaye: 0, ecoute: 0, tour: 0.5 },
    listening: { vit: 1.3, eclat: 1, ampl: 1.2, taille: 1.03, scintille: 0, torsion: 1.1, balaye: 0, ecoute: 1, tour: 1 },
    processing: { vit: 2.8, eclat: 0.95, ampl: 0.85, taille: 0.97, scintille: 1, torsion: 2.4, balaye: 1, ecoute: 0, tour: 2.4 },
    speaking: { vit: 1.5, eclat: 1, ampl: 1.12, taille: 1, scintille: 0, torsion: 1.3, balaye: 0, ecoute: 0, tour: 1.35 }
  };
  /* `tour` : l'allure des ROTATIONS de la sphere sur photo (anneaux, sol, globe) -- veille lente, ecoute,
     parole (relevee par la voix), reflexion rapide ; rejointe lentement (`TOUR_LISSAGE` par seconde) : on voit
     tout accelerer et ralentir */
  var TOUR_LISSAGE = 0.9;
  var HOLO_DEFAUT = {
    centre: [0.5, 0.5], rayon: 0.36, couleur: '#178F88', clair: '#6FD8CF', coeur: '#D6FFFA', graine: 11,
    points: 320, travers: 6, poussiere: 700,
    brins: [[0.07, 0.05, 3, 0.09, 1], [0.05, 0.04, 4, -0.07, 0.9], [0.06, 0.06, 2, 0.12, 0.8]],
    noyau: [0.19, 150], cercles: [0.42, 0.62]
  };
  function rvb(hex) {
    var h = String(hex || '#ffffff').replace('#', '');
    if (h.length === 3) h = h.replace(/(.)/g, '$1$1');
    var n = parseInt(h, 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (Math.round(Math.max(0, Math.min(1, a)) * 1000) / 1000) + ')'; }
  /* la rampe de couleurs du tampon : intensite 0..2 -> pixel (0..1 : sombre -> clair, opacite croissante ;
     1..2 : clair -> coeur, opaque), en mots de 32 bits dans l'ordre de l'ecran */
  function rampeHolo(c, cl, co) {
    var lut = new Uint32Array(512), le = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1, i;
    for (i = 0; i < 512; i++) {
      var v = i / 256, a, r, g, b;
      if (v < 1) { a = Math.pow(v, 0.85); r = c[0] + (cl[0] - c[0]) * v; g = c[1] + (cl[1] - c[1]) * v; b = c[2] + (cl[2] - c[2]) * v; }
      else { var t = v - 1; a = 1; r = cl[0] + (co[0] - cl[0]) * t; g = cl[1] + (co[1] - cl[1]) * t; b = cl[2] + (co[2] - cl[2]) * t; }
      var A = Math.round(a * 255), R2 = Math.round(r), G2 = Math.round(g), B2 = Math.round(b);
      lut[i] = le ? ((A << 24) | (B2 << 16) | (G2 << 8) | R2) >>> 0 : ((R2 << 24) | (G2 << 16) | (B2 << 8) | A) >>> 0;
    }
    lut[0] = 0;
    return lut;
  }
  function preparerHolo(cv, params) {
    var p = {}, k;
    for (k in HOLO_DEFAUT) p[k] = HOLO_DEFAUT[k];
    for (k in (params || {})) if (params[k] != null) p[k] = params[k];
    var R = graine(p.graine || 11), i, j;
    var M = Math.max(60, Math.min(800, p.points | 0)), K = Math.max(2, Math.min(10, p.travers | 0));
    var brins = (p.brins || []).slice(0, 12).map(function (b) {
      var harm = [], jit = new Float32Array(M * 3);
      /* trois harmoniques entieres (l'anneau se referme), la premiere la plus ample */
      for (j = 0; j < 3; j++) harm.push([2 + Math.floor(R() * 5), (0.55 + R() * 0.45) * (j ? 0.55 : 1), (R() < 0.5 ? -1 : 1) * (0.25 + R() * 0.55), R() * 6.2832]);
      for (j = 0; j < jit.length; j++) jit[j] = (R() - 0.5) * 2;
      return { l: +b[0], a: +b[1], tw: Math.max(0, Math.round(+b[2])), v: +b[3], el: +b[4], harm: harm, r0: (R() - 0.5) * 0.12,
        tv: (R() < 0.5 ? -1 : 1) * (0.2 + R() * 0.35), tph: R() * 6.2832, rot: R() * 6.2832, jit: jit };
    });
    /* la poussiere : des points epars aux bords des rubans, plutot vers l'exterieur */
    var pous = [], np = brins.length ? Math.max(0, Math.min(3000, p.poussiere | 0)) : 0;
    for (i = 0; i < np; i++) {
      var tri = R() + R() - 1;
      pous.push([Math.floor(R() * brins.length), R(), tri * 1.9 + (R() < 0.5 ? 0.9 : 0) * R(), 0.25 + R() * 0.55, R() * 6.2832]);
    }
    /* la sphere du noyau : spirale de Fibonacci */
    var nn = Math.max(0, Math.min(400, ((p.noyau || [])[1]) | 0)), sph = [];
    for (i = 0; i < nn; i++) {
      var z = 1 - 2 * (i + 0.5) / nn, r = Math.sqrt(Math.max(0, 1 - z * z)), th = 2.39996 * i + (R() - 0.5) * 0.3;
      sph.push([r * Math.cos(th), z, r * Math.sin(th), R()]);
    }
    var c = rvb(p.couleur), cl = rvb(p.clair), co = rvb(p.coeur);
    /* la sphere sur photo : cometes des orbites, grains du faisceau */
    var orb = (p.orbites || []).slice(0, 10).map(function (o) {
      var nc = Math.max(0, Math.min(6, o[6] | 0)), ph = [];
      for (j = 0; j < nc; j++) ph.push(j * 6.2832 / nc + (R() - 0.5) * 0.9);
      /* les tirets de l'anneau (repere d'interface) : `o[8]` arcs egalement repartis, de longueurs inegales */
      var nt = Math.max(0, Math.min(8, o[8] | 0)), ti = [];
      for (j = 0; j < nt; j++) ti.push([j * 6.2832 / nt + (R() - 0.5) * 0.4, 0.18 + R() * 0.3]);
      return { cx: +o[0], cy: +o[1], a: +o[2], b: +o[3], ang: (+o[4] || 0) * Math.PI / 180, v: +o[5] || 0, ph: ph,
        el: o[7] == null ? 1 : +o[7], rot: R() * 6.2832, ti: ti };
    });
    /* les anneaux du SOL (ellipses relevees autour du socle) : des tirets qui tournent, chacun son sens */
    var sol = (p.sol || []).slice(0, 8).map(function (o) {
      var nt = Math.max(1, Math.min(12, o[5] | 0)), ti = [];
      for (j = 0; j < nt; j++) ti.push([j * 6.2832 / nt + (R() - 0.5) * 0.5, 0.12 + R() * 0.32]);
      var r0 = R() * 6.2832;
      return { cx: +o[0], cy: +o[1], a: +o[2], k: +o[3], v: +o[4] || 0, ti: ti, el: o[6] == null ? 1 : +o[6], rot: r0, rot0: r0 };
    }).sort(function (u, w) { return u.a - w.a; });
    /* chaque anneau emporte sa BANDE ETROITE de l'image (14 % de son rayon de part et d'autre, sans deborder
       a mi-chemin de ses voisins ; 6 % pour le dernier, sur l'eclairage du sol) : la photo de l'anneau tourne
       vraiment, en perspective (ellipse -> cercle, rotation, cercle -> ellipse), l'eclairage du sol reste fixe */
    sol.forEach(function (o, k) {
      var l = k < sol.length - 1 ? 0.14 : 0.06;
      o.rin = Math.max(o.a * (1 - l), k ? (sol[k - 1].a + o.a) / 2 : 0);
      o.rout = Math.min(o.a * (1 + l), k < sol.length - 1 ? (o.a + sol[k + 1].a) / 2 : 1);
    });
    /* le GLOBE : meridiens et paralleles de la sphere, qui tourne comme la Terre autour de l'axe du noyau
       ([meridiens, paralleles, inclinaison vers l'observateur (degres), roulis de l'axe (degres)]) */
    var gl = p.globe && p.globe.length >= 4 ? p.globe : null;
    var globe = gl ? { me: Math.max(0, Math.min(24, gl[0] | 0)), pa: Math.max(0, Math.min(9, gl[1] | 0)),
      inc: (+gl[2] || 0) * Math.PI / 180, rou: (+gl[3] || 0) * Math.PI / 180 } : null;
    var fx = p.faisceau && p.faisceau.length >= 5 ? p.faisceau : null, grains = [];
    for (i = 0; fx && i < Math.max(0, Math.min(600, (fx[5] == null ? 200 : fx[5]) | 0)); i++) {
      var vv = (R() + R() - 1);
      grains.push([R(), vv, 0.07 + R() * 0.12, 0.4 + R() * 0.6, R() * 6.2832]);
    }
    /* les sinus et cosinus des pas du tour (les harmoniques sont entieres : un pas k fois plus loin dans la table) */
    var cosT = new Float32Array(M * 3), sinT = new Float32Array(M * 3);
    for (i = 0; i < M * 3; i++) { cosT[i] = Math.cos(i * 6.283185307 / (M * 3)); sinT[i] = Math.sin(i * 6.283185307 / (M * 3)); }
    return { cv: cv, cosT: cosT, sinT: sinT, ctx: cv.getContext('2d'), p: p, M: M, K: K, brins: brins, pous: pous, sph: sph, c: c, cl: cl, co: co,
      lut: rampeHolo(c, cl, co), rc: new Float32Array(M * 3), lw2: new Float32Array(M * 3), rot: 0, temps: 0, S: 0, w: 0, ech: 1,
      mesure: 0, acc: null, img: null, u32: null, points: 0, orb: orb, fx: fx, grains: grains, sol: sol, globe: globe, globeA: 0,
      socle: p.socle && p.socle.length >= 4 ? p.socle : null, ondes: [], prochaine: { coeur: 1.2, sphere: 0, socle: 0.6 }, pic: 0,
      s: { vit: 1, eclat: 0.9, ampl: 1, taille: 1, scintille: 0, torsion: 1, balaye: 0, ecoute: 0, voix: 0, micro: 0, tour: HOLO_ETATS.repos.tour } };
  }
  /* un point de lumiere, reparti sur ses quatre pixels voisins (sous-pixel, sans flou) */
  function deposer(h, x, y, a) {
    var S = h.S, x0 = x | 0, y0 = y | 0;
    if (x < 0 || y < 0 || x0 >= S - 1 || y0 >= S - 1) return;
    var fx = x - x0, fy = y - y0, k = y0 * S + x0, acc = h.acc, li = h.liste, n = h.nl;
    /* les pixels touches sont notes une fois : seuls eux passent ensuite par la rampe */
    if (n < li.length - 4) {
      if (acc[k] === 0) li[n++] = k;
      if (acc[k + 1] === 0) li[n++] = k + 1;
      if (acc[k + S] === 0) li[n++] = k + S;
      if (acc[k + S + 1] === 0) li[n++] = k + S + 1;
      h.nl = n;
    } else h.deborde = true;
    acc[k] += a * (1 - fx) * (1 - fy); acc[k + 1] += a * fx * (1 - fy);
    acc[k + S] += a * (1 - fx) * fy; acc[k + S + 1] += a * fx * fy;
    h.points++;
  }
  function dessinerHolo(h, dt, etat, voix, micro, fixe) {
    var cv = h.cv, ctx = h.ctx, p = h.p, s = h.s;
    if (!ctx) return;
    var W = fixe ? fixe.cote : (cv.offsetWidth || cv.clientWidth || 0);
    if (!W) return;
    /* la resolution REELLE : pixels du peripherique, echelle CSS du cadre comprise (relevee de temps en temps) */
    if (!fixe && (h.mesure-- <= 0 || W !== h.w)) {
      h.mesure = 45;
      var bx = cv.getBoundingClientRect ? cv.getBoundingClientRect() : null;
      h.ech = bx && bx.width ? Math.max(0.5, Math.min(2, Math.round(bx.width / W * 20) / 20)) : 1;
    }
    var S = fixe ? Math.round(W) : Math.min(1000, Math.round(W * Math.min(3, G.devicePixelRatio || 1) * h.ech));
    if (S !== h.S || !h.acc) {
      cv.width = S; cv.height = S; h.S = S; h.w = W;
      h.acc = new Float32Array(S * S);
      h.img = ctx.createImageData ? ctx.createImageData(S, S) : null;
      h.u32 = h.img && h.img.data ? new Uint32Array(h.img.data.buffer) : null;
      h.liste = new Int32Array(Math.min(S * S, 400000)); h.avant = new Int32Array(h.liste.length);
      h.nl = h.na = 0; h.deborde = h.toutEfface = false;
    }
    h.w = W;
    /* l'allure de l'etat, rejointe en douceur (sauf une image fixe) */
    var e = HOLO_ETATS[etat] || HOLO_ETATS.repos, kk = fixe ? 1 : Math.min(1, dt * 2.5), cle;
    for (cle in e) if (cle !== 'tour') s[cle] += (e[cle] - s[cle]) * kk;
    s.voix += ((voix || 0) - s.voix) * (fixe ? 1 : Math.min(1, dt * 14));
    s.micro += ((micro || 0) - s.micro) * (fixe ? 1 : Math.min(1, dt * 8));
    /* l'allure des rotations : lente a rejoindre (acceleration et ralenti visibles) ; la voix la releve */
    s.tour += (e.tour * (1 + 0.7 * s.voix + 0.25 * s.micro) - s.tour) * (fixe ? 1 : Math.min(1, dt * TOUR_LISSAGE));
    var vt = 1.8 * s.tour;
    h.globeA += dt * 0.42 * vt;
    h.temps += dt;
    h.rot += dt * 0.35 * s.vit;
    var T = h.temps, cx = p.centre[0] * S, cy = p.centre[1] * S, i, j, q, b;
    var Ra = p.rayon * S * s.taille * (1 + 0.02 * s.voix + 0.015 * s.micro + 0.006 * Math.sin(T * 0.9));
    var el = s.eclat * (1 + (s.scintille ? 0.1 * Math.sin(T * 19) * Math.sin(T * 5.3) : 0));
    var M = h.M, M3 = M * 3, K = h.K, rc = h.rc, lw2 = h.lw2, d = S / 600;
    /* la meme lumiere a toute resolution : plus de pixels = des points plus espaces, chacun un peu plus vif */
    var kr = Math.sqrt(S / 800);
    h.points = 0; h.nl = 0; h.deborde = false;
    /* les rubans */
    var ampl = s.ampl * (1 + 1.5 * s.voix + 0.9 * s.micro);
    for (q = 0; q < h.brins.length; q++) {
      b = h.brins[q];
      b.rot += dt * b.v * s.vit;
      b.tph += dt * b.tv * s.vit * s.torsion;
      for (j = 0; j < 3; j++) b.harm[j][3] += dt * b.harm[j][2] * s.vit;
      var A = Ra * b.a * ampl, L = Ra * b.l, dv = Ra * b.a * 0.9 * s.voix;
      /* le centre et la demi-largeur du ruban, sur trois fois plus de pas que de points (les bords) :
         sin(k u + ph) = sin(k u) cos ph + cos(k u) sin ph, lus dans la table */
      var hm = b.harm, cT = h.cosT, sT = h.sinT, ks = [], i6;
      for (j = 0; j < 3; j++) ks.push(hm[j][0], Math.cos(hm[j][3]) * hm[j][1] * A, Math.sin(hm[j][3]) * hm[j][1] * A);
      var cTw = Math.cos(b.tph) * L, sTw = Math.sin(b.tph) * L, phV = -T * 7.5 + q, cV = Math.cos(phV) * dv, sV = Math.sin(phV) * dv;
      for (i = 0; i < M3; i++) {
        var i1 = (ks[0] * i) % M3, i2 = (ks[3] * i) % M3, i3 = (ks[6] * i) % M3;
        i6 = (6 * i) % M3;
        rc[i] = Ra * (1 + b.r0) + sT[i1] * ks[1] + cT[i1] * ks[2] + sT[i2] * ks[4] + cT[i2] * ks[5] + sT[i3] * ks[7] + cT[i3] * ks[8] +
          sT[i6] * cV + cT[i6] * sV;
        if (b.tw) { var it = (b.tw * i) % M3; lw2[i] = sT[it] * cTw + cT[it] * sTw; } else lw2[i] = L;
      }
      var cR = Math.cos(b.rot), sR = Math.sin(b.rot), fort = b.el * el * kr, aBord = 1.45 * fort, aIn = 0.7 * fort, jt = 0.9 * d;
      for (i = 0; i < M3; i++) {
        var ca = cT[i] * cR - sT[i] * sR, sa = sT[i] * cR + cT[i] * sR, w = lw2[i], r0 = rc[i];
        /* les deux bords, a chaque pas : un fil net et vif, l'autre frange de particules */
        var r1 = r0 + w + b.jit[i] * jt * 0.2, r2 = r0 - w - b.jit[(i + M) % M3] * jt;
        deposer(h, cx + ca * r1, cy + sa * r1, aBord);
        deposer(h, cx + ca * r2, cy + sa * r2, aBord);
        /* les rangees du travers, un pas sur trois : les barreaux de la bande */
        if (i % 3 === 0) for (j = 1; j < K - 1; j++) {
          var rr = r0 + w * (-1 + 2 * j / (K - 1));
          deposer(h, cx + ca * rr, cy + sa * rr, aIn);
        }
      }
    }
    /* la poussiere : elle suit son ruban et fremit */
    for (i = 0; i < h.pous.length; i++) {
      var po = h.pous[i];
      b = h.brins[po[0]];
      var u2 = po[1] * 6.28318, an2 = u2 + b.rot, hm2 = b.harm;
      var ww = Math.abs(b.tw ? Ra * b.l * Math.sin(b.tw * u2 + b.tph) : Ra * b.l) + 2 * d;
      var rp = Ra * (1 + b.r0) + Ra * b.a * ampl * (Math.sin(hm2[0][0] * u2 + hm2[0][3]) * hm2[0][1] +
        Math.sin(hm2[1][0] * u2 + hm2[1][3]) * hm2[1][1] + Math.sin(hm2[2][0] * u2 + hm2[2][3]) * hm2[2][1]);
      var rd = rp + ww * po[2] + 1.5 * d * Math.sin(T * 1.7 + po[4]);
      deposer(h, cx + Math.cos(an2) * rd, cy + Math.sin(an2) * rd, po[3] * 1.8 * kr * b.el * el * (0.75 + 0.25 * Math.sin(T * 2.3 + po[4])));
    }
    /* la sphere du noyau : des points qui tournent, plus vifs devant ; elle s'allume avec la voix */
    var rN = Ra * ((p.noyau || [])[0] || 0.19) * (1 + 0.08 * s.voix + 0.04 * s.micro), ecN = el * (1 + 1.3 * s.voix + 0.5 * s.micro);
    /* sur photo, le globe : tous ses points tournent autour de l'axe du noyau (incline, roule) */
    var GB = h.globe, aG = GB ? h.globeA : h.rot * 0.8, cr = Math.cos(aG), sr = Math.sin(aG);
    var ci = GB ? Math.cos(GB.inc) : 0.93, si = GB ? Math.sin(GB.inc) : 0.37, co2 = GB ? Math.cos(GB.rou) : 1, so2 = GB ? Math.sin(GB.rou) : 0;
    for (i = 0; i < h.sph.length; i++) {
      var v = h.sph[i], x = v[0] * cr + v[2] * sr, z = -v[0] * sr + v[2] * cr, y2 = v[1] * ci - z * si, z2 = v[1] * si + z * ci;
      var sc2 = s.scintille ? 0.6 + 0.8 * Math.max(0, Math.sin(T * 9 + v[3] * 40)) : 1;
      deposer(h, cx + (x * co2 - y2 * so2) * rN, cy + (x * so2 + y2 * co2) * rN, (0.12 + 0.3 * (z2 + 1)) * kr * ecN * sc2 * (p.photo ? 2.2 : 1));
    }
    if (GB) {
      /* les meridiens (le premier plus vif : on le voit passer) et les paralleles, devant vifs, derriere a peine */
      var rG = Ra * 0.985, pasG = 2.2 * d / Math.max(rG, 1), nG = Math.max(8, Math.round(Math.PI / pasG)), fG = kr * el * (1 + 0.6 * s.voix);
      var globePt = function (cl2, sl, cf, sf, a2) {
        var x0 = cl2 * sf, y0 = sl, z0 = cl2 * cf;
        var x1 = x0 * cr + z0 * sr, z1 = -x0 * sr + z0 * cr, y3 = y0 * ci - z1 * si, z3 = y0 * si + z1 * ci;
        var gx2 = cx + (x1 * co2 - y3 * so2) * rG, gy2 = cy + (x1 * so2 + y3 * co2) * rG, ga2 = a2 * (z3 > 0 ? 0.3 + 0.9 * z3 : 0.1 + 0.06 * z3) * fG;
        deposer(h, gx2, gy2, ga2);
        if (z3 > 0) { deposer(h, gx2 + 0.8 * d, gy2, ga2 * 0.55); deposer(h, gx2, gy2 + 0.8 * d, ga2 * 0.55); }
      };
      for (q = 0; q < GB.me; q++) {
        var fM = q * 6.2832 / GB.me, cfM = Math.cos(fM), sfM = Math.sin(fM), aM = q === 0 ? 2.6 : 1.8;
        for (j = 1; j < nG; j++) { var lM = -1.5708 + j * Math.PI / nG; globePt(Math.cos(lM), Math.sin(lM), cfM, sfM, aM); }
      }
      for (q = 1; q <= GB.pa; q++) {
        var lP = -1.5708 + q * Math.PI / (GB.pa + 1), clP = Math.cos(lP), slP = Math.sin(lP), nP = Math.max(8, Math.round(6.2832 * clP / pasG));
        for (j = 0; j < nP; j++) { var fP = j * 6.2832 / nP; globePt(clP, slP, Math.cos(fP), Math.sin(fP), 0.9); }
      }
    }
    /* les cometes des orbites : une tete vive et sa trainee sur l'anneau ; derriere la sphere, a peine */
    var Rs = p.rayon * S;
    for (q = 0; q < h.orb.length; q++) {
      var ob = h.orb[q], oa = ob.a * S, obb = ob.b * S * (1 + 0.12 * s.ecoute + 0.35 * s.micro), ocx = ob.cx * S, ocy = ob.cy * S;
      var cA = Math.cos(ob.ang), sA = Math.sin(ob.ang), vo = ob.el * el * kr * (1 + 0.5 * s.voix);
      ob.rot += dt * ob.v * (p.photo ? vt : s.vit * (1 + 0.6 * s.voix));
      var pasA = 3.2 * d / Math.max(oa, 1);
      /* les tirets de l'anneau, emportes dans son sens : on le voit tourner */
      for (j = 0; j < ob.ti.length; j++) {
        var tdb = ob.ti[j][0] + ob.rot * 0.8, nTi = Math.max(2, Math.round(ob.ti[j][1] / (pasA * 0.7)));
        for (i = 0; i <= nTi; i++) {
          var tq = tdb + i * ob.ti[j][1] / nTi, cq = Math.cos(tq), sq = Math.sin(tq), bq = Math.min(1, Math.min(i, nTi - i) / 3 + 0.25);
          var qx = ocx + oa * cq * cA - obb * sq * sA, qy = ocy + oa * cq * sA + obb * sq * cA, fq = 2.2 * bq;
          if (sq < 0 && (qx - cx) * (qx - cx) + (qy - cy) * (qy - cy) < Rs * Rs) fq *= 0.18;
          deposer(h, qx, qy, fq * vo); deposer(h, qx, qy - 0.9 * d, fq * vo * 0.6); deposer(h, qx, qy + 0.9 * d, fq * vo * 0.6);
        }
      }
      for (j = 0; j < ob.ph.length; j++) {
        var t0 = ob.ph[j] + ob.rot, sens = ob.v < 0 ? -1 : 1;
        for (i = 0; i < 46; i++) {
          var tt = t0 - sens * i * pasA, ct = Math.cos(tt), st2 = Math.sin(tt);
          var ex = ocx + oa * ct * cA - obb * st2 * sA, ey = ocy + oa * ct * sA + obb * st2 * cA;
          var fo = i === 0 ? 6 : 3.4 * Math.pow(1 - i / 46, 1.5);
          if (st2 < 0 && (ex - cx) * (ex - cx) + (ey - cy) * (ey - cy) < Rs * Rs) fo *= 0.18;
          deposer(h, ex, ey, fo * vo);
          if (i < 3) { deposer(h, ex, ey - d, fo * vo * 0.5); deposer(h, ex, ey + d, fo * vo * 0.5); }
        }
      }
    }
    /* les anneaux du sol : leurs tirets tournent (chacun son sens) ; devant plus vifs, derriere plus sombres */
    for (q = 0; q < h.sol.length; q++) {
      var sl2 = h.sol[q], sa2 = sl2.a * S, sb2 = sa2 * sl2.k, sx2 = sl2.cx * S, sy2 = sl2.cy * S, fS = sl2.el * el * kr * (1 + 0.5 * s.voix);
      sl2.rot += dt * sl2.v * vt;
      var pasS = 2.4 * d / Math.max(sa2, 1);
      for (j = 0; j < sl2.ti.length; j++) {
        var t1 = sl2.ti[j][0] + sl2.rot, nS = Math.max(2, Math.round(sl2.ti[j][1] / pasS));
        for (i = 0; i <= nS; i++) {
          var tS = t1 + i * sl2.ti[j][1] / nS, sS = Math.sin(tS), bS = Math.min(1, Math.min(i, nS - i) / 3 + 0.25);
          deposer(h, sx2 + sa2 * Math.cos(tS), sy2 + sb2 * sS, (sS > 0 ? 1.7 : 0.8) * bS * fS);
        }
      }
    }
    /* les grains du faisceau : ils montent du socle a la sphere, plus vite et plus vifs avec la voix */
    if (h.fx) {
      var F = h.fx, fxx = F[0] * S, yh = F[1] * S, yb = F[2] * S, lh = F[3] * S, lb = F[4] * S;
      for (i = 0; i < h.grains.length; i++) {
        var gr = h.grains[i];
        gr[0] = (gr[0] + dt * gr[2] * s.vit * (1 + 1.4 * s.voix + 0.5 * s.micro)) % 1;
        var uu = gr[0], hw = lb + (lh - lb) * Math.pow(uu, 1.6);
        var gx = fxx + gr[1] * hw + 1.5 * d * Math.sin(T * 1.3 + gr[4]), gy = yb + (yh - yb) * uu;
        var ga = 2.4 * Math.sin(Math.PI * uu) * gr[3] * kr * el * (0.75 + 0.9 * s.voix + 0.3 * s.micro);
        deposer(h, gx, gy, ga); deposer(h, gx, gy + 1.2 * d, ga * 0.6); deposer(h, gx, gy + 2.4 * d, ga * 0.3);
      }
    }
    /* le tampon -> l'ecran, par la rampe de couleurs ; il se vide en passant */
    var acc = h.acc, u32 = h.u32, lut = h.lut, n = S * S, a0, k3;
    if (u32) {
      if (h.deborde || h.toutEfface) {
        /* trop de pixels pour la liste : tout le tampon */
        for (i = 0; i < n; i++) {
          a0 = acc[i];
          if (a0 !== 0) { u32[i] = lut[a0 >= 1.996 ? 511 : (a0 * 256) | 0]; acc[i] = 0; }
          else if (u32[i] !== 0) u32[i] = 0;
        }
        h.toutEfface = h.deborde;
        h.na = 0;
      } else {
        /* les pixels de l'image precedente s'eteignent, ceux de celle-ci s'allument */
        var av = h.avant, li2 = h.liste;
        for (i = 0; i < h.na; i++) u32[av[i]] = 0;
        for (i = 0; i < h.nl; i++) {
          k3 = li2[i]; a0 = acc[k3];
          if (a0 !== 0) { u32[k3] = lut[a0 >= 1.996 ? 511 : (a0 * 256) | 0]; acc[k3] = 0; }
        }
        h.avant = li2; h.liste = av; h.na = h.nl;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.putImageData(h.img, 0, 0);
    } else {
      for (i = 0; i < n; i++) acc[i] = 0;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, S, S);
    }
    /* le SOL qui tourne : sous les points, la photo du sol redessinee bande par bande */
    if (h.sol.length && h.photoImg && !fixe) solTournant(h, S);
    /* par-dessus, en lumiere additive : la lueur du centre, les cercles d'interface, le disque du noyau */
    ctx.globalCompositeOperation = 'lighter';
    var lw = Math.max(1, d), kp = p.photo ? 0.45 : 1;
    var halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, Ra * 1.25);
    halo.addColorStop(0, rgba(h.c, 0.16 * el * kp));
    halo.addColorStop(0.55, rgba(h.c, 0.07 * el * kp));
    halo.addColorStop(1, rgba(h.c, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(cx - Ra * 1.25, cy - Ra * 1.25, Ra * 2.5, Ra * 2.5);
    ctx.lineWidth = lw;
    (p.cercles || []).forEach(function (k2) {
      ctx.beginPath();
      ctx.arc(cx, cy, Ra * k2, 0, 6.2832);
      ctx.strokeStyle = rgba(h.c, 0.16 * el);
      ctx.stroke();
    });
    if (h.sph.length) {
      var gd = ctx.createRadialGradient(cx, cy, 0, cx, cy, rN * 1.15);
      gd.addColorStop(0, rgba(h.c, 0.07 * ecN * kp));
      gd.addColorStop(0.8, rgba(h.c, 0.13 * ecN * kp));
      gd.addColorStop(0.95, rgba(h.cl, 0.18 * ecN * kp));
      gd.addColorStop(1, rgba(h.cl, 0));
      ctx.fillStyle = gd;
      ctx.fillRect(cx - rN * 1.15, cy - rN * 1.15, rN * 2.3, rN * 2.3);
      ctx.beginPath();
      ctx.arc(cx, cy, rN, 0, 6.2832);
      ctx.strokeStyle = rgba(h.cl, 0.32 * ecN * kp);
      ctx.lineWidth = lw * 1.2;
      ctx.stroke();
    }
    if (p.photo) dessinerSpherePhoto(h, dt, T, cx, cy, Ra, el, lw, fixe);
    ctx.globalCompositeOperation = 'source-over';
  }
  /* LE SOL QUI TOURNE (sphere sur photo) : l'image du sol est masquee sur l'<img> (ellipse du dernier anneau) et
     redessinee ici -- le centre, le pied du faisceau (bande verticale, moitie arriere) et les bords fixes, chaque
     bande d'anneau tournee de son angle dans son sens ; compose a part, puis pose SOUS les points (destination-over) */
  function solTournant(h, S) {
    var img = h.photoImg, sol = h.sol, i;
    if (!img.complete || !img.naturalWidth || !G.document) return;
    var ext = sol[sol.length - 1], X = sol[0].cx * S;
    var bx = Math.max(0, Math.floor((ext.cx - ext.rout) * S) - 2), bw = Math.min(S, Math.ceil((ext.cx + ext.rout) * S) + 2) - bx;
    var by = Math.max(0, Math.floor((ext.cy - ext.rout * ext.k) * S) - 2), bh = Math.min(S, Math.ceil((ext.cy + ext.rout * ext.k) * S) + 2) - by;
    if (bw <= 0 || bh <= 0) return;
    if (!h.solCv) h.solCv = G.document.createElement('canvas');
    var oc = h.solCv;
    if (oc.width !== bw || oc.height !== bh) { oc.width = bw; oc.height = bh; }
    var o2 = oc.getContext('2d');
    if (!o2) return;
    o2.setTransform(1, 0, 0, 1, 0, 0);
    o2.clearRect(0, 0, bw, bh);
    var fx = h.fx ? Math.max(h.fx[4], 0.02) * S * 1.6 : 0.03 * S;
    var ell = function (c, o, r, sens) { c.ellipse(o.cx * S, o.cy * S, r * S, r * o.k * S, 0, 0, 6.2832, sens); };
    /* le fixe : toute l'ellipse du sol (le centre, les jointures, le pied du faisceau) */
    o2.save();
    o2.setTransform(1, 0, 0, 1, -bx, -by);
    o2.beginPath(); ell(o2, ext, ext.rout, false); o2.clip();
    o2.drawImage(img, 0, 0, S, S);
    o2.restore();
    for (i = 0; i < sol.length; i++) {
      var o = sol[i], th = o.rot - o.rot0, ox = o.cx * S, oy = o.cy * S;
      o2.save();
      o2.setTransform(1, 0, 0, 1, -bx, -by);
      /* la bande (anneau d'ellipse), privee de la bande du faisceau sur la moitie arriere */
      o2.beginPath(); ell(o2, o, o.rout, false); o2.moveTo(ox + o.rin * S, oy); ell(o2, o, o.rin, true); o2.clip();
      o2.beginPath(); o2.rect(0, 0, S, S); o2.rect(X - fx, 0, 2 * fx, oy); o2.clip('evenodd');
      /* le fixe dessous s'efface : la bande tournee le remplace */
      o2.clearRect(0, 0, S, S);
      o2.translate(ox, oy); o2.scale(1, o.k); o2.rotate(th); o2.scale(1, 1 / o.k); o2.translate(-ox, -oy);
      o2.drawImage(img, 0, 0, S, S);
      o2.restore();
    }
    var ctx = h.ctx;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'destination-over';
    ctx.drawImage(oc, bx, by);
    ctx.restore();
    /* l'<img> s'efface sur l'ellipse du sol, une fois (le canevas la porte desormais) */
    if (!h.masque) {
      h.masque = true;
      var m = 'radial-gradient(ellipse ' + (ext.rout * 100).toFixed(3) + '% ' + (ext.rout * ext.k * 100).toFixed(3) + '% at ' +
        (ext.cx * 100).toFixed(3) + '% ' + (ext.cy * 100).toFixed(3) + '%, transparent 99.5%, #000 100%)';
      img.style.webkitMaskImage = m; img.style.maskImage = m;
    }
  }
  /* la sphere sur photo, par-dessus en lumiere additive : le coeur, les ondes (coeur, surface, socle), le balayage */
  function dessinerSpherePhoto(h, dt, T, cx, cy, Ra, el, lw, fixe) {
    var ctx = h.ctx, s = h.s, S = h.S, pr = h.prochaine, i;
    /* de nouvelles ondes : le coeur en parole (sur les accents de la voix) et de loin en loin au repos ; la surface
       a l'ecoute (avec la voix entendue) ; le socle, regulierement, plus souvent quand l'avatar travaille */
    if (!fixe) {
      pr.coeur -= dt; pr.sphere -= dt; pr.socle -= dt;
      var monte = s.voix - h.pic;
      h.pic = Math.max(s.voix, h.pic - dt * 1.5);
      /* un accent (la voix monte) au plus toutes les 0,3 s ; sans voix, une onde toutes les 3,2 s */
      if ((monte > 0.12 && pr.coeur < 2.9) || pr.coeur <= 0) {
        h.ondes.push({ g: 'coeur', t: 0, a: Math.min(1, 0.35 + s.voix) });
        pr.coeur = 3.2;
      }
      if (s.ecoute > 0.5 && pr.sphere <= 0) { h.ondes.push({ g: 'sphere', t: 0, a: 0.4 + 0.9 * s.micro }); pr.sphere = 0.75; }
      if (h.socle && pr.socle <= 0) { h.ondes.push({ g: 'socle', t: 0, a: 0.6 + 0.5 * s.voix }); pr.socle = 2.6 / (1 + 0.8 * s.balaye + 0.8 * s.voix); }
      for (i = 0; i < h.ondes.length; i++) h.ondes[i].t += dt;
      h.ondes = h.ondes.filter(function (o) { return o.t < (o.g === 'socle' ? 2.4 : 1.6); }).slice(-14);
    }
    /* le coeur : une etoile qui respire et s'allume avec la voix */
    var rc = Ra * (0.16 + 0.05 * s.voix + 0.015 * Math.sin(T * 1.7)), ac = el * (0.55 + 0.9 * s.voix + 0.25 * s.micro);
    var gc = ctx.createRadialGradient(cx, cy, 0, cx, cy, rc);
    gc.addColorStop(0, rgba(h.co, Math.min(1, 0.85 * ac)));
    gc.addColorStop(0.25, rgba(h.cl, 0.45 * ac));
    gc.addColorStop(1, rgba(h.c, 0));
    ctx.fillStyle = gc;
    ctx.fillRect(cx - rc, cy - rc, rc * 2, rc * 2);
    /* ses rayons en croix, plus longs avec la voix */
    var lr = Ra * (0.35 + 0.5 * s.voix);
    ctx.lineWidth = lw;
    [[1, 0], [0, 1]].forEach(function (v) {
      var gl = ctx.createLinearGradient(cx - v[0] * lr, cy - v[1] * lr, cx + v[0] * lr, cy + v[1] * lr);
      gl.addColorStop(0, rgba(h.cl, 0)); gl.addColorStop(0.5, rgba(h.co, 0.5 * ac)); gl.addColorStop(1, rgba(h.cl, 0));
      ctx.strokeStyle = gl;
      ctx.beginPath(); ctx.moveTo(cx - v[0] * lr, cy - v[1] * lr); ctx.lineTo(cx + v[0] * lr, cy + v[1] * lr); ctx.stroke();
    });
    /* les ondes */
    var so = h.socle;
    for (i = 0; i < h.ondes.length; i++) {
      var o = h.ondes[i], k, r, al;
      if (o.g === 'socle') {
        k = o.t / 2.4; r = so[2] * S * (0.15 + 1.05 * k); al = o.a * (1 - k) * (1 - k) * el;
        ctx.beginPath(); ctx.ellipse(so[0] * S, so[1] * S, r, r * so[3], 0, 0, 6.2832);
        ctx.strokeStyle = rgba(h.cl, 0.55 * al); ctx.lineWidth = lw * 1.4; ctx.stroke();
        continue;
      }
      k = o.t / 1.6;
      r = o.g === 'coeur' ? Ra * (0.12 + 0.95 * k) : Ra * (1.02 + 0.45 * k);
      al = o.a * (1 - k) * (1 - k) * el;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.2832);
      ctx.strokeStyle = rgba(o.g === 'coeur' ? h.cl : h.c, (o.g === 'coeur' ? 0.5 : 0.65) * al);
      ctx.lineWidth = lw * (o.g === 'coeur' ? 1.2 : 2); ctx.stroke();
    }
    /* reflexion : une ligne de balayage (un parallele en perspective) parcourt la sphere de haut en bas */
    if (s.balaye > 0.02) {
      var yy = Math.sin(T * 2.1) * Ra * 0.9, aa = Math.sqrt(Math.max(0, Ra * Ra - yy * yy)), bb = aa * 0.22;
      ctx.beginPath(); ctx.ellipse(cx, cy + yy, Math.max(1, aa), Math.max(1, bb), 0, 0, 6.2832);
      ctx.strokeStyle = rgba(h.co, 0.55 * s.balaye * el); ctx.lineWidth = lw * 1.5; ctx.stroke();
      ctx.strokeStyle = rgba(h.c, 0.18 * s.balaye * el); ctx.lineWidth = lw * 7; ctx.stroke();
    }
    /* le point du socle, qui respire avec le faisceau */
    if (so) {
      var rb = so[2] * S * (0.18 + 0.04 * s.voix + 0.02 * Math.sin(T * 2.3)), ab = el * (0.45 + 0.7 * s.voix + 0.3 * s.balaye);
      var gb = ctx.createRadialGradient(so[0] * S, so[1] * S, 0, so[0] * S, so[1] * S, rb);
      gb.addColorStop(0, rgba(h.co, Math.min(1, 0.7 * ab))); gb.addColorStop(1, rgba(h.c, 0));
      ctx.fillStyle = gb;
      ctx.fillRect(so[0] * S - rb, so[1] * S - rb, rb * 2, rb * 2);
    }
  }
  /* une image de l'anneau a l'instant `t` (s) dans l'etat donne : le portrait fixe et la vignette */
  function holoImage(params, cote, t, etat) {
    var cv = G.document.createElement('canvas');
    var h = preparerHolo(cv, params);
    var pasT = 1 / 30, n = Math.round((t || 0) / pasT);
    for (var i = 0; i < n; i++) dessinerHolo(h, pasT, etat || 'repos', 0, 0, { cote: cote });
    dessinerHolo(h, 0, etat || 'repos', 0, 0, { cote: cote });
    return cv;
  }

  /* Le maillage prend la place de la photo dans le cadre ; chaque calque du visage ou du torse est enveloppe
     dans un `.av-calque` (meme repere que le cadre) que `calqueTorse` deplace avec la chair sous lui. */
  function installerChair(c) {
    var cd = c.cadre, doc = cd.ownerDocument, T = c.torse;
    cd.insertBefore(c.chair.cv, c.img.nextSibling);
    cd.setAttribute('data-chair', '');
    c.calques = [];
    Array.prototype.slice.call(cd.children).forEach(function (el) {
      if (el === c.img || el === c.chair.cv || el.classList.contains('av-calque')) return;
      var yc = parseFloat(el.getAttribute('data-yc'));
      if (!isFinite(yc)) {
        var ht = parseFloat(el.style.top), hh = parseFloat(el.style.height);
        yc = isFinite(ht) ? (ht + (isFinite(hh) ? hh / 2 : 0)) / 100 : 0;
      }
      /* la bouche descend sous le menton : elle reste dans le repere de la tete */
      if (el.classList.contains('av-levres') || el.classList.contains('av-sourcils') || el.classList.contains('av-paupieres')) {
        yc = Math.min(yc, T.menton - 0.001);
      }
      var env = doc.createElement('div');
      env.className = 'av-calque';
      cd.insertBefore(env, el);
      env.appendChild(el);
      c.calques.push({ el: env, yc: yc, m: '' });
    });
  }
  function retirerChair(c) {
    if (c.chair && c.chair.cv.parentNode) c.chair.cv.parentNode.removeChild(c.chair.cv);
    if (c.cadre) c.cadre.removeAttribute('data-chair');
    c.calques.forEach(function (cq) { cq.el.style.transform = ''; });
    c.chair = null;
    c.chairKo = true;
  }
  function animerCorps(hote) {
    if (!hote || !G.requestAnimationFrame) return;
    if (hote.__avCorps) { hote.__avCorps.lancer(); return; }
    var reduit = false;
    try { reduit = !!(G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { /* */ }
    var c = hote.__avCorps = { m: modeleCorps(hash('corps|' + (hote.getAttribute('data-skin') || ''))), dernier: 0,
      cadre: null, cv: null, g: null, img: null, delta: 0, tourne: false, sortie: null, images: 0, pv: null, pg: null, pf: 0,
      obj: [], objZ: 0, objV: -1 };
    var cachee = function () { return !!(G.document && G.document.hidden); };
    var pas = function (t) {
      if (!hote.isConnected || cachee()) { c.tourne = false; return; }
      var racine = hote.shadowRoot || hote;
      if (!c.cadre || !c.cadre.isConnected) {
        /* un cadre par personnage (un duo : deux), chacun avec son propre modele -- son souffle et son
           balancement a lui ; le premier garde le modele de l'avatar (`c.m`, `c.sortie`) */
        var sel = '.av-portrait[data-pret] .av-portrait-in';
        var tous = racine.querySelectorAll ? Array.prototype.slice.call(racine.querySelectorAll(sel))
          : [racine.querySelector(sel)].filter(Boolean);
        /* une tete mobile : son cadre suit le corps, puis tourne autour du cou (`matriceTete`) */
        c.tete = null;
        c.bras = [];
        c.cadres = tous.filter(function (cd) {
          if (cd && cd.hasAttribute && cd.hasAttribute('data-tete')) { c.tete = cd; return false; }
          if (cd && cd.hasAttribute && cd.hasAttribute('data-bras')) {
            var pb = String(cd.getAttribute('data-pivot') || '').split(',');
            c.bras.push({ cd: cd, k: parseInt(cd.getAttribute('data-bras'), 10) % 2, cote: parseFloat(cd.getAttribute('data-cote')) || 1,
              pivot: [parseFloat(pb[0]), parseFloat(pb[1])],
              amp: String(cd.getAttribute('data-amp') || '').split(',').map(parseFloat), ombre: -1 });
            return false;
          }
          return true;
        });
        c.teteA = null;
        if (c.tete) {
          var pvt = String(c.tete.getAttribute('data-tete') || '').split(','), amt = String(c.tete.getAttribute('data-amp') || '').split(',');
          c.teteA = { pivot: [parseFloat(pvt[0]), parseFloat(pvt[1])], angle: parseFloat(amt[0]), decalage: parseFloat(amt[1]),
            ecrase: parseFloat(amt[2]), ecoute: Math.max(0, Math.min(1, parseFloat(amt[3]) || 0)) };
        }
        /* la tete penchee a l'ecoute : propre a l'avatar affiche (un autre avatar, une autre tete) */
        c.m.ecoute = c.teteA ? c.teteA.ecoute : 0;
        c.cadre = c.cadres[0] || null;
        /* un corps suspendu : il se balance autour de son attache (`matriceSuspendu`) */
        c.susp = null;
        if (c.cadre && c.cadre.getAttribute && c.cadre.getAttribute('data-susp')) {
          var sp = String(c.cadre.getAttribute('data-susp')).split(',').map(parseFloat);
          if (sp.length === 5 && sp.every(isFinite)) c.susp = { pivot: [sp[0], sp[1]], balance: sp[2], incline: sp[3], hoche: sp[4] };
        }
        c.autres = c.cadres.slice(1).map(function (cd, k) {
          return { cd: cd, m: modeleCorps(hash('corps|' + (hote.getAttribute('data-skin') || '') + '|' + (k + 1))),
            cx: parseFloat(cd.getAttribute ? cd.getAttribute('data-cx') : '') };
        });
        c.cv = c.g = c.img = c.pv = c.pg = null;
        c.delta = c.pf = 0;
        /* le TORSE : son souffle (0 = un robot qui ne respire pas), sa tete de servomoteur, et s'il peut
           respirer par deformation (un seul cadre, sans tete mobile, bras, attache ni hologramme) */
        c.torse = null;
        c.chair = null;
        c.chairKo = false;
        c.calques = [];
        try { c.torse = c.cadre ? JSON.parse(c.cadre.parentNode.getAttribute('data-torse') || 'null') : null; } catch (e) { c.torse = null; }
        c.m.souffleMax = c.torse && isFinite(+c.torse.souffle) ? +c.torse.souffle : 1;
        c.m.servo = c.teteA || (c.torse && c.torse.servo) ? 1 : 0;
        if (!c.teteA && c.torse && c.torse.servo) c.m.ecoute = isFinite(+c.torse.ecoute) ? Math.max(0, Math.min(1, +c.torse.ecoute)) : 0.5;
        c.torseOk = !!(c.cadre && torseValable(c.torse) && !c.tete && !c.bras.length && !c.susp && !c.autres.length &&
          !c.cadre.querySelector('canvas.av-holo'));
        c.obj = [];
        c.objZ = 0;
        c.objV = -1;
        c.hcv = c.hg = null;
        if (c.cadre) {
          c.cadre.parentNode.setAttribute('data-corps', '');
          var visage = c.tete || c.cadre;
          c.img = visage.querySelector('img');
          /* l'hologramme vivant (dans le cadre du visage, comme l'image) */
          c.hcv = visage.querySelector('canvas.av-holo');
          c.cv = visage.querySelector('.av-sourcils');
          c.pv = visage.querySelector('.av-paupieres');
          /* les objectifs : leurs images, grossies a chaque image selon `objectif` */
          var vitres = visage.querySelectorAll ? Array.prototype.slice.call(visage.querySelectorAll('.av-objectif')) : [];
          c.obj = vitres.map(function (v) { return v.querySelector('img'); }).filter(Boolean);
          c.objZ = vitres.length ? Math.max(0, Math.min(0.5, parseFloat(vitres[0].getAttribute('data-zoom')) || 0)) : 0;
        }
      }
      if (!c.cadre) { c.tourne = false; G.setTimeout(c.lancer, 600); return; }
      var etat = hote.getAttribute('data-etat');
      if (!CORPS[etat]) etat = 'repos';
      var dt = c.dernier ? (t - c.dernier) / 1000 : 1 / 30;
      /* au repos, 30 images par seconde suffisent a une respiration */
      if (c.dernier && etat === 'repos' && dt < 0.03) { G.requestAnimationFrame(pas); return; }
      c.dernier = t;
      var st = hote.style;
      var s = c.m.pas(dt, etat, parseFloat(st.getPropertyValue('--bouche')) || 0, parseFloat(st.getPropertyValue('--micro')) || 0);
      if (reduit) s = attenuerCorps(s, 0.35);
      c.sortie = s;
      c.images++;
      var arrondi = function (v) { return Math.round(v * 1e5) / 1e5; };
      var largeur = c.cadre.offsetWidth || 300;
      var cx0 = parseFloat(c.cadre.getAttribute ? c.cadre.getAttribute('data-cx') : '');
      /* le torse qui respire : le maillage deforme l'image ; le cadre ne garde que le balancement et la
         penchee du buste (plus de zoom) */
      var P = null;
      if (c.torseOk && !c.chairKo && c.img && c.img.naturalWidth) {
        if (!c.chair) {
          c.chair = preparerChair(c.cadre, c.img);
          if (c.chair) installerChair(c);
          else c.chairKo = true;
        }
        if (c.chair && (c.chair.perdu || !texturerChair(c.chair, largeur))) retirerChair(c);
        if (c.chair) {
          P = poseTorse(c.torse, s);
          dessinerChair(c.chair, c.torse, P);
          for (var ic = 0; ic < c.calques.length; ic++) {
            var cq = c.calques[ic], mq = 'matrix(' + calqueTorse(c.torse, P, largeur, cq.yc).map(arrondi).join(',') + ')';
            if (mq !== cq.m) { cq.el.style.transform = mq; cq.m = mq; }
          }
        }
      }
      var sc = P ? { decalage: s.decalage, rotation: s.rotation, echelle: 1 + ((s.penche || 1) - 1) * 0.5, tete: 0, penche: 1, baisse: 0 } : s;
      c.cadre.style.transform = 'matrix(' + (c.susp ? matriceSuspendu(s, largeur, c.susp) : matriceCorps(sc, largeur, cx0)).map(arrondi).join(',') + ')';
      if (c.tete) c.tete.style.transform = 'matrix(' + matriceTete(s, largeur, cx0, c.teteA).map(arrondi).join(',') + ')';
      for (var ib = 0; ib < c.bras.length; ib++) {
        var br = c.bras[ib];
        br.cd.style.transform = 'matrix(' + matriceBras(s, largeur, cx0, br.k, br.cote, br.pivot, br.amp).map(arrondi).join(',') + ')';
        /* le bloc bascule : la lumiere de face le quitte un peu */
        var ob2 = Math.round((1 - (isFinite(br.amp[2]) ? br.amp[2] : 0.12) * Math.abs((s.bras || [])[br.k] || 0)) * 1000) / 1000;
        if (ob2 !== br.ombre) { br.cd.style.filter = ob2 >= 1 ? '' : 'brightness(' + ob2 + ')'; br.ombre = ob2; }
      }
      /* l'hologramme vivant : une image par pas, a l'allure de l'etat et de la voix */
      if (c.hcv) {
        if (!c.hg) {
          var hp = null;
          try { hp = JSON.parse(c.hcv.getAttribute('data-holo') || 'null'); } catch (e) { hp = null; }
          c.hg = preparerHolo(c.hcv, hp);
          /* la photo elle-meme : le sol qui tourne la redessine */
          if (hp && hp.photo && c.img) c.hg.photoImg = c.img;
          /* l'anneau calcule remplace son image fixe ; une sphere sur photo (`photo`) l'anime par-dessus */
          c.cadre.parentNode.setAttribute('data-holo-vivant', hp && hp.photo ? 'photo' : 'cache');
        }
        dessinerHolo(c.hg, Math.min(0.1, dt) * (reduit ? 0.3 : 1), etat, parseFloat(st.getPropertyValue('--bouche')) || 0,
          parseFloat(st.getPropertyValue('--micro')) || 0);
      }
      if (c.obj.length && c.objZ) {
        var zo = Math.round((1 + (s.objectif || 0) * c.objZ) * 1e4) / 1e4;
        if (Math.abs(zo - c.objV) >= 0.0005) {
          for (var io = 0; io < c.obj.length; io++) c.obj[io].style.transform = zo === 1 ? '' : 'scale(' + zo + ')';
          c.objV = zo;
        }
      }
      for (var ia = 0; ia < (c.autres || []).length; ia++) {
        var au = c.autres[ia], sa = au.m.pas(dt, etat, parseFloat(st.getPropertyValue('--bouche')) || 0, parseFloat(st.getPropertyValue('--micro')) || 0);
        if (reduit) sa = attenuerCorps(sa, 0.35);
        au.sortie = sa;
        au.cd.style.transform = 'matrix(' + matriceCorps(sa, largeur, au.cx).map(arrondi).join(',') + ')';
      }
      if (c.cv && c.img && c.img.naturalWidth) {
        if (!c.g) c.g = preparerSourcils(c.cv, c.img);
        if (c.g && Math.abs(s.sourcils - c.delta) > 0.00002) { dessinerSourcils(c.g, c.img, s.sourcils); c.delta = s.sourcils; }
      }
      if (c.pv && c.img && c.img.naturalWidth) {
        if (!c.pg) c.pg = preparerPaupieres(c.pv, c.img);
        if (c.pg && Math.abs(s.paupieres - c.pf) > 0.004) { dessinerPaupieres(c.pg, c.img, s.paupieres); c.pf = s.paupieres; }
      }
      G.requestAnimationFrame(pas);
    };
    c.lancer = function () {
      if (!c.tourne && hote.isConnected && !cachee()) { c.tourne = true; c.dernier = 0; G.requestAnimationFrame(pas); }
    };
    if (G.document && G.document.addEventListener) G.document.addEventListener('visibilitychange', c.lancer);
    c.lancer();
  }
  function f1(v) { return String(Math.round(v * 1000) / 1000); }

  function scene(id, o) {
    o = o || {};
    id = idValide(id);
    var v = o.v && String(o.v) !== '0' ? String(o.v) : null;
    var vids = '';
    if (v && o.videos !== false) {
      ETATS.forEach(function (e) {
        vids += '<video class="av-v" data-skin="' + id + '" data-etat="' + e + '" data-fusion="' + (o.fusion === 'ecran' ? 'ecran' : 'normal') + '"' +
          ' muted loop playsinline autoplay preload="auto" disablepictureinpicture disableremoteplayback' +
          ' src="/local/avatars/' + id + '/' + e + '.webm?v=' + encodeURIComponent(v) + '"' +
          ' onerror="this.setAttribute(\'data-ko\', \'\')" onloadeddata="this.setAttribute(\'data-pret\', \'\')"></video>';
      });
    }
    return '<style>' + css(id, o.ancetre) + '</style>' + svg(id, o.prefixe || 'avs', !!o.portrait) +
      portrait(id, o.portrait, (o.prefixe || 'avs') + 'p') + '<div class="av-videos">' + vids + '</div>';
  }

  /* Remplit la scene d'une carte. Le champ « scene » de la carte est une chaine FIGEE : button-card
     ne le recree jamais (meme chaine, rien a refaire), si bien que ce contenu, pose ici, survit a
     tous les rendus. On ne le reecrit que si l'avatar (ou ses videos) change. */
  function monter(hote, cfg) {
    if (!hote) return;
    if (cfg) hote.__avCfg = cfg;
    cfg = hote.__avCfg || {};
    var racine = hote.shadowRoot;
    var zone = racine && racine.querySelector('.av-scene');
    if (!zone) {
      /* premier rendu : le champ n'est pas encore dans le DOM */
      hote.__avEssais = (hote.__avEssais || 0) + 1;
      if (hote.__avEssais < 50) setTimeout(function () { monter(hote); }, 60);
      return;
    }
    hote.__avEssais = 0;
    var id = idValide(hote.getAttribute('data-skin'));
    var a = (cfg.avatars || {})[id] || {};
    var p = a.portrait && a.portrait.v && a.portrait.v !== '0' ? {
      u: '/local/avatars/' + id + '/' + (a.portrait.f || 'portrait.webp') + '?v=' + encodeURIComponent(a.portrait.v),
      ech: a.portrait.ech, dy: a.portrait.dy, lun: a.portrait.lun, bouche: a.portrait.bouche, sourcils: a.portrait.so,
      yeux: a.portrait.ye, lueurs: a.portrait.lu, figures: a.portrait.fi, leds: a.portrait.le, tete: a.portrait.te, objectifs: a.portrait.ob,
      bras: a.portrait.br, holo: a.portrait.ho, suspendu: a.portrait.su, torse: a.portrait.to, teinte: a.teinte } : null;
    var cle = id + '|' + (a.v || '0') + '|' + (p ? a.portrait.v : '-') + '|' + VERSION + (p && p.tete ? '|' + JSON.stringify(p.tete) : '') +
      (p && p.objectifs ? '|' + JSON.stringify(p.objectifs) : '') + (p && p.bras ? '|' + JSON.stringify(p.bras) : '') +
      (p && p.holo ? '|' + JSON.stringify(p.holo) : '') + (p && p.suspendu ? '|' + JSON.stringify(p.suspendu) : '') +
      (p && p.torse ? '|' + JSON.stringify(p.torse) : '');
    /* le corps d'un portrait respire en permanence (relance s'il s'etait arrete : carte cachee) */
    if (p) animerCorps(hote);
    if (zone.getAttribute('data-monte') === cle) return;
    zone.setAttribute('data-monte', cle);
    zone.innerHTML = scene(id, { v: a.v, fusion: a.fusion, portrait: p });
    /* un PORTRAIT est une photo : la carte ne le teinte pas (voir `[data-portrait]` de sa feuille) */
    if (p) hote.setAttribute('data-portrait', ''); else hote.removeAttribute('data-portrait');
    if (p && p.bouche) animerLevres(hote);
    if (G.AvatarIA && G.AvatarIA.attacher) {
      try { G.AvatarIA.attacher(hote).videos(id, hote.getAttribute('data-rendu') || 'Auto'); } catch (e) { /* */ }
    }
  }

  G.AvatarIADessin = {
    version: VERSION, ids: ORDRE.slice(), etats: ETATS.slice(),
    existe: function (id) { return !!DESSINS[id]; },
    svg: svg, css: css, scene: scene, portrait: portrait, monter: monter,
    /* synthese labiale d'un portrait : `animerLevres(hote)` (carte), et de quoi la dessiner a la main */
    animerLevres: animerLevres, preparerLevres: preparerLevres, dessinerLevres: dessinerLevres,
    /* le corps d'un portrait : respiration, posture, sourcils (`animerCorps(hote)` : carte) */
    animerCorps: animerCorps, modeleCorps: modeleCorps, matriceCorps: matriceCorps, souffleForme: souffleForme,
    matriceTete: matriceTete, decoupeTete: decoupeTete, matriceBras: matriceBras, decoupeBras: decoupeBras,
    /* l'hologramme vivant (J.A.R.V.I.S.) */
    matriceSuspendu: matriceSuspendu, preparerHolo: preparerHolo, dessinerHolo: dessinerHolo, holoImage: holoImage, HOLO_ETATS: HOLO_ETATS,
    poseTorse: poseTorse, champTorse: champTorse, calqueTorse: calqueTorse, torseValable: torseValable, servoRessort: servoRessort,
    attenuerCorps: attenuerCorps, preparerSourcils: preparerSourcils, dessinerSourcils: dessinerSourcils, corps: CORPS,
    preparerPaupieres: preparerPaupieres, dessinerPaupieres: dessinerPaupieres, boiteYeux: boiteYeux, cligne: CLIGNE,
    parametresLevres: parametresLevres, ouvertureLevres: ouvertureLevres, paroleSynthetique: paroleSynthetique
  };
  try {
    if (G.dispatchEvent && typeof G.CustomEvent === 'function') {
      G.dispatchEvent(new G.CustomEvent('avatar-ia-dessin-pret', { detail: { version: VERSION } }));
    }
  } catch (e) { /* */ }
})(typeof window !== 'undefined' ? window : globalThis);
