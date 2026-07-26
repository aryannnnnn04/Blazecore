"""
assistant_router.py

A separate FastAPI router (not a standalone app) so it drops straight into
your existing main.py:

    from assistant_router import router as assistant_router
    app.include_router(assistant_router)

It reuses your existing `get_current_user` Firebase auth dependency from
main.py so the assistant endpoint is protected the same way /projects is.
If you want to test it standalone before wiring in real auth, there's a
no-auth fallback below — swap the import when you're ready to integrate.
"""

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from firebase_admin import auth
from pydantic import BaseModel

from agent import ask as agent_ask

token_auth_scheme = HTTPBearer()


async def get_current_user(token: HTTPAuthorizationCredentials = Depends(token_auth_scheme)):
    try:
        return auth.verify_id_token(token.credentials)
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid authentication credentials: {e}")

router = APIRouter(prefix="/assistant", tags=["assistant"])


class AssistantQuery(BaseModel):
    question: str


class AssistantResponse(BaseModel):
    answer: str


@router.post("/query", response_model=AssistantResponse)
def query_assistant(payload: AssistantQuery, user: dict = Depends(get_current_user)):
    if not payload.question.strip():
        raise HTTPException(status_code=400, detail="question cannot be empty")
    try:
        answer = agent_ask(payload.question)
    except RuntimeError as e:
        # missing API key etc. — surface as a clean 500, not a stack trace
        raise HTTPException(status_code=500, detail=str(e))
    return AssistantResponse(answer=answer)
