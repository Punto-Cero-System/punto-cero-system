# Runtime Contracts — Shared neutral contract layer

Shared neutral contracts between System Runtime (Python) and Universal Consumer Adapter (TypeScript).

## Structure

- schemas/ : JSON Schema files (language-neutral)
- python/ : Pydantic models (Python)
- typescript/ : TypeScript interfaces (TS)

## Principles

- No business logic
- No vertical logic (Legal/Medical/Business/One)
- No dependencies on System Runtime or Universal Adapter
- Neutral types only
- Versioned (contractVersion)

## Usage

Python:

    from runtime_contracts.python.models import RuntimeRequest, RuntimeResponse

TypeScript:

    import { RuntimeRequest, RuntimeResponse } from runtime-contracts/typescript/models;
