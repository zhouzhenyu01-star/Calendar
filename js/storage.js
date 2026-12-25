/* 本地持久化层：IndexedDB 保存12个月高分辨率图片，localStorage 保存配色/排版/纪念日配置 */
(function (global) {
  'use strict';

  var NS = global.Cal2027 = global.Cal2027 || {};

  var CONFIG_KEY = 'cal2027_studio_config_v1';
  var DB_NAME = 'Cal2027StudioDB';
  var DB_VERSION = 1;
  var STORE_NAME = 'monthImages';

  NS.THEMES = [
    {
      id: 'salt_blue',
      name: '海盐晴蓝',
      desc: '还原参考图',
      paperBg: '#ffffff',
      textColor: '#1f1f1f',
      weekendColor: '#4a7ba7',
      eventColor: '#d96b6b'
    },
    {
      id: 'warm_cream',
      name: '暖米落日',
      desc: '温柔复古纸',
      paperBg: '#fbf7f0',
      textColor: '#362e29',
      weekendColor: '#c66c4c',
      eventColor: '#b84a39'
    },
    {
      id: 'matcha',
      name: '抹茶森绿',
      desc: '清新植物感',
      paperBg: '#fcfcf7',
      textColor: '#253129',
      weekendColor: '#4f7d5a',
      eventColor: '#c8724b'
    },
    {
      id: 'morandi_purple',
      name: '雾霭紫藤',
      desc: '淡雅莫兰迪',
      paperBg: '#faf8fb',
      textColor: '#2d2833',
      weekendColor: '#766196',
      eventColor: '#c96f89'
    },
    {
      id: 'ink_minimal',
      name: '水墨极简',
      desc: '黑白朱砂印',
      paperBg: '#ffffff',
      textColor: '#1a1a1a',
      weekendColor: '#666666',
      eventColor: '#c2463a'
    }
  ];

  NS.FONTS = [
    {
      id: 'handwritten',
      name: '手写清甜（默认）',
      en: '"Patrick Hand", "LXGW WenKai Screen", "Segoe Print", "Comic Sans MS", cursive',
      zh: '"LXGW WenKai Screen", "LXGW WenKai", "STKaiti", "KaiTi", "YouYuan", "Microsoft YaHei", sans-serif'
    },
    {
      id: 'cute',
      name: '软萌圆体',
      en: '"ZCOOL KuaiLe", "Patrick Hand", "Comic Sans MS", "YouYuan", sans-serif',
      zh: '"ZCOOL KuaiLe", "YouYuan", "Microsoft YaHei", sans-serif'
    },
    {
      id: 'calligraphy',
      name: '温润楷书',
      en: '"LXGW WenKai Screen", "Segoe Print", "Georgia", serif',
      zh: '"Ma Shan Zheng", "LXGW WenKai Screen", "STKaiti", "KaiTi", "Noto Serif SC", serif'
    },
    {
      id: 'minimal',
      name: '极简现代',
      en: '"Segoe UI", "Helvetica Neue", "Noto Sans SC", sans-serif',
      zh: '"Noto Sans SC", "Microsoft YaHei", "Segoe UI", sans-serif'
    }
  ];

  NS.EVENT_COLORS = [
    '#d96b6b', '#e28e54', '#5b8fb9', '#6aa37a', '#8c6fb0', '#c96b96'
  ];

  NS.getDefaultConfig = function () {
    return {
      year: 2027,
      themeId: 'salt_blue',
      paperBg: '#ffffff',
      textColor: '#1f1f1f',
      weekendColor: '#4a7ba7',
      eventColor: '#d96b6b',
      eventStyle: 'ring', // 'ring' | 'dot' | 'pill'
      fontId: 'handwritten',
      customFontFamily: '',
      customFontName: '',
      titleFormat: 'month_slash', // 'month_slash' | 'year_month' | 'month_year'
      weekStart: 'mon', // 'mon' | 'sun'
      orientation: 'portrait', // 'portrait' (105×148mm) | 'landscape' (148×105mm 左画右历)
      imageRatio: 'ref', // 'auto' | '4:5' | '1:1' | '4:3' | 'ref'
      imageFit: 'cover', // 'cover' | 'contain'
      imageRadius: 0, // 0 | 12 | 24 (on 1240px/1748px canvas)
      showSolarTerms: true,
      showTraditional: true,
      showSolarFestivals: true,
      showCropMarks: false,
      coverLayout: 'split', // 'split' (左画右字/上画下字) | 'fullbleed' (满版海报)
      coverArtStyle: 'editorial_serif', // 'editorial_serif' | 'stacked_poster' | 'deco_gold' | 'hand_brush'
      coverYearText: '2027',
      coverSubtitle: 'VINCENT · 丁未羊年',
      coverColophon: 'JAN — DEC · 2027',
      coverAccentColor: '',
      includeCoverInExport: true,
      events: []
    };
  };

  function openDb() {
    return new Promise(function (resolve, reject) {
      if (!global.indexedDB) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      var req = global.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function (e) {
        var db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'month' });
        }
      };
      req.onsuccess = function (e) { resolve(e.target.result); };
      req.onerror = function (e) { reject(e.target.error || new Error('DB open failed')); };
    });
  }

  var memoryImages = {};
  var dbPromise = null;
  function getDb() {
    if (!dbPromise) dbPromise = openDb().catch(function () { return null; });
    return dbPromise;
  }

  NS.Storage = {
    loadConfig: function () {
      var def = NS.getDefaultConfig();
      try {
        var raw = global.localStorage.getItem(CONFIG_KEY);
        if (!raw) return def;
        var parsed = JSON.parse(raw);
        return Object.assign(def, parsed, {
          events: Array.isArray(parsed.events) ? parsed.events : []
        });
      } catch (e) {
        return def;
      }
    },

    saveConfig: function (cfg) {
      try {
        global.localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
      } catch (e) {
        // ignore quota/private-mode errors
      }
    },

    saveMonthImage: function (month, record) {
      memoryImages[month] = record;
      return getDb().then(function (db) {
        if (!db) return;
        return new Promise(function (resolve) {
          var tx = db.transaction(STORE_NAME, 'readwrite');
          var store = tx.objectStore(STORE_NAME);
          store.put(Object.assign({ month: month }, record));
          tx.oncomplete = function () { resolve(); };
          tx.onerror = function () { resolve(); };
        });
      });
    },

    deleteMonthImage: function (month) {
      delete memoryImages[month];
      return getDb().then(function (db) {
        if (!db) return;
        return new Promise(function (resolve) {
          var tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).delete(month);
          tx.oncomplete = function () { resolve(); };
          tx.onerror = function () { resolve(); };
        });
      });
    },

    clearAllImages: function () {
      memoryImages = {};
      return getDb().then(function (db) {
        if (!db) return;
        return new Promise(function (resolve) {
          var tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).clear();
          tx.oncomplete = function () { resolve(); };
          tx.onerror = function () { resolve(); };
        });
      });
    },

    loadAllImages: function () {
      return getDb().then(function (db) {
        if (!db) return Object.assign({}, memoryImages);
        return new Promise(function (resolve) {
          var tx = db.transaction(STORE_NAME, 'readonly');
          var req = tx.objectStore(STORE_NAME).getAll();
          req.onsuccess = function () {
            var map = {};
            var rows = req.result || [];
            for (var i = 0; i < rows.length; i++) {
              map[rows[i].month] = rows[i];
              memoryImages[rows[i].month] = rows[i];
            }
            resolve(map);
          };
          req.onerror = function () { resolve(Object.assign({}, memoryImages)); };
        });
      });
    },

    exportConfigJson: function (cfg) {
      var blob = new Blob([JSON.stringify(cfg, null, 2)], { type: 'application/json;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = ((cfg && cfg.year) || 2027) + '-A6月历配置备份.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    },

    importConfigJson: function (file) {
      return new Promise(function (resolve, reject) {
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var data = JSON.parse(String(reader.result));
            var merged = Object.assign(NS.getDefaultConfig(), data);
            if (!Array.isArray(merged.events)) merged.events = [];
            resolve(merged);
          } catch (err) {
            reject(err);
          }
        };
        reader.onerror = function () { reject(new Error('文件读取失败')); };
        reader.readAsText(file, 'utf-8');
      });
    }
  };
})(window);
