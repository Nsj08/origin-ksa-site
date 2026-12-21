from copy import deepcopy
import json

import pytest

from pipeline.build import DOMESTIC_NOTE
from scripts import restore_snapshot
from scripts.restore_snapshot import digest, verify


def test_only_verified_earlier_arabic_copy_is_upgraded(tmp_path, monkeypatch):
    code = "841391"
    (tmp_path / "pipeline").mkdir()
    (tmp_path / "src/content").mkdir(parents=True)
    (tmp_path / "pipeline/products.yaml").write_text(json.dumps([
        {"hs6": code, "name": {"en": "Pump parts", "ar": "أجزاء المضخات"}},
    ]))
    (tmp_path / "src/content/products.json").write_text(json.dumps({
        code: {"en": "Parts for liquid pumps.", "ar": "أجزاء مضخات السوائل."},
    }))
    monkeypatch.setattr(restore_snapshot, "ROOT", tmp_path)
    old = {
        "hs6": code, "name": {"en": "Pump parts", "ar": "قطع غيار المضخات"},
        "notes": {"en": "Unaffected", "ar": "ملاحظة سابقة"},
        "source": {"accessed": "2026-11-18"},
        "years": [{"year": 2025, "accessed": "2026-11-18", "total": 123}],
    }
    current = deepcopy(old)
    current["name"]["ar"] = "أجزاء المضخات"
    current["notes"]["ar"] = "أجزاء مضخات السوائل. " + DOMESTIC_NOTE["ar"]
    pins = {code: {
        "sha256": digest(current), "previous_sha256": digest(old),
        "accessed": "2026-11-18", "years": {"2025": "2026-11-18"},
    }}
    for source in [old, current]:
        copy = deepcopy(source)
        verify([copy], pins)
        assert copy == current

    wrong_name = deepcopy(old)
    wrong_name["name"]["ar"] = "عنوان آخر"
    wrong_amount = deepcopy(old)
    wrong_amount["years"][0]["total"] += 1
    wrong_note = deepcopy(old)
    wrong_note["notes"]["ar"] = "ملاحظة أخرى"
    for source in [wrong_name, wrong_amount, wrong_note]:
        with pytest.raises(ValueError, match="no longer reproduce"):
            verify([source], pins)
