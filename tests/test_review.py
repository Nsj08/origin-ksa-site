"""The owner approval boundary must withstand edits, revocations and malformed rows."""
import copy
import csv
import json
from pathlib import Path
import pytest
from scripts.review import FIELDS, ledger, project

DATA = Path(__file__).parent / 'fixtures' / 'review-rows.json'


def test_pending_then_approved_then_revoked():
    f=json.loads(DATA.read_text())
    pending, proposed, candidate = f['products'], f['maker'], f['match']
    assert project(copy.deepcopy(pending),[proposed],[candidate]) == pending
    approved = project(copy.deepcopy(pending),[dict(proposed,approved='yes')],[dict(candidate,approved='yes')])
    assert approved[0]['makers'][0]['source'] == proposed['source']
    assert approved[0]['lcgpa']['status'] == 'listed'
    assert project(approved,[dict(proposed,approved='no')],[candidate]) == pending


def test_approval_is_literal_and_list_evidence_is_official(tmp_path):
    case=json.loads(DATA.read_text())
    def write(name,row):
        with (tmp_path/(name+'.csv')).open('w',newline='') as target:
            writer=csv.DictWriter(target,fieldnames=FIELDS)
            writer.writeheader()
            writer.writerow(row)
    write('makers',dict(case['maker'],approved='YES'))
    with pytest.raises(ValueError,match='approval'): ledger('makers',tmp_path)
    write('lcgpa_matches',dict(case['match'],source='https://example.invalid/document'))
    with pytest.raises(ValueError,match='LCGPA'): ledger('lcgpa_matches',tmp_path)


def test_duplicate_approval_fails_closed():
    case=json.loads(DATA.read_text())
    approved=dict(case['match'],approved='yes')
    with pytest.raises(ValueError,match='Multiple'):
        project(case['products'],[],[approved,approved])


def test_exact_list_items_are_individually_gated():
    case = json.loads(DATA.read_text())
    item = dict(case['match'], item_lang='ar', item_wording='ORIGINKSA_TEST_ONLY_ITEM')
    assert project(copy.deepcopy(case['products']), [], [item]) == case['products']
    first = dict(item, approved='yes')
    second = dict(first, item_wording='ORIGINKSA_TEST_ONLY_SECOND')
    result = project(copy.deepcopy(case['products']), [], [first, second])[0]['lcgpa']
    assert [row['item_wording'] for row in result['items']] == [first['item_wording'], second['item_wording']]
    assert all('evidence' not in row for row in result['items'])
    with pytest.raises(ValueError, match='Multiple'):
        project(copy.deepcopy(case['products']), [], [first, first])


def test_official_workbook_month_precision(tmp_path):
    from scripts.review import ITEM_FIELDS
    row = json.loads(DATA.read_text())['match']
    row.update(document_date='2026-07', item_wording='ORIGINKSA_TEST_ONLY_ITEM', item_lang='ar')
    with (tmp_path / 'lcgpa_matches.csv').open('w', newline='') as file:
        writer = csv.DictWriter(file, fieldnames=[*FIELDS, *ITEM_FIELDS])
        writer.writeheader()
        writer.writerow(row)
    assert ledger('lcgpa_matches', tmp_path)[0]['document_date'] == '2026-07'
