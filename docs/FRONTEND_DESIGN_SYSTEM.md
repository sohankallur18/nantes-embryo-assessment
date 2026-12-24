# Embryo Vision — Frontend Medical Design System

## 1. Design System Philosophy & Identity
**Embryo Vision** is engineered as a clean, clinical medical assessment dashboard. The interface emphasizes legibility, contrast, and high data density without visual clutter.

* **Product Display Name**: `Embryo Vision`
* **Visual Tone**: Modern scientific laboratory interface (white, soft medical slate, subtle coral accents, and trust medical-blue).
* **Removed Elements**: All occurrences of "Research Use Only" and user-facing Settings/Config tabs have been eliminated.

---

## 2. Color Palette Specification

| Token Name | Hex Code | Tailwind Class | Semantic Usage |
| :--- | :--- | :--- | :--- |
| **Canvas Background** | `#F7FAFD` | `bg-[#F7FAFD]` | Clean clinical page background |
| **Card Surface** | `#FFFFFF` | `bg-white` | Elevated content surfaces with subtle borders |
| **Card Border** | `#E4EBF2` | `border-[#E4EBF2]` | Crisp separator lines and grid borders |
| **Text Primary** | `#243348` | `text-[#243348]` | Headings, KPI metrics, bold clinical labels |
| **Text Muted** | `#697A90` | `text-[#697A90]` | Subheadings, descriptors, table secondary data |
| **Medical Blue** | `#397FC5` | `text-[#397FC5]` | Primary brand accent, ICM highlights, active tabs |
| **Medical Coral** | `#F07870` | `text-[#F07870]` | Trophectoderm (TE) highlights, attention badges |
| **Clinical Green** | `#20A77A` | `text-[#20A77A]` | High confidence badges, successful completions |
| **Caution Amber** | `#F59E0B` | `text-[#F59E0B]` | Intermediate grades (Grade B), warning notices |

---

## 3. Sidebar Navigation Structure
The left sidebar contains **exactly 6 items**:

1. **Overview** (`/`) — High-level dashboard, MongoDB KPIs, recent analysis registry.
2. **New Analysis** (`/analysis/new`) — Single-ZIP drag-and-drop uploader with sample loader.
3. **Analysis History** (`/history`) — Full searchable tabular archive of historical evaluations.
4. **Model Performance** (`/model-performance`) — 25 Max Epochs badge, loss & macro-F1 curves, confusion matrices.
5. **Explainability** (`/explainability`) — Held-out cohort Grad-CAM visualizer.
6. **System Status** (`/system-status`) — Hardware acceleration diagnostic, GPU status, MongoDB connectivity.

---

## 4. Key UI Components

### 4.1 Card Component (`Card.tsx`)
* Surface: Pure white `#FFFFFF` with `border border-[#E4EBF2] shadow-sm rounded-2xl`.
* Variants: `default`, `medical` (blue header accent), `coral` (soft coral accent).

### 4.2 Badge Component (`Badge.tsx`)
* Form factors: Rounded pills with border, uppercase text, font size 10–12px.
* Color themes: `emerald` (Grade A / Success), `blue` (Medical primary), `amber` (Grade B), `coral` (Grade C / Warning).

### 4.3 Results Dashboard Layout (`ResultsPage.tsx`)
Organized into three clean tabs:
1. **Assessment Overview**:
   * Dual ICM and TE grade cards with percentage confidence bars.
   * 16-Event Milestone timeline bar chart.
   * Qualified clinical interpretation statement.
2. **Timeline Heatmap**:
   * Interactive frame-level heatmap across 64 frames.
   * Top-6 developmental event line trajectories.
3. **Explainability & Attribution**:
   * Sequence-conditioned DINOv3 Grad-CAM patch overlays.
   * Temporal occlusion attention weights plot.
