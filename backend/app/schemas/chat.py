from pydantic import BaseModel, Field
from typing import Literal

class ChatHistoryItem(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=6000)

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    history: list[ChatHistoryItem] = Field(default_factory=list, max_length=16)
    conversation_id: str | None = Field(default=None, max_length=80)

class ChatSource(BaseModel):
    title: str
    organization: str | None = None
    url: str | None = None
    excerpt: str | None = None

class ChatResponse(BaseModel):
    answer: str
    agents_used: list[str]
    sources: list[ChatSource] = []
    data_as_of: str
    mode: str
