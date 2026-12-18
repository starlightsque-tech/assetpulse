"""Local no-network tests for the CrewAI bridge: imports, config, tool request shapes,
and (if FastAPI TestClient is available) auth + 503 behaviour."""
import json
import os
import sys
import unittest
from unittest import mock

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import crew  # noqa: E402


class CrewBridgeLocalTests(unittest.TestCase):
    def test_imports_and_knowledge(self):
        self.assertTrue(callable(crew.handle_offline_chat))
        self.assertTrue(crew.CREWAI_AVAILABLE or crew.Agent is None)
        rules = crew.load_bundled_rules()
        self.assertIn("WAB", rules)
        self.assertIn("escalate_to_admin", rules)
        self.assertGreater(len(rules), 1000)
        for name in ("check_account_status", "escalate_to_admin", "knowledge_base"):
            self.assertTrue(hasattr(crew, name), name)

    def test_llm_config_providers(self):
        with mock.patch.dict(os.environ, {}, clear=True):
            self.assertIsNone(crew.llm_config())
        with mock.patch.dict(os.environ, {
            "CLOUDFLARE_ACCOUNT_ID": "acct123",
            "CLOUDFLARE_API_TOKEN": "cf-token",
        }, clear=True):
            cfg = crew.llm_config()
            self.assertEqual(cfg["provider"], "cloudflare")
            self.assertEqual(cfg["base_url"], "https://api.cloudflare.com/client/v4/accounts/acct123/ai/v1")
            self.assertEqual(cfg["model"], "@cf/meta/llama-3.3-70b-instruct-fp8-fast")
        with mock.patch.dict(os.environ, {"OPENAI_API_KEY": "sk-test"}, clear=True):
            cfg = crew.llm_config()
            self.assertEqual(cfg["provider"], "openai")
            self.assertEqual(cfg["model"], "gpt-4o-mini")
        with mock.patch.dict(os.environ, {"GROQ_API_KEY": "gsk-test"}, clear=True):
            cfg = crew.llm_config()
            self.assertEqual(cfg["provider"], "groq")

    def test_account_status_request_shape(self):
        captured = {}
        def fake_post(path, payload, timeout=12.0):
            captured["path"] = path
            captured["payload"] = payload
            return {"ok": True, "user": {"id": 7, "tier": "premium"}, "balances": {"wab": 10}}
        with mock.patch.object(crew, "_post_worker", side_effect=fake_post):
            out = crew.call_check_account_status(7)
            self.assertEqual(captured["path"], "/api/internal/crew/account-status")
            self.assertEqual(captured["payload"], {"user_id": 7})
            self.assertTrue(out["ok"])
            self.assertEqual(json.loads(crew._tool_check_account_status("7"))["user"]["id"], 7)

    def test_escalate_request_shape_and_ctx(self):
        captured = {}
        def fake_post(path, payload, timeout=12.0):
            captured["path"] = path
            captured["payload"] = payload
            return {"ok": True, "ticket_id": 42, "ticket_ref": "AP-20261218-00042"}
        ctx = {"tools_used": [], "escalated": False, "ticket_id": None, "ticket_ref": None}
        token = crew._TOOL_CTX.set(ctx)
        try:
            with mock.patch.object(crew, "_post_worker", side_effect=fake_post):
                out = crew.call_escalate_to_admin(9, "Manual balance override requested", "high")
        finally:
            crew._TOOL_CTX.reset(token)
        self.assertEqual(captured["path"], "/api/internal/crew/escalate")
        self.assertEqual(captured["payload"]["user_id"], 9)
        self.assertEqual(captured["payload"]["priority"], "high")
        self.assertIn("Manual balance override", captured["payload"]["issue_summary"])
        self.assertTrue(out["ok"])
        self.assertTrue(ctx["escalated"])
        self.assertEqual(ctx["ticket_id"], 42)
        self.assertIn("escalate_to_admin", ctx["tools_used"])

    def test_worker_error_is_graceful(self):
        with mock.patch.object(crew, "_post_worker", return_value={"ok": False, "error": "HTTP 503"}):
            out = json.loads(crew._tool_check_account_status(1))
            self.assertFalse(out["ok"])
            out2 = json.loads(crew._tool_escalate_to_admin(1, "x", "normal"))
            self.assertFalse(out2["ok"])

    def test_handle_without_llm_raises_unavailable(self):
        with mock.patch.dict(os.environ, {}, clear=True):
            with self.assertRaises(crew.CrewUnavailableError):
                crew.handle_offline_chat(1, "What is my balance?")

    def test_fastapi_contract_if_installed(self):
        try:
            from fastapi.testclient import TestClient
            import server
        except Exception as exc:
            self.skipTest(f"fastapi/httpx TestClient not installed: {exc}")
        client = TestClient(server.app)
        r = client.get("/health")
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.json()["ok"])
        # missing secret configured -> 503, never open
        with mock.patch.dict(os.environ, {}, clear=True):
            r = client.post("/handle_offline_chat", json={"user_id": 1, "user_message": "hi"})
            self.assertEqual(r.status_code, 503)
        # secret configured but wrong -> 401
        with mock.patch.dict(os.environ, {"CREWAI_BRIDGE_SECRET": "s3cret"}, clear=True):
            r = client.post("/handle_offline_chat", json={"user_id": 1, "user_message": "hi"}, headers={"X-Crew-Secret": "nope"})
            self.assertEqual(r.status_code, 401)
            # correct secret but no LLM key -> clear 503 JSON
            r = client.post("/handle_offline_chat", json={"user_id": 1, "user_message": "hi"}, headers={"X-Crew-Secret": "s3cret"})
            self.assertEqual(r.status_code, 503)
            self.assertEqual(r.json().get("code"), "NO_LLM_KEY")


if __name__ == "__main__":
    unittest.main(verbosity=2)
