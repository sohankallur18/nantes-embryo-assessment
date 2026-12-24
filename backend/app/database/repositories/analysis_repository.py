"""
Analysis repository providing persistence and aggregation queries for embryo analyses.
"""

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple
from pymongo.database import Database
from pymongo import DESCENDING

from app.database.mongo import get_db


class AnalysisRepository:
    def __init__(self, db: Optional[Database] = None):
        self._db = db

    @property
    def collection(self):
        database = self._db or get_db()
        return database["analyses"]

    async def create(self, analysis_data: Dict[str, Any]) -> Dict[str, Any]:
        analysis_data.setdefault("created_at", datetime.now(timezone.utc).isoformat())
        analysis_data.setdefault("updated_at", datetime.now(timezone.utc).isoformat())
        await self.collection.insert_one(analysis_data)
        return analysis_data

    async def get_by_id(self, analysis_id: str) -> Optional[Dict[str, Any]]:
        return await self.collection.find_one({"analysis_id": analysis_id}, {"_id": 0})

    async def update_progress(
        self,
        analysis_id: str,
        stage: int,
        stage_name: str,
        progress_pct: int,
        stages: Optional[List[Dict[str, Any]]] = None,
    ) -> bool:
        update_doc: Dict[str, Any] = {
            "current_stage": stage,
            "stage_name": stage_name,
            "progress_pct": progress_pct,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
        if stages is not None:
            update_doc["stages"] = stages

        res = await self.collection.update_one(
            {"analysis_id": analysis_id},
            {
                "$set": update_doc,
                "$push": {
                    "logs": f"[{datetime.now(timezone.utc).strftime('%H:%M:%S')}] Stage {stage}/19 ({progress_pct}%): {stage_name}"
                },
            },
        )
        return res.modified_count > 0

    async def complete(
        self,
        analysis_id: str,
        results_payload: Dict[str, Any],
    ) -> bool:
        res = await self.collection.update_one(
            {"analysis_id": analysis_id},
            {
                "$set": {
                    "status": "completed",
                    "progress_pct": 100,
                    "current_stage": 19,
                    "stage_name": "Analysis Completed",
                    "stages": results_payload.get("stages", []),
                    "results": results_payload,
                    "completed_at": datetime.now(timezone.utc).isoformat(),
                    "updated_at": datetime.now(timezone.utc).isoformat(),
                },
                "$push": {
                    "logs": f"[{datetime.now(timezone.utc).strftime('%H:%M:%S')}] Analysis completed successfully."
                },
            },
        )
        return res.modified_count > 0

    async def fail(self, analysis_id: str, error_message: str) -> bool:
        res = await self.collection.update_one(
            {"analysis_id": analysis_id},
            {
                "$set": {
                    "status": "failed",
                    "error": error_message,
                    "updated_at": datetime.now(timezone.utc).isoformat(),
                },
                "$push": {
                    "logs": f"[{datetime.now(timezone.utc).strftime('%H:%M:%S')}] FAILED: {error_message}"
                },
            },
        )
        return res.modified_count > 0

    async def list_analyses(
        self,
        page: int = 1,
        page_size: int = 10,
        status: Optional[str] = None,
        search: Optional[str] = None,
        sort_by: str = "created_at",
        sort_dir: int = -1,
    ) -> Tuple[List[Dict[str, Any]], int]:
        query: Dict[str, Any] = {}
        if status:
            query["status"] = status
        if search:
            query["$or"] = [
                {"analysis_id": {"$regex": search, "$options": "i"}},
                {"filename": {"$regex": search, "$options": "i"}},
            ]

        skip = (page - 1) * page_size
        cursor = (
            self.collection.find(query, {"_id": 0})
            .sort(sort_by, sort_dir)
            .skip(skip)
            .limit(page_size)
        )
        items = await cursor.to_list(length=page_size)
        total = await self.collection.count_documents(query)
        return items, total

    async def delete(self, analysis_id: str) -> bool:
        res = await self.collection.delete_one({"analysis_id": analysis_id})
        return res.deleted_count > 0

    async def get_metrics(self) -> Dict[str, Any]:
        """Aggregate summary metrics for the overview dashboard."""
        total_analyses = await self.collection.count_documents({})
        completed_analyses = await self.collection.count_documents({"status": "completed"})
        failed_analyses = await self.collection.count_documents({"status": "failed"})
        processing_analyses = await self.collection.count_documents(
            {"status": {"$in": ["queued", "processing"]}}
        )

        # Grade distribution pipeline
        pipeline = [
            {"$match": {"status": "completed", "results.predictions": {"$exists": True}}},
            {
                "$group": {
                    "_id": {
                        "icm": "$results.predictions.icm.predicted_class",
                        "te": "$results.predictions.te.predicted_class",
                    },
                    "count": {"$sum": 1},
                    "avg_confidence": {"$avg": "$results.predictions.mean_confidence"},
                }
            },
        ]
        agg_cursor = await self.collection.aggregate(pipeline)
        grade_dist = await agg_cursor.to_list(length=100)

        # Recent 5 completed
        recent_cursor = (
            self.collection.find({"status": "completed"}, {"_id": 0})
            .sort("created_at", -1)
            .limit(5)
        )
        recent_list = await recent_cursor.to_list(length=5)

        return {
            "total_analyses": total_analyses,
            "completed_analyses": completed_analyses,
            "failed_analyses": failed_analyses,
            "processing_analyses": processing_analyses,
            "grade_distribution": grade_dist,
            "recent_analyses": recent_list,
        }


analysis_repo = AnalysisRepository()
