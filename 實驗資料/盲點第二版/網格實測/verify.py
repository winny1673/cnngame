from pathlib import Path
import numpy as np
import json, hashlib
from PIL import Image
import tensorflow as tf
from tensorflow.keras import layers as L

def read_json(path):
    return json.loads(path.read_text())

for ds in ('CIFAR100', 'SVHN'):
    root = Path(ds)
    meta = read_json(root / 'meta.json')
    inputs = []
    for filename, digest in zip(meta['files'], meta['hashes']):
        path = Path('..') / ds / filename
        assert hashlib.sha256(path.read_bytes()).hexdigest() == digest
        image = Image.open(path).convert('RGB').resize((32,32), Image.Resampling.LANCZOS)
        inputs.append(np.array(image))
    inputs = np.array(inputs, dtype=np.float32) / 255.
    # At inference dropout is disabled. Every checkpoint uses the same eight weight arrays.
    model = tf.keras.Sequential([
        L.Input((32, 32, 3)), L.Conv2D(32,3,padding='same',activation='relu'),
        L.MaxPooling2D(), L.Conv2D(64,3,padding='same',activation='relu'),
        L.MaxPooling2D(), L.Flatten(), L.Dense(128,activation='relu'),
        L.Dense(len(meta['names']),activation='softmax')])
    cache = {}
    count = 0
    largest_error = 0
    for path in sorted(root.glob('B*.json')):
        for result in read_json(path)['results']:
            key = path.stem + '_' + str(result['weights_epoch']) + '.npz'
            if key not in cache:
                with np.load(root / key, allow_pickle=False) as arrays:
                    model.set_weights([arrays['arr_'+str(j)] for j in range(8)])
                cache[key] = model(inputs, training=False).numpy()
            error = np.abs(cache[key] - np.array(result['probabilities'])).max()
            assert error < 1e-5, (key,error)
            largest_error = max(largest_error,error)
            count += 1
    print(ds, 'combinations',count,'checkpoints',len(cache),'maximum absolute error',float(largest_error), flush=True)
