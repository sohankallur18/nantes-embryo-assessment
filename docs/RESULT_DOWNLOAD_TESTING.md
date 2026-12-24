# Result Archive Download Architecture & Verification

## 1. Overview
In clinical embryology workflows, practitioners require a self-contained, portable digital package containing raw assessment telemetry, morphological classifications, developmental timing curves, and high-resolution explainability maps.

Embryo Vision provides automated ZIP archiving of all analysis artifacts, accessible via standard web download endpoints and an asynchronous React blob handler.

---

## 2. API Endpoints Contract

The backend exposes multiple compliant aliases to ensure compatibility with various frontend clients, automated scripts, and integration services:

| Endpoint | Method | Purpose | Response Type |
| :--- | :--- | :--- | :--- |
| `/api/analyses/{analysis_id}/download` | `GET` | Primary results ZIP download | `application/zip` |
| `/api/analyses/{analysis_id}/results_zip` | `GET` | Analysis results archive alias | `application/zip` |
| `/api/files/{analysis_id}/download` | `GET` | File subsystem download route | `application/zip` |
| `/api/files/{analysis_id}/results_zip` | `GET` | Legacy/compatibility route | `application/zip` |

### 2.1 HTTP Response Headers
All download routes enforce deterministic browser download behavior using explicit streaming headers:
```http
HTTP/1.1 200 OK
Content-Type: application/zip
Content-Disposition: attachment; filename="SS527-8_results.zip"
Content-Length: 1845920
```

---

## 3. Archive Construction & Content Structure

When an analysis completes in Stage 7 (`Explainability and Report Generation`), `report_generator.py` compiles an on-disk ZIP package at `backend/data/results/{analysis_id}/{analysis_id}_results.zip`.

```
{analysis_id}_results.zip
├── analysis_summary.json         # Complete JSON metrics, timestamps & predictions
├── clinical_report.md            # Formatted clinical assessment report
├── charts/
│   ├── probabilities.png         # ICM & TE class probability distribution bar chart
│   ├── event_probabilities.png   # 16 developmental events probability curves
│   └── event_heatmap.png         # 64-frame temporal event activation matrix
└── explainability/
    ├── gradcam_icm_overlay.png   # Composite ICM attention heatmap overlay
    ├── gradcam_te_overlay.png    # Composite TE attention heatmap overlay
    └── key_frame.png             # Best-in-sequence high-resolution blastocyst frame
```

---

## 4. Frontend Asynchronous Blob Handler

To prevent navigation lockups and handle large archives smoothly, the frontend uses an asynchronous Axios blob handler with loading state management:

```typescript
const [isDownloading, setIsDownloading] = useState(false);

const handleDownloadZip = async () => {
  if (!id) return;
  setIsDownloading(true);
  try {
    const res = await axios.get(`/api/analyses/${id}/download`, {
      responseType: 'blob',
    });
    const blob = new Blob([res.data], { type: 'application/zip' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${id}_results.zip`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (err) {
    console.error('Download failed, attempting fallback URL...', err);
    window.open(`/api/analyses/${id}/download`, '_blank');
  } finally {
    setIsDownloading(false);
  }
};
```

---

## 5. Automated Verification
Automated test `test_results_zip_download_headers` in `backend/tests/test_refinements_acceptance.py` validates that:
1. Both `/download` and `/results_zip` routes return HTTP 200 for completed analyses.
2. `Content-Type` is strictly `application/zip`.
3. `Content-Disposition` contains `attachment; filename=...`.
4. The downloaded binary byte stream unpacks cleanly using Python's `zipfile.ZipFile` module with non-zero member count.

**Test Status**: Verified and passing.
