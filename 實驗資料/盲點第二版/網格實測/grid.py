import sys, os, time, hashlib, json, csv
from pathlib import Path
import numpy as np
from PIL import Image
import tensorflow as tf
from tensorflow.keras import layers as L
from scipy.io import loadmat

dataset, src=sys.argv[1:3]
assert dataset in ('SVHN','CIFAR100')
sv=dataset=='SVHN'
raw=Path(src).read_bytes()
if sv:
    if hashlib.md5(raw).hexdigest()!='e26dedcc434d2e4c54c9b2d4a06d8373': raise ValueError('SVHN 資料不符')
    data=loadmat(src)
    images=data['X'].transpose(3,0,1,2)
    labels=data['y'].reshape(-1)%10
    names=list('0123456789')
    truth=list('307017')
else:
    with np.load(src,allow_pickle=False) as f:
        images,labels,names=f['images'],f['labels'],f['names'].tolist()
    assert images.shape==(50000,32,32,3) and len(names)==100
    truth=['cup','telephone']
print('TensorFlow',tf.__version__,dataset,'sha256',hashlib.sha256(raw).hexdigest())
del raw
# 兩次都取同一組隨機索引，前 10000 張用於訓練，最後 2000 張作驗證。
idx=np.random.default_rng(42).permutation(len(labels))[:12000]
assert np.array_equal(idx,np.load(Path('../實驗')/(dataset+'_indices.npy')))
np.save(dataset+'_indices.npy',idx)
x=images[idx].astype('float32')/255
y=tf.keras.utils.to_categorical(labels[idx],len(names))
files=sorted((Path('..')/dataset).glob('*.png'))
assert len(files)==len(truth)
def read_photo(f):
    return np.asarray(Image.open(f).convert('RGB').resize((32,32),Image.Resampling.LANCZOS))
photos=np.asarray([read_photo(f) for f in files],dtype='float32')/255
import itertools, gc
from tensorflow.keras.callbacks import Callback,EarlyStopping
root=Path(dataset)
root.mkdir(exist_ok=True)
meta=dict(dataset=dataset,names=names,targets=truth,files=[p.name for p in files],hashes=[hashlib.sha256(p.read_bytes()).hexdigest() for p in files],tensorflow=tf.__version__,seed=42)
if (root/'meta.json').exists():assert meta==json.loads((root/'meta.json').read_text())
(root/'meta.json').write_text(json.dumps(meta,indent=2))
class Compare(Callback):
    def on_train_begin(self,logs=None):
        self.early={}
        self.results=[]
        self.hist=[]
        if not rate:
            for limit,p in itertools.product([5,10,15],[1,2,3]):
                cb=EarlyStopping(monitor='val_loss',mode='min',patience=p,restore_best_weights=True)
                cb.set_model(self.model)
                cb.on_train_begin()
                self.early[(limit,p)]=cb
    def record(self,limit,p,epoch,selected):
        scores=self.model(photos,training=False).numpy()
        assert np.isfinite(scores).all()
        self.results.append(dict(epochs=limit,batch_size=batch,learning_rate=lr,dropout_rate=rate or None,patience=p or None,actual_epochs=epoch,weights_epoch=selected,probabilities=scores.tolist()))
        file=root/(tag+'_'+str(selected)+'.npz')
        if selected not in saved:
            np.savez(file,*self.model.get_weights())
            saved.add(selected)
    def on_epoch_end(self,e,logs=None):
        k=e+1
        self.hist.append({a:float(b) for a,b in logs.items()})
        if k in [5,10,15]:self.record(k,0,k,k)
        for (limit,p),cb in list(self.early.items()):
            cb.on_epoch_end(e,logs)
            if self.model.stop_training or limit==k:
                # Restore this branch's best weights only for inference, then continue the shared trajectory.
                self.model.stop_training=False
                current=self.model.get_weights()
                cb.on_train_end()
                self.record(limit,p,k,cb.best_epoch+1)
                self.model.set_weights(current)
                del self.early[limit,p]
for num,(rate,lr,batch) in enumerate(itertools.product([0.,.2,.3,.5],[.001,.0001,.01],[64,128,32]),1):
    tag=f'B{batch}_LR{lr}_D{int(rate*100)}'
    out=root/(tag+'.json')
    if out.exists():continue
    tf.keras.backend.clear_session()
    tf.keras.utils.set_random_seed(42)
    saved=set()
    model=tf.keras.Sequential([L.Input((32,32,3)),L.Conv2D(32,3,padding='same',activation='relu'),
        L.MaxPooling2D(),L.Conv2D(64,3,padding='same',activation='relu'),L.MaxPooling2D(),
        L.Flatten(),L.Dense(128,activation='relu')])
    if rate:model.add(L.Dropout(rate))
    model.add(L.Dense(len(names),activation='softmax'))
    model.compile(optimizer=tf.keras.optimizers.Adam(learning_rate=lr),loss='categorical_crossentropy',metrics=['acc'])
    print(dataset,num,tag,time.ctime(),flush=True)
    t=time.monotonic()
    cmp=Compare()
    model.fit(x[:10000],y[:10000],validation_data=(x[10000:],y[10000:]),epochs=15,batch_size=batch,callbacks=[cmp],verbose=2)
    assert len(cmp.results)==(3 if rate else 12)
    temp=out.with_suffix('.tmp')
    temp.write_text(json.dumps(dict(seconds=time.monotonic()-t,history=cmp.hist,results=cmp.results),allow_nan=False))
    temp.replace(out)
    del model,cmp
    gc.collect()
