"""Dataset loaders for the AI layer.

A loader turns source data (today: the seeded diseases catalog) into the
label/class map a classifier trains or serves against. Catalog objects are
versioned so every model artifact can be traced to the label space it was
built on (docs/08-ai-pipeline.md).
"""

from dataclasses import dataclass, field
from typing import Protocol

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.catalog import Disease

# Bump whenever the model's class-index contract changes.
# v2 uses one class per crop/disease database record, not disease name.
DATASET_VERSION = "v2"


@dataclass(frozen=True)
class DiseaseCatalog:
    """The label space the disease classifier trains/serves against."""

    version: str
    label_map: dict[str, int]  # stable crop/disease label → class index
    class_count: int
    disease_ids: dict[str, int] = field(default_factory=dict)  # label → disease.id
    disease_crops: dict[str, int] = field(default_factory=dict)  # label → crop.id
    disease_names: dict[str, str] = field(default_factory=dict)  # label → display name


class DatasetLoader(Protocol):
    def load(self) -> DiseaseCatalog: ...


def build_label_map(diseases: list[Disease]) -> DiseaseCatalog:
    """Build a deterministic class index with one class per crop/disease row.

    Disease names are not globally unique (for example, Early Blight can occur
    under more than one crop). The composite key therefore uses immutable
    database identifiers, while ``disease_names`` retains the display label.
    """
    label_map: dict[str, int] = {}
    disease_ids: dict[str, int] = {}
    disease_crops: dict[str, int] = {}
    disease_names: dict[str, str] = {}

    # The caller's order is preserved; load_catalog orders rows by Disease.id.
    for disease in diseases:
        label = f"crop:{disease.crop_id}:disease:{disease.id}"
        if label in label_map:
            continue
        label_map[label] = len(label_map)
        disease_ids[label] = disease.id
        disease_crops[label] = disease.crop_id
        disease_names[label] = disease.name

    return DiseaseCatalog(
        version=DATASET_VERSION,
        label_map=label_map,
        class_count=len(label_map),
        disease_ids=disease_ids,
        disease_crops=disease_crops,
        disease_names=disease_names,
    )

async def load_catalog(db: AsyncSession) -> DiseaseCatalog:
    """Load the disease label space from the seeded catalog."""
    rows = (await db.execute(select(Disease).order_by(Disease.id))).scalars().all()
    return build_label_map(list(rows))
