"""在本目錄執行 python train.py SVHN train_32x32.mat 或 python train.py CIFAR100 cifar.npz。"""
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
np.save(dataset+'_indices.npy',idx)
x=images[idx].astype('float32')/255
y=tf.keras.utils.to_categorical(labels[idx],len(names))
files=sorted((Path('..')/dataset).glob('*.png'))
assert len(files)==len(truth)
def read_photo(f):
    return np.asarray(Image.open(f).convert('RGB').resize((32,32),Image.Resampling.LANCZOS))
photos=np.asarray([read_photo(f) for f in files],dtype='float32')/255
records=[]
for rate in (0.,0.2):
    tf.keras.backend.clear_session()
    tf.keras.utils.set_random_seed(42)
    key=dataset+'_E5_B64_LR0.001_DO'+str(int(rate*100))
    print('開始',key,flush=True)
    model=tf.keras.Sequential([L.Input((32,32,3)),L.Conv2D(32,3,padding='same',activation='relu'),
        L.MaxPooling2D(),L.Conv2D(64,3,padding='same',activation='relu'),L.MaxPooling2D(),
        L.Flatten(),L.Dense(128,activation='relu')])
    if rate: model.add(L.Dropout(rate))
    model.add(L.Dense(len(names),activation='softmax'))
    model.compile(optimizer=tf.keras.optimizers.Adam(learning_rate=0.001),loss='categorical_crossentropy',metrics=['acc'])
    start=time.monotonic()
    h=model.fit(x[:10000],y[:10000],validation_data=(x[10000:],y[10000:]),epochs=5,batch_size=64,
        callbacks=[tf.keras.callbacks.CSVLogger(key+'.csv')],verbose=2).history
    elapsed=round(time.monotonic()-start,2)
    model.save_weights(key+'.weights.h5')
    evidence=[]
    for file,target,p in zip(files,truth,model.predict(photos,verbose=0)):
        top5=[dict(label=names[j],score=float(p[j])) for j in np.argsort(-p)[:5]]
        print(file.name,target,'->',top5[0],flush=True)
        evidence.append(dict(file=file.name,truth=target,top5=top5,sha256=hashlib.sha256(file.read_bytes()).hexdigest()))
    records.append(dict(dataset=dataset,id=key,epochs=5,batch_size=64,learning_rate=.001,dropout_rate=rate or None,patience=None,
        seed=42,training_size=10000,validation_size=2000,history=h,seconds=elapsed,evidence=evidence))
    Path(dataset+'_game.json').write_text(json.dumps(records,indent=2,allow_nan=False))
