// Dedicated Vector & Canvas Animations for HORIZON Project Page
// 1. AnimatedFig2: Step-by-step interactive animated Figure 2 (faithfully reproduced from build_readable_architecture.py)
// 2. AnimatedFig3: Real-data animated Figure 3a + 3b ribbon exploration (expand / pass ★ / fail ✕ / rollback retract!)

(function () {
  /* ========================================================================
     1. ANIMATED STEP-BY-STEP FIGURE 2 (From build_readable_architecture.py)
     ======================================================================== */
  class AnimatedFig2 {
    constructor() {
      this.wrap = document.getElementById("animFig2Wrap");
      if (!this.wrap) return;

      this.stage = 6; // 1..6 (0 resets to 1 during play)
      this.branch = "fail"; // "fail" (shows Restore & α-retry) | "pass" (shows Save & Grow)
      this.playing = true;
      this.timer = null;

      this.stageDescriptions = {
        1: "<strong>Stage 1 · Procedural Bodies:</strong> Parallel Isaac Lab environments procedurally scale torso and limb dimensions around Go2 geometry, exposing the policy to coupled morphology and dynamics.",
        2: "<strong>Stage 2 · Focused Group Selection g<sub>k</sub>:</strong> A seed-shuffled queue selects one eligible physical group (e.g., Actuation A) per phase while other active groups keep their accepted intervals.",
        3: {
          pass: "<strong>Stage 3 · Frontier Expansion (✓ pass → grow):</strong> With no failed boundary bracket, HORIZON advances the boundary outward toward search limit b via Γ(f★, b; ρ<sub>grow</sub>).",
          fail: "<strong>Stage 3 · Frontier Expansion (× fail → α-retry):</strong> Using the retained failed boundary f⁻ from the previous rejection, HORIZON brackets a finer retry f<sub>cand</sub> = f★ + α(f⁻ − f★) with α = 0.4."
        },
        4: "<strong>Stage 4 · Cached Decoder-Only Transformer Rollout:</strong> Each 50 Hz step feeds only deployment inputs (o<sub>t</sub>, c<sub>t</sub>, a<sub>t−1</sub>) through 2 RoPE causal layers that write current K,V into a 32-step KV cache and read past K,V.",
        5: {
          pass: "<strong>Stage 5 · Dual Evaluation Gate (S<sub>k</sub> = L<sub>k</sub> · C<sub>k</sub> = 1):</strong> Candidate satisfies recent 500-iter window feasibility L<sub>k</sub> AND one-rollout retention C<sub>k</sub> within 5% of the accepted checkpoint → <strong>Pass: 1</strong>.",
          fail: "<strong>Stage 5 · Dual Evaluation Gate (S<sub>k</sub> = L<sub>k</sub> · C<sub>k</sub> = 0):</strong> Candidate violates candidate feasibility L<sub>k</sub> or degrades accepted-range retention C<sub>k</sub> beyond 5% → <strong>Fail: 0</strong>."
        },
        6: {
          pass: "<strong>Stage 6 · Atomic Commit &amp; Save:</strong> Green <em>Save</em> updates the Accepted Checkpoint (actor, critic, optimizer, LR, normalizers, and expanded ranges) and feeds Pass back to trigger outward growth.",
          fail: "<strong>Stage 6 · Full Learning-State Restore:</strong> Terracotta <em>Restore</em> reloads actor, critic, optimizer, LR, normalizers, and accepted ranges from the Accepted Checkpoint—clearing KV/PPO buffers while retaining f⁻ for α-retry."
        }
      };

      this.renderSVG();
      this.bindControls();
      this.setStage(1);
      this.startLoop();
    }

    renderSVG() {
      // Faithful wide landscape proportions matching Manuscript Fig. 2 (1160 x 492 -> ~2.36:1)
      // Uses native SVG baseline-shift="sub"/"super" (zero Unicode subscript fallback glyphs!)
      const M = (txt, sz = 16.5, extra = "") =>
        `<tspan font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="${sz}" ${extra}>${txt}</tspan>`;
      const SUB = (txt, sz = 11.5, roman = false) =>
        `<tspan font-family="${roman ? "Inter, sans-serif" : "Georgia, 'Times New Roman', serif"}" font-style="${roman ? "normal" : "italic"}" font-size="${sz}" baseline-shift="sub">${txt}</tspan>`;
      const SUP = (txt, sz = 11.5) =>
        `<tspan font-family="Georgia, 'Times New Roman', serif" font-style="normal" font-size="${sz}" baseline-shift="super">${txt}</tspan>`;
      const RM = (txt, sz = 16, extra = "") =>
        `<tspan font-family="Georgia, 'Times New Roman', serif" font-style="normal" font-size="${sz}" ${extra}>${txt}</tspan>`;

      this.wrap.innerHTML = `
        <svg id="fig2AnimSvg" viewBox="0 0 1160 492" role="img" aria-label="Interactive animated Figure 2: HORIZON architecture and checkpointed loop" style="width:100%;height:auto;display:block;">
          <defs>
            <marker id="arr-ink" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#353230"/>
            </marker>
            <marker id="arr-coral" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#C95951"/>
            </marker>
            <marker id="arr-blue" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#2F6686"/>
            </marker>
            <marker id="arr-teal" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7.5" markerHeight="7.5" orient="auto-start-reverse">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#2A9D8F"/>
            </marker>
            <marker id="arr-green" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7.5" markerHeight="7.5" orient="auto-start-reverse">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#4E944F"/>
            </marker>
            <marker id="arr-red" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7.5" markerHeight="7.5" orient="auto-start-reverse">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#C35048"/>
            </marker>
            <clipPath id="clip-bodies">
              <rect x="24" y="64" width="220" height="132" rx="8"/>
            </clipPath>
          </defs>

          <!-- Outer dashed closed-loop enclosure (matching Fig. 2 L-shaped wrap) -->
          <path class="f2-stage" data-s="6"
                d="M 274 20 Q 274 8 286 8 L 1140 8 Q 1152 8 1152 20 L 1152 474 Q 1152 486 1140 486 L 20 486 Q 8 486 8 474 L 8 264 Q 8 252 20 252 L 262 252 Q 274 252 274 240 Z"
                fill="none" stroke="#C5B29A" stroke-width="1.5" stroke-dasharray="7 5"/>
          <text class="f2-stage" data-s="6" x="292" y="29" font-family="Inter, sans-serif" font-size="12.5" font-style="italic" fill="#353230">Verdict feeds next-range decision; completed search → hardware evaluation</text>

          <!-- ==================== STAGE 1: PROCEDURAL BODIES ==================== -->
          <g class="f2-stage" data-s="1">
            <rect x="16" y="34" width="236" height="202" rx="14" fill="#FCF1EF" stroke="#C95951" stroke-width="1.8"/>
            <rect x="30" y="10" width="208" height="44" rx="22" fill="#8A8A8A"/>
            <text x="134" y="38" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="16.5" font-style="italic" font-weight="700" fill="#FFFFFF">Procedural Bodies</text>
            <image href="assets/figures/procedural_bodies.jpg" x="24" y="64" width="220" height="132" preserveAspectRatio="xMidYMid slice" clip-path="url(#clip-bodies)"/>
            <rect x="24" y="64" width="220" height="132" rx="8" fill="none" stroke="#C95951" stroke-width="1" opacity="0.45"/>
            <text x="134" y="220" text-anchor="middle" font-family="Inter, sans-serif" font-size="14" font-weight="700" fill="#231F1E">random morphology</text>
          </g>

          <!-- ==================== STAGE 2: SELECT DOMAIN GROUP ==================== -->
          <g class="f2-stage" data-s="2">
            <path d="M 134 236 L 134 259" stroke="#C95951" stroke-width="2.2" marker-end="url(#arr-coral)" class="f2-flow"/>
            <rect x="16" y="286" width="236" height="190" rx="14" fill="#FCF1EF" stroke="#C95951" stroke-width="1.8"/>
            <rect x="26" y="261" width="216" height="46" rx="23" fill="#D46058"/>
            <text x="134" y="290" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="16.5" font-style="italic" font-weight="700" fill="#FFFFFF">Select Domain Group</text>

            <!-- Active group pointer -->
            <text x="41" y="330" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" fill="#231F1E">▼ ${M("g", 14.5)}${SUB("k", 10.5)}</text>

            <!-- All 7 Group Pills in one clean row (matching Paper Fig. 2) -->
            <g class="f2-group-pill active-group">
              <rect x="24" y="344" width="28" height="40" rx="7" fill="#C4443E" stroke="#9C2D28" stroke-width="1.5"/>
              <text x="38" y="369" text-anchor="middle" font-family="Inter, sans-serif" font-size="13.5" font-weight="700" fill="#FFFFFF">A</text>
            </g>
            <rect x="56" y="344" width="28" height="40" rx="7" fill="#F4F2F1" stroke="#B6AEAA" stroke-width="1.2" stroke-dasharray="3 2"/>
            <text x="70" y="369" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.5" font-weight="600" fill="#766F6C">M</text>

            <rect x="88" y="344" width="28" height="40" rx="7" fill="#F4F2F1" stroke="#B6AEAA" stroke-width="1.2" stroke-dasharray="3 2"/>
            <text x="102" y="369" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.5" font-weight="600" fill="#766F6C">D</text>

            <rect x="120" y="344" width="26" height="40" rx="7" fill="#F4F2F1" stroke="#B6AEAA" stroke-width="1.2" stroke-dasharray="3 2"/>
            <text x="133" y="369" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.5" font-weight="600" fill="#766F6C">C</text>

            <rect x="150" y="344" width="24" height="40" rx="7" fill="#F4F2F1" stroke="#B6AEAA" stroke-width="1.2" stroke-dasharray="3 2"/>
            <text x="162" y="369" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.5" font-weight="600" fill="#766F6C">I</text>

            <rect x="178" y="344" width="35" height="40" rx="7" fill="#F4F2F1" stroke="#B6AEAA" stroke-width="1.2" stroke-dasharray="3 2"/>
            <text x="195.5" y="369" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" font-weight="600" fill="#766F6C">COM</text>

            <rect x="217" y="344" width="27" height="40" rx="7" fill="#F4F2F1" stroke="#B6AEAA" stroke-width="1.2" stroke-dasharray="3 2"/>
            <text x="230.5" y="369" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" font-weight="600" fill="#766F6C">Init</text>

            <text x="134" y="418" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.2" font-style="italic" fill="#5A5350">other groups use accepted ranges</text>
            <text x="134" y="436" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" fill="#5A5350">(one domain group per phase)</text>

            <!-- Bidirectional arrows connecting Select Domain Group <-> Frontier Expansion -->
            <path d="M 288 338 L 256 338" stroke="#C95951" stroke-width="2.2" marker-end="url(#arr-coral)"/>
            <path d="M 252 368 L 284 368" stroke="#C95951" stroke-width="2.2" marker-end="url(#arr-coral)" class="f2-flow"/>
          </g>

          <!-- ==================== STAGE 3: FRONTIER EXPANSION ==================== -->
          <g class="f2-stage" data-s="3">
            <rect x="288" y="70" width="260" height="330" rx="14" fill="#FCF1EF" stroke="#C95951" stroke-width="1.8"/>
            <rect x="304" y="44" width="228" height="48" rx="24" fill="#D46058"/>
            <text x="418" y="74" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="17" font-style="italic" font-weight="700" fill="#FFFFFF">Frontier Expansion</text>

            <!-- PASS -> GROW Card -->
            <g id="f2GrowBox" class="f2-branch-box">
              <rect x="302" y="106" width="232" height="122" rx="10" fill="#E3F1DD" stroke="#5A9A4E" stroke-width="1.6"/>
              <text x="418" y="135" text-anchor="middle" font-family="Inter, sans-serif" font-size="15.5" font-weight="700" fill="#2A5826">✓ pass  →  grow</text>
              <text x="418" y="174" text-anchor="middle" fill="#1F2937">
                ${M("f", 18)}${SUB("cand", 11.5, true)}${RM(" = Γ(", 17.5)}${M("f", 18)}${SUB("k", 11.5)}${SUP("★", 11.5)}${RM(", ", 17.5)}${M("b", 18)}${RM("; ", 17.5)}${M("ρ", 18)}${SUB("grow", 11.5, true)}${RM(")", 17.5)}
              </text>
              <text x="418" y="210" text-anchor="middle" font-family="Inter, sans-serif" font-size="13.2" font-style="italic" fill="#2D3748">[lower, upper] expand outward</text>
            </g>

            <!-- FAIL -> ALPHA-RETRY Card -->
            <g id="f2RetryBox" class="f2-branch-box">
              <rect x="302" y="242" width="232" height="146" rx="10" fill="#F6DDD8" stroke="#C35048" stroke-width="1.6"/>
              <text x="418" y="269" text-anchor="middle" font-family="Inter, sans-serif" font-size="15.5" font-weight="700" fill="#94322E">× fail  →  α-retry</text>
              <text x="418" y="305" text-anchor="middle" fill="#1F2937">
                ${M("f", 17.5)}${SUB("cand", 11, true)}${RM(" = ", 17)}${M("f", 17.5)}${SUB("k", 11)}${SUP("★", 11)}${RM(" + ", 17)}${M("α", 17.5)}${RM("(", 17)}${M("f", 17.5)}${SUB("k", 11)}${SUP("−", 11)}${RM(" − ", 17)}${M("f", 17.5)}${SUB("k", 11)}${SUP("★", 11)}${RM(")", 17)}
              </text>

              <!-- Exact bracket segment from paper Fig. 2 -->
              <line x1="322" y1="340" x2="514" y2="340" stroke="#9C3C36" stroke-width="2.1"/>
              <line x1="324" y1="331" x2="324" y2="349" stroke="#9C3C36" stroke-width="2.1"/>
              <line x1="444" y1="331" x2="444" y2="349" stroke="#9C3C36" stroke-width="2.3"/>
              <line x1="512" y1="331" x2="512" y2="349" stroke="#9C3C36" stroke-width="2.1"/>
              <circle cx="444" cy="340" r="4.5" fill="#C35048"/>
              <text x="324" y="373" text-anchor="middle" fill="#231F1E">${M("f", 16.5)}${SUB("k", 11)}${SUP("−", 11)}</text>
              <text x="444" y="373" text-anchor="middle" fill="#94322E">${M("f", 16.5, 'font-weight="700"')}${SUB("cand", 11, true)}</text>
              <text x="512" y="373" text-anchor="middle" fill="#231F1E">${M("f", 16.5)}${SUB("k", 11)}${SUP("★", 11)}</text>
            </g>
          </g>

          <!-- ==================== STAGE 4: ROLLOUT (DECODER-ONLY TRANSFORMER) ==================== -->
          <g class="f2-stage" data-s="4">
            <rect x="560" y="70" width="276" height="330" rx="14" fill="#FCF1EF" stroke="#C95951" stroke-width="1.8"/>
            <rect x="578" y="44" width="240" height="48" rx="24" fill="#D46058"/>
            <text x="698" y="74" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="17" font-style="italic" font-weight="700" fill="#FFFFFF">Rollout</text>

            <text x="698" y="114" text-anchor="middle" font-family="Inter, sans-serif" font-size="14.5" font-style="italic" font-weight="700" fill="#231F1E">Decoder-Only Transformer</text>

            <!-- Current Input -->
            <rect x="572" y="126" width="212" height="28" rx="6" fill="#FCE7D9" stroke="#C9735B" stroke-width="1.15"/>
            <text x="678" y="144" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.5" font-weight="700" fill="#231F1E">
              Current input:&#160;${M("o", 13.5, 'font-weight="700"')}${SUB("t", 9.5)}${RM(", ", 12.5)}${M("c", 13.5, 'font-weight="700"')}${SUB("t", 9.5)}${RM(", ", 12.5)}${M("a", 13.5, 'font-weight="700"')}${SUB("t−1", 9.5)}
            </text>
            <path d="M 654 154 L 654 164" stroke="#353230" stroke-width="1.4" marker-end="url(#arr-ink)"/>

            <!-- Input projection -->
            <rect x="582" y="166" width="144" height="24" rx="5" fill="#FFFAF8" stroke="#C9735B" stroke-width="1.1"/>
            <text x="654" y="182" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" fill="#353230">Input projection</text>
            <path d="M 654 190 L 654 206" stroke="#353230" stroke-width="1.4" marker-end="url(#arr-ink)"/>

            <!-- x2 Decoder Layers Container -->
            <rect x="570" y="198" width="256" height="140" rx="10" fill="#FFFDFC" stroke="#CF9B94" stroke-width="1.35" stroke-dasharray="5 3"/>
            <text x="790" y="216" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.5" font-weight="700" fill="#9E4842">× 2</text>

            <!-- Q K V (centered on x=654 spine, leaving 44px corridor for write K,V!) -->
            <rect x="600" y="208" width="108" height="28" rx="6" fill="#FCE7D9" stroke="#C9735B" stroke-width="1.15"/>
            <text x="654" y="227" text-anchor="middle" fill="#231F1E">
              ${M("Q", 14, 'font-weight="700"')}${SUB("t", 9.5)}&#160;&#160;${M("K", 14, 'font-weight="700"')}${SUB("t", 9.5)}&#160;&#160;${M("V", 14, 'font-weight="700"')}${SUB("t", 9.5)}
            </text>

            <!-- KV Cache 32 steps (cleanly separated at x=752..820) -->
            <rect x="752" y="222" width="68" height="48" rx="7" fill="#EBF4F9" stroke="#2F6686" stroke-width="1.5"/>
            <text x="786" y="242" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#2F6686">KV cache</text>
            <text x="786" y="259" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" font-weight="600" fill="#2F6686">32 steps</text>

            <!-- Clean write K,V arrow in open 44px corridor (ZERO overlap!) -->
            <text x="729" y="211" text-anchor="middle" font-family="Inter, sans-serif" font-size="10.5" font-weight="600" fill="#2F6686">write</text>
            <text x="729" y="223" text-anchor="middle" font-family="Inter, sans-serif" font-size="10.5" font-weight="700" fill="#2F6686">K, V</text>
            <path d="M 708 232 L 749 232" stroke="#2F6686" stroke-width="1.7" stroke-dasharray="4 2.5" marker-end="url(#arr-blue)" class="f2-kv-flow"/>

            <!-- Clean past K,V read arrow into RoPE attn (ZERO overlap!) -->
            <path d="M 786 270 L 786 284 L 733 284" fill="none" stroke="#2F6686" stroke-width="1.7" marker-end="url(#arr-blue)" class="f2-kv-flow"/>
            <text x="795" y="286" text-anchor="start" font-family="Inter, sans-serif" font-size="10.5" font-weight="600" fill="#2F6686">past</text>

            <!-- RoPE -> Causal Attn -->
            <path d="M 654 236 L 654 255" stroke="#353230" stroke-width="1.4" marker-end="url(#arr-ink)"/>
            <rect x="578" y="257" width="152" height="42" rx="6" fill="#FFFAF8" stroke="#C9735B" stroke-width="1.1"/>
            <text x="654" y="275" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="600" fill="#231F1E">RoPE → Causal attn.</text>
            <text x="654" y="291" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" fill="#5A5350">Add &amp; LayerNorm</text>

            <!-- FFN -->
            <path d="M 654 299 L 654 308" stroke="#353230" stroke-width="1.4" marker-end="url(#arr-ink)"/>
            <rect x="578" y="310" width="152" height="23" rx="5" fill="#FFFAF8" stroke="#C9735B" stroke-width="1.1"/>
            <text x="654" y="325" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.2" fill="#231F1E">FFN · Add &amp; LayerNorm</text>

            <!-- Output head -->
            <path d="M 654 333 L 654 344" stroke="#353230" stroke-width="1.4" marker-end="url(#arr-ink)"/>
            <rect x="572" y="346" width="212" height="26" rx="6" fill="#FCE7D9" stroke="#C58B47" stroke-width="1.25"/>
            <text x="678" y="363" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.5" font-weight="700" fill="#8C4E12">
              LN → LN → Linear →&#160;${M("μ", 14, 'font-weight="700" fill="#8C4E12"')}${SUB("t", 9.5)}
            </text>

            <path d="M 654 372 L 654 380" stroke="#353230" stroke-width="1.4" marker-end="url(#arr-ink)"/>
            <text x="698" y="393" text-anchor="middle" font-family="Inter, sans-serif" font-size="13" font-weight="700" fill="#231F1E">
              PPO rollout: sample&#160;${M("a", 14, 'font-weight="700"')}${SUB("t", 9.5)}
            </text>
          </g>

          <!-- ==================== STAGE 5: EVALUATOR PHASE (SIDE-BY-SIDE L_k ∧ C_k) ==================== -->
          <g class="f2-stage" data-s="5">
            <rect x="848" y="70" width="292" height="330" rx="14" fill="#FCF1EF" stroke="#C95951" stroke-width="1.8"/>
            <rect x="866" y="44" width="256" height="48" rx="24" fill="#D46058"/>
            <text x="994" y="74" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="17" font-style="italic" font-weight="700" fill="#FFFFFF">Evaluator Phase</text>

            <!-- Top subtitles above L_k and C_k boxes (exact Fig. 2 composition) -->
            <text x="908" y="112" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-style="italic" font-weight="600" fill="#214E6E">Window of</text>
            <text x="908" y="127" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-style="italic" font-weight="600" fill="#214E6E">500 iterations</text>

            <text x="1054" y="112" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-style="italic" font-weight="600" fill="#214E6E">One-rollout</text>
            <text x="1054" y="127" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-style="italic" font-weight="600" fill="#214E6E">retention comparison</text>

            <!-- L_k Window Feasibility (Left Card) -->
            <rect x="858" y="138" width="100" height="148" rx="9" fill="#EEF4F8" stroke="#6E99B8" stroke-width="1.5"/>
            <text x="908" y="166" text-anchor="middle" fill="#183A54">${M("L", 18, 'font-weight="700"')}${SUB("k", 12)}</text>
            <text x="908" y="186" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-style="italic" fill="#4A5D6C">Window</text>
            <text x="908" y="200" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-style="italic" fill="#4A5D6C">feasibility</text>
            <text x="908" y="232" text-anchor="middle" fill="#111827">${M("e", 17)}${SUB("k", 11.5)}${RM(" ≤ ", 16)}${M("η", 17)}${SUB("e", 11.5)}</text>
            <text x="908" y="262" text-anchor="middle" fill="#111827">${M("ℓ", 17)}${SUB("k", 11.5)}${RM(" ≥ ", 16)}${M("η", 17)}${SUB("ℓ", 11.5)}</text>

            <!-- Conjunction ∧ -->
            <text x="968" y="226" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="17" font-weight="700" fill="#1F2937">∧</text>

            <!-- C_k One-Rollout Retention (Right Card) -->
            <rect x="978" y="138" width="152" height="148" rx="9" fill="#EEF4F8" stroke="#6E99B8" stroke-width="1.5"/>
            <text x="1054" y="166" text-anchor="middle" fill="#183A54">${M("C", 18, 'font-weight="700"')}${SUB("k", 12)}</text>
            <text x="1054" y="186" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-style="italic" fill="#4A5D6C">vs last accepted</text>
            <text x="1054" y="200" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-style="italic" fill="#4A5D6C">checkpoint</text>
            <text x="1054" y="232" text-anchor="middle" fill="#111827">
              ${M("e", 15.5)}${SUB("k|★", 10)}${RM(" ≤ (1+", 14.5)}${M("δ", 15.5)}${SUB("e", 10)}${RM(")", 14.5)}${M("e", 15.5)}${SUP("★", 10.5)}
            </text>
            <text x="1054" y="262" text-anchor="middle" fill="#111827">
              ${M("R", 15.5)}${SUB("k|★", 10)}${RM(" ≥ ", 14.5)}${M("R", 15.5)}${SUP("★", 10.5)}${RM("−", 14.5)}${M("δ", 15.5)}${SUB("R", 10)}${RM("|", 14.5)}${M("R", 15.5)}${SUP("★", 10.5)}${RM("|", 14.5)}
            </text>

            <!-- Joint Gate Formula -->
            <text x="994" y="324" text-anchor="middle" fill="#111827">
              ${M("S", 19, 'font-weight="700"')}${SUB("k", 12.5)}${RM(" = ", 18.5)}${M("L", 19, 'font-weight="700"')}${SUB("k", 12.5)}${RM(" · ", 18.5)}${M("C", 19, 'font-weight="700"')}${SUB("k", 12.5)}
            </text>

            <!-- Pass / Fail Result Badges -->
            <g id="f2PassPill">
              <rect x="862" y="346" width="124" height="38" rx="8" fill="#E3F1DD" stroke="#5A9A4E" stroke-width="1.8"/>
              <text x="924" y="370" text-anchor="middle" font-family="Inter, sans-serif" font-size="14" font-weight="700" fill="#1F4A1C">
                pass&#160;&#160;${M("S", 15.5, 'font-weight="700" fill="#1F4A1C"')}${SUB("k", 10.5)}&#160;=&#160;1
              </text>
            </g>
            <g id="f2FailPill">
              <rect x="1000" y="346" width="126" height="38" rx="8" fill="#F6DDD8" stroke="#C35048" stroke-width="1.8"/>
              <text x="1063" y="370" text-anchor="middle" font-family="Inter, sans-serif" font-size="14" font-weight="700" fill="#8B2D28">
                fail&#160;&#160;${M("S", 15.5, 'font-weight="700" fill="#8B2D28"')}${SUB("k", 10.5)}&#160;=&#160;0
              </text>
            </g>
          </g>

          <!-- ==================== STAGE 6: CHECKPOINT + SAVE / RESTORE LOOP ==================== -->
          <g class="f2-stage" data-s="6">
            <!-- Pass/Fail Flag Teal Route -->
            <path d="M 924 400 L 924 424 L 464 424 L 464 404" fill="none" stroke="#2A9D8F" stroke-width="2.6" marker-end="url(#arr-teal)" class="f2-flow"/>
            <text x="582" y="418" text-anchor="middle" font-family="Inter, sans-serif" font-size="13.5" font-style="italic" font-weight="700" fill="#1B5E56">Pass/Fail Flag</text>

            <!-- Accepted Checkpoint Golden Bar -->
            <rect x="288" y="438" width="852" height="38" rx="9" fill="#FFF3D4" stroke="#C49F45" stroke-width="1.6"/>
            <text x="714" y="462" text-anchor="middle" font-family="Inter, sans-serif" font-size="14" font-weight="700" fill="#6E4E12">
              Accepted Checkpoint: Learning State and Accepted Ranges; retain failed boundaries&#160;&#160;${M("f", 15.5, 'font-weight="700" fill="#6E4E12"')}${SUB("k", 10.5)}${SUP("−", 10.5)}&#160;for retry
            </text>

            <!-- Save Arrow (highlighted on PASS branch) -->
            <g id="f2SaveFlow">
              <path d="M 940 400 L 940 434" stroke="#4E944F" stroke-width="2.8" marker-end="url(#arr-green)" class="f2-flow"/>
              <text x="954" y="424" font-family="Inter, sans-serif" font-size="14" font-style="italic" font-weight="700" fill="#2A5826">save</text>
            </g>

            <!-- Restore Arrow (highlighted on FAIL branch) -->
            <g id="f2RestoreFlow">
              <path d="M 412 438 L 412 404" stroke="#C35048" stroke-width="2.8" marker-end="url(#arr-red)" class="f2-flow"/>
              <text x="400" y="424" text-anchor="end" font-family="Inter, sans-serif" font-size="14" font-style="italic" font-weight="700" fill="#8B2D28">restore</text>
            </g>
          </g>
        </svg>
      `;
    }

    setStage(s) {
      this.stage = s;
      const svg = document.getElementById("fig2AnimSvg");
      if (!svg) return;

      svg.querySelectorAll(".f2-stage").forEach(el => {
        const idx = parseInt(el.dataset.s, 10);
        const visible = idx <= this.stage;
        const isCurrent = idx === this.stage;
        el.style.transition = "opacity 0.42s ease, transform 0.42s cubic-bezier(0.22,1,0.36,1)";
        el.style.opacity = visible ? "1" : "0.08";
        el.style.transformOrigin = "center";
        el.style.transform = visible ? (isCurrent ? "scale(1.008)" : "scale(1)") : "scale(0.97)";
      });

      // Highlight PASS vs FAIL branch paths cleanly
      const isPass = this.branch === "pass";
      const setBranchEl = (id, active) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.style.transition = "opacity 0.3s ease, filter 0.3s ease";
        el.style.opacity = active ? "1" : "0.32";
        el.style.filter = active ? "drop-shadow(0 2px 6px rgba(15,23,42,0.12))" : "none";
      };
      setBranchEl("f2GrowBox", isPass);
      setBranchEl("f2RetryBox", !isPass);
      setBranchEl("f2PassPill", isPass);
      setBranchEl("f2FailPill", !isPass);
      setBranchEl("f2SaveFlow", isPass);
      setBranchEl("f2RestoreFlow", !isPass);

      // Update step pills
      document.querySelectorAll("[data-fig2-step]").forEach(btn => {
        btn.classList.toggle("active", parseInt(btn.dataset.fig2Step, 10) === this.stage);
      });

      // Update stage explanation caption
      const cap = document.getElementById("fig2StageCaption");
      if (cap) {
        const d = this.stageDescriptions[this.stage];
        cap.innerHTML = typeof d === "string" ? d : d[this.branch];
      }
    }

    startLoop() {
      if (this.timer) clearInterval(this.timer);
      this.timer = setInterval(() => {
        if (!this.playing) return;
        if (this.stage < 6) {
          this.setStage(this.stage + 1);
        } else {
          // Flip branch on each complete cycle so viewer sees both Pass->Save and Fail->Restore automatically!
          this.branch = this.branch === "fail" ? "pass" : "fail";
          document.querySelectorAll("[data-fig2-branch]").forEach(b => {
            b.classList.toggle("active", b.dataset.fig2Branch === this.branch);
          });
          this.setStage(1);
        }
      }, 1900);
    }

    bindControls() {
      const playBtn = document.getElementById("fig2PlayBtn");
      if (playBtn) {
        playBtn.addEventListener("click", () => {
          this.playing = !this.playing;
          playBtn.textContent = this.playing ? "⏸ Pause" : "▶ Play";
        });
      }

      document.querySelectorAll("[data-fig2-branch]").forEach(btn => {
        btn.addEventListener("click", () => {
          this.branch = btn.dataset.fig2Branch;
          document.querySelectorAll("[data-fig2-branch]").forEach(b => b.classList.toggle("active", b === btn));
          this.setStage(this.stage);
        });
      });

      document.querySelectorAll("[data-fig2-step]").forEach(btn => {
        btn.addEventListener("click", () => {
          this.playing = false;
          if (playBtn) playBtn.textContent = "▶ Play";
          this.setStage(parseInt(btn.dataset.fig2Step, 10));
        });
      });
    }
  }

  /* ========================================================================
     2. REAL-DATA ANIMATED FIGURE 3a + 3b (Alternating Ribbon Exploration)
     Powered by window.HORIZON_FIG3_DATA (55 real recorded phases, 0 -> 60k)
     ======================================================================== */
  class AnimatedFig3 {
    constructor() {
      this.canvas = document.getElementById("fig3AnimCanvas");
      this.data = window.HORIZON_FIG3_DATA;
      if (!this.canvas || !this.data) return;

      this.ctx = this.canvas.getContext("2d");
      this.xMin = this.data.xMin;
      this.xMax = this.data.xMax;
      this.curIter = this.xMin;
      this.playing = true;
      this.speed = 1.0;
      this.focusGroup = null; // optional solo highlight
      this.tick = 0;

      // Pre-compute per-group max accepted reach ratio at each iteration for synchronized Panel (b)!
      this.groupEvents = {};
      this.data.groups.forEach(g => {
        this.groupEvents[g.name] = this.data.events.filter(e => e.group === g.name);
      });

      this.bindControls();
      this.loop();
    }

    bindControls() {
      const playBtn = document.getElementById("fig3PlayBtn");
      if (playBtn) {
        playBtn.addEventListener("click", () => {
          this.playing = !this.playing;
          playBtn.textContent = this.playing ? "⏸ Pause" : "▶ Play";
        });
      }

      const scrubber = document.getElementById("fig3Scrubber");
      if (scrubber) {
        scrubber.min = this.xMin;
        scrubber.max = this.xMax;
        scrubber.value = this.curIter;
        scrubber.addEventListener("input", e => {
          this.playing = false;
          if (playBtn) playBtn.textContent = "▶ Play";
          this.curIter = parseFloat(e.target.value);
          this.updateStatusUI();
        });
      }

      const nextBtn = document.getElementById("fig3NextEventBtn");
      if (nextBtn) {
        nextBtn.addEventListener("click", () => {
          this.playing = false;
          if (playBtn) playBtn.textContent = "▶ Play";
          const next = this.data.events.find(e => e.iter > this.curIter + 80);
          this.curIter = next ? next.iter : this.xMin;
          this.updateStatusUI();
        });
      }

      document.querySelectorAll("[data-fig3-speed]").forEach(btn => {
        btn.addEventListener("click", () => {
          this.speed = parseFloat(btn.dataset.fig3Speed);
          document.querySelectorAll("[data-fig3-speed]").forEach(b => b.classList.toggle("active", b === btn));
        });
      });

      // Click canvas y-row to toggle group focus highlight
      this.canvas.addEventListener("click", e => {
        const rect = this.canvas.getBoundingClientRect();
        const y = e.clientY - rect.top;
        const padT = 48, padB = 42;
        const rowH = (376 - padT - padB) / this.data.groups.length;
        const idx = Math.floor((y - padT) / rowH);
        if (idx >= 0 && idx < this.data.groups.length) {
          const gName = this.data.groups[idx].name;
          this.focusGroup = this.focusGroup === gName ? null : gName;
        } else {
          this.focusGroup = null;
        }
      });
    }

    getActiveEvent(t) {
      // Find event currently being explored (start <= t <= iter + 350) or most recent event
      let active = null;
      let recent = null;
      for (const ev of this.data.events) {
        if (t >= ev.start && t <= ev.iter + 450) {
          active = ev;
        }
        if (ev.iter <= t) {
          recent = ev;
        }
      }
      return { active, recent };
    }

    updateStatusUI() {
      const scrubber = document.getElementById("fig3Scrubber");
      if (scrubber) scrubber.value = Math.round(this.curIter);

      const iterLabel = document.getElementById("fig3IterVal");
      if (iterLabel) iterLabel.textContent = `${(this.curIter / 1000).toFixed(1)}k / 60.0k iters`;

      const statusBar = document.getElementById("fig3PhaseStatus");
      if (!statusBar) return;

      const { active, recent } = this.getActiveEvent(this.curIter);
      const ev = active || recent;
      if (!ev) {
        statusBar.innerHTML = `<span class="mono" style="color:#64748b;">Warmup under Base randomization (0 → 2.0k PPO iterations)…</span>`;
        return;
      }

      const decided = this.curIter >= ev.iter;
      const stateBadge = !decided
        ? `<span class="gate-pill gate-wait">EXPLORING (band expanding)</span>`
        : (ev.success
            ? `<span class="gate-pill gate-pass">★ ACCEPTED → COMMIT &amp; EXPAND</span>`
            : `<span class="gate-pill gate-fail">✕ FAILED → ROLLBACK &amp; RETRACT</span>`);

      const metrics = [
        ev.err !== null ? `e<sub>k</sub>=${ev.err.toFixed(2)}` : null,
        ev.len !== null ? `len=${Math.round(ev.len)}` : null,
        ev.rewRatio !== null ? `q<sub>k</sub><sup>R</sup>=${ev.rewRatio.toFixed(2)}` : null
      ].filter(Boolean).join(" · ");

      statusBar.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong style="color:#0f172a;">Active Group: ${ev.group}</strong>
            ${stateBadge}
            ${ev.retry ? `<span class="role-pill role-core">α-Retry</span>` : ""}
          </div>
          <span class="mono" style="font-size:0.74rem;color:#475569;">Phase ${(ev.start / 1000).toFixed(1)}k → ${(ev.iter / 1000).toFixed(1)}k ${metrics ? `| ${metrics}` : ""}</span>
        </div>
      `;
    }

    drawStar(ctx, cx, cy, r, fill, stroke = "#ffffff") {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.44;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const x = cx + Math.cos(a) * rad;
        const y = cy + Math.sin(a) * rad;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    draw() {
      const dpr = window.devicePixelRatio || 1;
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width === 0) return;
      const W = rect.width;
      const H = 376;
      if (this.canvas.width !== Math.round(W * dpr) || this.canvas.height !== Math.round(H * dpr)) {
        this.canvas.width = Math.round(W * dpr);
        this.canvas.height = Math.round(H * dpr);
        this.canvas.style.height = H + "px";
      }

      const ctx = this.ctx;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, W, H);

      const padT = 48, padB = 42;
      const leftX0 = 104;
      const leftW = Math.max(260, W * 0.56);
      const rightX0 = leftX0 + leftW + 38;
      const rightW = Math.max(130, W - rightX0 - 52);

      const groups = this.data.groups;
      const nG = groups.length;
      const plotH = H - padT - padB;
      // EXACT 1:1 coordinate mapping from plot_vis1_timeline_smooth_bands.py:
      // y_positions = 0..6, y_min = -0.75, y_max = 6.75 -> ySpan = 7.5, half_band = band_width / 2.0
      const yMin = this.data.yMin !== undefined ? this.data.yMin : -0.75;
      const yMax = this.data.yMax !== undefined ? this.data.yMax : (nG - 0.25);
      const ySpan = yMax - yMin;
      const unitH = plotH / ySpan;
      const rowH = unitH;
      const rowY = i => padT + ((i - yMin) / ySpan) * plotH;

      const mapLeftX = iter => leftX0 + ((iter - this.xMin) / (this.xMax - this.xMin)) * leftW;
      const mapRightX = pct => rightX0 + (pct / 100) * rightW;

      const { active } = this.getActiveEvent(this.curIter);

      // Panel headings (generous vertical gap above playhead pill)
      ctx.fillStyle = "#111827";
      ctx.font = "700 12px Inter, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("(a) Alternating Group Exploration & Rollback Ribbons", leftX0, 16);
      ctx.fillText("(b) Live Range Reach (%)", rightX0, 16);

      // Vertical grid lines Panel (a): 10k..60k
      [10000, 20000, 30000, 40000, 50000, 60000].forEach(it => {
        const gx = mapLeftX(it);
        ctx.strokeStyle = "#eef2f7";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(gx, padT - 4);
        ctx.lineTo(gx, padT + plotH + 4);
        ctx.stroke();

        ctx.fillStyle = "#64748b";
        ctx.font = "500 10.5px JetBrains Mono, monospace";
        ctx.textAlign = "center";
        ctx.fillText(`${it / 1000}k`, gx, padT + plotH + 18);
      });

      // Vertical grid lines Panel (b): 0, 50, 100
      [0, 50, 100].forEach(pct => {
        const gx = mapRightX(pct);
        ctx.strokeStyle = "#eef2f7";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(gx, padT - 4);
        ctx.lineTo(gx, padT + plotH + 4);
        ctx.stroke();

        ctx.fillStyle = "#64748b";
        ctx.font = "500 10.5px JetBrains Mono, monospace";
        ctx.textAlign = "center";
        ctx.fillText(`${pct}`, gx, padT + plotH + 18);
      });

      // Axis titles
      ctx.fillStyle = "#475569";
      ctx.font = "600 11px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("PPO iterations", leftX0 + leftW / 2, H - 6);
      ctx.fillText("Range reach (%)", rightX0 + rightW / 2, H - 6);

      const sampleX = this.data.sampleX;
      const playX = mapLeftX(this.curIter);

      // Draw each of the 7 ribbons!
      groups.forEach((g, gi) => {
        const cy = rowY(gi);
        const isActiveGroup = active && active.group === g.name;
        const isDimmed = this.focusGroup && this.focusGroup !== g.name;
        const alpha = isDimmed ? 0.22 : 1.0;

        // Subtle row highlight when this group is actively exploring!
        if (isActiveGroup && !isDimmed) {
          ctx.fillStyle = "rgba(21, 70, 110, 0.055)";
          ctx.fillRect(leftX0, cy - rowH * 0.48, leftW, rowH * 0.96);
        }

        // Group label on far left
        ctx.fillStyle = isDimmed ? "#94a3b8" : (isActiveGroup ? "#15466e" : "#1e293b");
        ctx.font = isActiveGroup ? "700 11.5px Inter, sans-serif" : "600 11px Inter, sans-serif";
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(g.name, leftX0 - 10, cy);

        // Ghost future silhouette (exact 1:1 half_band = width / 2.0 * unitH)
        ctx.save();
        ctx.globalAlpha = isDimmed ? 0.05 : 0.11;
        ctx.beginPath();
        for (let k = 0; k < sampleX.length; k++) {
          const px = mapLeftX(sampleX[k]);
          const hw = (g.widths[k] * 0.5) * unitH;
          k === 0 ? ctx.moveTo(px, cy - hw) : ctx.lineTo(px, cy - hw);
        }
        for (let k = sampleX.length - 1; k >= 0; k--) {
          const px = mapLeftX(sampleX[k]);
          const hw = (g.widths[k] * 0.5) * unitH;
          ctx.lineTo(px, cy + hw);
        }
        ctx.closePath();
        ctx.fillStyle = g.color;
        ctx.fill();
        ctx.restore();

        // Revealed ribbon up to curIter (exact 1:1 paper ribbon widths!)
        ctx.save();
        ctx.globalAlpha = alpha;
        const pts = [];
        for (let k = 0; k < sampleX.length; k++) {
          if (sampleX[k] <= this.curIter) {
            pts.push({ x: mapLeftX(sampleX[k]), hw: (g.widths[k] * 0.5) * unitH });
          } else {
            // Interpolate exact endpoint at curIter
            if (k > 0) {
              const t0 = sampleX[k - 1], t1 = sampleX[k];
              const frac = (this.curIter - t0) / Math.max(1e-6, t1 - t0);
              const wInterp = g.widths[k - 1] + frac * (g.widths[k] - g.widths[k - 1]);
              pts.push({ x: playX, hw: (wInterp * 0.5) * unitH });
            }
            break;
          }
        }
        if (pts.length >= 2) {
          ctx.beginPath();
          pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, cy - p.hw) : ctx.lineTo(p.x, cy - p.hw));
          for (let idx = pts.length - 1; idx >= 0; idx--) {
            ctx.lineTo(pts[idx].x, cy + pts[idx].hw);
          }
          ctx.closePath();
          ctx.fillStyle = g.color;
          ctx.fill();
          ctx.strokeStyle = isActiveGroup ? "#111827" : "rgba(15,23,42,0.42)";
          ctx.lineWidth = isActiveGroup ? 1.5 : 0.85;
          ctx.stroke();

          // Live pulsing probe tip on the currently exploring group!
          if (isActiveGroup) {
            const tip = pts[pts.length - 1];
            const pulse = 0.5 + 0.5 * Math.sin(this.tick * 0.22);
            ctx.strokeStyle = "#c4841d";
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(tip.x, cy - tip.hw - 3 - pulse * 2);
            ctx.lineTo(tip.x, cy + tip.hw + 3 + pulse * 2);
            ctx.stroke();
          }
        }

        // Draw revealed ★ (Accepted) and ✕ (Failed/Retracted) markers for this group!
        const evs = this.groupEvents[g.name] || [];
        let acceptedSoFar = 0;
        const totalAccepted = Math.max(1, evs.filter(e => e.success).length);

        evs.forEach(ev => {
          if (ev.iter > this.curIter) return;
          if (ev.success) acceptedSoFar += 1;

          const mx = mapLeftX(ev.iter);
          const age = this.curIter - ev.iter;
          const popScale = age < 700 ? 1 + 0.35 * Math.sin((1 - age / 700) * Math.PI) : 1;

          if (ev.success) {
            if (age < 900) {
              ctx.beginPath();
              ctx.arc(mx, cy, 6 + (age / 900) * 10, 0, Math.PI * 2);
              ctx.strokeStyle = `rgba(45, 134, 89, ${Math.max(0, 0.7 * (1 - age / 900))})`;
              ctx.lineWidth = 1.6;
              ctx.stroke();
            }
            this.drawStar(ctx, mx, cy, 6.2 * popScale, "#2d8659", "#ffffff");
          } else if (ev.failure) {
            const s = 4.6 * popScale;
            if (age < 900) {
              ctx.beginPath();
              ctx.arc(mx, cy, 5 + (age / 900) * 10, 0, Math.PI * 2);
              ctx.strokeStyle = `rgba(184, 59, 53, ${Math.max(0, 0.7 * (1 - age / 900))})`;
              ctx.lineWidth = 1.6;
              ctx.stroke();
            }
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 3.6;
            ctx.beginPath();
            ctx.moveTo(mx - s, cy - s); ctx.lineTo(mx + s, cy + s);
            ctx.moveTo(mx + s, cy - s); ctx.lineTo(mx - s, cy + s);
            ctx.stroke();

            ctx.strokeStyle = "#b83b35";
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(mx - s, cy - s); ctx.lineTo(mx + s, cy + s);
            ctx.moveTo(mx + s, cy - s); ctx.lineTo(mx - s, cy + s);
            ctx.stroke();
          }
        });

        // ===== Synchronized Panel (b): Live Range Reach (%) =====
        const liveReach = g.baseReach + (acceptedSoFar / totalAccepted) * (g.transReach - g.baseReach);
        const rxBase = mapRightX(g.baseReach);
        const rxMlp = mapRightX(g.mlpReach);
        const rxLive = mapRightX(liveReach);

        // Track guideline
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(rightX0, cy);
        ctx.lineTo(rightX0 + rightW, cy);
        ctx.stroke();

        // Active emerald span from Base -> live Transformer reach
        ctx.strokeStyle = "#2d8659";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(rxBase, cy);
        ctx.lineTo(rxLive, cy);
        ctx.stroke();

        // Base square
        ctx.fillStyle = "#cbd5e1";
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 1.2;
        ctx.fillRect(rxBase - 3.5, cy - 3.5, 7, 7);
        ctx.strokeRect(rxBase - 3.5, cy - 3.5, 7, 7);

        // MLP reference dot
        ctx.beginPath();
        ctx.arc(rxMlp, cy, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = "#64748b";
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Live Transformer dot
        ctx.beginPath();
        ctx.arc(rxLive, cy, isActiveGroup ? 6.2 : 5.2, 0, Math.PI * 2);
        ctx.fillStyle = "#15466e";
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Right-margin delta (Trans - MLP, exact rounded integers matching paper Fig. 3b)
        const dVal = g.deltaPp;
        ctx.fillStyle = dVal > 0 ? "#2d8659" : "#64748b";
        ctx.font = "700 11px JetBrains Mono, monospace";
        ctx.textAlign = "left";
        ctx.fillText(`${dVal > 0 ? "+" : ""}${dVal}`, rightX0 + rightW + 10, cy);

        ctx.restore();
      });

      // Vertical playhead scrubber line on Panel (a)
      ctx.strokeStyle = "#15466e";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(playX, padT - 6);
      ctx.lineTo(playX, padT + plotH + 4);
      ctx.stroke();
      ctx.setLineDash([]);

      // Playhead pill at top
      ctx.fillStyle = "#15466e";
      const pillW = 46;
      const pxClamped = Math.max(leftX0 + pillW / 2, Math.min(leftX0 + leftW - pillW / 2, playX));
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(pxClamped - pillW / 2, padT - 19, pillW, 15, 4) : ctx.rect(pxClamped - pillW / 2, padT - 19, pillW, 15);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 9.5px JetBrains Mono, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${(this.curIter / 1000).toFixed(1)}k`, pxClamped, padT - 11.5);

      // Axes baselines
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(leftX0, padT - 4); ctx.lineTo(leftX0, padT + plotH + 4); ctx.lineTo(leftX0 + leftW, padT + plotH + 4);
      ctx.moveTo(rightX0, padT - 4); ctx.lineTo(rightX0, padT + plotH + 4); ctx.lineTo(rightX0 + rightW, padT + plotH + 4);
      ctx.stroke();

      ctx.restore();
    }

    loop() {
      this.tick += 1;
      if (this.playing) {
        this.curIter += 115 * this.speed;
        if (this.curIter > this.xMax + 3500) {
          this.curIter = this.xMin;
        }
        if (this.tick % 4 === 0) this.updateStatusUI();
      }
      this.draw();
      requestAnimationFrame(() => this.loop());
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    window._animFig2 = new AnimatedFig2();
    window._animFig3 = new AnimatedFig3();
  });
})();
