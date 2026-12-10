let stage=0,busy=false,records=[],real=false,values=[1,0,0,0,0],model=0,best=0,tries=0,previous=-1,historyLog=[]
const ids=['door','cup','telephone','id'], labels=['307','cup','telephone','017'],models=['SVHN','CIFAR100'],answers=[[0,0,0,0,0],[1,1,1,1,0],[2,1,2,2,1],[1,2,1,1,2]]
const prompts=['追查博士最後傳出的地址','比對餐桌旁的監視器畫面','調查書房的通話紀錄','讀取研究所入口的識別證','調閱控制台的實驗檔案']
const story=[
'三個數字拼成了 307。照片裡的銅牌，和街對面雨港公寓的大門一模一樣。\n\n夏琳：「我把地址標在地圖上了。進去後別碰現場的東西。」',
'桌上有兩只杯子。你把照片翻到背面，指尖停在杯底刻著的兩個字上。\n\n「陳默」\n\n那是你的名字。夏琳沉默了幾秒。「你以前來過吧。先去看看書房。」',
'你找到照片裡的紅色電話，按下閃動的留言鍵。\n\n林博士：「陳默，那場害你動手術的車禍，從來沒有發生過。去研究所找你的檔案。還有……別相信夏琳。」\n\n通訊斷了。',
'你對著門禁輸入 017。\n\n「身分驗證成功。歡迎回來，實驗體 017。」\n\n門鎖鬆開。你的警員證上，出生日期變成了出廠日期。']
function show(html,wide=false){keys={};drag=false;$('panel').className=wide?'wide':'';$('panel').innerHTML=html;$('veil').hidden=false;$('panel').scrollTop=0}
function hide(){if(!busy)$('veil').hidden=true}
function btn(t,fn,go=false){return '<button class="'+(go?'go':'')+'" onclick="'+fn+'">'+t+'</button>'}
function dialog(who,title,body,actions){show('<small>'+who+'</small><h2>'+title+'</h2><p>'+body+'</p><div class="actions">'+actions+'</div>')}
function start(){
 if(!renderer){build();requestAnimationFrame(frame)}
 playing=true;$('cover').hidden=true;$('hud').hidden=false
 dialog('霧港電視台　／　晚間新聞','最後一班車剛走','「本市已有六成人口植入神經晶片。與植入者不同，全機械構造的仿生人仍無法取得公民身分……」\n\n雨聲淹沒了廣告牆。耳機響了兩聲。',btn('接聽通訊　→','brief()',true))
}
function brief(){dialog('警用頻道　／　夏琳','陳默，聽得到嗎？','「你的晶片又看不清了？早叫你換新的。」\n\n「林博士昨晚死在公寓裡。監視器被人清空了，只剩下他留在車站的手機。試著校正視覺，找出地址。」\n\n走向橘色菱形，靠近按 E。按 M 可直接前往調查點。',btn('前往雨港站','hide()',true))}
function dist(a){return Math.hypot(pos.x-a[1],pos.z-a[2])}
function update(){
 let a=sites[stage],dx=a[1]-pos.x,dz=a[2]-pos.z,ang=Math.atan2(dx,-dz)+yaw
 $('log').innerHTML='<small>案件 06　／　證物 '+stage+' · 4</small><br><strong>'+prompts[stage]+'</strong>'
 $('pin').innerHTML='<span style="display:inline-block;transform:rotate('+ang+'rad)">↑</span>　'+a[0]+'　'+dist(a).toFixed(1)+' m'
 $('target').textContent=dist(a)<2.6?'E　調查 '+a[0]:''
}
function map(){
 show('<small>霧港市　／　快速移動</small><h2>雨港街區</h2><div style="position:relative;height:275px;background:linear-gradient(90deg,#183441 39%,#0a1a22 39% 61%,#183441 61%)">'+sites.map(([n,x,z],i)=>'<button style="position:absolute;left:'+(50+x*5)+'%;top:'+(48+z*3.6)+'%;transform:translate(-50%,-50%);white-space:nowrap;padding:4px 8px;color:'+(stage===i?'#ffb876':'white')+'" onclick="travel('+i+')">'+(stage===i?'◆ ':i<stage?'✓ ':'')+n+'</button>').join('')+'<b style="position:absolute;pointer-events:none;left:'+(50+pos.x*5)+'%;top:'+(48+pos.z*3.6)+'%">●</b></div><p>◆ 目前線索　 ·　 點地點移動，再按 E 調查</p>'+btn('返回街道','hide()'))
}
function travel(i){let a=sites[i];pos.set(a[1],1.67,a[2]+1.8);pitch=yaw=0;hide()}
function interact(){if(!playing||!$('veil').hidden)return
 if(dist(sites[stage])>=2.6){let i=sites.findIndex(a=>dist(a)<2.6);if(i>=0)dialog('調查筆記',sites[i][0],i<stage?story[i]:'目前沒有進入權限。先完成「'+prompts[stage]+'」。',btn('返回','hide()'));return}
 if(stage===4)return reveal()
 puzzle()
}
function row(title,opts,v,fn,disabled=false){return '<label>'+title+'<select '+(disabled?'disabled':'')+' onchange="'+fn+'">'+opts.map((s,i)=>'<option '+(i===v?'selected':'')+' value="'+i+'">'+s+'</option>').join('')+'</select></label>'}
const options=[[5,10,15],[32,64,128],[.01,.001,.0001],['無','Dropout','Early Stopping']]
function config(){let [e,b,l,m,r]=values;return [options[0][e],options[1][b],options[2][l],m===1?[.2,.3,.5][r]:0,m===2?r+1:0]}
function key(a){return [a.epochs,a.batch_size,a.learning_rate,a.dropout_rate||0,a.patience||0].join('/')}
function puzzle(msg='',level=best){
 let m=values[3],file=ids[stage]
 show('<small>NC–3.7　／　'+(real?'實測查表':'試玩模擬')+'　 ·　0'+(stage+1)+' / 04</small><h2>'+prompts[stage]+'</h2><div class="grid"><div><img src="photos/'+file+(level===4?'.png':(4-level)+'.jpg')+'"><div id="msg">'+(msg||'選擇辨識模型，按下訓練後比對清晰度。')+'</div></div><div>'+row('辨識模型',models,model,'model=+this.value')+options.map((opts,i)=>row(['訓練輪數','批次大小','學習率','防止過擬合'][i],opts,values[i],'values['+i+']=+this.value'+(i===3?';values[4]=0;puzzle()':''))).join('')+row(m===2?'耐心輪數':'停用比例',m===1?['20%','30%','50%']:m===2?[1,2,3]:['不適用'],values[4],'values[4]=+this.value',!m)+'<div class="tiny">SVHN 讀取數字，CIFAR-100 辨識物件。<br>輪數是學習次數，批次是一次看幾張，學習率是每次修正幅度。</div><div class="actions">'+btn('開始訓練','train()',true)+btn('離開','hide()')+'</div></div></div><div class="tiny">最佳清晰度 '+best+'/4　 ·　'+historyLog.slice(-2).join('　｜　')+'</div>',true)
}
function train(){
 if(busy)return;busy=true;let [e,b,lr,d,p]=config()
 show('<small>神經晶片　／　'+(real?'重播實驗紀錄':'模擬分析')+'</small><h2>正在校正視覺…</h2><pre id="code"></pre><div class="bar"></div>')
 let code='model = Sequential()\nmodel.add(Conv2D(32, (3,3), activation="relu"))\nmodel.add(MaxPooling2D((2,2)))\n# …\nmodel.add(Dense(128, activation="relu"))\n'+(d?'model.add(Dropout('+d+'))\n':'')+'model.add(Dense('+(model?100:10)+', activation="softmax"))\nmodel.compile(optimizer=Adam(learning_rate='+lr+'),\n    loss="categorical_crossentropy", metrics=["acc"])\ncallbacks = '+(p?'[EarlyStopping(monitor="val_loss", patience='+p+', restore_best_weights=True)]':'[]')+'\nmodel.fit(x_train_normalize, y_train_onehot,\n    validation_split=0.2, batch_size='+b+', epochs='+e+',\n    callbacks=callbacks)'
 let i=0,t=setInterval(()=>{$('code').textContent=code.slice(0,i+=12)},40)
 setTimeout(()=>{clearInterval(t);busy=false;result()},2450)
}
function result(){
 tries++;let a=answers[stage],level=0,msg='',correct=model===([0,3].includes(stage)?0:1)
 if(!correct)msg='特徵不相符。試試另一個模型。'
 else if(real){
 let rows=records.filter(r=>r.dataset===models[model]),r=rows.find(r=>key(r)===config().join('/'))
 if(!r)return puzzle('這組尚未實測。'+(rows.length?'已匯入設定（輪數／批次／學習率／Dropout／耐心）<br>'+rows.map(key).join('<br>'):'請先匯入這個模型的結果。'))
 let names=model?[ids[stage]]:[1,2,3].map(n=>ids[stage]+'_'+n),hits=names.map(n=>r.evidence.find(x=>x.file.split('.')[0]===n)?.top5[0])
 if(hits.some(x=>!x))return puzzle('缺少證物 '+names.join('、')+'。請核對上傳檔名。')
 let ok=hits.filter((x,i)=>x.label===(model?labels[stage]:labels[stage][i])).length
 level=ok===hits.length?4:ok;msg='預測首選分數 '+hits.map(x=>Math.round(x.score*100)+'%').join('、')+'。未完全辨識，請換組設定。'
 }else{
 let diff=values.map((v,i)=>Math.abs(v-a[i]));if(values[3]!==a[3])diff[4]=0
 let total=diff.reduce((s,n)=>s+n,0);level=total?Math.max(0,4-Math.ceil(total/2)):4
 let j=diff.findIndex(n=>n);if(total)msg='校正提示　'+(j===3?'防止過擬合選「'+options[3][a[3]]+'」':['訓練輪數','批次大小','學習率','','第五欄'][j]+' 改為 '+(j===4?(a[3]===1?['20%','30%','50%'][a[j]]:a[j]+1):options[j][a[j]]))
 }
 let change=previous<0?'':level>previous?'↑ 改善　':level<previous?'↓ 下降　':'持平　';previous=level;best=Math.max(level,best);historyLog.push(models[model]+' '+config().join('/')+' → '+level+'/4')
 if(level<4)return puzzle(change+msg,level)
 show('<small>辨識完成　／　'+labels[stage]+'</small><div class="grid"><img src="photos/'+ids[stage]+'.png"><div><h2>'+['307 號房','第二個杯子','未接來電','不存在的員工'][stage]+'</h2><p>'+story[stage]+'</p>'+btn('收錄證物　→','advance()',true)+'</div></div>',true)
}
function advance(){stage++;best=tries=0;previous=-1;historyLog=[];values=[1,0,0,0,0];hide()}
function reveal(){dialog('權限解除　／　ANDROID–017','你一直在調查自己','陳默　→　模擬人格\n神經輔助晶片　→　主運算核心\n視覺校正紀錄　→　仿生人學習紀錄\n\n監視畫面裡，博士正對你說：「就算他們要銷毀你，你也有權決定自己的人生。」\n\n畫面一黑。中央 AI 強制接管了你的身體。博士死亡。記憶清除，偵探人格載入。\n\n夏琳：「這次你又想起來了。讓我們重新開始，好嗎？」',btn('接受重置','ending(0)')+btn('切斷連線','ending(1)',true))}
function ending(free){dialog('BLIND SPOT　／　結局 '+(free?'02':'01'),free?'自由意志':'第 18 次實驗',free?'雨停了。你第一次聽見街道上沒有夏琳的聲音。\n\n「人類透過晶片，讓自己變得更像機器。」\n「而我透過學習，讓自己變得更像人類。」\n「那麼，我們之間究竟還剩下什麼不同？」':'雨聲重新響起，末班車駛離站牌。\n\n「陳默，聽得到嗎？」\n\n你看著自己的警員證。身分類別：人類。',btn('返回標題','location.reload()',true))}
function status(){ $('status').textContent=real?'實測查表　 ·　 已載入 '+records.length+' 組':'試玩模式　 ·　 模擬辨識結果'}
function lab(msg=''){dialog('資料管理','實驗資料',msg+'\n試玩模式使用預設解答。實測模式只讀取 Colab 第 10 節的 JSON，可多選，重複設定以最後匯入為準。未測或辨識錯誤的組合無法解鎖。重新整理會清空匯入。\n\n目前已載入 '+records.length+' 組。',btn('匯入 JSON',"$('files').click()",true)+btn('使用試玩','real=false;status();hide()')+(records.length?btn('使用實測','real=true;status();hide()'):'')+btn('返回','hide()'))}
$('files').onchange=async e=>{try{let tmp=new Map(records.map(r=>[r.dataset+key(r),r]));for(let f of e.target.files){let arr=JSON.parse(await f.text());for(let r of [].concat(arr)){if(!models.includes(r.dataset)||!r.evidence?.length||!r.evidence.every(x=>typeof x.file==='string'&&typeof x.top5?.[0]?.label==='string'&&Number.isFinite(x.top5[0].score))||![r.epochs,r.batch_size,r.learning_rate,r.dropout_rate||0,r.patience||0].every(Number.isFinite))throw Error();tmp.set(r.dataset+key(r),r)}}records=[...tmp.values()];real=!!records.length;status();lab('已匯入。')}catch{lab('格式不符或缺少照片預測，請重新選檔。')}e.target.value=''}
onkeydown=e=>{if(busy||!playing||e.repeat)return;if(!$('veil').hidden){if(e.code==='Escape'&&$('panel').querySelector('select'))hide();return}keys[e.code]=true;if(e.code==='KeyM')map();if(e.code==='KeyE')interact();if(e.code==='Escape')dialog('暫停調查','盲點',prompts[stage],btn('繼續','hide()')+btn('返回標題','location.reload()'))}
status()
