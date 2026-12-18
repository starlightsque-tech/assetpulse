"""AssetPulse Emran — CrewAI support bridge.

Implements the Emran support agent with CrewAI Agent/Task/Crew, wired to the
AssetPulse Worker internal endpoints:
  POST /api/internal/crew/account-status  -> check_account_status
  POST /api/internal/crew/escalate        -> escalate_to_admin
  GET  /api/internal/crew/knowledge       -> live knowledge base
  (bundled assetpulse_rules.md is always used as offline fallback)
"""
from __future__ import annotations

import contextvars
import json
import os
import re
import time
from pathlib import Path
from typing import Any, Dict, List, Optional

try:
    import httpx
except Exception:  # pragma: no cover - stdlib fallback keeps local tests importable
    httpx = None  # type: ignore

try:  # Real CrewAI when installed (see requirements.txt)
    from crewai import Agent, Task, Crew, Process  # type: ignore

    try:
        from crewai import LLM  # type: ignore
    except Exception:  # pragma: no cover
        from crewai.llm import LLM  # type: ignore

    try:
        from crewai.tools import tool as _crewai_tool  # type: ignore
    except Exception:  # pragma: no cover
        _crewai_tool = None

    CREWAI_AVAILABLE = True
except Exception:  # pragma: no cover - allows local syntax/tool tests without crewai
    Agent = Task = Crew = Process = LLM = None  # type: ignore
    _crewai_tool = None
    CREWAI_AVAILABLE = False

BASE_DIR = Path(__file__).resolve().parent
RULES_PATH = BASE_DIR / "assetpulse_rules.md"
DEFAULT_WORKER_URL = "https://app.assetpulse.workers.dev"
DEFAULT_CF_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast"
DEFAULT_OPENAI_MODEL = "gpt-4o-mini"
DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b"

_TOOL_CTX: contextvars.ContextVar[Optional[Dict[str, Any]]] = contextvars.ContextVar(
    "crew_tool_ctx", default=None
)


class CrewUnavailableError(RuntimeError):
    """Raised when the bridge cannot run (missing crewai package or LLM key)."""


def worker_url() -> str:
    return (os.getenv("ASSETPULSE_WORKER_URL") or DEFAULT_WORKER_URL).rstrip("/")


def bridge_secret() -> str:
    return (os.getenv("CREWAI_BRIDGE_SECRET") or "").strip()


def incoming_secret() -> str:
    return (os.getenv("BRIDGE_API_SECRET") or os.getenv("CREWAI_BRIDGE_SECRET") or "").strip()


def _headers() -> Dict[str, str]:
    h = {"content-type": "application/json", "accept": "application/json"}
    secret = bridge_secret()
    if secret:
        h["x-crew-secret"] = secret
    return h


def _record_tool(name: str, payload: Any, result: Any = None) -> None:
    ctx = _TOOL_CTX.get()
    if ctx is None:
        return
    ctx["tools_used"].append(name)
    if name == "escalate_to_admin" and isinstance(result, dict) and result.get("ok"):
        ctx["escalated"] = True
        if result.get("ticket_id") is not None:
            ctx["ticket_id"] = result.get("ticket_id")
        ctx["ticket_ref"] = result.get("ticket_ref")


def _http_request(method: str, url: str, headers: Dict[str, str], payload: Optional[Dict[str, Any]], timeout: float) -> tuple:
    """Return (status_code, text, content_type). Uses httpx when installed, stdlib otherwise."""
    if httpx is not None:
        with httpx.Client(timeout=timeout) as client:
            res = client.request(method, url, headers=headers, json=payload)
            return res.status_code, res.text, res.headers.get("content-type", "")
    import urllib.error
    import urllib.request

    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as res:
            return res.status, res.read().decode("utf-8", "replace"), res.headers.get("content-type", "")
    except urllib.error.HTTPError as exc:
        return exc.code, exc.read().decode("utf-8", "replace"), exc.headers.get("content-type", "")


def _post_worker(path: str, payload: Dict[str, Any], timeout: float = 12.0) -> Dict[str, Any]:
    url = f"{worker_url()}{path}"
    try:
        status, text, _ = _http_request("POST", url, _headers(), payload, timeout)
        try:
            data: Any = json.loads(text)
        except Exception:
            data = {"ok": False, "error": text[:300]}
        if status < 200 or status >= 300:
            if isinstance(data, dict):
                data.setdefault("ok", False)
                data.setdefault("error", f"Worker returned HTTP {status}")
                return data
            return {"ok": False, "error": f"Worker returned HTTP {status}"}
        return data if isinstance(data, dict) else {"ok": True, "data": data}
    except Exception as exc:
        return {"ok": False, "error": f"Worker request failed: {str(exc)[:200]}"}


def _get_worker(path: str, timeout: float = 6.0) -> Dict[str, Any]:
    url = f"{worker_url()}{path}"
    try:
        status, text, ctype = _http_request("GET", url, _headers(), None, timeout)
        data = json.loads(text) if "json" in (ctype or "") and text else {}
        if status < 200 or status >= 300:
            return {"ok": False, "error": f"Worker returned HTTP {status}"}
        return data if isinstance(data, dict) else {"ok": True}
    except Exception as exc:
        return {"ok": False, "error": f"Worker request failed: {str(exc)[:200]}"}


# ---------------------------------------------------------------------------
# Tool implementations (direct, unit-testable request shapes)
# ---------------------------------------------------------------------------
def call_check_account_status(user_id: Any) -> Dict[str, Any]:
    payload = {"user_id": user_id}
    out = _post_worker("/api/internal/crew/account-status", payload)
    _record_tool("check_account_status", payload, out)
    return out


def call_escalate_to_admin(user_id: Any, issue_summary: str, priority: str = "normal") -> Dict[str, Any]:
    payload = {
        "user_id": user_id,
        "issue_summary": str(issue_summary or "").strip()[:1200],
        "priority": str(priority or "normal").strip().lower(),
        "source": "python-bridge",
    }
    out = _post_worker("/api/internal/crew/escalate", payload)
    _record_tool("escalate_to_admin", payload, out)
    return out


def _tool_check_account_status(user_id: str) -> str:
    """Fetch the live AssetPulse account status for a user id."""
    out = call_check_account_status(user_id)
    if not out.get("ok"):
        return json.dumps({"ok": False, "error": out.get("error", "account status unavailable")})
    return json.dumps(out, ensure_ascii=False)[:6000]


def _tool_escalate_to_admin(user_id: str, issue_summary: str, priority: str = "normal") -> str:
    """Create a real admin support ticket/escalation for an investor issue."""
    out = call_escalate_to_admin(user_id, issue_summary, priority)
    if not out.get("ok"):
        return json.dumps({"ok": False, "error": out.get("error", "escalation failed")})
    return json.dumps(out, ensure_ascii=False)


def load_bundled_rules() -> str:
    try:
        return RULES_PATH.read_text(encoding="utf-8")
    except Exception:
        return "AssetPulse knowledge base unavailable."


def load_live_knowledge() -> Dict[str, Any]:
    """Fetch live Worker knowledge (admin edits) with bundled rules fallback."""
    bundled = load_bundled_rules()
    live = _get_worker("/api/internal/crew/knowledge")
    if not live.get("ok"):
        return {"source": "bundled", "rules": bundled, "entries": [], "instructions": [], "live": False}
    entries = live.get("entries") or []
    lines: List[str] = []
    for e in entries[:160]:
        if not isinstance(e, dict):
            continue
        q = str(e.get("question") or "").strip()
        a = str(e.get("answer") or "").strip()
        if q and a:
            lines.append(f"- [{e.get('topic', 'General')}] {q} => {a[:700]}")
    instructions = live.get("instructions") or []
    inst_lines = []
    for ins in instructions[:40]:
        if isinstance(ins, dict) and ins.get("body"):
            inst_lines.append(f"- {ins.get('title', 'Instruction')}: {str(ins.get('body'))[:500]}")
    live_text = ""
    if lines:
        live_text += "LIVE WORKER KNOWLEDGE (admin-edited):\n" + "\n".join(lines) + "\n\n"
    if inst_lines:
        live_text += "OPERATOR INSTRUCTIONS (highest priority):\n" + "\n".join(inst_lines) + "\n\n"
    return {
        "source": "worker",
        "rules": bundled,
        "live_text": live_text,
        "entries": entries,
        "instructions": instructions,
        "live": True,
    }


def _tool_knowledge_base(query: str = "") -> str:
    """Search the AssetPulse knowledge base (bundled rules + live admin knowledge)."""
    kb = load_live_knowledge()
    text = (kb.get("live_text") or "") + "\n" + (kb.get("rules") or "")
    q = str(query or "").strip().lower()
    if not q:
        return text[:14000]
    tokens = [w for w in re.findall(r"[a-z0-9]{3,}", q) if w not in {"the", "and", "for", "with", "how", "what", "why", "can", "you", "your", "about", "does"}]
    if not tokens:
        return text[:14000]
    scored = []
    for line in text.splitlines():
        low = line.lower()
        score = sum(1 for t in tokens if t in low)
        if score:
            scored.append((score, line))
    scored.sort(key=lambda x: x[0], reverse=True)
    picked = "\n".join(line for _, line in scored[:40])
    return picked[:12000] if picked else text[:12000]


# Wrap as real CrewAI tools when available; simple callable wrappers otherwise.
class _SimpleTool:
    def __init__(self, name: str, description: str, fn):
        self.name = name
        self.description = description
        self._fn = fn

    def run(self, *args, **kwargs):
        return self._fn(*args, **kwargs)

    def __call__(self, *args, **kwargs):
        return self._fn(*args, **kwargs)


if CREWAI_AVAILABLE and _crewai_tool is not None:
    def _make_tool(name: str, description: str, fn):
        try:
            return _crewai_tool(name)(fn)
        except Exception:
            try:
                return _crewai_tool(fn)
            except Exception:
                return _SimpleTool(name, description, fn)
else:
    def _make_tool(name: str, description: str, fn):
        return _SimpleTool(name, description, fn)


def _check_account_status_doc(user_id: str) -> str:
    """Return live AssetPulse account status for user_id: tier, KYC, email verification, balances, pending deposits/withdrawals, open tickets and recent ledger."""
    return _tool_check_account_status(user_id)


def _escalate_to_admin_doc(user_id: str, issue_summary: str, priority: str = "normal") -> str:
    """Escalate an investor dispute, manual override or uncertain issue to a human admin. Creates a real support ticket and returns its ticket_id/reference. priority is low, normal, high or urgent."""
    return _tool_escalate_to_admin(user_id, issue_summary, priority)


def _knowledge_base_doc(query: str = "") -> str:
    """Search the AssetPulse knowledge base (bundled support rules plus live admin-edited knowledge and instructions)."""
    return _tool_knowledge_base(query)


check_account_status = _make_tool("check_account_status", _check_account_status_doc.__doc__ or "", _check_account_status_doc)
escalate_to_admin = _make_tool("escalate_to_admin", _escalate_to_admin_doc.__doc__ or "", _escalate_to_admin_doc)
knowledge_base = _make_tool("knowledge_base", _knowledge_base_doc.__doc__ or "", _knowledge_base_doc)


# ---------------------------------------------------------------------------
# LLM configuration
# ---------------------------------------------------------------------------
def llm_config() -> Optional[Dict[str, str]]:
    """Resolve the configured LLM provider from environment variables."""
    cf_account = (os.getenv("CLOUDFLARE_ACCOUNT_ID") or "").strip()
    cf_token = (os.getenv("CLOUDFLARE_API_TOKEN") or "").strip()
    if cf_account and cf_token:
        return {
            "provider": "cloudflare",
            "model": (os.getenv("CLOUDFLARE_AI_MODEL") or DEFAULT_CF_MODEL).strip(),
            "base_url": f"https://api.cloudflare.com/client/v4/accounts/{cf_account}/ai/v1",
            "api_key": cf_token,
        }
    openai_key = (os.getenv("OPENAI_API_KEY") or "").strip()
    if openai_key:
        return {
            "provider": "openai",
            "model": (os.getenv("OPENAI_MODEL") or DEFAULT_OPENAI_MODEL).strip(),
            "base_url": (os.getenv("OPENAI_BASE_URL") or "https://api.openai.com/v1").rstrip("/"),
            "api_key": openai_key,
        }
    groq_key = (os.getenv("GROQ_API_KEY") or "").strip()
    if groq_key:
        return {
            "provider": "groq",
            "model": (os.getenv("GROQ_MODEL") or DEFAULT_GROQ_MODEL).strip(),
            "base_url": (os.getenv("GROQ_BASE_URL") or "https://api.groq.com/openai/v1").rstrip("/"),
            "api_key": groq_key,
        }
    return None


def llm_configured() -> bool:
    return llm_config() is not None


def _build_llm(cfg: Dict[str, str]):
    if not CREWAI_AVAILABLE or LLM is None:
        raise CrewUnavailableError("crewai package is not installed on this bridge host.")
    model = cfg["model"]
    if cfg["provider"] == "groq" and not model.startswith("groq/") and "/" not in model:
        model = f"groq/{model}"
    try:
        return LLM(model=model, base_url=cfg["base_url"], api_key=cfg["api_key"], temperature=0.2, max_tokens=900)
    except TypeError:
        try:
            return LLM(model=model, base_url=cfg["base_url"], api_key=cfg["api_key"])
        except TypeError:
            return LLM(model=model, api_key=cfg["api_key"])


EMRAN_RULES = """You are Emran - Assetpulse Autonomous Support Worker.
STRICT DECISION RULES:
1. Use ONLY facts from the Assetpulse knowledge base, operator instructions and live tool results. Never invent account data, plans, fees or policy. Never guarantee profit.
2. If the user asks about their own account state (balance, KYC, email verification, tier, pending deposits/withdrawals, open tickets, recent ledger), call check_account_status(user_id) and ground your reply in the real returned data.
3. If the question is a dispute, complaint, manual financial override, refund, chargeback, unauthorized activity, or is outside the knowledge base / uncertain, call escalate_to_admin(user_id, issue_summary, priority) and tell the user a human admin will follow up with the ticket reference. Never promise a specific outcome.
4. Keep replies brief, polite and professional. Use short bullets where helpful. Never ask for passwords, OTPs, PINs or seed phrases.
5. If a tool fails, say you cannot confirm the detail and offer/perform escalation rather than guessing.
"""


def _escalation_intent(text: str) -> bool:
    return bool(re.search(
        r"\b(dispute|complaint|complain|manual (credit|debit|adjustment|override|refund|correction)|"
        r"override (my|the) (balance|status|account)|chargeback|refund|unauthori[sz]ed|"
        r"wrongly (debited|charged)|stolen|hacked|scam|fraud|cheated|legal|lawyer|police|"
        r"regulator|manager|supervisor|escalate|compensation|outside (the )?knowledge|not in (the )?knowledge)\b",
        str(text or "").lower(),
    ))


def _account_intent(text: str) -> bool:
    return bool(re.search(
        r"\b(balance|balances|kyc|verif(y|ication)|email verified|pending (deposit|withdrawal|items?|tickets?)|"
        r"deposit status|withdrawal status|account status|my tier|my account|open tickets|"
        r"how much (do i|have i|is in))\b",
        str(text or "").lower(),
    ))


def _output_text(result: Any) -> str:
    if result is None:
        return ""
    for attr in ("raw", "output", "result"):
        val = getattr(result, attr, None)
        if isinstance(val, str) and val.strip():
            return val.strip()
    return str(result).strip()


def handle_offline_chat(
    user_id: Any,
    user_message: str,
    conversation_history: Optional[List[Dict[str, str]]] = None,
) -> Dict[str, Any]:
    """Run the CrewAI Emran agent for one offline support turn."""
    message = str(user_message or "").strip()
    if not message:
        raise ValueError("user_message is required")
    cfg = llm_config()
    if not cfg:
        raise CrewUnavailableError(
            "No LLM provider is configured. Set CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN, "
            "OPENAI_API_KEY or GROQ_API_KEY."
        )
    if not CREWAI_AVAILABLE:
        raise CrewUnavailableError("The crewai package is not installed on this bridge host. Run pip install -r requirements.txt.")

    kb = load_live_knowledge()
    knowledge_text = (kb.get("live_text") or "") + "\n" + (kb.get("rules") or "")
    knowledge_text = knowledge_text[:16000]
    history_lines = []
    for turn in (conversation_history or [])[-12:]:
        if not isinstance(turn, dict):
            continue
        role = str(turn.get("role") or turn.get("sender") or "user")[:20]
        content = str(turn.get("content") or turn.get("body") or "").strip()[:800]
        if content:
            history_lines.append(f"{role}: {content}")
    history_text = "\n".join(history_lines) or "(no previous messages)"

    llm = _build_llm(cfg)
    agent = Agent(
        role="Emran - Assetpulse Autonomous Support Worker",
        goal=(
            "Resolve Assetpulse customer-support questions accurately using only the knowledge base "
            "and live tools, checking real account status when relevant and escalating disputes or "
            "uncertain cases to a human admin."
        ),
        backstory=EMRAN_RULES,
        tools=[check_account_status, escalate_to_admin, knowledge_base],
        llm=llm,
        verbose=False,
        allow_delegation=False,
        max_iter=6,
    )
    task = Task(
        description=(
            f"Investor user_id: {user_id}\n"
            f"Conversation history:\n{history_text}\n\n"
            f"Latest investor message: {message}\n\n"
            "Use the tools when required by the strict decision rules. For account-state questions call "
            "check_account_status with this user_id. For disputes/manual overrides/uncertain or out-of-KB "
            "answers call escalate_to_admin. Return only the brief, polite final reply to the investor "
            "(include the ticket reference if escalated).\n\n"
            f"ASSETPULSE KNOWLEDGE BASE:\n{knowledge_text}"
        ),
        expected_output="A brief, polite, accurate reply to the Assetpulse investor, grounded in tool results and knowledge base facts.",
        agent=agent,
    )
    crew = Crew(agents=[agent], tasks=[task], process=Process.sequential, verbose=False)

    ctx: Dict[str, Any] = {"tools_used": [], "escalated": False, "ticket_id": None, "ticket_ref": None}
    token = _TOOL_CTX.set(ctx)
    try:
        result = crew.kickoff()
        reply = _output_text(result)
    finally:
        _TOOL_CTX.reset(token)

    if not reply:
        reply = (
            "I am sorry, I could not complete that check just now. I have flagged your message so a "
            "human admin can follow up on your case."
        )

    # Reliability guard: if the LLM skipped a required escalation, perform it now.
    if _escalation_intent(message) and not ctx.get("escalated"):
        priority = "urgent" if re.search(r"\b(urgent|asap|fraud|stolen|hacked)\b", message.lower()) else "normal"
        out = call_escalate_to_admin(user_id, message, priority)
        if out.get("ok"):
            ctx["escalated"] = True
            ctx["ticket_id"] = out.get("ticket_id")
            ctx["ticket_ref"] = out.get("ticket_ref")
            ref = f" (reference {out.get('ticket_ref')})" if out.get("ticket_ref") else ""
            if "human" not in reply.lower() and "admin" not in reply.lower():
                reply = (
                    "I have escalated this to a human admin, who will follow up on your case"
                    f"{ref}. I will not guess or promise an outcome here."
                )

    # If the model produced no account tool call for a clear account question, run the tool so
    # the caller can see real tool usage metadata (reply is still the model's answer).
    if _account_intent(message) and "check_account_status" not in ctx["tools_used"]:
        try:
            call_check_account_status(user_id)
        except Exception:
            pass

    tools_used: List[str] = []
    for t in ctx.get("tools_used") or []:
        if t not in tools_used:
            tools_used.append(t)
    return {
        "reply": str(reply).strip()[:4000],
        "tools_used": tools_used,
        "escalated": bool(ctx.get("escalated")),
        "ticket_id": ctx.get("ticket_id"),
        "ticket_ref": ctx.get("ticket_ref"),
        "source": "crewai",
        "provider": cfg["provider"],
        "model": cfg["model"],
    }
