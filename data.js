// Verified quantitative data strictly audited against:
// "HORIZON: Recoverable Physical-Domain Expansion for Policy Generalization"
// Main Text (Tables 1-2, Figs 1-5) + Full Appendix (Tables 4-18) + Official Plotting CSVs

window.HORIZON_DATA = {
  // Exact 7-domain palette synchronized with paper Figures 1, 3, and 4
  // Parameter bounds strictly match Appendix Table 8 (tab:domain_ranges)
  // Range reach percentages strictly match vis1_barrier_crossing_from_width_bands_source_data.csv
  domains: [
    {
      id: "actuation",
      name: "Actuation",
      short: "Act.",
      isCore: true,
      color: "#C85A4B",
      rcsAuc: 57.7,
      rangeReach: { base: 4.06, mlp: 30.01, transformer: 46.26, delta: 16.25 },
      isolatedCore: { mean: 69.3, sd: 2.8 },
      isolatedFull: { mean: 63.4, sd: 2.5 },
      params: [
        { name: "Effort limit", unit: "N·m", base: [39.0, 41.0], limit: [20.0, 80.0] },
        { name: "Velocity limit", unit: "rad/s", base: [29.0, 31.0], limit: [10.0, 60.0] },
        { name: "Stiffness Kp", unit: "N·m/rad", base: [39.0, 41.0], limit: [20.0, 80.0] },
        { name: "Damping Kd", unit: "N·m·s/rad", base: [0.9, 1.1], limit: [0.4, 4.0] }
      ],
      note: "Couples motor effort/velocity limits with PD gains; primary bottleneck in joint expansion (Base-DR RCS-AUC 57.7%)."
    },
    {
      id: "mass",
      name: "Mass",
      short: "Mass",
      isCore: true,
      color: "#D49B38",
      rcsAuc: 64.1,
      rangeReach: { base: 3.45, mlp: 66.51, transformer: 60.03, delta: -6.49 },
      isolatedCore: { mean: 92.1, sd: 1.1 },
      isolatedFull: { mean: 87.3, sd: 1.2 },
      params: [
        { name: "Rigid-body mass scale", unit: "×", base: [0.9, 1.1], limit: [0.4, 5.0] }
      ],
      note: "Payload shifts require corrective torque precisely when reduced actuation makes that torque unavailable."
    },
    {
      id: "com",
      name: "COM",
      short: "COM",
      isCore: true,
      color: "#8C7BA6",
      rcsAuc: 61.8,
      rangeReach: { base: 3.00, mlp: 14.49, transformer: 42.80, delta: 28.31 },
      isolatedCore: { mean: 71.1, sd: 1.8 },
      isolatedFull: { mean: 69.0, sd: 2.5 },
      params: [
        { name: "Base COM offset (x, y)", unit: "m", base: [-0.003, 0.003], limit: [-0.30, 0.30] }
      ],
      note: "Strongest positive synergy with Actuation (F = +33.21 pp, O = +13.35 pp) and Disturbance (F = +14.91 pp, O = +17.51 pp)."
    },
    {
      id: "disturbance",
      name: "Disturbance",
      short: "Dist.",
      isCore: true,
      color: "#6BA06B",
      rcsAuc: 52.1,
      rangeReach: { base: 4.00, mlp: 13.69, transformer: 54.73, delta: 41.04 },
      isolatedCore: { mean: 68.0, sd: 2.0 },
      isolatedFull: { mean: 62.9, sd: 1.2 },
      params: [
        { name: "Push velocity (x, y)", unit: "m/s", base: [-0.5, 0.5], limit: [-5.0, 5.0] },
        { name: "External force", unit: "norm", base: [-0.02, 0.02], limit: [-1.0, 1.0] },
        { name: "External torque", unit: "norm", base: [0.0, 0.0], limit: [-0.5, 0.5] }
      ],
      note: "Most vulnerable group under Base-DR (52.1% RCS-AUC); largest Transformer gain over MLP (+41.04 pp)."
    },
    {
      id: "contact",
      name: "Contact",
      short: "Contact",
      isCore: false,
      color: "#5FA8B2",
      rcsAuc: 81.3,
      rangeReach: { base: 17.93, mlp: 55.29, transformer: 68.30, delta: 13.01 },
      isolatedCore: { mean: 94.5, sd: 0.8 },
      isolatedFull: { mean: 98.5, sd: 0.7 },
      params: [
        { name: "Static friction", unit: "μs", base: [0.4, 2.0], limit: [0.05, 6.0] },
        { name: "Dynamic friction", unit: "μd", base: [0.4, 2.0], limit: [0.05, 6.0] },
        { name: "Restitution", unit: "e", base: [0.0, 0.0], limit: [0.0, 1.0] }
      ],
      note: "High Base-DR RCS-AUC (81.3%); Core retains 94.5 ± 0.8% isolated success without expanding it."
    },
    {
      id: "inertia",
      name: "Inertia",
      short: "Inertia",
      isCore: false,
      color: "#799AC4",
      rcsAuc: 86.7,
      rangeReach: { base: 13.33, mlp: 63.33, transformer: 56.91, delta: -6.42 },
      isolatedCore: { mean: 91.0, sd: 1.1 },
      isolatedFull: { mean: 97.8, sd: 0.9 },
      params: [
        { name: "Inertia scale", unit: "×", base: [0.9, 1.1], limit: [0.5, 2.0] }
      ],
      note: "Partner-dependent: interferes strongly with Actuation (-24.02 pp) and COM (-10.05 pp), yet facilitates Disturbance (+7.85 pp). Core retains 91.0 ± 1.1%."
    },
    {
      id: "initial_state",
      name: "Initial state",
      short: "Init.",
      isCore: false,
      color: "#9CB3C9",
      rcsAuc: 88.3,
      rangeReach: { base: 22.50, mlp: 50.75, transformer: 58.74, delta: 7.99 },
      isolatedCore: { mean: 92.0, sd: 1.4 },
      isolatedFull: { mean: 99.0, sd: 0.5 },
      params: [
        { name: "Init joint pos scale", unit: "×", base: [0.9, 1.1], limit: [0.5, 1.5] },
        { name: "Init joint vel", unit: "rad/s", base: [-0.5, 0.5], limit: [-2.0, 2.0] }
      ],
      note: "Highest Base-DR RCS-AUC (88.3%); Core retains 92.0 ± 1.4% isolated success while keeping it at Base."
    }
  ],

  // 7-Domain Projection Profiles for Interactive Lab 1 (aligned with Fig. 1, Fig. 3b CSV, Fig. 4a & Appendix Table 10)
  // Axis order in sim_engine.js: 0:actuation, 1:mass, 2:com, 3:initial_state, 4:contact, 5:disturbance, 6:inertia
  // Invariant for HORIZON (Core & Full): accepted[d] <= capability[d] on every axis;
  // Failed markers & rejected candidate wedges strictly lie OUTSIDE the capability region.
  radarModes: {
    horizon_core: {
      label: "HORIZON (Core)",
      badge: "4-Group Recoverable Curriculum (~45k updates)",
      summary: "Expands the 4 Core groups (Actuation, Mass, COM, Disturbance) with full state rollback. Exceeds Full on all 4 Core isolated capabilities (Act 69.3 vs 63.4%, Mass 92.1 vs 87.3%, COM 71.1 vs 69.0%, Dist 68.0 vs 62.9%) and 7-group OOD-all (36.8 vs 28.1%), while retaining 91.0–94.5% on non-Core groups.",
      accepted:   { actuation: 0.560, mass: 0.700, com: 0.540, disturbance: 0.590, contact: 0.179, inertia: 0.133, initial_state: 0.225 },
      capability: { actuation: 0.693, mass: 0.921, com: 0.711, disturbance: 0.680, contact: 0.945, inertia: 0.910, initial_state: 0.920 },
      oodSuccess: 36.8,
      csAuc: 62.5,
      baseErr: 0.106,
      markers: [
        { angleIdx: 0, r: 0.48, type: "success" },
        { angleIdx: 1, r: 0.76, type: "success" },
        { angleIdx: 2, r: 0.58, type: "success" },
        { angleIdx: 3, r: 0.74, type: "success" },
        { angleIdx: 4, r: 0.78, type: "success" },
        { angleIdx: 5, r: 0.54, type: "success" },
        { angleIdx: 6, r: 0.72, type: "success" },
        // Failed / rejected candidate strictly OUTSIDE capability region on expanded Core axes (Actuation / Disturbance)
        { angleIdx: 0, r: 0.87, type: "failed" },
        { angleIdx: 5, r: 0.86, type: "failed" },
        { angleIdx: 2, r: 0.86, type: "untested" }
      ]
    },
    horizon_full: {
      label: "HORIZON (Full)",
      badge: "All 7 Groups Expanded (~60k updates)",
      summary: "Expands all 7 groups (exact Fig. 3b accepted reach vs. Appendix Table 10 capability). Stronger on isolated non-Core shifts (97.8–99.0%), but lower on all 4 Core axes (e.g., Act 63.4 vs 69.3%) and lower on 7-group OOD-all (28.1 vs 36.8%).",
      accepted:   { actuation: 0.463, mass: 0.600, com: 0.428, disturbance: 0.547, contact: 0.683, inertia: 0.569, initial_state: 0.587 },
      capability: { actuation: 0.634, mass: 0.873, com: 0.690, disturbance: 0.629, contact: 0.985, inertia: 0.978, initial_state: 0.990 },
      oodSuccess: 28.1,
      csAuc: 59.1,
      baseErr: 0.127,
      markers: [
        { angleIdx: 3, r: 0.82, type: "success" },
        { angleIdx: 4, r: 0.84, type: "success" },
        { angleIdx: 6, r: 0.82, type: "success" },
        { angleIdx: 1, r: 0.68, type: "success" },
        // Failed strictly OUTSIDE capability on Actuation (0.634) & Disturbance (0.629)
        { angleIdx: 0, r: 0.84, type: "failed" },
        { angleIdx: 5, r: 0.83, type: "failed" },
        { angleIdx: 2, r: 0.85, type: "untested" }
      ]
    },
    no_rollback: {
      label: "w/o Rollback",
      badge: "Range Retraction Only (Learner State Retained)",
      summary: "Retains HORIZON's gates, retraction, and α-retry (α=0.4), but disables checkpoint reload. Eroded gradient updates persist inside the learner, introducing forgetting inside accepted ranges, doubling Base error (0.215), and dropping OOD-all to 26.3%.",
      accepted:   { actuation: 0.520, mass: 0.640, com: 0.500, disturbance: 0.560, contact: 0.179, inertia: 0.133, initial_state: 0.225 },
      capability: { actuation: 0.480, mass: 0.720, com: 0.490, disturbance: 0.490, contact: 0.740, inertia: 0.720, initial_state: 0.760 },
      oodSuccess: 26.3,
      csAuc: 60.4,
      baseErr: 0.215,
      markers: [
        { angleIdx: 0, r: 0.36, type: "forgetting" },
        { angleIdx: 2, r: 0.34, type: "forgetting" },
        { angleIdx: 5, r: 0.38, type: "forgetting" },
        { angleIdx: 0, r: 0.78, type: "failed" },
        { angleIdx: 5, r: 0.78, type: "failed" },
        { angleIdx: 1, r: 0.54, type: "success" }
      ]
    },
    direct_wide: {
      label: "Direct-Wide DR",
      badge: "Max Core Search Limits from Update 0",
      summary: "Trains directly at the maximum search-limit intervals (1.0) of the 4 Core groups from update 0. Broad exposure without recoverable progression yields poor joint capability (10.3% OOD-all) despite low Base error (0.079).",
      accepted:   { actuation: 1.000, mass: 1.000, com: 1.000, disturbance: 1.000, contact: 0.179, inertia: 0.133, initial_state: 0.225 },
      capability: { actuation: 0.340, mass: 0.460, com: 0.360, disturbance: 0.320, contact: 0.600, inertia: 0.620, initial_state: 0.640 },
      oodSuccess: 10.3,
      csAuc: 44.9,
      baseErr: 0.079,
      markers: [
        { angleIdx: 0, r: 0.78, type: "failed" },
        { angleIdx: 1, r: 0.82, type: "failed" },
        { angleIdx: 2, r: 0.76, type: "failed" },
        { angleIdx: 5, r: 0.78, type: "failed" },
        { angleIdx: 0, r: 0.20, type: "success" },
        { angleIdx: 4, r: 0.46, type: "success" }
      ]
    }
  },

  // Table 1 (Main) + Appendix Table 13 (tab:restoration_ablation_full): exact entries
  table1: [
    {
      id: "ck_retention",
      group: "gate",
      component: "C<sub>k</sub> retention gate",
      evaluation: "Base success (%)",
      withLabel: "With C<sub>k</sub>",
      withoutLabel: "Without C<sub>k</sub> (L<sub>k</sub>-only)",
      withMean: 96.93,
      withSd: 1.23,
      withoutMean: 87.56,
      withoutSd: 1.91,
      delta: "+9.37 pp",
      insight: "Without C<sub>k</sub>, a candidate that looks feasible over the candidate window can still be accepted while eroding Base-domain control (tracking error rises from 0.1133 ± 0.0056 to 0.1804 ± 0.0073)."
    },
    {
      id: "lk_latest",
      group: "gate",
      component: "L<sub>k</sub> feasibility gate (latest accepted)",
      evaluation: "Four-group success (%)",
      withLabel: "With L<sub>k</sub>",
      withoutLabel: "Without L<sub>k</sub> (C<sub>k</sub>-only)",
      withMean: 77.11,
      withSd: 0.79,
      withoutMean: 63.09,
      withoutSd: 1.95,
      delta: "+14.02 pp",
      insight: "Retention alone does not establish mastery of newly proposed ranges; L<sub>k</sub> enforces stable candidate survival and tracking before committing."
    },
    {
      id: "lk_endpoint",
      group: "gate",
      component: "L<sub>k</sub> feasibility gate (budget endpoint)",
      evaluation: "Four-group success (%)",
      withLabel: "With L<sub>k</sub>",
      withoutLabel: "Without L<sub>k</sub> (C<sub>k</sub>-only)",
      withMean: 77.38,
      withSd: 1.11,
      withoutMean: 58.11,
      withoutSd: 1.76,
      delta: "+19.27 pp",
      insight: "The C<sub>k</sub>-only branch deteriorates further from latest accepted (63.09%) to budget endpoint (58.11%), while the joint gate stays stable (77.11% → 77.38%)."
    },
    {
      id: "restore_p1",
      group: "restoration",
      component: "Actuation P1 (collapse failure)",
      evaluation: "Endpoint CS-AUC (%)",
      withLabel: "Restore state",
      withoutLabel: "Range-only retract",
      withMean: 70.62,
      withSd: null,
      withoutMean: 63.02,
      withoutSd: null,
      delta: "+7.60 pp",
      insight: "Main text Table 1 endpoint estimate (matched continuation ranges & PPO budgets). Appendix Table 13 (5 continuation seeds): 70.62 ± 0.40 vs 63.02 ± 0.93; Immediate Base 98.11% vs 2.87%."
    },
    {
      id: "restore_p2",
      group: "restoration",
      component: "Disturbance P2 (no immediate collapse)",
      evaluation: "Endpoint CS-AUC (%)",
      withLabel: "Restore state",
      withoutLabel: "Range-only retract",
      withMean: 80.62,
      withSd: null,
      withoutMean: 75.41,
      withoutSd: null,
      delta: "+5.21 pp",
      insight: "Main text Table 1 endpoint estimate extending recovery evidence to failure without immediate collapse. Appendix Table 13: 80.62 ± 0.37 vs 75.41 ± 0.69."
    }
  ],

  // Figure 4b + Appendix Table 16 (tab:pair_diagnostics): exact F, O, and Joint Success
  pairwiseInteractions: [
    { a: "actuation", b: "com", label: "Act. + COM", gain: 33.21, oGain: 13.35, jointSucc: 67.99, detail: "Strongest facilitation: F = +33.21 pp range reach, O = +13.35 pp isolated-group success, 67.99% joint success. Directly motivates adding COM to unblock actuation." },
    { a: "disturbance", b: "com", label: "Dist. + COM", gain: 14.91, oGain: 17.51, jointSucc: 62.33, detail: "Strong facilitation in both reach (F = +14.91 pp) and isolated success (O = +17.51 pp, highest O among all 10 pairs); 62.33% joint success." },
    { a: "actuation", b: "disturbance", label: "Act. + Dist.", gain: 12.61, oGain: -0.78, jointSucc: 34.16, detail: "Positive range facilitation (F = +12.61 pp) with nearly neutral isolated success shift (O = −0.78 pp); 34.16% joint success." },
    { a: "disturbance", b: "inertia", label: "Dist. + Inertia", gain: 7.85, oGain: 7.72, jointSucc: 77.49, detail: "Partner-dependent facilitation (F = +7.85 pp, O = +7.72 pp) — contrasts sharply with Actuation + Inertia (F = −24.02 pp)." },
    { a: "mass", b: "disturbance", label: "Mass + Dist.", gain: 4.59, oGain: 6.02, jointSucc: 63.77, detail: "Consistent facilitation in both range reach (F = +4.59 pp) and isolated success (O = +6.02 pp); 63.77% joint success." },
    { a: "mass", b: "com", label: "Mass + COM", gain: 4.32, oGain: 8.84, jointSucc: 60.11, detail: "Positive synergy across inertial payload geometry: F = +4.32 pp, O = +8.84 pp, 60.11% joint success." },
    { a: "mass", b: "inertia", label: "Mass + Inertia", gain: -1.77, oGain: 1.62, jointSucc: 82.28, detail: "Mild range interference (F = −1.77 pp, O = +1.62 pp) when scaling both mass and rotational inertia together." },
    { a: "com", b: "inertia", label: "COM + Inertia", gain: -10.05, oGain: 12.44, jointSucc: 77.81, detail: "Substantial range interference (F = −10.05 pp) despite positive isolated-success shift (O = +12.44 pp)." },
    { a: "actuation", b: "mass", label: "Act. + Mass", gain: -12.49, oGain: -8.38, jointSucc: 61.62, detail: "Interference in both reach (F = −12.49 pp) and isolated success (O = −8.38 pp) because payload shifts demand torque precisely when reduced actuation limits it — resolved by adding COM." },
    { a: "actuation", b: "inertia", label: "Act. + Inertia", gain: -24.02, oGain: -1.42, jointSucc: 48.00, detail: "Strongest interference (F = −24.02 pp, O = −1.42 pp, 48.00% joint success), illustrating why adding non-Core groups can degrade joint control." }
  ],

  // Core vs Full scaling analysis (Section 4.4 + Appendix Tables 10, 17, 18)
  coreVsFullScaling: [
    {
      stage: "Isolated Non-Core",
      kLabel: "1 group (non-Core)",
      delta: -5.9,
      isQualitative: true,
      displayDelta: "Full > Core",
      headline: "Full leads on isolated non-Core shifts (97.8–99.0%); Core still retains 91.0–94.5%",
      detail: "Appendix Table 10: Contact (Core 94.5 vs Full 98.5%), Inertia (91.0 vs 97.8%), Initial state (92.0 vs 99.0%). On all 4 Core groups, Core leads Full (Act 69.3 vs 63.4, Mass 92.1 vs 87.3, Dist 68.0 vs 62.9, COM 71.1 vs 69.0)."
    },
    {
      stage: "3 Active Groups",
      kLabel: "3-group (35 combos)",
      delta: 0.88,
      displayDelta: "+0.88 pp",
      headline: "Core pulls ahead immediately on 3-way joint OOD combinations (20 / 35 wins)",
      detail: "Appendix Table 18 (fixed-checkpoint sweep): Core mean 57.27% vs. Full mean 56.39% (+0.88 pp, 20 Core wins vs. 15 Full wins)."
    },
    {
      stage: "4 Active Groups",
      kLabel: "4-group (35 combos)",
      delta: 3.84,
      displayDelta: "+3.84 pp",
      headline: "Core's advantage quadruples at 4 simultaneous shifts (22 / 35 wins)",
      detail: "Appendix Table 18: Core mean 46.55% vs. Full mean 42.71% (+3.84 pp, 22 Core wins vs. 13 Full wins)."
    },
    {
      stage: "5 Active Groups",
      kLabel: "5-group (21 combos)",
      delta: 6.75,
      displayDelta: "+6.75 pp",
      headline: "Core widens its lead to +6.75 pp on 5-way joint shifts (15 / 21 wins)",
      detail: "Appendix Table 18: Core mean 39.06% vs. Full mean 32.31%. Across all 91 combinations (3–5 groups): Core 48.94% vs. Full 45.57% (+3.37 pp, 57/91 wins)."
    },
    {
      stage: "7 Groups (OOD-all)",
      kLabel: "7-group (5 seeds)",
      delta: 8.70,
      displayDelta: "+8.70 pp",
      headline: "Across 5 independent training seeds, Core beats Full by +8.7 pp on OOD-all",
      detail: "Table 2: Core 36.8 ± 2.5% vs. Full 28.1 ± 1.8% OOD-all (CS-AUC 62.5 vs. 59.1%) using ~45k vs ~60k updates. On targeted Core + 1 non-Core shifts (App. Table 17): +12.6 (contact), +10.0 (inertia), +10.2 pp (initial state)."
    }
  ],

  // Table 2: Method comparison & ablations (exact paper numbers, 5 training seeds except Linear†)
  table2: [
    {
      id: "horizon_core",
      name: "HORIZON (Core)",
      category: "horizon",
      categoryLabel: "HORIZON",
      ood: 36.8, oodSd: 2.5,
      baseErr: 0.106, baseErrSd: 0.002,
      csAuc: 62.5, csAucSd: 1.2,
      budget: "~45k updates",
      note: "Highest OOD-all success (+17.0 pp vs ADR, +14.1 pp vs GRAM) and highest CS-AUC with low nominal Base error (final accepted checkpoint)."
    },
    {
      id: "base_dr",
      name: "Base-DR",
      category: "fixed",
      categoryLabel: "Fixed / Scheduled DR",
      ood: 17.4, oodSd: 1.1,
      baseErr: 0.076, baseErrSd: 0.001,
      csAuc: 41.4, csAucSd: 0.7,
      budget: "~45k updates",
      note: "Lowest Base tracking error (0.076), illustrating the nominal-tracking trade-off, but collapses under joint OOD shifts."
    },
    {
      id: "direct_wide",
      name: "Direct-wide DR",
      category: "fixed",
      categoryLabel: "Fixed / Scheduled DR",
      ood: 10.3, oodSd: 0.8,
      baseErr: 0.079, baseErrSd: 0.001,
      csAuc: 44.9, csAucSd: 0.7,
      budget: "~45k updates",
      note: "Trains at 4 Core search limits from update 0; lowest OOD-all success (10.3%) proves broad exposure alone does not build joint control."
    },
    {
      id: "openai_adr",
      name: "OpenAI ADR",
      category: "adaptive",
      categoryLabel: "Adaptive DR",
      ood: 19.8, oodSd: 1.9,
      baseErr: 0.206, baseErrSd: 0.002,
      csAuc: 61.5, csAucSd: 0.6,
      budget: "45k updates",
      note: "Close to HORIZON in CS-AUC (61.5 vs 62.5), yet trails by 17.0 pp at OOD-all and nearly doubles Base tracking error (0.206 vs 0.106)."
    },
    {
      id: "active_dr",
      name: "HORIZON + Active-DR",
      category: "adaptive",
      categoryLabel: "Adaptive DR",
      ood: 14.7, oodSd: 0.7,
      baseErr: 0.362, baseErrSd: 0.003,
      csAuc: 28.7, csAucSd: 0.4,
      budget: "~45k updates",
      note: "Replaces uniform sampling within HORIZON with an Active-DR sampler; lowers OOD-all (14.7%) and CS-AUC (28.7%)."
    },
    {
      id: "linear",
      name: "Linear†",
      category: "fixed",
      categoryLabel: "Fixed / Scheduled DR",
      ood: 22.0, oodSd: 1.9,
      baseErr: 0.196, baseErrSd: 0.004,
      csAuc: 51.4, csAucSd: 0.8,
      budget: "1,500 pre-collapse",
      note: "Returns last successful pre-expansion checkpoint (1,500 updates; SD across 5 eval seeds). Later saved 14k checkpoint collapses to 2.6% OOD-all / 1.1% CS-AUC."
    },
    {
      id: "doraemon",
      name: "DORAEMON",
      category: "adaptive",
      categoryLabel: "Adaptive DR",
      ood: 18.9, oodSd: 0.9,
      baseErr: 0.182, baseErrSd: 0.001,
      csAuc: 54.8, csAucSd: 1.0,
      budget: "~45k updates",
      note: "Beta-distribution entropy maximization with KL backup retraction only — without state restoration, OOD-all remains 18.9%."
    },
    {
      id: "gram",
      name: "GRAM",
      category: "adaptation",
      categoryLabel: "Policy Adaptation",
      ood: 22.7, oodSd: 1.1,
      baseErr: 0.407, baseErrSd: 0.004,
      csAuc: 34.3, csAucSd: 0.9,
      budget: "~45k updates",
      note: "Strongest non-HORIZON baseline on OOD-all (22.7%) with 16-step history adapter, but incurs 0.407 Base error and 34.3% CS-AUC."
    },
    {
      id: "horizon_full",
      name: "HORIZON (Full)",
      category: "ablation",
      categoryLabel: "Ablations",
      ood: 28.1, oodSd: 1.8,
      baseErr: 0.127, baseErrSd: 0.002,
      csAuc: 59.1, csAucSd: 0.4,
      budget: "~60k updates",
      note: "Expands all 7 groups; lags 4-group Core by 8.7 pp in OOD-all and 3.4 pp in CS-AUC despite more PPO updates."
    },
    {
      id: "distillation",
      name: "Multi-expert distillation",
      category: "ablation",
      categoryLabel: "Ablations",
      ood: 16.5, oodSd: 1.2,
      baseErr: 0.233, baseErrSd: 0.004,
      csAuc: 45.3, csAucSd: 1.5,
      budget: "~135k updates",
      note: "7 single-domain HORIZON teachers distilled via sequence BC into one student (~135k total updates), reaching 16.5% vs Core's 36.8%."
    },
    {
      id: "wo_rollback",
      name: "w/o rollback",
      category: "ablation",
      categoryLabel: "Ablations",
      ood: 26.3, oodSd: 2.6,
      baseErr: 0.215, baseErrSd: 0.007,
      csAuc: 60.4, csAucSd: 1.1,
      budget: "~45k updates",
      note: "Retains HORIZON's gates, retraction, and α-retry, but keeps terminal failed learner state: OOD-all drops 10.5 pp and Base error doubles."
    }
  ],

  // Section 4.6 + Appendix F.1: Repeated-trial hardware evaluation (120 trials total)
  hardwareTrials: {
    summary: {
      horizon: { balance: 57, locomotion: 49, total: 60 },
      baseDr:  { balance: 31, locomotion: 0,  total: 60 }
    },
    conditions: [
      {
        name: "3 kg Payload",
        short: "3 kg load",
        horizonSuccess: 15,
        total: 15,
        baseSuccess: 0,
        failureDetail: "HORIZON: 15/15 full completion. Base-DR: 0/15 (1 delayed fall, 1 failure to start, 13 uncontrolled)."
      },
      {
        name: "5 kg Payload",
        short: "5 kg load",
        horizonSuccess: 15,
        total: 15,
        baseSuccess: 0,
        failureDetail: "HORIZON: 15/15 full completion. Base-DR: 0/15 (2 immediate imbalances, 4 delayed falls, 9 failures to start)."
      },
      {
        name: "15 cm Four-Leg Extensions",
        short: "15 cm stilts",
        horizonSuccess: 11,
        total: 15,
        baseSuccess: 0,
        failureDetail: "HORIZON: 11/15 (1 immediate imbalance, 3 uncontrolled). Base-DR: 0/15 (13 immediate imbalances, 2 delayed falls)."
      },
      {
        name: "Locked Front-Left Leg",
        short: "FL knee lock",
        horizonSuccess: 8,
        total: 15,
        baseSuccess: 0,
        failureDetail: "HORIZON: 8/15 (2 delayed falls, 5 uncontrolled). Base-DR: 0/15 (7 immediate imbalances, 8 failures to start)."
      }
    ]
  }
};
