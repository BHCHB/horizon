// Page Interactions: Sticky Sub-TOC & F1–F4 Spy, Pseudocode Diff Inspector,
// Diagnostic Router, Swiss Video Chapters (Range-compatible), Lightbox, BibTeX Copy

(function () {
  const DIFF_NOTES = {
    warn_retract: "<strong>Table 2 · Complete training runs.</strong> At about 45k updates, Core reached 36.8% on OOD-all versus 27.8% without rollback (+9.0 pp). Base error was 0.106 versus 0.190 m/s.",
    warn_norm: "<strong>Table 1 · Matched continuations.</strong> Both branches retract ranges. Restoring the saved learner improved endpoint CS-AUC by 7.60 pp in P1 and 5.21 pp in P2. The experiment restores the learner components together.",
    add_ckpt: "<strong>Coupled Checkpoint Anchor (Line 1):</strong> HORIZON treats curriculum progress as a joint state (θ★, optimizer★, LR★, normalizers★, D★) plus accepted-domain reference metrics (e★, R★).",
    chg_prop: "<strong>Focused Bracketed Proposal (Line 3):</strong> Expands one selected domain group g_k per phase while other active groups stay randomized over their accepted intervals. Uses geometric growth Γ before failure and α-interpolation (α=0.4) after failure.",
    add_lk: "<strong>Candidate Feasibility Gate L<sub>k</sub> (Line 5):</strong> Aggregates mean tracking error (e<sub>k</sub> ≤ 0.50) and normalized episode length (ℓ<sub>k</sub> ≥ 0.85) over the latest 500 PPO iterations. Without L<sub>k</sub>, four-group success drops 19.27 pp by budget end.",
    add_ck: "<strong>One-Rollout Retention Gate C<sub>k</sub> (Line 6):</strong> Evaluates the current policy under previously accepted ranges D★ against (e★, R★) with a local 5% tolerance. Without C<sub>k</sub>, Base success falls from 96.93% to 87.56%.",
    chg_commit: "<strong>Atomic Commit (Line 7):</strong> Only when both L<sub>k</sub> and C<sub>k</sub> hold (S<sub>k</sub> = L<sub>k</sub> · C<sub>k</sub> = 1) does HORIZON commit both the expanded domain D★ and updated learning state θ★.",
    add_restore: "<strong>Full Learning-State Restoration (Line 9):</strong> On rejection (S<sub>k</sub> = 0), HORIZON restores actor, critic, optimizer, learning rate, and empirical observation normalizers, and clears 32-step KV caches and PPO buffers.",
    add_bracket: "<strong>Failure-Informed Refinement (Line 10):</strong> After rejection, the next retry covers 40% of the distance from the accepted boundary toward the failed one. Both procedures keep this search information."
  };

  function initScrollSpy() {
    const bar = document.getElementById("scrollProgress");
    const tocLinks = Array.from(document.querySelectorAll(".sub-toc a[href^='#']"));
    const targets = tocLinks
      .map(a => ({ a, el: document.querySelector(a.getAttribute("href")) }))
      .filter(x => x.el);

    let previous;
    const onScroll = () => {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      if (bar && docH > 0) {
        bar.style.width = `${Math.min(100, (window.scrollY / docH) * 100)}%`;
      }
      const pos = window.scrollY + 135;
      let currentId = targets[0]?.el.id;
      for (const t of targets) {
        if (t.el.getBoundingClientRect().top + window.scrollY <= pos) currentId = t.el.id;
      }
      if (window.scrollY >= docH - 4) currentId = "bibtex";
      if (currentId!==previous) {
        previous=currentId;
        const link=targets.filter(t=>t.el.id===currentId).pop()?.a;
        const nav=document.querySelector('.sub-toc-inner');
        if(link && nav && nav.scrollWidth>nav.clientWidth) {
          const pos=link.getBoundingClientRect().left+link.offsetWidth/2;
          nav.scrollLeft+=pos-nav.clientWidth/2;
        }
      }
      tocLinks.forEach(a => {
        const href = a.getAttribute("href");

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
        if (cur >= times[i] - 0.06) active = i;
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
    let opener;

    document.querySelectorAll("[data-lightbox-src]").forEach(btn => {
      btn.addEventListener("click", () => {
        imgEl.src = btn.dataset.lightboxSrc;
        capEl.textContent = btn.dataset.lightboxCap || "";
        opener=btn;
        modal.classList.add("open");
        closeBtn.focus({preventScroll:true});
      });
    });

    const close = () => {
      if(!modal.classList.contains("open"))return;
      modal.classList.remove("open");
      opener?.focus({preventScroll:true});
    };
    modal.addEventListener("keydown",e=>{if(e.key==="Tab")e.preventDefault()});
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
          const pt = document.querySelector('#benchScatterSvg [data-method-id="direct_wide"]');
          if (pt) pt.dispatchEvent(new MouseEvent("click", { bubbles: true }));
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
    const section=document.getElementById(location.hash.slice(1));
    if(section && section.matches('section,article')) section.scrollIntoView({behavior:'instant'});
    initPseudocodeDiff();
    initDiagnosticRouter();
    initSwissVideoChapters();
    initLightbox();
    initBibtexCopy();

    document.querySelectorAll('[data-diff-note]').forEach(el => {
      el.tabIndex = 0;
      el.setAttribute('role', 'button');
      el.onkeydown = e => { if (['Enter', ' '].includes(e.key)) {e.preventDefault();el.click()} };
    });
    document.querySelectorAll('table.values-table').forEach(el=>{
      if(el.parentNode.classList.contains('table-scroll'))return;
      const wrap=document.createElement('div');
      wrap.className='table-scroll';
      el.before(wrap);
      wrap.appendChild(el);
    });
    document.querySelectorAll('.table-scroll,.data-table-wrap').forEach(el=>{el.tabIndex=0});
  });
})();
