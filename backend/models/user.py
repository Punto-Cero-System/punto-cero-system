"""User Model — Punto Cero System (Core L1).

Modelo universal de usuario. Contiene únicamente la identidad universal
y la presentación visual. NO contiene campos Legal-specific (firm_id,
organizationId, specialty, bar_number, firm_name, etc.).

Estos campos permanecen en Legal (backend/models/user.py) como consumidor
L2 del System Core.
"""
from __future__ import annotations

from typing import Optional, Literal, Annotated, Any, List
from datetime import datetime
from bson import ObjectId
from enum import Enum

from pydantic import BaseModel, ConfigDict, Field, GetJsonSchemaHandler, field_validator, model_validator
from pydantic.json_schema import JsonSchemaValue


class ProfileType(str, Enum):
    """Tipo de perfil de usuario en el ecosistema Punto Cero System"""
    PERSON = "person"
    PROFESSIONAL = "professional"
    COMPANY = "company"
    FIRM = "firm"
    ADMIN = "admin"
    SYSTEM = "system"


class PyObjectId(ObjectId):
    """Custom type for BSON ObjectId in Pydantic v2"""
    @classmethod
    def __get_pydantic_json_schema__(
        cls, schema: JsonSchemaValue, handler: GetJsonSchemaHandler
    ) -> JsonSchemaValue:
        json_schema = handler(schema)
        json_schema = handler.resolve_ref_schema(json_schema)
        json_schema['type'] = 'string'
        return json_schema

    @classmethod
    def __get_pydantic_core_schema__(cls, source_type: Any, handler):
        from pydantic_core import core_schema
        return core_schema.no_info_after_validator_function(
            lambda x: cls.validate(x),
            core_schema.str_schema(),
        )

    @classmethod
    def validate(cls, v):
        if isinstance(v, ObjectId):
            return v
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid ObjectId")
        return ObjectId(v)


# ═══════════════════════════════════════════════════════════════════════════
# FASE 6.1 — IDENTITY CONTRACT · Submodelo de presentación universal.
# Todo opcional con defaults dignos. NO duplica identidad operativa.
# ═══════════════════════════════════════════════════════════════════════════

class ServiceItem(BaseModel):
    title: str = Field(min_length=1, max_length=80)
    description: Optional[str] = Field(default=None, max_length=300)
    price_note: Optional[str] = Field(default=None, max_length=60)


class ExperienceItem(BaseModel):
    role: str = Field(min_length=1, max_length=80)
    org: Optional[str] = Field(default=None, max_length=80)
    from_date: Optional[str] = Field(default=None, max_length=10)
    to_date: Optional[str] = Field(default=None, max_length=10)
    current: bool = False
    summary: Optional[str] = Field(default=None, max_length=300)


class PortfolioItem(BaseModel):
    title: str = Field(min_length=1, max_length=80)
    url: str = Field(min_length=1, max_length=500)
    cover_image: Optional[str] = Field(default=None, max_length=500)
    note: Optional[str] = Field(default=None, max_length=200)


class SocialLinks(BaseModel):
    linkedin: Optional[str] = Field(default=None, max_length=300)
    instagram: Optional[str] = Field(default=None, max_length=300)
    whatsapp: Optional[str] = Field(default=None, max_length=300)
    website: Optional[str] = Field(default=None, max_length=300)


class PresentationTheme(BaseModel):
    accent: Optional[str] = Field(
        default=None,
        pattern=r"^(teal|blue|violet|amber|rose|slate|custom)$",
        description="Preset de acento de identidad",
    )
    custom_accent: Optional[str] = Field(
        default=None,
        pattern=r"^#[0-9a-fA-F]{6}$",
        description="Color hex propio cuando accent='custom'",
    )
    cover_preset: Optional[str] = Field(
        default=None,
        pattern=r"^(aurora|summit|atlas|none)$",
        description="Gradiente de portada predefinido",
    )


class ContactPrefs(BaseModel):
    allow_messages: bool = True
    show_email: bool = False
    show_phone: bool = False


class VisibilitySections(BaseModel):
    bio: str = "public"
    services: str = "public"
    skills: str = "public"
    interests: str = "public"
    experience: str = "public"
    portfolio: str = "public"


class ProfileVisibility(BaseModel):
    profile_public: bool = False          # maestro: OFF por defecto en V1
    sections: VisibilitySections = Field(default_factory=VisibilitySections)


def _https_url(value: Optional[str]) -> Optional[str]:
    """Normaliza URLs de presentación: vacío→None; obliga https."""
    if value is None:
        return None
    value = value.strip()
    if not value:
        return None
    if not value.startswith("https://"):
        raise ValueError("Las URLs de presentación deben usar https://")
    return value[:500]


def _clean_list(values: List[str], cap: int, item_cap: int) -> List[str]:
    """Trim, elimina vacíos y duplicados (casefold), respeta tope."""
    seen, out = set(), []
    for raw in values or []:
        v = (raw or "").strip()[:item_cap]
        key = v.casefold()
        if not v or key in seen:
            continue
        seen.add(key)
        out.append(v)
        if len(out) >= cap:
            break
    return out

class Presentation(BaseModel):
    username: Optional[str] = Field(
        default=None,
        pattern=r"^[a-z0-9_]{3,24}$",
        description="Identificador público único (reservados bloqueados en ruta)",
    )
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    cover_url: Optional[str] = Field(default=None, max_length=500)
    headline: Optional[str] = Field(default=None, max_length=120)
    bio: Optional[str] = Field(default=None, max_length=1200)
    skills: List[str] = Field(default_factory=list)
    interests: List[str] = Field(default_factory=list)
    services: List[ServiceItem] = Field(default_factory=list)
    experience: List[ExperienceItem] = Field(default_factory=list)
    portfolio: List[PortfolioItem] = Field(default_factory=list)
    social_links: SocialLinks = Field(default_factory=SocialLinks)
    theme: PresentationTheme = Field(default_factory=PresentationTheme)
    contact: ContactPrefs = Field(default_factory=ContactPrefs)
    visibility: ProfileVisibility = Field(default_factory=ProfileVisibility)

    @field_validator("avatar_url", "cover_url", mode="after")
    @classmethod
    def _norm_https(cls, v):
        return _https_url(v)

    @field_validator("skills", mode="after")
    @classmethod
    def _norm_skills(cls, v):
        return _clean_list(v, cap=15, item_cap=40)

    @field_validator("interests", mode="after")
    @classmethod
    def _norm_interests(cls, v):
        return _clean_list(v, cap=10, item_cap=40)


# ═══ fin FASE 6.1 submodelo presentación ═══


class UserBase(BaseModel):
    """Modelo base de usuario — solo campos universales de identidad.

    Los campos Legal-specific (email, full_name, role, firm_id, organizationId,
    specialty, bar_number, firm_name, id_document, status, activation_token, etc.)
    permanecen en Punto Cero Legal como consumidor L2.
    """
    # Identidad universal
    user_id_core: Optional[str] = None
    active_verticals: List[str] = Field(
        default_factory=lambda: ["one"],
        description="Lista de verticales activas del usuario (ej: ['one', 'legal'])"
    )
    profile_type: ProfileType = Field(
        default=ProfileType.PERSON,
        description="Tipo de perfil de usuario en el ecosistema"
    )
    registration_source: Optional[str] = Field(
        None,
        description="Fuente de registro del usuario (ej: 'one', 'legal', 'referral')"
    )
    profession: Optional[str] = Field(
        None,
        description="Profesión declarada en el registro (legal|medical|dental|psychology|nursing)"
    )
    founder_campaign: Optional[bool] = Field(
        None,
        description="True si el registro llega desde la campaña de 100 usuarios fundadores"
    )
    # Presentación visual universal
    presentation: Optional[Presentation] = Field(
        default=None,
        description="Identidad visual (username, avatar, portada, headline, bio, skills, servicios, experiencia, portafolio, tema, contacto, visibilidad)",
    )
