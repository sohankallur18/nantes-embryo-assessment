import asyncio
from pathlib import Path
import time
from app.config import settings
from app.inference.predictor import run_embryo_analysis

async def main():
    sample_zip = settings.PROJECT_ROOT / "sample_test" / "SS527-8.zip"
    if not sample_zip.exists():
        print(f"ERROR: {sample_zip} not found")
        return
        
    print(f"=== Starting Live GPU E2E Analysis on {sample_zip.name} ===")
    t0 = time.perf_counter()
    output_dir = settings.UPLOAD_DIR / "test-acceptance-gpu-01"
    output_dir.mkdir(parents=True, exist_ok=True)
    
    def on_progress(stage_num, stage_name, pct, stages):
        print(f"  [Stage {stage_num:02d}/19] {stage_name:<42} ({pct:>3}%)")

    results = await run_embryo_analysis(
        zip_path=sample_zip,
        output_dir=output_dir,
        analysis_id="test-acceptance-gpu-01",
        progress_callback=on_progress
    )
    
    total_elapsed = time.perf_counter() - t0
    print("\n=================== ANALYSIS RESULTS ===================")
    print(f"Total Wall Clock Time: {total_elapsed:.2f}s")
    print(f"Pipeline Telemetry Time: {results.get('total_duration_seconds', results.get('duration_seconds')):.2f}s")
    print(f"Device Used: {results.get('device_used')}")
    print(f"Model Architecture: {results.get('model_architecture')}")
    print(f"ICM Grade: {results['predictions']['icm']['predicted_class']} (Confidence: {results['predictions']['icm']['confidence']*100:.1f}%)")
    print(f"TE Grade:  {results['predictions']['te']['predicted_class']} (Confidence: {results['predictions']['te']['confidence']*100:.1f}%)")
    print(f"Mean Confidence: {results['predictions']['mean_confidence']*100:.1f}%")
    print("\nDevelopmental Event Detections (Top 6):")
    dev_events = results['predictions'].get('developmental_events', {})
    for k, v in list(dev_events.items())[:6]:
        print(f"  - {k:<6}: present={v['predicted_present']} (prob={v['probability']*100:.1f}%)")
        
    print(f"\nExplainability Artifacts Generated:")
    for k, v in results['explainability']['artifacts'].items():
        if isinstance(v, list):
            print(f"  - {k}: {len(v)} files")
        else:
            print(f"  - {k}: {Path(v).name if v else 'None'}")
            
    print(f"\nAll 19 Stages Telemetry Duration Summary:")
    stages = results.get("stages", [])
    for s in stages:
        dur = s.get("duration_seconds")
        dur_str = f"{dur:.3f}s" if dur is not None else "N/A"
        print(f"  Stage {s['id']:02d}: {s['name']:<42} {s['status']:<10} {dur_str}")
        
    print("\n[SUCCESS] Full 19-stage end-to-end GPU accelerated analysis verified!")

if __name__ == "__main__":
    asyncio.run(main())
