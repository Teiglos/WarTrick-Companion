const $=s=>document.querySelector(s), main=$('main'),dlg=$('dialog')
let units=[]
let army=JSON.parse(localStorage.wtDraft||'null')||fresh(), saved=JSON.parse(localStorage.wtSaved||'[]'), faction='Гномы',cat='Все модели',query='',shown=[],tab=0
function fresh(){return {name:'Мой отряд',limit:35,list:[]}}
const total=()=>army.list.reduce((s,x)=>s+units[x.i].cost,0), leaders=()=>army.list.filter(x=>x.l),esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
function persist(){localStorage.wtDraft=JSON.stringify(army)}
function reason(u){if(u.missing||u.check.length)return 'Проверить карту';if(u.i===12&&!army.list.some(x=>x.i===2))return 'Нужен Граф';
if(army.list.length&&units[army.list[0].i].f!==u.f)return 'Другая фракция'
if(army.list.filter(x=>x.i===u.i).length>=u.max)return 'Лимит копий'
if(u.hero&&leaders().length>=2)return 'Уже два лидера'
if(total()+u.cost>army.limit)return 'Мало очков'
return ''}
function add(i){let u=units[i];if(reason(u))return;army.list.push({i,l:u.hero});persist();dlg.close();go(0)}
function plus(u){let r=reason(u);return '<button class="gold" '+(r?'disabled':'')+' onclick="add('+u.i+')">'+(r||'+ В отряд')+'</button>'}
function go(n){
tab=n;dlg.close()
$('nav').innerHTML=['Карточки','Ростер · '+total()+'/'+army.limit,'Правила','Кубики'].map((t,i)=>'<button class="'+(n===i?'on':'')+'" onclick="go('+i+')">'+t+'</button>').join('')
;[catalog,roster,book,dice][n]()}
function catalog(){
main.innerHTML=`<small>Моделей в каталоге · ${units.filter(u=>!u.missing).length}</small><div class="bar"><h1 class="grow">Карточки юнитов</h1><button onclick="output(shown)">Печать / PDF · <span id="amount"></span></button></div>
<div class="bar">${['Гномы','Крысы'].map(f=>`<button class="${f===faction?'on':''}" onclick="faction='${f}';query='';catalog()">${f}</button>`).join('')}
<select onchange="cat=this.value;filterCards()">${['Все модели','Лидеры','Герои','Стрелки','Мирные','Всадники'].map(c=>`<option ${cat===c?'selected':''}>${c}</option>`).join('')}</select>
<input type=search placeholder="Поиск по названию" value="${esc(query)}" oninput="query=this.value;filterCards()"><span class="grow"></span><button onclick="go(1)">Мой отряд · ${army.list.length} →</button></div><div class="grid"></div>`;filterCards()}
function filterCards(){
shown=units.filter(u=>!u.missing&&u.f===faction&&u.name.toLowerCase().includes(query.trim().toLowerCase())&&({'Все модели':true,'Герои':u.hero,'Лидеры':u.lead,'Стрелки':u.shooter,'Мирные':u.peaceful,'Всадники':u.rider})[cat])
$('#amount').textContent=shown.length
$('.grid').innerHTML=shown.map(u=>`<div class="tile"><img tabindex="0" onkeydown="if(event.key==='Enter')detail(${u.i})" onclick="detail(${u.i})" src="${u.src}" alt="${u.name}"><div class="bar"><b>${u.check.includes('cost')?'?':u.cost} очк.</b>${plus(u)}</div></div>`).join('')||'Модели не найдены'}
function detail(i){let u=units[i];dlg.dataset.unit=i;if(u.missing)return
dlg.innerHTML=`<div class="split"><img src="${u.src}"><div><button style="float:right" onclick="dlg.close()">✕</button><small>${u.f}</small><h2>${u.name}</h2>${statsText(u)}
${['Атака и защита|Верхние сектора щита показывают число D8 в пуле атаки слева и защиты справа.','Передвижение|Нижний сектор щита задаёт дальность движения в шагах.','Лидер|Корона показывает вклад назначенного лидера в пул команд. Радиус указан в ключевых словах.','Команды|Знамя слева показывает максимум жетонов на модели.','Контроль|Флаг справа показывает вклад в контроль цели в пределах трёх шагов.','Лимит|Крайнее правое число ограничивает количество копий в отряде.'].map(t=>'<details><summary>'+t.replace('|','</summary>')+'</details>').join('')}
<div class="bar">${plus(u)}<button onclick="output([units[${i}]])">Печать / PDF</button><a class="btn" href="${u.src}" download>Скачать</a><button onclick="section(12)">Ключевые слова</button></div></div></div>`
dlg.showModal()}
function summary(){return (army.list.some(x=>units[x.i].missing||units[x.i].check.length)?'Есть отсутствующие или непроверенные карты. Итог предварительный. ':'')+(leaders().length>2?'Превышен лимит лидеров. ':'')+(army.list.some(x=>army.list.filter(y=>x.i===y.i).length>units[x.i].max)?'Превышен лимит копий. ':'')+(total()>army.limit?'Превышение лимита на '+(total()-army.limit)+' очк. · ':'')+(army.list.length?units[army.list[0].i].f:'Отряд')+' · '+total()+' / '+army.limit+' очк. · Лидеры '+leaders().length+'/2 · Жетоны '+leaders().reduce((s,x)=>s+units[x.i].lead,0)}
function refresh(){persist();go(1)}
function saveArmy(){saved.unshift(structuredClone(army));localStorage.wtSaved=JSON.stringify(saved);roster()}
function roster(){
main.innerHTML=`<small>Состав армии</small><h1>Ростер</h1><div class="bar"><input value="${esc(army.name)}" oninput="army.name=this.value;persist()">
${[35,55].map(v=>`<button class="${army.limit===v?'on':''}" ${total()>v?'disabled':''} onclick="army.limit=${v};refresh()">${v} очков</button>`).join('')}
<button class="gold" onclick="saveArmy()">Сохранить</button><button onclick="output()">Печать / PDF</button><button onclick="output(army.list.map(x=>units[x.i]).filter(u=>!u.missing))">Карты отряда</button><button onclick="if(!army.list.length||confirm('Начать новый отряд? Несохранённые изменения пропадут.')){army=fresh();refresh()}">Новый</button></div>
<div class="split"><aside><h2>Сохранённые</h2>${saved.map((a,j)=>`<button onclick="if(confirm('Заменить текущий отряд?')){army=structuredClone(saved[${j}]);normalizeArmy();refresh()}">${esc(a.name)} · ${a.list.length} мод. · ${a.list.reduce((sum,x)=>sum+units[x.i].cost,0)} / ${a.limit} очк.</button>`).join('')||'Пока пусто'}</aside>
<article>${summary()}<progress max="${army.limit}" value="${total()}"></progress>
${army.list.map(({i,l},j)=>{let u=units[i];return `<div class="row">${u.missing?'Нет файла':'<img src="'+u.src+'" onclick="detail('+i+')">'}<span class="grow">${u.name} · ${u.cost} очк.</span>${u.lead?`<label><input type=checkbox ${l?'checked':''} ${u.hero||(!l&&leaders().length===2)?'disabled':''} onchange="army.list[${j}].l=this.checked;refresh()"> Лидер</label>`:''}<button onclick="if(${i}===2)army.list=army.list.filter(x=>x.i!==2&&x.i!==12);else army.list.splice(${j},1);refresh()">−</button></div>`}).join('')}
<p>${army.list.some(x=>x.i===12)&&!army.list.some(x=>x.i===2)?'Книге обид нужен Граф. ':''}${!leaders().length?'Без лидера нет стартовых жетонов команд.':''}</p>
<button onclick="if(army.list.length)faction=units[army.list[0].i].f;query='';cat='Все модели';go(0)">+ Выбрать модели</button> <button onclick="section(14)">Правила набора</button></article></div>`}

