let printCards=[],pageIndex=0,backView=false
const pageStyle=document.head.appendChild(document.createElement('style'))
function output(arr){
 if(!arr){pageStyle.textContent='';return printRoster()}
 if(!arr.length)return
 printCards=arr.slice()
 pageIndex=0
 backView=false
 dlg.close()
 delete dlg.dataset.unit
 dlg.innerHTML=`<h2>Печать карт · ${arr.length}</h2><div class="printOptions">
 <div id="options">
 <label>Лист A4<select id="orientation"><option value="portrait">Книжная</option><option value="landscape">Альбомная</option></select></label>
 <label>Размер, мм<select id="preset"><option>80 × 120</option><option>Standard · 63 × 88</option><option>Свой размер</option></select></label>
 <label>Ширина, мм<input type="number" id="cw" min="20" max="297" step=".1" value="80"></label>
 <label>Высота, мм<input type="number" id="ch" min="20" max="297" step=".1" value="120"></label>
 <label>Вынос, мм<input type="number" id="bleed" min="0" max="10" step=".1" value="3"></label>
 <label>Линия реза, мм<input type="number" id="stroke" min=".01" max="2" step=".01" value=".08"></label>
 <label>Линии реза<input id="cuts" type="checkbox" checked></label>
 <label>Печатать<select id="sides"><option value="front">Лицо</option><option value="both">Обе стороны</option><option value="back">Оборот</option></select></label>
 <p id="capacity"></p>Масштаб 100%, без полей и колонтитулов.
 </div><div style="min-width:0">
 <div class="bar"><button id="frontView" onclick="previewSheet(0,false)">Лицо</button><button id="backView" onclick="previewSheet(0,true)">Оборот</button></div>
 <div id="preview"></div>
 <div class="bar"><button id="prev" onclick="previewSheet(-1)">←</button><span id="pageNo"></span><button id="next" onclick="previewSheet(1)">→</button></div>
 </div></div>
 <div class="bar"><button class="gold" id="printNow" onclick="printSheets()">Печать / PDF</button><button onclick="dlg.close()">Отмена</button></div>`
 $('#options').oninput=({target:t})=>{
  if(t.id==='preset'&&t.selectedIndex<2){
   $('#cw').value=t.selectedIndex?63:80
   $('#ch').value=t.selectedIndex?88:120
  }
  if(['cw','ch'].includes(t.id))$('#preset').selectedIndex=2
  if(t.id==='sides')backView=t.value==='back'
  $('#stroke').disabled=!$('#cuts').checked
  previewSheet()
 }
 dlg.showModal()
 previewSheet()
 const observer=new ResizeObserver(()=>scalePreview())
 observer.observe($('#preview'))
 dlg.addEventListener('close',()=>observer.disconnect(),{once:true})
}
function layout(){
 const orientation=$('#orientation').value
 const [W,H]=orientation==='portrait'?[210,297]:[297,210]
 const [w,h,b,line]=['cw','ch','bleed','stroke'].map(id=>+$('#'+id).value)
 const dx=w+2*b,dy=h+2*b
 const cols=Math.floor((W+.00001)/dx),rows=Math.floor((H+.00001)/dy)
 if($('#options :invalid')||!cols||!rows)return null
 return {orientation,W,H,w,h,b,line,dx,dy,cols,rows,n:cols*rows,cuts:$('#cuts').checked}
}
function scalePreview(){
 const sheet=$('#preview .sheet')
 if(!sheet)return
 const box=$('#preview')
 const scale=Math.min(box.clientWidth/sheet.offsetWidth,window.innerHeight*.55/sheet.offsetHeight)
 sheet.style.transform='scale('+scale+')'
 box.style.height=sheet.offsetHeight*scale+'px'
}
function previewSheet(delta=0,back=backView){
 const l=layout()
 $('#printNow').disabled=!l
 $('#preview').innerHTML=''
 $('#capacity').textContent=l?l.cols+' × '+l.rows+' · до '+l.n+' на листе':'Проверьте размеры и допустимые значения.'
 if(!l){$('#pageNo').textContent='—';return}
 const pages=Math.ceil(printCards.length/l.n)
 pageIndex=Math.max(0,Math.min(pages-1,pageIndex+delta))
 backView=back
 $('#prev').disabled=!pageIndex
 $('#next').disabled=pageIndex===pages-1
 $('#frontView').className=back?'':'on'
 $('#backView').className=back?'on':''
 $('#pageNo').textContent='Лист '+(pageIndex+1)+' из '+pages
 $('#preview').innerHTML=sheetMarkup(l,pageIndex,back)
 scalePreview()
}
function sheetMarkup(l,page,back){
 const {W,H,w,h,b,dx,dy,cols,rows,n,line,cuts}=l
 const cards=printCards.slice(page*n,page*n+n)
 let html=''
 if(back){
  for(let y=0;y*40<H;y++)for(let x=0;x*42<W;x++)
   html+=`<div class="motif" style="left:${42*x}mm;top:${40*y}mm;transform:scale(${x%2?-1:1},${y%2?-1:1})"><img src="${cards[0].f}/Обложка.jpg"></div>`
 }else{
  const guides=new Set()
  cards.forEach((u,i)=>{
   const x=(W-cols*dx)/2+i%cols*dx,y=(H-rows*dy)/2+Math.floor(i/cols)*dy
   html+=`<div class="bleed" style="left:${x}mm;top:${y}mm;width:${dx}mm;height:${dy}mm">`
   for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
    if(!b&&(k||j))continue
    const left=k<0?0:k?b+w:b,top=j<0?0:j?b+h:b
    html+=`<div class="trim" style="left:${left}mm;top:${top}mm;width:${k?b:w}mm;height:${j?b:h}mm;transform:scale(${k?-1:1},${j?-1:1})"><img src="${u.src}" style="width:${w*1.0656}mm;height:${h*1.045}mm;left:${(k>0?b-w:0)-w*.0328}mm;top:${(j>0?b-h:0)-h*.0225}mm"></div>`
   }
   html+='</div>'
   for(let v of [x+b,x+b+w])guides.add('M'+v+' 0V'+H)
   for(let v of [y+b,y+b+h])guides.add('M0 '+v+'H'+W)
  })
  if(cuts)html+=`<svg viewBox="0 0 ${W} ${H}"><path stroke="#333" stroke-width="${line}" d="${[...guides].join(' ')}"/></svg>`
 }
 return `<section class="sheet" style="width:${W}mm;height:${H-.1}mm">${html}</section>`
}
function printSheets(){
 const l=layout(),mode=$('#sides').value
 if(!l)return
 pageStyle.textContent='@page{size:A4 '+l.orientation+';margin:0}'
 let html=''
 for(let i=0;i*l.n<printCards.length;i++){
  if(mode!=='back')html+=sheetMarkup(l,i,false)
  if(mode!=='front')html+=sheetMarkup(l,i,true)
 }
 return sendToPrint(html)
}
function printRoster(){
 const rows=army.list.map(({i,l})=>{
  const u=units[i]
  let role=u.rider?'Всадник':u.peaceful?'Мирная модель':u.shooter?'Стрелок':u.attack?'Боец ближнего боя':'Поддержка'
  return `<section class="profile"><strong>${u.name}${l?' · лидер':''} — ${u.cost} очк.</strong><br>
  ${u.missing?'Файл отсутствует':u.check.length?'Характеристики требуют проверки':`${role}${u.hero?', герой':''}. ${u.attack?'Атака '+u.attack+' D8, защита '+u.defense+' D8. ':''}Передвижение — ${u.move} шаг. Команды — ${u.commands}, контроль — ${u.control}.${l?' Вклад в пул — '+u.lead+'.':''}`}</section>`
 }).join('')
 return sendToPrint('<div class="listPrint"><h2>'+esc(army.name)+'</h2>'+summary()+rows+'</div>')
}
async function sendToPrint(html){
 dlg.close()
 const p=$('#paper')
 p.innerHTML=html
 try{
  await Promise.all([...p.querySelectorAll('img')].map(im=>im.decode()))
  window.print()
 }catch{alert('Не удалось загрузить изображение. Проверьте файлы карточек и обложки.')}
}


