// Interactive Simulators for HORIZON Project Page
// 1. DomainRadarLab (Interactive 7D Physical-Domain Expansion & Capability Projection + Severity Sweep)
// 2. HorizonCurriculumSim (Live Checkpointed Expansion, L_k/C_k Gates, Learning-State Rollback vs Range-Only)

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

  /* ========================================================================
     2. LIVE HORIZON RECOVERABILITY SIMULATOR (Interactive Section 3 / Fig 2)
     Faithfully animates Eq. (1) S_k = L_k · C_k, Eq. (2) α-retry, and
     Coupled Learning-State Restoration vs Range-Only Retraction
     ======================================================================== */
  class HorizonCurriculumSim {
    constructor() {
      this.frontierCanvas = document.getElementById("simFrontierCanvas");
      this.stateCanvas = document.getElementById("simStateCanvas");
      if (!this.frontierCanvas || !this.stateCanvas) return;

      this.fCtx = this.frontierCanvas.getContext("2d");
      this.sCtx = this.stateCanvas.getContext("2d");

      // Algorithm hyperparameters (paper defaults)
      this.params = {
        rhoGrow: 1.50,
        alpha: 0.40,
        etaE: 0.50,
        etaL: 0.85,
        delta: 0.05
      };

      this.mode = "compare"; // "horizon" | "no_rollback" | "lk_only" | "ck_only" | "compare"
      this.playing = true;
      this.pendingShock = false;
      this.animTick = 0;

      this.reset();
      this.bindControls();
      this.loop();
    }

    createAgent(kind) {
      return {
        kind, // "horizon" | "no_rollback" | "lk_only" | "ck_only"
        phase: 0,
        fStar: 0.10,        // accepted boundary in [0, 1]
        fFail: null,        // failed bracket f_k^-
        fCand: 0.10,        // current proposal
        // Coupled learner state theta = (competence, baseDrift)
        // competence in [0.15, 1.0]: max physical boundary currently learnable without collapse
        // baseDrift in [0, 1.0]: how far learner drifted from nominal accepted manifold (forgetting!)
        theta: { x: 0.16, y: 0.04 },
        thetaStar: { x: 0.16, y: 0.04 },
        trail: [{ x: 0.16, y: 0.04, status: "init" }],
        rewindArc: null,    // visual rewind animation { from, to, progress }
        eStar: 0.105,       // accepted reference tracking error
        rStar: 1.00,        // accepted reference return
        // Live phase animation state
        phaseProgress: 0,   // 0..1 across 1500 PPO updates
        phasePlan: null,    // precomputed trajectory for current phase
        lastVerdict: null,  // { pass, Lk, Ck, ek, lk, ekStar, rkStar, action }
        history: [],        // list of completed phase records
        acceptedCount: 0,
        failedCount: 0,
        rollbackCount: 0
      };
    }

    reset() {
      this.primary = this.createAgent(this.mode === "compare" ? "horizon" : this.mode);
      this.shadow = this.mode === "compare" ? this.createAgent("no_rollback") : null;
      this.logs = [];
      this.pendingShock = false;

      this.beginPhase(this.primary);
      if (this.shadow) this.beginPhase(this.shadow);
      this.addLog("INIT", "BASE", "Saved initial accepted checkpoint θ★ at Base boundary f★ = 0.10.");
      this.renderTelemetry();
      this.renderLog();
    }

    proposeCandidate(agent) {
      const { rhoGrow, alpha } = this.params;
      const b = 1.0;
      if (agent.fFail !== null && agent.fFail > agent.fStar + 0.015) {
        // Eq. (2): bracketed refinement after failure
        return Math.min(b, agent.fStar + alpha * (agent.fFail - agent.fStar));
      }
      // Coarse expansion: Gamma(f*, b; rho) = b - (b - f*) / rho
      return Math.min(b, b - (b - agent.fStar) / rhoGrow);
    }

    beginPhase(agent, forceShock = false) {
      agent.phase += 1;
      agent.fCand = this.proposeCandidate(agent);
      agent.phaseProgress = 0;
      agent.rewindArc = null;

      // Mechanistic difficulty physics:
      // Smooth learnable jump depends on how close fCand is to current learner competence (theta.x)
      // plus penalty if learner already carries unresolved drift (theta.y) from un-restored failures!
      const effectiveJump = agent.fCand - agent.fStar;
      const driftPenalty = agent.theta.y * 0.42;
      const shockBoost = forceShock ? 0.24 : 0.0;

      // Difficulty ratio > 1.0 causes candidate destabilization / collapse
      // Notice: with default rhoGrow=1.5, early jump is ~0.30, whereas safe jump is ~0.21-0.25 ->
      // naturally triggers a realistic failure & bracketed α-retry!
      const safeJumpCapacity = Math.max(0.06, 0.235 - 0.06 * agent.fStar - driftPenalty);
      const overload = (effectiveJump + shockBoost) / safeJumpCapacity;

      // Deterministic pseudo-variation per phase for realistic feel
      const jitter = Math.sin(agent.phase * 2.7 + agent.fCand * 11) * 0.04;
      const severityLoad = overload + jitter;

      let targetX, targetY, ek, lk, ekStar, rkStar;

      if (severityLoad <= 1.02) {
        // Feasible expansion: learner adapts cleanly to new boundary
        const gain = effectiveJump * (0.86 - 0.25 * agent.theta.y);
        targetX = Math.min(0.96, agent.theta.x + gain);
        // Slight forgetting drift if jump is near edge
        const edgeStrain = Math.max(0, severityLoad - 0.72) * 0.09;
        targetY = Math.min(0.75, agent.theta.y * 0.88 + edgeStrain);

        ek = 0.24 + 0.22 * Math.max(0, severityLoad) + 0.28 * targetY;
        lk = Math.max(0.50, Math.min(0.99, 0.96 - 0.09 * Math.max(0, severityLoad - 0.3) - 0.24 * targetY));
        ekStar = agent.eStar * (1.0 + 0.03 * Math.max(0, severityLoad) + 0.35 * Math.max(0, targetY - agent.thetaStar.y));
        rkStar = agent.rStar * (1.0 - 0.025 * Math.max(0, severityLoad) - 0.22 * Math.max(0, targetY - agent.thetaStar.y));
      } else if (severityLoad <= 1.24) {
        // Non-collapsing drift (like Disturbance P2 or silent forgetting):
        // Candidate might almost look okay, OR retention degrades beyond 5%
        targetX = Math.min(0.95, agent.theta.x + effectiveJump * 0.32);
        targetY = Math.min(0.85, agent.theta.y + 0.22 + (severityLoad - 1.0) * 0.35);

        ek = 0.43 + (severityLoad - 1.02) * 0.55 + 0.18 * agent.theta.y;
        lk = Math.max(0.55, 0.87 - (severityLoad - 1.02) * 0.45 - 0.16 * agent.theta.y);
        ekStar = agent.eStar * (1.07 + (severityLoad - 1.0) * 0.45);
        rkStar = agent.rStar * (0.93 - (severityLoad - 1.0) * 0.28);
      } else {
        // Abrupt collapse (like Actuation P1): repeated early failures erode learner state!
        targetX = Math.max(0.08, agent.theta.x - 0.09 - (severityLoad - 1.2) * 0.08);
        targetY = Math.min(0.92, agent.theta.y + 0.32 + (severityLoad - 1.2) * 0.25);

        ek = Math.min(0.95, 0.62 + (severityLoad - 1.2) * 0.38);
        lk = Math.max(0.32, 0.68 - (severityLoad - 1.2) * 0.35);
        ekStar = agent.eStar * (1.22 + (severityLoad - 1.2) * 0.55);
        rkStar = agent.rStar * (0.78 - (severityLoad - 1.2) * 0.22);
      }

      agent.phasePlan = {
        startX: agent.theta.x,
        startY: agent.theta.y,
        targetX,
        targetY,
        ek,
        lk,
        ekStar,
        rkStar,
        forceShock
      };
    }

    evaluatePhase(agent, isPrimary) {
      const { etaE, etaL, delta } = this.params;
      const p = agent.phasePlan;

      const Lk = (p.ek <= etaE) && (p.lk >= etaL);
      const Ck = (p.ekStar <= (1 + delta) * agent.eStar) && (p.rkStar >= agent.rStar - delta * Math.abs(agent.rStar));

      let pass = Lk && Ck;
      if (agent.kind === "lk_only") pass = Lk;
      if (agent.kind === "ck_only") pass = Ck;

      let actionText = "";
      if (pass) {
        agent.acceptedCount += 1;
        agent.fStar = agent.fCand;
        // If we cleared past old fail bracket, clear it
        if (agent.fFail !== null && agent.fStar >= agent.fFail - 0.015) {
          agent.fFail = null;
        }
        agent.thetaStar = { x: agent.theta.x, y: agent.theta.y };
        agent.eStar = Math.min(0.28, Math.max(0.095, p.ekStar * 0.99));
        agent.rStar = Math.max(0.70, Math.min(1.04, p.rkStar));
        agent.trail.push({ x: agent.theta.x, y: agent.theta.y, status: "pass" });
        actionText = `COMMIT f★→${agent.fStar.toFixed(2)}`;
      } else {
        agent.failedCount += 1;
        agent.fFail = agent.fCand;
        agent.trail.push({ x: agent.theta.x, y: agent.theta.y, status: "fail" });

        if (agent.kind === "no_rollback") {
          // Range retracts, but learner state theta STAYS corrupted!
          actionText = `RANGE-ONLY RETRACT (θ corrupted!)`;
        } else {
          // Full learning-state restoration!
          agent.rollbackCount += 1;
          agent.rewindArc = {
            from: { x: agent.theta.x, y: agent.theta.y },
            to: { x: agent.thetaStar.x, y: agent.thetaStar.y },
            progress: 0
          };
          agent.theta = { x: agent.thetaStar.x, y: agent.thetaStar.y };
          agent.trail.push({ x: agent.theta.x, y: agent.theta.y, status: "restore" });
          actionText = `RESTORE θ★ & α-RETRY`;
        }
      }

      agent.lastVerdict = {
        pass, Lk, Ck,
        ek: p.ek, lk: p.lk, ekStar: p.ekStar, rkStar: p.rkStar,
        action: actionText
      };
      agent.history.push({
        phase: agent.phase,
        fCand: agent.fCand,
        fStar: agent.fStar,
        pass, Lk, Ck
      });

      if (isPrimary) {
        const tag = pass ? "COMMIT" : (agent.kind === "no_rollback" ? "NO-ROLL" : "RESTORE");
        const gateStr = `L<sub>k</sub>=${Lk ? 1 : 0} (e=${p.ek.toFixed(2)}, ℓ=${p.lk.toFixed(2)}) · C<sub>k</sub>=${Ck ? 1 : 0} (e<sub>k|★</sub>=${p.ekStar.toFixed(3)})`;
        this.addLog(`P${agent.phase}`, tag, `cand=${agent.fCand.toFixed(2)} → ${actionText} | ${gateStr}`);
      }
    }

    stepPhaseOnce() {
      const stepAgent = (agent, isPrimary) => {
        if (!agent) return;
        if (agent.phase >= 14 || agent.fStar >= 0.96) return;
        agent.phaseProgress = 1;
        agent.theta.x = agent.phasePlan.targetX;
        agent.theta.y = agent.phasePlan.targetY;
        this.evaluatePhase(agent, isPrimary);
        if (agent.fStar < 0.96 && agent.phase < 14) {
          this.beginPhase(agent, this.pendingShock);
        }
      };
      stepAgent(this.primary, true);
      stepAgent(this.shadow, false);
      this.pendingShock = false;
      this.renderTelemetry();
      this.renderLog();
    }

    addLog(phase, tag, msg) {
      this.logs.unshift({ phase, tag, msg });
      if (this.logs.length > 20) this.logs.pop();
    }

    bindControls() {
      const modeBtns = document.querySelectorAll("[data-sim-mode]");
      modeBtns.forEach(btn => {
        btn.addEventListener("click", () => {
          modeBtns.forEach(b => b.classList.remove("active"));
          btn.classList.add("active");
          this.mode = btn.dataset.simMode;
          this.reset();
        });
      });

      const playBtn = document.getElementById("simPlayBtn");
      if (playBtn) {
        playBtn.addEventListener("click", () => {
          this.playing = !this.playing;
          playBtn.textContent = this.playing ? "⏸ Pause" : "▶ Play";
        });
      }

      const stepBtn = document.getElementById("simStepBtn");
      if (stepBtn) {
        stepBtn.addEventListener("click", () => {
          this.playing = false;
          if (playBtn) playBtn.textContent = "▶ Play";
          this.stepPhaseOnce();
        });
      }

      const shockBtn = document.getElementById("simShockBtn");
      if (shockBtn) {
        shockBtn.addEventListener("click", () => {
          this.pendingShock = true;
          this.beginPhase(this.primary, true);
          if (this.shadow) this.beginPhase(this.shadow, true);
          this.pendingShock = false;
          this.addLog(`P${this.primary.phase}`, "SHOCK", "Injected harsh Actuation P1 collapse perturbation into current proposal.");
          this.renderLog();
        });
      }

      const resetBtn = document.getElementById("simResetBtn");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => this.reset());
      }

      const bindSlider = (id, valId, key, fmt) => {
        const el = document.getElementById(id);
        const val = document.getElementById(valId);
        if (!el) return;
        el.addEventListener("input", () => {
          this.params[key] = parseFloat(el.value);
          if (val) val.textContent = fmt(this.params[key]);
        });
      };

      bindSlider("sliderRho", "valRho", "rhoGrow", v => v.toFixed(2));
      bindSlider("sliderAlpha", "valAlpha", "alpha", v => v.toFixed(2));
      bindSlider("sliderEtaE", "valEtaE", "etaE", v => v.toFixed(2));
      bindSlider("sliderDelta", "valDelta", "delta", v => `${Math.round(v * 100)}%`);
    }

    renderTelemetry() {
      const a = this.primary;
      const v = a.lastVerdict;
      const set = (id, html) => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = html;
      };

      const compText = this.shadow
        ? `vs Range-only: ${(this.shadow.fStar * 100).toFixed(0)}%`
        : `${a.acceptedCount} commits · ${a.failedCount} fails`;
      set("teleReach", `${(a.fStar * 100).toFixed(0)}%`);
      set("teleReachSub", compText);

      const estBaseErr = a.eStar + a.theta.y * 0.24;
      const shadowBaseErr = this.shadow ? (this.shadow.eStar + this.shadow.theta.y * 0.24) : null;
      set("teleBaseErr", `${estBaseErr.toFixed(3)}`);
      set("teleBaseErrSub", shadowBaseErr ? `Range-only: ${shadowBaseErr.toFixed(3)}` : `ref e★ = ${a.eStar.toFixed(3)}`);

      if (!v) {
        set("teleLk", `<span class="gate-pill gate-wait">RUNNING</span>`);
        set("teleLkSub", `η<sub>e</sub> ≤ ${this.params.etaE.toFixed(2)}, η<sub>ℓ</sub> ≥ ${this.params.etaL.toFixed(2)}`);
        set("teleCk", `<span class="gate-pill gate-wait">WAIT</span>`);
        set("teleCkSub", `±${Math.round(this.params.delta * 100)}% vs checkpoint`);
        set("teleVerdict", `<span class="gate-pill gate-wait">PHASE 1</span>`);
        set("teleVerdictSub", `Evaluating proposal`);
      } else {
        set("teleLk", v.Lk
          ? `<span class="gate-pill gate-pass">L<sub>k</sub> = 1 PASS</span>`
          : `<span class="gate-pill gate-fail">L<sub>k</sub> = 0 FAIL</span>`);
        set("teleLkSub", `e<sub>k</sub>=${v.ek.toFixed(2)}, ℓ<sub>k</sub>=${v.lk.toFixed(2)}`);

        set("teleCk", v.Ck
          ? `<span class="gate-pill gate-pass">C<sub>k</sub> = 1 PASS</span>`
          : `<span class="gate-pill gate-fail">C<sub>k</sub> = 0 FAIL</span>`);
        set("teleCkSub", `e<sub>k|★</sub>=${v.ekStar.toFixed(3)} (≤${(a.eStar * (1 + this.params.delta)).toFixed(3)})`);

        set("teleVerdict", v.pass
          ? `<span class="gate-pill gate-pass">S<sub>k</sub> = 1 COMMIT</span>`
          : `<span class="gate-pill gate-fail">S<sub>k</sub> = 0 ${a.kind === "no_rollback" ? "RETRACT" : "RESTORE"}</span>`);
        set("teleVerdictSub", `Rollbacks: ${a.rollbackCount}`);
      }
    }

    renderLog() {
      const container = document.getElementById("simEventLog");
      if (!container) return;
      container.innerHTML = this.logs.map(item => {
        let color = "#1d4e89";
        if (item.tag === "COMMIT") color = "#2d8659";
        else if (item.tag === "RESTORE") color = "#c98a1e";
        else if (item.tag === "NO-ROLL" || item.tag === "SHOCK") color = "#b83b35";
        return `
          <div class="sim-log-row">
            <span style="color:#64748b;font-weight:600;">${item.phase}</span>
            <span style="color:${color};font-weight:700;">[${item.tag}]</span>
            <span style="color:#334155;">${item.msg}</span>
          </div>
        `;
      }).join("");
    }

    tickAgent(agent, isPrimary) {
      if (!agent) return;
      if (agent.rewindArc && agent.rewindArc.progress < 1) {
        agent.rewindArc.progress = Math.min(1, agent.rewindArc.progress + 0.045);
        return;
      }
      if (agent.phase >= 14 || agent.fStar >= 0.96) {
        // Auto-loop smoothly after a brief pause
        if (this.animTick % 260 === 0 && isPrimary) {
          this.reset();
        }
        return;
      }
      agent.phaseProgress += 0.012;
      const t = Math.min(1, agent.phaseProgress);
      const ease = 1 - Math.pow(1 - t, 2.2);
      agent.theta.x = agent.phasePlan.startX + (agent.phasePlan.targetX - agent.phasePlan.startX) * ease;
      agent.theta.y = agent.phasePlan.startY + (agent.phasePlan.targetY - agent.phasePlan.startY) * ease;

      if (agent.phaseProgress >= 1) {
        this.evaluatePhase(agent, isPrimary);
        if (agent.fStar < 0.96 && agent.phase < 14) {
          this.beginPhase(agent, false);
        }
        if (isPrimary) {
          this.renderTelemetry();
          this.renderLog();
        }
      }
    }

    drawFrontierPanel() {
      const canvas = this.frontierCanvas;
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0) return;
      const w = rect.width;
      const h = 295;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        canvas.style.height = h + "px";
      }

      const ctx = this.fCtx;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const agents = this.shadow
        ? [
            { a: this.primary, label: "HORIZON (Full State Rollback)", color: "#1d4e89", y: 66 },
            { a: this.shadow,  label: "w/o Rollback (Range-Only Retract)", color: "#b83b35", y: 158 }
          ]
        : [
            { a: this.primary, label: this.modeLabel(this.primary.kind), color: "#1d4e89", y: 84 }
          ];

      const x0 = 26;
      const x1 = w - 26;
      const span = x1 - x0;
      const mapX = v => x0 + Math.max(0, Math.min(1, v)) * span;

      agents.forEach(item => {
        const { a, label, color, y } = item;

        // Label row (clean clearance above failed-boundary tag)
        ctx.fillStyle = "#0f172a";
        ctx.font = "700 11.5px Inter, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(label, x0, y - 34);

        ctx.fillStyle = "#64748b";
        ctx.font = "600 10.5px JetBrains Mono, monospace";
        ctx.textAlign = "right";
        ctx.fillText(`Phase ${a.phase} · Accepted f★=${a.fStar.toFixed(2)}`, x1, y - 34);

        // Full search limit bar [Base -> b]
        ctx.fillStyle = "#eef2f7";
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 1;
        this.roundRect(ctx, x0, y - 10, span, 20, 10);
        ctx.fill();
        ctx.stroke();

        // Accepted interval fill [0 -> f*]
        const accW = Math.max(10, mapX(a.fStar) - x0);
        ctx.fillStyle = color === "#1d4e89" ? "rgba(29, 78, 137, 0.24)" : "rgba(184, 59, 53, 0.16)";
        this.roundRect(ctx, x0, y - 10, accW, 20, 10);
        ctx.fill();

        // Active candidate proposal band [f* -> fCand]
        const candX = mapX(a.fCand);
        const starX = mapX(a.fStar);
        if (candX > starX) {
          ctx.fillStyle = "rgba(201, 138, 30, 0.28)";
          ctx.fillRect(starX, y - 9, candX - starX, 18);
          // Animated progress inside candidate band
          ctx.fillStyle = "rgba(201, 138, 30, 0.55)";
          ctx.fillRect(starX, y - 9, (candX - starX) * Math.min(1, a.phaseProgress), 18);
        }

        // Failed bracket marker f_k^-
        if (a.fFail !== null) {
          const fx = mapX(a.fFail);
          ctx.strokeStyle = "#b83b35";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(fx, y - 14);
          ctx.lineTo(fx, y + 14);
          ctx.stroke();

          ctx.fillStyle = "#b83b35";
          ctx.font = "700 10px JetBrains Mono, monospace";
          ctx.textAlign = fx > x1 - 36 ? "right" : (fx < x0 + 36 ? "left" : "center");
          ctx.fillText(`f⁻=${a.fFail.toFixed(2)}`, fx, y - 17);

          // Bracket line f* .. f-
          ctx.strokeStyle = "rgba(184, 59, 53, 0.45)";
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(starX, y + 18);
          ctx.lineTo(fx, y + 18);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Candidate marker f_cand
        ctx.beginPath();
        ctx.arc(candX, y, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = "#c98a1e";
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#925e08";
        ctx.font = "600 10px JetBrains Mono, monospace";
        ctx.textAlign = candX > x1 - 40 ? "right" : (candX < x0 + 40 ? "left" : "center");
        ctx.fillText(`cand=${a.fCand.toFixed(2)}`, candX, y + 27);

        // Accepted marker f*
        ctx.beginPath();
        ctx.arc(starX, y, 7, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      // Bottom history strip (phase stars & crosses, inspired by Fig 3a!)
      const histY = h - 48;
      ctx.fillStyle = "#64748b";
      ctx.font = "600 10.5px Inter, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("Phase Outcome Strip (★ Accepted Commit · ✕ Rejected Boundary):", x0, histY - 12);

      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0, histY + 8);
      ctx.lineTo(x1, histY + 8);
      ctx.stroke();

      const hist = this.primary.history.slice(-12);
      hist.forEach((hItem, idx) => {
        const px = x0 + 18 + idx * ((span - 36) / 11);
        const py = histY + 8;
        if (hItem.pass) {
          this.drawStar(ctx, px, py, 6.5, "#2d8659");
        } else {
          ctx.strokeStyle = "#b83b35";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(px - 4.5, py - 4.5); ctx.lineTo(px + 4.5, py + 4.5);
          ctx.moveTo(px + 4.5, py - 4.5); ctx.lineTo(px - 4.5, py + 4.5);
          ctx.stroke();
        }
        ctx.fillStyle = "#64748b";
        ctx.font = "500 9.5px JetBrains Mono, monospace";
        ctx.textAlign = "center";
        ctx.fillText(`P${hItem.phase}`, px, py + 19);
      });

      ctx.restore();
    }

    drawStatePanel() {
      const canvas = this.stateCanvas;
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0) return;
      const w = rect.width;
      const h = 295;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        canvas.style.height = h + "px";
      }

      const ctx = this.sCtx;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const padL = 44, padR = 18, padT = 20, padB = 38;
      const pw = w - padL - padR;
      const ph = h - padT - padB;
      const mx = x => padL + Math.max(0, Math.min(1, x)) * pw;
      const my = y => padT + (1 - Math.max(0, Math.min(1, y))) * ph;

      // Background capability & erosion zones (2D Learner State Space)
      // X = Physical Domain Competence (higher is better)
      // Y = Nominal Policy Erosion / Forgetting Drift (lower is better!)
      const grad = ctx.createLinearGradient(padL, padT + ph, padL, padT);
      grad.addColorStop(0, "rgba(45, 134, 89, 0.13)");
      grad.addColorStop(0.32, "rgba(201, 138, 30, 0.08)");
      grad.addColorStop(1, "rgba(184, 59, 53, 0.15)");
      ctx.fillStyle = grad;
      ctx.fillRect(padL, padT, pw, ph);

      // Retention safe-band threshold line (C_k boundary)
      const safeY = Math.min(0.45, 0.12 + this.params.delta * 2.2);
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = "rgba(45, 134, 89, 0.7)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(padL, my(safeY));
      ctx.lineTo(padL + pw, my(safeY));
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#2d8659";
      ctx.font = "600 10px JetBrains Mono, monospace";
      ctx.textAlign = "right";
      ctx.fillText("Cₖ Retention Safe Zone", padL + pw - 6, my(safeY) + 12);

      ctx.fillStyle = "#b83b35";
      ctx.fillText("Eroded / Forgetting Basin", padL + pw - 6, padT + 14);

      // Axes
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + ph);
      ctx.lineTo(padL + pw, padT + ph);
      ctx.stroke();

      // Axis labels
      ctx.fillStyle = "#475569";
      ctx.font = "600 10.5px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Learner Competence Across Physical Domains →", padL + pw / 2, h - 10);

      ctx.save();
      ctx.translate(14, padT + ph / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText("Forgetting / Drift ↑", 0, 0);
      ctx.restore();

      // Helper to render an agent's theta trajectory
      const drawAgentState = (agent, mainColor, tag, yOffset = 3) => {
        // Trail
        if (agent.trail.length > 1) {
          ctx.beginPath();
          agent.trail.forEach((pt, i) => {
            const px = mx(pt.x), py = my(pt.y);
            i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
          });
          ctx.lineTo(mx(agent.theta.x), my(agent.theta.y));
          ctx.strokeStyle = mainColor;
          ctx.globalAlpha = 0.45;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Accepted checkpoint anchor θ★
        const sx = mx(agent.thetaStar.x), sy = my(agent.thetaStar.y);
        ctx.beginPath();
        ctx.arc(sx, sy, 8.5, 0, Math.PI * 2);
        ctx.strokeStyle = mainColor;
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 2]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Animated Rewind Arc when HORIZON restores learning state!
        if (agent.rewindArc) {
          const { from, to, progress } = agent.rewindArc;
          const fx = mx(from.x), fy = my(from.y);
          const tx = mx(to.x), ty = my(to.y);
          const ctrlX = (fx + tx) / 2;
          const ctrlY = Math.min(fy, ty) - 34;

          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.quadraticCurveTo(ctrlX, ctrlY, tx, ty);
          ctx.strokeStyle = "#c98a1e";
          ctx.lineWidth = 2.4;
          ctx.setLineDash([5, 4]);
          ctx.stroke();
          ctx.setLineDash([]);

          // Moving rewind bead
          const u = progress;
          const bx = (1 - u) * (1 - u) * fx + 2 * (1 - u) * u * ctrlX + u * u * tx;
          const by = (1 - u) * (1 - u) * fy + 2 * (1 - u) * u * ctrlY + u * u * ty;
          ctx.beginPath();
          ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = "#c98a1e";
          ctx.fill();
        }

        // Current live learner θ_t
        const cx = mx(agent.theta.x), cy = my(agent.theta.y);
        ctx.beginPath();
        ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = mainColor;
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = mainColor;
        ctx.font = "700 10.5px JetBrains Mono, monospace";
        ctx.textAlign = cx > padL + pw - 95 ? "right" : "left";
        const labelX = cx > padL + pw - 95 ? cx - 10 : cx + 10;
        ctx.fillText(tag, labelX, cy + yOffset);
      };

      const close = this.shadow && Math.hypot(this.primary.theta.x - this.shadow.theta.x, this.primary.theta.y - this.shadow.theta.y) < 0.12;
      if (this.shadow) {
        drawAgentState(this.shadow, "#b83b35", "θ (Range-only)", close ? 14 : 3);
      }
      drawAgentState(this.primary, "#15466e", this.shadow ? "θ (HORIZON)" : "θ", close ? -10 : 3);

      ctx.restore();
    }

    modeLabel(kind) {
      return {
        horizon: "HORIZON (Full State Restoration + L_k · C_k)",
        no_rollback: "w/o Rollback (Range Retraction Only)",
        lk_only: "L_k-Only Ablation (No C_k Retention Check)",
        ck_only: "C_k-Only Ablation (No L_k Feasibility Check)"
      }[kind] || kind;
    }

    drawStar(ctx, cx, cy, r, fill) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.45;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const x = cx + Math.cos(a) * rad;
        const y = cy + Math.sin(a) * rad;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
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
      this.animTick += 1;
      if (this.playing) {
        this.tickAgent(this.primary, true);
        this.tickAgent(this.shadow, false);
      }
      this.drawFrontierPanel();
      this.drawStatePanel();
      requestAnimationFrame(() => this.loop());
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    window._radarLab = new DomainRadarLab();
    window._horizonSim = new HorizonCurriculumSim();
  });
})();
