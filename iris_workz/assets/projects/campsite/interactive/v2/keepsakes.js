/* Night Campsite (2026) — the seventeen keepsakes.
 *
 * The list, the Chinese names and the descriptions come from the original
 * 2025 sketch (Con1_Space/campsite.js, availableItems). The original showed
 * each keepsake as an emoji; these forms are new, drawn here in code.
 * The material of each keepsake is a 2026 addition: it decides how the
 * object takes firelight (see campsite-v2.js, MATERIALS).
 *
 * Each draw(ctx) works in a unit box: the origin is where the object meets
 * the ground, x runs about -0.5..0.5 and the object rises to about y = -1.
 */
(function () {
  "use strict";

  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function ell(c, x, y, rx, ry, rot) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2);
  }
  function fill(c, col) { c.fillStyle = col; c.fill(); }
  function stroke(c, col, w) { c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
  function line(c, pts, col, w) {
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    stroke(c, col, w);
  }

  var ITEMS = [
    {
      id: "teddy", en: "Teddy bear", zh: "泰迪熊", desc: "A plush toy", material: "fabric", w: 0.62, h: 1.0,
      draw: function (c) {
        var fur = "#A8744A", pale = "#D8B489", dark = "#7E5434";
        ell(c, -0.15, -0.07, 0.12, 0.075); fill(c, pale);
        ell(c, 0.15, -0.07, 0.12, 0.075); fill(c, pale);
        ell(c, 0, -0.32, 0.27, 0.27); fill(c, fur);
        ell(c, 0, -0.3, 0.15, 0.16); fill(c, "#B98659");
        ell(c, -0.27, -0.38, 0.08, 0.15, 0.5); fill(c, dark);
        ell(c, 0.27, -0.38, 0.08, 0.15, -0.5); fill(c, dark);
        ell(c, -0.17, -0.88, 0.085, 0.085); fill(c, fur);
        ell(c, 0.17, -0.88, 0.085, 0.085); fill(c, fur);
        ell(c, -0.17, -0.88, 0.045, 0.045); fill(c, pale);
        ell(c, 0.17, -0.88, 0.045, 0.045); fill(c, pale);
        ell(c, 0, -0.71, 0.22, 0.2); fill(c, fur);
        ell(c, 0, -0.65, 0.1, 0.075); fill(c, pale);
        ell(c, 0, -0.68, 0.035, 0.025); fill(c, "#2A1A12");
        ell(c, -0.08, -0.76, 0.024, 0.024); fill(c, "#1E140E");
        ell(c, 0.08, -0.76, 0.024, 0.024); fill(c, "#1E140E");
        line(c, [0, -0.655, 0, -0.62], "#3A2418", 0.015);
      }
    },
    {
      id: "camera", en: "Old camera", zh: "旧相机", desc: "A camera", material: "metal", w: 0.9, h: 0.78, glint: [-0.06, -0.42],
      draw: function (c) {
        rr(c, -0.12, -0.76, 0.24, 0.16, 0.03); fill(c, "#B7BAC0");
        rr(c, -0.44, -0.64, 0.88, 0.58, 0.06); fill(c, "#2A2A2E");
        rr(c, -0.44, -0.64, 0.88, 0.13, 0.05); fill(c, "#BFC2C8");
        rr(c, 0.24, -0.7, 0.1, 0.06, 0.015); fill(c, "#8E9198");
        for (var i = 0; i < 6; i++) line(c, [-0.4, -0.44 + i * 0.06, -0.2, -0.44 + i * 0.06], "#3A3A40", 0.012);
        ell(c, 0, -0.35, 0.2, 0.2); fill(c, "#9DA0A7");
        ell(c, 0, -0.35, 0.155, 0.155); fill(c, "#18181B");
        ell(c, 0, -0.35, 0.09, 0.09); fill(c, "#2C3446");
        ell(c, -0.04, -0.39, 0.03, 0.03); fill(c, "#D9E2F2");
      }
    },
    {
      id: "diary", en: "Diary", zh: "日记本", desc: "Notes", material: "paper", w: 0.86, h: 0.42,
      draw: function (c) {
        rr(c, -0.4, -0.1, 0.8, 0.07, 0.02); fill(c, "#EDE1C6");
        line(c, [-0.38, -0.065, 0.38, -0.065], "#C9BB9A", 0.01);
        rr(c, -0.42, -0.4, 0.84, 0.32, 0.04); fill(c, "#7A3A2C");
        rr(c, -0.36, -0.35, 0.72, 0.22, 0.03); stroke(c, "#5E2A1F", 0.014);
        rr(c, 0.17, -0.41, 0.08, 0.36, 0.02); fill(c, "#3C2317");
        ell(c, 0.21, -0.2, 0.03, 0.03); fill(c, "#C9A45C");
      }
    },
    {
      id: "shell", en: "Shell", zh: "贝壳", desc: "A shell", material: "stone", w: 0.86, h: 0.66,
      draw: function (c) {
        var hx = 0, hy = -0.06, R = 0.5, n = 9, a0 = Math.PI * 1.12, a1 = Math.PI * 1.88;
        c.beginPath();
        c.moveTo(hx, hy);
        for (var i = 0; i <= n; i++) {
          var a = a0 + (a1 - a0) * (i / n);
          var am = a0 + (a1 - a0) * ((i + 0.5) / n);
          c.lineTo(hx + Math.cos(a) * R * 0.97, hy + Math.sin(a) * R * 0.97 * 1.05);
          if (i < n) c.quadraticCurveTo(hx + Math.cos(am) * R * 1.07, hy + Math.sin(am) * R * 1.12, hx + Math.cos(a + (a1 - a0) / n) * R * 0.97, hy + Math.sin(a + (a1 - a0) / n) * R * 0.97 * 1.05);
        }
        c.closePath();
        fill(c, "#EAD5BF");
        for (var k = 1; k < n; k++) {
          var b = a0 + (a1 - a0) * (k / n);
          line(c, [hx, hy, hx + Math.cos(b) * R * 0.97, hy + Math.sin(b) * R], "#C4A186", 0.018);
        }
        rr(c, -0.14, -0.1, 0.28, 0.08, 0.02); fill(c, "#D9BFA4");
      }
    },
    {
      id: "postcard", en: "Postcard", zh: "明信片", desc: "A postcard", material: "paper", w: 0.9, h: 0.36,
      draw: function (c) {
        c.save(); c.transform(1, 0, -0.18, 1, 0, 0);
        rr(c, -0.4, -0.34, 0.84, 0.3, 0.015); fill(c, "#F0E5CE");
        rr(c, 0.25, -0.31, 0.14, 0.11, 0.01); fill(c, "#F7F0E1");
        rr(c, 0.265, -0.3, 0.11, 0.09, 0.005); fill(c, "#BE563C");
        line(c, [0.06, -0.31, 0.06, -0.08], "#B9AD94", 0.008);
        for (var i = 0; i < 3; i++) line(c, [0.1, -0.17 + i * 0.045, 0.36, -0.17 + i * 0.045], "#A2957B", 0.008);
        line(c, [-0.34, -0.26, -0.18, -0.24, -0.1, -0.27, 0, -0.25], "#6C5E4A", 0.012);
        line(c, [-0.34, -0.19, -0.24, -0.17, -0.12, -0.2], "#6C5E4A", 0.012);
        line(c, [-0.34, -0.12, -0.2, -0.13, -0.08, -0.11], "#6C5E4A", 0.012);
        c.restore();
      }
    },
    {
      id: "map", en: "Map", zh: "地图", desc: "A map", material: "paper", w: 0.92, h: 0.44,
      draw: function (c) {
        var xs = [-0.44, -0.22, 0, 0.22, 0.44], cols = ["#E8DAB6", "#D3C29A", "#E8DAB6", "#D3C29A"];
        for (var i = 0; i < 4; i++) {
          var o = i % 2 ? 0.035 : 0;
          c.beginPath();
          c.moveTo(xs[i], -0.38 + (i % 2 ? 0 : 0.035)); c.lineTo(xs[i + 1], -0.38 + o);
          c.lineTo(xs[i + 1], -0.06 + o); c.lineTo(xs[i], -0.06 + (i % 2 ? 0 : 0.035));
          c.closePath(); fill(c, cols[i]);
        }
        ell(c, -0.26, -0.24, 0.09, 0.06); fill(c, "#9AA978");
        ell(c, 0.16, -0.17, 0.1, 0.05); fill(c, "#9AA978");
        ell(c, 0.3, -0.29, 0.05, 0.035); fill(c, "#8FB0BF");
        c.setLineDash([0.035, 0.025]);
        line(c, [-0.38, -0.12, -0.18, -0.2, 0.02, -0.16, 0.16, -0.27, 0.34, -0.22], "#B2463A", 0.016);
        c.setLineDash([]);
        ell(c, 0.34, -0.22, 0.022, 0.022); fill(c, "#B2463A");
      }
    },
    {
      id: "maple", en: "Maple leaf", zh: "枫叶", desc: "A specimen collected in autumn", material: "organic", w: 0.78, h: 0.62,
      draw: function (c) {
        var pts = [[0, -0.6], [0.06, -0.44], [0.17, -0.5], [0.14, -0.36], [0.34, -0.42], [0.29, -0.3], [0.36, -0.26], [0.2, -0.18], [0.22, -0.11], [0.04, -0.15], [0.02, -0.04], [-0.02, -0.04], [-0.04, -0.15], [-0.22, -0.11], [-0.2, -0.18], [-0.36, -0.26], [-0.29, -0.3], [-0.34, -0.42], [-0.14, -0.36], [-0.17, -0.5], [-0.06, -0.44]];
        c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
        for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
        c.closePath(); c.lineJoin = "round"; fill(c, "#C5442A"); stroke(c, "#C5442A", 0.02);
        line(c, [0, -0.02, 0, -0.52], "#8E2C1A", 0.014);
        line(c, [0, -0.16, 0.28, -0.32], "#8E2C1A", 0.01);
        line(c, [0, -0.16, -0.28, -0.32], "#8E2C1A", 0.01);
        line(c, [0, 0.04, 0.0, -0.04], "#6B3A1E", 0.018);
      }
    },
    {
      id: "feather", en: "Feather", zh: "羽毛", desc: "A bird feather found in the mountains", material: "organic", w: 0.96, h: 0.5,
      draw: function (c) {
        c.save(); c.translate(0, -0.2); c.rotate(-0.38);
        c.beginPath();
        c.moveTo(-0.32, 0); c.bezierCurveTo(-0.15, -0.13, 0.25, -0.12, 0.44, 0);
        c.bezierCurveTo(0.25, 0.09, -0.15, 0.11, -0.32, 0); c.closePath(); fill(c, "#DAD3C7");
        c.beginPath(); c.moveTo(0.2, -0.09); c.bezierCurveTo(0.3, -0.07, 0.4, -0.03, 0.44, 0);
        c.bezierCurveTo(0.38, 0.04, 0.3, 0.06, 0.2, 0.075); c.closePath(); fill(c, "#6E6863");
        c.beginPath(); c.moveTo(0.02, -0.1); c.lineTo(0.06, -0.035); c.lineTo(0.1, -0.11); fill(c, "#0E1220");
        c.beginPath(); c.moveTo(-0.12, 0.09); c.lineTo(-0.08, 0.03); c.lineTo(-0.04, 0.1); fill(c, "#0E1220");
        line(c, [-0.46, 0.01, 0.44, 0], "#F3EFE7", 0.016);
        c.restore();
      }
    },
    {
      id: "stone", en: "Stone", zh: "石头", desc: "A stone kept from a hike", material: "stone", w: 0.82, h: 0.4, glint: [-0.1, -0.29],
      draw: function (c) {
        c.beginPath();
        c.moveTo(-0.38, -0.08); c.bezierCurveTo(-0.42, -0.26, -0.2, -0.38, 0.04, -0.36);
        c.bezierCurveTo(0.3, -0.35, 0.42, -0.22, 0.38, -0.1); c.bezierCurveTo(0.34, -0.01, -0.3, 0.0, -0.38, -0.08);
        fill(c, "#8A8882");
        c.save(); c.clip();
        c.beginPath(); c.moveTo(-0.42, -0.2); c.bezierCurveTo(-0.1, -0.15, 0.1, -0.28, 0.42, -0.22);
        c.lineTo(0.42, -0.17); c.bezierCurveTo(0.1, -0.22, -0.1, -0.1, -0.42, -0.15); c.closePath(); fill(c, "#B4B0A6");
        ell(c, 0.05, -0.02, 0.4, 0.07); fill(c, "#6C6A65");
        c.restore();
      }
    },
    {
      id: "watch", en: "Watch", zh: "手表", desc: "A watch", material: "metal", w: 0.96, h: 0.4, glint: [-0.08, -0.28],
      draw: function (c) {
        rr(c, -0.47, -0.22, 0.94, 0.11, 0.04); fill(c, "#5A3925");
        for (var i = 0; i < 3; i++) { ell(c, 0.3 + i * 0.05, -0.165, 0.011, 0.011); fill(c, "#2C1C12"); }
        rr(c, 0.17, -0.18, 0.03, 0.06, 0.008); fill(c, "#C7A35A");
        ell(c, 0, -0.18, 0.18, 0.15); fill(c, "#C7A35A");
        ell(c, 0, -0.18, 0.14, 0.115); fill(c, "#F2ECDD");
        line(c, [0, -0.18, 0, -0.26], "#2A2420", 0.014);
        line(c, [0, -0.18, 0.07, -0.15], "#2A2420", 0.014);
      }
    },
    {
      id: "key", en: "Key", zh: "钥匙", desc: "A key", material: "metal", w: 0.86, h: 0.3, glint: [-0.33, -0.2],
      draw: function (c) {
        c.beginPath(); c.ellipse(-0.28, -0.13, 0.13, 0.1, 0, 0, Math.PI * 2);
        c.ellipse(-0.28, -0.13, 0.055, 0.042, 0, 0, Math.PI * 2, true); fill(c, "#C49A3E");
        rr(c, -0.16, -0.155, 0.58, 0.05, 0.015); fill(c, "#C49A3E");
        c.beginPath(); c.moveTo(0.22, -0.11); c.lineTo(0.22, -0.05); c.lineTo(0.27, -0.05); c.lineTo(0.27, -0.08);
        c.lineTo(0.32, -0.08); c.lineTo(0.32, -0.04); c.lineTo(0.38, -0.04); c.lineTo(0.38, -0.11); c.closePath(); fill(c, "#B48A35");
      }
    },
    {
      id: "scarf", en: "Scarf", zh: "围巾", desc: "A warm scarf", material: "fabric", w: 0.98, h: 0.5,
      draw: function (c) {
        c.beginPath();
        c.moveTo(-0.44, -0.34); c.bezierCurveTo(-0.2, -0.46, 0.0, -0.1, 0.42, -0.2);
        c.lineTo(0.44, -0.06); c.bezierCurveTo(0.0, 0.04, -0.2, -0.3, -0.42, -0.2); c.closePath(); fill(c, "#8C2E39");
        c.save(); c.clip();
        for (var i = 0; i < 2; i++) { rr(c, -0.38 + i * 0.07, -0.5, 0.035, 0.6, 0); fill(c, "#D8B88C"); rr(c, 0.3 + i * 0.07, -0.5, 0.035, 0.6, 0); fill(c, "#D8B88C"); }
        c.restore();
        for (var k = 0; k < 5; k++) {
          line(c, [-0.44 + k * 0.004, -0.33 + k * 0.03, -0.5, -0.33 + k * 0.03], "#7A2630", 0.012);
          line(c, [0.42 + k * 0.004, -0.19 + k * 0.03, 0.49, -0.19 + k * 0.03], "#7A2630", 0.012);
        }
      }
    },
    {
      id: "book", en: "Book", zh: "书", desc: "A book", material: "paper", w: 0.86, h: 0.44,
      draw: function (c) {
        rr(c, -0.38, -0.14, 0.8, 0.1, 0.02); fill(c, "#ECE1C9");
        for (var i = 0; i < 3; i++) line(c, [-0.36, -0.115 + i * 0.025, 0.4, -0.115 + i * 0.025], "#C7B994", 0.008);
        rr(c, -0.42, -0.42, 0.84, 0.3, 0.03); fill(c, "#2E4A69");
        rr(c, -0.42, -0.42, 0.1, 0.3, 0.02); fill(c, "#223852");
        rr(c, -0.12, -0.34, 0.36, 0.08, 0.01); fill(c, "#C9B58A");
      }
    },
    {
      id: "firewood", en: "Firewood", zh: "木柴", desc: "Firewood", material: "stone", w: 0.92, h: 0.4,
      draw: function (c) {
        rr(c, -0.44, -0.33, 0.82, 0.28, 0.12); fill(c, "#5A3A22");
        line(c, [-0.38, -0.25, -0.1, -0.27, 0.2, -0.24], "#41291A", 0.018);
        line(c, [-0.34, -0.15, -0.02, -0.13, 0.26, -0.16], "#41291A", 0.018);
        ell(c, 0.36, -0.19, 0.085, 0.14); fill(c, "#C89A66");
        ell(c, 0.36, -0.19, 0.055, 0.09); stroke(c, "#9A6E44", 0.012);
        ell(c, 0.36, -0.19, 0.025, 0.045); stroke(c, "#9A6E44", 0.012);
      }
    },
    {
      id: "flower", en: "Flower", zh: "花朵", desc: "A flower", material: "organic", w: 0.6, h: 0.94,
      draw: function (c) {
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(0.05, -0.35, 0, -0.66); stroke(c, "#4E7838", 0.03);
        ell(c, 0.1, -0.26, 0.11, 0.045, -0.5); fill(c, "#5C8A42");
        ell(c, -0.09, -0.4, 0.1, 0.04, 0.6); fill(c, "#5C8A42");
        for (var i = 0; i < 5; i++) {
          var a = -Math.PI / 2 + i * (Math.PI * 2 / 5);
          ell(c, Math.cos(a) * 0.13, -0.72 + Math.sin(a) * 0.13, 0.11, 0.075, a); fill(c, "#F0B2BF");
        }
        ell(c, 0, -0.72, 0.065, 0.065); fill(c, "#E6BF55");
      }
    },
    {
      id: "mushroom", en: "Mushroom", zh: "蘑菇", desc: "A mushroom", material: "organic", w: 0.68, h: 0.78,
      draw: function (c) {
        c.beginPath(); c.moveTo(-0.1, 0); c.quadraticCurveTo(-0.07, -0.25, -0.085, -0.44); c.lineTo(0.085, -0.44);
        c.quadraticCurveTo(0.07, -0.25, 0.1, 0); c.closePath(); fill(c, "#EEE4D0");
        ell(c, 0, -0.44, 0.3, 0.05); fill(c, "#CDBFA6");
        c.beginPath(); c.moveTo(-0.32, -0.44); c.bezierCurveTo(-0.32, -0.8, 0.32, -0.8, 0.32, -0.44); c.closePath(); fill(c, "#B53F2D");
        var d = [[-0.17, -0.55, 0.045], [0.02, -0.66, 0.05], [0.18, -0.53, 0.04], [-0.04, -0.52, 0.03], [0.24, -0.47, 0.025]];
        for (var i = 0; i < d.length; i++) { ell(c, d[i][0], d[i][1], d[i][2], d[i][2] * 0.8); fill(c, "#F3E9D6"); }
      }
    },
    {
      id: "leaf", en: "Leaf", zh: "树叶", desc: "A leaf", material: "organic", w: 0.92, h: 0.36,
      draw: function (c) {
        c.save(); c.translate(0, -0.16); c.rotate(-0.12);
        c.beginPath(); c.moveTo(-0.36, 0); c.bezierCurveTo(-0.15, -0.2, 0.22, -0.18, 0.4, 0);
        c.bezierCurveTo(0.22, 0.16, -0.15, 0.17, -0.36, 0); fill(c, "#5D8A39");
        line(c, [-0.46, 0.02, 0.38, 0], "#3E6626", 0.014);
        for (var i = 0; i < 4; i++) {
          var x = -0.2 + i * 0.13;
          line(c, [x, 0.005, x + 0.08, -0.09], "#3E6626", 0.009);
          line(c, [x, 0.005, x + 0.08, 0.09], "#3E6626", 0.009);
        }
        c.restore();
      }
    }
  ];

  window.NC_KEEPSAKES = ITEMS;
})();
