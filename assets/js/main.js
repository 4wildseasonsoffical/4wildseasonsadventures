
(function () {
  'use strict';
  var doc = document, body = doc.body;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  window.addEventListener('load', function () {
    body.classList.remove('is-loading');
    body.classList.add('is-ready');
  });
  setTimeout(function () { body.classList.remove('is-loading'); body.classList.add('is-ready'); }, 1600);

  var header = doc.getElementById('siteHeader');
  var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 40); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  var toggle = doc.getElementById('navToggle'), nav = doc.getElementById('mainNav');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      body.classList.toggle('nav-open', open);
      toggle.setAttribute('aria-expanded', open);
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) { nav.classList.remove('open'); body.classList.remove('nav-open'); toggle.setAttribute('aria-expanded', 'false'); }
    });
  }

  var hero = doc.querySelector('.hero');
  if (hero) {
    var slides = hero.querySelectorAll('.hero-slide');
    var dots = hero.querySelectorAll('.hero-dots button');
    var idx = 0, timer = null, delay = 6200;
    function go(n) {
      idx = (n + slides.length) % slides.length;
      slides.forEach(function (s, i) { s.classList.toggle('active', i === idx); });
      dots.forEach(function (d, i) { d.classList.toggle('active', i === idx); });
    }
    function play() { if (!reduced) { timer = setInterval(function () { go(idx + 1); }, delay); } }
    function stop() { clearInterval(timer); }
    dots.forEach(function (d, i) { d.addEventListener('click', function () { stop(); go(i); play(); }); });
    hero.addEventListener('mouseenter', stop);
    hero.addEventListener('mouseleave', play);
    var x0 = null;
    hero.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 46) { stop(); go(idx + (dx < 0 ? 1 : -1)); play(); }
      x0 = null;
    }, { passive: true });
    go(0); play();
  }

  var io = new IntersectionObserver(function (es) {
    es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  doc.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });

  var cio = new IntersectionObserver(function (es) {
    es.forEach(function (en) {
      if (!en.isIntersecting) return;
      var el = en.target, end = parseInt(el.getAttribute('data-count'), 10), t0 = null;
      if (reduced) { el.textContent = end + (el.getAttribute('data-suffix') || ''); cio.unobserve(el); return; }
      function step(ts) {
        if (!t0) t0 = ts;
        var p = Math.min((ts - t0) / 1600, 1);
        el.textContent = Math.round(end * (0.2 + 0.8 * p * p)) + (el.getAttribute('data-suffix') || '');
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step); cio.unobserve(el);
    });
  }, { threshold: 0.5 });
  doc.querySelectorAll('[data-count]').forEach(function (el) { cio.observe(el); });

  doc.querySelectorAll('.js-year').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  doc.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download') || a.href.startsWith('mailto') ||
        a.href.startsWith('tel') || a.href.startsWith('https://wa.me') || a.href.startsWith('#')) return;
    var url = new URL(a.href);
    if (url.origin !== location.origin || url.pathname === location.pathname) return;
    e.preventDefault();
    body.classList.add('is-leaving');
    setTimeout(function () { location.href = a.href; }, 320);
  });

  doc.querySelectorAll('.marquee-track').forEach(function (t) { t.innerHTML += t.innerHTML; });

  var lb = doc.createElement('div');
  lb.className = 'lightbox'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-label', 'Image preview');
  lb.innerHTML = '<button class="lb-x" aria-label="Close">&times;</button><img alt="">';
  doc.body.appendChild(lb);
  var lbImg = lb.querySelector('img');
  doc.addEventListener('click', function (e) {
    var fig = e.target.closest('.masonry figure, .lightbox-img');
    if (fig) {
      var img = fig.querySelector('img');
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt || '';
      lb.classList.add('open');
    } else if (e.target.closest('.lb-x') || e.target === lb) { lb.classList.remove('open'); }
  });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') lb.classList.remove('open'); });

  doc.querySelectorAll('[data-map]').forEach(function (el) {
    el.addEventListener('click', function () {
      var src = el.getAttribute('data-map');
      el.innerHTML = '<iframe title="4 Wild Seasons Adventures location map" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="' + src + '"></iframe>';
    }, { once: true });
  });

  doc.querySelectorAll('[data-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var val = btn.getAttribute('data-filter');
      doc.querySelectorAll('[data-filter]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      doc.querySelectorAll('[data-region]').forEach(function (card) {
        var show = val === 'all' || card.getAttribute('data-region') === val;
        card.style.display = show ? '' : 'none';
      });
    });
  });

  var form = doc.getElementById('contactForm');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = doc.getElementById('formMsg');
      msg.className = 'form-msg'; msg.textContent = 'Sending your request…';
      var data = new FormData(form);
      fetch(form.action, { method: 'POST', body: data })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (res.ok) { msg.className = 'form-msg ok'; msg.textContent = res.msg; form.reset(); }
          else { msg.className = 'form-msg err'; msg.textContent = res.msg || 'Something went wrong. Please WhatsApp us.'; }
        })
        .catch(function () {
          msg.className = 'form-msg err'; msg.textContent = 'Network issue — please WhatsApp or call us instead.';
        });
    });
  }
})();

document.querySelectorAll('.card').forEach(function (c) {
  var a = c.querySelector('a.card-media') || c.querySelector('a[href]');
  if (!a || c.dataset.cardClick) return;
  c.dataset.cardClick = '1';
  c.addEventListener('click', function (e) {
    if (e.target.closest('a, button, summary, input, textarea, select, label, details')) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    a.click();
  });
});
