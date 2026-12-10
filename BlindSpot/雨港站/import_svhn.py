"""Validate cropped SVHN images, training curves and the complete game grid."""
import csv
import hashlib
import itertools
import json
import math
from pathlib import Path
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent / '實驗資料'
FIELDS = ('epochs', 'batch_size', 'learning_rate', 'dropout_rate', 'patience')
CURVES = ('accuracy','val_accuracy','loss','val_loss')
ANSWERS = {'door':'307', 'id':'017'}


def combine(parts, answer, hashes):
    scores, targets, digits = [], [], []
    for part, truth in zip(parts, answer, strict=True):
        assert part['sha256'] == hashes[part['file']] and part['truth'] == truth
        top = part['top5'][0]
        assert top['label'] in list('0123456789')
        assert all(0 <= item['score'] <= top['score'] <= 1 for item in part['top5'])
        assert 0 <= part['target_score'] <= top['score']
        scores.append(top['score'])
        digits.append(top['label'])
        targets.append(part['target_score'])
    return dict(guess=''.join(digits), digits=scores,
                score=math.prod(scores)**(1/3), target=math.prod(targets)**(1/3))


with ZipFile(ROOT/'髒版證物/髒版輸入.zip') as photos:
    hashes = {name:hashlib.sha256(photos.read(name)).hexdigest() for name in photos.namelist()}
with ZipFile(ROOT/'SVHN_dirty_135_results.zip') as z:
    runs = json.loads(z.read('SVHN_dirty_game.json'))
    rows = list(csv.DictReader(z.read('SVHN_dirty_results.csv').decode('utf-8-sig').splitlines()))
summary = {(r['photo'],*(float(r[k]) for k in FIELDS)):r for r in rows}
assert len(summary) == len(rows) == 270
grid = itertools.product([10,30,60],[128,256,512],[.0001,.001,.01],[.3,.5,.7],[3,5,10])
expected = {v for v in grid if v[3]==.3 or v[4]==10}
records = []
for row in runs:
    values = tuple(row[k] for k in FIELDS)
    expected.remove(values)
    stop, best = row['actual_epochs'], row['weights_epoch']
    assert row['dataset']=='SVHN' and 1<=best<=stop<=row['epochs']
    curves = [row['history'][name] for name in CURVES]
    assert all(len(c)==stop and all(map(math.isfinite,c)) for c in curves)
    assert math.isclose(curves[1][best-1],row['val_accuracy'],abs_tol=1e-6)
    assert 0<=row['test_accuracy']<=1
    record = dict(values=values,run=row['run'],best=best,stop=stop,
                  test=row['test_accuracy'],history=list(zip(*curves)))
    images = {e['file']:e for e in row['evidence']}
    for name, answer in ANSWERS.items():
        parts = [images[f'{name}_{i}.png'] for i in (1,2,3)]
        result = combine(parts,answer,hashes)
        check = summary[name,*values]
        assert check['prediction']==result['guess'] and check['target']==answer
        assert math.isclose(float(check['target_score']),result['target'],abs_tol=1e-8)
        assert (check['correct']=='True') == (result['guess']==answer)
        assert int(check['weights_epoch'])==best and int(check['run'])==row['run']
        record[name] = result
    records.append(record)
assert not expected
for name, answer in ANSWERS.items():
    hits = sum(r[name]['guess']==answer for r in records)
    assert hits>0
    print(name,hits,'/ 135')
payload = json.dumps(records,allow_nan=False,separators=(',',':'))
(HERE/'svhn.asset.js').write_text('const svhnRecords='+payload+';\n')
