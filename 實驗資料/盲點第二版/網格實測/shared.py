"""Recheck both object predictions under the same fixed setting and measure validation performance."""
from pathlib import Path
from PIL import Image
import json,numpy as np,tensorflow as tf
m=json.loads(Path('CIFAR100/meta.json').read_text())
names=m['names']
def prepare(x):
    a=(x.astype(np.float32)/255.)**.35
    return (a-a.mean((1,2),keepdims=True))/np.maximum(.02,a.std((1,2),keepdims=True))
archive=np.load('/tmp/bs_cifar.npz')
ix=np.load('CIFAR100_indices.npy')[10000:]
assert not np.intersect1d(ix,np.load('補樣實驗/indices.npy')).size
X=prepare(archive['images'][ix])
y=archive['labels'][ix]
photos=prepare(np.stack([np.array(Image.open('../CIFAR100/'+f).convert('RGB').resize((32,32),Image.Resampling.LANCZOS)) for f in m['files']]))
out=[]
for e in [5,10,15]:
    path=Path(f'補樣實驗/W3_DO50_E{e}.keras')
    model=tf.keras.models.load_model(path,compile=False)
    preds=model.predict(X,batch_size=64,verbose=0).argmax(axis=1)
    result=dict(id=path.stem,dataset='CIFAR100',epochs=e,batch_size=64,learning_rate=.001,dropout_rate=.5,patience=None,
                extra_samples=768,target_weight=3,gamma=.35,normalization='per_image_channel_zscore',val_accuracy=float(np.mean(preds==y)),evidence=[])
    for f,h,t,q in zip(m['files'],m['hashes'],m['targets'],model(photos,training=False).numpy()):
        k=names.index(t)
        result['evidence'].append(dict(file=f,sha256=h,truth=t,target_score=float(q[k]),val_correct=int(sum((preds==k)&(y==k))),val_predicted=int(sum(preds==k)),val_true=int(sum(y==k)),top5=[dict(label=names[j],score=float(q[j])) for j in np.argsort(-q)[:5]],probabilities=q.tolist()))
    out.append(result)
    print(e,result['val_accuracy'],[(x['top5'][0]['label'],x['target_score'],x['val_correct'],x['val_predicted']) for x in result['evidence']])
assert all(a['top5'][0]['label']==a['truth'] for a in out[1]['evidence'])
Path('CIFAR100_補樣共同設定.json').write_text(json.dumps(out,indent=2))
