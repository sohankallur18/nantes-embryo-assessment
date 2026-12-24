"""
MongoDB async client and lifecycle management using PyMongo AsyncMongoClient.
"""

import re
from typing import Optional
from pymongo import AsyncMongoClient
from pymongo.database import Database

from app.config import settings

client: Optional[AsyncMongoClient] = None
db: Optional[Database] = None


def get_masked_uri(uri: str) -> str:
    """Mask password in URI for safe logging."""
    return re.sub(r"://([^:]+):([^@]+)@", r"://\1:***@", uri)


async def connect_to_mongo():
    global client, db
    masked_uri = get_masked_uri(settings.MONGO_URI)
    print(f"Connecting to MongoDB at {masked_uri}...")
    try:
        client = AsyncMongoClient(
            settings.MONGO_URI,
            serverSelectionTimeoutMS=8000,
            connectTimeoutMS=8000,
        )
        db = client[settings.MONGO_DB_NAME]

        # Ping database
        await client.admin.command("ping")
        print(f"✓ Connected to MongoDB database: '{settings.MONGO_DB_NAME}' (Cluster: embryo-cluster.uhq2q9g.mongodb.net)")

        # Create indexes on analyses collection
        analyses_col = db["analyses"]
        await analyses_col.create_index("analysis_id", unique=True)
        await analyses_col.create_index("created_at")
        await analyses_col.create_index("status")
        await analyses_col.create_index([("created_at", -1)])
        print("✓ MongoDB indexes verified on 'analyses' collection")
    except Exception as exc:
        print(f"⚠ MongoDB connection warning: {exc}")
        print("  Backend will continue in degraded mode; background analysis jobs will report DB connection status.")


async def close_mongo_connection():
    global client
    if client:
        print("Closing MongoDB connection...")
        await client.close()
        print("✓ MongoDB connection closed")


def get_db() -> Database:
    if db is None:
        raise RuntimeError("Database is not connected. Call connect_to_mongo() first.")
    return db
