/* 2027 A6 月历排版工作室 - 主交互逻辑 */
(function (global) {
  'use strict';

  var NS = global.Cal2027;

  var state = {
    view: 'single',       // 'single' | 'overview'
    month: 3,             // 默认打开 3 月，方便对照参考图
    selectedDay: null,    // { month, day }
    eventCalendar: 'solar', // 'solar' | 'lunar'
    eventColor: '#d96b6b',
    config: NS.Storage.loadConfig(),
    images: {},           // { [month]: { dataUrl, scale, offsetX, offsetY, naturalWidth, naturalHeight } }
    imgEls: {}            // { [month]: HTMLImageElement }
  };

  // === DOM 引用 ===
  var $ = function (id) { return document.getElementById(id); };
  var dom = {
    btnViewSingle: $('btnViewSingle'),
    btnViewOverview: $('btnViewOverview'),
    btnExportPng: $('btnExportPng'),
    btnExportZip: $('btnExportZip'),
    btnExportPdfA6: $('btnExportPdfA6'),
    btnExportPdfA4: $('btnExportPdfA4'),
    singleView: $('singleView'),
    overviewView: $('overviewView'),
    overviewGrid: $('overviewGrid'),
    btnBatchUploadOverview: $('btnBatchUploadOverview'),
    btnPrevMonth: $('btnPrevMonth'),
    btnNextMonth: $('btnNextMonth'),
    monthPills: $('monthPills'),
    brandMark: $('brandMark'),
    brandTitle: $('brandTitle'),
    brandMeta: $('brandMeta'),
    yearInput: $('yearInput'),
    btnPrevYear: $('btnPrevYear'),
    btnNextYear: $('btnNextYear'),
    optTitleYearMonth: $('optTitleYearMonth'),
    optTitleMonthYear: $('optTitleMonthYear'),
    a6Frame: $('a6Frame'),
    previewCanvas: $('previewCanvas'),
    imgHotspot: $('imgHotspot'),
    imgDropBadge: $('imgDropBadge'),
    ovReplaceBtn: $('ovReplaceBtn'),
    ovZoomOutBtn: $('ovZoomOutBtn'),
    ovZoomInBtn: $('ovZoomInBtn'),
    ovResetBtn: $('ovResetBtn'),
    ovClearBtn: $('ovClearBtn'),
    cellsLayer: $('cellsLayer'),
    imgPanelMonthTitle: $('imgPanelMonthTitle'),
    imgStatusTag: $('imgStatusTag'),
    coverControlsGroup: $('coverControlsGroup'),
    coverLayoutGroup: $('coverLayoutGroup'),
    coverStyleGroup: $('coverStyleGroup'),
    coverYearInput: $('coverYearInput'),
    coverSubtitleInput: $('coverSubtitleInput'),
    coverColophonInput: $('coverColophonInput'),
    pickCoverAccent: $('pickCoverAccent'),
    btnResetCoverAccent: $('btnResetCoverAccent'),
    btnUploadSingle: $('btnUploadSingle'),
    btnRestorePlaceholder: $('btnRestorePlaceholder'),
    btnBatchUpload: $('btnBatchUpload'),
    zoomSlider: $('zoomSlider'),
    zoomValueText: $('zoomValueText'),
    btnCenterCrop: $('btnCenterCrop'),
    orientationGroup: $('orientationGroup'),
    ratioGroup: $('ratioGroup'),
    fitGroup: $('fitGroup'),
    radiusGroup: $('radiusGroup'),
    evCalTypeGroup: $('evCalTypeGroup'),
    evMonthLabel: $('evMonthLabel'),
    evDayLabel: $('evDayLabel'),
    evMonth: $('evMonth'),
    evDay: $('evDay'),
    evLunarPreview: $('evLunarPreview'),
    evLabel: $('evLabel'),
    evColorSwatches: $('evColorSwatches'),
    btnAddEvent: $('btnAddEvent'),
    eventStyleGroup: $('eventStyleGroup'),
    evCountBadge: $('evCountBadge'),
    eventList: $('eventList'),
    themeGrid: $('themeGrid'),
    pickWeekend: $('pickWeekend'),
    pickText: $('pickText'),
    pickPaper: $('pickPaper'),
    fontList: $('fontList'),
    btnUploadFont: $('btnUploadFont'),
    customFontHint: $('customFontHint'),
    titleFormatSelect: $('titleFormatSelect'),
    weekStartGroup: $('weekStartGroup'),
    chkSolarTerms: $('chkSolarTerms'),
    chkTraditional: $('chkTraditional'),
    chkSolarFestivals: $('chkSolarFestivals'),
    chkIncludeCover: $('chkIncludeCover'),
    chkCropMarks: $('chkCropMarks'),
    btnExportCfg: $('btnExportCfg'),
    btnImportCfg: $('btnImportCfg'),
    btnResetAll: $('btnResetAll'),
    fileSingleInput: $('fileSingleInput'),
    fileBatchInput: $('fileBatchInput'),
    fileFontInput: $('fileFontInput'),
    fileCfgInput: $('fileCfgInput'),
    toastBox: $('toastBox'),
    toastSpinner: $('toastSpinner'),
    toastText: $('toastText'),
    cellTooltip: $('cellTooltip')
  };

  var toastTimer = null;
  function showToast(text, loading) {
    clearTimeout(toastTimer);
    dom.toastText.textContent = text;
    dom.toastSpinner.classList.toggle('hidden', !loading);
    dom.toastBox.classList.remove('hidden');
    if (!loading) {
      toastTimer = setTimeout(function () {
        dom.toastBox.classList.add('hidden');
      }, 2400);
    }
  }

  function hideToast() {
    clearTimeout(toastTimer);
    dom.toastBox.classList.add('hidden');
  }

  function saveCfg() {
    NS.Storage.saveConfig(state.config);
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function decodeImage(dataUrl) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('图片解码失败')); };
      img.src = dataUrl;
    });
  }

  function readFileAsDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(String(fr.result)); };
      fr.onerror = function () { reject(new Error('文件读取失败')); };
      fr.readAsDataURL(file);
    });
  }

  function setMonthImageFile(month, file) {
    if (!file || !file.type || file.type.indexOf('image/') !== 0) {
      showToast('请选择图片文件（JPG / PNG / WebP 等）', false);
      return Promise.resolve();
    }
    return readFileAsDataUrl(file).then(function (dataUrl) {
      return decodeImage(dataUrl).then(function (img) {
        var rec = {
          dataUrl: dataUrl,
          scale: 1,
          offsetX: 0,
          offsetY: 0,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight
        };
        state.images[month] = rec;
        state.imgEls[month] = img;
        return NS.Storage.saveMonthImage(month, rec).then(function () { return rec; });
      });
    }).then(function (rec) {
      renderAll();
      if (rec && rec.naturalHeight > rec.naturalWidth &&
          state.config.orientation !== 'landscape' &&
          state.config.imageRatio === 'ref' &&
          state.config.imageFit !== 'contain') {
        showToast('已更新' + (month === 0 ? '封面' : ' ' + month + ' 月') + '竖图，可切换「横版左画右历」或「竖画 4:5 / 完整不裁切」保留全图', false);
      } else {
        showToast('已更新' + (month === 0 ? '封面' : ' ' + month + ' 月') + '配图', false);
      }
    }).catch(function () {
      showToast('图片加载失败，请重试', false);
    });
  }

  function handleBatchFiles(fileList) {
    var files = [];
    for (var i = 0; i < fileList.length; i++) {
      if (fileList[i].type && fileList[i].type.indexOf('image/') === 0) {
        files.push(fileList[i]);
      }
    }
    if (!files.length) return;
    files.sort(function (a, b) {
      return a.name.localeCompare(b.name, 'zh-CN', { numeric: true });
    });
    var count = Math.min(13, files.length);
    var assigned = [];
    var used = {};
    var unmatched = [];
    for (var fi = 0; fi < count; fi++) {
      var fn = files[fi].name || '';
      var leadMatch = fn.match(/^(\d{2})[_\-\s.]/);
      if (/封面|cover/i.test(fn) || (leadMatch && leadMatch[1] === '00')) {
        if (!used[0]) {
          assigned.push({ month: 0, file: files[fi] });
          used[0] = true;
          continue;
        }
      } else if (leadMatch) {
        var num = parseInt(leadMatch[1], 10);
        if (num >= 1 && num <= 12 && !used[num]) {
          assigned.push({ month: num, file: files[fi] });
          used[num] = true;
          continue;
        }
      }
      unmatched.push(files[fi]);
    }
    var nextSlot = unmatched.length >= 13 ? 0 : 1;
    for (var ui = 0; ui < unmatched.length; ui++) {
      while (used[nextSlot] && nextSlot <= 12) nextSlot++;
      if (nextSlot > 12) break;
      assigned.push({ month: nextSlot, file: unmatched[ui] });
      used[nextSlot] = true;
    }

    showToast('正在批量导入 ' + assigned.length + ' 张图片...', true);
    var chain = Promise.resolve();
    for (var idx = 0; idx < assigned.length; idx++) {
      (function (m, f) {
        chain = chain.then(function () {
          return readFileAsDataUrl(f).then(function (dataUrl) {
            return decodeImage(dataUrl).then(function (img) {
              var rec = {
                dataUrl: dataUrl,
                scale: 1,
                offsetX: 0,
                offsetY: 0,
                naturalWidth: img.naturalWidth,
                naturalHeight: img.naturalHeight
              };
              state.images[m] = rec;
              state.imgEls[m] = img;
              return NS.Storage.saveMonthImage(m, rec);
            });
          });
        });
      })(assigned[idx].month, assigned[idx].file);
    }
    chain.then(function () {
      renderAll();
      var hasCover = !!used[0];
      showToast('已导入 ' + assigned.length + ' 张配图' + (hasCover ? '（含封面）' : ''), false);
    }).catch(function () {
      showToast('部分图片导入失败，请重试', false);
    });
  }

  // === 渲染函数 ===
  var rafPending = false;
  function scheduleSingleRender() {
    if (rafPending) return;
    rafPending = true;
    global.requestAnimationFrame(function () {
      rafPending = false;
      renderSingleCanvas();
    });
  }

  function renderSingleCanvas() {
    var m = state.month;
    var rec = state.images[m] || null;
    var imgEl = state.imgEls[m] || null;
    NS.Renderer.renderMonth(dom.previewCanvas, m, state.config, rec, imgEl, { isExport: false });
    syncOverlayHotspots();
  }

  function syncOverlayHotspots() {
    var m = state.month;
    var rec = state.images[m] || null;
    var metrics = NS.Renderer.getLayoutMetrics(m, state.config, rec);
    var box = metrics.imgBox;
    var hasImg = !!rec;

    dom.imgHotspot.style.left = (box.x * 100) + '%';
    dom.imgHotspot.style.top = (box.y * 100) + '%';
    dom.imgHotspot.style.width = (box.w * 100) + '%';
    dom.imgHotspot.style.height = (box.h * 100) + '%';
    dom.imgHotspot.classList.toggle('has-image', hasImg);
    dom.imgDropBadge.textContent = hasImg ? '拖入图片可替换' : '点击或拖入替换配图（当前：' + (NS.SEASON_TITLES[m] || '封面') + '）';

    dom.cellsLayer.innerHTML = '';
    var frag = document.createDocumentFragment();
    for (var i = 0; i < metrics.cells.length; i++) {
      var c = metrics.cells[i];
      var d = c.dayObj;
      var el = document.createElement('div');
      el.className = 'cell-hotspot';
      if (state.selectedDay && state.selectedDay.month === d.month && state.selectedDay.day === d.day) {
        el.classList.add('selected');
      }
      el.style.left = (c.x * 100) + '%';
      el.style.top = (c.y * 100) + '%';
      el.style.width = (c.w * 100) + '%';
      el.style.height = (c.h * 100) + '%';
      el.dataset.month = d.month;
      el.dataset.day = d.day;
      frag.appendChild(el);
    }
    dom.cellsLayer.appendChild(frag);
  }

  function renderMonthPills() {
    dom.monthPills.innerHTML = '';
    var frag = document.createDocumentFragment();
    for (var m = 0; m <= 12; m++) {
      (function (month) {
        var isCover = month === 0;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'month-pill' + (isCover ? ' cover-pill' : '') + (state.month === month ? ' active' : '');
        btn.textContent = isCover ? '封面' : pad2(month);
        btn.title = isCover ? (curYear() + ' 封面页') : (NS.MONTH_NAMES_EN[month] + ' · ' + NS.SEASON_TITLES[month]);
        if (state.images[month]) {
          var dp = document.createElement('span');
          dp.className = 'dot-photo';
          btn.appendChild(dp);
        }
        if (!isCover) {
          var yrNow = curYear();
          var hasEv = (state.config.events || []).some(function (ev) {
            return NS.resolveEventDatesInYear(ev, yrNow).some(function (d) { return d.month === month; });
          });
          if (hasEv) {
            var de = document.createElement('span');
            de.className = 'dot-event';
            btn.appendChild(de);
          }
        }
        btn.addEventListener('click', function () {
          switchMonth(month);
        });
        frag.appendChild(btn);
      })(m);
    }
    dom.monthPills.appendChild(frag);
  }

  function renderOverviewGrid() {
    if (state.view !== 'overview') return;
    dom.overviewGrid.classList.toggle('landscape', state.config.orientation === 'landscape');
    dom.overviewGrid.innerHTML = '';
    var frag = document.createDocumentFragment();
    for (var m = 0; m <= 12; m++) {
      (function (month) {
        var isCover = month === 0;
        var card = document.createElement('div');
        card.className = 'overview-card' + (state.month === month ? ' active' : '');

        var cvs = document.createElement('canvas');
        NS.Renderer.renderMonth(cvs, month, state.config, state.images[month] || null, state.imgEls[month] || null, { isExport: false });
        card.appendChild(cvs);

        var footer = document.createElement('div');
        footer.className = 'overview-card-footer';
        var title = document.createElement('strong');
        title.textContent = isCover ? '00 · 封面' : (pad2(month) + ' · ' + NS.MONTH_NAMES_EN[month]);
        var tag = document.createElement('span');
        tag.textContent = state.images[month] ? '已传图' : (isCover ? '星夜向日葵' : NS.SEASON_TITLES[month]);
        footer.appendChild(title);
        footer.appendChild(tag);
        card.appendChild(footer);

        card.addEventListener('click', function () {
          state.month = month;
          setView('single');
        });

        card.addEventListener('dragover', function (e) {
          e.preventDefault();
          card.classList.add('drag-over');
        });
        card.addEventListener('dragleave', function () {
          card.classList.remove('drag-over');
        });
        card.addEventListener('drop', function (e) {
          e.preventDefault();
          card.classList.remove('drag-over');
          if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
            setMonthImageFile(month, e.dataTransfer.files[0]);
          }
        });

        frag.appendChild(card);
      })(m);
    }
    dom.overviewGrid.appendChild(frag);
  }

  function curYear() {
    return state.config.year || NS.YEAR || 2027;
  }

  function preloadYearFonts(year) {
    if (!document.fonts || !document.fonts.load) return;
    try {
      var yd = NS.getYearData(year);
      var charSet = {};
      var collect = function (s) {
        if (!s) return;
        for (var ci = 0; ci < s.length; ci++) charSet[s[ci]] = true;
      };
      for (var di = 0; di < yd.days.length; di++) {
        var dy = yd.days[di];
        collect(dy.lunarText);
        collect(dy.solarTerm);
        collect(dy.traditional);
        collect(dy.solarFestival);
      }
      collect(yd.lunarYearLabel);
      collect(state.config.coverSubtitle);
      var evs = state.config.events || [];
      for (var ei = 0; ei < evs.length; ei++) collect(evs[ei].label);
      var allChars = Object.keys(charSet).join('');
      document.fonts.load('400 24px "LXGW WenKai Screen"', allChars).then(function () {
        scheduleSingleRender();
        if (state.view === 'overview') renderOverviewGrid();
      }).catch(function () {});
    } catch (e) {}
  }

  function setYear(rawYear) {
    var parsed = parseInt(rawYear, 10);
    if (isNaN(parsed)) {
      if (dom.yearInput) dom.yearInput.value = String(curYear());
      return;
    }
    var newYear = Math.max(NS.MIN_YEAR, Math.min(NS.MAX_YEAR, parsed));
    var oldYear = curYear();
    if (dom.yearInput) dom.yearInput.value = String(newYear);
    if (newYear === oldYear) return;

    var oldGz = NS.getGanZhiZodiac(oldYear);
    var newGz = NS.getGanZhiZodiac(newYear);
    state.config.year = newYear;

    // 智能同步封面默认文字（保留用户手动修改过的个性文案）
    var cy = (state.config.coverYearText || '').trim();
    if (!cy || cy === String(oldYear)) {
      state.config.coverYearText = String(newYear);
    }
    if (state.config.coverSubtitle) {
      state.config.coverSubtitle = state.config.coverSubtitle
        .replace(oldGz, newGz)
        .replace(String(oldYear), String(newYear));
    }
    if (state.config.coverColophon && state.config.coverColophon.indexOf(String(oldYear)) >= 0) {
      state.config.coverColophon = state.config.coverColophon.replace(String(oldYear), String(newYear));
    }

    saveCfg();
    if (state.eventCalendar === 'lunar') {
      updateLunarPreview();
    } else if (state.month >= 1) {
      populateEventSelectors(Number(dom.evMonth.value) || state.month, Number(dom.evDay.value) || 1);
    }
    preloadYearFonts(newYear);
    renderAll();
    showToast('已切换至 ' + newYear + ' 年（' + newGz + '）', false);
  }

  function syncSidebarControls() {
    var m = state.month;
    var yr = curYear();
    var gz = NS.getGanZhiZodiac(yr);
    var isCover = m === 0;
    var rec = state.images[m];
    if (dom.brandMark) dom.brandMark.textContent = String(yr).slice(-2);
    if (dom.brandTitle) dom.brandTitle.textContent = yr + ' A6 月历排版';
    if (dom.yearInput && document.activeElement !== dom.yearInput) dom.yearInput.value = String(yr);
    if (dom.optTitleYearMonth) dom.optTitleYearMonth.textContent = yr + ' · March / 03';
    if (dom.optTitleMonthYear) dom.optTitleMonthYear.textContent = 'March ' + yr;
    document.title = yr + ' A6 月历排版工作室';
    dom.imgPanelMonthTitle.textContent = isCover ? '封面配图' : (m + ' 月配图（' + NS.MONTH_NAMES_EN[m] + '）');
    dom.btnUploadSingle.textContent = isCover ? '上传封面图片' : '上传本月图片';
    dom.btnExportPng.textContent = isCover ? '导出封面 PNG' : '导出当月 PNG';
    dom.coverControlsGroup.classList.toggle('hidden', !isCover);
    dom.imgStatusTag.textContent = rec ? '自定义图片' : '默认插画';
    dom.btnRestorePlaceholder.disabled = !rec;
    var pct = rec ? Math.round((Number(rec.scale) || 1) * 100) : 100;
    dom.zoomSlider.value = String(pct);
    dom.zoomSlider.disabled = !rec;
    dom.zoomValueText.textContent = pct + '%';
    dom.btnCenterCrop.disabled = !rec;

    // 封面专属控制项
    setActiveSeg(dom.coverLayoutGroup, 'data-coverlayout', state.config.coverLayout || 'split');
    setActiveSeg(dom.coverStyleGroup, 'data-coverstyle', state.config.coverArtStyle || 'editorial_serif');
    if (document.activeElement !== dom.coverYearInput) {
      dom.coverYearInput.value = state.config.coverYearText || '2027';
    }
    if (document.activeElement !== dom.coverSubtitleInput) {
      dom.coverSubtitleInput.value = state.config.coverSubtitle || '';
    }
    if (document.activeElement !== dom.coverColophonInput) {
      dom.coverColophonInput.value = state.config.coverColophon || '';
    }
    dom.pickCoverAccent.value = state.config.coverAccentColor || state.config.weekendColor || '#4a7ba7';

    // 页面方向 / 画框比例 / 填充方式 / 圆角
    var isLandscape = state.config.orientation === 'landscape';
    dom.a6Frame.classList.toggle('landscape', isLandscape);
    if (dom.brandMeta) {
      dom.brandMeta.textContent = isLandscape
        ? '148 × 105 mm · 横版 A6 · 300 DPI · ' + gz
        : '105 × 148 mm · 竖版 A6 · 300 DPI · ' + gz;
    }
    setActiveSeg(dom.orientationGroup, 'data-orientation', isLandscape ? 'landscape' : 'portrait');
    setActiveSeg(dom.ratioGroup, 'data-ratio', state.config.imageRatio);
    setActiveSeg(dom.fitGroup, 'data-fit', state.config.imageFit || 'cover');
    setActiveSeg(dom.radiusGroup, 'data-radius', String(state.config.imageRadius));
    setActiveSeg(dom.eventStyleGroup, 'data-evstyle', state.config.eventStyle);
    setActiveSeg(dom.weekStartGroup, 'data-weekstart', state.config.weekStart);

    // 颜色与版式
    dom.pickWeekend.value = state.config.weekendColor;
    dom.pickText.value = state.config.textColor;
    dom.pickPaper.value = state.config.paperBg;
    dom.titleFormatSelect.value = state.config.titleFormat;
    dom.chkSolarTerms.checked = state.config.showSolarTerms !== false;
    dom.chkTraditional.checked = state.config.showTraditional !== false;
    dom.chkSolarFestivals.checked = state.config.showSolarFestivals !== false;
    dom.chkIncludeCover.checked = state.config.includeCoverInExport !== false;
    dom.chkCropMarks.checked = !!state.config.showCropMarks;

    if (state.config.customFontName) {
      dom.customFontHint.textContent = '已导入字体：' + state.config.customFontName + '（刷新后需重新导入本地字体文件）';
    }

    // 主题卡选中态
    var themeCards = dom.themeGrid.querySelectorAll('.theme-card');
    for (var i = 0; i < themeCards.length; i++) {
      themeCards[i].classList.toggle('active', themeCards[i].dataset.themeId === state.config.themeId);
    }

    // 字体卡选中态
    var fontCards = dom.fontList.querySelectorAll('.font-card');
    for (var j = 0; j < fontCards.length; j++) {
      fontCards[j].classList.toggle('active', fontCards[j].dataset.fontId === state.config.fontId && !state.config.customFontFamily);
    }

    renderEventList();
  }

  function setActiveSeg(groupEl, attr, val) {
    var btns = groupEl.querySelectorAll('.seg-btn');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('active', btns[i].getAttribute(attr) === val);
    }
  }

  function renderEventList() {
    var list = (state.config.events || []).slice().sort(function (a, b) {
      return (Number(a.month) * 100 + Number(a.day)) - (Number(b.month) * 100 + Number(b.day));
    });
    dom.evCountBadge.textContent = list.length + ' 条';
    dom.eventList.innerHTML = '';
    if (!list.length) {
      var empty = document.createElement('div');
      empty.className = 'event-empty';
      empty.textContent = '还没有添加生日或纪念日，点击左侧日期或上方表单添加。';
      dom.eventList.appendChild(empty);
      return;
    }
    var frag = document.createDocumentFragment();
    for (var i = 0; i < list.length; i++) {
      (function (ev) {
        var row = document.createElement('div');
        row.className = 'event-item';

        var yrNow = curYear();
        var isLunar = ev.calendar === 'lunar';
        var resolved = NS.resolveEventDatesInYear(ev, yrNow);

        var left = document.createElement('div');
        left.className = 'event-item-left';
        var dot = document.createElement('span');
        dot.className = 'event-dot';
        dot.style.background = ev.color || state.config.eventColor;
        var badge = document.createElement('span');
        badge.className = 'ev-badge ' + (isLunar ? 'ev-badge-lunar' : 'ev-badge-solar');
        badge.textContent = isLunar ? '农历' : '公历';
        var dt = document.createElement('span');
        dt.className = 'event-date';
        if (isLunar) {
          dt.textContent = (NS.LUNAR_MONTH_NAMES[Number(ev.month)] || '') + (NS.LUNAR_DAY_NAMES[Number(ev.day)] || '');
        } else {
          dt.textContent = pad2(ev.month) + '/' + pad2(ev.day);
        }
        var lb = document.createElement('span');
        lb.className = 'event-label';
        lb.textContent = ev.label;
        left.appendChild(dot);
        left.appendChild(badge);
        left.appendChild(dt);
        left.appendChild(lb);
        if (isLunar && resolved.length) {
          var mapped = document.createElement('span');
          mapped.className = 'event-mapped';
          mapped.textContent = '→ ' + resolved.map(function (r) { return pad2(r.month) + '/' + pad2(r.day); }).join(', ');
          left.appendChild(mapped);
        } else if (!isLunar && !resolved.length && Number(ev.month) === 2 && Number(ev.day) === 29) {
          var skipNote = document.createElement('span');
          skipNote.className = 'event-mapped';
          skipNote.textContent = '(非闰年)';
          left.appendChild(skipNote);
        }

        var del = document.createElement('button');
        del.type = 'button';
        del.className = 'event-del';
        del.title = '删除';
        del.textContent = '×';
        del.addEventListener('click', function (e) {
          e.stopPropagation();
          state.config.events = (state.config.events || []).filter(function (x) { return x.id !== ev.id; });
          saveCfg();
          renderAll();
        });

        row.addEventListener('click', function () {
          if (resolved.length) {
            state.selectedDay = { month: resolved[0].month, day: resolved[0].day };
            switchMonth(resolved[0].month);
            setView('single');
          } else {
            showToast(yrNow + ' 年无公历 2月29日', false);
          }
        });

        row.appendChild(left);
        row.appendChild(del);
        frag.appendChild(row);
      })(list[i]);
    }
    dom.eventList.appendChild(frag);
  }

  function renderAll() {
    renderMonthPills();
    renderSingleCanvas();
    renderOverviewGrid();
    syncSidebarControls();
  }

  function switchMonth(month) {
    var m = Math.max(0, Math.min(12, month));
    state.month = m;
    if (m >= 1 && state.eventCalendar === 'solar') {
      dom.evMonth.value = String(m);
      populateEventDays(m, Math.min(Number(dom.evDay.value) || 1, NS.getMonthDays(m, curYear()).length));
    }
    renderMonthPills();
    renderSingleCanvas();
    syncSidebarControls();
  }

  function setView(view) {
    state.view = view;
    dom.btnViewSingle.classList.toggle('active', view === 'single');
    dom.btnViewOverview.classList.toggle('active', view === 'overview');
    dom.singleView.classList.toggle('hidden', view !== 'single');
    dom.overviewView.classList.toggle('hidden', view !== 'overview');
    if (view === 'overview') {
      renderOverviewGrid();
    } else {
      renderSingleCanvas();
      renderMonthPills();
      syncSidebarControls();
    }
  }

  function activateTab(tabName) {
    var btns = document.querySelectorAll('.tab-btn');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('active', btns[i].dataset.tab === tabName);
    }
    var map = { image: 'panelImage', events: 'panelEvents', style: 'panelStyle' };
    Object.keys(map).forEach(function (k) {
      $(map[k]).classList.toggle('active', k === tabName);
    });
  }

  function updateLunarPreview() {
    if (!dom.evLunarPreview) return;
    if (state.eventCalendar !== 'lunar') {
      dom.evLunarPreview.classList.add('hidden');
      return;
    }
    var m = Number(dom.evMonth.value) || 1;
    var d = Number(dom.evDay.value) || 1;
    var yr = curYear();
    var matches = NS.resolveEventDatesInYear({ calendar: 'lunar', month: m, day: d }, yr);
    var lmName = NS.LUNAR_MONTH_NAMES[m] || '';
    var ldName = NS.LUNAR_DAY_NAMES[d] || '';
    var text;
    if (!matches.length) {
      text = yr + ' 年公历范围内未包含农历 ' + lmName + ldName;
    } else {
      var dateStr = matches.map(function (x) { return x.month + '月' + x.day + '日'; }).join('、');
      var fellBack = matches.some(function (x) { return d === 30 && x.lunarDay === 29; });
      text = yr + ' 年对应公历：' + dateStr + (fellBack ? '（小月自动按廿九计）' : '');
    }
    dom.evLunarPreview.textContent = text;
    dom.evLunarPreview.classList.remove('hidden');
  }

  function populateEventDays(month, selectedDay) {
    dom.evDay.innerHTML = '';
    if (state.eventCalendar === 'lunar') {
      for (var ld = 1; ld <= 30; ld++) {
        var lopt = document.createElement('option');
        lopt.value = String(ld);
        lopt.textContent = NS.LUNAR_DAY_NAMES[ld];
        dom.evDay.appendChild(lopt);
      }
      var targetLd = Math.max(1, Math.min(30, Number(selectedDay) || 1));
      dom.evDay.value = String(targetLd);
      updateLunarPreview();
      return;
    }
    var days = NS.getMonthDays(month, curYear());
    for (var i = 0; i < days.length; i++) {
      var opt = document.createElement('option');
      opt.value = String(days[i].day);
      opt.textContent = days[i].day + ' 日（' + days[i].lunarText + '）';
      dom.evDay.appendChild(opt);
    }
    if (selectedDay) {
      dom.evDay.value = String(Math.min(Number(selectedDay), days.length || 1));
    }
    updateLunarPreview();
  }

  function populateEventSelectors(selectedMonth, selectedDay) {
    var isLunar = state.eventCalendar === 'lunar';
    if (dom.evMonthLabel) dom.evMonthLabel.textContent = isLunar ? '农历月份' : '月份';
    if (dom.evDayLabel) dom.evDayLabel.textContent = isLunar ? '农历日期' : '日期';
    setActiveSeg(dom.evCalTypeGroup, 'data-evcal', state.eventCalendar);

    dom.evMonth.innerHTML = '';
    for (var m = 1; m <= 12; m++) {
      var opt = document.createElement('option');
      opt.value = String(m);
      opt.textContent = isLunar ? NS.LUNAR_MONTH_NAMES[m] : (m + ' 月 · ' + NS.MONTH_NAMES_EN[m]);
      dom.evMonth.appendChild(opt);
    }
    var targetM = Math.max(1, Math.min(12, Number(selectedMonth) || 1));
    dom.evMonth.value = String(targetM);
    populateEventDays(targetM, selectedDay || 1);
  }

  function initStaticControls() {
    populateEventSelectors(state.month >= 1 ? state.month : 1, 1);

    // 纪念日颜色色板
    dom.evColorSwatches.innerHTML = '';
    NS.EVENT_COLORS.forEach(function (hex, idx) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch-btn' + (idx === 0 ? ' active' : '');
      b.style.background = hex;
      b.dataset.color = hex;
      b.addEventListener('click', function () {
        state.eventColor = hex;
        var all = dom.evColorSwatches.querySelectorAll('.swatch-btn');
        for (var i = 0; i < all.length; i++) all[i].classList.toggle('active', all[i].dataset.color === hex);
      });
      dom.evColorSwatches.appendChild(b);
    });
    var customPick = document.createElement('input');
    customPick.type = 'color';
    customPick.className = 'swatch-picker';
    customPick.value = state.eventColor;
    customPick.title = '自定义颜色';
    customPick.addEventListener('input', function () {
      state.eventColor = customPick.value;
      var all = dom.evColorSwatches.querySelectorAll('.swatch-btn');
      for (var i = 0; i < all.length; i++) all[i].classList.remove('active');
    });
    dom.evColorSwatches.appendChild(customPick);

    // 主题卡
    dom.themeGrid.innerHTML = '';
    NS.THEMES.forEach(function (t) {
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'theme-card';
      card.dataset.themeId = t.id;
      card.innerHTML =
        '<div class="theme-dots">' +
          '<span style="background:' + t.paperBg + '"></span>' +
          '<span style="background:' + t.weekendColor + '"></span>' +
          '<span style="background:' + t.eventColor + '"></span>' +
          '<span style="background:' + t.textColor + '"></span>' +
        '</div>' +
        '<div class="theme-name">' + t.name + '</div>' +
        '<div class="theme-desc">' + t.desc + '</div>';
      card.addEventListener('click', function () {
        state.config.themeId = t.id;
        state.config.paperBg = t.paperBg;
        state.config.textColor = t.textColor;
        state.config.weekendColor = t.weekendColor;
        state.config.eventColor = t.eventColor;
        saveCfg();
        renderAll();
      });
      dom.themeGrid.appendChild(card);
    });

    // 字体卡
    dom.fontList.innerHTML = '';
    NS.FONTS.forEach(function (f) {
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'font-card';
      card.dataset.fontId = f.id;
      var nm = document.createElement('span');
      nm.className = 'font-card-name';
      nm.textContent = f.name;
      var sm = document.createElement('span');
      sm.className = 'font-card-sample';
      sm.style.fontFamily = f.en;
      sm.textContent = 'March / 03';
      card.appendChild(nm);
      card.appendChild(sm);
      card.addEventListener('click', function () {
        state.config.fontId = f.id;
        state.config.customFontFamily = '';
        state.config.customFontName = '';
        dom.customFontHint.textContent = '联网时自动加载 Google 手写体；离线时自动回退至系统手写/圆体/楷体。';
        saveCfg();
        renderAll();
      });
      dom.fontList.appendChild(card);
    });
  }

  // === 配图拖拽平移与滚轮缩放 ===
  function setupImageInteraction() {
    var dragging = false;
    var moved = false;
    var startX = 0, startY = 0, startOx = 0, startOy = 0;

    dom.imgHotspot.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.img-hover-bar')) return;
      var rec = state.images[state.month];
      if (!rec) return;
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      startOx = Number(rec.offsetX) || 0;
      startOy = Number(rec.offsetY) || 0;
      dom.imgHotspot.classList.add('dragging');
      dom.imgHotspot.setPointerCapture(e.pointerId);
    });

    dom.imgHotspot.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var rec = state.images[state.month];
      if (!rec) return;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;

      var rect = dom.imgHotspot.getBoundingClientRect();
      // 按框尺寸归一化，使拖动跟手平滑
      rec.offsetX = Math.max(-1, Math.min(1, startOx + (dx / Math.max(120, rect.width * 0.45))));
      rec.offsetY = Math.max(-1, Math.min(1, startOy + (dy / Math.max(100, rect.height * 0.45))));
      scheduleSingleRender();
    });

    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      dom.imgHotspot.classList.remove('dragging');
      try { dom.imgHotspot.releasePointerCapture(e.pointerId); } catch (err) {}
      var rec = state.images[state.month];
      if (rec && moved) NS.Storage.saveMonthImage(state.month, rec);
    }

    dom.imgHotspot.addEventListener('pointerup', endDrag);
    dom.imgHotspot.addEventListener('pointercancel', endDrag);

    dom.imgHotspot.addEventListener('click', function (e) {
      if (e.target.closest('.img-hover-bar')) return;
      if (!state.images[state.month] && !moved) {
        dom.fileSingleInput.click();
      }
    });

    dom.imgHotspot.addEventListener('wheel', function (e) {
      var rec = state.images[state.month];
      if (!rec) return;
      e.preventDefault();
      var delta = e.deltaY < 0 ? 0.08 : -0.08;
      rec.scale = Math.max(1, Math.min(3, (Number(rec.scale) || 1) + delta));
      var pct = Math.round(rec.scale * 100);
      dom.zoomSlider.value = String(pct);
      dom.zoomValueText.textContent = pct + '%';
      scheduleSingleRender();
      NS.Storage.saveMonthImage(state.month, rec);
    }, { passive: false });

    dom.imgHotspot.addEventListener('dragover', function (e) {
      e.preventDefault();
      dom.imgHotspot.classList.add('drag-over');
    });
    dom.imgHotspot.addEventListener('dragleave', function () {
      dom.imgHotspot.classList.remove('drag-over');
    });
    dom.imgHotspot.addEventListener('drop', function (e) {
      e.preventDefault();
      dom.imgHotspot.classList.remove('drag-over');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        if (e.dataTransfer.files.length > 1) {
          handleBatchFiles(e.dataTransfer.files);
        } else {
          setMonthImageFile(state.month, e.dataTransfer.files[0]);
        }
      }
    });
  }

  function bindEvents() {
    // 年份切换
    dom.btnPrevYear.addEventListener('click', function () { setYear(curYear() - 1); });
    dom.btnNextYear.addEventListener('click', function () { setYear(curYear() + 1); });
    dom.yearInput.addEventListener('change', function () { setYear(dom.yearInput.value); });
    dom.yearInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        setYear(dom.yearInput.value);
        dom.yearInput.blur();
      }
    });

    // 视图切换
    dom.btnViewSingle.addEventListener('click', function () { setView('single'); });
    dom.btnViewOverview.addEventListener('click', function () { setView('overview'); });

    // 月份切换 & 键盘快捷键
    dom.btnPrevMonth.addEventListener('click', function () { switchMonth(state.month === 0 ? 12 : state.month - 1); });
    dom.btnNextMonth.addEventListener('click', function () { switchMonth(state.month === 12 ? 0 : state.month + 1); });
    global.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
      if (state.view !== 'single') return;
      if (e.key === 'ArrowLeft') switchMonth(state.month === 0 ? 12 : state.month - 1);
      if (e.key === 'ArrowRight') switchMonth(state.month === 12 ? 0 : state.month + 1);
    });

    // 右侧 Tab 切换
    var tabBtns = document.querySelectorAll('.tab-btn');
    for (var i = 0; i < tabBtns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () { activateTab(btn.dataset.tab); });
      })(tabBtns[i]);
    }

    // 配图操作
    dom.btnUploadSingle.addEventListener('click', function () { dom.fileSingleInput.click(); });
    dom.ovReplaceBtn.addEventListener('click', function () { dom.fileSingleInput.click(); });
    dom.btnBatchUpload.addEventListener('click', function () { dom.fileBatchInput.click(); });
    dom.btnBatchUploadOverview.addEventListener('click', function () { dom.fileBatchInput.click(); });

    dom.fileSingleInput.addEventListener('change', function () {
      if (dom.fileSingleInput.files && dom.fileSingleInput.files[0]) {
        setMonthImageFile(state.month, dom.fileSingleInput.files[0]);
      }
      dom.fileSingleInput.value = '';
    });

    dom.fileBatchInput.addEventListener('change', function () {
      if (dom.fileBatchInput.files && dom.fileBatchInput.files.length) {
        handleBatchFiles(dom.fileBatchInput.files);
      }
      dom.fileBatchInput.value = '';
    });

    function clearCurrentImage() {
      if (!state.images[state.month]) return;
      delete state.images[state.month];
      delete state.imgEls[state.month];
      NS.Storage.deleteMonthImage(state.month).then(function () {
        renderAll();
        showToast('已恢复' + (state.month === 0 ? '封面' : ' ' + state.month + ' 月') + '默认季节插画', false);
      });
    }
    dom.btnRestorePlaceholder.addEventListener('click', clearCurrentImage);
    dom.ovClearBtn.addEventListener('click', clearCurrentImage);

    function adjustZoom(delta) {
      var rec = state.images[state.month];
      if (!rec) { dom.fileSingleInput.click(); return; }
      rec.scale = Math.max(1, Math.min(3, (Number(rec.scale) || 1) + delta));
      var pct = Math.round(rec.scale * 100);
      dom.zoomSlider.value = String(pct);
      dom.zoomValueText.textContent = pct + '%';
      renderSingleCanvas();
      NS.Storage.saveMonthImage(state.month, rec);
    }
    dom.ovZoomInBtn.addEventListener('click', function () { adjustZoom(0.15); });
    dom.ovZoomOutBtn.addEventListener('click', function () { adjustZoom(-0.15); });

    dom.zoomSlider.addEventListener('input', function () {
      var rec = state.images[state.month];
      if (!rec) return;
      var pct = Number(dom.zoomSlider.value);
      rec.scale = pct / 100;
      dom.zoomValueText.textContent = pct + '%';
      scheduleSingleRender();
    });
    dom.zoomSlider.addEventListener('change', function () {
      var rec = state.images[state.month];
      if (rec) NS.Storage.saveMonthImage(state.month, rec);
    });

    function resetCrop() {
      var rec = state.images[state.month];
      if (!rec) return;
      rec.scale = 1;
      rec.offsetX = 0;
      rec.offsetY = 0;
      syncSidebarControls();
      renderSingleCanvas();
      NS.Storage.saveMonthImage(state.month, rec);
    }
    dom.btnCenterCrop.addEventListener('click', resetCrop);
    dom.ovResetBtn.addEventListener('click', resetCrop);

    // 封面专属艺术字控制
    dom.coverLayoutGroup.addEventListener('click', function (e) {
      var btn = e.target.closest('.seg-btn');
      if (!btn) return;
      state.config.coverLayout = btn.dataset.coverlayout;
      saveCfg();
      renderAll();
    });
    dom.coverStyleGroup.addEventListener('click', function (e) {
      var btn = e.target.closest('.seg-btn');
      if (!btn) return;
      state.config.coverArtStyle = btn.dataset.coverstyle;
      saveCfg();
      renderAll();
    });
    dom.coverYearInput.addEventListener('input', function () {
      state.config.coverYearText = dom.coverYearInput.value;
      saveCfg();
      scheduleSingleRender();
    });
    dom.coverSubtitleInput.addEventListener('input', function () {
      state.config.coverSubtitle = dom.coverSubtitleInput.value;
      saveCfg();
      scheduleSingleRender();
    });
    dom.coverColophonInput.addEventListener('input', function () {
      state.config.coverColophon = dom.coverColophonInput.value;
      saveCfg();
      scheduleSingleRender();
    });
    dom.pickCoverAccent.addEventListener('input', function () {
      state.config.coverAccentColor = dom.pickCoverAccent.value;
      saveCfg();
      scheduleSingleRender();
    });
    dom.btnResetCoverAccent.addEventListener('click', function () {
      state.config.coverAccentColor = '';
      dom.pickCoverAccent.value = state.config.weekendColor || '#4a7ba7';
      saveCfg();
      renderAll();
    });

    // 页面方向切换
    dom.orientationGroup.addEventListener('click', function (e) {
      var btn = e.target.closest('.seg-btn');
      if (!btn) return;
      var nextOri = btn.dataset.orientation;
      if (state.config.orientation === nextOri) return;
      state.config.orientation = nextOri;
      if (nextOri === 'landscape' && state.config.imageRatio === 'ref') {
        state.config.imageRatio = '4:5';
      }
      saveCfg();
      renderAll();
    });

    // 画框比例 / 填充方式 / 圆角
    dom.ratioGroup.addEventListener('click', function (e) {
      var btn = e.target.closest('.seg-btn');
      if (!btn) return;
      state.config.imageRatio = btn.dataset.ratio;
      saveCfg();
      renderAll();
    });
    dom.fitGroup.addEventListener('click', function (e) {
      var btn = e.target.closest('.seg-btn');
      if (!btn) return;
      state.config.imageFit = btn.dataset.fit;
      saveCfg();
      renderAll();
    });
    dom.radiusGroup.addEventListener('click', function (e) {
      var btn = e.target.closest('.seg-btn');
      if (!btn) return;
      state.config.imageRadius = Number(btn.dataset.radius);
      saveCfg();
      renderAll();
    });

    // 日期格子点击与 Tooltip
    dom.cellsLayer.addEventListener('mousemove', function (e) {
      var cell = e.target.closest('.cell-hotspot');
      if (!cell) {
        dom.cellTooltip.classList.add('hidden');
        return;
      }
      var m = Number(cell.dataset.month);
      var d = Number(cell.dataset.day);
      var dayObj = NS.getDayInfo(m, d, curYear());
      if (!dayObj) return;
      var ev = NS.findCustomEventForDay(state.config.events, dayObj);
      dom.cellTooltip.textContent = NS.getDayTooltip(dayObj, ev);
      dom.cellTooltip.style.left = (e.clientX + 12) + 'px';
      dom.cellTooltip.style.top = (e.clientY + 14) + 'px';
      dom.cellTooltip.classList.remove('hidden');
    });
    dom.cellsLayer.addEventListener('mouseleave', function () {
      dom.cellTooltip.classList.add('hidden');
    });
    dom.cellsLayer.addEventListener('click', function (e) {
      var cell = e.target.closest('.cell-hotspot');
      if (!cell) return;
      var m = Number(cell.dataset.month);
      var d = Number(cell.dataset.day);
      var dayObj = NS.getDayInfo(m, d, curYear());
      if (!dayObj) return;
      state.selectedDay = { month: m, day: d };
      var existing = NS.findCustomEventForDay(state.config.events, dayObj);
      if (existing) {
        state.eventCalendar = existing.calendar === 'lunar' ? 'lunar' : 'solar';
        populateEventSelectors(Number(existing.month), Number(existing.day));
        dom.evLabel.value = existing.label || '';
      } else {
        if (state.eventCalendar === 'lunar') {
          populateEventSelectors(dayObj.lunarMonth, dayObj.lunarDay);
        } else {
          populateEventSelectors(m, d);
        }
        dom.evLabel.value = '';
      }
      activateTab('events');
      syncOverlayHotspots();
      dom.evLabel.focus();
    });

    // 纪念日历法切换 & 表单
    dom.evCalTypeGroup.addEventListener('click', function (e) {
      var btn = e.target.closest('.seg-btn');
      if (!btn) return;
      var nextCal = btn.dataset.evcal;
      if (nextCal === state.eventCalendar) return;
      var curM = Number(dom.evMonth.value) || 1;
      var curD = Number(dom.evDay.value) || 1;
      var prevCal = state.eventCalendar;
      state.eventCalendar = nextCal;
      if (nextCal === 'lunar' && prevCal === 'solar') {
        var info = NS.getDayInfo(curM, curD, curYear());
        populateEventSelectors(info ? info.lunarMonth : 1, info ? info.lunarDay : 1);
      } else if (nextCal === 'solar' && prevCal === 'lunar') {
        var resolved = NS.resolveEventDatesInYear({ calendar: 'lunar', month: curM, day: curD }, curYear());
        populateEventSelectors(resolved.length ? resolved[0].month : (state.month >= 1 ? state.month : 1), resolved.length ? resolved[0].day : 1);
      } else {
        populateEventSelectors(curM, curD);
      }
    });

    dom.evMonth.addEventListener('change', function () {
      populateEventDays(Number(dom.evMonth.value), Number(dom.evDay.value) || 1);
    });
    dom.evDay.addEventListener('change', function () {
      updateLunarPreview();
    });

    dom.btnAddEvent.addEventListener('click', function () {
      var calType = state.eventCalendar;
      var m = Number(dom.evMonth.value);
      var d = Number(dom.evDay.value);
      var label = dom.evLabel.value.trim();
      if (!label) {
        showToast('请输入纪念日文字（如：妈妈生日）', false);
        dom.evLabel.focus();
        return;
      }
      var events = state.config.events || [];
      var existingIdx = events.findIndex(function (x) {
        return (x.calendar === 'lunar' ? 'lunar' : 'solar') === calType &&
          Number(x.month) === m && Number(x.day) === d;
      });
      var entry = {
        id: 'ev_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        calendar: calType,
        month: m,
        day: d,
        label: label,
        color: state.eventColor
      };
      if (existingIdx >= 0) events[existingIdx] = entry;
      else events.push(entry);
      state.config.events = events;
      dom.evLabel.value = '';
      saveCfg();

      if (document.fonts && document.fonts.load) {
        document.fonts.load('400 24px "LXGW WenKai Screen"', label).then(function () {
          scheduleSingleRender();
          if (state.view === 'overview') renderOverviewGrid();
        }).catch(function () {});
      }

      var yr = curYear();
      var matches = NS.resolveEventDatesInYear(entry, yr);
      if (matches.length) {
        state.selectedDay = { month: matches[0].month, day: matches[0].day };
        if (state.month !== matches[0].month) switchMonth(matches[0].month);
        else renderAll();
      } else {
        renderAll();
      }

      if (calType === 'lunar') {
        var lName = (NS.LUNAR_MONTH_NAMES[m] || '') + (NS.LUNAR_DAY_NAMES[d] || '');
        var desc = matches.length
          ? (yr + '年对应 ' + matches.map(function (x) { return x.month + '月' + x.day + '日'; }).join('、'))
          : (yr + '年未包含该日期');
        showToast('已标注农历' + lName + '「' + label + '」（' + desc + '）', false);
      } else {
        showToast('已标注公历 ' + m + '月' + d + '日「' + label + '」', false);
      }
    });

    dom.evLabel.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') dom.btnAddEvent.click();
    });

    dom.eventStyleGroup.addEventListener('click', function (e) {
      var btn = e.target.closest('.seg-btn');
      if (!btn) return;
      state.config.eventStyle = btn.dataset.evstyle;
      saveCfg();
      renderAll();
    });

    // 自定义颜色
    dom.pickWeekend.addEventListener('input', function () {
      state.config.weekendColor = dom.pickWeekend.value;
      saveCfg();
      scheduleSingleRender();
    });
    dom.pickText.addEventListener('input', function () {
      state.config.textColor = dom.pickText.value;
      saveCfg();
      scheduleSingleRender();
    });
    dom.pickPaper.addEventListener('input', function () {
      state.config.paperBg = dom.pickPaper.value;
      saveCfg();
      scheduleSingleRender();
    });

    // 上传自定义本地字体
    dom.btnUploadFont.addEventListener('click', function () { dom.fileFontInput.click(); });
    dom.fileFontInput.addEventListener('change', function () {
      var file = dom.fileFontInput.files && dom.fileFontInput.files[0];
      dom.fileFontInput.value = '';
      if (!file) return;
      if (!global.FontFace) {
        showToast('当前浏览器不支持动态字体加载', false);
        return;
      }
      file.arrayBuffer().then(function (buf) {
        var fam = 'UserCustomFont_' + Date.now();
        var ff = new FontFace(fam, buf);
        return ff.load().then(function (loaded) {
          document.fonts.add(loaded);
          state.config.customFontFamily = fam;
          state.config.customFontName = file.name;
          saveCfg();
          renderAll();
          showToast('已应用本地字体：' + file.name, false);
        });
      }).catch(function () {
        showToast('字体文件解析失败，请使用 .ttf/.otf/.woff2', false);
      });
    });

    // 版式与开关
    dom.titleFormatSelect.addEventListener('change', function () {
      state.config.titleFormat = dom.titleFormatSelect.value;
      saveCfg();
      renderAll();
    });
    dom.weekStartGroup.addEventListener('click', function (e) {
      var btn = e.target.closest('.seg-btn');
      if (!btn) return;
      state.config.weekStart = btn.dataset.weekstart;
      saveCfg();
      renderAll();
    });
    dom.chkSolarTerms.addEventListener('change', function () {
      state.config.showSolarTerms = dom.chkSolarTerms.checked;
      saveCfg();
      renderAll();
    });
    dom.chkTraditional.addEventListener('change', function () {
      state.config.showTraditional = dom.chkTraditional.checked;
      saveCfg();
      renderAll();
    });
    dom.chkSolarFestivals.addEventListener('change', function () {
      state.config.showSolarFestivals = dom.chkSolarFestivals.checked;
      saveCfg();
      renderAll();
    });
    dom.chkIncludeCover.addEventListener('change', function () {
      state.config.includeCoverInExport = dom.chkIncludeCover.checked;
      saveCfg();
      showToast(state.config.includeCoverInExport ? '导出将包含封面页' : '导出仅包含 1–12 月', false);
    });
    dom.chkCropMarks.addEventListener('change', function () {
      state.config.showCropMarks = dom.chkCropMarks.checked;
      saveCfg();
      renderAll();
    });

    // 备份 / 导入 / 重置
    dom.btnExportCfg.addEventListener('click', function () {
      NS.Storage.exportConfigJson(state.config);
      showToast('已导出配置文件', false);
    });
    dom.btnImportCfg.addEventListener('click', function () { dom.fileCfgInput.click(); });
    dom.fileCfgInput.addEventListener('change', function () {
      var file = dom.fileCfgInput.files && dom.fileCfgInput.files[0];
      dom.fileCfgInput.value = '';
      if (!file) return;
      NS.Storage.importConfigJson(file).then(function (cfg) {
        state.config = cfg;
        saveCfg();
        renderAll();
        showToast('已导入配置备份', false);
      }).catch(function () {
        showToast('配置文件格式不正确', false);
      });
    });
    dom.btnResetAll.addEventListener('click', function () {
      if (!global.confirm('确定清空所有已上传配图、纪念日和样式设置，恢复初始状态吗？')) return;
      state.config = NS.getDefaultConfig();
      state.images = {};
      state.imgEls = {};
      state.selectedDay = null;
      saveCfg();
      NS.Storage.clearAllImages().then(function () {
        renderAll();
        showToast('已恢复默认设置', false);
      });
    });

    // 导出按钮
    dom.btnExportPng.addEventListener('click', function () {
      var lbl = state.month === 0 ? '封面' : pad2(state.month) + ' 月';
      showToast('正在导出' + lbl + '高清 PNG...', true);
      NS.Exporter.exportSinglePng(state.month, state.config, state.images, state.imgEls)
        .then(function () { showToast('已导出' + lbl + '高清 PNG', false); })
        .catch(function () { showToast('导出 PNG 失败', false); });
    });

    dom.btnExportZip.addEventListener('click', function () {
      var incCover = state.config.includeCoverInExport !== false;
      NS.Exporter.exportAllPngZip(state.config, state.images, state.imgEls, function (cur, total, msg) {
        showToast(msg + ' (' + cur + '/' + total + ')', true);
      }).then(function () {
        showToast('已导出 ' + (incCover ? '13 张 PNG（含封面）' : '12 张月历 PNG') + ' 压缩包', false);
      }).catch(function () {
        showToast('打包 ZIP 失败', false);
      });
    });

    dom.btnExportPdfA6.addEventListener('click', function () {
      var pages = state.config.includeCoverInExport !== false ? 13 : 12;
      NS.Exporter.exportPdfA6(state.config, state.images, state.imgEls, function (cur, total, msg) {
        showToast(msg + ' (' + cur + '/' + total + ')', true);
      }).then(function () {
        showToast('已导出 A6 单页打印版 PDF（' + pages + ' 页）', false);
      }).catch(function () {
        showToast('导出 A6 PDF 失败', false);
      });
    });

    dom.btnExportPdfA4.addEventListener('click', function () {
      var sheets = state.config.includeCoverInExport !== false ? 4 : 3;
      NS.Exporter.exportPdfA4FourUp(state.config, state.images, state.imgEls, function (cur, total, msg) {
        showToast(msg + ' (' + cur + '/' + total + ')', true);
      }).then(function () {
        showToast('已导出 A4 四拼裁剪版 PDF（' + sheets + ' 页）', false);
      }).catch(function () {
        showToast('导出 A4 四拼 PDF 失败', false);
      });
    });

    setupImageInteraction();
  }

  // === 初始化 ===
  function boot() {
    initStaticControls();
    bindEvents();
    renderAll();

    // 异步恢复 IndexedDB 图片
    NS.Storage.loadAllImages().then(function (map) {
      var keys = Object.keys(map || {});
      if (!keys.length) return;
      state.images = map;
      var tasks = keys.map(function (k) {
        var m = Number(k);
        var rec = map[k];
        if (!rec || !rec.dataUrl) return Promise.resolve();
        return decodeImage(rec.dataUrl).then(function (img) {
          state.imgEls[m] = img;
        }).catch(function () {
          // ignore broken record
        });
      });
      return Promise.all(tasks).then(function () {
        renderAll();
      });
    });

    // 预加载当前年份全部汉字字库分片，并监听字体按需加载完成自动重绘画布
    if (document.fonts) {
      if (document.fonts.addEventListener) {
        document.fonts.addEventListener('loadingdone', function () {
          scheduleSingleRender();
          if (state.view === 'overview') renderOverviewGrid();
        });
      }
      preloadYearFonts(curYear());
      if (document.fonts.ready) {
        document.fonts.ready.then(function () {
          scheduleSingleRender();
          if (state.view === 'overview') renderOverviewGrid();
        });
      }
    }
  }

  // 供调试与自检使用的只读访问器
  NS.App = {
    getState: function () { return state; },
    switchMonth: switchMonth,
    setYear: setYear,
    setView: setView,
    renderAll: renderAll
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
