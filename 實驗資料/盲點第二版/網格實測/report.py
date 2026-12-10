from pathlib import Path
import csv,json,math,itertools,hashlib,sys,base64
def read(p):return json.loads(p.read_text())
def dump(p,data):Path(p).write_text(json.dumps(data,ensure_ascii=False,allow_nan=False))
def save(p,items):
    with open(p,'w',encoding='utf-8-sig',newline='') as f:
        w=csv.DictWriter(f,fieldnames=list(items[0]));w.writeheader();w.writerows(items)
allrows=[]; stats=[];curves=[];pictures={}
groups=['cup','telephone','door','id']
for ds in ['CIFAR100','SVHN']:
    root=Path(ds);m=read(root/'meta.json'); labels=m['names']; truth=m['targets'];fn=m['files']
    for filename,h in zip(fn,m['hashes']):assert hashlib.sha256((Path('..')/ds/filename).read_bytes()).hexdigest()==h
    seen=set(); records=[];secs=0
    for file in sorted(root.glob('B*.json')):
        data=read(file);hist=data['history'];secs+=data['seconds']
        assert len(hist)==15
        for i,h in enumerate(hist):curves.append(dict(dataset=ds,run=file.stem,epoch=i+1,**h))
        for r in data['results']:
            e,b,lr,d,p,n,k=[r[a] for a in ('epochs','batch_size','learning_rate','dropout_rate','patience','actual_epochs','weights_epoch')]
            key=(e,b,lr,d,p);assert key not in seen;seen.add(key)
            assert not (d and p)
            # Independent recomputation of patience and selected epoch.
            best=0
            for j in range(e):
                if hist[j]['val_loss']<hist[best]['val_loss']:best=j
                if p and j-best>=p:break
            assert (n,k)==(j+1,best+1 if p else e)
            weights=file.stem+'_'+str(k)+'.npz'
            assert (root/weights).exists()
            meta=dict(dataset=ds,epochs=e,batch_size=b,learning_rate=lr,dropout_rate=d,patience=p,actual_epochs=n,weights_epoch=k,val_accuracy=hist[k-1]['val_acc'],val_loss=hist[k-1]['val_loss'])
            ev=[];probs=r['probabilities']
            for i,q in enumerate(probs):
                assert len(q)==len(labels) and abs(sum(q)-1)<1e-4 and min(q)>=0
                top=sorted(range(len(q)),key=q.__getitem__,reverse=True)[:5]
                ev.append(dict(file=fn[i],truth=truth[i],sha256=m['hashes'][i],target_score=q[labels.index(truth[i])],top5=[dict(label=labels[t],score=q[t]) for t in top]))
            records.append(dict(**meta,id=f'{ds}_{file.stem}_E{e}_ES{p or 0}',evidence=ev,history={z:[h[z] for h in hist[:n]] for z in hist[0]}))
            for name in (groups[:2] if ds=='CIFAR100' else groups[2:]):
                items=[a for a in ev if a['file'].split('.')[0].split('_')[0]==name]
                assert len(items)==(1 if ds=='CIFAR100' else 3)
                pred=''.join(a['top5'][0]['label'] for a in items);target=''.join(a['truth'] for a in items)
                scores=[a['target_score'] for a in items]
                allrows.append(dict(photo=name,**meta,method='Dropout' if d else 'Early Stopping' if p else '無',target=target,prediction=pred,correct=pred==target,target_score=math.prod(scores)**(1/len(scores)),per_digit=' / '.join(format(x,'.8g') for x in scores),weights=weights))
    print(ds,len(seen),'seconds',round(secs),flush=True)
    if '--final' in sys.argv:
        assert seen=={(e,b,l,d,p) for e,b,l,(d,p) in itertools.product([5,10,15],[32,64,128],[.01,.001,.0001],[(None,None),(.2,None),(.3,None),(.5,None),(None,1),(None,2),(None,3)])}
    dump(ds+'_game.json',records)
if not allrows:quit()
for name in groups:
    subset=[r for r in allrows if r['photo']==name]
    if not subset:continue
    for method in ['全部','無','Dropout','Early Stopping']:
        xx=[r for r in subset if method=='全部' or r['method']==method]
        if not xx:continue
        top=max(xx,key=lambda r:(r['correct'],r['target_score']))
        stats.append(dict(filter=method,count=len(xx),hits=sum(r['correct'] for r in xx),max_score=max(r['target_score'] for r in xx),**top))
        if method=='全部':print(name,len(xx),stats[-1]['hits'],top['prediction'],round(top['target_score'],6),top['weights'])
    pictures[name]='data:image/png;base64,'+base64.b64encode((Path('../clear')/(name+'.png')).read_bytes()).decode()
save('全部預測.csv',allrows);save('分組最佳.csv',stats);save('逐輪紀錄.csv',curves)
if Path('template.html').exists():
    Path('實測報告.html').write_text(Path('template.html').read_text().replace('/*DATA*/',json.dumps(allrows,ensure_ascii=False)).replace('/*PICS*/',json.dumps(pictures)).replace('/*EXTRA*/',Path('CIFAR100_補樣共同設定.json').read_text()))
