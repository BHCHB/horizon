// Interactive Analytical Visualizations strictly backed by HORIZON paper data
// Development diagnostics, joint sweep, method comparison and hardware trials.

(function () {
  const DATA = window.HORIZON_DATA;

  const tooltip = document.getElementById("floatTooltip");
  function showTip(e, html) {
    if (!tooltip) return;
    tooltip.innerHTML = html;
    tooltip.classList.add("visible");
    const pad = 14;
    let x = e.clientX + pad;
    let y = e.clientY + pad;
    const rect = tooltip.getBoundingClientRect();
    if (x + rect.width > window.innerWidth - 10) x = e.clientX - rect.width - pad;
    if (y + rect.height > window.innerHeight - 10) y = e.clientY - rect.height - pad;
    tooltip.style.left = x + "px";
    tooltip.style.top = y + "px";
  }
  function hideTip() {
    if (tooltip) tooltip.classList.remove("visible");
  }

  /* ========================================================================
     DOMAIN COMPOSITION (Figure 4)
     ======================================================================== */
  function initCompositionLab() {
    const svg = document.getElementById("interactionGraphSvg");
    const callout = document.getElementById("interactionCallout");
    const barsEl = document.getElementById("rcsAndPairsContainer");
    if (!svg || !barsEl) return;

    const domainMap = {};
    DATA.domains.forEach(d => { domainMap[d.id] = d; });

    // Clean regular pentagon for the 5 paired diagnostic domains (Contact & Initial state excluded)
    const cx = 215, cy = 178, rad = 122;
    const pentOrder = ["actuation", "com", "disturbance", "mass", "inertia"];
    const nodes = pentOrder.map((id, i) => {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      return {
        id,
        idx: i,
        x: Math.round(cx + Math.cos(ang) * rad),
        y: Math.round(cy + Math.sin(ang) * rad)
      };
    });
    const pos = {};
    nodes.forEach(n => { pos[n.id] = n; });

    let selectedNode = "actuation";
    let selectedPairIdx = 0;

    function isOuterEdge(idA, idB) {
      const d = Math.abs(pos[idA].idx - pos[idB].idx);
      return d === 1 || d === 4;
    }

    function renderNetwork() {
      const edgesHtml = DATA.pairwiseInteractions.map((p, idx) => {
        const a = pos[p.a], b = pos[p.b];
        if (!a || !b) return "";
        const isFacil = p.gain > 0;
        const hasNodeInNet = selectedNode && !!pos[selectedNode];
        const connected = !hasNodeInNet || p.a === selectedNode || p.b === selectedNode;
        const isActive = idx === selectedPairIdx;
        const stroke = isFacil ? "#2d8659" : "#b83b35";
        const width = Math.max(1.8, Math.min(6.0, Math.abs(p.gain) / 5.2)) + (isActive ? 1.4 : 0);
        const opacity = connected ? (isActive ? 0.96 : 0.78) : 0.14;
        const dash = isFacil ? "" : `stroke-dasharray="5 3"`;

        // Place chord labels where chords are wide apart so pills never collide
        let t = 0.5;
        const outer = isOuterEdge(p.a, p.b);
        if (!outer) {
          if (hasNodeInNet && p.a === selectedNode) t = 0.42;
          else if (hasNodeInNet && p.b === selectedNode) t = 0.58;
          else t = 0.36;
        }
        const mx = a.x + (b.x - a.x) * t;
        const my = a.y + (b.y - a.y) * t;
        const showLabel = hasNodeInNet ? connected : (outer || isActive);
        return `
          <g class="net-edge" aria-label="${p.label}, F ${p.gain} pp" data-pair-idx="${idx}" style="cursor:pointer;">
            <line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
                  stroke="${stroke}" stroke-width="${width}" stroke-opacity="${opacity}" ${dash} stroke-linecap="round"/>
            <line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
                  stroke="transparent" stroke-width="14"/>
            ${showLabel ? `
              <rect x="${mx - 23}" y="${my - 9}" width="46" height="18" rx="4" fill="#ffffff" fill-opacity="0.94" stroke="${stroke}" stroke-width="${isActive ? 1.4 : 0.9}"/>
              <text x="${mx}" y="${my + 3.5}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" fill="${stroke}">
                ${p.gain > 0 ? "+" : ""}${p.gain.toFixed(1)}
              </text>
            ` : ""}
          </g>
        `;
      }).join("");

      const nodesHtml = nodes.map(n => {
        const d = domainMap[n.id];
        const isSel = selectedNode === n.id;
        const r = d.isCore ? 28 : 24;
        const tagY = n.idx === 0 ? n.y - r - 8 : n.y + r + 13;
        return `
          <g class="net-node" data-node-id="${n.id}" style="cursor:pointer;">
            ${isSel ? `<circle cx="${n.x}" cy="${n.y}" r="${r + 6}" fill="none" stroke="${d.color}" stroke-width="2" stroke-dasharray="3 2"/>` : ""}
            <circle cx="${n.x}" cy="${n.y}" r="${r}" fill="${isSel ? d.color : "#ffffff"}" stroke="${d.color}" stroke-width="${d.isCore ? 3 : 2.2}"/>
            <text x="${n.x}" y="${n.y + 3.5}" text-anchor="middle" font-family="Inter, sans-serif" font-size="${d.isCore ? 11 : 10}" font-weight="700" fill="${isSel ? "#ffffff" : "#0f172a"}">
              ${d.short}
            </text>
            ${d.isCore
              ? `<text x="${n.x}" y="${tagY}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.2" font-weight="700" fill="#1d4e89">CORE</text>`
              : `<text x="${n.x}" y="${tagY}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.0" font-weight="600" fill="#64748b">NON-CORE</text>`}
          </g>
        `;
      }).join("");

      svg.innerHTML = `
        <rect x="0" y="0" width="430" height="350" fill="#fcfdff" rx="10"/>
        ${edgesHtml}
        ${nodesHtml}
      `;

      svg.querySelectorAll(".net-node").forEach(el => {
          bindKey(el);
        el.addEventListener("click", () => {
          const id = el.dataset.nodeId;
          selectedNode = selectedNode === id ? null : id;
          // Select strongest edge attached to this node
          if (selectedNode) {
            const matchIdx = DATA.pairwiseInteractions.findIndex(p => p.a === selectedNode || p.b === selectedNode);
            if (matchIdx >= 0) selectedPairIdx = matchIdx;
          }
          renderNetwork();
          renderCallout();
          renderBars();
        });
      });

      svg.querySelectorAll(".net-edge").forEach(el => {
          bindKey(el);
        el.addEventListener("click", () => {
          selectedPairIdx = parseInt(el.dataset.pairIdx, 10);
          const chosen = DATA.pairwiseInteractions[selectedPairIdx];
          if (![chosen.a,chosen.b].includes(selectedNode)) selectedNode=chosen.a;
          renderNetwork();
          renderCallout();
          renderBars();
        });
      });
    }

    function renderCallout() {
      if (!callout) return;
      const p = DATA.pairwiseInteractions[selectedPairIdx];
      const d = selectedNode ? domainMap[selectedNode] : null;
      if (document.querySelector('[data-comp-view="rcs"].active')) {
        const target = d || domainMap[p.a];
        callout.innerHTML = `<strong>${target.name} · ${target.rcsAuc.toFixed(1)}% RCS-AUC</strong><p>${target.note}</p>Base-DR calibration uses a separate path for each group (Appendix B.3).`;
        return;
      }
      const badgeColor = p.gain >= 0 ? "#2d8659" : "#b83b35";
      const badgeText = p.gain >= 0 ? `Facilitation +${p.gain.toFixed(2)} pp` : `Interference ${p.gain.toFixed(2)} pp`;
      callout.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px;">
          <strong style="color:#0f172a;">Pairwise Focus: ${p.label}</strong>
          <span class="mono" style="font-size:0.75rem;font-weight:700;color:${badgeColor};">${badgeText}</span>
        </div>
        <div style="margin-bottom:${d ? "8px" : "0"};">${p.detail}</div>
        ${d ? `<div style="padding-top:7px;border-top:1px solid #e2e8f0;font-size:0.79rem;color:#475569;"><strong>${d.name}</strong> (Base-DR RCS-AUC: <span class="mono">${d.rcsAuc.toFixed(1)}%</span>): ${d.note}</div>` : ""}
      `;
    }

    function bindKey(el) {
      el.setAttribute('tabindex','0');
      el.setAttribute('role','button');
      el.onkeydown = e => {
        if (!['Enter',' '].includes(e.key)) return;
        e.preventDefault();
        const k=Object.keys(el.dataset)[0], v=el.dataset[k];
        el.dispatchEvent(new MouseEvent("click", {bubbles:true}));
        Array.from(document.querySelectorAll('.net-node,.net-edge,[data-rcs-node],[data-pair-bar]')).find(n=>n.dataset[k]===v)?.focus({preventScroll:true});
      };
    }
    function renderBars() {
      const tab = document.querySelector("[data-comp-view].active")?.dataset.compView || "pairs";
      if (tab === "rcs") {
        const sorted = [...DATA.domains].sort((a, b) => a.rcsAuc - b.rcsAuc);
        barsEl.innerHTML = `
          <div style="font-size:0.76rem;color:#64748b;margin-bottom:10px;">
            Lower Base-DR RCS-AUC indicates higher vulnerability under isolated shifts → identifies the 4 <strong>Core candidates</strong>.
          </div>
          ${sorted.map(d => `
            <div style="display:grid;grid-template-columns:92px 1fr 48px;align-items:center;gap:10px;margin-bottom:9px;font-size:0.81rem;cursor:pointer;" data-rcs-node="${d.id}">
              <span style="font-weight:${d.isCore ? 700 : 500};color:${d.isCore ? "#0f172a" : "#475569"};">${d.name}</span>
              <div style="height:14px;background:#eef2f7;border-radius:5px;overflow:hidden;position:relative;">
                <div style="height:100%;width:${d.rcsAuc}%;background:${d.color};border-radius:5px;"></div>
              </div>
              <span class="mono" style="text-align:right;font-weight:700;color:#0f172a;">${d.rcsAuc.toFixed(1)}</span>
            </div>
          `).join("")}
        `;
        barsEl.querySelectorAll("[data-rcs-node]").forEach(r => {
          bindKey(r);
          r.addEventListener("click", () => {
            selectedNode = r.dataset.rcsNode;
            renderNetwork();
            renderCallout();
          });
        });
      } else {
        // Diverging pairwise range gain bars (Fig 4b)
        const maxAbs = 36;
        barsEl.innerHTML = `
          <div style="display:flex;justify-content:space-between;font-size:0.74rem;font-weight:700;margin-bottom:8px;">
            <span style="color:#b83b35;">← Interference (F &lt; 0)</span>
            <span style="color:#2d8659;">Facilitation (F &gt; 0) →</span>
          </div>
          ${DATA.pairwiseInteractions.map((p, idx) => {
            const isPos = p.gain >= 0;
            const pct = (Math.abs(p.gain) / maxAbs) * 50;
            const left = isPos ? 50 : 50 - pct;
            const color = isPos ? "#2d8659" : "#b83b35";
            const activeBg = idx === selectedPairIdx ? "background:#eef4fb;border-radius:6px;" : "";
            return `
              <div data-pair-bar="${idx}" style="display:grid;grid-template-columns:88px 1fr 58px;align-items:center;gap:8px;padding:4px 6px;cursor:pointer;${activeBg}">
                <span style="font-size:0.79rem;font-weight:${idx === selectedPairIdx ? 700 : 500};color:#1e293b;">${p.label}</span>
                <div style="position:relative;height:14px;background:#f1f5f9;border-radius:4px;">
                  <div style="position:absolute;left:50%;top:0;bottom:0;width:1.5px;background:#94a3b8;"></div>
                  <div style="position:absolute;top:3px;height:8px;left:${left}%;width:${pct}%;background:${color};border-radius:3px;"></div>
                </div>
                <span class="mono" style="text-align:right;font-size:0.76rem;font-weight:700;color:${color};">${isPos ? "+" : ""}${p.gain.toFixed(2)}</span>
              </div>
            `;
          }).join("")}
        `;
        barsEl.querySelectorAll("[data-pair-bar]").forEach(row => {
          bindKey(row);
          row.addEventListener("click", () => {
            selectedPairIdx = parseInt(row.dataset.pairBar, 10);
            const p = DATA.pairwiseInteractions[selectedPairIdx];
            selectedNode = p.a;
            renderNetwork();
            renderCallout();
            renderBars();
          });
        });
      }
    }

    document.querySelectorAll("[data-comp-view]").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-comp-view]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        if (btn.dataset.compView === "pairs") selectedNode = DATA.pairwiseInteractions[selectedPairIdx].a;
        renderBars();
        renderNetwork();
        renderCallout();
      });
    });

    renderNetwork();
    renderCallout();
    renderBars();
  }

  /* ========================================================================
     MODULE 4B: CORE (4-GROUP) VS FULL (7-GROUP) DIMENSIONALITY SCALING
     ======================================================================== */
  function initCoreVsFullScaling() {
    const rows=DATA.jointSweep;
    const total=rows.reduce((a,b)=>a+b.n,0);
    document.getElementById("jointSweep").innerHTML = `
      <div class="sweep-head"><span>Shifted groups</span><span>Core − Full in percentage points</span><span>Core wins</span></div>
      ${rows.map(r=>{
        const delta=r.core-r.full;
        return `<div class="sweep-row">
        <div><b>${r.groups} groups</b><small>${r.core}% vs. ${r.full}%</small></div>
        <div class="sweep-bar"><div class="bar-track"><i style="width:${delta/7*100}%"></i></div><b>+${delta.toFixed(2)} pp</b></div>
        <div class="win-count">${r.wins} / ${r.n}</div></div>`;
      }).join('')}
      <p class="metric-note">The mean gap increased from 0.88 to 6.75 pp within this sweep. Across all ${total} combinations, the mean difference was <b>+3.37 pp</b>. Each comparison reuses the same pair of trained policies.</p>`;
  }

  function initTrialSummary() {
    document.querySelector('#trials').innerHTML=DATA.hardwareTrials.conditions.map(r=>`
      <details><summary><span>${r.name}</span><strong>${r.horizonSuccess}/${r.total}</strong>
      <span class="bar-track"><i style="width:${r.horizonSuccess/r.total*100}%"></i></span>
      <span>Base-DR &nbsp; ${r.baseSuccess}/${r.total}</span></summary><p>${r.failureDetail}</p></details>`).join('');
  }

  function initBenchmarks() {
    const svg = document.getElementById("benchScatterSvg");
    const detailBox = document.getElementById("benchFocusBox");
    if (!svg) return;

    const presets = {
      cs_ood: {
        xKey: "csAuc", xSd: "csAucSd", xLabel: "CS-AUC (%) ↑", xMin: 24, xMax: 68, invertX: false,
        yKey: "ood",   ySd: "oodSd",   yLabel: "OOD-all Success (%) ↑", yMin: 4, yMax: 44,
        callout: "At about 45k updates, Core led w/o rollback by 9.0 pp on OOD-all and 1.6 pp in CS-AUC. This compares the complete training procedures."
      },
      err_ood: {
        xKey: "baseErr", xSd: "baseErrSd", xLabel: "Base Tracking Error (m/s) ↓  (left is better)", xMin: 0.04, xMax: 0.44, invertX: false,
        yKey: "ood",     ySd: "oodSd",     yLabel: "OOD-all Success (%) ↑", yMin: 4, yMax: 44,
        callout: "Base-DR and Direct-wide had the lowest Base errors (0.076 and 0.079 m/s). They reached 17.4% and 10.3% on OOD-all."
      },
      err_cs: {
        xKey: "baseErr", xSd: "baseErrSd", xLabel: "Base Tracking Error (m/s) ↓  (left is better)", xMin: 0.04, xMax: 0.44, invertX: false,
        yKey: "csAuc",   ySd: "csAucSd",   yLabel: "CS-AUC (%) ↑", yMin: 24, yMax: 68,
        callout: "Core reached 62.5% CS-AUC with a Base error of 0.106 m/s. ADR reached 61.5% with an error of 0.206 m/s."
      }
    };

    const catColor = {
      horizon: "#1d4e89",
      adaptive: "#c98a1e",
      fixed: "#64748b",
      adaptation: "#8c7ba6",
      ablation: "#b83b35"
    };

    let activePreset = "cs_ood";
    let selectedId = "horizon_core";

    const menu=document.createElement("select");
    menu.setAttribute("aria-label","Select a method to compare");
    menu.innerHTML=DATA.table2.map(m=>`<option value="${m.id}">${m.name}</option>`).join('');
    menu.onchange=()=>{selectedId=menu.value;renderScatter();renderFocus()};
    svg.parentElement.before(menu);
    menu.className='select-method';
    function renderScatter() {
      menu.value=selectedId;
      hideTip();
      const cfg = presets[activePreset];
      const compact=svg.parentNode.clientWidth<540;
      const W=compact?355:600,H=compact?300:370;
      svg.setAttribute('viewBox', '0 0 '+W+' '+H);
      const padL = 56, padR = 26, padT = 26, padB = 46;
      const pw = W - padL - padR;
      const ph = H - padT - padB;

      const mx = v => padL + ((v - cfg.xMin) / (cfg.xMax - cfg.xMin)) * pw;
      const my = v => padT + (1 - (v - cfg.yMin) / (cfg.yMax - cfg.yMin)) * ph;

      // Grid
      let grid = "";
      for (let i = 0; i <= 4; i++) {
        const xv = cfg.xMin + (i / 4) * (cfg.xMax - cfg.xMin);
        const gx = mx(xv);
        grid += `<line x1="${gx}" y1="${padT}" x2="${gx}" y2="${padT + ph}" stroke="#e2e8f0" stroke-dasharray="3 3"/>`;
        grid += `<text x="${i === 0 ? gx + 6 : gx}" y="${padT + ph + 16}" text-anchor="${i === 0 ? "start" : "middle"}" font-family="JetBrains Mono, monospace" font-size="10" fill="#64748b">${cfg.xMax < 1 ? xv.toFixed(2) : Math.round(xv)}</text>`;

        const yv = cfg.yMin + (i / 4) * (cfg.yMax - cfg.yMin);
        const gy = my(yv);
        grid += `<line x1="${padL}" y1="${gy}" x2="${padL + pw}" y2="${gy}" stroke="#e2e8f0" stroke-dasharray="3 3"/>`;
        grid += `<text x="${padL - 8}" y="${gy + 3}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10" fill="#64748b">${Math.round(yv)}</text>`;
      }

      // Per-preset hand-tuned label offsets guaranteeing zero overlap
      const labelOffsets = {
        cs_ood: {
          horizon_core: [-10, 4, "end"],
          horizon_full: [-10, -9, "end"],
          wo_rollback:  [-10, 14, "end"],
          openai_adr:   [-10, 14, "end"],
          doraemon:     [-10, 4, "end"],
          linear:       [-9, -9, "end"],
          base_dr:      [-10, 3, "end"],
          distillation: [10, 4, "start"],
          direct_wide:  [10, 4, "start"],
          gram:         [10, 4, "start"],
          active_dr:    [10, 4, "start"]
        },
        err_ood: {
          horizon_core: [10, 4, "start"],
          horizon_full: [-10, 4, "end"],
          wo_rollback:  [10, 4, "start"],
          openai_adr:   [10, 4, "start"],
          linear:       [-10, -8, "end"],
          doraemon:     [-10, 4, "end"],
          base_dr:      [10, -4, "start"],
          direct_wide:  [10, 6, "start"],
          distillation: [10, 4, "start"],
          gram:         [-10, 4, "end"],
          active_dr:    [-10, 4, "end"]
        },
        err_cs: {
          horizon_core: [10, -9, "start"],
          horizon_full: [-10, 12, "end"],
          openai_adr:   [10, -8, "start"],
          wo_rollback:  [10, 15, "start"],
          doraemon:     [-10, 4, "end"],
          linear:       [10, 5, "start"],
          distillation: [10, 4, "start"],
          direct_wide:  [10, -5, "start"],
          base_dr:      [10, 12, "start"],
          gram:         [-10, 4, "end"],
          active_dr:    [-10, 4, "end"]
        }
      };

      // Clean plain scatter dots
      const points = DATA.table2.map(m => {
        const cx = mx(m[cfg.xKey]);
        const cy = my(m[cfg.yKey]);
        const col = catColor[m.category];
        const isSel = m.id === selectedId;
        const isCore = m.id === "horizon_core";
        const r = isSel ? 7 : 6;

        const [ox, oy, anchor] = (labelOffsets[activePreset] && labelOffsets[activePreset][m.id]) || [10, 4, "start"];
        const lx = compact ? Math.max(113, Math.min(W-97,cx)) : cx + ox;
        const ly = compact ? cy-14 : cy + oy;

        return `
          <g class="scatter-pt" data-method-id="${m.id}" style="cursor:pointer;">
            ${isSel ? `<circle cx="${cx}" cy="${cy}" r="${r + 3.5}" fill="none" stroke="${col}" stroke-width="1.5" opacity="0.45"/>` : ""}
            <circle cx="${cx}" cy="${cy}" r="${r}" fill="${col}" stroke="#ffffff" stroke-width="1.8"/>
            <text x="${lx}" y="${ly}" visibility="${compact&&!isSel?'hidden':'visible'}" text-anchor="${compact?'middle':anchor}" font-family="Inter, sans-serif" font-size="${compact?12:(isCore || isSel ? 11 : 10)}" font-weight="${isCore || isSel ? 700 : 500}" fill="${isCore ? "#0f172a" : "#334155"}">${m.name}</text>
          </g>
        `;
      }).join("");

      svg.innerHTML = `
        <rect x="0" y="0" width="${W}" height="${H}" fill="#fcfdff"/>
        ${grid}
        <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + ph}" stroke="#94a3b8" stroke-width="1.2"/>
        <line x1="${padL}" y1="${padT + ph}" x2="${padL + pw}" y2="${padT + ph}" stroke="#94a3b8" stroke-width="1.2"/>
        <text x="${padL + pw / 2}" y="${H - 10}" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" font-weight="600" fill="#334155">${cfg.xLabel}</text>
        <text x="16" y="${padT + ph / 2}" transform="rotate(-90 16 ${padT + ph / 2})" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" font-weight="600" fill="#334155">${cfg.yLabel}</text>
        ${points}
      `;

      svg.querySelectorAll(".scatter-pt").forEach(pt => {
        const m = DATA.table2.find(x => x.id === pt.dataset.methodId);
        pt.addEventListener("click", () => {
          selectedId = m.id;
          renderScatter();
          renderFocus();
        });
        pt.addEventListener("mousemove", e => {
          showTip(e, `
            <strong>${m.name}</strong> (${m.categoryLabel})<br>
            OOD-all: <span class="mono">${m.ood.toFixed(1)} ± ${m.oodSd.toFixed(1)}%</span><br>
            Base err: <span class="mono">${m.baseErr.toFixed(3)} ± ${m.baseErrSd.toFixed(3)}</span><br>
            CS-AUC: <span class="mono">${m.csAuc.toFixed(1)} ± ${m.csAucSd.toFixed(1)}%</span>
          `);
        });
        pt.addEventListener("mouseleave", hideTip);
      });
    }

    function renderFocus() {
      if (!detailBox) return;
      const m = DATA.table2.find(x => x.id === selectedId) || DATA.table2[0];
      const core = DATA.table2[0];
      const cfg = presets[activePreset];
      const dOod = m.ood - core.ood;
      const dErr = m.baseErr - core.baseErr;
      const dCs = m.csAuc - core.csAuc;
      const fmtD = (v, unit, invert) => {
        if (m.id === core.id) return `<span style="color:#1d4e89;">Reference</span>`;
        const good = invert ? v < 0 : v > 0;
        const col = good ? "#2d8659" : "#b83b35";
        return `<span style="color:${col};">${v > 0 ? "+" : ""}${v.toFixed(unit === "m/s" ? 3 : 1)} ${unit}</span>`;
      };

      detailBox.innerHTML = `
        <div style="margin-bottom:12px;padding:13px 15px;border:1px solid rgba(21,70,110,0.2);border-left:3px solid #15466e;border-radius:8px;background:#eef4fa;">
          <div style="font-family:JetBrains Mono,monospace;font-size:0.71rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#15466e;margin-bottom:4px;">Reading the comparison</div>
          <div style="font-size:0.82rem;color:#1e293b;line-height:1.52;">${cfg.callout}</div>
        </div>
        <div style="padding:14px 16px;border:1px solid #d8e1ea;border-radius:8px;background:#ffffff;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
            <strong style="font-size:0.94rem;color:#111827;">${m.name}</strong>
            <span class="role-pill role-core">${m.budget}</span>
          </div>
          <p style="font-size:0.81rem;color:#334155;margin:0 0 11px;line-height:1.52;">${m.note}</p>
          <div style="display:flex;flex-direction:column;gap:7px;font-size:0.79rem;">
            <div style="display:flex;justify-content:space-between;padding:7px 10px;background:#fafbfd;border:1px solid #e8eef4;border-radius:6px;">
              <span>OOD-all success ↑</span>
              <span class="mono"><strong>${m.ood.toFixed(1)} ± ${m.oodSd.toFixed(1)}%</strong> (${fmtD(dOod, "pp", false)})</span>
            </div>
            <div style="display:flex;justify-content:space-between;padding:7px 10px;background:#fafbfd;border:1px solid #e8eef4;border-radius:6px;">
              <span>Base (m/s) ↓</span>
              <span class="mono"><strong>${m.baseErr.toFixed(3)} ± ${m.baseErrSd.toFixed(3)}</strong> (${fmtD(dErr, "m/s", true)})</span>
            </div>
            <div style="display:flex;justify-content:space-between;padding:7px 10px;background:#fafbfd;border:1px solid #e8eef4;border-radius:6px;">
              <span>CS-AUC ↑</span>
              <span class="mono"><strong>${m.csAuc.toFixed(1)} ± ${m.csAucSd.toFixed(1)}%</strong> (${fmtD(dCs, "pp", false)})</span>
            </div>
          </div>
        </div>
      `;
    }

    document.querySelectorAll("[data-bench-preset]").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-bench-preset]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        activePreset = btn.dataset.benchPreset;
        renderScatter();
        renderFocus();
      });
    });

    window.addEventListener("resize", renderScatter);
    renderScatter();
    renderFocus();
  }

  window.addEventListener("DOMContentLoaded", () => {
    initTrialSummary();
    initCompositionLab();
    initCoreVsFullScaling();
    initBenchmarks();
  });
})();
