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
      // Coordinate system scaled cleanly from build_readable_architecture.py (5.5 x 2.88 in -> 990 x 518 px, 1 in = 180 px)
      this.wrap.innerHTML = `
        <svg id="fig2AnimSvg" viewBox="0 0 990 526" role="img" aria-label="Interactive animated Figure 2: HORIZON architecture and checkpointed loop" style="width:100%;height:auto;display:block;">
          <defs>
            <marker id="arr-ink" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#353230"/>
            </marker>
            <marker id="arr-coral" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#D7655D"/>
            </marker>
            <marker id="arr-blue" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#376A85"/>
            </marker>
            <marker id="arr-teal" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#4B928A"/>
            </marker>
            <marker id="arr-green" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#579658"/>
            </marker>
            <marker id="arr-red" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#C35750"/>
            </marker>
            <clipPath id="clip-bodies">
              <rect x="14" y="76" width="170" height="106" rx="7"/>
            </clipPath>
          </defs>

          <!-- Outer dashed closed-loop enclosure -->
          <rect class="f2-stage" data-s="6" x="196" y="6" width="788" height="512" rx="14" fill="none" stroke="#C5B29A" stroke-width="1.4" stroke-dasharray="6 5"/>
          <text class="f2-stage" data-s="6" x="212" y="21" font-family="Inter, sans-serif" font-size="10.5" font-style="italic" fill="#645D57">Verdict feeds next-range decision; completed search → zero-shot hardware evaluation</text>

          <!-- ==================== STAGE 1: PROCEDURAL BODIES ==================== -->
          <g class="f2-stage" data-s="1">
            <rect x="6" y="45" width="186" height="184" rx="12" fill="#FBF0EE" stroke="#D7655D" stroke-width="1.4"/>
            <rect x="10" y="14" width="178" height="46" rx="10" fill="#8A8A8A"/>
            <text x="99" y="42" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-style="italic" font-weight="700" fill="#FFFFFF">Procedural Bodies</text>
            <image href="assets/figures/procedural_bodies.jpg" x="14" y="76" width="170" height="106" preserveAspectRatio="xMidYMid slice" clip-path="url(#clip-bodies)"/>
            <rect x="14" y="76" width="170" height="106" rx="7" fill="none" stroke="#D7655D" stroke-width="0.9" opacity="0.5"/>
            <text x="99" y="207" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.5" font-weight="700" fill="#353230">Random morphology</text>
          </g>

          <!-- ==================== STAGE 2: SELECT DOMAIN GROUP ==================== -->
          <g class="f2-stage" data-s="2">
            <path d="M 99 229 L 99 249" stroke="#D7655D" stroke-width="2" marker-end="url(#arr-coral)" class="f2-flow"/>
            <rect x="6" y="274" width="186" height="236" rx="12" fill="#FBF0EE" stroke="#D7655D" stroke-width="1.4"/>
            <rect x="10" y="250" width="178" height="48" rx="10" fill="#D7655D"/>
            <text x="99" y="279" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-style="italic" font-weight="700" fill="#FFFFFF">Select group gₖ</text>
            <text x="99" y="322" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.8" fill="#353230">One group per phase</text>

            <!-- 7 Group Pills (exact layout from build_readable_architecture.py) -->
            <g class="f2-group-pill active-group">
              <rect x="20" y="346" width="34" height="34" rx="7" fill="#D7655D" stroke="#B84B43" stroke-width="1.4"/>
              <text x="37" y="368" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.5" font-weight="700" fill="#FFFFFF">A</text>
            </g>
            <rect x="60" y="346" width="34" height="34" rx="7" fill="#F7F5F4" stroke="#ADA4A0" stroke-width="1.2" stroke-dasharray="3 2"/>
            <text x="77" y="368" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" fill="#625B58">M</text>

            <rect x="100" y="346" width="34" height="34" rx="7" fill="#F7F5F4" stroke="#ADA4A0" stroke-width="1.2" stroke-dasharray="3 2"/>
            <text x="117" y="368" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" fill="#625B58">D</text>

            <rect x="140" y="346" width="34" height="34" rx="7" fill="#F7F5F4" stroke="#ADA4A0" stroke-width="1.2" stroke-dasharray="3 2"/>
            <text x="157" y="368" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" fill="#625B58">C</text>

            <rect x="26" y="392" width="34" height="34" rx="7" fill="#F7F5F4" stroke="#ADA4A0" stroke-width="1.2" stroke-dasharray="3 2"/>
            <text x="43" y="414" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" fill="#625B58">I</text>

            <rect x="66" y="392" width="54" height="34" rx="7" fill="#F7F5F4" stroke="#ADA4A0" stroke-width="1.2" stroke-dasharray="3 2"/>
            <text x="93" y="414" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" fill="#625B58">COM</text>

            <rect x="126" y="392" width="46" height="34" rx="7" fill="#F7F5F4" stroke="#ADA4A0" stroke-width="1.2" stroke-dasharray="3 2"/>
            <text x="149" y="414" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" fill="#625B58">Init</text>

            <text x="99" y="458" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" fill="#625B58">Others use accepted</text>
            <text x="99" y="474" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" fill="#625B58">ranges</text>

            <!-- Connector into Frontier Expansion -->
            <path d="M 192 363 L 207 363" stroke="#D7655D" stroke-width="2" marker-end="url(#arr-coral)" class="f2-flow"/>
          </g>

          <!-- ==================== STAGE 3: FRONTIER EXPANSION ==================== -->
          <g class="f2-stage" data-s="3">
            <rect x="208" y="45" width="230" height="398" rx="12" fill="#FBF0EE" stroke="#D7655D" stroke-width="1.4"/>
            <rect x="216" y="26" width="214" height="44" rx="10" fill="#D7655D"/>
            <text x="323" y="53" text-anchor="middle" font-family="Georgia, serif" font-size="14.5" font-style="italic" font-weight="700" fill="#FFFFFF">Frontier expansion</text>

            <!-- PASS -> GROW Card -->
            <g id="f2GrowBox" class="f2-branch-box">
              <rect x="218" y="96" width="210" height="128" rx="9" fill="#E5F1E0" stroke="#6AA45E" stroke-width="1.5"/>
              <text x="323" y="123" text-anchor="middle" font-family="Inter, sans-serif" font-size="13.5" font-weight="700" fill="#2F5E2B">✓ pass → grow</text>
              <text x="323" y="160" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-style="italic" fill="#1F2937">f<tspan dy="3" font-size="9.5" font-style="normal">cand</tspan><tspan dy="-3"> = Γ(f</tspan><tspan dy="-4" font-size="9">★</tspan><tspan dy="7" dx="-6" font-size="9">k</tspan><tspan dy="-3">, b; ρ</tspan><tspan dy="3" font-size="9" font-style="normal">grow</tspan><tspan dy="-3">)</tspan></text>
              <text x="323" y="198" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" fill="#374151">Expand [lower, upper] outward</text>
            </g>

            <!-- FAIL -> ALPHA-RETRY Card -->
            <g id="f2RetryBox" class="f2-branch-box">
              <rect x="218" y="242" width="210" height="176" rx="9" fill="#F5DCD7" stroke="#C35750" stroke-width="1.5"/>
              <text x="323" y="268" text-anchor="middle" font-family="Inter, sans-serif" font-size="13.5" font-weight="700" fill="#943A36">× fail → α-retry</text>
              <text x="323" y="302" text-anchor="middle" font-family="Georgia, serif" font-size="13.2" font-style="italic" fill="#1F2937">f<tspan dy="3" font-size="9.5" font-style="normal">cand</tspan><tspan dy="-3"> = f</tspan><tspan dy="-4" font-size="9">★</tspan><tspan dy="7" dx="-6" font-size="9">k</tspan><tspan dy="-3"> + α(f</tspan><tspan dy="-4" font-size="9">−</tspan><tspan dy="7" dx="-6" font-size="9">k</tspan><tspan dy="-3"> − f</tspan><tspan dy="-4" font-size="9">★</tspan><tspan dy="7" dx="-6" font-size="9">k</tspan><tspan dy="-3">)</tspan></text>

              <!-- Exact bracket segment from paper Fig 2 -->
              <line x1="238" y1="360" x2="408" y2="360" stroke="#A34942" stroke-width="2"/>
              <line x1="242" y1="351" x2="242" y2="369" stroke="#A34942" stroke-width="2"/>
              <line x1="342" y1="351" x2="342" y2="369" stroke="#A34942" stroke-width="2.2"/>
              <line x1="404" y1="351" x2="404" y2="369" stroke="#A34942" stroke-width="2"/>
              <circle cx="342" cy="360" r="4.5" fill="#C35750"/>
              <text x="242" y="392" text-anchor="middle" font-family="Georgia, serif" font-size="12.5" font-style="italic" fill="#353230">f<tspan dy="-4" font-size="9">−</tspan><tspan dy="7" dx="-5" font-size="9">k</tspan></text>
              <text x="342" y="392" text-anchor="middle" font-family="Georgia, serif" font-size="12.5" font-style="italic" fill="#943A36" font-weight="700">f<tspan dy="3" font-size="9" font-style="normal">cand</tspan></text>
              <text x="404" y="392" text-anchor="middle" font-family="Georgia, serif" font-size="12.5" font-style="italic" fill="#353230">f<tspan dy="-4" font-size="9">★</tspan><tspan dy="7" dx="-5" font-size="9">k</tspan></text>
            </g>

            <!-- Arrow to Rollout -->
            <path d="M 438 232 L 453 232" stroke="#D7655D" stroke-width="2" marker-end="url(#arr-coral)" class="f2-flow"/>
          </g>

          <!-- ==================== STAGE 4: ROLLOUT (DECODER-ONLY TRANSFORMER) ==================== -->
          <g class="f2-stage" data-s="4">
            <rect x="454" y="45" width="260" height="398" rx="12" fill="#FBF0EE" stroke="#D7655D" stroke-width="1.4"/>
            <rect x="462" y="26" width="244" height="44" rx="10" fill="#D7655D"/>
            <text x="584" y="53" text-anchor="middle" font-family="Georgia, serif" font-size="14.5" font-style="italic" font-weight="700" fill="#FFFFFF">Rollout</text>

            <text x="584" y="88" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.5" font-weight="700" fill="#353230">Decoder-only Transformer</text>

            <!-- Current Input -->
            <rect x="472" y="102" width="196" height="30" rx="6" fill="#FCE7D9" stroke="#D7655D" stroke-width="1.1"/>
            <text x="570" y="121" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.2" font-weight="700" fill="#353230">oₜ, cₜ, aₜ₋₁</text>
            <path d="M 570 132 L 570 144" stroke="#353230" stroke-width="1.4" marker-end="url(#arr-ink)"/>

            <!-- Input projection -->
            <rect x="484" y="146" width="172" height="27" rx="6" fill="#FFFAF8" stroke="#D7655D" stroke-width="1.1"/>
            <text x="570" y="164" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" fill="#353230">Input projection</text>
            <path d="M 570 173 L 570 198" stroke="#353230" stroke-width="1.4" marker-end="url(#arr-ink)"/>

            <!-- x2 Decoder Layers Container -->
            <rect x="464" y="186" width="240" height="162" rx="9" fill="#FFFDFC" stroke="#CF9B94" stroke-width="1.3" stroke-dasharray="5 3"/>
            <text x="688" y="203" text-anchor="end" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#353230">× 2</text>

            <!-- Q K V -->
            <rect x="506" y="201" width="110" height="30" rx="6" fill="#FCE7D9" stroke="#D7655D" stroke-width="1.1"/>
            <text x="561" y="220" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-weight="700" fill="#353230">Qₜ  Kₜ  Vₜ</text>

            <!-- KV Cache 32 steps -->
            <rect x="628" y="218" width="70" height="54" rx="7" fill="#EAF3F8" stroke="#376A85" stroke-width="1.4"/>
            <text x="663" y="241" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" font-weight="700" fill="#376A85">KV cache</text>
            <text x="663" y="257" text-anchor="middle" font-family="Inter, sans-serif" font-size="10.5" font-weight="600" fill="#376A85">32 steps</text>

            <!-- Animated K,V Write (dashed blue) & Past Read (solid blue) -->
            <path d="M 616 226 L 626 226" stroke="#376A85" stroke-width="1.6" stroke-dasharray="3 2" marker-end="url(#arr-blue)" class="f2-kv-flow"/>
            <text x="630" y="211" text-anchor="middle" font-family="Inter, sans-serif" font-size="10" font-weight="600" fill="#376A85">write K,V</text>

            <path d="M 663 272 L 663 283 L 624 283" fill="none" stroke="#376A85" stroke-width="1.6" marker-end="url(#arr-blue)" class="f2-kv-flow"/>
            <text x="664" y="298" text-anchor="middle" font-family="Inter, sans-serif" font-size="10" font-weight="600" fill="#376A85">past</text>

            <!-- RoPE -> Causal Attn -->
            <path d="M 561 231 L 561 251" stroke="#353230" stroke-width="1.4" marker-end="url(#arr-ink)"/>
            <rect x="472" y="254" width="148" height="46" rx="6" fill="#FFFAF8" stroke="#D7655D" stroke-width="1.1"/>
            <text x="546" y="274" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" fill="#353230">RoPE → causal attn</text>
            <text x="546" y="290" text-anchor="middle" font-family="Inter, sans-serif" font-size="10.8" fill="#645D57">Add &amp; LayerNorm</text>

            <!-- FFN -->
            <path d="M 546 300 L 546 312" stroke="#353230" stroke-width="1.4" marker-end="url(#arr-ink)"/>
            <rect x="472" y="314" width="148" height="27" rx="6" fill="#FFFAF8" stroke="#D7655D" stroke-width="1.1"/>
            <text x="546" y="332" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.2" fill="#353230">FFN · Add &amp; LN</text>

            <!-- Output head -->
            <path d="M 570 348 L 570 364" stroke="#353230" stroke-width="1.4" marker-end="url(#arr-ink)"/>
            <rect x="468" y="366" width="232" height="31" rx="7" fill="#FCE7D9" stroke="#C58B47" stroke-width="1.2"/>
            <text x="584" y="386" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.8" font-weight="700" fill="#8C4E12">LN → LN → Linear → μₜ</text>

            <path d="M 584 397 L 584 410" stroke="#353230" stroke-width="1.4" marker-end="url(#arr-ink)"/>
            <text x="584" y="427" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-weight="700" fill="#353230">PPO rollout: sample aₜ</text>

            <!-- Arrow to Evaluation -->
            <path d="M 714 232 L 729 232" stroke="#D7655D" stroke-width="2" marker-end="url(#arr-coral)" class="f2-flow"/>
          </g>

          <!-- ==================== STAGE 5: EVALUATOR PHASE (L_k AND C_k) ==================== -->
          <g class="f2-stage" data-s="5">
            <rect x="730" y="45" width="246" height="398" rx="12" fill="#FBF0EE" stroke="#D7655D" stroke-width="1.4"/>
            <rect x="738" y="26" width="230" height="44" rx="10" fill="#D7655D"/>
            <text x="853" y="53" text-anchor="middle" font-family="Georgia, serif" font-size="14.5" font-style="italic" font-weight="700" fill="#FFFFFF">Evaluation</text>

            <!-- L_k Window Feasibility -->
            <rect x="742" y="88" width="222" height="114" rx="9" fill="#EFF4F8" stroke="#8EADC2" stroke-width="1.4"/>
            <text x="853" y="112" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.5" font-weight="700" fill="#376A85">Lₖ : window feasibility</text>
            <text x="853" y="132" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.2" fill="#376A85">Recent 500 iterations</text>
            <text x="802" y="170" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-style="italic" fill="#1F2937">e<tspan dy="3" font-size="9.5">k</tspan><tspan dy="-3"> ≤ η</tspan><tspan dy="3" font-size="9.5">e</tspan></text>
            <text x="904" y="170" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-style="italic" fill="#1F2937">ℓ<tspan dy="3" font-size="9.5">k</tspan><tspan dy="-3"> ≥ η</tspan><tspan dy="3" font-size="9.5">ℓ</tspan></text>
            <text x="853" y="191" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" fill="#526B7F">(ηₑ = 0.50, ηₗ = 0.85)</text>

            <!-- C_k One-Rollout Retention -->
            <rect x="742" y="216" width="222" height="132" rx="9" fill="#EFF4F8" stroke="#8EADC2" stroke-width="1.4"/>
            <text x="853" y="240" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.5" font-weight="700" fill="#376A85">Cₖ : one-rollout retention</text>
            <text x="853" y="259" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.2" fill="#376A85">vs. last accepted checkpoint</text>
            <text x="853" y="291" text-anchor="middle" font-family="Georgia, serif" font-size="13" font-style="italic" fill="#1F2937">e<tspan dy="3" font-size="9">k|★</tspan><tspan dy="-3"> ≤ (1 + δ</tspan><tspan dy="3" font-size="9">e</tspan><tspan dy="-3">) e</tspan><tspan dy="-4" font-size="9">★</tspan></text>
            <text x="853" y="317" text-anchor="middle" font-family="Georgia, serif" font-size="13" font-style="italic" fill="#1F2937">R<tspan dy="3" font-size="9">k|★</tspan><tspan dy="-3"> ≥ R</tspan><tspan dy="-4" font-size="9">★</tspan><tspan dy="4"> − δ</tspan><tspan dy="3" font-size="9">R</tspan><tspan dy="-3">|R</tspan><tspan dy="-4" font-size="9">★</tspan><tspan dy="4">|</tspan></text>
            <text x="853" y="338" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" fill="#526B7F">(δ<tspan dy="2" font-size="8">e</tspan><tspan dy="-2"> = δ</tspan><tspan dy="2" font-size="8">R</tspan><tspan dy="-2"> = 5%)</tspan></text>

            <!-- Joint Gate Formula -->
            <text x="853" y="380" text-anchor="middle" font-family="Georgia, serif" font-size="15.5" font-style="italic" font-weight="700" fill="#111827">S<tspan dy="3" font-size="10">k</tspan><tspan dy="-3"> = L</tspan><tspan dy="3" font-size="10">k</tspan><tspan dy="-3"> · C</tspan><tspan dy="3" font-size="10">k</tspan></text>

            <!-- Pass / Fail Result Badges -->
            <g id="f2PassPill">
              <rect x="744" y="396" width="102" height="34" rx="7" fill="#E5F1E0" stroke="#6AA45E" stroke-width="1.6"/>
              <text x="795" y="418" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.5" font-weight="700" fill="#2F5E2B">Pass: Sₖ = 1</text>
            </g>
            <g id="f2FailPill">
              <rect x="860" y="396" width="102" height="34" rx="7" fill="#F5DCD7" stroke="#C35750" stroke-width="1.6"/>
              <text x="911" y="418" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.5" font-weight="700" fill="#943A36">Fail: Sₖ = 0</text>
            </g>
          </g>

          <!-- ==================== STAGE 6: CHECKPOINT + SAVE / RESTORE LOOP ==================== -->
          <g class="f2-stage" data-s="6">
            <!-- Pass/Fail Feedback Route -->
            <path d="M 730 382 L 722 382 L 722 462 L 364 462 L 364 445" fill="none" stroke="#4B928A" stroke-width="2.1" marker-end="url(#arr-teal)" class="f2-flow"/>
            <text x="548" y="456" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="600" fill="#2E6F68">Pass / fail flag → next boundary decision</text>

            <!-- Accepted Checkpoint Golden Bar -->
            <rect x="208" y="476" width="768" height="34" rx="8" fill="#FFF4D9" stroke="#C5A34C" stroke-width="1.5"/>
            <text x="592" y="498" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.2" font-weight="700" fill="#78581D">Accepted Checkpoint: Actor, Critic, Optimizer, LR, Normalizers &amp; Accepted Ranges  (retain failed boundaries f⁻ for retry)</text>

            <!-- Save Arrow (highlighted on PASS branch) -->
            <g id="f2SaveFlow">
              <path d="M 795 443 L 795 474" stroke="#579658" stroke-width="2.5" marker-end="url(#arr-green)" class="f2-flow"/>
              <text x="807" y="463" font-family="Inter, sans-serif" font-size="12" font-weight="700" fill="#2F5E2B">Save</text>
            </g>

            <!-- Restore Arrow (highlighted on FAIL branch) -->
            <g id="f2RestoreFlow">
              <path d="M 294 476 L 294 445" stroke="#C35750" stroke-width="2.5" marker-end="url(#arr-red)" class="f2-flow"/>
              <text x="282" y="464" text-anchor="end" font-family="Inter, sans-serif" font-size="12" font-weight="700" fill="#943A36">Restore</text>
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
