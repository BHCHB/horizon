// Page Interactions: Sticky Sub-TOC & F1–F4 Spy, Pseudocode Diff Inspector,
// Tabbed Protocol Viewer, Swiss Video Chapters (Range-compatible), Lightbox, BibTeX Copy

(function () {
  const DIFF_NOTES = {
    warn_retract: "<strong>Why Range-Only Retraction Fails (Line 9):</strong> Moving the physical distribution back to D★ changes future rollouts, yet leaves corrupted policy weights θ in place. In Table 2, omitting rollback cuts OOD-all from 36.8% to 26.3% and doubles Base tracking error (0.106 → 0.215).",
    warn_norm: "<strong>Hidden Learner State (Line 10):</strong> Even non-collapsing failures (Disturbance P2) skew empirical observation normalizers, Adam momentum, and critic value baselines—degrading subsequent continuation by 5.21 pp CS-AUC unless restored.",
    add_ckpt: "<strong>Coupled Checkpoint Anchor (Line 1):</strong> HORIZON treats curriculum progress as a joint state (θ★, optimizer★, LR★, normalizers★, D★) plus accepted-domain reference metrics (e★, R★).",
    chg_prop: "<strong>Focused Bracketed Proposal (Line 3):</strong> Expands one selected domain group g_k per phase while other active groups stay randomized over their accepted intervals. Uses geometric growth Γ before failure and α-interpolation (α=0.4) after failure.",
    add_lk: "<strong>Candidate Feasibility Gate L<sub>k</sub> (Line 5):</strong> Aggregates mean tracking error (e<sub>k</sub> ≤ 0.50) and normalized episode length (ℓ<sub>k</sub> ≥ 0.85) over the latest 500 PPO iterations. Without L<sub>k</sub>, four-group success drops 19.27 pp by budget end.",
    add_ck: "<strong>One-Rollout Retention Gate C<sub>k</sub> (Line 6):</strong> Evaluates the current policy under previously accepted ranges D★ against (e★, R★) with a local 5% tolerance. Without C<sub>k</sub>, Base success falls from 96.93% to 87.56%.",
    chg_commit: "<strong>Atomic Commit (Line 7):</strong> Only when both L<sub>k</sub> and C<sub>k</sub> hold (S<sub>k</sub> = L<sub>k</sub> · C<sub>k</sub> = 1) does HORIZON commit both the expanded domain D★ and updated learning state θ★.",
    add_restore: "<strong>Full Learning-State Restoration (Line 9):</strong> On rejection (S<sub>k</sub> = 0), HORIZON restores actor, critic, optimizer, learning rate, and empirical observation normalizers, and clears 32-step KV caches and PPO buffers.",
    add_bracket: "<strong>Failure-Informed Refinement (Line 10):</strong> The rejected boundary f⁻ stays in the search record even as learner state rewinds—turning failed exploration into geometric bounds without letting its gradient updates persist."
  };

  function initScrollSpy() {
    const bar = document.getElementById("scrollProgress");
    const tocLinks = Array.from(document.querySelectorAll(".sub-toc a[href^='#']"));
    const targets = tocLinks
      .map(a => ({ a, el: document.querySelector(a.getAttribute("href")) }))
      .filter(x => x.el);

    const onScroll = () => {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      if (bar && docH > 0) {
        bar.style.width = `${Math.min(100, (window.scrollY / docH) * 100)}%`;
      }
      const pos = window.scrollY + 135;
      let currentId = targets[0]?.el.id;
      for (const t of targets) {
        if (t.el.offsetTop <= pos) currentId = t.el.id;
      }
      tocLinks.forEach(a => {
        const href = a.getAttribute("href");
        const isF = /^#f[1-4]$/.test(href);
        if (a.textContent.trim() === "Findings") {
          a.classList.toggle("active", /^f[1-4]$/.test(currentId));
        } else {
          a.classList.toggle("active", href === `#${currentId}`);
        }
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function initPseudocodeDiff() {
    const callout = document.getElementById("diffCallout");
    const lines = document.querySelectorAll("[data-diff-note]");
    if (!callout || !lines.length) return;

    lines.forEach(line => {
      line.addEventListener("click", () => {
        const key = line.dataset.diffNote;
        if (DIFF_NOTES[key]) {
          callout.innerHTML = DIFF_NOTES[key];
          lines.forEach(l => { l.style.fontWeight = ""; });
          line.style.fontWeight = "700";
        }
      });
    });
  }

  function initConfigTabs() {
    const tabs = document.querySelectorAll("[data-cfg-tab]");
    const panes = document.querySelectorAll("[data-cfg-pane]");
    if (!tabs.length) return;

    tabs.forEach(tab => {
      tab.addEventListener("click", () => {
        const key = tab.dataset.cfgTab;
        tabs.forEach(t => t.classList.toggle("active", t === tab));
        panes.forEach(p => p.classList.toggle("active", p.dataset.cfgPane === key));
      });
    });
  }

  function initSwissVideoChapters() {
    const video = document.getElementById("horizonVideo");
    const btns = Array.from(document.querySelectorAll("#swissChapters [data-seek]"));
    if (!video || !btns.length) return;

    const times = btns.map(b => parseFloat(b.dataset.seek));
    let manualTarget = null;

    const setActive = (idx) => {
      btns.forEach((b, i) => b.classList.toggle("active", i === idx));
    };

    btns.forEach((btn, idx) => {
      btn.addEventListener("click", () => {
        const t = times[idx];
        manualTarget = idx;
        setActive(idx);
        btn.blur();

        const doSeek = () => {
          try {
            video.currentTime = t;
          } catch {}
          video.play().catch(() => {});
        };

        if (video.readyState >= 1) {
          doSeek();
        } else {
          video.addEventListener("loadedmetadata", doSeek, { once: true });
          video.load();
        }
      });
    });

    video.addEventListener("timeupdate", () => {
      if (video.paused && video.currentTime === 0 && manualTarget !== null) return;
      const cur = video.currentTime;
      let active = 0;
      for (let i = 0; i < times.length; i++) {
        if (cur >= times[i] - 0.6) active = i;
      }
      setActive(active);
    });
  }

  function initLightbox() {
    const modal = document.getElementById("figureLightbox");
    const imgEl = document.getElementById("lightboxImg");
    const capEl = document.getElementById("lightboxCaption");
    const closeBtn = document.getElementById("lightboxClose");
    if (!modal) return;

    document.querySelectorAll("[data-lightbox-src]").forEach(btn => {
      btn.addEventListener("click", () => {
        imgEl.src = btn.dataset.lightboxSrc;
        capEl.textContent = btn.dataset.lightboxCap || "";
        modal.classList.add("open");
      });
    });

    const close = () => modal.classList.remove("open");
    if (closeBtn) closeBtn.addEventListener("click", close);
    modal.addEventListener("click", e => { if (e.target === modal) close(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
  }

  function initBibtexCopy() {
    const btn = document.getElementById("copyBibBtn");
    const code = document.getElementById("bibtexCode");
    if (!btn || !code) return;
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code.textContent.trim());
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        document.execCommand("copy");
        sel.removeAllRanges();
      }
      btn.textContent = "✓ Copied";
      setTimeout(() => { btn.textContent = "Copy BibTeX"; }, 1800);
    });
  }

  function initDiagnosticRouter() {
    const cards = Array.from(document.querySelectorAll("[data-router-pick]"));
    if (!cards.length) return;

    cards.forEach(card => {
      card.addEventListener("click", () => {
        const pick = card.dataset.routerPick;
        cards.forEach(c => c.classList.toggle("picked", c === card));

        if (pick === "wide") {
          const allBtn = document.querySelector('[data-bench-cat="all"]');
          if (allBtn) allBtn.click();
          const row = document.querySelector('#table2Body tr[data-row-id="direct_wide"]');
          if (row) row.click();
        } else if (pick === "adaptive") {
          const line = document.querySelector('[data-diff-note="warn_retract"]');
          if (line) line.click();
        } else if (pick === "all_groups") {
          const pairTab = document.querySelector('[data-comp-view="pairs"]');
          if (pairTab) pairTab.click();
          const bars = document.querySelectorAll("[data-pair-bar]");
          if (bars.length) bars[bars.length - 1].click();
        }
      });
    });
  }

  window.addEventListener("DOMContentLoaded", () => {
    initScrollSpy();
    initPseudocodeDiff();
    initDiagnosticRouter();
    initConfigTabs();
    initSwissVideoChapters();
    initLightbox();
    initBibtexCopy();

    if (typeof window.renderMathInElement === "function") {
      window.renderMathInElement(document.body, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false }
        ],
        throwOnError: false
      });
    }
  });
})();
