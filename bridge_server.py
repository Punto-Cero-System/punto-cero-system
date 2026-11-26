"""Neutral development bridge endpoint.

This server has no Runtime executor configured. It accepts transport metadata
without inspecting consumer, capability, or vertical fields and never reports
synthetic execution success.
"""
import json
from http.server import HTTPServer, BaseHTTPRequestHandler

CONTRACT_VERSION = "1.0.0"


class BridgeHandler:
    def __call__(self, request):
        required = ("request_id", "execution_reference", "contract_version")
        for field in required:
            if field not in request:
                return {
                    "contract_version": CONTRACT_VERSION,
                    "success": False,
                    "execution_state": "error",
                    "error": "missing required transport field",
                }

        return {
            "contract_version": CONTRACT_VERSION,
            "success": False,
            "execution_id": request.get("request_id", ""),
            "execution_reference": request.get("execution_reference", ""),
            "execution_state": "unavailable",
            "error": "System Runtime executor is not configured",
        }


handler = BridgeHandler()


class HandlerHandler(BaseHTTPRequestHandler):
    def do_POST(self):
        try:
            content_length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(content_length).decode("utf-8")
            request = json.loads(body) if body else {}
            if not isinstance(request, dict):
                raise ValueError("request must be an object")
            response = handler(request)
            status = 200
        except (ValueError, TypeError, json.JSONDecodeError):
            response = {"success": False, "execution_state": "error", "error": "invalid request"}
            status = 400

        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(response).encode("utf-8"))

    def do_GET(self):
        if self.path == "/runtime/v1/health":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"status": "ok", "version": CONTRACT_VERSION}).encode("utf-8"))
        else:
            self.send_response(404)
            self.end_headers()

    def log_message(self, format, *args):
        pass


server = HTTPServer(("0.0.0.0", 8000), HandlerHandler)
print("Bridge Runtime escuchando en http://0.0.0.0:8000")
print("Presiona Ctrl+C para detener")
server.serve_forever()