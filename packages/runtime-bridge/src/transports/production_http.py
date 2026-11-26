"""Production HTTP Transport — Punto Cero System (BLOQUE 9B.5).

Transporte HTTP REST con pipeline de produccion:
Security -> Contract Version -> Rate Limit -> Validation -> Execution -> Observability.
Solo biblioteca estandar. Sin logica de negocio. Sin verticales.
"""
from __future__ import annotations

import json
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any, Dict, Optional
from urllib.parse import urlparse

try:
    from .config import CONTRACT_VERSION, HttpTransportConfig
except ImportError:  # pragma: no cover
    try:
        from transports.config import CONTRACT_VERSION, HttpTransportConfig  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        from runtime_bridge.transports.config import CONTRACT_VERSION, HttpTransportConfig  # type: ignore[no-redef]
try:
    from .production_config import ProductionTransportConfig
except ImportError:  # pragma: no cover
    try:
        from transports.production_config import ProductionTransportConfig  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        from runtime_bridge.transports.production_config import ProductionTransportConfig  # type: ignore[no-redef]

try:
    from .rate_limit import RateLimiter
except ImportError:  # pragma: no cover
    try:
        from transports.rate_limit import RateLimiter  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        from runtime_bridge.transports.rate_limit import RateLimiter  # type: ignore[no-redef]

try:
    from .security import validate_contract_version, validate_headers
except ImportError:  # pragma: no cover
    try:
        from transports.security import validate_contract_version, validate_headers  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        from runtime_bridge.transports.security import validate_contract_version, validate_headers  # type: ignore[no-redef]

try:
    from .http import HTTPTransport
except ImportError:  # pragma: no cover
    try:
        from transports.http import HTTPTransport  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        from runtime_bridge.transports.http import HTTPTransport  # type: ignore[no-redef]
try:
    from ..bridge.contract import BridgeRequest, BridgeResponse, RuntimeBridge
except ImportError:  # pragma: no cover
    try:
        from bridge.contract import BridgeRequest, BridgeResponse, RuntimeBridge  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        from runtime_bridge.bridge.contract import BridgeRequest, BridgeResponse, RuntimeBridge  # type: ignore[no-redef]
try:
    from ..bridge.errors import BridgeExecutionError
except ImportError:  # pragma: no cover
    try:
        from bridge.errors import BridgeExecutionError  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        from runtime_bridge.bridge.errors import BridgeExecutionError  # type: ignore[no-redef]
try:
    from ..observability.transport_event import build_event
except ImportError:  # pragma: no cover
    try:
        from observability.transport_event import build_event  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        from runtime_bridge.observability.transport_event import build_event  # type: ignore[no-redef]


class ProductionHTTPTransport(HTTPTransport):
    """Transporte HTTP REST con pipeline de produccion."""

    def __init__(
        self,
        bridge: RuntimeBridge,
        config: Optional[ProductionTransportConfig] = None,
        rate_limiter: Optional[RateLimiter] = None,
    ) -> None:
        super().__init__(bridge, config=None)
        self._prod_config = config or ProductionTransportConfig()
        self._rate_limiter = rate_limiter or RateLimiter(
            rate=self._prod_config.rate_limit_rps,
            burst=self._prod_config.rate_limit_burst,
        )
        # Override config for HTTPTransport base (host/port/timeout)
        from .config import HttpTransportConfig
        self._config = HttpTransportConfig(
            host=self._prod_config.host,
            port=self._prod_config.port,
            timeout=self._prod_config.timeout,
            max_payload_bytes=self._prod_config.max_payload_bytes,
            contract_version=self._prod_config.contract_version,
        )

    @property
    def prod_config(self) -> ProductionTransportConfig:
        return self._prod_config

    def make_handler(self):
        bridge = self._bridge
        config = self._config
        prod_config = self._prod_config
        rate_limiter = self._rate_limiter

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
                # 1. Security: rate limit
                client_key = self.client_address[0] if self.client_address else "unknown"
                if not rate_limiter.allow(client_key):
                    self._send_json(429, {"error": "rate limit exceeded"})
                    return
                # 2. Security: headers
                headers = {k: v for k, v in self.headers.items()}
                if not validate_headers(headers):
                    self._send_json(400, {"error": "missing required headers"})
                    return
                header_version = headers.get("X-Contract-Version")
                if header_version is not None and not validate_contract_version(
                    header_version, config.contract_version
                ):
                    self._send_json(400, {"error": "contract version mismatch"})
                    return
                # 3. Payload size
                try:
                    length = int(self.headers.get("Content-Length", "0"))
                except (ValueError, TypeError):
                    self._send_json(400, {"error": "invalid content-length"})
                    return
                if length > config.max_payload_bytes:
                    self._send_json(413, {"error": "payload too large"})
                    return
                # 4. Parse JSON
                try:
                    raw = self.rfile.read(length) if length > 0 else b"{}"
                    body = json.loads(raw.decode("utf-8")) if raw else {}
                except Exception:
                    self._send_json(400, {"error": "invalid json"})
                    return
                if not isinstance(body, dict):
                    self._send_json(400, {"error": "payload must be object"})
                    return
                # 5. BridgeRequest validation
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
                if not validate_contract_version(req.contract_version, config.contract_version):
                    self._send_json(400, {"error": "contract version mismatch"})
                    return
                # 6. TLS validation (if enabled)
                if not prod_config.validate_tls():
                    self._send_json(503, {"error": "tls not configured"})
                    return
                # 7. Execution
                timestamp = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
                try:
                    resp = bridge.execute(req)
                except Exception:
                    self._send_json(500, {"error": "internal error"})
                    return
                # 8. Observability (non-fatal)
                try:
                    build_event(
                        request_id=req.request_id,
                        execution_reference=req.execution_reference,
                        transport_status="completed" if resp.success else "failed",
                        timestamp=timestamp,
                        metadata={"execution_state": resp.execution_state},
                    )
                except Exception:
                    pass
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
        handler = self.make_handler()
        server = ThreadingHTTPServer((self._prod_config.host, self._prod_config.port), handler)
        self._server = server
        return server


__all__ = ["ProductionHTTPTransport", "CONTRACT_VERSION"]
