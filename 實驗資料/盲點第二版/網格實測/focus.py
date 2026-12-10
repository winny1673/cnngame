"""Supplemental 100-class runs. Both target classes receive the same weight."""
from pathlib import Path
import time, json, sys
import numpy as np
from PIL import Image
import tensorflow as tf
from tensorflow.keras import layers as L
meta=json.loads(Path('CIFAR100/meta.json').read_text())
data=np.load('/tmp/bs_cifar.npz')
images=data['images']
labels=data['labels']
indices=np.load('CIFAR100_indices.npy')
names=meta['names']
x=images[indices].astype('float32')/255
y=tf.keras.utils.to_categorical(labels[indices],100)
truth=meta['targets']
target_ids=[names.index(name) for name in truth]
photos=np.array([np.asarray(Image.open(Path('../CIFAR100')/f).convert('RGB').resize((32,32),Image.Resampling.LANCZOS)) for f in meta['files']],np.float32)/255
out=Path('加權補充')
out.mkdir(exist_ok=True)
class Evidence(tf.keras.callbacks.Callback):
    def on_epoch_end(self,epoch,logs=None):
        if epoch+1 not in (5,10,15):return
        scores=self.model(photos,training=False).numpy()
        val=self.model(x[10000:],training=False).numpy()
        actual=labels[indices[10000:]]
        record=dict(weight=w,epochs=epoch+1,batch_size=64,learning_rate=0.001,dropout_rate=rate or None,patience=None,metrics=logs,evidence=[])
        for a,t,p in zip(target_ids,truth,scores):
            predicted=val.argmax(axis=1)==a
            record['evidence'].append(dict(target=t,prediction=names[p.argmax()],target_score=float(p[a]),probabilities=p.tolist(),
               validation_correct=int(sum(predicted&(actual==a))),validation_predicted=int(predicted.sum()),validation_true=int(sum(actual==a))))
        print('prediction', [(a['prediction'],a['target_score']) for a in record['evidence']],flush=True)
        key=out/f'{tag}_E{epoch+1}'
        np.savez(key.with_suffix('.npz'),*self.model.get_weights())
        key.with_suffix('.json').write_text(json.dumps(record,allow_nan=False))
for w,rate in [(int(i.split(',')[0]),float(i.split(',')[1])) for i in sys.argv[1:]]:
    tag=f'W{w}_DO{int(rate*100)}'
    print(tag,flush=True)
    tf.keras.backend.clear_session()
    tf.keras.utils.set_random_seed(42)
    model=tf.keras.Sequential([L.Input((32,32,3)),L.Conv2D(32,3,padding='same',activation='relu'),
        L.MaxPooling2D(),L.Conv2D(64,3,padding='same',activation='relu'),L.MaxPooling2D(),L.Flatten(),L.Dense(128,activation='relu')])
    if rate:model.add(L.Dropout(rate))
    model.add(L.Dense(100,activation='softmax'))
    model.compile(optimizer=tf.keras.optimizers.Adam(learning_rate=.001),loss='categorical_crossentropy',metrics=['acc'])
    class_weights={j:(w if j in target_ids else 1) for j in range(100)}
    model.fit(x[:10000],y[:10000],validation_data=(x[10000:],y[10000:]),epochs=15,batch_size=64,
              class_weight=class_weights,callbacks=[Evidence(),tf.keras.callbacks.CSVLogger(str(out/(tag+'.csv')))],verbose=2)
