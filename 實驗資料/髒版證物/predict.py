from pathlib import Path
import numpy as np, json, hashlib,csv
from PIL import Image
import tensorflow as tf
from tensorflow.keras import layers as L
root=Path('../盲點第二版/網格實測')
rows=[]
for ds in ('SVHN','CIFAR100'):
    folder=root/ds
    meta=json.loads((folder/'meta.json').read_text())
    names=meta['names']
    files=[Path(ds)/f for f in meta['files']]
    inputs=np.array([np.asarray(Image.open(f).convert('RGB').resize((32,32),Image.Resampling.LANCZOS)) for f in files],dtype=np.float32)/255
    hashes=[hashlib.sha256(p.read_bytes()).hexdigest() for p in files]
    def save(key,scores,source):
        ev=[]
        for path,h,t,q in zip(files,hashes,meta['targets'],scores):
            ev.append(dict(file=path.name,sha256=h,truth=t,target_score=float(q[names.index(t)]),top5=[dict(label=names[i],score=float(q[i])) for i in np.argsort(-q)[:5]]))
        for group in (['door','id'] if ds=='SVHN' else ['cup','telephone']):
            items=[x for x in ev if x['file'].startswith(group)]
            pred=''.join(x['top5'][0]['label'] for x in items)
            truth=''.join(x['truth'] for x in items)
            score=float(np.prod([x['target_score'] for x in items])**(1/len(items)))
            rows.append(dict(dataset=ds,photo=group,weights=key,mode=source,prediction=pred,truth=truth,correct=pred==truth,target_score=score))
        return ev
    model=tf.keras.Sequential([L.Input((32,32,3)),L.Conv2D(32,3,padding='same',activation='relu'),L.MaxPooling2D(),L.Conv2D(64,3,padding='same',activation='relu'),L.MaxPooling2D(),L.Flatten(),L.Dense(128,activation='relu'),L.Dense(len(names),activation='softmax')])
    cache={};records=[]
    for path in sorted(folder.glob('B*.json')):
        for r in json.loads(path.read_text())['results']:
            key=path.stem+'_'+str(r['weights_epoch'])+'.npz'
            if key not in cache:
                with np.load(folder/key) as arr:model.set_weights([arr['arr_'+str(i)] for i in range(8)])
                cache[key]=save(key,model(inputs,training=False).numpy(),'grid')
            r.pop('probabilities')
            records.append(dict(dataset=ds,weights=key,evidence=cache[key],**r))
    Path(ds+'_dirty.json').write_text(json.dumps(records))
    print(ds,len(records),len(cache))
    if ds=='CIFAR100':
        net=tf.keras.models.load_model(root.parent/'六層CNN/best.keras',compile=False)
        save('best.keras',net(inputs,training=False).numpy(),'six-layer')
        other=[]
        for path in sorted((root/'補樣實驗').glob('*.keras')):
            net=tf.keras.models.load_model(path,compile=False)
            for gamma in (1,.5,.35):
                x=inputs**gamma
                x=(x-x.mean((1,2),keepdims=True))/np.maximum(.02,x.std((1,2),keepdims=True))
                ev=save(path.name,net(x,training=False).numpy(),'gamma='+str(gamma))
                other.append(dict(weights=path.name,gamma=gamma,evidence=ev))
        Path('extra.json').write_text(json.dumps(other))
with open('髒版實測.csv','w',encoding='utf-8-sig',newline='') as f:
    w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
for target in ('door','id','cup','telephone'):
    sub=[a for a in rows if a['photo']==target]
    print(target,sum(a['correct'] for a in sub),len(sub),max(sub,key=lambda a:(a['correct'],a['target_score'])))
    print([a for a in sub if a['weights']=='B64_LR0.001_D50_15.npz' or a['weights']=='best.keras' or (a['weights']=='W3_DO50_E10.keras' and a['mode']=='gamma=0.35')])
