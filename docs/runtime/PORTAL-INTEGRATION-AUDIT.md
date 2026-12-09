# Portal integration audit

Scope: `apps/portal/src` only. No Portal production code was changed.

`services/puntoCeroClient.ts` constructs an SDK client with an injected
Universal Adapter and delegates `getSystemContext`. If no adapter has been
configured it returns `undefined`. No call to `configurePuntoCeroClient` or
`getSystemContext` was found elsewhere in the audited Portal source, so this
is a potential integration path, not a demonstrated production flow.

No direct source import of Core Client, Runtime Infrastructure, or Runtime
Bridge was found. The consumer-boundary test checks literal source imports
in Portal and SDK; it does not prove package isolation or detect all aliases,
computed imports, transitive dependencies, or code outside the audited scope.
