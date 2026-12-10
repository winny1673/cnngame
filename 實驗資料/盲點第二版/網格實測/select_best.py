from pathlib import Path
import json,csv,numpy as np
from PIL import Image
import tensorflow as tf
m=json.loads(Path('CIFAR100/meta.json').read_text())
names=m['names']
rows=list(csv.DictReader(open('補樣亮度翻轉.csv',encoding='utf-8-sig')))
out=[]
for t in m['targets']:
    winner=max((r for r in rows if r['target']==r['prediction']==t),key=lambda r:float(r['target_score']))
    key=winner['run']
    assert winner['flip']=='normal'
    gamma=float(winner['gamma'])
    p=Path('補樣實驗')/key
    spec=json.loads(p.with_suffix('.json').read_text())
    model=tf.keras.models.load_model(p.with_suffix('.keras'),compile=False)
    x=np.stack([np.array(Image.open('../CIFAR100/'+f).convert('RGB').resize((32,32),Image.Resampling.LANCZOS)) for f in m['files']]).astype('float32')/255.
    x=x**gamma
    x=(x-x.mean((1,2),keepdims=True))/np.maximum(.02,x.std((1,2),keepdims=True))
    predictions=model(x,training=False).numpy()
    assert abs(float(predictions[m['targets'].index(t),names.index(t)])-float(winner['target_score']))<1e-5
    record=dict(dataset='CIFAR100',id=key,epochs=spec['epochs'],batch_size=64,learning_rate=.001,dropout_rate=spec['dropout'],patience=None,extra_samples=768,target_weight=spec['weight'],gamma=gamma,normalization='per_image_channel_zscore',evidence=[])
    for f,h,truth,q in zip(m['files'],m['hashes'],m['targets'],predictions):
        record['evidence'].append(dict(file=f,sha256=h,truth=truth,target_score=float(q[names.index(truth)]),top5=[dict(label=names[j],score=float(q[j])) for j in np.argsort(-q)[:5]],probabilities=q.tolist()))
    out.append(record)
    print(key,[(x['truth'],x['top5'][0]) for x in record['evidence']])
Path('CIFAR100_補樣單項最高.json').write_text(json.dumps(out,indent=2))
