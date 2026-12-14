from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, DateTime
from database import Base


class Transcription(Base):
    __tablename__ = "transcriptions"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    text = Column(Text, nullable=False)
    language = Column(String(50), nullable=False, default="Hindi + English")
    created_at = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))

    