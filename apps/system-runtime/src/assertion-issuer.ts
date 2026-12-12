import * as crypto from "node:crypto";

const ISSUER = "urn:punto-cero:runtime";
const ASSERTION_TTL_SECONDS = 120;

interface ConsumerAssertionClaims {
  iss: string;
  aud: string;
  sub: string;
  email: string;
  workspaceId: string;
  consumerId: string;
  capabilities: string[];
  iat: number;
  exp: number;
  jti: string;
}

function base64url(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input) : input;
  return buf.toString("base64url");
}

function getSecret(): string {
  const secret = process.env.RUNTIME_ASSERTION_SECRET;
  if (!secret) {
    throw new Error("RUNTIME_ASSERTION_SECRET is not configured");
  }
  return secret;
}

export function issueConsumerAssertion(params: {
  identityId: string;
  email: string;
  consumerId: string;
  workspaceId: string;
  capabilities: string[];
}): string {
  const secret = getSecret();
  const now = Math.floor(Date.now() / 1000);

  const claims: ConsumerAssertionClaims = {
    iss: ISSUER,
    aud: `urn:punto-cero:${params.consumerId.replace("punto-cero-", "")}`,
    sub: params.identityId,
    email: params.email,
    workspaceId: params.workspaceId,
    consumerId: params.consumerId,
    capabilities: params.capabilities,
    iat: now,
    exp: now + ASSERTION_TTL_SECONDS,
    jti: crypto.randomUUID(),
  };

  const header = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64url(JSON.stringify(claims));
  const signature = crypto
    .createHmac("sha256", secret)
    .update(`${header}.${payload}`)
    .digest("base64url");

  return `${header}.${payload}.${signature}`;
}
