"""Apply the same fixed normalization choices to both external images. No model fitting."""
from pathlib import Path
import numpy as np
import tensorflow as tf
from tensorflow.keras import layers as L
from PIL import Image
import json,csv
folder=Path("CIFAR100")
meta=json.loads((folder/'meta.json').read_text())
train=np.load('/tmp/bs_cifar.npz')['images'][np.load('CIFAR100_indices.npy')[:10000]]
mean=train.mean((0,1,2))/255.
std=train.std((0,1,2))/255.
photos=np.array([np.array(Image.open(Path('..')/'CIFAR100'/f).convert('RGB').resize((32,32),Image.Resampling.LANCZOS)) for f in meta['files']])/255.
rgb_mean=photos.mean((1,2),keepdims=True)
rgb_std=photos.std((1,2),keepdims=True)
versions={'original':photos,'sqrt':np.sqrt(photos),'gamma_0.35':photos**.35,
          'rgb_mean':photos-rgb_mean+mean,
          'rgb_standard':(photos-rgb_mean)/rgb_std*std+mean,
          'value_standard':(photos-photos.mean((1,2,3),keepdims=True))/photos.std((1,2,3),keepdims=True)*std.mean()+mean.mean()}
inputs=np.clip(np.concatenate(list(versions.values())),0,1).astype('float32')
net=tf.keras.Sequential([L.Input((32,32,3)),L.Conv2D(32,3,padding='same',activation='relu'),
 L.MaxPooling2D(),L.Conv2D(64,3,padding='same',activation='relu'),L.MaxPooling2D(),L.Flatten(),L.Dense(128,activation='relu'),L.Dense(100,activation='softmax')])
cache={}
rows=[]
for path in sorted(folder.glob('B*.json')):
 for r in json.loads(path.read_text())['results']:
    key=path.stem+'_'+str(r['weights_epoch'])+'.npz'
    if key not in cache:
        with np.load(folder/key) as f: net.set_weights([f['arr_'+str(i)] for i in range(8)])
        cache[key]=net(inputs,training=False).numpy().reshape(-1,2,100)
    assert np.allclose(cache[key][0],r['probabilities'],atol=1e-5)
    for norm,both in zip(versions,cache[key]):
        for target,q in zip(meta['targets'],both):
            prediction=meta['names'][int(q.argmax())]
            rows.append(dict(target=target,preprocess=norm,**{k:v for k,v in r.items() if k!='probabilities'},prediction=prediction,score=float(q[meta['names'].index(target)]),correct=prediction==target,weights=key))
with open('亮度對照.csv','w',newline='',encoding='utf-8-sig') as f:
 w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
for target in meta['targets']:
 a=[x for x in rows if x['target']==target]
 print(len(a),sum(x['correct'] for x in a),max(a,key=lambda x:(x['correct'],x['score'])))
