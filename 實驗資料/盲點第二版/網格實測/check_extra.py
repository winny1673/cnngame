from pathlib import Path
import csv, json, hashlib
import tensorflow as tf
import numpy as np
from PIL import Image
m=json.loads(Path('CIFAR100/meta.json').read_text())
photos=np.stack([np.array(Image.open('../CIFAR100/'+f).resize((32,32),Image.Resampling.LANCZOS)) for f in m['files']]).astype('float32')/255
def normalize(a):
    return (a-a.mean(axis=(1,2),keepdims=True))/np.maximum(.02,a.std(axis=(1,2),keepdims=True))
x=normalize(photos)
names=m['names']
summary=[]
for p in sorted(Path('加權補充').glob('*.json')):
    r=json.loads(p.read_text())
    for a in r['evidence']:
        summary.append(dict(kind='類別加權',file=p.stem,target=a['target'],epochs=r['epochs'],batch=64,lr=.001,dropout=r['dropout_rate'],weight=r['weight'],prediction=a['prediction'],score=a['target_score'],val_acc=r['metrics']['val_acc'],val_correct=a['validation_correct'],val_predicted=a['validation_predicted'],val_true=a['validation_true']))
records=[]
for p in sorted(Path('補樣實驗').glob('*.json')):
    r=json.loads(p.read_text())
    model=tf.keras.models.load_model(p.with_suffix('.keras'),compile=False)
    pred=model(x,training=False).numpy()
    for a,q in zip(r['rows'],pred):
        assert np.allclose(a['all_scores'],q,atol=1e-5)
        summary.append(dict(kind='補樣與標準化',file=p.stem,target=a['target'],epochs=r['epochs'],batch=64,lr=.001,dropout=r['dropout'],weight=r['weight'],prediction=a['prediction'],score=a['score'],val_acc=r['logs']['val_acc'],val_correct=a['val_correct'],val_predicted=a['val_predicted'],val_true=a['val_true']))
        if a['target']==a['prediction']:print(p.stem,a['target'],a['score'],a['val_correct'],a['val_predicted'])
    records.append(dict(id=p.stem,dataset='CIFAR100',epochs=r['epochs'],batch_size=64,learning_rate=.001,dropout_rate=r['dropout'],patience=None,weight=r['weight'],extra_samples=768,normalization='per_image_channel_zscore',evidence=[dict(file=f,sha256=h,truth=t,target_score=float(q[names.index(t)]),top5=[dict(label=names[j],score=float(q[j])) for j in np.argsort(-q)[:5]]) for f,h,t,q in zip(m['files'],m['hashes'],m['targets'],pred)]))
with open('補充實驗.csv','w',newline='',encoding='utf-8-sig') as f:
    w=csv.DictWriter(f,fieldnames=list(summary[0]));w.writeheader();w.writerows(summary)
Path('補樣預測.json').write_text(json.dumps(records,indent=2))
