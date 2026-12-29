function normalizeArmy(){
 for(const x of army.list){
  const u=units[x.i]
  if(!u.missing&&!u.check.length)x.l=u.hero||!!(x.l&&u.lead)
 }
}
let snapshot=''
function syncCatalog(){
 const next=JSON.stringify(window.wtCatalog)
 if(snapshot===next)return
 const initial=!snapshot
 snapshot=next
 units=window.wtCatalog.map((r,i)=>{
  const [f,title]=r.path.split('/')
  const tags=r.tags.toLowerCase()
  return {...r,i,f,name:esc(title.replace(/\.[^.]+$/,'')),src:r.path.split('/').map(encodeURIComponent).join('/')+'?v='+r.version[0].join('-'),
    hero:tags.includes('герой'),shooter:tags.includes('стрелок'),peaceful:tags.includes('мирный'),rider:tags.includes('всадник')}
 })
 normalizeArmy()
 if(!initial&&tab<2){
  const opened=dlg.open?Number(dlg.dataset.unit):null
  go(tab)
  if(opened!==null&&!units[opened].missing)detail(opened)
 }
}
function statsText(u){
 const fields={cost:'Стоимость',attack:'Атака',defense:'Защита',move:'Передвижение',commands:'Команды',control:'Контроль',lead:'Лидер',max:'Лимит',tags:'Ключевые слова'}
 return '<p>'+Object.entries(fields).map(([k,label])=>label+' '+(u.check.includes(k)?'<b>?</b>':esc(String(u[k]||(['attack','defense','tags'].includes(k)?'—':0))))).join(' · ')+'</p>'+
 (u.check.length?'<p>Сверьте с картой и укажите в соседнем JSON поля <b>'+u.check.join(', ')+'</b>.</p>':'')
}
syncCatalog()

