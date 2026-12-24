# 13 — Clinical Limitations & Research Ethics

## 1. Research Use Only (RUO) Notice

> [!WARNING]
> This software is an **investigational research and engineering demonstrator**. It is **not** a cleared medical device (such as an FDA 510(k) or CE-IVD cleared software) and is **not intended for direct clinical diagnostic use, embryo selection, or transfer decision-making**.

---

## 2. Explicit Clinical Boundaries

The Nantes DINOv3 model is deliberately scoped to morphological and morphokinetic pattern analysis. The following tasks are **explicitly outside the model's capabilities**:

1. **No Complete Gardner Grade Synthesis**:
   The model predicts **Inner Cell Mass (ICM)** and **Trophectoderm (TE)** grades independently. It does **not** map them into a synthetic complete Gardner grade (e.g., 4AA or 3BB), nor does it predict expansion stages 1–6.
2. **No Pregnancy or Implantation Prediction**:
   The model does **not** output probability of clinical pregnancy, ongoing pregnancy, or live birth.
3. **No Genetic or Euploidy Prediction**:
   The model does **not** assess chromosomal status, aneuploidy, mosaicism, or replace pre-implantation genetic testing (PGT-A).
4. **No Embryo Discard Recommendations**:
   The software must never be used to automate embryo discard, selection, or prioritization without human embryologist oversight.

---

## 3. Class Imbalance & Diagnostic Scarcity

Clinical laboratories generally culture embryos under standardized conditions where high-quality embryos (Grades A and B) represent the vast majority of retained time-lapse sequences. Grade C embryos are naturally scarce in trained datasets:
- **ICM Grade C Support**: In the held-out test cohort of 22 embryos, 0 Grade C embryos were present in the valid annotated set. Consequently, Grade C predictions must be interpreted cautiously.
- **Missing Annotations**: Many clinical time-lapse sequences lack intermediate ICM/TE annotations because embryos were frozen or transferred at differing developmental hours. The model loss function handles missing labels via ignore indices (`-100`) to prevent learning spurious artifacts.

---

## 4. Algorithmic Transparency

To maintain transparency:
- Every prediction is accompanied by a confidence percentage.
- The arithmetic mean of ICM and TE confidence is labeled clearly as an attribution score, not a holistic viability metric.
- Sequence-conditioned Grad-CAM overlays allow direct visual inspection of which spatial cellular features influenced the grade.
