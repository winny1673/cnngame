from pathlib import Path
import json,hashlib
import tensorflow as tf
from PIL import Image
import numpy as np
root=Path(__file__).resolve().parent
names=json.loads((root/'labels.json').read_text())
targets=['telephone','cup']
paths=[root.parent/'CIFAR100'/(t+'.png') for t in targets]
images=np.stack([np.array(Image.open(p).convert('RGB').resize((32,32),Image.Resampling.LANCZOS)) for p in paths]).astype('float32')/255
rows=[json.loads(l) for l in (root/'epochs.jsonl').read_text().splitlines()]
best=max(rows,key=lambda r:r['metrics']['val_accuracy'])
def predict(path,x):
    model=tf.keras.models.load_model(path,compile=False)
    scores=model.predict(x,verbose=0)
    print(path.name,model.count_params())
    evidence=[]
    for t,p,q in zip(targets,paths,scores):
        r=dict(target=t,file=p.name,sha256=hashlib.sha256(p.read_bytes()).hexdigest(),prediction=names[int(q.argmax())],score=float(q[names.index(t)]),rank=int(1+sum(q>q[names.index(t)])),top5=[(names[j],float(q[j])) for j in np.argsort(-q)[:5]],probabilities=q.tolist())
        print(t,r['rank'],r['score'],r['top5'][:3])
        evidence.append(r)
    return evidence
new=predict(root/'best.keras',images)
for a,b in zip(new,best['evidence']):
    np.testing.assert_allclose(a['probabilities'],b['probabilities'],atol=1e-5)
(root/'result.json').write_text(json.dumps(dict(best_epoch=best['epoch'],epochs=len(rows),evidence=new),indent=2))
x=images**.35
x=(x-x.mean((1,2),keepdims=True))/np.maximum(.02,x.std((1,2),keepdims=True))
old=predict(root.parent/'網格實測/補樣實驗/W3_DO50_E10.keras',x)
(root/'補樣模型預測.json').write_text(json.dumps(old,indent=2))
