# 11 — Development Workflow & Testing Guide

## 1. Local Development Environment

The development environment is designed to operate seamlessly on Windows with PowerShell or on Linux with Bash.

### Directory Structure
```text
NANTES-EMBRYO-ASSESSMENT/
├── backend/          # FastAPI backend service & PyTorch model
├── frontend/         # Vite React TypeScript frontend
├── reference/        # Original research notebook & metadata
├── research_assets/  # Benchmark evaluation files, history, confusion matrices
├── sample_test/      # Sample embryo ZIP archive (SS527-8.zip)
├── docs/             # 15-part documentation suite
├── start_dev.ps1     # One-click Windows development startup script
└── README.md         # Master repository documentation
```

---

## 2. Running Automated Tests

The backend test suite is powered by `pytest` and exercises:
1. **Model Checkpoint Integrity**: Strict 274-key validation and 24,485,671 parameter verification.
2. **Deterministic Preprocessing**: ImageNet normalization and denormalization.
3. **ZIP Safety Bounds**: Symlink, traversal, and format verification.
4. **All REST API Endpoints**: Health, model info, research metrics, analyses, dashboard aggregations.

### Execute Tests
```powershell
cd "S:\SDP Website\NANTES-EMBRYO-ASSESSMENT\backend"
$env:PYTHONPATH = "."
python -m pytest tests/test_backend.py -v
```

All 9 tests should report `PASSED`.

---

## 3. Frontend Development & Type Checking

### Dev Server
```powershell
cd "S:\SDP Website\NANTES-EMBRYO-ASSESSMENT\frontend"
npm run dev
```

### TypeScript Type Checking & Production Build
```powershell
npm run build
```
The build executes `tsc && vite build`, ensuring zero type errors or broken references.

---

## 4. Code Style & Quality Standards

- **Python**: Follow PEP 8 conventions. Use type hints for function signatures.
- **TypeScript**: Strict mode enabled (`"strict": true` in `tsconfig.json`). No implicit `any`.
- **Formatting**: 2 spaces for JSON/TypeScript, 4 spaces for Python.
