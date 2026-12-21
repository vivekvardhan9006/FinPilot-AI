from fastapi import APIRouter, Depends, Header, HTTPException
from app.schemas.chat import ChatRequest, ChatResponse
from app.services.auth import require_user
from app.graph.workflow import run_chat_graph

router=APIRouter(prefix="/api/chat",tags=["chat"])

@router.post("",response_model=ChatResponse)
async def chat(payload: ChatRequest, user: dict = Depends(require_user), authorization: str | None = Header(default=None)):
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401,detail="Authentication required.")
    token=authorization.split(" ",1)[1].strip()
    history=[item.model_dump() for item in payload.history]
    result=await run_chat_graph(payload.message,history,token)
    return result
