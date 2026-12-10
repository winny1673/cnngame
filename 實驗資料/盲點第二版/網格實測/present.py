from pathlib import Path
import json,zipfile,hashlib
read=lambda f:json.loads(Path(f).read_text())
sv=read('SVHN_共同命中.json')
cifar=read('CIFAR100_補樣共同設定.json')
assert len(cifar)==3 and cifar[1]['epochs']==10
r=sv[0]
selected=[r,cifar[1]]
for a in selected:
    assert all(e['truth']==e['top5'][0]['label'] for e in a['evidence'])
Path('四張共同命中.json').write_text(json.dumps(selected,indent=2))
weights=f"SVHN/B{r['batch_size']}_LR{r['learning_rate']}_D{int((r['dropout_rate'] or 0)*100)}_{r['weights_epoch']}.npz"
s=f"""<p><b>兩組能讀對四張照片的設定</b></p>
<p>SVHN 有 {len(sv)} 組同時認對 307 與 017。以六個數字中分數最低者排序，首選為 {r['epochs']} 輪上限、批次 {r['batch_size']}、學習率 {r['learning_rate']}、{('Dropout '+str(int(r['dropout_rate']*100))+'%') if r['dropout_rate'] else ('耐心 '+str(r['patience'])+' 輪' if r['patience'] else '無防過擬合')}。六位數的最低單字分數為 {min(e['target_score'] for e in r['evidence']):.2%}。下表第 10 輪是能同時辨識玻璃杯與電話的 CIFAR-100 補樣設定。</p>"""
p=Path('實測報告.html')
p.write_text(p.read_text().replace('<details open style=',s+'<details open style=',1))
with zipfile.ZipFile('報告與實驗結果.zip','w',compression=zipfile.ZIP_DEFLATED) as z:
    for ext in ('*.csv','*.html','*.json','*.py','*.log','*.npy'):
        for f in Path('.').glob(ext):
            if f.name!='template.html': z.write(f)
    for path in ('SVHN','CIFAR100'):
        for f in Path(path).glob('*.json'):z.write(f)
        for f in (Path('..')/path).glob('*.png'):z.write(f,'photos/'+path+'/'+f.name)
    for f in (weights,'補樣實驗/W3_DO50_E10.keras'):
        z.write(f)
with zipfile.ZipFile('報告與實驗結果.zip') as z:assert z.testzip() is None
print('verified',weights)
