"""FastAPI service for the AssetPulse Emran CrewAI bridge.

Endpoints:
  GET  /health               -> {ok, service, crewai, llm_configured, provider}
  POST /handle_offline_chat  -> {reply, tools_used, escalated, ticket_id, source}

Authentication: X-Crew-Secret header must match CREWAI_BRIDGE_SECRET.
If no LLM key is configured the chat endpoint returns a clear 503 JSON.
"""
from __future__ import annotations

import hmac
import os
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, Header, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

import crew

app = FastAPI(title="AssetPulse Emran CrewAI Bridge", version="1.0.0")


class ChatTurn(BaseModel):
    role: Optional[str] = None
    content: Optional[str] = None
    body: Optional[str] = None
    sender: Optional[str] = None


class OfflineChatRequest(BaseModel):
    user_id: Any = Field(...)
    user_message: str = Field(..., min_length=1, max_length=8000)
    conversation_history: Optional[List[Dict[str, Any]]] = None


def _expected_secret() -> str:
    return (os.getenv("CREWAI_BRIDGE_SECRET") or "").strip()


def _check_secret(provided: Optional[str]) -> Optional[JSONResponse]:
    expected = _expected_secret()
    if not expected:
        return JSONResponse(
            status_code=503,
            content={"ok": False, "error": "CREWAI_BRIDGE_SECRET is not configured on the bridge service."},
        )
    got = (provided or "").strip()
    if not got:
        return JSONResponse(status_code=401, content={"ok": False, "error": "Missing X-Crew-Secret header."})
    if not hmac.compare_digest(got, expected):
        return JSONResponse(status_code=401, content={"ok": False, "error": "Invalid X-Crew-Secret header."})
    return None


@app.get("/health")
def health() -> Dict[str, Any]:
    cfg = crew.llm_config()
    return {
        "ok": True,
        "service": "assetpulse-emran-crewai-bridge",
        "crewai_available": crew.CREWAI_AVAILABLE,
        "llm_configured": cfg is not None,
        "provider": cfg.get("provider") if cfg else None,
        "model": cfg.get("model") if cfg else None,
        "worker_url": crew.worker_url(),
        "secret_configured": bool(_expected_secret()),
    }


@app.post("/handle_offline_chat")
async def handle_offline_chat(
    payload: OfflineChatRequest,
    request: Request,
    x_crew_secret: Optional[str] = Header(default=None, alias="X-Crew-Secret"),
) -> JSONResponse:
    auth_error = _check_secret(x_crew_secret)
    if auth_error is not None:
        return auth_error

    cfg = crew.llm_config()
    if not cfg:
        return JSONResponse(
            status_code=503,
            content={
                "ok": False,
                "error": (
                    "No LLM provider is configured for the CrewAI bridge. Set "
                    "CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN (Workers AI), "
                    "OPENAI_API_KEY, or GROQ_API_KEY."
                ),
                "code": "NO_LLM_KEY",
                "source": "crewai",
            },
        )
    if not crew.CREWAI_AVAILABLE:
        return JSONResponse(
            status_code=503,
            content={
                "ok": False,
                "error": "The crewai package is not installed on this bridge host. Run pip install -r requirements.txt.",
                "code": "CREWAI_NOT_INSTALLED",
                "source": "crewai",
            },
        )

    try:
        result = crew.handle_offline_chat(
            user_id=payload.user_id,
            user_message=payload.user_message,
            conversation_history=payload.conversation_history or [],
        )
        return JSONResponse(
            status_code=200,
            content={
                "reply": result.get("reply", ""),
                "tools_used": result.get("tools_used", []),
                "escalated": bool(result.get("escalated")),
                "ticket_id": result.get("ticket_id"),
                "ticket_ref": result.get("ticket_ref"),
                "source": result.get("source", "crewai"),
                "provider": result.get("provider"),
                "model": result.get("model"),
            },
        )
    except ValueError as exc:
        return JSONResponse(status_code=400, content={"ok": False, "error": str(exc), "source": "crewai"})
    except crew.CrewUnavailableError as exc:
        return JSONResponse(status_code=503, content={"ok": False, "error": str(exc), "source": "crewai"})
    except Exception as exc:  # tool / provider errors must never crash the service
        return JSONResponse(
            status_code=502,
            content={
                "ok": False,
                "error": f"CrewAI bridge could not complete the turn: {str(exc)[:300]}",
                "source": "crewai",
            },
        )
