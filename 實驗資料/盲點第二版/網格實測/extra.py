"""Additional CIFAR-100 experiment with more cup and telephone samples. Keep the validation split fixed."""
import numpy as np
from PIL import Image
from pathlib import Path
import tensorflow as tf
from tensorflow.keras import layers as L
import json,sys
from tensorflow.keras.callbacks import Callback
folder=Path('補樣實驗')
folder.mkdir(exist_ok=True)
archive=np.load('/tmp/bs_cifar.npz')
labels=archive['labels']
names=archive['names'].tolist()
original=np.load('CIFAR100_indices.npy')
target_names=['cup','telephone']
targets=[names.index(t) for t in target_names]
extra=np.setdiff1d(np.where(np.isin(labels,targets))[0],original)
training=np.concatenate([original[:10000],extra])
val=original[10000:]
assert len(np.intersect1d(training,val))==0
print('train',len(training),'val',len(val),'added',len(extra),flush=True)
np.save(folder/'indices.npy',training)
x=archive['images'].astype('float32')/255
photos=np.stack([np.array(Image.open('../CIFAR100/'+t+'.png').resize((32,32),Image.Resampling.LANCZOS)) for t in target_names]).astype('float32')/255
def normalize(a):
    return (a-a.mean(axis=(1,2),keepdims=True))/np.maximum(.02,a.std(axis=(1,2),keepdims=True))
x_train=normalize(x[training])
x_val=normalize(x[val])
images=normalize(photos)
del x
class Save(Callback):
    def on_epoch_end(self,e,logs=None):
        if e+1 not in [5,10,15]:return
        key=folder/f'{tag}_E{e+1}'
        scores=self.model(images,training=False).numpy()
        predictions=self.model.predict(x_val,verbose=0).argmax(axis=1)
        rows=[]
        for i,t in enumerate(targets):
            mask=predictions==t
            rows.append(dict(target=names[t],prediction=names[scores[i].argmax()],score=float(scores[i,t]),
                all_scores=scores[i].tolist(),val_true=int(sum(labels[val]==t)),val_predicted=int(sum(mask)),
                val_correct=int(sum(mask&(labels[val]==t)))))
        print(key,[(a['prediction'],a['score'],a['val_correct'],a['val_predicted']) for a in rows],flush=True)
        self.model.save(str(key)+'.keras')
        Path(str(key)+'.json').write_text(json.dumps(dict(weight=weight,epochs=e+1,dropout=rate,lr=.001,batch_size=64,logs=logs,rows=rows)))
for spec in sys.argv[1:]:
    weight,rate=map(float,spec.split(','))
    tag=f'W{int(weight)}_DO{int(rate*100)}'
    tf.keras.backend.clear_session()
    tf.keras.utils.set_random_seed(42)
    model=tf.keras.Sequential([L.Input((32,32,3)),L.RandomFlip('horizontal')])
    for count in [32,64]:
        model.add(L.Conv2D(count,3,padding='same',activation='relu'))
        model.add(L.MaxPooling2D())
    model.add(L.Flatten())
    model.add(L.Dense(128,activation='relu'))
    model.add(L.Dropout(rate))
    model.add(L.Dense(100,activation='softmax'))
    model.compile(optimizer=tf.keras.optimizers.Adam(.001),loss='sparse_categorical_crossentropy',metrics=['acc'])
    model.fit(x_train,labels[training],validation_data=(x_val,labels[val]),epochs=15,batch_size=64,
        class_weight={i:weight if i in targets else 1. for i in range(100)},
        callbacks=[Save(),tf.keras.callbacks.CSVLogger(str(folder/(tag+'.csv')))],verbose=2)
