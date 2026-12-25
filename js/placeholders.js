/* 12个月柔和粉彩风季节占位插画（纯 Canvas 2D 绘制，离线无跨域污染） */
(function (global) {
  'use strict';

  var NS = global.Cal2027 = global.Cal2027 || {};

  // 确定性伪随机数，确保每次重绘与导出完全一致
  function makeRng(seed) {
    var s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function fillGrad(ctx, x, y, w, h, stops, horizontal) {
    var g = horizontal
      ? ctx.createLinearGradient(x, y, x + w, y)
      : ctx.createLinearGradient(x, y, x, y + h);
    for (var i = 0; i < stops.length; i++) {
      g.addColorStop(stops[i][0], stops[i][1]);
    }
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  }

  function drawHills(ctx, x, y, w, h, baseFrac, ampFrac, freq, phase, color) {
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    var steps = 60;
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var px = x + t * w;
      var py = y + h * baseFrac
        - Math.sin(t * Math.PI * freq + phase) * h * ampFrac
        - Math.sin(t * Math.PI * (freq * 2.1) + phase * 1.7) * h * ampFrac * 0.28;
      ctx.lineTo(px, py);
    }
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function drawSoftCloud(ctx, cx, cy, s, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.55, 0, Math.PI * 2);
    ctx.arc(cx - s * 0.52, cy + s * 0.14, s * 0.4, 0, Math.PI * 2);
    ctx.arc(cx + s * 0.56, cy + s * 0.12, s * 0.44, 0, Math.PI * 2);
    ctx.arc(cx + s * 0.92, cy + s * 0.24, s * 0.28, 0, Math.PI * 2);
    ctx.arc(cx - s * 0.88, cy + s * 0.26, s * 0.26, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBlossom(ctx, cx, cy, r, petalColor, centerColor, rot) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot || 0);
    ctx.fillStyle = petalColor;
    for (var i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 5);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.62, r * 0.42, r * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = centerColor;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPetal(ctx, cx, cy, rx, ry, rot, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGinkgoLeaf(ctx, cx, cy, size, rot, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.55);
    ctx.quadraticCurveTo(-size * 0.95, -size * 0.15, -size * 0.72, -size * 0.68);
    ctx.quadraticCurveTo(-size * 0.2, -size * 0.95, -size * 0.05, -size * 0.55);
    ctx.quadraticCurveTo(0, -size * 0.3, size * 0.05, -size * 0.55);
    ctx.quadraticCurveTo(size * 0.2, -size * 0.95, size * 0.72, -size * 0.68);
    ctx.quadraticCurveTo(size * 0.95, -size * 0.15, 0, size * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(166, 118, 22, 0.45)';
    ctx.lineWidth = Math.max(1, size * 0.05);
    ctx.beginPath();
    ctx.moveTo(0, size * 0.52);
    ctx.lineTo(0, size * 0.98);
    ctx.stroke();
    ctx.restore();
  }

  function drawMapleLeaf(ctx, cx, cy, size, rot, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    var pts = [
      [0, -1.0], [0.22, -0.35], [0.78, -0.58], [0.46, -0.05],
      [0.95, 0.18], [0.35, 0.32], [0.42, 0.65], [0, 0.42],
      [-0.42, 0.65], [-0.35, 0.32], [-0.95, 0.18], [-0.46, -0.05],
      [-0.78, -0.58], [-0.22, -0.35]
    ];
    for (var i = 0; i < pts.length; i++) {
      var px = pts[i][0] * size;
      var py = pts[i][1] * size;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPine(ctx, cx, bottomY, height, color, snowColor) {
    ctx.fillStyle = color;
    for (var tier = 0; tier < 3; tier++) {
      var topY = bottomY - height * (1 - tier * 0.24);
      var baseY = bottomY - height * (0.48 - tier * 0.24);
      var halfW = height * (0.18 + tier * 0.1);
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx + halfW, baseY);
      ctx.lineTo(cx - halfW, baseY);
      ctx.closePath();
      ctx.fill();
      if (snowColor) {
        ctx.fillStyle = snowColor;
        ctx.beginPath();
        ctx.moveTo(cx, topY);
        ctx.lineTo(cx + halfW * 0.56, topY + (baseY - topY) * 0.48);
        ctx.quadraticCurveTo(cx, topY + (baseY - topY) * 0.32, cx - halfW * 0.56, topY + (baseY - topY) * 0.48);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = color;
      }
    }
  }

  function drawRoofs(ctx, x, y, w, h, color, wallColor) {
    // 江南浅色黛瓦小景（呼应参考图的柔和屋檐感）
    var items = [
      { ox: 0.55, oy: 0.72, rw: 0.18, rh: 0.12 },
      { ox: 0.71, oy: 0.67, rw: 0.22, rh: 0.15 },
      { ox: 0.42, oy: 0.78, rw: 0.17, rh: 0.11 },
      { ox: 0.80, oy: 0.78, rw: 0.20, rh: 0.12 }
    ];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var rx = x + it.ox * w;
      var ry = y + it.oy * h;
      var rw = it.rw * w;
      var rh = it.rh * h;
      ctx.fillStyle = wallColor;
      ctx.fillRect(rx + rw * 0.12, ry + rh * 0.2, rw * 0.76, h);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(rx + rw * 0.5, ry - rh * 0.32);
      ctx.lineTo(rx + rw * 1.04, ry + rh * 0.34);
      ctx.lineTo(rx - rw * 0.04, ry + rh * 0.34);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawLantern(ctx, cx, topY, r, bodyColor, glowColor) {
    ctx.strokeStyle = 'rgba(130, 82, 58, 0.55)';
    ctx.lineWidth = Math.max(1.5, r * 0.06);
    ctx.beginPath();
    ctx.moveTo(cx, topY - r * 1.8);
    ctx.lineTo(cx, topY);
    ctx.stroke();

    var glow = ctx.createRadialGradient(cx, topY + r * 0.9, r * 0.1, cx, topY + r * 0.9, r * 2.1);
    glow.addColorStop(0, glowColor);
    glow.addColorStop(1, 'rgba(255, 210, 150, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, topY + r * 0.9, r * 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#8b5e3c';
    ctx.fillRect(cx - r * 0.34, topY, r * 0.68, r * 0.16);
    ctx.fillRect(cx - r * 0.32, topY + r * 1.66, r * 0.64, r * 0.15);

    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.ellipse(cx, topY + r * 0.9, r * 0.95, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 232, 185, 0.45)';
    ctx.lineWidth = Math.max(1.2, r * 0.045);
    ctx.beginPath();
    ctx.ellipse(cx, topY + r * 0.9, r * 0.45, r * 0.8, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#d98c4a';
    ctx.lineWidth = Math.max(1.8, r * 0.07);
    ctx.beginPath();
    ctx.moveTo(cx, topY + r * 1.8);
    ctx.lineTo(cx, topY + r * 2.45);
    ctx.stroke();
  }

  var SCENES = {
    // 00 封面 · 星夜向日葵
    0: function (ctx, x, y, w, h) {
      var rng = makeRng(2027);
      fillGrad(ctx, x, y, w, h, [[0, '#1e2c54'], [0.55, '#334d85'], [1, '#4f6fa6']]);
      // 柔和星云旋涡光晕
      var swirl = ctx.createRadialGradient(x + w * 0.36, y + h * 0.34, h * 0.04, x + w * 0.36, y + h * 0.34, w * 0.65);
      swirl.addColorStop(0, 'rgba(255, 232, 166, 0.28)');
      swirl.addColorStop(0.45, 'rgba(130, 170, 230, 0.16)');
      swirl.addColorStop(1, 'rgba(30, 44, 84, 0)');
      ctx.fillStyle = swirl;
      ctx.fillRect(x, y, w, h);
      // 柔和旋涡笔触弧线
      ctx.strokeStyle = 'rgba(218, 232, 255, 0.18)';
      ctx.lineCap = 'round';
      for (var k = 0; k < 6; k++) {
        ctx.lineWidth = h * (0.008 + (k % 2) * 0.004);
        ctx.beginPath();
        ctx.arc(x + w * 0.38, y + h * 0.32, h * (0.12 + k * 0.055), k * 0.4, k * 0.4 + Math.PI * 1.15);
        ctx.stroke();
      }
      // 弯月
      ctx.save();
      ctx.translate(x + w * 0.72, y + h * 0.24);
      ctx.rotate(-0.32);
      var mr = h * 0.1;
      var mGlow = ctx.createRadialGradient(0, 0, mr * 0.3, 0, 0, mr * 2.2);
      mGlow.addColorStop(0, 'rgba(255, 239, 178, 0.42)');
      mGlow.addColorStop(1, 'rgba(255, 239, 178, 0)');
      ctx.fillStyle = mGlow;
      ctx.beginPath();
      ctx.arc(0, 0, mr * 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff2be';
      ctx.beginPath();
      ctx.arc(0, 0, mr, -Math.PI * 0.42, Math.PI * 0.42, true);
      ctx.quadraticCurveTo(mr * 0.14, 0, Math.cos(-Math.PI * 0.42) * mr, Math.sin(-Math.PI * 0.42) * mr);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      // 星辰
      for (var s = 0; s < 64; s++) {
        ctx.fillStyle = s % 5 === 0 ? 'rgba(255, 224, 130, 0.92)' : 'rgba(255, 250, 228, ' + (0.35 + rng() * 0.6) + ')';
        ctx.beginPath();
        ctx.arc(x + rng() * w, y + rng() * h * 0.78, h * (0.003 + rng() * 0.007), 0, Math.PI * 2);
        ctx.fill();
      }
      // 远山与向日葵暖丘
      drawHills(ctx, x, y, w, h, 0.79, 0.09, 1.4, 0.5, '#2d3f63');
      drawHills(ctx, x, y, w, h, 0.89, 0.06, 1.8, 1.9, '#c7993c');
      for (var f = 0; f < 14; f++) {
        var fx = x + w * (0.06 + rng() * 0.88);
        var fy = y + h * (0.86 + rng() * 0.11);
        ctx.fillStyle = '#f2c74e';
        ctx.beginPath();
        ctx.arc(fx, fy, h * (0.016 + rng() * 0.01), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6c4724';
        ctx.beginPath();
        ctx.arc(fx, fy, h * 0.008, 0, Math.PI * 2);
        ctx.fill();
      }
    },

    // 01 踏雪寻梅
    1: function (ctx, x, y, w, h) {
      var rng = makeRng(101);
      fillGrad(ctx, x, y, w, h, [[0, '#dce7f0'], [0.55, '#eef2f5'], [1, '#f9f3ee']]);
      ctx.fillStyle = 'rgba(255, 235, 224, 0.72)';
      ctx.beginPath();
      ctx.arc(x + w * 0.72, y + h * 0.32, h * 0.16, 0, Math.PI * 2);
      ctx.fill();
      drawHills(ctx, x, y, w, h, 0.68, 0.09, 1.4, 0.5, '#d5e0ea');
      drawHills(ctx, x, y, w, h, 0.80, 0.06, 1.8, 1.9, '#edf3f7');
      drawHills(ctx, x, y, w, h, 0.90, 0.04, 1.2, 0.4, '#ffffff');
      // 梅枝
      ctx.strokeStyle = '#6c524a';
      ctx.lineCap = 'round';
      ctx.lineWidth = h * 0.018;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.02, y + h * 0.38);
      ctx.quadraticCurveTo(x + w * 0.22, y + h * 0.28, x + w * 0.52, y + h * 0.34);
      ctx.stroke();
      ctx.lineWidth = h * 0.011;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.18, y + h * 0.32);
      ctx.quadraticCurveTo(x + w * 0.28, y + h * 0.16, x + w * 0.44, y + h * 0.12);
      ctx.stroke();
      var blooms = [[0.14,0.31,0.046],[0.25,0.22,0.04],[0.34,0.16,0.044],[0.32,0.33,0.042],[0.47,0.31,0.036],[0.42,0.13,0.032],[0.09,0.24,0.034]];
      for (var i = 0; i < blooms.length; i++) {
        drawBlossom(ctx, x + w * blooms[i][0], y + h * blooms[i][1], h * blooms[i][2], i % 2 ? '#e36f7e' : '#ef8f9c', '#fde6aa', rng() * 6);
      }
      for (var s = 0; s < 38; s++) {
        ctx.fillStyle = 'rgba(255,255,255,' + (0.45 + rng() * 0.45) + ')';
        ctx.beginPath();
        ctx.arc(x + rng() * w, y + rng() * h, h * (0.004 + rng() * 0.009), 0, Math.PI * 2);
        ctx.fill();
      }
    },

    // 02 暖灯迎春
    2: function (ctx, x, y, w, h) {
      var rng = makeRng(202);
      fillGrad(ctx, x, y, w, h, [[0, '#fbe0d2'], [0.48, '#fdece0'], [1, '#f7d1c0']]);
      drawSoftCloud(ctx, x + w * 0.22, y + h * 0.72, h * 0.18, 'rgba(255,248,242,0.65)');
      drawSoftCloud(ctx, x + w * 0.76, y + h * 0.66, h * 0.22, 'rgba(255,248,242,0.6)');
      drawHills(ctx, x, y, w, h, 0.80, 0.07, 1.5, 0.8, '#e8b3a4');
      drawHills(ctx, x, y, w, h, 0.90, 0.04, 1.8, 2.2, '#d99a8b');
      drawLantern(ctx, x + w * 0.24, y + h * 0.14, h * 0.095, '#e8685c', 'rgba(255, 224, 152, 0.65)');
      drawLantern(ctx, x + w * 0.46, y + h * 0.04, h * 0.072, '#f08a64', 'rgba(255, 232, 168, 0.6)');
      drawLantern(ctx, x + w * 0.74, y + h * 0.18, h * 0.105, '#df5c56', 'rgba(255, 220, 146, 0.65)');
      for (var i = 0; i < 24; i++) {
        ctx.fillStyle = 'rgba(255, 240, 190, ' + (0.4 + rng() * 0.5) + ')';
        ctx.beginPath();
        ctx.arc(x + rng() * w, y + rng() * h * 0.82, h * (0.004 + rng() * 0.008), 0, Math.PI * 2);
        ctx.fill();
      }
    },

    // 03 桃花春风
    3: function (ctx, x, y, w, h) {
      var rng = makeRng(303);
      fillGrad(ctx, x, y, w, h, [[0, '#eaf4e6'], [0.45, '#f9eef0'], [1, '#e4efd8']]);
      ctx.fillStyle = 'rgba(255, 238, 196, 0.55)';
      ctx.beginPath();
      ctx.arc(x + w * 0.36, y + h * 0.32, h * 0.22, 0, Math.PI * 2);
      ctx.fill();
      drawHills(ctx, x, y, w, h, 0.70, 0.08, 1.6, 0.3, '#cfe0cf');
      drawRoofs(ctx, x, y, w, h, '#99a8a4', '#eef3ef');
      drawHills(ctx, x, y, w, h, 0.88, 0.05, 1.4, 2.0, '#c6dca8');
      // 左侧桃花枝
      ctx.strokeStyle = '#7b5852';
      ctx.lineCap = 'round';
      ctx.lineWidth = h * 0.016;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.02, y + h * 0.14);
      ctx.quadraticCurveTo(x + w * 0.18, y + h * 0.28, x + w * 0.38, y + h * 0.26);
      ctx.stroke();
      var blossoms = [[0.06,0.16,0.06],[0.15,0.26,0.068],[0.26,0.20,0.055],[0.10,0.38,0.052],[0.22,0.42,0.06],[0.08,0.56,0.048],[0.18,0.62,0.045],[0.35,0.26,0.044]];
      for (var i = 0; i < blossoms.length; i++) {
        drawBlossom(ctx, x + w * blossoms[i][0], y + h * blossoms[i][1], h * blossoms[i][2], i % 2 ? '#f49cb2' : '#e67895', '#fff2b6', rng() * 6);
      }
      // 绿叶
      var leaves = [[0.08,0.30,0.5],[0.22,0.17,-0.6],[0.16,0.52,0.9],[0.78,0.04,2.1],[0.82,0.06,1.4]];
      for (var l = 0; l < leaves.length; l++) {
        drawPetal(ctx, x + w * leaves[l][0], y + h * leaves[l][1], h * 0.052, h * 0.019, leaves[l][2], '#8eb55f');
      }
      for (var p = 0; p < 18; p++) {
        drawPetal(ctx, x + w * (0.25 + rng() * 0.72), y + h * (0.08 + rng() * 0.76), h * (0.014 + rng() * 0.01), h * (0.008 + rng() * 0.005), rng() * 6, p % 2 ? '#f7b2c4' : '#f28aa6');
      }
    },

    // 04 烟雨江南
    4: function (ctx, x, y, w, h) {
      var rng = makeRng(404);
      fillGrad(ctx, x, y, w, h, [[0, '#dce9ea'], [0.55, '#edf4f3'], [1, '#cfe0de']]);
      drawHills(ctx, x, y, w, h, 0.58, 0.11, 1.5, 0.2, '#c5d8d8');
      drawHills(ctx, x, y, w, h, 0.71, 0.08, 1.9, 1.5, '#a8c3c2');
      drawRoofs(ctx, x, y, w, h, '#788f91', '#e8efee');
      drawHills(ctx, x, y, w, h, 0.85, 0.04, 1.2, 0.9, '#8fb0ac');
      // 垂柳
      ctx.strokeStyle = 'rgba(116, 158, 112, 0.65)';
      ctx.lineWidth = h * 0.006;
      for (var i = 0; i < 6; i++) {
        var bx = x + w * (0.08 + i * 0.045);
        ctx.beginPath();
        ctx.moveTo(bx, y);
        ctx.quadraticCurveTo(bx + w * 0.02, y + h * 0.28, bx - w * 0.01, y + h * (0.42 + (i % 3) * 0.12));
        ctx.stroke();
        for (var k = 0; k < 5; k++) {
          var t = (k + 1) / 6;
          drawPetal(ctx, bx + w * 0.008, y + h * (0.42 + (i % 3) * 0.12) * t, h * 0.024, h * 0.008, 1.2, 'rgba(128, 174, 116, 0.78)');
        }
      }
      // 细雨
      ctx.strokeStyle = 'rgba(255,255,255,0.48)';
      ctx.lineWidth = Math.max(1, h * 0.003);
      for (var r = 0; r < 34; r++) {
        var rx = x + rng() * w;
        var ry = y + rng() * h;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - h * 0.018, ry + h * 0.08);
        ctx.stroke();
      }
    },

    // 05 初夏新绿
    5: function (ctx, x, y, w, h) {
      var rng = makeRng(505);
      fillGrad(ctx, x, y, w, h, [[0, '#c8e8f2'], [0.55, '#e8f5e9'], [1, '#cde5b5']]);
      drawSoftCloud(ctx, x + w * 0.28, y + h * 0.24, h * 0.11, 'rgba(255,255,255,0.82)');
      drawSoftCloud(ctx, x + w * 0.74, y + h * 0.18, h * 0.14, 'rgba(255,255,255,0.85)');
      drawHills(ctx, x, y, w, h, 0.66, 0.08, 1.3, 0.4, '#b8dc9e');
      drawHills(ctx, x, y, w, h, 0.78, 0.07, 1.6, 2.1, '#98ca7d');
      drawHills(ctx, x, y, w, h, 0.90, 0.05, 1.1, 0.8, '#7db464');
      for (var i = 0; i < 18; i++) {
        var fx = x + w * (0.06 + rng() * 0.88);
        var fy = y + h * (0.76 + rng() * 0.2);
        ctx.fillStyle = i % 3 === 0 ? '#fffbe6' : '#ffe38e';
        ctx.beginPath();
        ctx.arc(fx, fy, h * (0.008 + rng() * 0.007), 0, Math.PI * 2);
        ctx.fill();
      }
      for (var l = 0; l < 10; l++) {
        drawPetal(ctx, x + rng() * w, y + rng() * h * 0.65, h * 0.022, h * 0.011, rng() * 6, l % 2 ? '#8cc86c' : '#a8d884');
      }
    },

    // 06 荷风盛夏
    6: function (ctx, x, y, w, h) {
      fillGrad(ctx, x, y, w, h, [[0, '#d7eef0'], [0.35, '#a8d4d4'], [1, '#79b3b8']]);
      // 涟漪
      ctx.strokeStyle = 'rgba(255,255,255,0.34)';
      ctx.lineWidth = Math.max(1.5, h * 0.005);
      var ripples = [[0.28,0.68,0.18],[0.68,0.58,0.15],[0.52,0.82,0.22]];
      for (var r = 0; r < ripples.length; r++) {
        ctx.beginPath();
        ctx.ellipse(x + w * ripples[r][0], y + h * ripples[r][1], w * ripples[r][2], h * ripples[r][2] * 0.26, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // 荷叶
      var pads = [[0.24,0.72,0.16,'#6aa87e'],[0.54,0.80,0.19,'#5d9c72'],[0.78,0.62,0.15,'#75b389'],[0.40,0.56,0.12,'#82be94']];
      for (var i = 0; i < pads.length; i++) {
        var px = x + w * pads[i][0], py = y + h * pads[i][1], pr = w * pads[i][2];
        ctx.fillStyle = pads[i][3];
        ctx.beginPath();
        ctx.ellipse(px, py, pr, pr * 0.42, 0, 0.25, Math.PI * 2 - 0.15);
        ctx.lineTo(px, py);
        ctx.closePath();
        ctx.fill();
      }
      // 荷花
      var lotuses = [[0.28,0.62,0.068],[0.68,0.52,0.056]];
      for (var j = 0; j < lotuses.length; j++) {
        var lx = x + w * lotuses[j][0], ly = y + h * lotuses[j][1], lr = h * lotuses[j][2];
        for (var a = -2; a <= 2; a++) {
          drawPetal(ctx, lx + a * lr * 0.34, ly - Math.abs(a) * -lr * 0.08, lr * 0.36, lr * 0.72, a * 0.32, a % 2 === 0 ? '#f7b5c8' : '#f18fa9');
        }
        ctx.fillStyle = '#f8e08e';
        ctx.beginPath();
        ctx.ellipse(lx, ly + lr * 0.06, lr * 0.32, lr * 0.18, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },

    // 07 晴空流云
    7: function (ctx, x, y, w, h) {
      fillGrad(ctx, x, y, w, h, [[0, '#6bb2e5'], [0.58, '#b9e0f7'], [0.76, '#e2f3fc'], [0.76, '#65aed8'], [1, '#4b93c2']]);
      drawSoftCloud(ctx, x + w * 0.30, y + h * 0.46, h * 0.18, 'rgba(255,255,255,0.92)');
      drawSoftCloud(ctx, x + w * 0.68, y + h * 0.50, h * 0.22, 'rgba(255,255,255,0.95)');
      drawSoftCloud(ctx, x + w * 0.52, y + h * 0.30, h * 0.11, 'rgba(255,255,255,0.75)');
      // 海面波光
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (var i = 0; i < 14; i++) {
        var wy = y + h * (0.79 + (i % 5) * 0.04);
        var wx = x + w * (0.12 + ((i * 0.17) % 0.76));
        ctx.fillRect(wx, wy, w * (0.04 + (i % 3) * 0.025), h * 0.008);
      }
      // 小帆船
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.72, y + h * 0.66);
      ctx.lineTo(x + w * 0.72, y + h * 0.76);
      ctx.lineTo(x + w * 0.77, y + h * 0.76);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d97b54';
      ctx.fillRect(x + w * 0.695, y + h * 0.76, w * 0.075, h * 0.015);
    },

    // 08 仲夏星夜
    8: function (ctx, x, y, w, h) {
      var rng = makeRng(808);
      fillGrad(ctx, x, y, w, h, [[0, '#2a3964'], [0.55, '#46588c'], [1, '#6f7ca8']]);
      // 柔和星云光带
      ctx.save();
      ctx.translate(x + w * 0.5, y + h * 0.45);
      ctx.rotate(-0.28);
      var nebula = ctx.createRadialGradient(0, 0, h * 0.05, 0, 0, w * 0.55);
      nebula.addColorStop(0, 'rgba(205, 222, 255, 0.25)');
      nebula.addColorStop(1, 'rgba(205, 222, 255, 0)');
      ctx.fillStyle = nebula;
      ctx.fillRect(-w * 0.7, -h * 0.35, w * 1.4, h * 0.7);
      ctx.restore();
      // 弯月（真实新月路径，完美融合渐变星空背景）
      ctx.save();
      ctx.translate(x + w * 0.74, y + h * 0.25);
      ctx.rotate(-0.35);
      var mr = h * 0.11;
      var moonGlow = ctx.createRadialGradient(0, 0, mr * 0.3, 0, 0, mr * 2.1);
      moonGlow.addColorStop(0, 'rgba(255, 243, 196, 0.32)');
      moonGlow.addColorStop(1, 'rgba(255, 243, 196, 0)');
      ctx.fillStyle = moonGlow;
      ctx.beginPath();
      ctx.arc(0, 0, mr * 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.arc(0, 0, mr, -Math.PI * 0.42, Math.PI * 0.42, true);
      ctx.quadraticCurveTo(mr * 0.12, 0, Math.cos(-Math.PI * 0.42) * mr, Math.sin(-Math.PI * 0.42) * mr);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      for (var s = 0; s < 55; s++) {
        ctx.fillStyle = 'rgba(255, 250, 224, ' + (0.35 + rng() * 0.65) + ')';
        ctx.beginPath();
        ctx.arc(x + rng() * w, y + rng() * h * 0.78, h * (0.003 + rng() * 0.006), 0, Math.PI * 2);
        ctx.fill();
      }
      drawHills(ctx, x, y, w, h, 0.78, 0.08, 1.4, 0.6, '#283354');
      drawHills(ctx, x, y, w, h, 0.89, 0.05, 1.8, 2.0, '#1e2742');
      // 萤火虫
      for (var f = 0; f < 10; f++) {
        var fx = x + w * (0.1 + rng() * 0.8);
        var fy = y + h * (0.62 + rng() * 0.3);
        var g = ctx.createRadialGradient(fx, fy, 1, fx, fy, h * 0.032);
        g.addColorStop(0, 'rgba(255, 232, 130, 0.95)');
        g.addColorStop(1, 'rgba(255, 232, 130, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(fx, fy, h * 0.032, 0, Math.PI * 2);
        ctx.fill();
      }
    },

    // 09 秋月桂香
    9: function (ctx, x, y, w, h) {
      var rng = makeRng(909);
      fillGrad(ctx, x, y, w, h, [[0, '#f3d2a4'], [0.48, '#f9e6c4'], [1, '#e8be8c']]);
      var glow = ctx.createRadialGradient(x + w * 0.52, y + h * 0.42, h * 0.08, x + w * 0.52, y + h * 0.42, h * 0.36);
      glow.addColorStop(0, 'rgba(255, 252, 225, 0.92)');
      glow.addColorStop(1, 'rgba(255, 240, 190, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x + w * 0.52, y + h * 0.42, h * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff9df';
      ctx.beginPath();
      ctx.arc(x + w * 0.52, y + h * 0.42, h * 0.17, 0, Math.PI * 2);
      ctx.fill();
      drawSoftCloud(ctx, x + w * 0.32, y + h * 0.52, h * 0.11, 'rgba(255,244,224,0.68)');
      drawHills(ctx, x, y, w, h, 0.76, 0.08, 1.4, 0.4, '#c48f6e');
      drawHills(ctx, x, y, w, h, 0.88, 0.05, 1.7, 2.0, '#9f6d52');
      // 桂花点缀
      for (var i = 0; i < 28; i++) {
        ctx.fillStyle = i % 2 ? '#e9a838' : '#f4c55b';
        ctx.beginPath();
        ctx.arc(x + w * (0.04 + rng() * 0.92), y + h * (0.06 + rng() * 0.72), h * (0.008 + rng() * 0.008), 0, Math.PI * 2);
        ctx.fill();
      }
    },

    // 10 红叶满山
    10: function (ctx, x, y, w, h) {
      var rng = makeRng(1010);
      fillGrad(ctx, x, y, w, h, [[0, '#f4cbb0'], [0.5, '#fae2cc'], [1, '#e8b094']]);
      drawHills(ctx, x, y, w, h, 0.65, 0.10, 1.5, 0.2, '#e29874');
      drawHills(ctx, x, y, w, h, 0.78, 0.07, 1.9, 1.6, '#cf6f54');
      drawHills(ctx, x, y, w, h, 0.90, 0.05, 1.2, 0.9, '#a64d3b');
      var palette = ['#d84e3d', '#e87447', '#f0a24b', '#c63f38'];
      for (var i = 0; i < 16; i++) {
        drawMapleLeaf(
          ctx,
          x + w * (0.06 + rng() * 0.88),
          y + h * (0.10 + rng() * 0.72),
          h * (0.028 + rng() * 0.024),
          rng() * Math.PI * 2,
          palette[i % palette.length]
        );
      }
    },

    // 11 银杏初冬
    11: function (ctx, x, y, w, h) {
      var rng = makeRng(1111);
      fillGrad(ctx, x, y, w, h, [[0, '#efe9dc'], [0.52, '#f9f3e3'], [1, '#f0e0b2']]);
      drawHills(ctx, x, y, w, h, 0.78, 0.06, 1.3, 0.7, '#e2cb8d');
      drawHills(ctx, x, y, w, h, 0.90, 0.04, 1.7, 2.2, '#d1b060');
      var tones = ['#f0c64d', '#e6b235', '#f7d86e', '#dba12a'];
      for (var i = 0; i < 20; i++) {
        drawGinkgoLeaf(
          ctx,
          x + w * (0.06 + rng() * 0.88),
          y + h * (0.08 + rng() * 0.80),
          h * (0.032 + rng() * 0.026),
          (rng() - 0.5) * 2.2,
          tones[i % tones.length]
        );
      }
    },

    // 12 冬日松雪
    12: function (ctx, x, y, w, h) {
      var rng = makeRng(1212);
      fillGrad(ctx, x, y, w, h, [[0, '#c8d6e3'], [0.58, '#e3ebf2'], [1, '#f5f8fb']]);
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.beginPath();
      ctx.arc(x + w * 0.52, y + h * 0.30, h * 0.14, 0, Math.PI * 2);
      ctx.fill();
      drawHills(ctx, x, y, w, h, 0.74, 0.07, 1.4, 0.3, '#d7e2ec');
      drawHills(ctx, x, y, w, h, 0.86, 0.05, 1.8, 1.7, '#ecf2f7');
      drawPine(ctx, x + w * 0.18, y + h * 0.88, h * 0.42, '#597482', '#f7fbff');
      drawPine(ctx, x + w * 0.31, y + h * 0.90, h * 0.28, '#6c8795', '#f7fbff');
      drawPine(ctx, x + w * 0.82, y + h * 0.89, h * 0.46, '#4f6977', '#f7fbff');
      drawPine(ctx, x + w * 0.70, y + h * 0.91, h * 0.26, '#65808f', '#f7fbff');
      drawHills(ctx, x, y, w, h, 0.93, 0.03, 1.2, 0.5, '#ffffff');
      for (var s = 0; s < 48; s++) {
        ctx.fillStyle = 'rgba(255,255,255,' + (0.45 + rng() * 0.5) + ')';
        ctx.beginPath();
        ctx.arc(x + rng() * w, y + rng() * h, h * (0.004 + rng() * 0.01), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  NS.drawPlaceholder = function (ctx, month, x, y, w, h) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    var fn = Object.prototype.hasOwnProperty.call(SCENES, month) ? SCENES[month] : SCENES[3];
    fn(ctx, x, y, w, h);
    ctx.restore();
  };
})(window);
