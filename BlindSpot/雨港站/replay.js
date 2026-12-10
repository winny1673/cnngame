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
function winningRows(key){
  const [,model,answer]=cases[key];
  return datasets[model].filter(row=>row[key]?.guess===answer.toLowerCase())
    .sort((a,b)=>b[key].score-a[key].score||a.run-b.run);
}
function strongestMatch(){
  const best=winningRows(activeCase)[0];
  return best?settingsFor(best,'Dropout'):null;
}
function measuredHint(result){
  const goal=strongestMatch(),c=result.config;
  if(!goal)return '';
  if(goal.mode!==c.mode)return '最高分解法使用 '+goal.mode+'，先切換模式。';
  const k=controlKeys.find(key=>goal[key]!==c[key]);
  if(!k)return '';
  const value=k==='drop'?Math.round(goal[k]*100)+'%':goal[k];
  return '往最高分解法調整，將'+labels[k]+(goal[k]>c[k]?'提高至 ':'降低至 ')+value+'。';
}

function solutionCount(key){
  const [,model,answer]=cases[key];
  const rows=datasets[model].filter(row=>row[key]);
  return rows.filter(row=>row[key].guess===answer.toLowerCase()).length+'/'+rows.length;
}
