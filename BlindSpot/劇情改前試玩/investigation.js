const cases={
  door:['門牌','SVHN','307','387','報案人沈硯住在雨港公寓 307。'],
  cup:['白瓷杯','CIFAR-100','Cup','Bowl','杯底登記單上，沈硯在 22:31 簽名離開。'],
  telephone:['公用電話','CIFAR-100','Telephone','Keyboard','沈硯留下錄音。這支市話有獨立線路。'],
  id:['識別證','SVHN','017','077','017 能開啟書房監視器。']
};
const records={};
const mission=document.querySelector('#mission');
function guide(){
  if(heldObject)return '拖曳翻面，查看背面細節';
  if(returnCall&&callState==='incoming')return inspecting?'點螢幕下方接聽林沅的來電':'按 P 拿出手機，林沅正在打來';
  if(returnCall&&callState==='talk')return inspecting?'點下方對話繼續':'按 P 繼續和林沅通話';
  if(carrying&&!inspecting&&!solved)return '按 P 打開自己的手機，查看來電和照片';
  if(identityKnown&&!endingPath&&!inspecting)return '回到書房監視器，決定是否保留錄影';
  if(endingPath==='dial')return inspecting?'點手機上的「撥出」報案':'按 P 拿出手機報案';
  if(endingPath==='keep'&&!inspecting)return area===flat?'穿過客廳，回三樓走廊':area===hall?'繞回電梯旁，用紅電話報案':'回三樓找紅電話';
  if(inspecting)return ({book:'點已分析的證物重測，或查看調查筆記',notes:'點下方返回案件簿',incoming:'點手機下方的「接聽」',talk:'點下方對話框繼續',note:'點手機下方返回附件',attachment:solved?'點案件簿重測，或按 Esc 收起手機':'點門牌照片，開啟影像鑑識'})[callState];
  if(area===outside)return solved?'越過斑馬線，進入雨港公寓':'靠近長椅，拿回你的手機';
  if(area===liftRoom)return floorNumber===3?'點面板上的 1 回一樓':pressed?'沒亮，再點一次 3':'點右側面板上的 3';
  if(area===lobby)return !solved?'先到車站拿回手機':!records.cup?.done?'查看信箱旁茶几上的白瓷杯':'搭電梯上三樓';
  if(area===hall)return !records.telephone?.done?'查看電梯旁的紅色公用電話':!records.telephone.read?'點紅電話，拿起聽筒聽留言':player.z> -2.5?'從指示牌右邊繞過隔牆，再向左找 307':'找靠窗的 307 室';
  return records.id?.done?'查看書桌右側的監視器':'可拿起外套、茶罐和書檢查。證件在書房桌上';
}
function updateMission(){
  mission.hidden=!!heldObject||storyBox.open||!opening.hidden||lab.open||item.open;
  if(mission.hidden)return;
  const text=Object.values(records).filter(r=>r.done).length+' / 4　'+guide();
  if(mission.textContent!==text)mission.textContent=text;
}
function evidenceSummary(){
  return Object.entries(cases).filter(([k])=>records[k]?.done).map(([k,v])=>{
    if(k==='cup'&&!records.cup.read)return '白瓷杯　杯底下露出一角紙張。';
    if(k==='telephone'&&!records.telephone.read)return '紅電話　留言燈還亮著。';
    if(identityKnown&&k==='cup')return '白瓷杯　杯底的登記單證明，有人在沈硯死後十四分鐘簽了他的名字。';
    if(identityKnown&&k==='id')return '識別證　我是 017。監視器證實林沅曾接管我的身體。';
    return v[0]+'　'+v[4];
  }).join('\n');
}
