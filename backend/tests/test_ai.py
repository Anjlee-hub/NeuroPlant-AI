"""Unit tests for the AI module structure (registry, preprocess seam, labels)."""

import pytest
from app.ai import registry
from app.ai.datasets import DATASET_VERSION, build_label_map
from app.ai.preprocess import (
    ImageValidationError,
    get_preprocessor,
    register_preprocessor,
)
from app.ai.registry import CapabilityNotRegisteredError
from app.ai.types import ModelInfo


class _FakeClassifier:
    capability = "disease"
    model_info = ModelInfo(name="fake", capability="disease", provider="baseline", version="0")


def test_registry_register_and_get():
    fake = _FakeClassifier()
    registry.register("disease", fake)
    try:
        assert registry.get("disease") is fake
        assert registry.is_available("disease")
        assert registry.available() == ["disease"]
    finally:
        registry.unregister("disease")


def test_registry_unknown_capability_raises():
    registry.unregister("pest")
    with pytest.raises(CapabilityNotRegisteredError):
        registry.get("pest")


def test_registry_can_be_replaced():
    first = _FakeClassifier()
    second = _FakeClassifier()
    registry.register("disease", first)
    registry.register("disease", second)
    try:
        assert registry.get("disease") is second
    finally:
        registry.unregister("disease")


class _Disease:
    """Duck-typed Disease (id/name/crop_id) for pure label-map tests."""

    def __init__(self, id: int, name: str, crop_id: int = 0) -> None:
        self.id = id
        self.name = name
        self.crop_id = crop_id


def test_build_label_map_uses_unique_crop_disease_identity():
    diseases = [
        _Disease(3, "Early Blight", crop_id=10),
        _Disease(7, "Rust", crop_id=10),
        _Disease(1, "Early Blight", crop_id=20),
    ]
    catalog = build_label_map(diseases)  # type: ignore[arg-type]

    assert catalog.version == DATASET_VERSION == "v2"
    assert catalog.class_count == 3
    assert catalog.label_map == {
        "crop:10:disease:3": 0,
        "crop:10:disease:7": 1,
        "crop:20:disease:1": 2,
    }
    assert catalog.disease_ids["crop:10:disease:3"] == 3
    assert catalog.disease_ids["crop:20:disease:1"] == 1
    assert catalog.disease_crops["crop:10:disease:3"] == 10
    assert catalog.disease_crops["crop:20:disease:1"] == 20
    assert catalog.disease_names["crop:10:disease:3"] == "Early Blight"
    assert catalog.disease_names["crop:20:disease:1"] == "Early Blight"


def test_build_label_map_empty():
    catalog = build_label_map([])
    assert catalog.class_count == 0
    assert catalog.label_map == {}
    assert catalog.disease_names == {}


class _FakePreprocessor:
    def validate(self, image):
        return image

    def prepare(self, image):
        return image

    def preprocess(self, image):
        return None

    def augment(self, image):
        return [image]

    def sanitize(self, image):
        return image


def test_preprocessor_registry_roundtrip():
    register_preprocessor("default", _FakePreprocessor())
    assert get_preprocessor("default") is not None


def test_preprocessor_registry_unknown_raises():
    with pytest.raises(ImageValidationError):
        get_preprocessor("nope")
