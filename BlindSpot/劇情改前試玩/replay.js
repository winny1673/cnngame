// Match the five effective controls. The shared 30% / patience 10 choice has one record.
const controlKeys=['epochs','batch','rate','drop','patience'];
const datasets={
  'CIFAR-100':typeof cifarRecords==='undefined'?[]:cifarRecords,
  SVHN:typeof svhnRecords==='undefined'?[]:svhnRecords
};
function currentRows(){
  return datasets[cases[activeCase][1]];
}
function matchesAnswer(row){
  return row[activeCase]?.guess===cases[activeCase][2].toLowerCase();
}
function replayResult(settings){
  const key=controlKeys.map(k=>settings[k]).join('|');
  const replayRows=currentRows();
  const row=replayRows.find(entry=>entry.values.join('|')===key);
  if(!row?.[activeCase])return null;
  const photo=row[activeCase];
  const lower=replayRows.filter(r=>r[activeCase]?.target<photo.target).length;
  return {
    config:{...settings},run:row.run,history:row.history,stop:row.stop,best:row.best,
    test:row.test,guess:photo.guess,score:photo.score,target:photo.target,
    digits:photo.digits,correct:matchesAnswer(row),blur:Math.round(18-12*lower/replayRows.length)
  };
}
function settingsFor(row,mode){
  const [epochs,batch,rate,drop,patience]=row.values;
  if(patience!==10)mode='Early Stopping';
  if(drop!==.3)mode='Dropout';
  return {model:cases[activeCase][1],epochs,batch,rate,drop,patience,mode};
}
function strongestMatch(){
  const matches=currentRows().filter(matchesAnswer);
  const best=matches.sort((a,b)=>b[activeCase].score-a[activeCase].score)[0];
  return best?settingsFor(best,config.mode):null;
}
function measuredHint(result){
  const c=result.config;
  const better=currentRows().filter(row=>{
    if(!row[activeCase]||row[activeCase].target<=result.target)return false;
    if(c.mode==='Dropout'?row.values[4]!==10:row.values[3]!==.3)return false;
    return controlKeys.filter((k,i)=>c[k]!==row.values[i]).length===1;
  }).sort((a,b)=>Number(matchesAnswer(b))-Number(matchesAnswer(a))
                 || b[activeCase].target-a[activeCase].target);
  if(!better.length)return null;
  const next=settingsFor(better[0],c.mode);
  const key=controlKeys.find(k=>next[k]!==c[k]);
  const value=key==='drop'?Math.round(next[key]*100)+'%':next[key];
  return '這張照片的實測結果顯示，把'+labels[key]+(next[key]>c[key]?'提高到 ':'降低到 ')+value+'，正解分數會上升。';
}

function solutionCount(key){
  const [,model,answer]=cases[key];
  const rows=datasets[model].filter(row=>row[key]);
  return rows.filter(row=>row[key].guess===answer.toLowerCase()).length+'/'+rows.length;
}
