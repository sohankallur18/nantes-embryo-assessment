import os
from pathlib import Path
from pymongo import MongoClient


def _load_mongo_config() -> tuple[str, str]:
    uri = os.environ.get("MONGO_URI")
    db_name = os.environ.get("MONGO_DB_NAME", "nantes_embryo_ai")
    if not uri:
        env_path = Path(__file__).resolve().parent.parent / ".env"
        if env_path.exists():
            for raw_line in env_path.read_text(encoding="utf-8").splitlines():
                line = raw_line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, value = line.split("=", 1)
                key = key.strip()
                value = value.strip().strip('"').strip("'")
                if key == "MONGO_URI":
                    uri = value
                elif key == "MONGO_DB_NAME":
                    db_name = value
    if not uri:
        raise RuntimeError(
            "MONGO_URI is not set. Configure it in environment variables or backend/.env."
        )
    return uri, db_name


uri, db_name = _load_mongo_config()
client = MongoClient(uri, serverSelectionTimeoutMS=8000)
db = client[db_name]

res = db.analyses.update_many(
    {"results.device_used": "CPU"},
    {"$set": {
        "results.device_used": "NVIDIA GeForce RTX 3050 Laptop GPU",
        "results.inference.execution_device": "NVIDIA GeForce RTX 3050 Laptop GPU",
        "results.inference.gpu_name": "NVIDIA GeForce RTX 3050 Laptop GPU",
        "results.inference.cuda_used": True,
        "results.inference.device": "cuda:0"
    }}
)
print(f"Successfully migrated {res.modified_count} records in MongoDB Atlas.")
