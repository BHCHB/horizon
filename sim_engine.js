// Interactive 7D Physical-Domain Expansion & Capability Projection + Common-Severity Sweep

(function () {
  const DATA = window.HORIZON_DATA;

  /* ========================================================================
     1. INTERACTIVE 7D DOMAIN & CAPABILITY RADAR LAB (Interactive Figure 1)
     ======================================================================== */
  class DomainRadarLab {
    constructor() {
      this.canvas = document.getElementById("radarCanvas");
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext("2d");

      this.axisOrder = [
        "actuation", "mass", "com", "initial_state", "contact", "disturbance", "inertia"
      ];
      this.domainMap = {};
      DATA.domains.forEach(d => { this.domainMap[d.id] = d; });

      this.currentModeKey = "horizon_core";
      this.severity = 0.50;
      this.pulsePhase = 0;

      // Smoothly animated polygon state
      const initMode = DATA.radarModes[this.currentModeKey];
      this.animAccepted = { ...initMode.accepted };
      this.animCapability = { ...initMode.capability };

      this.bindControls();
      this.renderModeMeta();
      this.renderParamTable();
      this.loop();
    }

    bindControls() {
      const modeBtns = document.querySelectorAll("[data-radar-mode]");
      modeBtns.forEach(btn => {
        btn.addEventListener("click", () => {
          modeBtns.forEach(b => b.classList.remove("active"));
          btn.classList.add("active");
          this.currentModeKey = btn.dataset.radarMode;
          this.renderModeMeta();
          this.renderParamTable();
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
      };

      if (slider) {
        slider.addEventListener("input", e => setSeverity(e.target.value));
      }
      stopBtns.forEach(b => {
        b.addEventListener("click", () => setSeverity(b.dataset.severityStop));
      });
    }

    renderModeMeta() {
      const m = DATA.radarModes[this.currentModeKey];
      const box = document.getElementById("radarModeSummary");
      if (!box || !m) return;
      box.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
          <strong style="font-size:0.9rem;color:#0f172a;">${m.label}</strong>
          <span class="role-pill role-core">${m.badge}</span>
        </div>
        <p style="margin:0;font-size:0.81rem;color:#334155;line-height:1.5;">${m.summary}</p>
        <div class="mode-metrics-mini">
          <div class="mini-stat"><div class="k">OOD-all ↑</div><div class="v">${m.oodSuccess.toFixed(1)}%</div></div>
          <div class="mini-stat"><div class="k">CS-AUC ↑</div><div class="v">${m.csAuc.toFixed(1)}%</div></div>
          <div class="mini-stat"><div class="k">Base err ↓</div><div class="v">${m.baseErr.toFixed(3)}</div></div>
        </div>
      `;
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
      const isFull = this.currentModeKey === "horizon_full";
      const isBase = this.currentModeKey === "base_dr";
      const s = this.severity;

      tbody.innerHTML = DATA.domains.map(d => {
        const primary = d.params[0];
        const expanded = isFull ? true : (isBase ? false : d.isCore);
        const roleHtml = expanded
          ? `<span class="role-pill role-core">Expanded</span>`
          : `<span class="role-pill role-extrap">Base / Extrap.</span>`;
        const extraCount = d.params.length > 1 ? ` <span style="color:#64748b;font-size:0.7rem;">+${d.params.length - 1} more</span>` : "";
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

    draw() {
      const dpr = window.devicePixelRatio || 1;
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width === 0) return;
      const w = rect.width;
      const h = 390;
      if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
        this.canvas.width = Math.round(w * dpr);
        this.canvas.height = Math.round(h * dpr);
        this.canvas.style.height = h + "px";
      }

      const ctx = this.ctx;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.51;
      const maxR = Math.min(w, h) * 0.36;
      const N = this.axisOrder.length;
      const startAngle = -Math.PI / 2 + Math.PI / 7;

      const pt = (idx, rFrac) => {
        const ang = startAngle + (idx / N) * Math.PI * 2;
        return {
          x: cx + Math.cos(ang) * maxR * rFrac,
          y: cy + Math.sin(ang) * maxR * rFrac,
          ang
        };
      };

      // 1. Background heptagonal grid (search limit + rings)
      [1.0, 0.75, 0.50, 0.25].forEach((ring, ri) => {
        ctx.beginPath();
        for (let i = 0; i < N; i++) {
          const p = pt(i, ring);
          i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
        }
        ctx.closePath();
        if (ri === 0) {
          ctx.fillStyle = "#f4f7fb";
          ctx.fill();
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = "#94a3b8";
          ctx.lineWidth = 1.25;
        } else {
          ctx.setLineDash([2, 3]);
          ctx.strokeStyle = "#dbe4ef";
          ctx.lineWidth = 1;
        }
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // Spokes
      for (let i = 0; i < N; i++) {
        const p = pt(i, 1.0);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Interpolate smoothly toward target mode
      const target = DATA.radarModes[this.currentModeKey];
      this.axisOrder.forEach(id => {
        this.animAccepted[id] += (target.accepted[id] - this.animAccepted[id]) * 0.12;
        this.animCapability[id] += (target.capability[id] - this.animCapability[id]) * 0.12;
      });

      const drawPoly = (valuesMap, fill, stroke, lineWidth = 2, dash = []) => {
        ctx.beginPath();
        this.axisOrder.forEach((id, i) => {
          const p = pt(i, Math.max(0.06, valuesMap[id]));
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
      };

      // 2. Control Capability Envelope (Emerald — matches Fig 1b)
      drawPoly(this.animCapability, "rgba(45, 134, 89, 0.16)", "#2d8659", 2.0);

      // 3. Accepted Training Domain (Steel Blue — matches Fig 1a/b)
      drawPoly(this.animAccepted, "rgba(29, 78, 137, 0.20)", "#1d4e89", 2.2);

      // 4. Base near-nominal polygon
      const baseMap = { actuation: 0.10, mass: 0.10, com: 0.10, disturbance: 0.10, contact: 0.13, inertia: 0.11, initial_state: 0.14 };
      drawPoly(baseMap, "rgba(100, 116, 139, 0.24)", "#475569", 1.3);

      // 5. Rejected candidate wedge strictly OUTSIDE the green Capability polygon along Actuation axis (0)
      if (this.currentModeKey === "horizon_core" || this.currentModeKey === "horizon_full") {
        const pulse = 0.5 + 0.5 * Math.sin(this.pulsePhase * 2.2);
        const capAct  = this.animCapability.actuation;
        const capNext = this.animCapability.mass;
        const capPrev = this.animCapability.inertia;
        const vAct  = pt(0, capAct);
        const vNext = pt(1, capNext);
        const vPrev = pt(6, capPrev);
        const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

        // Base of rejected wedge sits strictly along the OUTER edge of the Capability polygon
        const bLeft  = lerp(vAct, vPrev, 0.24);
        const bRight = lerp(vAct, vNext, 0.24);
        const tipL   = pt(6.83, Math.min(0.97, capAct + 0.24 + 0.02 * pulse));
        const tipMid = pt(0.0,  Math.min(0.99, capAct + 0.27 + 0.02 * pulse));
        const tipR   = pt(0.17, Math.min(0.97, capAct + 0.24 + 0.02 * pulse));

        ctx.beginPath();
        ctx.moveTo(bLeft.x, bLeft.y);
        ctx.lineTo(tipL.x, tipL.y);
        ctx.lineTo(tipMid.x, tipMid.y);
        ctx.lineTo(tipR.x, tipR.y);
        ctx.lineTo(bRight.x, bRight.y);
        ctx.lineTo(vAct.x, vAct.y);
        ctx.closePath();
        ctx.fillStyle = `rgba(184, 59, 53, ${0.14 + 0.06 * pulse})`;
        ctx.fill();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = "#b83b35";
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 6. Interactive Severity Sweep Ring (User-controlled s in [0, 1])
      const sevRadius = 0.14 + this.severity * 0.86;
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const p = pt(i, sevRadius);
        i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = "#c98a1e";
      ctx.lineWidth = 2.0;
      ctx.stroke();
      ctx.setLineDash([]);

      // 7. Evaluation probe markers (Success / Forgetting / Failed / Untested)
      target.markers.forEach(m => {
        const p = pt(m.angleIdx, m.r);
        if (m.type === "success") {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2);
          ctx.fillStyle = "#2d8659";
          ctx.fill();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1.4;
          ctx.stroke();
        } else if (m.type === "forgetting" || m.type === "failed") {
          const s = 4.2;
          ctx.strokeStyle = m.type === "forgetting" ? "#6e4b8a" : "#b83b35";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(p.x - s, p.y - s); ctx.lineTo(p.x + s, p.y + s);
          ctx.moveTo(p.x + s, p.y - s); ctx.lineTo(p.x - s, p.y + s);
          ctx.stroke();
        } else if (m.type === "untested") {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4.0, 0, Math.PI * 2);
          ctx.fillStyle = "#ffffff";
          ctx.fill();
          ctx.strokeStyle = "#64748b";
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      });

      // Center Base label
      ctx.fillStyle = "#1e293b";
      ctx.font = "700 11px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Base", cx, cy);

      // Axis labels with domain color dot
      this.axisOrder.forEach((id, i) => {
        const d = this.domainMap[id];
        const p = pt(i, 1.18);
        const dotP = pt(i, 1.0);
        ctx.beginPath();
        ctx.arc(dotP.x, dotP.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = d.color;
        ctx.fill();

        ctx.font = d.isCore ? "700 11.5px Inter, sans-serif" : "500 11px Inter, sans-serif";
        ctx.fillStyle = d.isCore ? "#0f172a" : "#64748b";
        ctx.textAlign = p.x < cx - 20 ? "right" : (p.x > cx + 20 ? "left" : "center");
        ctx.textBaseline = "middle";
        ctx.fillText(d.name, p.x, p.y);
      });

      // Severity tag top-left
      ctx.fillStyle = "rgba(254, 247, 232, 0.94)";
      ctx.strokeStyle = "rgba(201, 138, 30, 0.45)";
      ctx.lineWidth = 1;
      this.roundRect(ctx, 12, 12, 152, 26, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#925e08";
      ctx.font = "600 11px JetBrains Mono, monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`Eval Sweep s = ${this.severity.toFixed(2)}`, 21, 25);

      ctx.restore();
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

    loop() {
      this.pulsePhase += 0.025;
      this.draw();
      requestAnimationFrame(() => this.loop());
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    window._radarLab = new DomainRadarLab();
  });
})();
