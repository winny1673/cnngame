import sys, hashlib, io, json
import pyarrow.parquet as pq
import numpy as np
from PIL import Image
from pathlib import Path
src=sys.argv[1]
if hashlib.sha256(Path(src).read_bytes()).hexdigest()!='694865d6b990e234804f01268586c41e88bcbbb75e20858432c05ad4081aca23': raise ValueError('unexpected data')
table=pq.read_table(src)
names=json.loads(table.schema.metadata[b'huggingface'])['info']['features']['fine_label']['names']
images=np.asarray([np.array(Image.open(io.BytesIO(v.as_py()['bytes'])).convert('RGB')) for v in table['img']])
np.savez(sys.argv[2],images=images,labels=table['fine_label'].to_numpy(),names=names)
