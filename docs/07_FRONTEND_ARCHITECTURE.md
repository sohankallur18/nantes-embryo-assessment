# 07 — Frontend Architecture & UI Design System

## 1. Technological Stack

The frontend application is built as a Single Page Application (SPA) using:
- **Core Framework**: React 18.2 with TypeScript 5.2.
- **Build System**: Vite 5.1 with `@vitejs/plugin-react`.
- **Routing**: React Router DOM v6.
- **Data Fetching & Cache**: TanStack React Query v5.
- **Styling**: Tailwind CSS 3.4 with custom MedAI dark palette extensions.
- **Icons**: Lucide React.
- **Charts**: Recharts 2.12.

---

## 2. MedAI Dark Palette Specification

The visual interface is styled to minimize eye strain in clinical or laboratory environments while providing high contrast for scientific visualization:

| Token | Hex Value | Role |
| :--- | :--- | :--- |
| `navy-950` | `#040810` | Deepest background / terminal container |
| `navy-900` | `#070D18` | Primary page canvas background |
| `navy-850` | `#0A1322` | Cards, panels, and navigation surfaces |
| `navy-800` | `#101C2E` | Subtle borders, dividers, and card lines |
| `med-cyan` | `#20D6C5` | Primary accent, ICM highlights, active state |
| `med-blue` | `#46BCEB` | Secondary accent, TE highlights, charts |
| `med-violet`| `#8B7CF6` | Tertiary accent, temporal Transformer tags |
| `med-emerald`| `#10B981`| High-grade (A), completed status, online indicators |
| `med-amber` | `#F59E0B` | Mid-grade (B), clinical disclaimer alerts |
| `med-rose`  | `#F43F5E` | Low-grade (C), failed status, error boundaries |

---

## 3. Directory Layout

```text
frontend/
├── index.html
├── package.json
├── vite.config.ts
├── tailwind.config.js
└── src/
    ├── main.tsx                  # App entry & QueryClientProvider
    ├── App.tsx                   # Route definitions
    ├── index.css                 # Custom scrollbars & glow utilities
    ├── api/
    │   └── client.ts             # Axios client & URL builders
    ├── types/
    │   └── index.ts              # Pydantic-mirrored TypeScript types
    ├── components/
    │   ├── common/
    │   │   ├── Badge.tsx         # Grade & status pills
    │   │   ├── Card.tsx          # Glowing border panels
    │   │   ├── ProgressBar.tsx   # Progress indicators
    │   │   └── DisclaimerBanner.tsx # Permanent ethics & research warning
    │   └── layout/
    │       ├── Sidebar.tsx       # 7-link main navigation
    │       ├── Header.tsx        # Breadcrumb, status pill, quick action
    │       └── Layout.tsx        # Root layout wrapper
    └── pages/
        ├── DashboardPage.tsx     # Page 1: Overview & KPIs
        ├── NewAnalysisPage.tsx   # Page 2: Upload dropzone & inspection
        ├── ProcessingPage.tsx    # Page 3: 14-stage animated stepper
        ├── ResultsPage.tsx       # Page 4: Interactive results & CAM
        ├── HistoryPage.tsx       # Page 5: Records archive & search
        ├── ModelPerformancePage.tsx # Page 6: Research benchmark plots
        ├── ExplainabilityGalleryPage.tsx # Page 7: Held-out embryo showcase
        ├── SystemStatusPage.tsx  # Page 8: Diagnostics & hardware stats
        └── SettingsPage.tsx      # Page 9: System configuration
```

---

## 4. Key UX Capabilities

1. **ZIP Dropzone with Live Pre-Inspection**: Previews image counts and metadata verification before submission.
2. **One-Click Benchmark Loader**: Allows rapid demonstration using the preloaded `SS527-8.zip` archive.
3. **14-Stage Visual Progress Stepper**: Gives users real-time insight into model inference stages.
4. **Interactive Morphology Comparison**: Displays class probability bars alongside sequence-conditioned Grad-CAM overlays.
5. **Interactive Grad-CAM Frame Explorer**: Enables switching between early cleavage, morula, and blastocyst stages to observe attention shifts.
