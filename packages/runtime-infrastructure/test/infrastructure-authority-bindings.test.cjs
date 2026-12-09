const assert = require("node:assert/strict");
const { test } = require("node:test");

const {
  createAuthorities,
  InfrastructureConsumerRegistryAdapter,
} = require("../dist/index.js");

const manifest = {
  id: "punto-cero-one",
  name: "Punto Cero One",
  version: "1.0.0",
  vertical: "community",
  entryPoint: "one",
  capabilities: ["community.feed", "workspace.access"],
};

function createInfrastructure() {
  const consumers = new Map([[manifest.id, manifest]]);
  const capabilities = new Set(manifest.capabilities);
  const registry = {
    get: (id) => consumers.get(id),
    exists: (id) => consumers.has(id),
    list: () => Array.from(consumers.values()),
  };
  const capabilityResolver = {
    resolve: (capability) => ({
      allowed: capabilities.has(capability),
      capability,
      reason: capabilities.has(capability) ? "ALLOW" : "DENY",
    }),
  };
  return { registry, capabilityResolver };
}

test("infrastructure consumer registry binding resolves registered consumer", async () => {
  const infrastructure = createInfrastructure();
  const adapter = new InfrastructureConsumerRegistryAdapter(
    infrastructure.registry,
  );

  const resolution = await adapter.getConsumer("punto-cero-one");

  assert.equal(resolution.resolved, true);
  assert.equal(resolution.consumerId, "punto-cero-one");
  assert.equal(resolution.status, "active");
});

test("infrastructure consumer registry binding denies unknown consumer", async () => {
  const infrastructure = createInfrastructure();
  const adapter = new InfrastructureConsumerRegistryAdapter(
    infrastructure.registry,
  );

  const resolution = await adapter.getConsumer("unknown-consumer");

  assert.equal(resolution.resolved, false);
  assert.equal(resolution.reason, "CONSUMER_NOT_REGISTERED");
});

test("infrastructure trust and capability authorities resolve certified values", async () => {
  const infrastructure = createInfrastructure();
  const authorities = createAuthorities({
    consumerRegistry: infrastructure.registry,
    capabilityResolver: infrastructure.capabilityResolver,
  });

  const trust = await authorities.consumerTrust.validate({
    requestId: "trust-request",
    credentialReference: "punto-cero-one",
  });
  const allowed = await authorities.capability.resolve({
    requestId: "capability-request",
    capabilityId: "workspace.access",
  });
  const denied = await authorities.capability.resolve({
    requestId: "capability-request",
    capabilityId: "unknown.permission",
  });

  assert.equal(trust.status, "resolved");
  assert.equal(trust.resolution.trustStatus, "trusted");
  assert.equal(trust.resolution.scopes.includes("runtime.execute"), true);
  assert.equal(allowed.status, "resolved");
  assert.equal(allowed.resolution.enabled, true);
  assert.equal(denied.status, "resolved");
  assert.equal(denied.resolution.enabled, false);
});
