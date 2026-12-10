const visual=lab.querySelector('#visual img');
const advice=lab.querySelector('#advice');
const metrics=lab.querySelector('#metrics');
const compare=lab.querySelector('#compare');
const run=lab.querySelector('#run');
const fields=lab.querySelector('fieldset');
const code=lab.querySelector('pre');
const plots=lab.querySelectorAll('canvas');
const [prediction,confidence]=lab.querySelectorAll('#outcome b');
let activeCase='door';
const choices={
  model:['SVHN','CIFAR-100'], epochs:[10,30,60],batch:[128,256,512],rate:[.0001,.001,.01],
  mode:['Dropout','Early Stopping'],drop:[.3,.5,.7],patience:[3,5,10]
};
const labels={model:'辨識模型',epochs:'訓練輪數 Epochs',batch:'批次 Batch Size',rate:'學習率',mode:'防止過擬合',drop:'Dropout 比例',patience:'耐心值'};
const defaults={model:'SVHN',epochs:10,batch:128,rate:.001,mode:'Dropout',drop:.3,patience:10};
let config={...defaults};
let previous=null;
let playback=0;
let misses=0;
const percent=n=>(100*n).toFixed(2)+'%';
function options(){
  fields.replaceChildren();
  for(const [key,list] of Object.entries(choices)){
    if(key==='drop' && config.mode!=='Dropout'||key==='patience' && config.mode==='Dropout')continue;
    const row=document.createElement('div');
    if(key!=='mode')row.textContent=labels[key];
    const group=document.createElement('div');
    group.className='options';
    group.setAttribute('role','group');
    group.setAttribute('aria-label',labels[key]);
    for(const value of list){
      const b=document.createElement('button');
      b.textContent=key==='drop'?Math.round(value*100)+'%':value;
      b.setAttribute('aria-pressed',config[key]===value);
      b.onclick=()=>{
        config[key]=value;
        if(config.mode==='Dropout')config.patience=10;
        else config.drop=.3;
        options();
        advice.textContent='設定已選好。按「開始分析」更新結果。';
      };
      group.append(b);
    }
    row.append(group);
    fields.append(row);
  }
  const note=document.createElement('small');
  note.textContent=config.mode==='Dropout'?'Early Stopping 耐心固定為 10 輪':'Dropout 固定為 30%';
  fields.append(note);
}
function plot(result,count){
  plots.forEach((chart,index)=>{
    chart.width=600;chart.height=264;
    const ctx=chart.getContext('2d');
    ctx.font='21px monospace';
    const ceiling=index&&result?Math.ceil(Math.max(1,...result.history.flatMap(h=>[h[2],h[3]]))):index?5:1;
    for(let i=0;i<=4;i++){
      const y=16+51*i;
      ctx.fillStyle='#96aeaf';
      ctx.fillText((ceiling*(1-i/4)).toFixed(2),0,y+7);
      ctx.fillRect(65,y,520,.6);
    }
    if(!result)return;
    const x=i=>65+i*520/Math.max(1,result.stop-1);
    ctx.fillText('1',65,254);
    ctx.fillText('Epoch',286,254);
    ctx.fillText(result.stop,550,254);
    for(const line of [0,1]){
      ctx.strokeStyle=line?'#ffb750':'#86f4d7';
      ctx.lineWidth=4;
      ctx.beginPath();
      result.history.slice(0,count).forEach((h,i)=>ctx.lineTo(x(i),220-204*h[2*index+line]/ceiling));
      ctx.stroke();
    }
    if(count>=result.best){
      ctx.fillStyle='#ffffff99';
      ctx.fillRect(x(result.best-1)-1,15,2,205);
    }
  });
}
function showResult(result){
  plot(result,result?.stop);
  const digits=lab.querySelector('#digits');
  digits.hidden=!result?.digits;
  if(result?.digits){
    const scores=result.digits.map((score,i)=>result.guess[i]+' → '+percent(score));
    digits.textContent=scores.join('　／　')+'\n綜合分數取三位預測分數的幾何平均';
  }
  prediction.textContent=result?.guess??'—';
  confidence.textContent=result?percent(result.score):'—';
  visual.style.filter='blur('+(result?.correct?0:(result?.blur??19))+'px)';
  metrics.textContent='綠線　訓練　　橘線　驗證';
  if(!result)return;
  const [train,valid]=result.history[result.best-1];
  metrics.textContent=(result.run?'Run '+result.run+' ｜ ':'')+'綠線 訓練 '+percent(train)+'　橘線 驗證 '+percent(valid)+'　測試 '+percent(result.test)+' ｜ 停止 '+result.stop+' 輪，採用第 '+result.best+' 輪';
}
const skipDecode=lab.querySelector('#skipDecode');
function savedDecode(){
  try{
    const saved=JSON.parse(localStorage.getItem('blindspot.decode.'+activeCase));
    if(saved?.model===cases[activeCase][1]){
      const result=replayResult(saved);
      if(result?.correct)return result;
    }
  }catch{}
}
function finished(result){
  showResult(result);
  if(!result){
    if(config.model===cases[activeCase][1]){
      advice.textContent='缺少這組實測資料，請重新選擇設定。';
      compare.textContent='';
      return;
    }
    advice.textContent='模型不符。請用 '+cases[activeCase][1]+' 辨識這張照片。';
    compare.textContent='上一筆有效實驗已保留。';
    return;
  }
  if(previous){
    const changes=['epochs','batch','rate','drop','patience'].filter(k=>result.config[k]!==previous.config[k])
      .map(k=>labels[k]+' '+previous.config[k]+' → '+result.config[k]);
    const diff=100*(result.test-previous.test);
    compare.textContent=(changes.join('、')||'與上次設定相同')+'\n預測 '+previous.guess+' → '+result.guess+'　測試準確率 '+(diff>0?'+':'')+diff.toFixed(1)+' 個百分點';
  }else compare.textContent='已記錄第一筆結果，下一次可比較差異。';
  previous=result;
  records[activeCase].previous=result;
  if(result.correct){
    if(!records[activeCase].done)pendingScene=activeCase;
    records[activeCase].done=true;
    try{localStorage.setItem('blindspot.decode.'+activeCase,JSON.stringify(result.config))}catch{}
    skipDecode.hidden=false;
    skipDecode.textContent='跳過結果畫面';
    if(activeCase==='door'){
      solved=true;
      drawPhone();
    }
    advice.textContent='辨識完成，結果已存入案件簿。點右上角返回，繼續調查。';
    return;
  }
  misses++;
  const goal=strongestMatch();
  if(!goal){advice.textContent='缺少可通關的實測紀錄。';return}
  const hintText=measuredHint(result);
  advice.textContent=hintText||'目前找不到只改一項就能改善的設定。可套用已辨識成功的組合。';
  if(misses>=2||!hintText){
    const suggested=document.createElement('button');
    suggested.textContent='套用建議';
    suggested.onclick=()=>{
      Object.assign(config,goal);
      options();
      advice.textContent='已套用建議，請重新分析。';
    };
    advice.append(suggested);
  }
}
function resetPlayback(){
  cancelAnimationFrame(playback);
  playback=0;
  fields.disabled=run.disabled=skipDecode.disabled=false;
  const badge=lab.querySelector('#subject button');if(badge)badge.disabled=false;
  code.hidden=true;
  run.textContent='開始分析';
}
function openLab(key='door'){
  keys.clear();
  drag=null;
  activeCase=key;
  const canSkip=records[key]?.done||savedDecode();
  skipDecode.hidden=!canSkip;
  skipDecode.disabled=false;
  skipDecode.textContent=records[key]?.done?'跳過結果畫面':'跳過已解碼圖片';
  lab.querySelector('#scoreLabel').textContent=cases[key][1]==='SVHN'?'綜合分數':'信心分數';
  const [name,model,,,next]=cases[key];
  const rec=records[key]??={config:{...defaults,model},previous:null,misses:0};
  ({config,previous,misses}=rec);
  visual.src=key==='door'?doorPhoto:evidencePhotos[key];
  visual.alt=name;
  document.querySelector('#subject').textContent='影像鑑識　／　'+name;
  lab.querySelector('#leave').textContent=inspecting?'← 返回手機':'← 返回現場';
  options();
  showResult(previous);
  compare.textContent=previous?'已載入此證物上次的分析。':'';
  advice.textContent=rec.done?next:(model==='SVHN'?'SVHN 用來讀數字。':'CIFAR-100 用來分辨物品。')+'先按「開始分析」，再看結果調整一項設定。';
  lab.showModal();
  if(inspecting&&previous){
    const badge=document.createElement('button');
    badge.textContent='可解 '+solutionCount(key);
    badge.onclick=()=>showSolutions(key);
    document.querySelector('#subject').append(' ',badge);
  }
  lab.scrollTop=0;
}
lab.querySelector('#leave').onclick=()=>lab.close();
skipDecode.onclick=()=>{
  if(!records[activeCase].done){
    const result=savedDecode();
    if(!result)return;
    config={...result.config};
    records[activeCase].config=config;
    finished(result);
  }
  lab.close();
};
lab.onclose=()=>{
  Object.assign(records[activeCase],{previous,misses});
  if(inspecting&&!heldObject)drawPhone();
  if(pendingScene){
    const key=pendingScene;
    pendingScene=null;
    if(key==='cup')teaTable.text='移開白瓷杯，查看登記單';
    else if(key==='telephone')publicPhone.text='拿起紅電話，播放留言';
    else afterEvidence(key);
  }
  if(playback){
    resetPlayback();
    showResult(previous);
    advice.textContent='已取消本次回放。';
  }
};
run.onclick=()=>{
  if(playback)return;
  const c={...config};
  const result=c.model===cases[activeCase][1]?replayResult(c):null;
  fields.disabled=run.disabled=skipDecode.disabled=true;
  const badge=lab.querySelector('#subject button');if(badge)badge.disabled=true;
  code.hidden=false;
  compare.textContent='';
  advice.textContent=lab.querySelector('em').textContent+'　／　分析回放中';
  showResult(null);
  if(innerWidth<=900)lab.scrollTop=0;
  const start=performance.now();
  function animate(now){
    const fraction=Math.min(1,(now-start)/2400);
    run.textContent='分析中　'+Math.round(fraction*100)+'%';
    if(result){
      const count=Math.ceil(result.stop*fraction);
      plot(result,count);
      code.textContent=[
        '# Colab 實測回放   Run '+result.run,
        'epochs = '+c.epochs+'    batch_size = '+c.batch,
        'learning_rate = '+c.rate+'    dropout = '+c.drop,
        'patience = '+c.patience,
        'Epoch '+count+' / '+result.stop,
        'best_'+result.best+'.npz',
        'scores = model(pictures, training=False).numpy()'
      ].join('\n');
    }else code.textContent='正在核對模型與設定…';
    if(fraction<1)playback=requestAnimationFrame(animate);
    else{resetPlayback();finished(result)}
  }
  playback=requestAnimationFrame(animate);
};
options();
showResult(null);
requestAnimationFrame(frame);
