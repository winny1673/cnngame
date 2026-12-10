"""Reopen the Keras checkpoint and compare predictions to the restored model."""
import json,sys,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
import tensorflow as tf
data=np.load(sys.argv[1],allow_pickle=False)
names=json.loads(Path('labels.json').read_text())
restored=json.loads(Path('result.json').read_text())
net=tf.keras.models.load_model('best.keras',compile=False)
net.compile(loss='sparse_categorical_crossentropy',metrics=['accuracy'])
test_loss,test_acc=net.evaluate(data['images'].astype(np.float32)/255.,data['labels'].reshape(-1,1),batch_size=32,verbose=0)
rows=[json.loads(x) for x in Path('epochs.jsonl').read_text().splitlines()]
assert restored['best_epoch']==1+np.argmax([r['metrics']['val_accuracy'] for r in rows])
for e in restored['evidence']:
    photo=Path('../CIFAR100')/e['file']
    assert hashlib.sha256(photo.read_bytes()).hexdigest()==e['sha256']
    x=np.array(Image.open(photo).convert('RGB').resize((32,32),Image.Resampling.LANCZOS),dtype=np.float32)[None,...]/255
    score=net(x,training=False).numpy()[0]
    np.testing.assert_allclose(score,e['probabilities'],atol=1e-5)
    assert names[score.argmax()]==e['prediction']
    print(e['file'],e['prediction'],e['rank'],e['score'])
print(test_loss,test_acc)
restored.update(test_loss=test_loss,test_accuracy=test_acc,checkpoint_verified=True)
Path('verified.json').write_text(json.dumps(restored,indent=2))
