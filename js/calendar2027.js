/* 1902–2100 通用公历/农历/二十四节气/传统与公历节日引擎
 * - 1901–2100 农历表由 .NET ChineseLunisolarCalendar 生成（精确涵盖闰月与大小月）
 * - 二十四节气采用 Jean Meeus 天文黄经算法按北京时间（UTC+8）实时计算
 */
(function (global) {
  'use strict';

  var NS = global.Cal2027 = global.Cal2027 || {};

  NS.MIN_YEAR = 1902;
  NS.MAX_YEAR = 2100;
  NS.YEAR = 2027;
  NS.MONTH_NAMES_EN = ['','January','February','March','April','May','June','July','August','September','October','November','December'];
  NS.MONTH_NAMES_ZH = ['','一月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月'];
  NS.WEEKDAYS_MON = ['MON','TUE','WED','THU','FRI','SAT','SUN'];
  NS.WEEKDAYS_SUN = ['SUN','MON','TUE','WED','THU','FRI','SAT'];
  NS.SEASON_TITLES = [
    '星夜向日葵',
    '踏雪寻梅', '暖灯迎春', '桃花春风', '烟雨江南',
    '初夏新绿', '荷风盛夏', '晴空流云', '仲夏星夜',
    '秋月桂香', '红叶满山', '银杏初冬', '冬日松雪'
  ];

  var STEMS = '甲乙丙丁戊己庚辛壬癸';
  var BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
  var ZODIACS = '鼠牛虎兔龙蛇马羊猴鸡狗猪';
  var LUNAR_MONTHS = ['','正月','二月','三月','四月','五月','六月','七月','八月','九月','十月','冬月','腊月'];
  var LUNAR_DAYS = ['','初一','初二','初三','初四','初五','初六','初七','初八','初九','初十',
                    '十一','十二','十三','十四','十五','十六','十七','十八','十九','二十',
                    '廿一','廿二','廿三','廿四','廿五','廿六','廿七','廿八','廿九','三十'];
  NS.LUNAR_MONTH_NAMES = LUNAR_MONTHS;
  NS.LUNAR_DAY_NAMES = LUNAR_DAYS;

  // [sfMonth, sfDay, leapIdx(0=无, >0=当年第leapIdx个月为闰月), daysBitmask(bit i=1表示第i+1月为30天)]
  var LUNAR_BASE_YEAR = 1901;
  var LUNAR_TABLE = [
    [2,19,0,1874],[2,8,0,3749],[1,29,6,5706],[2,16,0,1611],[2,4,0,2715],[1,25,5,5462],[2,13,0,1386],[2,2,0,2905],[1,22,3,5970],[2,10,0,1874],[1,30,7,6949],[2,18,0,2853],[2,6,0,2635],[1,26,6,5291],[2,14,0,685],[2,3,0,1387],[1,23,3,2921],[2,11,0,3497],[2,1,8,7570],[2,20,0,3730],[2,8,0,3365],[1,28,6,6733],[2,16,0,2646],[2,5,0,694],[1,24,5,5557],[2,13,0,1748],[2,2,0,3753],[1,23,3,7826],[2,10,0,3730],[1,30,7,3366],[2,17,0,1323],[2,6,0,2647],[1,26,6,4790],[2,14,0,2906],[2,4,0,1748],[1,24,4,3785],[2,11,0,1865],[1,31,8,5779],[2,19,0,2707],[2,8,0,1323],[1,27,7,2651],[2,15,0,2733],[2,5,0,1386],[1,25,5,6997],[2,13,0,2980],[2,2,0,2889],[1,22,3,6803],[2,10,0,2709],[1,29,8,5421],[2,17,0,1334],[2,6,0,2733],[1,27,6,5546],[2,14,0,1458],[2,3,0,3493],[1,24,4,7498],[2,12,0,3402],[1,31,9,2709],[2,18,0,2711],[2,8,0,1366],[1,28,7,2741],[2,15,0,2773],[2,5,0,1746],[1,25,5,3749],[2,13,0,3749],[2,2,0,1610],[1,21,4,3223],[2,9,0,2715],[1,30,8,5466],[2,17,0,1386],[2,6,0,2921],[1,27,6,5970],[2,15,0,2898],[2,3,0,2853],[1,23,5,5707],[2,11,0,2635],[1,31,9,5291],[2,18,0,685],[2,7,0,1389],[1,28,7,2921],[2,16,0,3497],[2,5,0,3474],[1,25,5,7461],[2,13,0,3365],[2,2,11,6733],[2,20,0,2646],[2,9,0,694],[1,29,7,1461],[2,17,0,1749],[2,6,0,3753],[1,27,6,7826],[2,15,0,3730],[2,4,0,3366],[1,23,4,2646],[2,10,0,2647],[1,31,9,5334],[2,19,0,858],[2,7,0,1749],[1,28,6,5833],[2,16,0,1865],[2,5,0,1683],[1,24,5,5419],[2,12,0,1323],[2,1,0,2651],[1,22,3,5466],[2,9,0,1386],[1,29,8,6997],[2,18,0,2980],[2,7,0,2889],[1,26,6,6803],[2,14,0,2709],[2,3,0,1325],[1,23,5,2733],[2,10,0,2741],[1,31,10,5546],[2,19,0,1490],[2,8,0,3493],[1,28,7,7498],[2,16,0,3402],[2,5,0,3221],[1,25,5,5422],[2,12,0,1366],[2,1,0,2741],[1,22,3,5554],[2,10,0,1746],[1,29,7,3749],[2,17,0,1829],[2,6,0,1611],[1,26,6,3223],[2,13,0,3243],[2,3,0,1370],[1,23,4,2774],[2,11,0,2921],[1,31,12,5970],[2,19,0,2898],[2,8,0,2853],[1,28,7,6731],[2,15,0,2635],[2,4,0,1195],[1,24,6,1371],[2,12,0,1453],[2,1,0,2922],[1,22,3,6994],[2,10,0,3474],[1,30,8,7461],[2,17,0,3365],[2,6,0,2645],[1,26,6,5293],[2,14,0,1206],[2,2,0,1461],[1,23,4,3498],[2,11,0,3785],[2,1,9,7826],[2,19,0,3730],[2,8,0,3366],[1,28,7,2646],[2,15,0,2647],[2,4,0,1238],[1,24,5,1749],[2,12,0,1877],[2,2,0,1865],[1,21,4,3731],[2,9,0,1683],[1,29,8,5419],[2,17,0,1323],[2,5,0,2651],[1,26,6,5466],[2,14,0,1386],[2,3,0,2917],[1,23,5,5962],[2,11,0,2890],[1,31,9,6805],[2,19,0,2709],[2,7,0,1325],[1,27,7,2733],[2,15,0,2741],[2,5,0,1450],[1,24,5,2981],[2,12,0,3493],[2,2,0,3402],[1,22,4,7317],[2,9,0,3222],[1,29,8,6478],[2,17,0,1366],[2,6,0,2741],[1,26,6,5554],[2,14,0,1746],[2,3,0,3749],[1,24,5,3658],[2,10,0,1611],[1,30,9,3223],[2,18,0,1195],[2,7,0,1371],[1,27,7,2774],[2,15,0,2922],[2,5,0,1874],[1,25,5,5925],[2,12,0,2853],[2,1,0,2699],[1,21,3,5275],[2,9,0,1195]
  ];

  var SOLAR_TERM_NAMES = [
    '小寒','大寒','立春','雨水','惊蛰','春分',
    '清明','谷雨','立夏','小满','芒种','夏至',
    '小暑','大暑','立秋','处暑','白露','秋分',
    '寒露','霜降','立冬','小雪','大雪','冬至'
  ];

  var FIXED_SOLAR_FESTIVALS = {
    '01-01':'元旦', '02-14':'情人节', '03-08':'妇女节', '03-12':'植树节',
    '05-01':'劳动节', '05-04':'青年节', '06-01':'儿童节', '07-01':'建党节',
    '08-01':'建军节', '09-10':'教师节', '10-01':'国庆节', '12-24':'平安夜', '12-25':'圣诞节'
  };

  var LUNAR_FESTIVALS = {
    '12-8':'腊八节', '12-23':'小年',
    '1-1':'春节', '1-15':'元宵节', '2-2':'龙抬头',
    '5-5':'端午节', '7-7':'七夕', '7-15':'中元节',
    '8-15':'中秋节', '9-9':'重阳节'
  };

  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function normYear(y) {
    var n = parseInt(y, 10);
    if (isNaN(n)) n = 2027;
    if (n < NS.MIN_YEAR) return NS.MIN_YEAR;
    if (n > NS.MAX_YEAR) return NS.MAX_YEAR;
    return n;
  }

  function normDeg(d) {
    d = d % 360;
    return d < 0 ? d + 360 : d;
  }

  function angleDiff(a, b) {
    var d = (a - b) % 360;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    return d;
  }

  // Jean Meeus 太阳视黄经（度）
  function sunApparentLon(jde) {
    var T = (jde - 2451545.0) / 36525.0;
    var deg2rad = Math.PI / 180;
    var L0 = normDeg(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
    var M = normDeg(357.52911 + 35999.05029 * T - 0.0001537 * T * T) * deg2rad;
    var C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M)
          + (0.019993 - 0.000101 * T) * Math.sin(2 * M)
          + 0.000289 * Math.sin(3 * M);
    var trueLon = L0 + C;
    var omega = (125.04 - 1934.136 * T) * deg2rad;
    return normDeg(trueLon - 0.00569 - 0.00478 * Math.sin(omega));
  }

  // ΔT (TT - UT) 秒数近似（Espenak-Meeus 多项式）
  function deltaTSeconds(year) {
    if (year >= 2005 && year <= 2050) {
      var t = year - 2000;
      return 62.92 + 0.32217 * t + 0.005589 * t * t;
    }
    if (year > 2050 && year <= 2150) {
      var t2 = (year - 1820) / 100;
      return -20 + 32 * t2 * t2 - 0.5628 * (2150 - year);
    }
    if (year >= 1986 && year < 2005) {
      var t3 = year - 2000;
      return 63.86 + 0.3345 * t3 - 0.060374 * t3 * t3 + 0.0017275 * t3 * t3 * t3 + 0.000651814 * Math.pow(t3, 4);
    }
    if (year >= 1961 && year < 1986) {
      var t4 = year - 1975;
      return 45.45 + 1.067 * t4 - t4 * t4 / 260 - t4 * t4 * t4 / 718;
    }
    if (year >= 1941 && year < 1961) {
      var t5 = year - 1950;
      return 29.07 + 0.407 * t5 - t5 * t5 / 233 + t5 * t5 * t5 / 2547;
    }
    if (year >= 1920 && year < 1941) {
      var t6 = year - 1920;
      return 21.20 + 0.84493 * t6 - 0.076100 * t6 * t6 + 0.0020936 * t6 * t6 * t6;
    }
    var t7 = year - 1900;
    return -2.79 + 1.494119 * t7 - 0.0598939 * t7 * t7 + 0.0061966 * t7 * t7 * t7 - 0.000197 * Math.pow(t7, 4);
  }

  function jdToGregorian(jd) {
    var z = Math.floor(jd + 0.5);
    var a;
    if (z < 2299161) {
      a = z;
    } else {
      var alpha = Math.floor((z - 1867216.25) / 36524.25);
      a = z + 1 + alpha - Math.floor(alpha / 4);
    }
    var b = a + 1524;
    var c = Math.floor((b - 122.1) / 365.25);
    var d = Math.floor(365.25 * c);
    var e = Math.floor((b - d) / 30.6001);
    var day = b - d - Math.floor(30.6001 * e);
    var month = e < 14 ? e - 1 : e - 13;
    var year = month > 2 ? c - 4716 : c - 4715;
    return { year: year, month: month, day: day };
  }

  function utcDateToJd(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    var a = Math.floor(y / 100);
    var b = 2 - a + Math.floor(a / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524.5;
  }

  function computeSolarTerms(year) {
    var map = {};
    var jan1Jd = utcDateToJd(year, 1, 1);
    var dtDays = deltaTSeconds(year) / 86400.0;
    for (var k = 0; k < 24; k++) {
      var target = normDeg(285 + k * 15);
      var jde = jan1Jd + 4.5 + k * 15.2184;
      for (var iter = 0; iter < 8; iter++) {
        var lam = sunApparentLon(jde);
        var diff = angleDiff(target, lam);
        if (Math.abs(diff) < 1e-6) break;
        jde += diff / 0.98564736;
      }
      var jdBjt = jde - dtDays + 8.0 / 24.0;
      var g = jdToGregorian(jdBjt);
      if (g.year === year) {
        map[pad2(g.month) + '-' + pad2(g.day)] = SOLAR_TERM_NAMES[k];
      }
    }
    return map;
  }

  function getLunarYearStartDayNum(ly) {
    var entry = LUNAR_TABLE[ly - LUNAR_BASE_YEAR];
    return Math.floor(Date.UTC(ly, entry[0] - 1, entry[1]) / 86400000);
  }

  function getLunarInfoForDayNum(dayNum, approxYear) {
    var ly = approxYear;
    if (dayNum < getLunarYearStartDayNum(ly)) ly -= 1;
    var entry = LUNAR_TABLE[ly - LUNAR_BASE_YEAR];
    var startNum = Math.floor(Date.UTC(ly, entry[0] - 1, entry[1]) / 86400000);
    var offset = dayNum - startNum;
    var leapIdx = entry[2];
    var mask = entry[3];
    var totalMonths = leapIdx > 0 ? 13 : 12;

    for (var idx = 1; idx <= totalMonths; idx++) {
      var dim = (mask & (1 << (idx - 1))) ? 30 : 29;
      if (offset < dim) {
        var isLeap = (leapIdx > 0 && idx === leapIdx);
        var realMonth = (leapIdx > 0 && idx >= leapIdx) ? idx - 1 : idx;
        var lunarDay = offset + 1;
        var monthName = (isLeap ? '闰' : '') + LUNAR_MONTHS[realMonth];
        var dayName = LUNAR_DAYS[lunarDay];
        return {
          lunarYear: ly,
          lunarMonth: realMonth,
          lunarDay: lunarDay,
          isLeap: isLeap,
          daysInMonth: dim,
          lunarMonthName: monthName,
          lunarDayName: dayName
        };
      }
      offset -= dim;
    }
    return null;
  }

  NS.getGanZhiZodiac = function (year) {
    var y = normYear(year);
    var idx = ((y - 4) % 60 + 60) % 60;
    return STEMS[idx % 10] + BRANCHES[idx % 12] + ZODIACS[idx % 12] + '年';
  };

  NS.getLunarYearLabel = NS.getGanZhiZodiac;

  var CACHE = {};

  NS.getYearData = function (year) {
    var y = normYear(year);
    if (CACHE[y]) return CACHE[y];

    var terms = computeSolarTerms(y);
    var days = [];
    var byMonth = {};
    var byKey = {};
    var curNum = Math.floor(Date.UTC(y, 0, 1) / 86400000);
    var endNum = Math.floor(Date.UTC(y, 11, 31) / 86400000);

    for (var n = curNum; n <= endNum; n++) {
      var dt = new Date(n * 86400000);
      var m = dt.getUTCMonth() + 1;
      var d = dt.getUTCDate();
      var dow = dt.getUTCDay();
      var mmdd = pad2(m) + '-' + pad2(d);
      var li = getLunarInfoForDayNum(n, y);

      var st = terms[mmdd] || '';
      var sf = FIXED_SOLAR_FESTIVALS[mmdd] || '';
      if (!sf && m === 5 && dow === 0 && d >= 8 && d <= 14) sf = '母亲节';
      if (!sf && m === 6 && dow === 0 && d >= 15 && d <= 21) sf = '父亲节';

      var tf = '';
      if (li && !li.isLeap) {
        if (li.lunarMonth === 12 && li.lunarDay === li.daysInMonth) {
          tf = '除夕';
        } else {
          tf = LUNAR_FESTIVALS[li.lunarMonth + '-' + li.lunarDay] || '';
        }
      }

      var lunarText = li ? (li.lunarDay === 1 ? li.lunarMonthName : li.lunarDayName) : '';
      var obj = {
        date: y + '-' + mmdd,
        year: y,
        month: m,
        day: d,
        dow: dow,
        lunarYear: li ? li.lunarYear : y,
        lunarMonth: li ? li.lunarMonth : 1,
        lunarDay: li ? li.lunarDay : 1,
        isLeap: li ? li.isLeap : false,
        daysInLunarMonth: li ? li.daysInMonth : 30,
        lunarMonthName: li ? li.lunarMonthName : '',
        lunarDayName: li ? li.lunarDayName : '',
        lunarText: lunarText,
        solarTerm: st,
        traditional: tf,
        solarFestival: sf
      };
      days.push(obj);
      if (!byMonth[m]) byMonth[m] = [];
      byMonth[m].push(obj);
      byKey[m + '-' + d] = obj;
    }

    var yd = {
      year: y,
      lunarYearLabel: NS.getGanZhiZodiac(y),
      days: days,
      byMonth: byMonth,
      byKey: byKey
    };
    CACHE[y] = yd;
    return yd;
  };

  // 向后兼容字段
  var d2027 = NS.getYearData(2027);
  NS.LUNAR_YEAR_LABEL = d2027.lunarYearLabel;
  NS.DATA_2027 = d2027.days;
  NS.DAYS_BY_KEY = d2027.byKey;

  NS.getMonthDays = function (month, year) {
    return NS.getYearData(year || NS.YEAR).byMonth[month] || [];
  };

  NS.getDayInfo = function (month, day, year) {
    return NS.getYearData(year || NS.YEAR).byKey[month + '-' + day] || null;
  };

  NS.buildMonthGrid = function (month, weekStart, year) {
    var days = NS.getMonthDays(month, year);
    if (!days.length) return { headers: NS.WEEKDAYS_MON, rows: [] };
    var isSun = weekStart === 'sun';
    var headers = isSun ? NS.WEEKDAYS_SUN.slice() : NS.WEEKDAYS_MON.slice();
    var firstDow = days[0].dow;
    var offset = isSun ? firstDow : (firstDow + 6) % 7;

    var cells = [];
    for (var p = 0; p < offset; p++) cells.push(null);
    for (var i = 0; i < days.length; i++) cells.push(days[i]);
    while (cells.length % 7 !== 0) cells.push(null);

    var rows = [];
    for (var r = 0; r < cells.length; r += 7) {
      rows.push(cells.slice(r, r + 7));
    }
    return { headers: headers, rows: rows };
  };

  NS.resolveDaySubLabel = function (dayObj, options, customEvent) {
    options = options || {};
    var showTraditional = options.showTraditional !== false;
    var showSolarTerms = options.showSolarTerms !== false;
    var showSolarFestivals = options.showSolarFestivals !== false;

    if (customEvent && customEvent.label) {
      return { text: customEvent.label, kind: 'custom' };
    }
    if (showTraditional && dayObj.traditional) {
      return { text: dayObj.traditional, kind: 'traditional' };
    }
    if (showSolarTerms && dayObj.solarTerm) {
      return { text: dayObj.solarTerm, kind: 'solarTerm' };
    }
    if (showSolarFestivals && dayObj.solarFestival) {
      return { text: dayObj.solarFestival, kind: 'solarFestival' };
    }
    return { text: dayObj.lunarText, kind: 'lunar' };
  };

  NS.matchEventToDay = function (ev, dayObj) {
    if (!ev || !dayObj) return false;
    var calType = ev.calendar === 'lunar' ? 'lunar' : 'solar';
    if (calType === 'solar') {
      return Number(ev.month) === dayObj.month && Number(ev.day) === dayObj.day;
    }
    if (dayObj.isLeap) return false;
    var em = Number(ev.month);
    var ed = Number(ev.day);
    if (em !== dayObj.lunarMonth) return false;
    if (ed === dayObj.lunarDay) return true;
    // 若设为农历三十且当年该月为小月（29天），自动落在廿九
    if (ed === 30 && dayObj.lunarDay === 29 && dayObj.daysInLunarMonth === 29) return true;
    return false;
  };

  NS.findCustomEventForDay = function (events, dayObj) {
    if (!events || !events.length || !dayObj) return null;
    for (var i = 0; i < events.length; i++) {
      if (NS.matchEventToDay(events[i], dayObj)) return events[i];
    }
    return null;
  };

  NS.resolveEventDatesInYear = function (ev, year) {
    var yd = NS.getYearData(year || NS.YEAR);
    var matches = [];
    for (var i = 0; i < yd.days.length; i++) {
      if (NS.matchEventToDay(ev, yd.days[i])) matches.push(yd.days[i]);
    }
    return matches;
  };

  NS.getDayTooltip = function (dayObj, customEvent) {
    var yr = dayObj.year || NS.YEAR;
    var parts = [yr + '年' + dayObj.month + '月' + dayObj.day + '日'];
    var wk = ['周日','周一','周二','周三','周四','周五','周六'][dayObj.dow];
    parts[0] += ' ' + wk;
    parts.push('农历' + dayObj.lunarMonthName + dayObj.lunarDayName);
    if (dayObj.solarTerm) parts.push(dayObj.solarTerm);
    if (dayObj.traditional) parts.push(dayObj.traditional);
    if (dayObj.solarFestival) parts.push(dayObj.solarFestival);
    if (customEvent && customEvent.label) {
      parts.push((customEvent.calendar === 'lunar' ? '农历纪念日：' : '纪念日：') + customEvent.label);
    }
    return parts.join(' · ');
  };
})(window);