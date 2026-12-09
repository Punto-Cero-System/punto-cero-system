# SDK consumer contract audit

Scope: `packages/sdk/src` only. No SDK production code was changed.

`PuntoCeroClient` accepts an injected `RuntimeUniversalAdapter`. Its context,
consumer, workspace and capability clients delegate to adapter context helpers;
the SDK does not implement evidence or Authority verification. Caller fields
remain data and an injected double is not an authorization source.

The actual Entry context-resolution helpers reject calls without the complete
consumer Authority envelope. Consequently the SDK's helper delegation is
not proof that an authenticated end-to-end production context lookup works.
HTTP currently discards `initialContext`; it is not a trusted context transport.

No direct source import of Core Client, Runtime Infrastructure or Runtime
Bridge was found. The source-import test only covers literal imports in Portal
and SDK, not indirect access, aliases, computed imports or package enforcement.
