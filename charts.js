// Interactive Analytical Visualizations strictly backed by HORIZON paper data
// - Module 3: Matched Mechanism Ablations (Table 1) & Range Reach (Fig. 3b)
// - Module 4: 7-Domain Pairwise Interaction Network & RCS-AUC (Fig. 4) + Core-vs-Full Scaling (91 Combos)
// - Module 5: Interactive Multi-Metric Benchmark Pareto Explorer & Sortable Table 2
// - Module 6: Quantitative 120-Trial Hardware Evaluation Breakdown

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
     MODULE 3A: TABLE 1 MATCHED MECHANISM ABLATIONS
     ======================================================================== */
  function initTable1() {
    const container = document.getElementById("table1Container");
    if (!container) return;
    const filterBtns = document.querySelectorAll("[data-t1-filter]");
    let currentFilter = "all";

    const render = () => {
      const rows = DATA.table1.filter(r => currentFilter === "all" || r.group === currentFilter);
      container.innerHTML = rows.map(r => {
        const wText = r.withSd !== null ? `${r.withMean.toFixed(2)} ± ${r.withSd.toFixed(2)}` : `${r.withMean.toFixed(2)}`;
        const woText = r.withoutSd !== null ? `${r.withoutMean.toFixed(2)} ± ${r.withoutSd.toFixed(2)}` : `${r.withoutMean.toFixed(2)}`;
        return `
          <div class="ablation-row">
            <div class="ablation-head">
              <div>
                <div class="ablation-name">${r.component}</div>
                <div style="font-size:0.74rem;color:#64748b;">Metric: ${r.evaluation}</div>
              </div>
              <span class="delta-badge">${r.delta}</span>
            </div>
            <div class="bar-pair">
              <div class="bar-line">
                <span style="font-weight:600;color:#1d4e89;">${r.withLabel}</span>
                <div class="bar-track"><div class="bar-fill with" style="width:${r.withMean}%"></div></div>
                <span class="mono" style="text-align:right;font-weight:700;color:#0f172a;">${wText}</span>
              </div>
              <div class="bar-line">
                <span style="color:#64748b;">${r.withoutLabel}</span>
                <div class="bar-track"><div class="bar-fill without" style="width:${r.withoutMean}%"></div></div>
                <span class="mono" style="text-align:right;color:#475569;">${woText}</span>
              </div>
            </div>
            <div class="ablation-note">${r.insight}</div>
          </div>
        `;
      }).join("");
    };

    filterBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        filterBtns.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        currentFilter = btn.dataset.t1Filter;
        render();
      });
    });

    render();
  }

  /* ========================================================================
     MODULE 3B: RANGE REACH COMPARATOR (Base vs MLP vs Transformer, Fig. 3b)
     ======================================================================== */
  function initRangeReach() {
    const container = document.getElementById("rangeReachContainer");
    if (!container) return;

    const order = ["actuation", "mass", "disturbance", "contact", "inertia", "com", "initial_state"];
    const map = {};
    DATA.domains.forEach(d => { map[d.id] = d; });

    container.innerHTML = order.map(id => {
      const d = map[id];
      const rr = d.rangeReach;
      const minV = Math.min(rr.base, rr.mlp, rr.transformer);
      const maxV = Math.max(rr.base, rr.mlp, rr.transformer);
      const deltaStr = rr.delta > 0 ? `+${rr.delta}` : `${rr.delta}`;
      const deltaColor = rr.delta > 0 ? "#2d8659" : "#64748b";
      return `
        <div class="reach-row" data-reach-id="${d.id}">
          <span class="domain-chip" style="font-size:0.8rem;">
            <span class="domain-dot" style="background:${d.color}"></span>
            ${d.name}
          </span>
          <div class="reach-track" title="Base ${rr.base}% → MLP ${rr.mlp}% → Transformer ${rr.transformer}%">
            <div class="reach-span" style="left:${minV}%;width:${maxV - minV}%;"></div>
            <div class="reach-dot base" style="left:${rr.base}%;"></div>
            <div class="reach-dot mlp" style="left:${rr.mlp}%;"></div>
            <div class="reach-dot trans" style="left:${rr.transformer}%;"></div>
          </div>
          <span class="mono" style="text-align:right;font-weight:700;color:${deltaColor};">${deltaStr} pp</span>
        </div>
      `;
    }).join("");

    container.querySelectorAll("[data-reach-id]").forEach(row => {
      const d = map[row.dataset.reachId];
      const rr = d.rangeReach;
      row.addEventListener("mousemove", e => {
        showTip(e, `
          <strong>${d.name} Range Reach</strong><br>
          Base: <span class="mono">${rr.base.toFixed(1)}%</span><br>
          MLP: <span class="mono">${rr.mlp.toFixed(1)}%</span><br>
          Transformer: <span class="mono">${rr.transformer.toFixed(1)}%</span><br>
          Δ (Trans − MLP): <strong class="mono">${rr.delta > 0 ? "+" : ""}${rr.delta} pp</strong>
        `);
      });
      row.addEventListener("mouseleave", hideTip);
    });
  }

  /* ========================================================================
     MODULE 4A: INTERACTIVE 5-DOMAIN PAIRWISE INTERACTION NETWORK & RCS-AUC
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
          <g class="net-edge" data-pair-idx="${idx}" style="cursor:pointer;">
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
        el.addEventListener("click", () => {
          selectedPairIdx = parseInt(el.dataset.pairIdx, 10);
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
        renderBars();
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
    const tabsEl = document.getElementById("scalingTabs");
    const svg = document.getElementById("scalingChartSvg");
    const detailEl = document.getElementById("scalingDetail");
    if (!tabsEl || !svg || !detailEl) return;

    let activeIdx = 4; // Highlight 7-group OOD-all or user can scrub 0..4

    function render() {
      tabsEl.innerHTML = DATA.coreVsFullScaling.map((item, i) => `
        <button class="scaling-tab ${i === activeIdx ? "active" : ""} ${item.delta < 0 ? "neg" : ""}" data-scale-idx="${i}">
          <div class="st-k">${item.kLabel}</div>
          <div class="st-v">${item.displayDelta}</div>
        </button>
      `).join("");

      tabsEl.querySelectorAll("[data-scale-idx]").forEach(b => {
        b.addEventListener("click", () => {
          activeIdx = parseInt(b.dataset.scaleIdx, 10);
          render();
        });
      });

      const cur = DATA.coreVsFullScaling[activeIdx];
      detailEl.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:5px;">
          <strong style="font-size:0.95rem;color:#0f172a;">${cur.headline}</strong>
          <span class="delta-badge" style="${cur.delta < 0 ? "background:#f1f5f9;color:#475569;" : ""}">${cur.displayDelta}</span>
        </div>
        <p style="margin:0;font-size:0.84rem;color:#334155;line-height:1.55;">${cur.detail}</p>
      `;

      // SVG Bar/Step Chart showing monotonic advantage growth: 3 -> 4 -> 5 -> 7 groups
      const W = 740, H = 190;
      const padL = 54, padR = 24, padT = 22, padB = 34;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const minY = -6, maxY = 11;
      const mapY = v => padT + ((maxY - v) / (maxY - minY)) * plotH;
      const zeroY = mapY(0);

      const barW = 74;
      const step = plotW / DATA.coreVsFullScaling.length;

      let gridHtml = [-5, 0, 5, 10].map(v => {
        const y = mapY(v);
        return `
          <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${v === 0 ? "#64748b" : "#e2e8f0"}" stroke-width="${v === 0 ? 1.5 : 1}" stroke-dasharray="${v === 0 ? "" : "3 3"}"/>
          <text x="${padL - 8}" y="${y + 3}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10" fill="#64748b">${v > 0 ? "+" + v : v}</text>
        `;
      }).join("");

      const barsHtml = DATA.coreVsFullScaling.map((d, i) => {
        const cx = padL + step * (i + 0.5);
        const yVal = mapY(d.delta);
        const top = Math.min(yVal, zeroY);
        const bh = Math.abs(yVal - zeroY);
        const isSel = i === activeIdx;
        const fill = d.delta >= 0 ? (isSel ? "#1d4e89" : "#5b89be") : (isSel ? "#64748b" : "#cbd5e1");
        const labelY = d.delta >= 0 ? top - 7 : top + bh + 13;
        return `
          <g data-bar-scale="${i}" style="cursor:pointer;">
            <rect x="${cx - barW / 2}" y="${top}" width="${barW}" height="${bh}" rx="5" fill="${fill}" opacity="${isSel ? 1 : 0.78}"/>
            <text x="${cx}" y="${labelY}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700" fill="${d.delta >= 0 ? "#1d4e89" : "#475569"}">
              ${d.displayDelta}
            </text>
            <text x="${cx}" y="${H - 10}" text-anchor="middle" font-family="Inter, sans-serif" font-size="10.5" font-weight="${isSel ? 700 : 500}" fill="${isSel ? "#0f172a" : "#64748b"}">
              ${d.stage}
            </text>
          </g>
        `;
      }).join("");

      svg.innerHTML = `
        ${gridHtml}
        <text x="14" y="${padT + plotH / 2}" transform="rotate(-90 14 ${padT + plotH / 2})" text-anchor="middle" font-family="Inter, sans-serif" font-size="10" font-weight="600" fill="#64748b">Core − Full (pp)</text>
        ${barsHtml}
      `;

      svg.querySelectorAll("[data-bar-scale]").forEach(g => {
        g.addEventListener("click", () => {
          activeIdx = parseInt(g.dataset.barScale, 10);
          render();
        });
      });
    }

    render();
  }

  /* ========================================================================
     MODULE 5: INTERACTIVE METHOD BENCHMARK SCATTER & SORTABLE TABLE 2
     ======================================================================== */
  function initBenchmarks() {
    const svg = document.getElementById("benchScatterSvg");
    const detailBox = document.getElementById("benchFocusBox");
    const tbody = document.getElementById("table2Body");
    if (!svg || !tbody) return;

    const presets = {
      cs_ood: {
        xKey: "csAuc", xSd: "csAucSd", xLabel: "CS-AUC (%) ↑", xMin: 24, xMax: 73, invertX: false,
        yKey: "ood",   ySd: "oodSd",   yLabel: "OOD-all Success (%) ↑", yMin: 5, yMax: 42,
        callout: "Key Finding: OpenAI ADR (61.5%) and w/o rollback (60.4%) nearly match HORIZON in CS-AUC (62.5%), yet drop sharply at the strongest joint shift (19.8% and 26.3% vs 36.8%)."
      },
      err_ood: {
        xKey: "baseErr", xSd: "baseErrSd", xLabel: "Base Tracking Error (m/s) ↓  (left is better)", xMin: 0.04, xMax: 0.45, invertX: false,
        yKey: "ood",     ySd: "oodSd",     yLabel: "OOD-all Success (%) ↑", yMin: 5, yMax: 42,
        callout: "Nominal-Tracking Trade-off: Base-DR (0.076) and Direct-wide (0.079) minimize Base error at the expense of OOD collapse. HORIZON Core forms the Pareto knee (0.106 error, 36.8% OOD-all)."
      },
      err_cs: {
        xKey: "baseErr", xSd: "baseErrSd", xLabel: "Base Tracking Error (m/s) ↓  (left is better)", xMin: 0.04, xMax: 0.45, invertX: false,
        yKey: "csAuc",   ySd: "csAucSd",   yLabel: "CS-AUC (%) ↑", yMin: 24, yMax: 68,
        callout: "Integrated Robustness vs Nominal Accuracy: HORIZON (Core) achieves the highest CS-AUC (62.5%) while maintaining near-nominal Base tracking (0.106 m/s — half of ADR and w/o rollback)."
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
    let activeCat = "all";
    let selectedId = "horizon_core";
    let sortKey = "ood";
    let sortAsc = false;

    function renderScatter() {
      const cfg = presets[activePreset];
      const W = 600, H = 370;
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

      // Highlight annotation for CS-AUC vs OOD divergence (placed cleanly in open right margin)
      let annotation = "";
      if (activePreset === "cs_ood") {
        const core = DATA.table2.find(m => m.id === "horizon_core");
        const adr = DATA.table2.find(m => m.id === "openai_adr");
        const x1 = mx(core.csAuc), y1 = my(core.ood);
        const x2 = mx(adr.csAuc), y2 = my(adr.ood);
        const bx = Math.max(x1, x2) + 18;
        const midY = (y1 + y2) / 2;
        annotation = `
          <path d="M ${x1 + 9} ${y1} L ${bx} ${y1} L ${bx} ${y2} L ${x2 + 8} ${y2}" fill="none" stroke="#15466e" stroke-width="1.35" stroke-dasharray="4 3" opacity="0.72"/>
          <rect x="${bx - 36}" y="${midY - 11}" width="84" height="22" rx="5" fill="#eef4fa" stroke="rgba(21,70,110,0.32)"/>
          <text x="${bx + 6}" y="${midY + 3}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" fill="#15466e">+17.0 pp</text>
        `;
      } else if (activePreset === "err_ood") {
        annotation = `
          <rect x="${padL + 8}" y="${padT + 8}" width="122" height="22" rx="5" fill="#ecf7f1" stroke="rgba(45,134,89,0.3)"/>
          <text x="${padL + 69}" y="${padT + 22}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" fill="#2d8659">↖ Pareto Optimal</text>
        `;
      }

      // Per-preset hand-tuned label offsets guaranteeing zero overlap
      const labelOffsets = {
        cs_ood: {
          horizon_core: [-12, 4, "end"],
          horizon_full: [-11, -6, "end"],
          wo_rollback:  [-11, 13, "end"],
          openai_adr:   [-10, 16, "end"],
          doraemon:     [-10, 4, "end"],
          linear:       [-9, -9, "end"],
          base_dr:      [-10, 3, "end"],
          distillation: [10, 4, "start"],
          direct_wide:  [10, 4, "start"],
          gram:         [10, 4, "start"],
          active_dr:    [10, 4, "start"]
        },
        err_ood: {
          horizon_core: [12, 4, "start"],
          horizon_full: [11, 4, "start"],
          wo_rollback:  [11, 4, "start"],
          openai_adr:   [11, 4, "start"],
          linear:       [-10, -8, "end"],
          doraemon:     [-10, 4, "end"],
          base_dr:      [10, -4, "start"],
          direct_wide:  [10, 6, "start"],
          distillation: [10, 4, "start"],
          gram:         [-10, 4, "end"],
          active_dr:    [-10, 4, "end"]
        },
        err_cs: {
          horizon_core: [12, -9, "start"],
          horizon_full: [-10, 12, "end"],
          openai_adr:   [10, -7, "start"],
          wo_rollback:  [10, 14, "start"],
          doraemon:     [-10, 4, "end"],
          linear:       [10, 5, "start"],
          distillation: [10, 4, "start"],
          direct_wide:  [10, -5, "start"],
          base_dr:      [10, 12, "start"],
          gram:         [-10, 4, "end"],
          active_dr:    [-10, 4, "end"]
        }
      };

      // Points with ±SD crosshairs
      const points = DATA.table2.map(m => {
        const visible = activeCat === "all" || m.category === activeCat || m.id === "horizon_core";
        const cx = mx(m[cfg.xKey]);
        const cy = my(m[cfg.yKey]);
        const dx = Math.abs(mx(m[cfg.xKey] + m[cfg.xSd]) - cx);
        const dy = Math.abs(my(m[cfg.yKey] + m[cfg.ySd]) - cy);
        const col = catColor[m.category];
        const isSel = m.id === selectedId;
        const isCore = m.id === "horizon_core";
        const r = isCore ? 8.5 : (isSel ? 7.5 : 6);
        const op = visible ? 1 : 0.16;

        const [ox, oy, anchor] = (labelOffsets[activePreset] && labelOffsets[activePreset][m.id]) || [10, 4, "start"];
        const lx = cx + ox;
        const ly = cy + oy;

        return `
          <g class="scatter-pt" data-method-id="${m.id}" opacity="${op}" style="cursor:pointer;">
            <line x1="${cx - dx}" y1="${cy}" x2="${cx + dx}" y2="${cy}" stroke="${col}" stroke-width="1.5" opacity="0.65"/>
            <line x1="${cx}" y1="${cy - dy}" x2="${cx}" y2="${cy + dy}" stroke="${col}" stroke-width="1.5" opacity="0.65"/>
            ${isSel ? `<circle cx="${cx}" cy="${cy}" r="${r + 5}" fill="none" stroke="${col}" stroke-width="2" stroke-dasharray="3 2"/>` : ""}
            <circle cx="${cx}" cy="${cy}" r="${r}" fill="${col}" stroke="#ffffff" stroke-width="2"/>
            ${visible ? `<text x="${lx}" y="${ly}" text-anchor="${anchor}" font-family="Inter, sans-serif" font-size="${isCore || isSel ? 11 : 10}" font-weight="${isCore || isSel ? 700 : 500}" fill="${isCore ? "#0f172a" : "#334155"}">${m.name}</text>` : ""}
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
        ${annotation}
        ${points}
      `;

      svg.querySelectorAll(".scatter-pt").forEach(pt => {
        const m = DATA.table2.find(x => x.id === pt.dataset.methodId);
        pt.addEventListener("click", () => {
          selectedId = m.id;
          renderScatter();
          renderFocus();
          renderTable();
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
          <div style="font-family:JetBrains Mono,monospace;font-size:0.71rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#15466e;margin-bottom:4px;">Analytical Takeaway</div>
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
              <span>Base tracking ↓</span>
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

    function renderTable() {
      const filtered = DATA.table2.filter(m => activeCat === "all" || m.category === activeCat);
      const sorted = [...filtered].sort((a, b) => {
        const diff = a[sortKey] - b[sortKey];
        return sortAsc ? diff : -diff;
      });

      tbody.innerHTML = sorted.map(m => {
        const isCore = m.id === "horizon_core";
        const isSel = m.id === selectedId;
        const oodPct = (m.ood / 40) * 100;
        const csPct = (m.csAuc / 70) * 100;
        return `
          <tr data-row-id="${m.id}" class="${isCore ? "row-highlight" : ""} ${isSel ? "row-selected" : ""}">
            <td>
              <span style="display:inline-flex;align-items:center;gap:7px;">
                <span class="domain-dot" style="background:${catColor[m.category]}"></span>
                <span>${m.name}</span>
              </span>
            </td>
            <td style="color:#64748b;font-size:0.78rem;">${m.categoryLabel}</td>
            <td>
              <div class="spark-cell">
                <div class="spark-bar"><div class="spark-fill" style="width:${oodPct}%;background:${isCore ? "#1d4e89" : "#64748b"};"></div></div>
                <span class="mono" style="${isCore ? "font-weight:700;color:#1d4e89;" : ""}">${m.ood.toFixed(1)} ± ${m.oodSd.toFixed(1)}</span>
              </div>
            </td>
            <td class="mono" style="${m.id === "base_dr" ? "font-weight:700;color:#2d8659;" : ""}">${m.baseErr.toFixed(3)} ± ${m.baseErrSd.toFixed(3)}</td>
            <td>
              <div class="spark-cell">
                <div class="spark-bar"><div class="spark-fill" style="width:${csPct}%;background:${isCore ? "#2d8659" : "#94a3b8"};"></div></div>
                <span class="mono" style="${isCore ? "font-weight:700;color:#2d8659;" : ""}">${m.csAuc.toFixed(1)} ± ${m.csAucSd.toFixed(1)}</span>
              </div>
            </td>
          </tr>
        `;
      }).join("");

      tbody.querySelectorAll("tr").forEach(tr => {
        tr.addEventListener("click", () => {
          selectedId = tr.dataset.rowId;
          renderScatter();
          renderFocus();
          renderTable();
        });
      });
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

    document.querySelectorAll("[data-bench-cat]").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-bench-cat]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        activeCat = btn.dataset.benchCat;
        renderScatter();
        renderTable();
      });
    });

    document.querySelectorAll("[data-sort-key]").forEach(th => {
      th.addEventListener("click", () => {
        const key = th.dataset.sortKey;
        if (sortKey === key) {
          sortAsc = !sortAsc;
        } else {
          sortKey = key;
          sortAsc = key === "baseErr"; // lower is better default for error
        }
        renderTable();
      });
    });

    renderScatter();
    renderFocus();
    renderTable();
  }

  /* ========================================================================
     MODULE 6: QUANTITATIVE 120-TRIAL HARDWARE BREAKDOWN
     ======================================================================== */
  function initHardwareBreakdown() {
    const container = document.getElementById("hwBreakdownContainer");
    if (!container) return;

    container.innerHTML = DATA.hardwareTrials.conditions.map(c => {
      const pct = (c.horizonSuccess / c.total) * 100;
      const col = pct === 100 ? "#2d8659" : (pct >= 70 ? "#1d4e89" : "#c98a1e");
      return `
        <div class="hw-cond-item">
          <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:5px;">
            <strong style="font-size:0.86rem;color:#0f172a;">${c.name}</strong>
            <span class="mono" style="font-size:0.8rem;font-weight:700;color:${col};">HORIZON ${c.horizonSuccess}/${c.total} <span style="color:#94a3b8;font-weight:500;">(Base-DR 0/15)</span></span>
          </div>
          <div style="height:10px;background:#e8eef5;border-radius:999px;overflow:hidden;margin-bottom:5px;">
            <div style="height:100%;width:${pct}%;background:${col};border-radius:999px;"></div>
          </div>
          <div style="font-size:0.77rem;color:#64748b;">${c.failureDetail}</div>
        </div>
      `;
    }).join("");
  }

  window.addEventListener("DOMContentLoaded", () => {
    initTable1();
    initRangeReach();
    initCompositionLab();
    initCoreVsFullScaling();
    initBenchmarks();
    initHardwareBreakdown();
  });
})();
