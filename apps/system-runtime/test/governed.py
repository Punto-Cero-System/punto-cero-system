"""Local-only Core 02 interop. Uses Core's own test dependencies, never deployment providers."""
from dataclasses import asdict, replace
from datetime import datetime, timezone
import json
import os
import getpass
from pathlib import Path
import ssl
import subprocess
import tempfile
import threading

from authorization.contract import AuthorizationOutcome
from integration.tests.test_integration import _runtime_gobernado
from runtime_bridge.tests.test_governed import scope, governed, providers
from runtime_bridge.listener import create_governed_server


def run(directory):
    for name in ("localhost", "runtime"):
        subprocess.run([
            "openssl", "req", "-newkey", "rsa:2048", "-nodes", "-x509", "-days", "1",
            "-subj", f"/CN={name}", "-addext", f"subjectAltName=DNS:{name}",
            "-keyout", f"{name}.key", "-out", f"{name}.crt",
        ], cwd=directory, check=True, capture_output=True)
    trusted = ssl.PEM_cert_to_DER_cert((directory / "runtime.crt").read_text())
    mode = directory / "mode"
    mode.write_text("normal")
    original = governed.__wrapped__(scope.__wrapped__())
    allowed = set()

    def load(_):
        current = mode.read_text()
        core = replace(original.core, allow_evidence=lambda key: key in allowed and mode.read_text() != "forbidden")
        session = original.session
        if current == "revoked":
            session = replace(session, revoked=True)
        elif current == "expired":
            session = replace(session, expires_at=datetime(2000, 1, 1, tzinfo=timezone.utc))
        elif current == "tenant":
            session = replace(session, organization="b")
        elif current == "denied":
            core = replace(core, runtime=_runtime_gobernado(regla=AuthorizationOutcome.DENIED))
        elif current == "license":
            core = replace(core, licenses=core.licenses.revocar("l"))
        return replace(original, core=core, session=session)

    def record(_, result):
        allowed.update(item.evidencia.identificador for item in result.constancias)
        return True

    config = providers(original, verify_service=lambda peer: peer == trusted and mode.read_text() != "untrusted",
                       load_scope=load, record_execution=record)
    config.probes["session"] = lambda: mode.read_text() != "down"
    with create_governed_server(config, port=0, cert_file=directory / "localhost.crt",
                                 key_file=directory / "localhost.key",
                                 client_ca_file=directory / "runtime.crt") as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        origin = f"https://127.0.0.1:{server.server_port}"
        env = {key: value for key, value in os.environ.items()
               if not key.startswith(("CORE_", "RUNTIME_", "RENDER_", "PG"))}
        env.update(CORE_HTTP_ENDPOINT=origin, CORE_BRIDGE_URL=origin, CORE_HTTP_VERSION="1",
                   CORE_HTTP_ENVIRONMENT="development", CORE_TLS_SERVER_NAME="localhost",
                   CORE_TLS_CA_FILE=str(directory / "localhost.crt"),
                   CORE_TLS_CLIENT_CERT_FILE=str(directory / "runtime.crt"),
                   CORE_TLS_CLIENT_KEY_FILE=str(directory / "runtime.key"),
                   TEST_MODE_PATH=str(mode), TEST_OPERATION=json.dumps(asdict(original.core.execution)))
        if env.get("TEST_PG_SOCKET"):
            assert Path(env["TEST_PG_SOCKET"]).is_absolute()
            env.update(RUNTIME_DATABASE_HOST=env["TEST_PG_SOCKET"], RUNTIME_DATABASE_PORT="5432",
                       RUNTIME_DATABASE_NAME="postgres", RUNTIME_DATABASE_USER=getpass.getuser())
        try:
            subprocess.run(["node", "--test", str(Path(__file__).with_name("governed.integration.cjs"))],
                           env=env, check=True)
        finally:
            server.shutdown()


with tempfile.TemporaryDirectory() as directory:
    run(Path(directory))
