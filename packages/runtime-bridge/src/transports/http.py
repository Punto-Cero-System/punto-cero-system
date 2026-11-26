"""HTTP REST Transport — Punto Cero System (BLOQUE 9B.3).

Transporte HTTP REST (hardened, dev/test + estructura para produccion).
Solo biblioteca estandar (http.server). Sin logica de negocio. Sin verticales.
"""
from __future__ import annotations

import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any, Dict, Optional
from urllib.parse import urlparse

try:
    from .config import CONTRACT_VERSION, HttpTransportConfig, MAX_PAYLOAD_BYTES
except ImportError:  # pragma: no cover
    try:
        from transports.config import CONTRACT_VERSION, HttpTransportConfig, MAX_PAYLOAD_BYTES  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        from runtime_bridge.transports.config import CONTRACT_VERSION, HttpTransportConfig, MAX_PAYLOAD_BYTES  # type: ignore[no-redef]
try:
    from ..bridge.contract import BridgeRequest, BridgeResponse, RuntimeBridge
except ImportError:  # pragma: no cover
    try:
        from bridge.contract import BridgeRequest, BridgeResponse, RuntimeBridge  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        from runtime_bridge.bridge.contract import BridgeRequest, BridgeResponse, RuntimeBridge  # type: ignore[no-redef]
try:
    from ..bridge.errors import BridgeExecutionError, BridgeValidationError
except ImportError:  # pragma: no cover
    try:
        from bridge.errors import BridgeExecutionError, BridgeValidationError  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        from runtime_bridge.bridge.errors import BridgeExecutionError, BridgeValidationError  # type: ignore[no-redef]



class HTTPTransport:
    """Transporte HTTP REST del Runtime Bridge (hardened)."""

    def __init__(
        self,
        bridge: RuntimeBridge,
        config: Optional[HttpTransportConfig] = None,
    ) -> None:
        self._bridge = bridge
        self._config = config or HttpTransportConfig()

    @property
    def config(self) -> HttpTransportConfig:
        return self._config

    def send(self, request: BridgeRequest) -> BridgeResponse:
        """Envia una solicitud al bridge (in-process, fail-closed)."""
        try:
            return self._bridge.execute(request)
        except Exception:
            return BridgeResponse(
                contract_version=request.contract_version,
                success=False,
                execution_reference=request.execution_reference,
                execution_state="error",
                error="http transport failed",
            )

    def health(self):
        return self._bridge.health()

    def version(self) -> str:
        return self._bridge.version()

    def make_handler(self):
        """Crea un handler HTTP para el servidor (dev/test)."""
        bridge = self._bridge
        config = self._config

        class Handler(BaseHTTPRequestHandler):
            def _send_json(self, status: int, body: Dict[str, Any]) -> None:
                data = json.dumps(body).encode("utf-8")
                self.send_response(status)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

            def do_POST(self) -> None:  # noqa: N802
                parsed = urlparse(self.path)
                if parsed.path != "/runtime/v1/execute":
                    self._send_json(404, {"error": "not found"})
                    return
                # Validar version de contrato en header
                header_version = self.headers.get("X-Contract-Version")
                if header_version is not None and header_version != config.contract_version:
                    self._send_json(400, {"error": "contract version mismatch"})
                    return
                try:
                    length = int(self.headers.get("Content-Length", "0"))
                except (ValueError, TypeError):
                    self._send_json(400, {"error": "invalid content-length"})
                    return
                if length > config.max_payload_bytes:
                    self._send_json(413, {"error": "payload too large"})
                    return
                try:
                    raw = self.rfile.read(length) if length > 0 else b"{}"
                    body = json.loads(raw.decode("utf-8")) if raw else {}
                except Exception:
                    self._send_json(400, {"error": "invalid json"})
                    return
                if not isinstance(body, dict):
                    self._send_json(400, {"error": "payload must be object"})
                    return
                try:
                    req = BridgeRequest(
                        contract_version=str(body.get("contract_version", config.contract_version)),
                        request_id=str(body.get("request_id", "")),
                        execution_reference=str(body.get("execution_reference", "")),
                        payload=body.get("payload", {}) or {},
                        consumer_id=body.get("consumer_id"),
                        consumer_type=body.get("consumer_type"),
                        identity_reference=body.get("identity_reference"),
                        organization_reference=body.get("organization_reference"),
                        workspace_reference=body.get("workspace_reference"),
                        capability_reference=body.get("capability_reference"),
                        action=body.get("action"),
                        timestamp=body.get("timestamp"),
                        execution_grant=body.get("execution_grant"),
                    )
                except Exception:
                    self._send_json(400, {"error": "invalid request"})
                    return
                if not req.request_id or not req.execution_reference:
                    self._send_json(400, {"error": "missing required fields"})
                    return
                # Validar version del payload
                if req.contract_version != config.contract_version:
                    self._send_json(400, {"error": "contract version mismatch"})
                    return
                try:
                    resp = bridge.execute(req)
                except Exception:
                    self._send_json(500, {"error": "internal error"})
                    return
                self._send_json(200, {
                    "contract_version": resp.contract_version,
                    "success": resp.success,
                    "execution_reference": resp.execution_reference,
                    "execution_state": resp.execution_state,
                    "error": resp.error,
                })

            def do_GET(self) -> None:  # noqa: N802
                parsed = urlparse(self.path)
                if parsed.path == "/runtime/v1/health":
                    h = bridge.health()
                    self._send_json(200, {"status": h.status, "version": h.version})
                elif parsed.path == "/runtime/v1/version":
                    self._send_json(200, {"version": bridge.version()})
                else:
                    self._send_json(404, {"error": "not found"})

            def log_message(self, format, *args):  # noqa: A002
                pass

        return Handler

    def serve(self) -> ThreadingHTTPServer:
        """Inicia un servidor HTTP (bloqueante). Para dev/test."""
        handler = self.make_handler()
        server = ThreadingHTTPServer((self._config.host, self._config.port), handler)
        self._server = server
        return server


__all__ = ["HTTPTransport", "CONTRACT_VERSION"]
