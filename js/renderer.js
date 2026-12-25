/* 300 DPI A6 高清日历渲染器（支持竖版 1240×1748 上图下历 & 横版 1748×1240 左画右历） */
(function (global) {
  'use strict';

  var NS = global.Cal2027 = global.Cal2027 || {};

  var PORTRAIT_W = 1240;
  var PORTRAIT_H = 1748;

  function getCanvasSize(cfg) {
    if (cfg && cfg.orientation === 'landscape') {
      return { width: PORTRAIT_H, height: PORTRAIT_W };
    }
    return { width: PORTRAIT_W, height: PORTRAIT_H };
  }

  function getFontStacks(cfg) {
    var preset = null;
    for (var i = 0; i < NS.FONTS.length; i++) {
      if (NS.FONTS[i].id === cfg.fontId) {
        preset = NS.FONTS[i];
        break;
      }
    }
    if (!preset) preset = NS.FONTS[0];
    if (cfg.customFontFamily) {
      return {
        en: '"' + cfg.customFontFamily + '", ' + preset.en,
        zh: '"' + cfg.customFontFamily + '", ' + preset.zh
      };
    }
    return { en: preset.en, zh: preset.zh };
  }

  function hexToRgba(hex, alpha) {
    var h = (hex || '#d96b6b').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var num = parseInt(h, 16);
    if (isNaN(num)) return 'rgba(217,107,107,' + alpha + ')';
    var r = (num >> 16) & 255;
    var g = (num >> 8) & 255;
    var b = num & 255;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  function roundedRectPath(ctx, x, y, w, h, r) {
    var rad = Math.min(r || 0, w / 2, h / 2);
    ctx.beginPath();
    if (rad <= 0) {
      ctx.rect(x, y, w, h);
      return;
    }
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function formatTitle(month, cfg) {
    var yr = (cfg && cfg.year) || NS.YEAR || 2027;
    var en = NS.MONTH_NAMES_EN[month] || '';
    var mm = month < 10 ? '0' + month : String(month);
    if (cfg.titleFormat === 'year_month') {
      return yr + ' · ' + en + ' / ' + mm;
    }
    if (cfg.titleFormat === 'month_year') {
      return en + ' ' + yr;
    }
    return en + ' / ' + mm;
  }

  function computeLayout(month, cfg, imgRec) {
    var grid = NS.buildMonthGrid(month, cfg.weekStart, (cfg && cfg.year) || NS.YEAR || 2027);
    var rowCount = grid.rows.length;
    var isLandscape = cfg.orientation === 'landscape';
    var ratio = cfg.imageRatio || 'ref';

    if (isLandscape) {
      // 横版 A6（1748×1240）左画右历
      var width = PORTRAIT_H;
      var height = PORTRAIT_W;
      var slotX = 84, slotY = 100, slotW = 832, slotH = 1040; // 外框 4:5
      var imgBox;

      if (ratio === 'auto' && imgRec && imgRec.naturalWidth && imgRec.naturalHeight) {
        var r = imgRec.naturalWidth / imgRec.naturalHeight;
        var aw, ah;
        if (r >= slotW / slotH) {
          aw = slotW;
          ah = Math.max(460, Math.round(slotW / r));
        } else {
          ah = slotH;
          aw = Math.max(520, Math.round(slotH * r));
        }
        imgBox = {
          x: Math.round(slotX + (slotW - aw) / 2),
          y: Math.round(slotY + (slotH - ah) / 2),
          w: aw,
          h: ah
        };
      } else if (ratio === '1:1') {
        imgBox = { x: 90, y: 210, w: 820, h: 820 };
      } else if (ratio === '4:3') {
        imgBox = { x: 84, y: 308, w: 832, h: 624 };
      } else if (ratio === 'ref') {
        imgBox = { x: 84, y: 338, w: 832, h: 564 };
      } else {
        // '4:5' 或无图时的 'auto'
        imgBox = { x: slotX, y: slotY, w: slotW, h: slotH };
      }

      var lGridX = 978;
      var lGridW = 692;
      return {
        width: width,
        height: height,
        isLandscape: true,
        imgBox: imgBox,
        titleX: 994,
        titleY: 212,
        titleSize: cfg.titleFormat === 'year_month' ? 46 : 56,
        gridX: lGridX,
        gridW: lGridW,
        colW: lGridW / 7,
        headerY: 312,
        headerSize: 21,
        firstRowY: rowCount === 6 ? 414 : 434,
        rowPitch: rowCount === 6 ? 128 : 148,
        daySize: 36,
        subSizeBase: 20,
        subSize4: 18,
        subSize5: 16,
        subOffsetY: 36,
        ringRx: 28,
        ringRy: 24,
        dotDx: 22,
        dotDy: -17,
        cellHitH: rowCount === 6 ? 96 : 104,
        rowCount: rowCount,
        grid: grid
      };
    }

    // 竖版 A6（1240×1748）上图下历
    var pGridX = 154;
    var pGridW = 932;
    var pImgBox, pTitleY, pHeaderY, pFirstRowY, pRowPitch;

    if (ratio === 'auto' && imgRec && imgRec.naturalWidth && imgRec.naturalHeight) {
      var pr = imgRec.naturalWidth / imgRec.naturalHeight;
      if (pr >= 932 / 720) {
        var pw = 932;
        var ph = Math.max(480, Math.min(680, Math.round(932 / pr)));
        pImgBox = { x: 154, y: Math.round(108 + (690 - ph) / 2), w: pw, h: ph };
        pTitleY = 886;
        pHeaderY = 982;
        pFirstRowY = rowCount === 6 ? 1074 : 1092;
        pRowPitch = rowCount === 6 ? 112 : 120;
      } else {
        var ph2 = 720;
        var pw2 = Math.max(460, Math.min(932, Math.round(720 * pr)));
        pImgBox = { x: Math.round((PORTRAIT_W - pw2) / 2), y: 96, w: pw2, h: ph2 };
        pTitleY = 906;
        pHeaderY = 994;
        pFirstRowY = rowCount === 6 ? 1082 : 1100;
        pRowPitch = rowCount === 6 ? 107 : 116;
      }
    } else if (ratio === '4:5') {
      pImgBox = { x: 332, y: 96, w: 576, h: 720 };
      pTitleY = 906;
      pHeaderY = 994;
      pFirstRowY = rowCount === 6 ? 1082 : 1100;
      pRowPitch = rowCount === 6 ? 107 : 116;
    } else if (ratio === '4:3') {
      pImgBox = { x: 154, y: 108, w: 932, h: 699 };
      pTitleY = 898;
      pHeaderY = 988;
      pFirstRowY = rowCount === 6 ? 1076 : 1094;
      pRowPitch = rowCount === 6 ? 108 : 118;
    } else if (ratio === '1:1') {
      pImgBox = { x: 290, y: 122, w: 660, h: 660 };
      pTitleY = 876;
      pHeaderY = 978;
      pFirstRowY = rowCount === 6 ? 1070 : 1088;
      pRowPitch = rowCount === 6 ? 114 : 122;
    } else {
      // 'ref' 默认参考图比例（或无图时的 'auto'）
      pImgBox = { x: 154, y: 136, w: 932, h: 632 };
      pTitleY = 876;
      pHeaderY = 978;
      pFirstRowY = rowCount === 6 ? 1070 : 1088;
      pRowPitch = rowCount === 6 ? 114 : 122;
    }

    return {
      width: PORTRAIT_W,
      height: PORTRAIT_H,
      isLandscape: false,
      imgBox: pImgBox,
      titleX: 184,
      titleY: pTitleY,
      titleSize: cfg.titleFormat === 'year_month' ? 54 : 66,
      gridX: pGridX,
      gridW: pGridW,
      colW: pGridW / 7,
      headerY: pHeaderY,
      headerSize: 25,
      firstRowY: pFirstRowY,
      rowPitch: pRowPitch,
      daySize: 42,
      subSizeBase: 25,
      subSize4: 22,
      subSize5: 19,
      subOffsetY: 43,
      ringRx: 33,
      ringRy: 28,
      dotDx: 26,
      dotDy: -20,
      cellHitH: 102,
      rowCount: rowCount,
      grid: grid
    };
  }

  function findCustomEvent(cfg, dayObj) {
    return NS.findCustomEventForDay(cfg.events, dayObj);
  }

  function drawCropMarks(ctx, width, height, color) {
    var len = 28;
    var pad = 16;
    ctx.save();
    ctx.strokeStyle = color || 'rgba(120,120,120,0.45)';
    ctx.lineWidth = 1.6;
    var corners = [
      [pad, pad, 1, 1],
      [width - pad, pad, -1, 1],
      [pad, height - pad, 1, -1],
      [width - pad, height - pad, -1, -1]
    ];
    for (var i = 0; i < corners.length; i++) {
      var c = corners[i];
      ctx.beginPath();
      ctx.moveTo(c[0], c[1] + c[3] * len);
      ctx.lineTo(c[0], c[1]);
      ctx.lineTo(c[0] + c[2] * len, c[1]);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawUserImage(ctx, imgEl, imgRec, box, fitMode, paperBg) {
    var iw = imgEl.naturalWidth || imgEl.width;
    var ih = imgEl.naturalHeight || imgEl.height;
    if (!iw || !ih) return;

    var isContain = fitMode === 'contain';
    ctx.fillStyle = isContain ? (paperBg || '#ffffff') : '#f2f0ec';
    ctx.fillRect(box.x, box.y, box.w, box.h);

    var baseScale = isContain
      ? Math.min(box.w / iw, box.h / ih)
      : Math.max(box.w / iw, box.h / ih);
    var userScale = Math.max(1, Math.min(3.5, Number(imgRec.scale) || 1));
    var scale = baseScale * userScale;
    var drawW = iw * scale;
    var drawH = ih * scale;

    var maxShiftX = Math.max(0, (drawW - box.w) / 2);
    var maxShiftY = Math.max(0, (drawH - box.h) / 2);
    var ox = Math.max(-1, Math.min(1, Number(imgRec.offsetX) || 0)) * maxShiftX;
    var oy = Math.max(-1, Math.min(1, Number(imgRec.offsetY) || 0)) * maxShiftY;

    var dx = box.x + (box.w - drawW) / 2 + ox;
    var dy = box.y + (box.h - drawH) / 2 + oy;

    ctx.drawImage(imgEl, dx, dy, drawW, drawH);
  }

  function drawHandDrawnRing(ctx, cx, cy, rx, ry, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = rx < 30 ? 2.8 : 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    var steps = 42;
    for (var i = 0; i <= steps; i++) {
      var a = -Math.PI * 0.65 + (i / steps) * (Math.PI * 2.12);
      var wobble = 1 + Math.sin(a * 3.1 + 0.5) * 0.045 + Math.cos(a * 2.2) * 0.028;
      var px = cx + Math.cos(a) * rx * wobble;
      var py = cy + Math.sin(a) * ry * wobble;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawTrackedText(ctx, text, cx, y, tracking) {
    if (!text) return;
    var chars = Array.from(String(text));
    var widths = [];
    var total = 0;
    for (var i = 0; i < chars.length; i++) {
      var cw = ctx.measureText(chars[i]).width;
      widths.push(cw);
      total += cw;
      if (i < chars.length - 1) total += tracking;
    }
    var x = cx - total / 2;
    ctx.save();
    ctx.textAlign = 'left';
    for (var j = 0; j < chars.length; j++) {
      ctx.fillText(chars[j], x, y);
      x += widths[j] + tracking;
    }
    ctx.restore();
  }

  function drawSparkle(ctx, cx, cy, r, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx + r * 0.14, cy - r * 0.14, cx + r, cy);
    ctx.quadraticCurveTo(cx + r * 0.14, cy + r * 0.14, cx, cy + r);
    ctx.quadraticCurveTo(cx - r * 0.14, cy + r * 0.14, cx - r, cy);
    ctx.quadraticCurveTo(cx - r * 0.14, cy - r * 0.14, cx, cy - r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function computeCoverLayout(cfg, imgRec) {
    var sz = getCanvasSize(cfg);
    var isLandscape = cfg.orientation === 'landscape';
    var isFullBleed = cfg.coverLayout === 'fullbleed';
    var ratio = cfg.imageRatio || '4:5';

    if (isFullBleed) {
      return {
        width: sz.width,
        height: sz.height,
        isLandscape: isLandscape,
        isFullBleed: true,
        imgBox: { x: 0, y: 0, w: sz.width, h: sz.height },
        zone: isLandscape
          ? { x: 880, y: 120, w: 790, h: 1000, cx: 1275, cy: 650 }
          : { x: 154, y: 860, w: 932, h: 760, cx: 620, cy: 1250 }
      };
    }

    if (isLandscape) {
      var slotX = 84, slotY = 100, slotW = 832, slotH = 1040;
      var imgBox;
      if (ratio === 'auto' && imgRec && imgRec.naturalWidth && imgRec.naturalHeight) {
        var r = imgRec.naturalWidth / imgRec.naturalHeight;
        var aw, ah;
        if (r >= slotW / slotH) {
          aw = slotW;
          ah = Math.max(460, Math.round(slotW / r));
        } else {
          ah = slotH;
          aw = Math.max(520, Math.round(slotH * r));
        }
        imgBox = {
          x: Math.round(slotX + (slotW - aw) / 2),
          y: Math.round(slotY + (slotH - ah) / 2),
          w: aw,
          h: ah
        };
      } else if (ratio === '1:1') {
        imgBox = { x: 90, y: 210, w: 820, h: 820 };
      } else if (ratio === '4:3') {
        imgBox = { x: 84, y: 308, w: 832, h: 624 };
      } else if (ratio === 'ref') {
        imgBox = { x: 84, y: 338, w: 832, h: 564 };
      } else {
        imgBox = { x: slotX, y: slotY, w: slotW, h: slotH };
      }
      return {
        width: sz.width,
        height: sz.height,
        isLandscape: true,
        isFullBleed: false,
        imgBox: imgBox,
        zone: { x: 960, y: 100, w: 710, h: 1040, cx: 1315, cy: 620 }
      };
    }

    // 竖版封面（上画下字）
    var pImgBox;
    if (ratio === 'auto' && imgRec && imgRec.naturalWidth && imgRec.naturalHeight) {
      var pr = imgRec.naturalWidth / imgRec.naturalHeight;
      if (pr >= 932 / 800) {
        var pw = 932;
        var ph = Math.max(480, Math.min(760, Math.round(932 / pr)));
        pImgBox = { x: 154, y: Math.round(120 + (780 - ph) / 2), w: pw, h: ph };
      } else {
        var ph2 = 800;
        var pw2 = Math.max(500, Math.min(932, Math.round(800 * pr)));
        pImgBox = { x: Math.round((sz.width - pw2) / 2), y: 108, w: pw2, h: ph2 };
      }
    } else if (ratio === '1:1') {
      pImgBox = { x: 260, y: 120, w: 720, h: 720 };
    } else if (ratio === '4:3') {
      pImgBox = { x: 154, y: 132, w: 932, h: 699 };
    } else if (ratio === 'ref') {
      pImgBox = { x: 154, y: 148, w: 932, h: 632 };
    } else {
      pImgBox = { x: 300, y: 108, w: 640, h: 800 };
    }
    return {
      width: sz.width,
      height: sz.height,
      isLandscape: false,
      isFullBleed: false,
      imgBox: pImgBox,
      zone: { x: 154, y: 970, w: 932, h: 660, cx: 620, cy: 1300 }
    };
  }

  function adjustHex(hex, amt) {
    var h = (hex || '#c89b3c').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var num = parseInt(h, 16);
    if (isNaN(num)) return hex;
    var r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amt));
    var g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amt));
    var b = Math.max(0, Math.min(255, (num & 255) + amt));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function drawCoverTypography(ctx, cfg, layout) {
    var z = layout.zone;
    var isFB = layout.isFullBleed;
    var style = cfg.coverArtStyle || 'editorial_serif';
    var defaultYr = String((cfg && cfg.year) || NS.YEAR || 2027);
    var yearText = (cfg.coverYearText || defaultYr).trim() || defaultYr;
    var subtitle = (cfg.coverSubtitle || '').trim();
    var colophon = (cfg.coverColophon || '').trim();

    var ink = isFB ? '#fdfaf2' : (cfg.textColor || '#1f1f1f');
    var accent = cfg.coverAccentColor || (isFB ? '#f2d27a' : (cfg.weekendColor || '#4a7ba7'));
    var mutedInk = isFB ? 'rgba(253,250,242,0.84)' : hexToRgba(ink, 0.72);
    var subFont = '"Cormorant Garamond", "LXGW WenKai Screen", "LXGW WenKai", "STKaiti", "Noto Serif SC", serif';
    var eyebrowFont = '"Cormorant Garamond", "Georgia", serif';

    var cx = z.cx;
    var cy = z.cy;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (style === 'stacked_poster') {
      var chars = Array.from(yearText);
      var posterFont = '"Abril Fatface", "Playfair Display", "Georgia", serif';
      if (chars.length === 4) {
        var topTwo = chars.slice(0, 2).join('');
        var botTwo = chars.slice(2, 4).join('');
        var bigSize = layout.isLandscape ? 236 : 210;
        var topY = cy - (layout.isLandscape ? 148 : 126);
        var botY = cy + (layout.isLandscape ? 62 : 52);

        ctx.font = '700 ' + bigSize + 'px ' + posterFont;
        // 错位描边层
        ctx.save();
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = hexToRgba(accent, isFB ? 0.65 : 0.45);
        ctx.strokeText(topTwo, cx + 8, topY + 8);
        ctx.strokeText(botTwo, cx + 8, botY + 8);
        ctx.restore();

        // 主体实色层
        ctx.fillStyle = ink;
        ctx.fillText(topTwo, cx, topY);
        ctx.fillText(botTwo, cx, botY);

        // 细长色条与副标题
        var barY = botY + (layout.isLandscape ? 132 : 118);
        ctx.fillStyle = accent;
        ctx.fillRect(cx - 42, barY, 84, 3.5);
        if (subtitle) {
          ctx.fillStyle = isFB ? 'rgba(253,250,242,0.92)' : ink;
          ctx.font = '600 30px ' + subFont;
          drawTrackedText(ctx, subtitle, cx, barY + 54, 4);
        }
        if (colophon) {
          ctx.fillStyle = mutedInk;
          ctx.font = '600 24px ' + eyebrowFont;
          drawTrackedText(ctx, colophon, cx, z.y + z.h - (layout.isLandscape ? 58 : 36), 6);
        }
      } else {
        ctx.font = '700 156px ' + posterFont;
        ctx.strokeStyle = hexToRgba(accent, 0.5);
        ctx.lineWidth = 2.4;
        ctx.strokeText(yearText, cx + 7, cy - 28 + 7);
        ctx.fillStyle = ink;
        ctx.fillText(yearText, cx, cy - 28);
        if (subtitle) {
          ctx.fillStyle = isFB ? 'rgba(253,250,242,0.92)' : ink;
          ctx.font = '500 28px ' + subFont;
          drawTrackedText(ctx, subtitle, cx, cy + 92, 4);
        }
        if (colophon) {
          ctx.fillStyle = mutedInk;
          ctx.font = '500 19px ' + eyebrowFont;
          drawTrackedText(ctx, colophon, cx, z.y + z.h - 44, 6);
        }
      }
    } else if (style === 'deco_gold') {
      // 星夜金箔 Art-Deco 双线框 + 金属渐变字
      var frameW = Math.min(z.w - 90, layout.isLandscape ? 540 : 660);
      var frameH = layout.isLandscape ? 430 : 370;
      var fx = cx - frameW / 2;
      var fy = cy - frameH / 2 - (layout.isLandscape ? 16 : 8);

      var goldGrad = ctx.createLinearGradient(cx - 210, cy - 90, cx + 210, cy + 90);
      if (cfg.coverAccentColor) {
        goldGrad.addColorStop(0, adjustHex(cfg.coverAccentColor, -32));
        goldGrad.addColorStop(0.35, adjustHex(cfg.coverAccentColor, 58));
        goldGrad.addColorStop(0.68, cfg.coverAccentColor);
        goldGrad.addColorStop(1, adjustHex(cfg.coverAccentColor, -42));
      } else {
        goldGrad.addColorStop(0, '#aa7e28');
        goldGrad.addColorStop(0.32, '#f5dfa0');
        goldGrad.addColorStop(0.55, '#d9ab4e');
        goldGrad.addColorStop(0.82, '#f1d484');
        goldGrad.addColorStop(1, '#966b1e');
      }

      // 装饰四角双线括号
      var cornerColor = cfg.coverAccentColor ? hexToRgba(cfg.coverAccentColor, 0.72) : 'rgba(204,160,72,0.78)';
      ctx.strokeStyle = cornerColor;
      ctx.lineWidth = 2;
      var arm = 48;
      var cs = [
        [fx, fy, 1, 1], [fx + frameW, fy, -1, 1],
        [fx, fy + frameH, 1, -1], [fx + frameW, fy + frameH, -1, -1]
      ];
      for (var i = 0; i < cs.length; i++) {
        var c = cs[i];
        ctx.beginPath();
        ctx.moveTo(c[0], c[1] + c[3] * arm);
        ctx.lineTo(c[0], c[1]);
        ctx.lineTo(c[0] + c[2] * arm, c[1]);
        ctx.stroke();
      }

      // 顶标
      ctx.fillStyle = isFB ? 'rgba(253,250,242,0.88)' : hexToRgba(ink, 0.72);
      ctx.font = '600 25px ' + eyebrowFont;
      drawTrackedText(ctx, 'CALENDAR', cx, fy + 64, 11);

      // 主年份金箔艺术字
      var decoSize = layout.isLandscape ? 148 : 144;
      ctx.font = '700 ' + decoSize + 'px "Cinzel Decorative", "Playfair Display", "Georgia", serif';
      ctx.save();
      ctx.shadowColor = isFB ? 'rgba(0,0,0,0.45)' : 'rgba(130,92,28,0.2)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 5;
      ctx.fillStyle = goldGrad;
      ctx.fillText(yearText, cx, cy - (layout.isLandscape ? 16 : 6));
      ctx.restore();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = isFB ? 'rgba(255,244,206,0.55)' : 'rgba(145,104,32,0.45)';
      ctx.strokeText(yearText, cx, cy - (layout.isLandscape ? 16 : 6));

      // 星光点缀
      drawSparkle(ctx, fx + 78, cy - 116, 13, '#e8c468');
      drawSparkle(ctx, fx + frameW - 72, cy - 92, 9, '#e8c468');
      drawSparkle(ctx, fx + frameW - 96, cy + 78, 12, '#e8c468');

      // 副标题
      if (subtitle) {
        ctx.fillStyle = isFB ? '#fdfaf2' : ink;
        ctx.font = '600 30px ' + subFont;
        drawTrackedText(ctx, subtitle, cx, fy + frameH - 68, 4);
      }
      if (colophon) {
        ctx.fillStyle = mutedInk;
        ctx.font = '600 24px ' + eyebrowFont;
        drawTrackedText(ctx, colophon, cx, z.y + z.h - (layout.isLandscape ? 58 : 38), 6);
      }
    } else if (style === 'hand_brush') {
      // 手写星尘（倾斜灵动笔触 + 曲线飞白下划线）
      ctx.fillStyle = mutedInk;
      ctx.font = '600 24px ' + eyebrowFont;
      drawTrackedText(ctx, 'A  YEAR  OF  STARRY  DAYS', cx, cy - (layout.isLandscape ? 164 : 148), 4.5);

      ctx.save();
      ctx.translate(cx, cy - (layout.isLandscape ? 26 : 16));
      ctx.rotate(-0.055);
      var brushSize = layout.isLandscape ? 228 : 210;
      ctx.font = '700 ' + brushSize + 'px "Caveat", "Patrick Hand", "Segoe Script", cursive';
      // 柔和投影层次
      ctx.fillStyle = hexToRgba(accent, isFB ? 0.42 : 0.22);
      ctx.fillText(yearText, 7, 8);
      ctx.fillStyle = ink;
      ctx.fillText(yearText, 0, 0);

      // 手绘笔锋弧线
      ctx.strokeStyle = accent;
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-195, 86);
      ctx.quadraticCurveTo(0, 56, 200, 74);
      ctx.stroke();

      drawSparkle(ctx, -206, -54, 15, accent);
      drawSparkle(ctx, 212, -32, 11, accent);
      ctx.restore();

      if (subtitle) {
        ctx.fillStyle = isFB ? '#fdfaf2' : ink;
        ctx.font = '400 30px "LXGW WenKai Screen", "LXGW WenKai", "Patrick Hand", "STKaiti", serif';
        drawTrackedText(ctx, subtitle, cx, cy + (layout.isLandscape ? 132 : 118), 3);
      }
      if (colophon) {
        ctx.fillStyle = mutedInk;
        ctx.font = '600 24px ' + eyebrowFont;
        drawTrackedText(ctx, colophon, cx, z.y + z.h - (layout.isLandscape ? 58 : 38), 6);
      }
    } else {
      // 'editorial_serif' 画展典雅（默认）
      var edSize = layout.isLandscape ? 182 : 172;
      ctx.fillStyle = mutedInk;
      ctx.font = '600 25px ' + eyebrowFont;
      drawTrackedText(ctx, 'CALENDAR', cx, cy - (layout.isLandscape ? 148 : 138), 12);

      ctx.font = '700 ' + edSize + 'px "Playfair Display", "Cormorant Garamond", "Georgia", serif';
      ctx.fillStyle = hexToRgba(accent, isFB ? 0.35 : 0.18);
      ctx.fillText(yearText, cx + 4, cy - (layout.isLandscape ? 18 : 10) + 4);
      ctx.fillStyle = ink;
      ctx.fillText(yearText, cx, cy - (layout.isLandscape ? 18 : 10));

      // 细分割线 + 中央星芒
      var lineY = cy + (layout.isLandscape ? 92 : 88);
      ctx.strokeStyle = hexToRgba(accent, isFB ? 0.72 : 0.45);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx - 132, lineY);
      ctx.lineTo(cx - 22, lineY);
      ctx.moveTo(cx + 22, lineY);
      ctx.lineTo(cx + 132, lineY);
      ctx.stroke();
      drawSparkle(ctx, cx, lineY, 10, accent);

      if (subtitle) {
        ctx.fillStyle = isFB ? 'rgba(253,250,242,0.92)' : ink;
        ctx.font = '600 30px ' + subFont;
        drawTrackedText(ctx, subtitle, cx, lineY + 58, 4.5);
      }
      if (colophon) {
        ctx.fillStyle = mutedInk;
        ctx.font = '600 24px ' + eyebrowFont;
        drawTrackedText(ctx, colophon, cx, z.y + z.h - (layout.isLandscape ? 58 : 38), 7);
      }
    }

    ctx.restore();
  }

  function renderCover(canvas, cfg, imgRec, imgEl, renderOpts) {
    renderOpts = renderOpts || {};
    var layout = computeCoverLayout(cfg, imgRec || null);
    if (canvas.width !== layout.width) canvas.width = layout.width;
    if (canvas.height !== layout.height) canvas.height = layout.height;

    var ctx = canvas.getContext('2d');
    var paperBg = cfg.paperBg || '#ffffff';

    ctx.save();
    ctx.fillStyle = paperBg;
    ctx.fillRect(0, 0, layout.width, layout.height);

    // 封面配图
    var box = layout.imgBox;
    ctx.save();
    var rad = layout.isFullBleed ? 0 : (Number(cfg.imageRadius) || 0);
    roundedRectPath(ctx, box.x, box.y, box.w, box.h, rad);
    ctx.clip();
    if (imgEl && imgRec) {
      var fit = layout.isFullBleed ? 'cover' : (cfg.imageFit || 'cover');
      drawUserImage(ctx, imgEl, imgRec, box, fit, paperBg);
    } else {
      NS.drawPlaceholder(ctx, 0, box.x, box.y, box.w, box.h);
    }
    ctx.restore();

    // 满版海报模式叠加柔和渐变暗幕，保证 2027 艺术字高对比度
    if (layout.isFullBleed) {
      var grad = layout.isLandscape
        ? ctx.createLinearGradient(layout.width * 0.32, 0, layout.width, 0)
        : ctx.createLinearGradient(0, layout.height * 0.42, 0, layout.height);
      grad.addColorStop(0, 'rgba(14, 20, 42, 0)');
      grad.addColorStop(0.55, 'rgba(14, 20, 42, 0.48)');
      grad.addColorStop(1, 'rgba(14, 20, 42, 0.72)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, layout.width, layout.height);
    }

    // 2027 艺术字排版
    drawCoverTypography(ctx, cfg, layout);

    if (cfg.showCropMarks) {
      drawCropMarks(ctx, layout.width, layout.height, renderOpts.isExport ? 'rgba(90,90,90,0.55)' : 'rgba(120,120,120,0.35)');
    }
    ctx.restore();
  }

  NS.Renderer = {
    WIDTH: PORTRAIT_W,
    HEIGHT: PORTRAIT_H,
    getCanvasSize: getCanvasSize,

    getLayoutMetrics: function (month, cfg, imgRec) {
      if (Number(month) === 0) {
        var cLayout = computeCoverLayout(cfg, imgRec || null);
        return {
          width: cLayout.width,
          height: cLayout.height,
          imgBox: {
            x: cLayout.imgBox.x / cLayout.width,
            y: cLayout.imgBox.y / cLayout.height,
            w: cLayout.imgBox.w / cLayout.width,
            h: cLayout.imgBox.h / cLayout.height
          },
          cells: []
        };
      }
      var layout = computeLayout(month, cfg, imgRec || null);
      var cells = [];
      for (var r = 0; r < layout.grid.rows.length; r++) {
        var row = layout.grid.rows[r];
        var cy = layout.firstRowY + r * layout.rowPitch;
        for (var c = 0; c < 7; c++) {
          var cell = row[c];
          if (!cell) continue;
          cells.push({
            dayObj: cell,
            x: (layout.gridX + c * layout.colW) / layout.width,
            y: (cy - layout.cellHitH * 0.48) / layout.height,
            w: layout.colW / layout.width,
            h: layout.cellHitH / layout.height
          });
        }
      }
      return {
        width: layout.width,
        height: layout.height,
        imgBox: {
          x: layout.imgBox.x / layout.width,
          y: layout.imgBox.y / layout.height,
          w: layout.imgBox.w / layout.width,
          h: layout.imgBox.h / layout.height
        },
        cells: cells
      };
    },

    renderMonth: function (canvas, month, cfg, imgRec, imgEl, renderOpts) {
      if (Number(month) === 0) {
        renderCover(canvas, cfg, imgRec, imgEl, renderOpts);
        return;
      }
      renderOpts = renderOpts || {};
      var layout = computeLayout(month, cfg, imgRec || null);
      if (canvas.width !== layout.width) canvas.width = layout.width;
      if (canvas.height !== layout.height) canvas.height = layout.height;

      var ctx = canvas.getContext('2d');
      var fonts = getFontStacks(cfg);
      var paperBg = cfg.paperBg || '#ffffff';
      var textColor = cfg.textColor || '#1f1f1f';
      var weekendColor = cfg.weekendColor || '#4a7ba7';
      var defaultEventColor = cfg.eventColor || '#d96b6b';

      // 1. 纸张底色
      ctx.save();
      ctx.fillStyle = paperBg;
      ctx.fillRect(0, 0, layout.width, layout.height);

      // 2. 配图区
      var box = layout.imgBox;
      ctx.save();
      roundedRectPath(ctx, box.x, box.y, box.w, box.h, Number(cfg.imageRadius) || 0);
      ctx.clip();
      if (imgEl && imgRec) {
        drawUserImage(ctx, imgEl, imgRec, box, cfg.imageFit || 'cover', paperBg);
      } else {
        NS.drawPlaceholder(ctx, month, box.x, box.y, box.w, box.h);
      }
      ctx.restore();

      // 3. 月份标题（如 March / 03）
      var titleText = formatTitle(month, cfg);
      ctx.fillStyle = textColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.font = '500 ' + layout.titleSize + 'px ' + fonts.en;
      ctx.fillText(titleText, layout.titleX, layout.titleY);

      // 4. 星期表头（MON..SUN）
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '500 ' + layout.headerSize + 'px ' + fonts.en;
      var headers = layout.grid.headers;
      for (var h = 0; h < 7; h++) {
        var hLabel = headers[h];
        var isWknd = (hLabel === 'SAT' || hLabel === 'SUN');
        ctx.fillStyle = isWknd ? weekendColor : textColor;
        var hx = layout.gridX + (h + 0.5) * layout.colW;
        ctx.fillText(hLabel, hx, layout.headerY);
      }

      // 5. 日期与农历/节气/节日/自定义纪念日
      var eventStyle = cfg.eventStyle || 'ring';
      for (var r = 0; r < layout.grid.rows.length; r++) {
        var row = layout.grid.rows[r];
        var baseY = layout.firstRowY + r * layout.rowPitch;
        for (var c = 0; c < 7; c++) {
          var dayObj = row[c];
          if (!dayObj) continue;

          var cx = layout.gridX + (c + 0.5) * layout.colW;
          var isWeekend = (dayObj.dow === 0 || dayObj.dow === 6);
          var customEvent = findCustomEvent(cfg, dayObj);
          var sub = NS.resolveDaySubLabel(dayObj, cfg, customEvent);
          var baseColor = isWeekend ? weekendColor : textColor;
          var evColor = (customEvent && customEvent.color) ? customEvent.color : defaultEventColor;

          if (customEvent) {
            if (eventStyle === 'ring') {
              drawHandDrawnRing(ctx, cx, baseY - 1, layout.ringRx, layout.ringRy, hexToRgba(evColor, 0.8));
            } else if (eventStyle === 'dot') {
              ctx.fillStyle = evColor;
              ctx.beginPath();
              ctx.arc(cx + layout.dotDx, baseY + layout.dotDy, layout.isLandscape ? 5.5 : 6.5, 0, Math.PI * 2);
              ctx.fill();
            } else if (eventStyle === 'pill') {
              var pillFontSize = sub.text.length >= 4 ? layout.subSize4 : layout.subSizeBase;
              ctx.font = '400 ' + pillFontSize + 'px ' + fonts.zh;
              var tw = Math.min(layout.colW - 6, ctx.measureText(sub.text).width + (layout.isLandscape ? 16 : 20));
              var pillH = layout.isLandscape ? 26 : 32;
              roundedRectPath(ctx, cx - tw / 2, baseY + layout.subOffsetY - pillH / 2, tw, pillH, pillH / 2);
              ctx.fillStyle = hexToRgba(evColor, 0.16);
              ctx.fill();
            }
          }

          // 公历日期数字
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = '500 ' + layout.daySize + 'px ' + fonts.en;
          ctx.fillStyle = (customEvent && eventStyle === 'dot') ? evColor : baseColor;
          ctx.fillText(String(dayObj.day), cx, baseY);

          // 副文案
          var subText = sub.text;
          var subSize = layout.subSizeBase;
          if (subText.length === 4) subSize = layout.subSize4;
          else if (subText.length >= 5) {
            subText = subText.slice(0, 5);
            subSize = layout.subSize5;
          }
          ctx.font = '400 ' + subSize + 'px ' + fonts.zh;
          ctx.fillStyle = customEvent ? evColor : baseColor;
          ctx.fillText(subText, cx, baseY + layout.subOffsetY);
        }
      }

      // 6. 可选 A6 裁切角标
      if (cfg.showCropMarks) {
        drawCropMarks(ctx, layout.width, layout.height, renderOpts.isExport ? 'rgba(90,90,90,0.55)' : 'rgba(120,120,120,0.35)');
      }

      ctx.restore();
    }
  };
})(window);
