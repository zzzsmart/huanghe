/* ==========================================================
   河岸线 · 交互脚本
   1. 移动端菜单
   2. 首页轮播
   3. 数据页 SVG 折线图
   4. 滩涂页季节筛选
   5. 灯箱
   6. 返回顶部 + 滚动渐显
   ========================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. 移动端菜单 ---------- */
  var navToggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (navToggle && nav) {
    navToggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        nav.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- 2. 首页轮播 ---------- */
  document.querySelectorAll('[data-carousel]').forEach(function (root) {
    var track = root.querySelector('.carousel-track');
    var slides = root.querySelectorAll('.carousel-slide');
    var dotsBox = root.querySelector('.dots');
    var counter = root.querySelector('.count');
    var arrows = root.querySelectorAll('[data-dir]');
    if (!track || slides.length === 0) return;

    var total = slides.length;
    var index = 0;
    var timer = null;
    var INTERVAL = 4600;

    var dots = [];
    if (dotsBox) {
      for (var i = 0; i < total; i++) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-label', '第 ' + (i + 1) + ' 张');
        b.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
        b.dataset.to = i;
        dotsBox.appendChild(b);
        dots.push(b);
      }
      dotsBox.addEventListener('click', function (e) {
        var t = e.target.closest('button[data-to]');
        if (!t) return;
        go(parseInt(t.dataset.to, 10));
        restart();
      });
    }

    function pad(n) {
      return n < 10 ? '0' + n : '' + n;
    }

    function go(next) {
      index = (next + total) % total;
      track.style.transform = 'translateX(-' + (index * 100 / total) + '%)';
      dots.forEach(function (d, k) {
        d.setAttribute('aria-selected', k === index ? 'true' : 'false');
      });
      if (counter) counter.textContent = pad(index + 1) + ' / ' + pad(total);
    }

    function restart() {
      if (reduceMotion) return;
      clearInterval(timer);
      timer = setInterval(function () { go(index + 1); }, INTERVAL);
    }
    function stop() { clearInterval(timer); }

    arrows.forEach(function (a) {
      a.addEventListener('click', function () {
        go(index + parseInt(a.dataset.dir, 10));
        restart();
      });
    });

    root.addEventListener('mouseenter', stop);
    root.addEventListener('mouseleave', restart);
    root.addEventListener('focusin', stop);
    root.addEventListener('focusout', restart);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { stop(); } else { restart(); }
    });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { go(index - 1); restart(); }
      if (e.key === 'ArrowRight') { go(index + 1); restart(); }
    });

    go(0);
    restart();
  });

  /* ---------- 3. 数据页 SVG 折线图 ---------- */
  var levelData = {
    2023: [88.4, 88.3, 88.5, 88.6, 88.8, 89.1, 89.9, 90.4, 90.1, 89.6, 89.0, 88.6],
    2024: [88.5, 88.4, 88.6, 88.9, 89.2, 89.6, 90.2, 90.6, 90.0, 89.4, 88.9, 88.5],
    2025: [88.3, 88.2, 88.4, 88.5, 88.7, 88.9, 89.4, 89.8, 89.5, 89.1, 88.8, 88.4]
  };

  var chart = document.getElementById('levelChart');
  if (chart) {
    var NS = 'http://www.w3.org/2000/svg';
    var W = 880, H = 340;
    var padL = 58, padR = 18, padT = 26, padB = 46;
    var innerW = W - padL - padR;
    var step = innerW / 11;
    var yMin = 87.8, yMax = 91.2;
    var plotH = H - padT - padB;

    function yOf(v) {
      return padT + (yMax - v) / (yMax - yMin) * plotH;
    }
    function xOf(i) {
      return padL + i * step;
    }
    function el(name, attrs, parent) {
      var n = document.createElementNS(NS, name);
      for (var k in attrs) { n.setAttribute(k, attrs[k]); }
      if (parent) parent.appendChild(n);
      return n;
    }

    var gridG = document.getElementById('chartGrid');
    var plotG = document.getElementById('chartPlot');
    var summary = document.getElementById('chartSummary');
    var compare = document.getElementById('compare');
    var note = document.getElementById('chartNote');

    /* 静态部分：网格、刻度、月份、汛期色带 —— 只画一次 */
    gridG.innerHTML = '';
    plotG.innerHTML = '';

    /* 汛期色带（7—10 月） */
    el('rect', {
      x: xOf(6) - step * 0.5,
      y: padT,
      width: step * 4,
      height: plotH,
      class: 'flood-band'
    }, gridG);

    /* 横向刻度线 + 纵轴数值 */
    [88, 88.5, 89, 89.5, 90, 90.5, 91].forEach(function (v) {
      var y = yOf(v);
      el('line', { x1: padL, y1: y, x2: W - padR, y2: y, class: 'grid-line' }, gridG);
      var t = el('text', {
        x: padL - 12, y: y + 4, class: 'axis-text', 'text-anchor': 'end'
      }, gridG);
      t.textContent = v.toFixed(1);
    });

    /* 横轴月份 */
    for (var m = 0; m < 12; m++) {
      var tx = el('text', {
        x: xOf(m), y: H - 18, class: 'axis-text', 'text-anchor': 'middle'
      }, gridG);
      tx.textContent = (m + 1) + '月';
    }

    /* 纵轴单位 */
    var unit = el('text', {
      x: padL - 12, y: padT - 10, class: 'axis-text', 'text-anchor': 'end'
    }, gridG);
    unit.textContent = '米';

    function render(year) {
      var data = levelData[year];
      if (!data) return;

      plotG.innerHTML = '';

      var pts = data.map(function (v, i) { return [xOf(i), yOf(v)]; });

      /* 面积 */
      var areaD = 'M' + pts[0][0] + ',' + (padT + plotH);
      pts.forEach(function (p) { areaD += 'L' + p[0] + ',' + p[1]; });
      areaD += 'L' + pts[pts.length - 1][0] + ',' + (padT + plotH) + 'Z';
      el('path', { d: areaD, class: 'area' }, plotG);

      /* 折线 */
      var lineD = pts.map(function (p, i) {
        return (i === 0 ? 'M' : 'L') + p[0] + ',' + p[1];
      }).join('');
      el('path', { d: lineD, class: 'line' }, plotG);

      /* 数据点 */
      pts.forEach(function (p, i) {
        var c = el('circle', { cx: p[0], cy: p[1], r: 3.6, class: 'dot' }, plotG);
        var t = el('title', {}, c);
        t.textContent = (i + 1) + ' 月　' + data[i].toFixed(1) + ' 米';
      });

      /* 最高点标注 */
      var maxV = Math.max.apply(null, data);
      var maxI = data.indexOf(maxV);
      var label = el('text', {
        x: pts[maxI][0], y: pts[maxI][1] - 14,
        class: 'axis-text', 'text-anchor': 'middle',
        style: 'fill:#A9722F;font-weight:600'
      }, plotG);
      label.textContent = maxV.toFixed(1) + ' 米';

      /* 摘要 */
      var minV = Math.min.apply(null, data);
      var minI = data.indexOf(minV);
      if (summary) {
        summary.textContent = year + ' 年 · 最高 ' + maxV.toFixed(1) + ' 米（' +
          (maxI + 1) + ' 月），最低 ' + minV.toFixed(1) + ' 米（' + (minI + 1) + ' 月）';
      }

      /* 均值对比 */
      var sum = data.reduce(function (a, b) { return a + b; }, 0);
      var flood = data.slice(6, 10).reduce(function (a, b) { return a + b; }, 0) / 4;
      var rest = (sum - data.slice(6, 10).reduce(function (a, b) { return a + b; }, 0)) / 8;
      if (compare) {
        var cells = compare.querySelectorAll('.cmp b');
        if (cells.length === 3) {
          cells[0].textContent = (sum / 12).toFixed(1) + ' m';
          cells[1].textContent = flood.toFixed(1) + ' m';
          cells[2].textContent = rest.toFixed(1) + ' m';
        }
      }
      if (note && year === 2025) {
        note.textContent = '说明：2025 年数据为课程演示用结构数据，用于验证图表与交互；正式版将替换为黄河水利委员会水文局公布的实测月均值。';
      } else if (note) {
        note.textContent = '说明：' + year + ' 年数据同为课程演示用结构数据，正式版将替换为公开水文年鉴中的实测月均值。';
      }
    }

    var tabs = document.querySelectorAll('.seg button[data-year]');
    tabs.forEach(function (btn) {
      btn.addEventListener('click', function () {
        tabs.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
        btn.setAttribute('aria-pressed', 'true');
        render(btn.dataset.year);
      });
    });

    render('2025');
  }

  /* ---------- 4. 滩涂页季节筛选 ---------- */
  var wall = document.getElementById('wall');
  var filters = document.querySelectorAll('.filter button[data-season]');
  if (wall && filters.length) {
    var figures = wall.querySelectorAll('figure');
    filters.forEach(function (btn) {
      btn.addEventListener('click', function () {
        filters.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
        btn.setAttribute('aria-pressed', 'true');
        var want = btn.dataset.season;
        figures.forEach(function (fig) {
          var show = want === 'all' || fig.dataset.season === want;
          fig.hidden = !show;
        });
      });
    });
  }

  /* ---------- 5. 灯箱 ---------- */
  var box = document.getElementById('lightbox');
  if (box && wall) {
    var boxImg = document.getElementById('lightboxImg');
    var boxCap = document.getElementById('lightboxCap');
    var closeBtn = box.querySelector('.lightbox-close');
    var lastFocus = null;

    function openBox(fig) {
      var img = fig.querySelector('img');
      var cap = fig.querySelector('figcaption b');
      lastFocus = fig.querySelector('img');
      boxImg.src = img.src;
      boxImg.alt = img.alt;
      boxCap.textContent = cap ? cap.textContent : '';
      box.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }
    function closeBox() {
      box.classList.remove('is-open');
      document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    }

    wall.addEventListener('click', function (e) {
      var fig = e.target.closest('figure');
      if (fig) openBox(fig);
    });
    if (closeBtn) closeBtn.addEventListener('click', closeBox);
    box.addEventListener('click', function (e) {
      if (e.target === box) closeBox();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && box.classList.contains('is-open')) closeBox();
    });
  }

  /* ---------- 6. 返回顶部 ---------- */
  var toTop = document.querySelector('.to-top');
  if (toTop) {
    window.addEventListener('scroll', function () {
      toTop.classList.toggle('show', window.scrollY > 640);
    }, { passive: true });
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ---------- 7. 滚动渐显 ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if (revealEls.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) { el.classList.add('in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('in');
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.14 });
      revealEls.forEach(function (el) { io.observe(el); });
    }
  }

})();