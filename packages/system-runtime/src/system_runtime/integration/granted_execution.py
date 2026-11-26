"""Grant-gated execution entry point; unsigned grants fail closed before dispatch."""
from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass
from typing import Any, Callable, Optional

from system_runtime.grant_verifier import GrantVerificationResult, GrantVerifier


@dataclass(frozen=True)
class ExecutionOutcome:
    success: bool
    execution_state: str
    result: Any = None
    error: Optional[str] = None


@dataclass(frozen=True)
class GrantExecutionResult:
    verification: GrantVerificationResult
    success: bool
    execution_state: str
    grant_id: Optional[str] = None
    result: Any = None
    error: Optional[str] = None


class GrantExecutionRuntime:
    """Verifies a grant before calling an explicitly injected neutral executor."""

    def __init__(
        self,
        verifier: GrantVerifier,
        executor: Callable[[Mapping[str, Any]], ExecutionOutcome],
        result_recorder: Callable[[GrantExecutionResult], None],
    ) -> None:
        if not callable(executor) or not callable(result_recorder):
            raise ValueError("An executor and result recorder must be configured")
        self._verifier = verifier
        self._executor = executor
        self._result_recorder = result_recorder

    def execute(self, request: Mapping[str, Any]) -> GrantExecutionResult:
        grant = request.get("execution_grant")
        verification = self._verifier.verify(grant, request)
        grant_id = grant.get("grant_id") if isinstance(grant, Mapping) else None

        if not verification.valid:
            result = GrantExecutionResult(
                verification=verification,
                success=False,
                execution_state="rejected",
                grant_id=grant_id if isinstance(grant_id, str) else None,
                error=verification.reason,
            )
            self._result_recorder(result)
            return result

        try:
            outcome = self._executor(request)
            if (
                not isinstance(outcome, ExecutionOutcome)
                or not isinstance(outcome.success, bool)
                or not isinstance(outcome.execution_state, str)
                or not outcome.execution_state.strip()
            ):
                raise TypeError("Executor must return an explicit ExecutionOutcome")
            result = GrantExecutionResult(
                verification=verification,
                success=outcome.success,
                execution_state=outcome.execution_state,
                grant_id=grant_id if isinstance(grant_id, str) else None,
                result=outcome.result,
                error=outcome.error,
            )
        except Exception:
            result = GrantExecutionResult(
                verification=verification,
                success=False,
                execution_state="error",
                grant_id=grant_id if isinstance(grant_id, str) else None,
                error="runtime_executor_failed",
            )

        self._result_recorder(result)
        return result