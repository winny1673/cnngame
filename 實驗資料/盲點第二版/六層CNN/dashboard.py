import json,time,sys,os
from pathlib import Path
def update():
    rows=[]
    for line in Path('epochs.jsonl').read_text().splitlines():
        try:rows.append(json.loads(line))
        except json.JSONDecodeError:break
    if not rows:return
    done=Path('verified.json').exists()
    best=max(rows,key=lambda r:r['metrics']['val_accuracy'])
    status=f"最佳驗證輪次 {best['epoch']}　·　驗證準確率 {best['metrics']['val_accuracy']:.2%}"
    if done:
        final=json.loads(Path('verified.json').read_text())
        status+=f"　·　測試準確率 {final['test_accuracy']:.2%}　·　測試損失 {final['test_loss']:.3f}"
    page='''<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'''+('' if done else '<meta http-equiv="refresh" content="45">')+'''<title>盲點｜六層 CNN 實測</title>
<style>*{box-sizing:border-box}body{background:#f6f3eb;color:#173937;margin:auto;max-width:1180px;padding:4vw;font:16px/1.65 system-ui;font-variant-numeric:tabular-nums}h1{margin:0;font-size:clamp(23px,3vw,40px)}h2{font-size:20px}section{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:24px 0}article{background:white;padding:15px;display:flex;align-items:center;gap:18px}img{width:32%;border-radius:4px}span{font-size:13px}strong{font-size:20px}table{width:100%;border-collapse:collapse;white-space:nowrap;text-align:right}th,td{padding:7px;border-bottom:1px solid #c7cfc7}th{color:white;background:#194041;position:sticky;top:0}tr.best{background:#fbe0ac}.hit{color:#017553;font-weight:bold}main{overflow:auto;max-height:60vh}svg{width:100%;background:white}p{margin:8px 0}figure{margin:0}figcaption{font-weight:bold} @media(max-width:700px){section{grid-template-columns:1fr}article{font-size:14px}}</style>'''
    page+=f'<h1>紅電話和玻璃杯能認出來嗎？</h1><p>六層 CNN　／　已完成 {len(rows)} 輪，最多 60 輪</p><p>{status}</p><section>'
    for title,j in [('紅電話',0),('玻璃杯',1)]:
        a=best['evidence'][j]
        hits=[str(r['epoch']) for r in rows if r['evidence'][j]['rank']==1]
        page+=f"""<article><img src="../CIFAR100/{a['file']}" alt="{title}"><div><b>{title}　·　{a['target']}</b><br>最佳驗證輪的首選 <strong>{a['prediction']}</strong><br>正解排名 {a['rank']} / 100　分數 {a['score']:.3%}<br><span>辨識正確的輪次　{'、'.join(hits) or '尚無'}</span></div></article>"""
    page+='</section><section>'
    for label,field in [('準確率','accuracy'),('損失','loss')]:
        limit=1 if field=='accuracy' else max(r['metrics'][k] for r in rows for k in ('loss','val_loss'))*1.05
        page+=f'<figure><figcaption>{label}　<span style="color:#147383">訓練</span>　<span style="color:#b5501d">驗證</span></figcaption><svg viewBox="0 0 470 185">'
        for n in (0,.5,1):
            y=151-132*n
            page+=f'<text x="6" y="{y+4}" font-size="12">{limit*n:.2f}</text><path d="M40 {y}H454" stroke="#e1e3de"/>'
        for k,color in [(field,'#147383'),('val_'+field,'#b5501d')]:
            pts=' '.join(f"{41+i*410/max(len(rows)-1,1)},{151-132*r['metrics'][k]/limit}" for i,r in enumerate(rows))
            page+=f'<polyline points="{pts}" fill="none" stroke="{color}" stroke-width="2.4"/>'
        page+=f'<text x="40" y="174" font-size="12">1</text><text x="430" y="174" font-size="12">{len(rows)}</text></svg></figure>'
    page+='</section><h2>各輪預測與調整紀錄</h2><p>金色標示驗證準確率最高的第一輪。正解分數是正確類別的 softmax 輸出。學習率為該輪訓練使用的數值。</p><main><table><thead><tr><th>輪次<th>學習率<th>驗證準確率<th>驗證損失<th>電話首選<th>正解排名<th>電話分數<th>杯子首選<th>正解排名<th>杯子分數</tr></thead>'
    for r in rows[::-1]:
        m=r['metrics']
        page+=f"""<tr class="{'best' if r==best else ''}"><td>{r['epoch']}<td>{m.get('learning_rate',0):.5g}<td>{m['val_accuracy']:.2%}<td>{m['val_loss']:.3f}"""
        for a in r['evidence']:page+=f"""<td class="{'hit' if a['rank']==1 else ''}">{a['prediction']}<td>{a['rank']}<td>{a['score']:.3%}"""
        page+='</tr>'
    page+='</table></main><p>訓練 45,000 張，驗證 5,000 張。批次 128，Dropout 首段 15%，其餘 30%。以驗證準確率選模型，耐心 10 輪。驗證損失連續 4 輪沒改善時，學習率減半，下限 0.00001。證物採第二版清晰圖，縮至 32 × 32、除以 255。</p></html>'
    Path('dashboard.tmp').write_text(page)
    Path('dashboard.tmp').replace('六層CNN實測.html')
if __name__=='__main__':
    update()
    if len(sys.argv)>1:
        deadline=time.monotonic()+14500
        while not Path('result.json').exists() and time.monotonic()<deadline:
            time.sleep(20)
            update()
