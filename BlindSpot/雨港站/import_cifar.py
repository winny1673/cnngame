"""Rebuild offline evidence and replay data from the two original Colab exports."""
import base64
import hashlib
import itertools
import json
import math
from pathlib import Path
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent / '實驗資料'
FIELDS = ('epochs', 'batch_size', 'learning_rate', 'dropout_rate', 'patience')
CURVES = ('accuracy', 'val_accuracy', 'loss', 'val_loss')
CUP = 'cup_05_tea_stain.png'


def key(row):
    return tuple(row[k] for k in FIELDS)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def encode(data):
    return 'data:image/png;base64,' + base64.b64encode(data).decode()


def write_asset(name, variable, data):
    payload = json.dumps(data, allow_nan=False, separators=(',', ':'))
    (HERE / name).write_text(f'const {variable}={payload};' + chr(10))


with ZipFile(ROOT / 'CIFAR100_cup_retest.zip') as z:
    cups = [r for r in json.loads(z.read('predictions.json')) if r['file'] == CUP]
    photo, = [z.read(p) for p in z.namelist() if p.endswith(CUP)]
with ZipFile(ROOT / 'CIFAR100_dirty_135_results.zip') as z:
    runs = json.loads(z.read('CIFAR100_dirty_game.json'))
phone = (ROOT / '髒版證物/等比例/CIFAR100/telephone.png').read_bytes()
expected = set(itertools.product([10,30,60], [128,256,512], [.0001,.001,.01],
                                 [.3,.5,.7], [3,5,10]))
expected = {k for k in expected if k[3] == .3 or k[4] == 10}
lookup = {key(r):r for r in cups}
assert len(cups) == len(runs) == 135
assert set(lookup) == {key(r) for r in runs} == expected
records = []
for r in runs:
    cup = lookup[key(r)]
    tel, = [a for a in r['evidence'] if a['file']=='telephone.png']
    assert r['dataset']=='CIFAR100' and tel['truth']=='telephone'
    assert cup['sha256']==digest(photo) and tel['sha256']==digest(phone)
    assert all(cup[k]==r[k] for k in ('run','actual_epochs','weights_epoch'))
    stop, best = r['actual_epochs'], r['weights_epoch']
    assert 1 <= best <= stop <= r['epochs']
    curves = [r['history'][k] for k in CURVES]
    assert all(len(seq)==stop and all(map(math.isfinite,seq)) for seq in curves)
    assert abs(curves[1][best-1]-r['val_accuracy']) < 1e-6
    assert 0 <= r['test_accuracy'] <= 1
    record = dict(values=key(r),run=r['run'],best=best,stop=stop,
                  test=r['test_accuracy'],history=list(zip(*curves)))
    for kind, item, target in [('cup',cup,cup['cup_score']),('telephone',tel,tel['target_score'])]:
        first = item['top5'][0]
        assert 0 <= target <= first['score'] <= 1
        assert all(0 <= a['score'] <= first['score'] for a in item['top5'])
        if first['label']==kind:
            assert abs(target-first['score']) < 1e-6
        if kind=='cup':
            assert cup['prediction']==first['label'] and cup['correct']==(first['label']==kind)
        record[kind] = dict(guess=first['label'],score=first['score'],target=target)
    records.append(record)
for kind in ['cup','telephone']:
    hits=sum(r[kind]['guess']==kind for r in records)
    assert hits>0
    print(kind,hits,'/ 135')
photos = {key:encode(data) for key,data in [('cup',photo),('telephone',phone),
                                            ('id',(ROOT/'髒版證物/id.png').read_bytes())]}
write_asset('evidence.asset.js','evidencePhotos',photos)
write_asset('cifar.asset.js','cifarRecords',records)
