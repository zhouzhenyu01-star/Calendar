/* 零依赖离线导出器：单月 PNG / 12个月 PNG ZIP（CRC32 无损打包）/ A6 单页 PDF / A4 四拼裁剪 PDF */
(function (global) {
  'use strict';

  var NS = global.Cal2027 = global.Cal2027 || {};

  // === 工具函数 ===
  function dataUrlToUint8Array(dataUrl) {
    var parts = dataUrl.split(',');
    var bin = atob(parts[1]);
    var len = bin.length;
    var out = new Uint8Array(len);
    for (var i = 0; i < len; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function asciiBytes(str) {
    var out = new Uint8Array(str.length);
    for (var i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
    return out;
  }

  function utf8Bytes(str) {
    if (global.TextEncoder) {
      return new TextEncoder().encode(str);
    }
    return asciiBytes(unescape(encodeURIComponent(str)));
  }

  function concatUint8(chunks) {
    var total = 0;
    for (var i = 0; i < chunks.length; i++) total += chunks[i].length;
    var out = new Uint8Array(total);
    var offset = 0;
    for (var j = 0; j < chunks.length; j++) {
      out.set(chunks[j], offset);
      offset += chunks[j].length;
    }
    return out;
  }

  function triggerDownload(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2500);
  }

  function canvasToBlobBytes(canvas, mime, quality) {
    return new Promise(function (resolve, reject) {
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) {
          if (!blob) {
            resolve(dataUrlToUint8Array(canvas.toDataURL(mime, quality)));
            return;
          }
          var fr = new FileReader();
          fr.onload = function () { resolve(new Uint8Array(fr.result)); };
          fr.onerror = reject;
          fr.readAsArrayBuffer(blob);
        }, mime, quality);
      } else {
        resolve(dataUrlToUint8Array(canvas.toDataURL(mime, quality)));
      }
    });
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function getExportMonthSequence(cfg) {
    var seq = [];
    if (cfg && cfg.includeCoverInExport !== false) seq.push(0);
    for (var m = 1; m <= 12; m++) seq.push(m);
    return seq;
  }

  function getExportLabel(month) {
    return month === 0 ? '封面' : pad2(month) + ' 月';
  }

  function getPngFilename(month, cfg) {
    var yr = (cfg && cfg.year) || NS.YEAR || 2027;
    var isLandscape = cfg && cfg.orientation === 'landscape';
    if (month === 0) {
      return isLandscape ? (yr + '-00-A6横版封面.png') : (yr + '-00-A6封面.png');
    }
    return isLandscape
      ? yr + '-' + pad2(month) + '-A6横版月历.png'
      : yr + '-' + pad2(month) + '-A6月历.png';
  }

  function renderMonthCanvas(month, cfg, imgMap, imgElMap) {
    var canvas = document.createElement('canvas');
    var rec = imgMap && imgMap[month] ? imgMap[month] : null;
    var imgEl = imgElMap && imgElMap[month] ? imgElMap[month] : null;
    NS.Renderer.renderMonth(canvas, month, cfg, rec, imgEl, { isExport: true });
    return canvas;
  }

  function nextTick() {
    return new Promise(function (r) { setTimeout(r, 12); });
  }

  // === 纯 JS ZIP 打包器（STORE 方法 0，PNG 本身已压缩，速度极快且零损耗） ===
  var CRC_TABLE = (function () {
    var table = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[n] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    var crc = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function writeU16(view, off, val) { view.setUint16(off, val & 0xffff, true); }
  function writeU32(view, off, val) { view.setUint32(off, val >>> 0, true); }

  function buildZipBlob(files) {
    var localParts = [];
    var centralParts = [];
    var offset = 0;
    var now = new Date();
    var dosTime = ((now.getHours() & 0x1f) << 11) | ((now.getMinutes() & 0x3f) << 5) | ((now.getSeconds() >> 1) & 0x1f);
    var dosDate = (((now.getFullYear() - 1980) & 0x7f) << 9) | (((now.getMonth() + 1) & 0x0f) << 5) | (now.getDate() & 0x1f);

    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      var nameBytes = utf8Bytes(f.name);
      var data = f.data;
      var crc = crc32(data);

      var lh = new Uint8Array(30);
      var lv = new DataView(lh.buffer);
      writeU32(lv, 0, 0x04034b50);
      writeU16(lv, 4, 20);
      writeU16(lv, 6, 0x0800); // UTF-8 filename
      writeU16(lv, 8, 0);      // STORE
      writeU16(lv, 10, dosTime);
      writeU16(lv, 12, dosDate);
      writeU32(lv, 14, crc);
      writeU32(lv, 18, data.length);
      writeU32(lv, 22, data.length);
      writeU16(lv, 26, nameBytes.length);
      writeU16(lv, 28, 0);

      localParts.push(lh, nameBytes, data);

      var ch = new Uint8Array(46);
      var cv = new DataView(ch.buffer);
      writeU32(cv, 0, 0x02014b50);
      writeU16(cv, 4, 20);
      writeU16(cv, 6, 20);
      writeU16(cv, 8, 0x0800);
      writeU16(cv, 10, 0);
      writeU16(cv, 12, dosTime);
      writeU16(cv, 14, dosDate);
      writeU32(cv, 16, crc);
      writeU32(cv, 20, data.length);
      writeU32(cv, 24, data.length);
      writeU16(cv, 28, nameBytes.length);
      writeU16(cv, 30, 0);
      writeU16(cv, 32, 0);
      writeU16(cv, 34, 0);
      writeU16(cv, 36, 0);
      writeU32(cv, 38, 0);
      writeU32(cv, 42, offset);

      centralParts.push(ch, nameBytes);
      offset += lh.length + nameBytes.length + data.length;
    }

    var cdSize = 0;
    for (var j = 0; j < centralParts.length; j++) cdSize += centralParts[j].length;

    var eocd = new Uint8Array(22);
    var ev = new DataView(eocd.buffer);
    writeU32(ev, 0, 0x06054b50);
    writeU16(ev, 4, 0);
    writeU16(ev, 6, 0);
    writeU16(ev, 8, files.length);
    writeU16(ev, 10, files.length);
    writeU32(ev, 12, cdSize);
    writeU32(ev, 16, offset);
    writeU16(ev, 20, 0);

    var all = localParts.concat(centralParts, [eocd]);
    return new Blob(all, { type: 'application/zip' });
  }

  // === 纯 JS PDF 1.4 生成器（直接嵌入 DCTDecode JPEG，无损尺寸且极速） ===
  function buildPdfBytes(pagesSpec, imagesSpec) {
    // obj 1: Catalog, obj 2: Pages
    var objs = [];
    var addObj = function (parts) {
      objs.push(concatUint8(parts));
      return objs.length;
    };
    objs.push(null); // placeholder 1
    objs.push(null); // placeholder 2

    var imgObjIds = [];
    for (var i = 0; i < imagesSpec.length; i++) {
      var im = imagesSpec[i];
      var header = '<< /Type /XObject /Subtype /Image /Width ' + im.width +
        ' /Height ' + im.height +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + im.bytes.length +
        ' >>\nstream\n';
      var id = addObj([asciiBytes(header), im.bytes, asciiBytes('\nendstream')]);
      imgObjIds.push(id);
    }

    var pageObjIds = [];
    for (var p = 0; p < pagesSpec.length; p++) {
      var pg = pagesSpec[p];
      var content = pg.buildContent(imgObjIds);
      var cBytes = asciiBytes(content);
      var cId = addObj([
        asciiBytes('<< /Length ' + cBytes.length + ' >>\nstream\n'),
        cBytes,
        asciiBytes('\nendstream')
      ]);

      var xobjEntries = [];
      for (var k = 0; k < pg.imgIndices.length; k++) {
        var idx = pg.imgIndices[k];
        xobjEntries.push('/Im' + idx + ' ' + imgObjIds[idx] + ' 0 R');
      }
      var pageDict = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' +
        pg.width.toFixed(2) + ' ' + pg.height.toFixed(2) + '] ' +
        '/Resources << /XObject << ' + xobjEntries.join(' ') + ' >> >> ' +
        '/Contents ' + cId + ' 0 R >>';
      pageObjIds.push(addObj([asciiBytes(pageDict)]));
    }

    objs[0] = asciiBytes('<< /Type /Catalog /Pages 2 0 R >>');
    objs[1] = asciiBytes('<< /Type /Pages /Kids [' +
      pageObjIds.map(function (id) { return id + ' 0 R'; }).join(' ') +
      '] /Count ' + pageObjIds.length + ' >>');

    var parts = [asciiBytes('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')];
    var bytePos = parts[0].length;
    var offsets = [0];

    for (var o = 0; o < objs.length; o++) {
      offsets.push(bytePos);
      var head = asciiBytes((o + 1) + ' 0 obj\n');
      var tail = asciiBytes('\nendobj\n');
      parts.push(head, objs[o], tail);
      bytePos += head.length + objs[o].length + tail.length;
    }

    var xrefPos = bytePos;
    var xref = 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n';
    for (var x = 1; x <= objs.length; x++) {
      var s = String(offsets[x]);
      while (s.length < 10) s = '0' + s;
      xref += s + ' 00000 n \n';
    }
    var trailer = 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF\n';
    parts.push(asciiBytes(xref + trailer));
    return concatUint8(parts);
  }

  // PDF 尺寸常量（1 mm = 72 / 25.4 pt）
  var A6_W = 297.64; // 105 mm
  var A6_H = 419.53; // 148 mm
  var A4_W = 595.28; // 210 mm
  var A4_H = 841.89; // 297 mm

  NS.Exporter = {
    exportSinglePng: function (month, cfg, imgMap, imgElMap) {
      var canvas = renderMonthCanvas(month, cfg, imgMap, imgElMap);
      return canvasToBlobBytes(canvas, 'image/png').then(function (bytes) {
        var blob = new Blob([bytes], { type: 'image/png' });
        triggerDownload(blob, getPngFilename(month, cfg));
      });
    },

    buildAllPngZipBlob: function (cfg, imgMap, imgElMap, onProgress) {
      var seq = getExportMonthSequence(cfg);
      var total = seq.length;
      var files = [];
      var chain = Promise.resolve();
      for (var i = 0; i < seq.length; i++) {
        (function (month, step) {
          chain = chain.then(function () {
            if (onProgress) onProgress(step, total, '正在渲染 ' + getExportLabel(month) + ' PNG...');
            return nextTick();
          }).then(function () {
            var canvas = renderMonthCanvas(month, cfg, imgMap, imgElMap);
            return canvasToBlobBytes(canvas, 'image/png');
          }).then(function (bytes) {
            files.push({
              name: getPngFilename(month, cfg),
              data: bytes
            });
          });
        })(seq[i], i + 1);
      }
      return chain.then(function () {
        if (onProgress) onProgress(total, total, '正在打包 ZIP...');
        return buildZipBlob(files);
      });
    },

    exportAllPngZip: function (cfg, imgMap, imgElMap, onProgress) {
      var yr = (cfg && cfg.year) || NS.YEAR || 2027;
      var seq = getExportMonthSequence(cfg);
      var fname = seq.length === 13 ? (yr + '-A6月历-含封面13张PNG.zip') : (yr + '-A6月历-12个月PNG.zip');
      return this.buildAllPngZipBlob(cfg, imgMap, imgElMap, onProgress).then(function (blob) {
        triggerDownload(blob, fname);
      });
    },

    buildPdfA6Bytes: function (cfg, imgMap, imgElMap, onProgress) {
      var seq = getExportMonthSequence(cfg);
      var total = seq.length;
      var imagesSpec = [];
      var chain = Promise.resolve();
      for (var i = 0; i < seq.length; i++) {
        (function (month, step) {
          chain = chain.then(function () {
            if (onProgress) onProgress(step, total, '正在生成 ' + getExportLabel(month) + ' 页面...');
            return nextTick();
          }).then(function () {
            var canvas = renderMonthCanvas(month, cfg, imgMap, imgElMap);
            return canvasToBlobBytes(canvas, 'image/jpeg', 0.94).then(function (bytes) {
              imagesSpec.push({
                width: canvas.width,
                height: canvas.height,
                bytes: bytes
              });
            });
          });
        })(seq[i], i + 1);
      }
      return chain.then(function () {
        if (onProgress) onProgress(total, total, '正在封装 A6 PDF...');
        var isLandscape = cfg.orientation === 'landscape';
        var pageW = isLandscape ? A6_H : A6_W;
        var pageH = isLandscape ? A6_W : A6_H;
        var pagesSpec = [];
        for (var j = 0; j < imagesSpec.length; j++) {
          (function (idx) {
            pagesSpec.push({
              width: pageW,
              height: pageH,
              imgIndices: [idx],
              buildContent: function () {
                return 'q\n' + pageW.toFixed(2) + ' 0 0 ' + pageH.toFixed(2) + ' 0 0 cm\n/Im' + idx + ' Do\nQ\n';
              }
            });
          })(j);
        }
        return buildPdfBytes(pagesSpec, imagesSpec);
      });
    },

    exportPdfA6: function (cfg, imgMap, imgElMap, onProgress) {
      var yr = (cfg && cfg.year) || NS.YEAR || 2027;
      var isLandscape = cfg.orientation === 'landscape';
      var fname = isLandscape ? (yr + '-A6横版月历-单页打印版.pdf') : (yr + '-A6月历-单页打印版.pdf');
      return this.buildPdfA6Bytes(cfg, imgMap, imgElMap, onProgress).then(function (bytes) {
        triggerDownload(new Blob([bytes], { type: 'application/pdf' }), fname);
      });
    },

    buildPdfA4FourUpBytes: function (cfg, imgMap, imgElMap, onProgress) {
      var seq = getExportMonthSequence(cfg);
      var total = seq.length;
      var imagesSpec = [];
      var chain = Promise.resolve();
      for (var i = 0; i < seq.length; i++) {
        (function (month, step) {
          chain = chain.then(function () {
            if (onProgress) onProgress(step, total, '正在准备 ' + getExportLabel(month) + ' 四拼页...');
            return nextTick();
          }).then(function () {
            var canvas = renderMonthCanvas(month, cfg, imgMap, imgElMap);
            return canvasToBlobBytes(canvas, 'image/jpeg', 0.94).then(function (bytes) {
              imagesSpec.push({
                width: canvas.width,
                height: canvas.height,
                bytes: bytes
              });
            });
          });
        })(seq[i], i + 1);
      }
      return chain.then(function () {
        if (onProgress) onProgress(total, total, '正在拼版 A4 PDF...');
        var isLandscape = cfg.orientation === 'landscape';
        var sheetW = isLandscape ? A4_H : A4_W;
        var sheetH = isLandscape ? A4_W : A4_H;
        var cardW = isLandscape ? A6_H : A6_W;
        var cardH = isLandscape ? A6_W : A6_H;
        var marginX = (sheetW - cardW * 2) / 2;
        var marginY = (sheetH - cardH * 2) / 2;
        var sheetCount = Math.ceil(imagesSpec.length / 4);
        var pagesSpec = [];
        for (var sheet = 0; sheet < sheetCount; sheet++) {
          (function (s) {
            var start = s * 4;
            var idxs = [];
            for (var n = 0; n < 4; n++) {
              if (start + n < imagesSpec.length) idxs.push(start + n);
            }
            pagesSpec.push({
              width: sheetW,
              height: sheetH,
              imgIndices: idxs,
              buildContent: function () {
                var cmds = ['q'];
                var positions = [
                  [marginX, marginY + cardH],         // 左上
                  [marginX + cardW, marginY + cardH], // 右上
                  [marginX, marginY],                 // 左下
                  [marginX + cardW, marginY]          // 右下
                ];
                for (var k = 0; k < idxs.length; k++) {
                  var p = positions[k];
                  cmds.push('q ' + cardW.toFixed(2) + ' 0 0 ' + cardH.toFixed(2) + ' ' +
                    p[0].toFixed(2) + ' ' + p[1].toFixed(2) + ' cm /Im' + idxs[k] + ' Do Q');
                }
                var midX = marginX + cardW;
                var midY = marginY + cardH;
                cmds.push('0.45 w 0.65 0.65 0.65 RG [3 3] 0 d');
                cmds.push(midX.toFixed(2) + ' 0 m ' + midX.toFixed(2) + ' ' + sheetH.toFixed(2) + ' l S');
                cmds.push('0 ' + midY.toFixed(2) + ' m ' + sheetW.toFixed(2) + ' ' + midY.toFixed(2) + ' l S');
                cmds.push('Q');
                return cmds.join('\n') + '\n';
              }
            });
          })(sheet);
        }
        return buildPdfBytes(pagesSpec, imagesSpec);
      });
    },

    exportPdfA4FourUp: function (cfg, imgMap, imgElMap, onProgress) {
      var yr = (cfg && cfg.year) || NS.YEAR || 2027;
      var isLandscape = cfg.orientation === 'landscape';
      var fname = isLandscape ? (yr + '-A6横版月历-A4四拼裁剪版.pdf') : (yr + '-A6月历-A4四拼裁剪版.pdf');
      return this.buildPdfA4FourUpBytes(cfg, imgMap, imgElMap, onProgress).then(function (bytes) {
        triggerDownload(new Blob([bytes], { type: 'application/pdf' }), fname);
      });
    }
  };
})(window);
