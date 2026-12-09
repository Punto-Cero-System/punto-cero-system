# System Runtime Environment Variables

## Server

| Variable | Default | Description |
|---|---|---|
| `RUNTIME_PORT` | `3456` | HTTP server port |
| `PORT` | `3456` | Fallback port (platform compatibility) |
| `RUNTIME_HOST` | `127.0.0.1` | Bind address (`0.0.0.0` in Docker) |
| `NODE_ENV` | — | Node environment mode |

## Core L1 Connection

| Variable | Default | Description |
|---|---|---|
| `CORE_HTTP_ENDPOINT` | — | Core L1 HTTP endpoint URL |
| `CORE_HTTP_VERSION` | — | Core protocol version |
| `CORE_HTTP_TIMEOUT` | `30000` | Request timeout (ms) |
| `CORE_HTTP_ENVIRONMENT` | — | `production` or `test` |
| `CORE_HTTP_ALLOW_INSECURE_LOOPBACK` | `false` | Allow HTTP loopback in `test` |

## TLS / mTLS (production only)

| Variable | Default | Description |
|---|---|---|
| `CORE_TLS_CA_FILE` | — | CA certificate file path |
| `CORE_TLS_SERVER_NAME` | — | TLS server name for verification |
| `CORE_TLS_CLIENT_CERT_FILE` | — | Client certificate (mTLS) |
| `CORE_TLS_CLIENT_KEY_FILE` | — | Client private key (mTLS) |

## Persistence (PostgreSQL)

| Variable | Default | Description |
|---|---|---|
| `RUNTIME_DATABASE_URL` | — | Connection string (`postgres://...`) |
| `RUNTIME_DATABASE_HOST` | — | Database host (alternative to URL) |
| `RUNTIME_DATABASE_PORT` | — | Database port |
| `RUNTIME_DATABASE_NAME` | — | Database name |
| `RUNTIME_DATABASE_USER` | — | Database user |
| `RUNTIME_DATABASE_PASSWORD` | — | Database password |

Use either `RUNTIME_DATABASE_URL` or the individual `RUNTIME_DATABASE_*` variables, not both.

## Health Endpoints

| Endpoint | Method | Description |
|---|---|---|
| `/health/live` | GET | Liveness probe — always 200 |
| `/health/ready` | GET | Readiness probe — 200 when composition is active |
| `/runtime/info` | GET | Service metadata |
| `/runtime/execute` | POST | Consumer integration endpoint |

## Production Gates

The `/health/ready` response includes a `gates` object showing which subsystems are active:

```
consumerRegistry, workspaceAdmission, capabilityValidation,
licenseValidation, authorization, trust, coreEndpoint, persistence
```
