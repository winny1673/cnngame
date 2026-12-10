"""Run from this folder. Pass a local CIFAR-100 fine-label npz cache or use the Keras loader."""
import sys, time, os, json, hashlib, csv
from pathlib import Path
import numpy as np
from PIL import Image
import tensorflow as tf
from tensorflow.keras import layers, models
from tensorflow.keras.callbacks import EarlyStopping, ReduceLROnPlateau
tf.keras.utils.set_random_seed(42)
EPOCHS=60
BATCH_SIZE=128
LEARNING_RATE=1e-3
print('TensorFlow',tf.__version__,tf.config.list_physical_devices(),flush=True)
if len(sys.argv)>1:
    data=np.load(sys.argv[1],allow_pickle=False)
    x_train,y_train,names=data['images'],data['labels'].reshape(-1,1),data['names'].tolist()
    assert x_train.shape==(50000,32,32,3) and names[28]=='cup' and names[86]=='telephone'
else:
    (x_train,y_train),(x_test,y_test)=tf.keras.datasets.cifar100.load_data(label_mode="fine")
    names=json.loads(Path('labels.json').read_text())
x_train=x_train.astype('float32')/255.
data_augmentation=tf.keras.Sequential([layers.RandomFlip('horizontal'),layers.RandomTranslation(height_factor=0.1,width_factor=0.1),layers.RandomRotation(0.08)])
def build_cifar100_cnn(learning_rate=1e-3,dropout_rate=0.3):
    model=models.Sequential([layers.Input(shape=(32,32,3)),data_augmentation])
    for filters in (64,128,256):
        for _ in range(2):
            model.add(layers.Conv2D(filters,(3,3),padding='same',use_bias=False))
            model.add(layers.BatchNormalization())
            model.add(layers.Activation('relu'))
        model.add(layers.MaxPooling2D((2,2)))
        model.add(layers.Dropout(dropout_rate*0.5 if filters==64 else dropout_rate))
    model.add(layers.Flatten())
    model.add(layers.Dense(256,use_bias=False))
    model.add(layers.BatchNormalization())
    model.add(layers.Activation('relu'))
    model.add(layers.Dropout(dropout_rate))
    model.add(layers.Dense(100,activation='softmax'))
    model.compile(optimizer=tf.keras.optimizers.Adam(learning_rate=learning_rate),loss='sparse_categorical_crossentropy',metrics=['accuracy'])
    return model

model=build_cifar100_cnn(learning_rate=LEARNING_RATE,dropout_rate=0.3)
print('params',model.count_params())
targets=['telephone','cup']
paths=[Path('../CIFAR100')/(t+'.png') for t in targets]
photos=np.array([np.array(Image.open(p).convert('RGB').resize((32,32),Image.Resampling.LANCZOS)) for p in paths],np.float32)/255
def predict(net):
    a=net(photos,training=False).numpy()
    return [dict(target=t,file=path.name,sha256=hashlib.sha256(path.read_bytes()).hexdigest(),prediction=names[int(q.argmax())],score=float(q[names.index(t)]),rank=int(1+sum(q>q[names.index(t)])),top5=[(names[j],float(q[j])) for j in np.argsort(-q)[:5]],probabilities=q.tolist()) for t,path,q in zip(targets,paths,a)]
class Record(tf.keras.callbacks.Callback):
    def on_epoch_end(self,e,logs=None):
        pred=predict(self.model)
        print('Epoch',e+1,'elapsed',round(time.monotonic()-start),[(p['target'],p['prediction'],round(p['score'],5),p['rank']) for p in pred],flush=True)
        with open('epochs.jsonl','a') as f:f.write(json.dumps(dict(epoch=e+1,metrics=logs,evidence=pred))+'\n')
    def on_train_batch_end(self,batch,logs=None):
        if batch in (9,99,199,299):print(batch+1,'batches',round(time.monotonic()-start,2),'seconds',flush=True)
stop=EarlyStopping(monitor='val_accuracy',patience=10,restore_best_weights=True,verbose=1)
callbacks=[stop,ReduceLROnPlateau(monitor='val_loss',factor=.5,patience=4,min_lr=1e-5,verbose=1),
 tf.keras.callbacks.ModelCheckpoint('best.keras',monitor='val_accuracy',mode='max',save_best_only=True),
 tf.keras.callbacks.CSVLogger('history.csv'),Record()]
start=time.monotonic()
Path('epochs.jsonl').write_text('')
history=model.fit(x_train,y_train,batch_size=BATCH_SIZE,epochs=EPOCHS,validation_split=.1,callbacks=callbacks,verbose=2)
result=dict(best_epoch=int(stop.best_epoch)+1,epochs=len(history.history['loss']),evidence=predict(model))
Path('result.json').write_text(json.dumps(result,indent=2))
if len(sys.argv)==1:print(model.evaluate(x_test.astype('float32')/255.,y_test,verbose=0))
