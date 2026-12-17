// Interactive 7-Group Control Capability (Appendix Table 13) & Accepted Range Reach (Fig. 3b)
// + Common-Severity Evaluation Path (Appendix Table 10)
// 100% strictly grounded in manuscript tables & CSVs — zero estimated polygons, zero unit mixing.

(function () {
  const DATA = window.HORIZON_DATA;

  class DomainRadarLab {
    constructor() {
      this.canvas = document.getElementById("radarCanvas");
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext("2d");
      this.tooltip = document.getElementById("floatTooltip");

      // Contiguous 7-axis layout: 4 Core groups (right arc) -> 3 Non-Core groups (left arc)
      this.axisOrder = [
        "actuation", "mass", "com", "disturbance", "contact", "inertia", "initial_state"
      ];
      this.domainMap = {};
      DATA.domains.forEach(d => { this.domainMap[d.id] = d; });

      this.view = "capability";       // "capability" (Table 13) | "reach" (Fig. 3b)
      this.compareKey = "core_full";  // "core_full" | "gram" | "distillation" | "active_dr"
      this.severity = 0.50;
      this.hoverAxis = -1;

      this.bindControls();
      this.syncUI();
      this.draw();
    }

    bindControls() {
      const viewBtns = document.querySelectorAll("[data-radar-view]");
      viewBtns.forEach(btn => {
        btn.addEventListener("click", () => {
          viewBtns.forEach(b => b.classList.remove("active"));
          btn.classList.add("active");
          this.view = btn.dataset.radarView;
          this.syncUI();
          this.draw();
        });
      });

      const cmpBtns = document.querySelectorAll("[data-cap-compare]");
      cmpBtns.forEach(btn => {
        btn.addEventListener("click", () => {
          cmpBtns.forEach(b => b.classList.remove("active"));
          btn.classList.add("active");
          this.compareKey = btn.dataset.capCompare;
          this.syncUI();
          this.draw();
        });
      });

      const slider = document.getElementById("severitySlider");
      const valEl = document.getElementById("severityVal");
      const stopBtns = document.querySelectorAll("[data-severity-stop]");

      const setSeverity = (val) => {
        this.severity = Math.max(0, Math.min(1, parseFloat(val)));
        if (slider) slider.value = this.severity.toFixed(2);
        if (valEl) valEl.textContent = `s = ${this.severity.toFixed(2)}`;
        stopBtns.forEach(b => {
          b.classList.toggle("active", Math.abs(parseFloat(b.dataset.severityStop) - this.severity) < 0.01);
        });
        this.renderParamTable();
        this.draw();
      };

      if (slider) slider.addEventListener("input", e => setSeverity(e.target.value));
      stopBtns.forEach(b => b.addEventListener("click", () => setSeverity(b.dataset.severityStop)));

      // Interactive hover over radar axes
      this.canvas.addEventListener("mousemove", e => this.onMouseMove(e));
      this.canvas.addEventListener("mouseleave", () => {
        if (this.hoverAxis !== -1) {
          this.hoverAxis = -1;
          this.draw();
        }
        this.hideTooltip();
      });
      window.addEventListener("resize", () => this.draw());
    }

    getActiveSeries() {
      if (this.view === "reach") {
        return [
          DATA.radarReach.base,
          DATA.radarReach.mlp,
          DATA.radarReach.transformer
        ];
      }
      const list = [
        DATA.radarCapability.horizon_full,
        DATA.radarCapability.horizon_core
      ];
      if (this.compareKey !== "core_full" && DATA.radarCapability[this.compareKey]) {
        list.unshift(DATA.radarCapability[this.compareKey]);
      }
      return list;
    }

    syncUI() {
      const overlayBar = document.getElementById("radarOverlayBar");
      const sub = document.getElementById("radarFigSub");
      const hint = document.getElementById("radarHint");
      const legend = document.getElementById("radarLegendStrip");

      if (overlayBar) overlayBar.style.display = this.view === "capability" ? "flex" : "none";

      if (this.view === "capability") {
        if (sub) sub.textContent = "Appendix Table 13 isolated OOD success (%) · 4 contiguous Core axes (right) vs. 3 non-Core axes (left)";
        if (hint) hint.innerHTML = "<strong>Interactive.</strong> Hover any axis to inspect exact mean ± SD values from Appendix Table 13. Toggle overlay baselines above, or switch to <em>Accepted Range Reach</em> to inspect Fig. 3b training coverage separately.";
        if (legend) {
          const items = [
            `<span class="legend-item"><span class="swatch" style="background:rgba(45,134,89,0.28);border:1.8px solid #2d8659;"></span> HORIZON (Core)</span>`,
            `<span class="legend-item"><span class="swatch" style="background:rgba(29,78,137,0.22);border:1.8px solid #1d4e89;"></span> HORIZON (Full)</span>`
          ];
          if (this.compareKey !== "core_full" && DATA.radarCapability[this.compareKey]) {
            const b = DATA.radarCapability[this.compareKey];
            items.push(`<span class="legend-item"><span style="display:inline-block;width:14px;border-top:2px dashed ${b.color};"></span> ${b.label}</span>`);
          }
          legend.innerHTML = items.join("");
        }
      } else {
        if (sub) sub.textContent = "Figure 3b CSV accepted training-range coverage (% of search limit) for the 7-group run · Separate from control success";
        if (hint) hint.innerHTML = "<strong>Interactive.</strong> Drag the Common-Severity slider <em>s</em> on the right: at <em>s</em> = 0 the amber sweep coincides with exact Base ranges, and at <em>s</em> = 1 it reaches the 100% search limit. Note: range reach summarizes accepted training coverage, not control success.";
        if (legend) {
          legend.innerHTML = [
            `<span class="legend-item"><span class="swatch" style="background:rgba(29,78,137,0.24);border:1.8px solid #1d4e89;"></span> Transformer (Full)</span>`,
            `<span class="legend-item"><span style="display:inline-block;width:14px;border-top:2px dashed #7c5295;"></span> MLP (Full)</span>`,
            `<span class="legend-item"><span class="swatch" style="background:rgba(100,116,139,0.28);border:1.5px solid #64748b;"></span> Base-DR</span>`,
            `<span class="legend-item"><span style="display:inline-block;width:14px;border-top:2px dashed #c98a1e;"></span> Eval sweep s</span>`
          ].join("");
        }
      }

      this.renderModeMeta();
      this.renderParamTable();
    }

    renderModeMeta() {
      const box = document.getElementById("radarModeSummary");
      if (!box) return;

      if (this.view === "capability") {
        const core = DATA.radarCapability.horizon_core;
        const full = DATA.radarCapability.horizon_full;
        const focus = this.compareKey === "core_full" ? core : DATA.radarCapability[this.compareKey];

        const core4 = (core.values.actuation + core.values.mass + core.values.com + core.values.disturbance) / 4;
        const full4 = (full.values.actuation + full.values.mass + full.values.com + full.values.disturbance) / 4;
        const focus4 = (focus.values.actuation + focus.values.mass + focus.values.com + focus.values.disturbance) / 4;

        if (this.compareKey === "core_full") {
          box.innerHTML = `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
              <strong style="font-size:0.9rem;color:#0f172a;">HORIZON (Core) vs. HORIZON (Full)</strong>
              <span class="role-pill role-core">Appendix Table 13</span>
            </div>
            <p style="margin:0;font-size:0.81rem;color:#334155;line-height:1.5;">${core.summary}</p>
            <div class="mode-metrics-mini">
              <div class="mini-stat"><div class="k">OOD-all ↑</div><div class="v" style="color:#2d8659;">36.8% <span style="font-size:0.7rem;color:#64748b;font-weight:500;">vs 28.1%</span></div></div>
              <div class="mini-stat"><div class="k">4-Core Avg ↑</div><div class="v">${core4.toFixed(1)}% <span style="font-size:0.7rem;color:#64748b;font-weight:500;">vs ${full4.toFixed(1)}%</span></div></div>
              <div class="mini-stat"><div class="k">Base err ↓</div><div class="v">0.106 <span style="font-size:0.7rem;color:#64748b;font-weight:500;">vs 0.127</span></div></div>
            </div>
          `;
        } else {
          box.innerHTML = `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
              <strong style="font-size:0.9rem;color:#0f172a;">Baseline Overlay: ${focus.label}</strong>
              <span class="role-pill role-extrap">${focus.badge}</span>
            </div>
            <p style="margin:0;font-size:0.81rem;color:#334155;line-height:1.5;">${focus.summary}</p>
            <div class="mode-metrics-mini">
              <div class="mini-stat"><div class="k">OOD-all ↑</div><div class="v">${focus.oodSuccess.toFixed(1)}% <span style="font-size:0.7rem;color:#2d8659;font-weight:600;">(Core 36.8%)</span></div></div>
              <div class="mini-stat"><div class="k">4-Core Avg ↑</div><div class="v">${focus4.toFixed(1)}% <span style="font-size:0.7rem;color:#2d8659;font-weight:600;">(Core ${core4.toFixed(1)}%)</span></div></div>
              <div class="mini-stat"><div class="k">Base err ↓</div><div class="v">${focus.baseErr.toFixed(3)} <span style="font-size:0.7rem;color:#64748b;font-weight:500;">m/s</span></div></div>
            </div>
          `;
        }
      } else {
        box.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
            <strong style="font-size:0.9rem;color:#0f172a;">Accepted Training Coverage (7-Group Full Run)</strong>
            <span class="role-pill role-core">Figure 3b CSV</span>
          </div>
          <p style="margin:0;font-size:0.81rem;color:#334155;line-height:1.5;">Exact group-wise range reach (%) from the joint 7-group curriculum. The cached Transformer extends accepted training ranges well beyond MLP on history-sensitive groups (<strong>+41.0 pp</strong> Dist, <strong>+28.3 pp</strong> COM, <strong>+16.3 pp</strong> Act), while Base-DR remains near nominal.</p>
          <div class="mode-metrics-mini">
            <div class="mini-stat"><div class="k">Disturbance Δ</div><div class="v" style="color:#2d8659;">+41.0 pp</div></div>
            <div class="mini-stat"><div class="k">COM Δ</div><div class="v" style="color:#2d8659;">+28.3 pp</div></div>
            <div class="mini-stat"><div class="k">Actuation Δ</div><div class="v" style="color:#2d8659;">+16.3 pp</div></div>
          </div>
        `;
      }
    }

    formatInterval(base, limit, s) {
      const lo = base[0] + s * (limit[0] - base[0]);
      const hi = base[1] + s * (limit[1] - base[1]);
      const maxAbs = Math.max(Math.abs(lo), Math.abs(hi));
      const decimals = maxAbs >= 10 ? 1 : (maxAbs >= 0.05 ? 2 : 3);
      const fmt = (v) => (Math.abs(v) < 1e-6 ? (0).toFixed(decimals) : v.toFixed(decimals));
      return `[${fmt(lo)}, ${fmt(hi)}]`;
    }

    renderParamTable() {
      const tbody = document.getElementById("severityParamBody");
      if (!tbody) return;
      const s = this.severity;
      const isReachView = this.view === "reach";

      tbody.innerHTML = this.axisOrder.map(id => {
        const d = this.domainMap[id];
        const primary = d.params[0];
        const roleHtml = isReachView
          ? `<span class="role-pill role-core">Full Expanded</span>`
          : (d.isCore
            ? `<span class="role-pill role-core">Core Expanded</span>`
            : `<span class="role-pill role-extrap">Base-Held</span>`);
        const extraCount = d.params.length > 1 ? ` <span style="color:#64748b;font-size:0.7rem;">+${d.params.length - 1}</span>` : "";
        return `
          <tr>
            <td>
              <span class="domain-chip">
                <span class="domain-dot" style="background:${d.color}"></span>
                ${d.name}
              </span>
            </td>
            <td>${roleHtml}</td>
            <td style="color:#475569;">${primary.name}${extraCount}</td>
            <td class="mono" style="font-weight:600;color:#0f172a;white-space:nowrap;">
              ${this.formatInterval(primary.base, primary.limit, s)} <span style="color:#64748b;font-weight:400;">${primary.unit}</span>
            </td>
          </tr>
        `;
      }).join("");
    }

    getGeometry(w, h) {
      const cx = w * 0.5;
      const cy = h * 0.525;
      const maxR = Math.min(w, h) * 0.335;
      const N = this.axisOrder.length;
      const startAngle = -Math.PI / 2; // Axis 0 (Actuation) at 12 o'clock; 0..3 Core on right arc, 4..6 Non-Core on left arc
      const pt = (idx, rFrac) => {
        const ang = startAngle + (idx / N) * Math.PI * 2;
        return {
          x: cx + Math.cos(ang) * maxR * rFrac,
          y: cy + Math.sin(ang) * maxR * rFrac,
          ang
        };
      };
      return { cx, cy, maxR, N, startAngle, pt };
    }

    onMouseMove(e) {
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const { cx, cy, maxR, N, startAngle } = this.getGeometry(rect.width, 392);

      const dx = mx - cx;
      const dy = my - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR * 1.28 || dist < 12) {
        if (this.hoverAxis !== -1) {
          this.hoverAxis = -1;
          this.draw();
        }
        this.hideTooltip();
        return;
      }

      let ang = Math.atan2(dy, dx) - startAngle;
      while (ang < 0) ang += Math.PI * 2;
      const idx = Math.round((ang / (Math.PI * 2)) * N) % N;

      if (idx !== this.hoverAxis) {
        this.hoverAxis = idx;
        this.draw();
      }
      this.showAxisTooltip(e, idx);
    }

    showAxisTooltip(e, idx) {
      if (!this.tooltip) return;
      const id = this.axisOrder[idx];
      const d = this.domainMap[id];
      const tag = d.isCore ? "Core (Expanded)" : "Non-Core (Base-Held in Core)";

      let rowsHtml = "";
      if (this.view === "capability") {
        const series = this.getActiveSeries().slice().reverse();
        const coreV = DATA.radarCapability.horizon_core.values[id];
        const fullV = DATA.radarCapability.horizon_full.values[id];
        const diff = coreV - fullV;
        rowsHtml = series.map(s => `
          <div style="display:flex;justify-content:space-between;gap:14px;margin-top:3px;">
            <span style="color:${s.color};font-weight:600;">● ${s.label}</span>
            <span class="mono"><strong>${s.values[id].toFixed(1)}</strong> ± ${s.sd[id].toFixed(1)}%</span>
          </div>
        `).join("") + `
          <div style="margin-top:5px;padding-top:4px;border-top:1px solid rgba(255,255,255,0.16);display:flex;justify-content:space-between;font-size:0.74rem;">
            <span style="color:#cbd5e1;">Core − Full</span>
            <span class="mono" style="font-weight:700;color:${diff >= 0 ? "#6ee7b7" : "#93c5fd"};">${diff >= 0 ? "+" : ""}${diff.toFixed(1)} pp</span>
          </div>
        `;
      } else {
        const t = DATA.radarReach.transformer.values[id];
        const m = DATA.radarReach.mlp.values[id];
        const b = DATA.radarReach.base.values[id];
        const sw = b + this.severity * (100 - b);
        const diff = t - m;
        rowsHtml = `
          <div style="display:flex;justify-content:space-between;gap:14px;margin-top:3px;"><span style="color:#93c5fd;font-weight:600;">● Transformer (Full)</span><span class="mono"><strong>${t.toFixed(1)}%</strong></span></div>
          <div style="display:flex;justify-content:space-between;gap:14px;margin-top:2px;"><span style="color:#d8b4fe;font-weight:600;">● MLP (Full)</span><span class="mono">${m.toFixed(1)}%</span></div>
          <div style="display:flex;justify-content:space-between;gap:14px;margin-top:2px;"><span style="color:#cbd5e1;">● Base-DR</span><span class="mono">${b.toFixed(1)}%</span></div>
          <div style="display:flex;justify-content:space-between;gap:14px;margin-top:2px;"><span style="color:#fcd34d;">◌ Sweep s=${this.severity.toFixed(2)}</span><span class="mono">${sw.toFixed(1)}%</span></div>
          <div style="margin-top:5px;padding-top:4px;border-top:1px solid rgba(255,255,255,0.16);display:flex;justify-content:space-between;font-size:0.74rem;">
            <span style="color:#cbd5e1;">Transformer − MLP</span>
            <span class="mono" style="font-weight:700;color:${diff >= 0 ? "#6ee7b7" : "#fca5a5"};">${diff >= 0 ? "+" : ""}${diff.toFixed(1)} pp</span>
          </div>
        `;
      }

      this.tooltip.innerHTML = `
        <div style="font-weight:700;margin-bottom:2px;">${d.name} <span style="font-weight:400;color:#94a3b8;font-size:0.72rem;">· ${tag}</span></div>
        ${rowsHtml}
      `;
      this.tooltip.classList.add("show");
      const pad = 14;
      const tw = this.tooltip.offsetWidth || 220;
      const th = this.tooltip.offsetHeight || 90;
      const left = Math.min(window.innerWidth - tw - 12, e.clientX + pad);
      const top = Math.max(12, Math.min(window.innerHeight - th - 12, e.clientY - 12));
      this.tooltip.style.left = `${left}px`;
      this.tooltip.style.top = `${top}px`;
    }

    hideTooltip() {
      if (this.tooltip) this.tooltip.classList.remove("show");
    }

    draw() {
      const dpr = window.devicePixelRatio || 1;
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width === 0) return;
      const w = rect.width;
      const h = 392;
      if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
        this.canvas.width = Math.round(w * dpr);
        this.canvas.height = Math.round(h * dpr);
        this.canvas.style.height = h + "px";
      }

      const ctx = this.ctx;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const { cx, cy, maxR, N, startAngle, pt } = this.getGeometry(w, h);

      // 1. Subtle sector shading distinguishing contiguous 4-Core axes (0..3) vs 3 Non-Core axes (4..6)
      const halfStep = Math.PI / N;
      const coreStart = startAngle - halfStep;
      const coreEnd = startAngle + (3 / N) * Math.PI * 2 + halfStep;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, maxR, coreStart, coreEnd);
      ctx.closePath();
      ctx.fillStyle = "rgba(45, 134, 89, 0.045)";
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, maxR, coreEnd, coreStart + Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = "rgba(100, 116, 139, 0.04)";
      ctx.fill();

      // 2. Concentric heptagonal grid (25%, 50%, 75%, 100%)
      [1.0, 0.75, 0.50, 0.25].forEach((ring, ri) => {
        ctx.beginPath();
        for (let i = 0; i < N; i++) {
          const p = pt(i, ring);
          i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
        }
        ctx.closePath();
        if (ri === 0) {
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = "#94a3b8";
          ctx.lineWidth = 1.15;
        } else {
          ctx.setLineDash([2, 3]);
          ctx.strokeStyle = "#dce4ef";
          ctx.lineWidth = 1;
        }
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // 3. Spokes + hover highlight
      for (let i = 0; i < N; i++) {
        const p = pt(i, 1.0);
        const isHov = i === this.hoverAxis;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = isHov ? this.domainMap[this.axisOrder[i]].color : "#e2e8f0";
        ctx.lineWidth = isHov ? 2.0 : 1;
        ctx.stroke();
      }

      // Percentage ring ticks along the vertical Actuation spoke
      ctx.font = "500 9.5px JetBrains Mono, monospace";
      ctx.fillStyle = "#94a3b8";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      [0.25, 0.50, 0.75, 1.0].forEach(r => {
        const p = pt(0, r);
        ctx.fillText(`${Math.round(r * 100)}%`, p.x + 5, p.y + (r === 1.0 ? 8 : 0));
      });

      // 4. Draw exact data polygons
      const drawPoly = (valuesMap, fill, stroke, lineWidth = 2, dash = [], showDots = true) => {
        ctx.beginPath();
        this.axisOrder.forEach((id, i) => {
          const p = pt(i, Math.max(0.02, valuesMap[id] / 100));
          i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
        });
        ctx.closePath();
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        ctx.setLineDash(dash);
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
        ctx.setLineDash([]);

        if (showDots) {
          this.axisOrder.forEach((id, i) => {
            const p = pt(i, Math.max(0.02, valuesMap[id] / 100));
            const rDot = i === this.hoverAxis ? 4.6 : 3.2;
            ctx.beginPath();
            ctx.arc(p.x, p.y, rDot, 0, Math.PI * 2);
            ctx.fillStyle = stroke;
            ctx.fill();
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1.2;
            ctx.stroke();
          });
        }
      };

      const series = this.getActiveSeries();
      series.forEach(s => {
        drawPoly(s.values, s.fill, s.color, s.lineWidth, s.dash, s.id !== "base");
      });

      // 5. On Accepted Range Reach view, draw exact Common-Severity Sweep s polygon (units match 1:1!)
      if (this.view === "reach") {
        const baseVals = DATA.radarReach.base.values;
        const sweepVals = {};
        this.axisOrder.forEach(id => {
          sweepVals[id] = baseVals[id] + this.severity * (100 - baseVals[id]);
        });
        drawPoly(sweepVals, null, "#c98a1e", 1.9, [6, 4], false);
      }

      // 6. Axis labels with domain color dots
      this.axisOrder.forEach((id, i) => {
        const d = this.domainMap[id];
        const p = pt(i, 1.18);
        const dotP = pt(i, 1.0);
        const isHov = i === this.hoverAxis;

        ctx.beginPath();
        ctx.arc(dotP.x, dotP.y, isHov ? 5.2 : 3.8, 0, Math.PI * 2);
        ctx.fillStyle = d.color;
        ctx.fill();

        ctx.font = (d.isCore || isHov) ? "700 11.5px Inter, sans-serif" : "500 11px Inter, sans-serif";
        ctx.fillStyle = isHov ? d.color : (d.isCore ? "#0f172a" : "#64748b");
        ctx.textAlign = Math.abs(p.x - cx) < 18 ? "center" : (p.x < cx ? "right" : "left");
        ctx.textBaseline = "middle";
        const labelY = i === 0 ? p.y - 4 : p.y;
        ctx.fillText(d.name, p.x, labelY);

        // Subtle compact value sublabel on hovered axis or for Core vs Full clarity
        if (this.view === "capability") {
          const coreV = DATA.radarCapability.horizon_core.values[id];
          const fullV = DATA.radarCapability.horizon_full.values[id];
          ctx.font = "600 9.5px JetBrains Mono, monospace";
          ctx.fillStyle = coreV >= fullV ? "#2d8659" : "#1d4e89";
          ctx.fillText(`${coreV.toFixed(1)} / ${fullV.toFixed(1)}%`, p.x, labelY + 13);
        } else {
          const trV = DATA.radarReach.transformer.values[id];
          ctx.font = "600 9.5px JetBrains Mono, monospace";
          ctx.fillStyle = "#1d4e89";
          ctx.fillText(`${trV.toFixed(1)}%`, p.x, labelY + 13);
        }
      });

      // 7. Top corner badges (metric tag + Core/Non-Core hemisphere hint)
      this.drawTag(ctx, 12, 12,
        this.view === "capability" ? "Isolated OOD Success (%)" : `Range Reach (%) · s=${this.severity.toFixed(2)}`,
        this.view === "capability" ? "rgba(238, 246, 241, 0.95)" : "rgba(254, 247, 232, 0.95)",
        this.view === "capability" ? "rgba(45, 134, 89, 0.35)" : "rgba(201, 138, 30, 0.42)",
        this.view === "capability" ? "#1e5e3d" : "#925e08"
      );

      // Subtle sector legend at bottom corners
      ctx.font = "600 9.5px JetBrains Mono, monospace";
      ctx.textBaseline = "bottom";
      ctx.textAlign = "left";
      ctx.fillStyle = "#64748b";
      ctx.fillText("◀ 3 Non-Core (Base-held in Core)", 12, h - 8);
      ctx.textAlign = "right";
      ctx.fillStyle = "#2d8659";
      ctx.fillText("4-Group Core ▶", w - 12, h - 8);

      ctx.restore();
    }

    drawTag(ctx, x, y, text, bg, border, fg) {
      ctx.font = "600 10.5px JetBrains Mono, monospace";
      const tw = ctx.measureText(text).width;
      const pw = tw + 18;
      const ph = 24;
      ctx.fillStyle = bg;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      this.roundRect(ctx, x, y, pw, ph, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fg;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(text, x + 9, y + ph / 2);
    }

    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    window._radarLab = new DomainRadarLab();
  });
})();
