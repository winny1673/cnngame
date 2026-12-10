import tensorflow as tf, json, hashlib, numpy as np
from tensorflow.keras import layers as L
from PIL import Image
from pathlib import Path
def read_photo(f):
    return np.asarray(Image.open(f).convert('RGB').resize((32,32),Image.Resampling.LANCZOS))

rows=[]
for dataset in ['CIFAR100','SVHN']:
 for r in json.loads(Path(dataset+'_game.json').read_text()):
    key=r['id']
    names=range(100 if dataset=='CIFAR100' else 10)
    rate=r['dropout_rate']
    model=tf.keras.Sequential([L.Input((32,32,3)),L.Conv2D(32,3,padding='same',activation='relu'),
        L.MaxPooling2D(),L.Conv2D(64,3,padding='same',activation='relu'),L.MaxPooling2D(),
        L.Flatten(),L.Dense(128,activation='relu')])
    if rate: model.add(L.Dropout(rate))
    model.add(L.Dense(len(names),activation='softmax'))

    model.load_weights(key+'.weights.h5')
    for a in r['evidence']:
        p=Path('..')/dataset/a['file']
        assert hashlib.sha256(p.read_bytes()).hexdigest()==a['sha256']
        q=Path('..')/('hidden' if dataset=='CIFAR100' else 'hiddenDigits')/a['file']
        scores=model(np.stack([read_photo(p),read_photo(q)]).astype('float32')/255,training=False).numpy()
        labels=list('0123456789') if dataset=='SVHN' else json.load(open('labels.json'))
        assert labels[np.argmax(scores[0])]==a['top5'][0]['label'] and abs(float(scores[0].max())-a['top5'][0]['score'])<.0001
        rows.append([key,a['file'],a['truth'],labels[np.argmax(scores[0])],float(scores[0].max()),labels[np.argmax(scores[1])],float(scores[1].max())])
Path('verification.json').write_text(json.dumps(rows,indent=2))
print('verified',len(rows))
