"""Registry Models — Punto Cero System (Core L1 + System Layer + Vertical).

Declarative records for the isolated Punto Cero System Core registries.

MIGRACION DESDE LEGAL:
    Este archivo contiene la separacion arquitectonica entre Core L1,
    System Layer y Vertical:

    CORE L1 (universal):
        - RegistryModel (base model con validacion de identificadores y metadata)
        - ExternalReference (referencia externa universal)
        - IdentityRecord (registro de identidad universal)
        - WorkspaceRecord (registro de workspace universal)
        - MembershipRecord (registro de membresia universal)
        - CoreRegistrySnapshot (snapshot del registry universal)

    SYSTEM LAYER (system-specific):
        - TenantRecord (registro de tenant - consume Core L1)
        - VerticalRecord (catálogo de verticales soportadas)

    VERTICAL (vertical-specific):
        - SpecialtyRecord (registro de especialidades - medical/legal specific)
        - SpecialtyId (Literal de especialidades médicas)

    Separacion de constantes:
        CORE_REGISTRY_TYPES / SYSTEM_REGISTRY_TYPES / VERTICAL_REGISTRY_TYPES

Estos modelos validan registry data only. They do not resolve user context,
authenticate identities, or make access-control decisions.
"""
from __future__ import annotations

import re
from typing import Annotated, Literal, Optional, Tuple

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


IdentityStatus = Literal["CREATED", "ACTIVE", "SUSPENDED", "ARCHIVED"]
TenantStatus = Literal["CREATED", "ACTIVE", "SUSPENDED", "ARCHIVED"]
WorkspaceStatus = Literal["CREATED", "ACTIVE", "PAUSED", "ARCHIVED"]
MembershipStatus = Literal["PROPOSED", "ACTIVE", "SUSPENDED", "ENDED"]
CatalogStatus = Literal["PROPOSED", "ACTIVE", "DEPRECATED"]
VerticalId = Literal["legal", "medical"]
SpecialtyId = Literal["medicine", "dentistry", "nursing", "psychology"]
SourceSystem = Literal["one", "legal", "medical"]
Relationship = Literal["owner", "administrator", "member"]
MetadataKey = Literal["schema_version", "source_version", "mapping_version"]

_ID_PATTERN = re.compile(r"^[a-z0-9][a-z0-9_.:-]{0,126}$")
_VERSION_PATTERN = re.compile(r"^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$")
_Id = Annotated[str, Field(min_length=2, max_length=127)]
_Metadata = dict[MetadataKey, str]


# -- Constantes de separacion arquitectonica -----------------------------

CORE_REGISTRY_TYPES = [
    "RegistryModel", "ExternalReference", "IdentityRecord",
    "WorkspaceRecord", "MembershipRecord", "CoreRegistrySnapshot",
]

SYSTEM_REGISTRY_TYPES = [
    "TenantRecord", "VerticalRecord",
]

VERTICAL_REGISTRY_TYPES = [
    "SpecialtyRecord", "SpecialtyId",
]


class RegistryModel(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    @field_validator(
        "identity_id",
        "tenant_id",
        "owner_identity_id",
        "parent_tenant_id",
        "workspace_id",
        "vertical_id",
        "membership_id",
        "specialty_id",
        mode="before",
        check_fields=False,
    )
    @classmethod
    def _validate_identifier(cls, value):
        if value is None:
            return value
        if not isinstance(value, str):
            raise ValueError("registry identifiers must be strings")
        normalized = value.strip()
        if not _ID_PATTERN.fullmatch(normalized):
            raise ValueError("registry identifier has invalid format")
        return normalized

    @field_validator("metadata", check_fields=False)
    @classmethod
    def _validate_metadata(cls, value):
        if not isinstance(value, dict):
            raise ValueError("metadata must be an allowlisted mapping")
        for key, item in value.items():
            if key not in {"schema_version", "source_version", "mapping_version"}:
                raise ValueError(f"metadata key is not allowed: {key}")
            if not isinstance(item, str) or not item.strip() or len(item) > 64:
                raise ValueError("metadata values must be non-empty technical strings")
        return value


class ExternalReference(RegistryModel):
    source_system: SourceSystem
    external_id: str = Field(min_length=1, max_length=256)
    status: Literal["ACTIVE", "INACTIVE"] = "ACTIVE"

    @field_validator("external_id")
    @classmethod
    def _normalize_external_id(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("external_id is required")
        return value


class IdentityRecord(RegistryModel):
    identity_id: _Id
    external_references: Tuple[ExternalReference, ...] = ()
    status: IdentityStatus = "CREATED"
    metadata: _Metadata = Field(default_factory=dict)

    @model_validator(mode="after")
    def _unique_external_references(self) -> "IdentityRecord":
        refs = [(ref.source_system, ref.external_id) for ref in self.external_references]
        if len(refs) != len(set(refs)):
            raise ValueError("identity external references must be unique")
        return self


class TenantRecord(RegistryModel):
    tenant_id: _Id
    owner_identity_id: Optional[str] = None
    parent_tenant_id: Optional[str] = None
    status: TenantStatus = "CREATED"
    metadata: _Metadata = Field(default_factory=dict)


class WorkspaceRecord(RegistryModel):
    workspace_id: _Id
    tenant_id: _Id
    status: WorkspaceStatus = "CREATED"
    metadata: _Metadata = Field(default_factory=dict)


class MembershipRecord(RegistryModel):
    membership_id: _Id
    identity_id: _Id
    workspace_id: _Id
    relationship: Relationship = "member"
    status: MembershipStatus = "PROPOSED"
    metadata: _Metadata = Field(default_factory=dict)

# -- Vertical: Specialty (medical/legal specific) -----------------------

class SpecialtyRecord(RegistryModel):
    specialty_id: _Id
    aliases: Tuple[str, ...] = ()
    status: CatalogStatus = "PROPOSED"
    metadata: _Metadata = Field(default_factory=dict)


# -- System Layer: Vertical catalog ------------------------------------

class VerticalRecord(RegistryModel):
    vertical_id: VerticalId
    status: CatalogStatus = "PROPOSED"
    metadata: _Metadata = Field(default_factory=dict)


# -- Core L1: Registry snapshot ---------------------------------------

class CoreRegistrySnapshot(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    identities: Tuple[IdentityRecord, ...] = ()
    tenants: Tuple[TenantRecord, ...] = ()
    workspaces: Tuple[WorkspaceRecord, ...] = ()
    memberships: Tuple[MembershipRecord, ...] = ()
    specialties: Tuple[SpecialtyRecord, ...] = ()
    verticals: Tuple[VerticalRecord, ...] = ()

    @model_validator(mode="after")
    def _validate_integrity(self) -> "CoreRegistrySnapshot":
        identities = {record.identity_id: record for record in self.identities}
        tenants = {record.tenant_id: record for record in self.tenants}
        workspaces = {record.workspace_id: record for record in self.workspaces}

        for membership in self.memberships:
            if membership.identity_id not in identities:
                raise ValueError("membership references unknown identity")
            if membership.workspace_id not in workspaces:
                raise ValueError("membership references unknown workspace")

        for workspace in self.workspaces:
            if workspace.tenant_id not in tenants:
                raise ValueError("workspace references unknown tenant")

        for tenant in self.tenants:
            if tenant.owner_identity_id and tenant.owner_identity_id not in identities:
                raise ValueError(f"tenant references unknown owner identity: {tenant.owner_identity_id}")
            if tenant.parent_tenant_id and tenant.parent_tenant_id not in tenants:
                raise ValueError(f"tenant references unknown parent: {tenant.parent_tenant_id}")

        for tenant in self.tenants:
            visited = {tenant.tenant_id}
            parent_id = tenant.parent_tenant_id
            while parent_id is not None:
                parent = tenants.get(parent_id)
                if parent is None:
                    break
                if parent_id in visited:
                    raise ValueError("tenant hierarchy contains a cycle")
                visited.add(parent_id)
                parent_id = parent.parent_tenant_id

        for specialty in self.specialties:
            for alias in specialty.aliases:
                if alias in {s.specialty_id for s in self.specialties} and alias != specialty.specialty_id:
                    raise ValueError("specialty alias collides with canonical ID")
        return self

    @staticmethod
    def _unique_index(records, key: str, label: str):
        indexed = {getattr(record, key): record for record in records}
        if len(indexed) != len(records):
            raise ValueError(f"duplicate {label} ID")
        return indexed


__all__ = [
    "CatalogStatus",
    "CoreRegistrySnapshot",
    "CORE_REGISTRY_TYPES",
    "SYSTEM_REGISTRY_TYPES",
    "VERTICAL_REGISTRY_TYPES",
    "ExternalReference",
    "IdentityRecord",
    "IdentityStatus",
    "MembershipRecord",
    "MembershipStatus",
    "RegistryModel",
    "SourceSystem",
    "SpecialtyId",
    "SpecialtyRecord",
    "TenantRecord",
    "TenantStatus",
    "VerticalId",
    "VerticalRecord",
    "WorkspaceRecord",
    "WorkspaceStatus",
]
