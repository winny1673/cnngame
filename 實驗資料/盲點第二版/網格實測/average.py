import csv,json
import tensorflow as tf
from pathlib import Path
from PIL import Image
import numpy as np
meta=json.loads(Path('CIFAR100/meta.json').read_text())
names=meta['names']
photos=np.array([np.asarray(Image.open('../CIFAR100/'+f).resize((32,32),Image.Resampling.LANCZOS)) for f in meta['files']],np.float32)/255.
predictions=[]
for p in sorted(Path('補樣實驗').glob('*.keras')):
    if not p.with_suffix('.json').exists():continue
    model=tf.keras.models.load_model(p,compile=False)
    for gamma in [1,.5,.35]:
        img=photos**gamma
        x=(img-img.mean((1,2),keepdims=True))/np.maximum(.02,img.std((1,2),keepdims=True))
        both=model(np.concatenate([x,x[:,:,::-1]]),training=False).numpy()
        for tag,score in [('normal',both[:2]),('average',(both[:2]+both[2:])/2)]:
            for target,q in zip(meta['targets'],score):
                predictions.append(dict(run=p.stem,gamma=gamma,flip=tag,target=target,prediction=names[q.argmax()],target_score=float(q[names.index(target)])))
with open('補樣亮度翻轉.csv','w',encoding='utf-8-sig',newline='') as f:
    w=csv.DictWriter(f,fieldnames=list(predictions[0]));w.writeheader();w.writerows(predictions)
for target in meta['targets']:
    sub=[r for r in predictions if r['target']==target]
    print(target,sum(r['prediction']==target for r in sub),max(sub,key=lambda r:(r['prediction']==target,r['target_score'])))
