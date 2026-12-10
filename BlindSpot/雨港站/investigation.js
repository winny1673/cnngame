const cases={
  door:['門牌','SVHN','307','387','報案人沈硯住在雨港公寓 307。'],
  cup:['白瓷杯','CIFAR-100','Cup','Bowl','杯底登記單上，沈硯在 22:31 簽名離開。'],
  telephone:['公用電話','CIFAR-100','Telephone','Keyboard','沈硯留下錄音。這支市話有獨立線路。'],
  id:['識別證','SVHN','017','077','017 能開啟書房監視器。']
};
const records={};
function evidenceSummary(){
  return Object.entries(cases).filter(([k])=>records[k]?.done).map(([k,v])=>{
    if(k==='cup'&&!records.cup.read)return '白瓷杯　杯底下露出一角紙張。';
    if(k==='telephone'&&!records.telephone.read)return '紅電話　留言燈還亮著。';
    if(identityKnown&&k==='cup')return '白瓷杯　杯底的登記單證明，有人在沈硯死後十四分鐘簽了他的名字。';
    if(identityKnown&&k==='id')return '識別證　我是 017。監視器證實林沅曾接管我的身體。';
    return v[0]+'　'+v[4];
  }).join('\n');
}
