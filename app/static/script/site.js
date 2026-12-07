document.addEventListener("DOMContentLoaded", () => {
  const $ = (s, r = document) => r.querySelector(s),
    $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // OTP digit boxes (6-digit verification)
  const otpBoxes = document.querySelectorAll('.otp-digit');
  const otpHidden = document.getElementById('verify-code');
  const otpForm = document.getElementById('otp-form');
  if (otpBoxes.length === 6 && otpHidden && otpForm) {
    const syncHidden = () => {
      let val = '';
      otpBoxes.forEach(b => { val += (b.value || ''); });
      otpHidden.value = val;
    };

    otpBoxes.forEach((box, idx) => {
      box.addEventListener('input', () => {
        let v = box.value.replace(/[^0-9]/g, '');
        if (v.length > 1) v = v.charAt(0);
        box.value = v;
        syncHidden();
        if (v && idx < otpBoxes.length - 1) {
          otpBoxes[idx + 1].focus();
        }
      });

      box.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace') {
          if (box.value === '' && idx > 0) {
            otpBoxes[idx - 1].value = '';
            otpBoxes[idx - 1].focus();
            syncHidden();
            e.preventDefault();
          }
        } else if (e.key === 'ArrowLeft' && idx > 0) {
          otpBoxes[idx - 1].focus();
          e.preventDefault();
        } else if (e.key === 'ArrowRight' && idx < otpBoxes.length - 1) {
          otpBoxes[idx + 1].focus();
          e.preventDefault();
        }
      });

      box.addEventListener('paste', (e) => {
        e.preventDefault();
        const text = (e.clipboardData || window.clipboardData).getData('text');
        const digits = text.replace(/[^0-9]/g, '').slice(0, 6);
        digits.split('').forEach((d, i) => {
          if (otpBoxes[i]) otpBoxes[i].value = d;
        });
        syncHidden();
        const lastIdx = Math.min(digits.length, 6) - 1;
        if (lastIdx >= 0) otpBoxes[lastIdx].focus();
      });
    });

    otpForm.addEventListener('submit', (e) => {
      syncHidden();
      if (otpHidden.value.length < 6) {
        e.preventDefault();
        for (let i = 0; i < otpBoxes.length; i++) {
          if (!otpBoxes[i].value) {
            otpBoxes[i].focus();
            break;
          }
        }
      }
    });
  }

  // Show/hide password toggle
  $$('.password-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.target;
      const input = document.getElementById(targetId);
      if (!input) return;
      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';
      btn.setAttribute('aria-pressed', isPassword ? 'true' : 'false');
      const icon = btn.querySelector('i');
      if (icon) {
        icon.classList.toggle('fa-eye', !isPassword);
        icon.classList.toggle('fa-eye-slash', isPassword);
      }
    });
  });

  // Auto-scroll to Semua Produk when search/filter is active
  const params = new URLSearchParams(window.location.search);
  if (params.has('q') || params.has('category') || params.has('menu_type') ||
      params.has('min_price') || params.has('max_price') || params.get('availability') === 'in_stock' ||
      (params.has('sort') && params.get('sort') !== 'newest') || params.has('page')) {
    const target = document.getElementById('semua-produk');
    if (target) {
      setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    }
  }

  // Toggle filter extra controls
  const toggleFilterBtn = document.getElementById('toggle-filter');
  const filterExtra = document.getElementById('filter-extra');
  if (toggleFilterBtn && filterExtra) {
    // Show filter extra if any filter is active
    const params = new URLSearchParams(window.location.search);
    const hasFilter = params.has('category') || params.has('menu_type') ||
      params.has('min_price') || params.has('max_price') || params.get('availability') === 'in_stock' ||
      (params.has('sort') && params.get('sort') !== 'newest');
    if (hasFilter) {
      filterExtra.classList.remove('hidden');
    }
    toggleFilterBtn.addEventListener('click', () => {
      filterExtra.classList.toggle('hidden');
    });
  }

  // Add to cart (AJAX) - progressive enhancement
  const showToast = (message, isError) => {
    let toast = document.getElementById('cart-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'cart-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      toast.className = 'fixed bottom-4 right-4 z-50 max-w-sm rounded-xl px-4 py-3 text-sm font-medium shadow-lg transition-all duration-300';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.className = 'fixed bottom-4 right-4 z-50 max-w-sm rounded-xl px-4 py-3 text-sm font-medium shadow-lg transition-all duration-300 ' +
      (isError ? 'bg-red-100 text-red-800 border border-red-200' : 'bg-emerald-100 text-emerald-800 border border-emerald-200');
    toast.style.opacity = '1';
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => { toast.style.opacity = '0'; }, 3000);
  };

  const updateCartBadges = (count) => {
    document.querySelectorAll('[data-cart-badge]').forEach(badge => {
      badge.textContent = count;
      badge.setAttribute('data-cart-count', count);
      if (count > 0) {
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
    });
  };

  $$('form[data-add-to-cart-form]').forEach(form => {
    form.addEventListener('submit', async (e) => {
      // Progressive enhancement: if JS fails, standard POST still works
      e.preventDefault();
      const btn = form.querySelector('button[type="submit"]');
      if (btn) {
        btn.disabled = true;
        btn.classList.add('opacity-50');
      }

      try {
        const formData = new FormData(form);
        const response = await fetch(form.action, {
          method: 'POST',
          body: formData,
          headers: { 'X-Requested-With': 'XMLHttpRequest' },
          credentials: 'same-origin',
        });
        const data = await response.json();
        if (data.success) {
          showToast(data.message || 'Produk ditambahkan ke keranjang.', false);
          if (data.cart_count !== undefined) {
            updateCartBadges(data.cart_count);
          }
        } else {
          showToast(data.message || 'Gagal menambahkan produk.', true);
        }
      } catch (err) {
        // Fallback: standard form submission
        form.submit();
        return;
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.classList.remove('opacity-50');
        }
      }
    });
  });

  // Midtrans Snap payment
  const payBtn = document.getElementById('pay-btn');
  if (payBtn) {
    payBtn.addEventListener('click', () => {
      const token = payBtn.dataset.snapToken;
      const clientKey = payBtn.dataset.clientKey;
      const isProduction = payBtn.dataset.isProduction === 'true';
      if (!token) return;
      const snapUrl = isProduction
        ? 'https://app.midtrans.com/snap/snap.js'
        : 'https://app.sandbox.midtrans.com/snap/snap.js';
      if (!document.querySelector('script[src*="snap.js"]')) {
        const script = document.createElement('script');
        script.src = snapUrl;
        script.setAttribute('data-client-key', clientKey);
        document.head.appendChild(script);
        script.onload = () => {
          window.snap.pay(token, {
            onSuccess: function () { window.location.reload(); },
            onPending: function () { window.location.reload(); },
            onError: function () { alert('Pembayaran gagal. Silakan coba lagi.'); },
            onClose: function () { /* user closed popup */ },
          });
        };
      } else {
        window.snap.pay(token, {
          onSuccess: function () { window.location.reload(); },
          onPending: function () { window.location.reload(); },
          onError: function () { alert('Pembayaran gagal. Silakan coba lagi.'); },
          onClose: function () { /* user closed popup */ },
        });
      }
    });
  }

  // Resend OTP countdown
  const resendBtn = document.getElementById('resend-btn');
  const countdownEl = document.getElementById('countdown-seconds');
  const countdownText = document.getElementById('resend-countdown');
  if (resendBtn && countdownEl) {
    let seconds = 60;
    const tick = () => {
      if (seconds <= 0) {
        resendBtn.disabled = false;
        if (countdownText) countdownText.textContent = 'Anda dapat mengirim ulang kode.';
        return;
      }
      seconds--;
      countdownEl.textContent = seconds;
      setTimeout(tick, 1000);
    };
    setTimeout(tick, 1000);
  }
  $("[data-menu-btn]")?.addEventListener("click", () =>
    $("[data-menu]").classList.toggle("hidden"),
  );
  $$("[data-carousel]").forEach((c) => {
    const sl = $$("[data-slide]", c),
      dt = $$("[data-dot]", c);
    let i = 0;
    const show = (n) => {
      i = (n + sl.length) % sl.length;
      sl.forEach((s, k) => s.classList.toggle("hidden", k !== i));
      dt.forEach((d, k) => {
        d.classList.toggle("w-8", k === i);
        d.classList.toggle("w-2.5", k !== i);
        d.classList.toggle("opacity-40", k !== i);
      });
    };
    $("[data-prev]", c)?.addEventListener("click", () => show(i - 1));
    $("[data-next]", c)?.addEventListener("click", () => show(i + 1));
    dt.forEach((d, k) => d.addEventListener("click", () => show(k)));
    let tx = null;
    c.addEventListener(
      "touchstart",
      (e) => {
        tx = e.touches[0].clientX;
      },
      { passive: true },
    );
    c.addEventListener(
      "touchend",
      (e) => {
        if (tx === null) return;
        const dx = e.changedTouches[0].clientX - tx;
        tx = null;
        if (Math.abs(dx) < 40) return;
        show(i + (dx < 0 ? 1 : -1));
      },
      { passive: true },
    );
  });
  $$("[data-promo]").forEach((b) => {
    const track = $("[data-promo-track]", b);
    if (!track) return;
    const sl = Array.from(track.querySelectorAll("[data-promo-slide]"));
    let dotsWrap = $("[data-promo-dots]", b);
    if (!sl.length || !dotsWrap) return;
    // Cache the slide count and generate dots dynamically.
    const n = sl.length;
    const head = sl[0];
    // Build dots inside the dots container.
    dotsWrap.innerHTML = sl
      .map(
        (_, k) =>
          `<button type="button" data-promo-dot="${k}" class="promo-dot h-2 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-maroon ${k === 0 ? "w-8 bg-maroon" : "w-2.5 bg-maroon/40"}" aria-label="Tampilkan slide ${k + 1}" ${k === 0 ? 'aria-current="true"' : ""}></button>`,
      )
      .join("");
    const dt = $$("[data-promo-dot]", b);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Make non-active slides inert for screen readers / keyboards.
    const setInert = () => {
      sl.forEach((s, k) => {
        const on = k === i;
        s.setAttribute("aria-hidden", on ? "false" : "true");
        if (on) s.removeAttribute("inert");
        else s.setAttribute("inert", "");
      });
    };

    let i = 0;
    const update = () => {
      const offset = i * -100;
      track.style.transform = `translateX(${offset}%)`;
      track.style.transitionDuration = reduced ? "0ms" : "500ms";
      track.classList.toggle("motion-reduce:transition-none", reduced);
      dt.forEach((d, k) => {
        const on = k === i;
        d.classList.toggle("w-8", on);
        d.classList.toggle("bg-maroon", on);
        d.classList.toggle("w-2.5", !on);
        d.classList.toggle("bg-maroon/40", !on);
        if (on) d.setAttribute("aria-current", "true");
        else d.removeAttribute("aria-current");
      });
      setInert();
    };

    // Looping: direction-aware navigation by index wrap (no rewind rewind).
    const go = (target) => {
      const len = sl.length;
      let next = ((target % len) + len) % len;
      if (next === i) return;
      i = next;
      update();
      // Restart auto-rotate timer.
      stop();
      start();
    };

    const play = () => go(i + 1);
    let timer = null;
    const start = () => {
      if (reduced) return;
      if (!timer) timer = setInterval(play, 5000);
    };
    const stop = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };

    // Arrow buttons.
    $("[data-promo-prev]", b)?.addEventListener("click", () => go(i - 1));
    $("[data-promo-next]", b)?.addEventListener("click", () => go(i + 1));

    // Keyboard support when banner has focus.
    b.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(i - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        go(i + 1);
      }
    });

    // Dots click.
    dt.forEach((d, k) =>
      d.addEventListener("click", () => {
        go(k);
      }),
    );

    // Hover / focus pause.
    b.addEventListener("mouseenter", stop);
    b.addEventListener("mouseleave", () => start());
    b.addEventListener("focusin", stop);
    b.addEventListener("focusout", (e) => {
      if (!b.contains(e.relatedTarget)) start();
    });

    // Pause while tab hidden.
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });

    // Touch swipe that doesn't hijack vertical scroll.
    let sx = null,
      sy = null;
    b.addEventListener(
      "touchstart",
      (e) => {
        sx = e.touches[0].clientX;
        sy = e.touches[0].clientY;
      },
      { passive: true },
    );
    b.addEventListener(
      "touchmove",
      (e) => {
        if (sx === null) return;
        const dx = e.touches[0].clientX - sx;
        const dy = e.touches[0].clientY - sy;
        if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 10) {
          e.preventDefault();
        }
      },
      { passive: false },
    );
    b.addEventListener(
      "touchend",
      (e) => {
        if (sx === null) return;
        const dx = e.changedTouches[0].clientX - sx;
        sx = null;
        sy = null;
        if (Math.abs(dx) < 40) return;
        go(i + (dx < 0 ? 1 : -1));
      },
      { passive: true },
    );

    // First image eager load, others lazy (already set in markup).
    update();
    start();
  });
  $$("[data-tab]").forEach((b) =>
    b.addEventListener("click", () => {
      $$("[data-tab]").forEach((t) => {
        const on = t === b;
        t.classList.toggle("border-maroon", on);
        t.classList.toggle("text-maroon", on);
        t.classList.toggle("border-transparent", !on);
        t.classList.toggle("text-stone-500", !on);
      });
      $$("[data-panel]").forEach((p) =>
        p.classList.toggle("hidden", p.dataset.panel !== b.dataset.tab),
      );
    }),
  );

  // Star rating visual feedback
  document.querySelectorAll('.star-radio').forEach((radio) => {
    radio.addEventListener('change', () => {
      const selected = parseInt(radio.value, 10);
      document.querySelectorAll('.star-label').forEach((label) => {
        const starVal = parseInt(label.dataset.star, 10);
        label.textContent = starVal <= selected ? '★' : '☆';
      });
    });
  });
  // Initialize stars on page load (for existing reviews)
  const checkedRadio = document.querySelector('.star-radio:checked');
  if (checkedRadio) {
    const selected = parseInt(checkedRadio.value, 10);
    document.querySelectorAll('.star-label').forEach((label) => {
      const starVal = parseInt(label.dataset.star, 10);
      label.textContent = starVal <= selected ? '★' : '☆';
    });
  }

  // Edit review toggle
  const editBtn = document.getElementById('edit-review-btn');
  const cancelBtn = document.getElementById('cancel-edit-btn');
  const reviewDisplay = document.getElementById('review-display');
  const reviewEditForm = document.getElementById('review-edit-form');
  if (editBtn && reviewDisplay && reviewEditForm) {
    editBtn.addEventListener('click', () => {
      reviewDisplay.classList.add('hidden');
      reviewEditForm.classList.remove('hidden');
    });
  }
  if (cancelBtn && reviewDisplay && reviewEditForm) {
    cancelBtn.addEventListener('click', () => {
      reviewEditForm.classList.add('hidden');
      reviewDisplay.classList.remove('hidden');
    });
  }

  // Activate tab from URL hash on page load and scroll to it
  if (location.hash) {
    const hashTab = location.hash.replace('#', '');
    const tabBtn = document.querySelector(`[data-tab="${hashTab}"]`);
    if (tabBtn) {
      tabBtn.click();
      // Scroll the tab panel into view after a brief delay
      setTimeout(() => {
        const panel = document.querySelector(`[data-panel="${hashTab}"]`);
        if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }
  const q = $("[data-qty]");
  $("[data-qty-minus]")?.addEventListener("click", () => {
    if (q.value > 1) q.value--;
  });
  $("[data-qty-plus]")?.addEventListener("click", () => q.value++);
  $$("[data-chip]").forEach((c) =>
    c.addEventListener("click", () => c.classList.toggle("is-active")),
  );
  $("[data-coupon-toggle]")?.addEventListener("click", () => {
    const b = $("[data-coupon-box]");
    b.classList.toggle("hidden");
    b.classList.toggle("flex");
  });
  $("#checkout-form")?.addEventListener("submit", (e) => {
    const submitBtn = $("#checkout-submit");
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Memproses...';
    }
  });

  // Interactive goat cut map (only initialised on pages with #goat + #highlight)
  (() => {
    const goat = document.getElementById("goat"),
      canvas = document.getElementById("highlight");
    if (!goat || !canvas || !goat.dataset.cutMap) return;
    const ctx = canvas.getContext("2d");
    const meta = {1:{name:'Leher',text:'Cocok untuk gulai, sop, atau masakan yang dimasak perlahan.'},2:{name:'Bahu',text:'Cocok untuk semur, gulai, atau masakan lambat.'},3:{name:'Rangka Iga',text:'Potongan bertulang untuk kaldu, sop, dan gulai.'},4:{name:'Loin',text:'Bagian pinggang yang cocok untuk sate atau panggang.'},5:{name:'Sirloin',text:'Bagian punggung belakang yang cocok untuk sate atau bakar.'},6:{name:'Paha Belakang',text:'Cocok untuk semur atau sate.'},7:{name:'Sengkel Belakang',text:'Cocok untuk masakan berkuah yang dimasak lama.'},8:{name:'Dada',text:'Cocok untuk sop atau gulai.'},9:{name:'Samping',text:'Cocok untuk masakan berkuah atau cincang.'},10:{name:'Sengkel Depan',text:'Cocok untuk kaldu dan masakan lambat.'}};
    const buttons = [...document.querySelectorAll('#cut-buttons .cut-btn')];
    const infoTitle = document.getElementById('infoTitle');
    const infoText = document.getElementById('infoText');
    const tooltip = document.getElementById('cut-tooltip');
    const tipTitle = document.getElementById('cut-tip-title');
    const tipText = document.getElementById('cut-tip-text');
    let pixels = null, current = 0, selected = 0;
    const map = new Image();
    map.onload = () => {
      const off = document.createElement('canvas');
      off.width = map.width; off.height = map.height;
      const c = off.getContext('2d', {willReadFrequently: true});
      c.drawImage(map, 0, 0);
      pixels = c.getImageData(0, 0, off.width, off.height).data;
      if (selected) { current = 0; paint(selected); }
    };
    map.src = goat.dataset.cutMap;
    function paint(id) {
      if (id === current) return;
      current = id;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      buttons.forEach(b => {
        const active = Number(b.dataset.id) === id;
        b.classList.toggle('bg-maroon', active);
        b.classList.toggle('text-white', active);
        b.setAttribute('aria-pressed', String(active));
      });
      if (!id || !pixels) return;
      const frame = ctx.createImageData(canvas.width, canvas.height);
      const d = frame.data;
      for (let j = 0; j < pixels.length; j += 4) {
        if (pixels[j] === id && pixels[j + 3]) {
          d[j] = 255; d[j + 1] = 211; d[j + 2] = 70; d[j + 3] = 125;
        }
      }
      ctx.putImageData(frame, 0, 0);
      infoTitle.textContent = meta[id].name;
      infoText.textContent = meta[id].text;
    }
    function hit(e) {
      if (!pixels) return 0;
      const r = goat.getBoundingClientRect();
      const x = Math.floor((e.clientX - r.left) * canvas.width / r.width);
      const y = Math.floor((e.clientY - r.top) * canvas.height / r.height);
      if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return 0;
      const i = (y * canvas.width + x) * 4;
      return pixels[i + 3] ? pixels[i] : 0;
    }
    function hideTip() { if (tooltip) tooltip.classList.add('hidden'); }
    function showTip(id, x, y) {
      if (!tooltip || !tipTitle || !tipText) return;
      tipTitle.textContent = meta[id].name;
      tipText.textContent = meta[id].text;
      tooltip.classList.remove('hidden');
      const pad = 12, w = tooltip.offsetWidth, h = tooltip.offsetHeight;
      tooltip.style.left = Math.max(pad, Math.min(innerWidth - w - pad, x + 16)) + 'px';
      tooltip.style.top = Math.max(pad, Math.min(innerHeight - h - pad, y + 16)) + 'px';
    }
    goat.addEventListener('pointermove', e => {
      const id = hit(e);
      goat.style.cursor = id ? 'pointer' : 'default';
      if (!id) { hideTip(); paint(selected); return; }
      paint(id);
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') showTip(id, e.clientX, e.clientY);
    });
    goat.addEventListener('pointerleave', () => { hideTip(); paint(selected); });
    goat.addEventListener('click', e => {
      const id = hit(e);
      if (!id) return;
      selected = id;
      paint(id);
      hideTip();
    });
    buttons.forEach(b => {
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        selected = Number(b.dataset.id);
        paint(selected);
        hideTip();
      });
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { selected = 0; paint(0); hideTip(); }
    });
  })();

  // Profile dropdown toggle
  const profileBtn = document.getElementById('profile-btn');
  const profileMenu = document.getElementById('profile-menu');

  if (profileBtn && profileMenu) {
    profileBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      profileMenu.classList.toggle('hidden');
      profileBtn.setAttribute('aria-expanded', !profileMenu.classList.contains('hidden'));
    });

    // Close on click outside
    document.addEventListener('click', (e) => {
      if (!profileBtn.contains(e.target) && !profileMenu.contains(e.target)) {
        profileMenu.classList.add('hidden');
        profileBtn.setAttribute('aria-expanded', 'false');
      }
    });

    // Close on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        profileMenu.classList.add('hidden');
        profileBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Avatar preview on file select
  $("[data-avatar-input]")?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const preview = $("#avatar-preview");
      if (preview) {
        preview.innerHTML = `<img src="${ev.target.result}" alt="Preview" class="h-full w-full object-cover" />`;
      }
    };
    reader.readAsDataURL(file);
  });

  // Password strength meter
  const pwInput = $("#new_password");
  const pwBar = $("#password-strength-fill");
  const pwText = $("#password-strength-text");
  if (pwInput && pwBar && pwText) {
    pwInput.addEventListener('input', () => {
      const val = pwInput.value;
      let score = 0;
      if (val.length >= 8) score++;
      if (/[A-Z]/.test(val)) score++;
      if (/[a-z]/.test(val)) score++;
      if (/[0-9]/.test(val)) score++;
      if (/[^A-Za-z0-9]/.test(val)) score++;
      const pct = (score / 5) * 100;
      pwBar.style.width = pct + '%';
      pwBar.style.backgroundColor = score <= 2 ? '#f87171' : score <= 3 ? '#fbbf24' : '#34d399';
      const labels = ['Sangat lemah', 'Lemah', 'Sedang', 'Kuat', 'Sangat kuat'];
      pwText.textContent = labels[score - 1] || 'Minimal 8 karakter';
    });
  }

  // Flash message auto-dismiss
  const flashContainer = document.querySelector("[data-flash-container]");
  if (flashContainer) {
    const delay = 5000;
    setTimeout(() => {
      flashContainer.style.transition = "opacity 300ms ease, transform 300ms ease";
      flashContainer.style.opacity = "0";
      flashContainer.style.transform = "translateY(-8px)";
      setTimeout(() => flashContainer.remove(), 300);
    }, delay);
  }

  // Product search
  const searchInput = $("#product-search");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      const query = e.target.value.toLowerCase().trim();
      $$(".product-card").forEach((card) => {
        const name = card.querySelector("h3 a")?.textContent?.toLowerCase() || "";
        const show = name.includes(query);
        card.classList.toggle("hidden", !show);
      });
      // If a filter tab is active, we need to respect both search and filter
      const activeFilter = document.querySelector(".filter-tab[aria-selected='true']")?.dataset?.filter || "all";
      if (activeFilter !== "all") {
        $$(".product-card").forEach((card) => {
          const cat = card.dataset.category;
          const filterMatch = cat.toLowerCase() === activeFilter.toLowerCase();
          const name = card.querySelector("h3 a")?.textContent?.toLowerCase() || "";
          const searchMatch = name.includes(query);
          card.classList.toggle("hidden", !(filterMatch && searchMatch));
        });
      }
    });
  }

  // Product filter tabs
  $$(".filter-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;
      // Update active tab
      $$(".filter-tab").forEach((t) => {
        const on = t === btn;
        t.classList.toggle("bg-maroon", on);
        t.classList.toggle("text-white", on);
        t.classList.toggle("border-maroon", on);
        t.classList.toggle("bg-maroon/30", !on);
        t.classList.toggle("text-maroon", !on);
        t.setAttribute("aria-selected", on);
      });
      // Filter cards
      $$(".product-card").forEach((card) => {
        const cat = card.dataset.category;
        const show = filter === "all" || cat.toLowerCase() === filter.toLowerCase();
        card.classList.toggle("hidden", !show);
      });
    });
  });
});

// Cart page: live totals + auto-save (runs only when the cart form exists).
(() => {
  const form = document.getElementById("cart-form");
  if (!form) return;

  const rows = [...form.querySelectorAll("[data-cart-item]")];
  const sumEl = document.querySelector("[data-cart-sum]");
  const totalEl = document.querySelector("[data-cart-total]");
  const badge = document.querySelector("[data-cart-badge]");
  const rupiah = (n) => "Rp " + n.toLocaleString("id-ID");
  let saveTimer = null;
  let saveSeq = 0;

  const clampQty = (input) => {
    const min = parseInt(input.min, 10) || 1;
    const max = parseInt(input.max, 10) || Number.MAX_SAFE_INTEGER;
    const raw = parseInt(input.value, 10);
    return Math.min(max, Math.max(min, Number.isNaN(raw) ? min : raw));
  };

  const recalc = () => {
    let sum = 0;
    rows.forEach((row) => {
      const input = row.querySelector("[data-cart-qty]");
      if (!input) return;
      const price = Number(row.dataset.price) || 0;
      const subtotal = price * clampQty(input);
      sum += subtotal;
      const subEl = row.querySelector("[data-cart-subtotal]");
      if (subEl) subEl.textContent = rupiah(subtotal);
    });
    if (sumEl) sumEl.textContent = rupiah(sum);
    if (totalEl) totalEl.textContent = rupiah(sum);
  };

  const scheduleSave = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      // Persist the clamped values, then fetch the update.
      rows.forEach((row) => {
        const input = row.querySelector("[data-cart-qty]");
        if (input) input.value = clampQty(input);
      });
      doSave();
    }, 700);
  };

  const doSave = () => {
    const seq = ++saveSeq;
    const formData = new FormData(form);
    formData.set("update", "1");
    fetch(form.action, { method: "POST", body: formData })
      .then((resp) => {
        if (!resp.ok) throw new Error("Network " + resp.status);
        return resp.json();
      })
      .then((data) => {
        if (seq !== saveSeq) return; // stale response
        if (data.ok) {
          if (badge && data.cart_count != null) badge.textContent = data.cart_count;
          if (sumEl && data.cart_subtotal != null) sumEl.textContent = "Rp " + data.cart_subtotal.toLocaleString("id-ID");
          if (totalEl && data.cart_total != null) totalEl.textContent = "Rp " + data.cart_total.toLocaleString("id-ID");
        } else {
          console.error("Autosave failed:", data);
        }
      })
      .catch((err) => {
        console.error("Autosave error:", err);
        // keep visible quantity; do not remove item
      });
  };

  // Prevent Enter from submitting the whole form
  form.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.matches("[data-cart-qty]")) {
      e.preventDefault();
      const input = e.target;
      input.value = clampQty(input);
      input.blur(); // trigger change normalization
      recalc();
      scheduleSave();
    }
  });

  rows.forEach((row) => {
    const input = row.querySelector("[data-cart-qty]");
    if (!input) return;

    const step = (delta) => {
      input.value = clampQty(input) + delta;
      input.value = clampQty(input);
      recalc();
      scheduleSave();
    };

    row.querySelector("[data-cart-minus]")?.addEventListener("click", () => step(-1));
    row.querySelector("[data-cart-plus]")?.addEventListener("click", () => step(1));
    input.addEventListener("input", () => {
      recalc();
      scheduleSave();
    });
    input.addEventListener("change", () => {
      input.value = clampQty(input);
      recalc();
      scheduleSave();
    });
  });

  recalc();
})();