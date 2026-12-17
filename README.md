# HORIZON: Recoverable Physical-Domain Expansion for Policy Generalization

Interactive academic project page for **HORIZON** ([arXiv:2606.05143](https://arxiv.org/abs/2606.05143)).

- **Authors:** Chenhao Bai¹, Liqin Lu², Kaijun Wang¹, Hui Chen¹, Jin-Chuan Shi¹, Yuyang Liu¹, Hao Chen¹\*, Chunhua Shen¹\*
- **Affiliations:** ¹Zhejiang University, State Key Lab of CAD & CG; ²Zhejiang University of Technology

## Contents

- `index.html`, `styles.css`, `app.js` — Main static site (zero build step; directly deployable to GitHub Pages).
- `data.js`, `fig3_data.js` — Quantitative datasets audited against the manuscript and appendix.
- `sim_engine.js`, `animations.js`, `charts.js` — Interactive 7-group domain-capability explorer, live HORIZON recoverability & rollback simulator, step-by-step animated Figure 2, real-data animated Figure 3 ribbon explorer, pairwise interaction network, and multi-metric benchmark Pareto plots.
- `assets/` — Extracted manuscript figures, university emblems, and 1080p silent experimental video.

## Local Preview & Publishing

- **Local preview (with HTTP Range support for video chapter seeking):**
  ```bash
  npx --yes serve -l 8765 .
  ```
- **Publish to GitHub Pages when ready:**
  1. Switch the repository visibility from **Private** to **Public** under **Settings → General → Danger Zone**.
  2. Under **Settings → Pages**, set **Source** to **GitHub Actions**.
  3. Trigger **Actions → Deploy HORIZON Project Page to GitHub Pages → Run workflow** (or push to `main`); the site will go live at `https://bhchb.github.io/horizon/`.
