// @ts-nocheck
/**
 * Punto Cero System Runtime Entry
 * Application runtime entry point.
 * Responsible only for bootstrapping the certified Runtime Platform.
 * FASE 79: extends HTTP layer with identity + consumer assertion endpoints.
 */

import http from "http";
import { RuntimeBootstrapImpl } from "punto-cero-runtime-platform";
import {
  findUserByEmail,
  findUserById,
  createSession,
  validateSession,
  destroySession,
} from "./identity-store";
import { issueConsumerAssertion } from "./assertion-issuer";

const PORT = process.env.PORT || 10000;

const CONSUMER_CAPABILITIES: Record<string, string[]> = {
  "punto-cero-legal": [
    "legal.execute",
    "legal.context.read",
    "legal.clients.read",
    "legal.clients.write",
    "legal.cases.read",
    "legal.cases.write",
    "legal.documents.read",
    "legal.documents.write",
  ],
  "punto-cero-medical": [
    "medical.execute",
    "medical.context.read",
    "medical.patients.read",
    "medical.patients.write",
    "medical.appointments.read",
    "medical.appointments.write",
  ],
  "punto-cero-business": [
    "business.execute",
    "business.context.read",
    "business.clients.read",
    "business.clients.write",
    "business.orders.read",
    "business.orders.write",
  ],
};

interface WorkspaceInfo {
  workspaceId: string;
  consumerId: string;
  vertical: string;
  capabilities: string[];
  licenseId: string;
  licenseActive: boolean;
}

function resolveWorkspaceForUser(identityId: string, profileType: string): WorkspaceInfo | null {
  const verticalMap: Record<string, { consumerId: string; licenseId: string }> = {
    legal: { consumerId: "punto-cero-legal", licenseId: "legal-enterprise-license" },
    medical: { consumerId: "punto-cero-medical", licenseId: "medical-enterprise-license" },
    business: { consumerId: "punto-cero-business", licenseId: "business-enterprise-license" },
    admin: { consumerId: "punto-cero-legal", licenseId: "legal-enterprise-license" },
  };
  const mapping = verticalMap[profileType];
  if (!mapping) return null;
  const caps = CONSUMER_CAPABILITIES[mapping.consumerId] ?? [];
  return {
    workspaceId: `ws-${profileType}-${identityId}`,
    consumerId: mapping.consumerId,
    vertical: profileType === "admin" ? "legal" : profileType,
    capabilities: caps,
    licenseId: mapping.licenseId,
    licenseActive: true,
  };
}

function sendJson(
  res: http.ServerResponse,
  status: number,
  body: Record<string, unknown>,
): void {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(body));
}

function setCors(res: http.ServerResponse): void {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
}

function readBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > 65536) {
        reject(new Error("request_too_large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const text = Buffer.concat(chunks).toString("utf8");
        resolve(text.length > 0 ? (JSON.parse(text) as Record<string, unknown>) : {});
      } catch {
        reject(new Error("invalid_json"));
      }
    });
    req.on("error", () => reject(new Error("read_failed")));
  });
}

function extractToken(req: http.IncomingMessage): string | null {
  const header = req.headers["authorization"];
  if (typeof header === "string" && header.startsWith("Bearer ")) {
    return header.slice(7);
  }
  return null;
}

function handleLogin(req: http.IncomingMessage, res: http.ServerResponse): void {
  readBody(req)
    .then((body) => {
      const email = typeof body.email === "string" ? body.email : "";
      const password = typeof body.password === "string" ? body.password : "";
      if (!email || !password) {
        sendJson(res, 400, { error: "email_and_password_required" });
        return;
      }
      const user = findUserByEmail(email);
      if (!user || user.password !== password) {
        sendJson(res, 401, { error: "invalid_credentials" });
        return;
      }
      const token = createSession(user.identityId);
      sendJson(res, 200, {
        token,
        identity: {
          identityId: user.identityId,
          email: user.email,
          name: user.name,
          profileType: user.profileType,
          role: user.role,
        },
      });
    })
    .catch(() => sendJson(res, 400, { error: "invalid_request" }));
}

function handleMe(req: http.IncomingMessage, res: http.ServerResponse): void {
  const token = extractToken(req);
  if (!token) {
    sendJson(res, 401, { error: "no_token" });
    return;
  }
  const identityId = validateSession(token);
  if (!identityId) {
    sendJson(res, 401, { error: "invalid_session" });
    return;
  }
  const user = findUserById(identityId);
  if (!user) {
    sendJson(res, 404, { error: "identity_not_found" });
    return;
  }
  sendJson(res, 200, {
    identity: {
      identityId: user.identityId,
      email: user.email,
      name: user.name,
      profileType: user.profileType,
      role: user.role,
    },
  });
}

function handleLogout(req: http.IncomingMessage, res: http.ServerResponse): void {
  const token = extractToken(req);
  if (token) destroySession(token);
  sendJson(res, 200, { status: "ok" });
}

function handleConsumerAssertion(
  req: http.IncomingMessage,
  res: http.ServerResponse,
): void {
  const sessionToken = extractToken(req);
  if (!sessionToken) {
    sendJson(res, 401, { error: "no_token" });
    return;
  }
  const identityId = validateSession(sessionToken);
  if (!identityId) {
    sendJson(res, 401, { error: "invalid_session" });
    return;
  }
  const user = findUserById(identityId);
  if (!user) {
    sendJson(res, 404, { error: "identity_not_found" });
    return;
  }

  readBody(req)
    .then((body) => {
      const consumerId = typeof body.consumerId === "string" ? body.consumerId : "";
      if (!consumerId) {
        sendJson(res, 400, { error: "consumerId_required" });
        return;
      }

      const capabilities = CONSUMER_CAPABILITIES[consumerId];
      if (!capabilities) {
        sendJson(res, 404, { error: "consumer_not_registered" });
        return;
      }

      const workspaceId = `ws-${consumerId.replace("punto-cero-", "")}-${identityId}`;

      try {
        const assertion = issueConsumerAssertion({
          identityId: user.identityId,
          email: user.email,
          consumerId,
          workspaceId,
          capabilities,
        });
        sendJson(res, 200, { assertion, consumerId, workspaceId });
      } catch (err) {
        sendJson(res, 503, {
          error: "assertion_issuer_not_configured",
          message: err instanceof Error ? err.message : "unknown",
        });
      }
    })
    .catch(() => sendJson(res, 400, { error: "invalid_request" }));
}

function handleWorkspaceResolve(req: http.IncomingMessage, res: http.ServerResponse): void {
  const sessionToken = extractToken(req);
  if (!sessionToken) {
    sendJson(res, 401, { error: "no_token" });
    return;
  }
  const identityId = validateSession(sessionToken);
  if (!identityId) {
    sendJson(res, 401, { error: "invalid_session" });
    return;
  }
  const user = findUserById(identityId);
  if (!user) {
    sendJson(res, 404, { error: "identity_not_found" });
    return;
  }
  const workspace = resolveWorkspaceForUser(identityId, user.profileType);
  if (!workspace) {
    sendJson(res, 404, { error: "no_workspace_for_profile" });
    return;
  }
  sendJson(res, 200, {
    workspace,
    identity: {
      identityId: user.identityId,
      email: user.email,
      name: user.name,
      profileType: user.profileType,
      role: user.role,
    },
  });
}

function handleConsumersList(_req: http.IncomingMessage, res: http.ServerResponse): void {
  const consumers = Object.entries(CONSUMER_CAPABILITIES).map(([id, caps]) => ({
    consumerId: id,
    name: id.replace("punto-cero-", "Punto Cero ").replace(/(^|\s)\S/g, (c) => c.toUpperCase()),
    vertical: id.replace("punto-cero-", ""),
    capabilities: caps,
    status: "active",
  }));
  sendJson(res, 200, { consumers });
}

async function startServer(): Promise<void> {
  const server = http.createServer((req, res) => {
    const url = req.url ?? "/";
    const method = req.method ?? "GET";

    setCors(res);

    if (method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    if (method === "GET" && url === "/health") {
      sendJson(res, 200, { status: "ok", service: "punto-cero-system-runtime" });
      return;
    }

    if (method === "POST" && url === "/identity/login") {
      handleLogin(req, res);
      return;
    }

    if (method === "GET" && url === "/identity/me") {
      handleMe(req, res);
      return;
    }

    if (method === "POST" && url === "/identity/logout") {
      handleLogout(req, res);
      return;
    }

    if (method === "POST" && url === "/identity/consumer-assertion") {
      handleConsumerAssertion(req, res);
      return;
    }

    if (method === "GET" && url === "/workspace/resolve") {
      handleWorkspaceResolve(req, res);
      return;
    }

    if (method === "GET" && url === "/consumers") {
      handleConsumersList(req, res);
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "not_found" }));
  });

  server.listen(PORT, () => {
    console.log(`Runtime HTTP server listening on port ${PORT}`);
  });
}

async function main(): Promise<void> {
  console.log("Punto Cero System Runtime starting...");

  const bootstrap = new RuntimeBootstrapImpl({
    async initialize() {
      console.log("Runtime Platform initialized");
    },

    async shutdown() {
      console.log("Runtime Platform shutdown");
    },

    get storage() {
      return {};
    },

    get builder() {
      return {};
    },

    get factory() {
      return {};
    }
  });

  await bootstrap.initialize();

  await startServer();

  console.log("Punto Cero System Runtime running");
}

main().catch((error) => {
  console.error("Runtime startup failed", error);
  process.exit(1);
});
