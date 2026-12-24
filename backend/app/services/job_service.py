"""
Background asynchronous job processor managing serialized inference.
"""

import asyncio
from pathlib import Path
import traceback
from typing import Dict, Optional

from app.config import settings
from app.database.repositories.analysis_repository import analysis_repo
from app.inference.predictor import run_embryo_analysis


class JobService:
    def __init__(self):
        self._queue: asyncio.Queue = asyncio.Queue()
        self._worker_task: Optional[asyncio.Task] = None
        self._running = False

    def start(self):
        if not self._running:
            self._running = True
            self._worker_task = asyncio.create_task(self._process_queue())
            print("✓ Background JobService worker started.")

    async def stop(self):
        self._running = False
        if self._worker_task:
            self._worker_task.cancel()
            try:
                await self._worker_task
            except (asyncio.CancelledError, RuntimeError):
                pass
            except Exception:
                pass
            print("✓ Background JobService worker stopped.")

    async def enqueue_analysis(
        self,
        analysis_id: str,
        zip_path: Path,
        ground_truth: Optional[Dict] = None,
    ):
        await self._queue.put((analysis_id, zip_path, ground_truth))
        print(f"Queued analysis job: {analysis_id}")

    async def _process_queue(self):
        while self._running:
            try:
                analysis_id, zip_path, ground_truth = await self._queue.get()
                print(f"Processing analysis job: {analysis_id}")

                await analysis_repo.update_progress(
                    analysis_id=analysis_id,
                    stage=1,
                    stage_name="Starting analysis pipeline",
                    progress_pct=2,
                )

                output_dir = settings.RESULTS_DIR / analysis_id

                def sync_progress(stage: int, stage_name: str, pct: int, stages_data=None):
                    # Schedule async mongo progress update in event loop
                    asyncio.create_task(
                        analysis_repo.update_progress(
                            analysis_id=analysis_id,
                            stage=stage,
                            stage_name=stage_name,
                            progress_pct=pct,
                            stages=stages_data,
                        )
                    )

                try:
                    results = await run_embryo_analysis(
                        zip_path=zip_path,
                        output_dir=output_dir,
                        analysis_id=analysis_id,
                        ground_truth=ground_truth,
                        progress_callback=sync_progress,
                    )
                    await analysis_repo.complete(analysis_id, results)
                    print(f"✓ Analysis job completed successfully: {analysis_id}")
                except Exception as exc:
                    err_trace = traceback.format_exc()
                    print(f"✗ Analysis job failed: {analysis_id}\n{err_trace}")
                    await analysis_repo.fail(analysis_id, str(exc))
                finally:
                    self._queue.task_done()

            except asyncio.CancelledError:
                break
            except Exception as e:
                print(f"Unexpected error in JobService worker loop: {e}")
                await asyncio.sleep(1)


job_service = JobService()
