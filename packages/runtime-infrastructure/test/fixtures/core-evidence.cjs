const { RuntimeEvidenceAdapter } = require('../../dist/adapters/core-evidence/RuntimeEvidenceAdapter.js')

const evidence = {
  sessionEvidence: { fixture: 'session' },
  identityEvidence: { fixture: 'identity' },
  licenseEvidence: { fixture: 'license' },
  capabilityEvidence: { fixture: 'capability' },
  workspaceEvidence: { fixture: 'workspace' },
}

const evidenceDependencies = {
  provider: { getEvidence: async () => ({ status: 'available', evidence }) },
  adapter: new RuntimeEvidenceAdapter(),
  verifier: { verify: async ({ reference, domain }) => ({
    status: 'verified', verified: true, providerId: 'test-double',
    evidenceId: domain, reference, issuedAt: '2026-01-01T00:00:00.000Z',
  }) },
}

module.exports = { evidence, evidenceDependencies, testVerifier: evidenceDependencies.verifier }
