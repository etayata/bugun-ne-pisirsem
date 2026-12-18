const el=id=>document.getElementById(id)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;')
const db=JSON.parse(localStorage.sofra2||'{"days":{},"stock":[],"prices":{}}')
function persist(){localStorage.sofra2=JSON.stringify(db)}
function today(){let d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
function lockControl(i){
 let on=!!L[i]
 return `<button class=lock aria-pressed="${on}" aria-label="${on?'Kilitli, kilidi aç':'Kilit açık, kilitle'}" onclick="if(!busy){L[${i}]=!L[${i}];render()}"><svg aria-hidden="true" viewBox="0 0 28 26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="${on?'M8 12V8a6 6 0 0 1 12 0v4':'M14 13V8a6 6 0 0 1 12 0'}"/><rect x="${on?5:2}" y="12" width="17" height="12" rx="3" fill="${on?'currentColor':'none'}"/><path stroke="${on?'#174a38':'currentColor'}" d="M${on?13:10} 17v3"/></svg>${on?'Kilitli':'Kilit açık'}</button>`
}
function estimate(d){
 let n=norm(d[1])
 if(/kizartma|borek|baklava/.test(n))return 450
 if(/tavuk|kiyma|kofte|kebap/.test(n))return 360
 if(/pilav|makarna/.test(n))return 310
 return [150,280,120,320][d[0]]
}
function acceptMenu(){
 if(busy||!M.length)return
 let day=today(),list=db.days[day]??=[]
 if(!list.some(r=>String(r.ids)===String(key()))){
 list.unshift({ids:key(),items:M.map(d=>({cook:false,eat:false,n:1,k:estimate(d)}))});persist()
 }
 journal(day)
}
let currentDay
function journal(day=today()){
 currentDay=day
 const list=db.days[day]||[]
 modal(`<h2>Yemek günlüğü</h2><input aria-label="Gün" type=date value="${day}" onchange="if(this.value)journal(this.value)"><div id=kcal class=sum></div><span class=note>Kaloriler yemek türüne göre yaklaşık başlangıç değerleridir. Porsiyon başına kaloriyi değiştirebilirsin. Yalnızca “Yedim” seçilenler toplanır. Kayıtlar bu tarayıcıda saklanır.</span>`+
 (list.map((r,j)=>`<h3>Menü ${list.length-j}</h3>`+r.items.map((v,i)=>`<div class=row><b>${esc(D[r.ids[i]][1])}</b><br>`+
 ['cook','eat'].map((k,x)=>`<label><input type=checkbox ${v[k]?'checked':''} onchange="changeItem(${j},${i},'${k}',this.checked)"> ${x?'Yedim':'Pişirdim'}</label>`).join('')+'<br>'+
 ['n','k'].map((k,x)=>`<label>${x?'kcal / porsiyon':'Porsiyon'}<br><input type=number min=0 step=any value="${v[k]}" oninput="if(this.value&&this.validity.valid)changeItem(${j},${i},'${k}',+this.value)" onchange="journal(currentDay)"></label>`).join('')+'</div>').join('')+`<button onclick="if(confirm('Bu menü günlükten silinsin mi?')){db.days[currentDay].splice(${j},1);persist();journal(currentDay)}">Menüyü sil</button>`).join('')||'<p>Bu gün için kayıt yok. Çarkı çevirip menüyü günlüğe ekle.</p>'))
 daily()
}
function changeItem(j,i,k,v){db.days[currentDay][j].items[i][k]=v;persist();daily()}
function daily(){el('kcal').textContent='Tüketilen ≈ '+Math.round((db.days[currentDay]||[]).flatMap(r=>r.items).reduce((s,v)=>s+(v.eat?v.n*v.k:0),0))+' kcal'}
// Quantities are kept in grams, millilitres or pieces. Unclear lines require review.
const staples=['sıvı yağ','zeytinyağı','ayçiçek yağı','şeker','tuz','karabiber','pul biber','kekik','nane','kimyon','su','salatalık','yoğurt','sarımsak','kabartma tozu','vanilya','nişasta','sirke','maydanoz','dereotu','pirinç','bulgur','kırmızı mercimek','yeşil mercimek','kuru fasulye','taze fasulye','tavuk suyu','et suyu','domates salçası','biber salçası','kaşar peyniri','beyaz peynir','toz şeker','taze soğan','kuru soğan','yeşil biber','kapya biber','limon suyu','ekmek','krema','bal','tarçın','yufka','irmik','şehriye','mantar','tereyağı',...words].sort((a,b)=>b.length-a.length)
const dict=staples.map(w=>[w,new RegExp('(^| )'+norm(w).replace(/k$/,'[kg]').replace(/t$/,'[td]').replace(/c$/,'[cc]')+'(i|u|si|su|lari|leri)?( |$)')])
function parseLine(raw){
 let x=norm(raw).replace(/\([^)]*\)/g,'').trim().replace(/^(bir |yarim )/,v=>v==='bir '?'1 ':'0.5 ').replace(/(\d),(\d)/g,'$1.$2').replace('1/2','0.5').replace(/(\d+) (bucuk|0.5) /,'$1.5 ')
 let m=x.match(/^(\d+(?:\.\d+)?)\s*(kilogram|kg|gram|gr|g|mililitre|ml|litre|lt|l|adet|tane|dis|su bardagi|cay bardagi|yemek kasigi|tatli kasigi|cay kasigi)?(?=\s|$)/)
 let rest=x.slice(m?.[0].length||0).trim(),u=m?.[2]||'',q=Number(m?.[1]||0)
 let name=dict.find(([,re])=>re.test(rest))?.[0]||rest||raw
 if(name==='kuru soğan')name='soğan'
 if(name==='toz şeker')name='şeker'
 let unit='adet',approx=false
 if(/^(kg|kilogram|g|gr|gram)$/.test(u)){unit='g';if(u.startsWith('k'))q*=1000}
 else if(/^(ml|mililitre|l|lt|litre)$/.test(u)){unit='ml';if(u.startsWith('l'))q*=1000}
 else if(u.includes(' ')){
  approx=true;q*=({'su bardagi':200,'cay bardagi':100,'yemek kasigi':15,'tatli kasigi':10,'cay kasigi':5})[u]
  if(['su','süt','sıvı yağ','zeytinyağı','ayçiçek yağı','sirke','limon suyu'].includes(name))unit='ml'
  else{unit='g';q*=({un:0.55,'şeker':0.85,'pirinç':0.85,'bulgur':0.8}[name]||1)}
 }else if(!u&&/^(paket|demet|dilim|kase|tutam|fincan|bardak|kaşık|kutu|[0-9])/.test(rest))q=0
 if(/[,;]| ve | veya |[/]|\d\s*[-–]/.test(rest)||/^\s*[-–]/.test(rest)||!q){name=raw;unit='satır';q=1}
 return {name,unit,q,approx,raw}
}
function lines(d){
 if(!d.parts)d.parts=d[4].flatMap(s=>s.split(/,\s*(?!\d)|;/).filter(x=>x.trim()).map(x=>parseLine(x.trim())))
 return d.parts
}
function pantry(){
 modal('<h2>Dolabımda ne var?</h2><span class=note>Malzemeleri virgülle ayır. Miktarları ayrıca kontrol et. İstemediğin malzemeler tüm sonuçlardan çıkarılır.</span><form id=stockForm><input id=stockText maxlength=300 placeholder="Yumurta, süt, un" required><button class=primary>Ekle</button></form><div>'+db.stock.map((w,i)=>`<button onclick="db.stock.splice(${i},1);persist();pantry()">${esc(w)} ×</button>`).join('')+'</div><div id=matches></div>')
 el('stockForm').onsubmit=e=>{e.preventDefault();for(let w of el('stockText').value.split(',')){w=w.trim().toLocaleLowerCase('tr');if(w&&!db.stock.includes(w))db.stock.push(w)}persist();pantry()}
 if(!db.stock.length)return
 let stock=db.stock.map(norm)
 let groups=[[],[],[]]
 D.forEach((d,i)=>{
 if(B.some(w=>hit(d.txt,w)))return
 let missing=[...new Set(lines(d).filter(p=>!stock.some(w=>norm(p.name)===w||(' '+norm(p.name)+' ').includes(' '+w+' ')||(' '+norm(p.raw).replace('su bardagi','')+' ').includes(' '+w+' '))).map(p=>p.name))]
 if(missing.length<3)groups[missing.length].push(`<div class=row><button onclick="showDish(${i})">${esc(d[1])} ↗</button><span class=note>${missing.length?'Eksik · '+esc(missing.join(', ')):'Malzemeler eşleşti'} · ${d[2]} dk</span></div>`)
 })
 el('matches').innerHTML=groups.map((a,i)=>`<h3>${['Eksiksiz','Bir eksik','İki eksik'][i]} (${a.length})</h3>`+a.join('')).join('')
}
function showDish(i){let d=D[i];modal('<button onclick="pantry()">← Dolabım</button><h2>'+esc(d[1])+'</h2>• '+d[4].map(esc).join('<br>• ')+'<h3>Hazırlanışı</h3>'+d[5].map(esc).join('<p>'))}
let rows=[],people=4,active,fromMenu=false,requestNo=0,products=[]
const money=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:2,minimumFractionDigits:2})+' ₺'
const priceKey=r=>JSON.stringify([norm(r.name),r.unit])
function cost(reset=true){
 if(reset)rows=M.flatMap(d=>lines(d).map(p=>({...p,dish:d[1]})))
 modal(`<h2>Menü maliyeti</h2><label>Kaç kişilik? <input type=number min=1 step=1 value="${people}" onchange="if(this.value&&this.validity.valid)people=+this.value;cost(false)"></label><div class=sum id=amount></div><span class=note>Tariflerin tamamının aynı sayıda kişiye servis edildiği varsayılır. Ölçüleri kontrol et. ≈ yaklaşık dönüşüm, “satır” ise yazılı malzemenin tamamıdır. Su gibi ücretsiz kalemlere 0 gir.</span>`+
 rows.map((r,i)=>{
 let p=db.prices[priceKey(r)]
 return `${rows[i-1]?.dish!==r.dish?'<h3>'+esc(r.dish)+'</h3>':''}<div class=row><b>${esc(r.raw)}</b><span class=note>${esc(r.name)} · ${p?esc(p.source)+' · '+p.day+' · '+money(p.price)+' / '+p.size+' '+r.unit:'Fiyat bekleniyor'}</span><label>${r.approx?'≈ ':''}<input aria-label="Kullanılan miktar" type=number min=0 step=any value="${r.q??''}" oninput="rows[${i}].q=this.value&&this.validity.valid?+this.value:null;sumCost()"> ${r.unit}</label><button onclick="prices(${i})">Fiyat gir / ara</button><b id=sub${i}></b></div>`
 }).join(''))
 sumCost()
}
function sumCost(){
 let sum=0,missing=0
 rows.forEach((r,i)=>{let p=db.prices[priceKey(r)],n=p&&r.q!=null?r.q*p.price/p.size:null
 if(n===null)missing++;else sum+=n
 el('sub'+i).textContent=n===null?'—':money(n)})
 el('amount').textContent=missing?'Ara toplam '+money(sum)+' · '+missing+' kalem eksik':'Menü ≈ '+money(sum)+' · Kişi başı ≈ '+money(sum/people)
}
function prices(i=-1){
 requestNo++;fromMenu=i>=0;active=fromMenu?rows[i]:null
 let p=active&&db.prices[priceKey(active)]
 modal((fromMenu?'<button onclick="cost(false)">← Menü maliyeti</button>':'')+`<h2>Malzeme fiyatı</h2><form id=priceForm><label>Malzeme<input required id=productName maxlength=100 value="${esc(active?.name||'')}" ${active?'readonly':''} placeholder="Örn. süt"></label><br><button type=button onclick="lookup()">Migros’ta ara ↗</button><div id=hits class=note>Arama yalnızca ürün adını Migros’a gönderir. Fiyat mağazaya göre değişebilir. Sonuç alınamazsa elle gir.</div><div class=row><label>Paket fiyatı (₺)<br><input required type=number min=0 step=any id=tl value="${p?.price??''}"></label><label>Paket miktarı<br><input required type=number min=0.001 step=any id=sizeIn value="${p?.size??(active?.unit==='satır'?1:'')}"></label><select aria-label=Birim id=unitIn ${active?'disabled':''}>${['g','ml','adet','satır'].map(u=>'<option '+(active?.unit===u?'selected':'')+'>'+u+'</option>').join('')}</select><span class=note>1 kg için 1000 g, 1 litre için 1000 ml gir. Adet için paket içindeki sayıyı kullan. Satır için tarifteki miktarın toplam fiyatını gir.</span></div><button class=primary>Fiyatı kaydet</button></form>`+(active?'':'<h3>Kayıtlı fiyatlar</h3>'+Object.values(db.prices).map((v,j)=>`<div class=row>${esc(v.name)} · ${money(v.price)} / ${v.size} ${v.unit}<span class=note>${esc(v.source)} · ${v.day}</span><button onclick="delete db.prices[Object.keys(db.prices)[${j}]];persist();prices()">Sil</button></div>`).join('')))
 let source='Elle girildi'
 el('priceForm').oninput=e=>{if(['tl','productName'].includes(e.target.id))source='Elle girildi';if(e.target.id==='productName'){requestNo++;el('hits').textContent=''}}
 el('hits').onclick=e=>{let v=products[e.target.dataset.index];if(!v)return
 el('tl').value=v.shownPrice/100;source='Migros · '+v.name
 el('sizeIn').value='';el('hits').textContent=source+' · Paketin miktarını kontrol edip gir.'}
 el('priceForm').onsubmit=e=>{e.preventDefault()
 let r={name:el('productName').value.trim(),unit:el('unitIn').value,price:+el('tl').value,size:+el('sizeIn').value,day:today(),source}
 if(!r.name)return
 db.prices[priceKey(r)]=r;persist();fromMenu?cost(false):prices()}
}
async function lookup(){
 let q=el('productName').value.trim(),target=el('hits'),id=++requestNo
 if(!q)return
 target.textContent='Aranıyor…'
 try{
 let res=await fetch('https://www.migros.com.tr/rest/search/screens/products?q='+encodeURIComponent(q)+'&page=1',{signal:AbortSignal.timeout(8000),credentials:'omit'})
 if(!res.ok)throw Error()
 let data=await res.json()
 if(id!==requestNo)return
 products=data.data.searchInfo.storeProductInfos.filter(v=>v.shownPrice>0&&v.status!=='OUT_OF_STOCK').slice(0,8)
 target.innerHTML=products.map((v,j)=>`<button type=button data-index="${j}">${esc(v.name)} · ${money(v.shownPrice/100)}</button>`).join('')||'Ürün bulunamadı. Fiyatı elle girebilirsin.'
 }catch{if(id===requestNo)target.innerHTML='Canlı fiyat alınamadı. <a target="_blank" rel="noreferrer" href="https://www.migros.com.tr/arama?q='+encodeURIComponent(q)+'">Migros’ta kontrol et</a> ve aşağıya gir.'}
}
