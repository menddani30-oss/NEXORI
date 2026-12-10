
const STORE='animelist_v01_library'; // Mantém a chave V0.7 para preservar os dados existentes.
let titles=[];
let editingId=null, coverData='', detailId=null;
const $=id=>document.getElementById(id);
const safe=(s='')=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
function load(){try{const v=JSON.parse(localStorage.getItem(STORE)||'[]');titles=Array.isArray(v)?v:[]}catch{titles=[]}}
function persist(){try{localStorage.setItem(STORE,JSON.stringify(titles));return true}catch(e){toast('Armazenamento cheio. Use uma imagem menor ou exporte seus dados.');return false}}
function episodeTotal(t){return (t.seasons||[]).reduce((n,s)=>n+(s.episodes||[]).length,0)}
function episodeDone(t){return (t.seasons||[]).reduce((n,s)=>n+s.episodes.filter(e=>e.done).length,0)}
function episodeReleased(ep){return ep.released!==false}
function releasedCount(s){return (s.episodes||[]).filter(episodeReleased).length}
function nextEpisodeNumber(s){return (s.episodes||[]).findIndex(ep=>!ep.done&&episodeReleased(ep))}
function progress(t){const n=episodeTotal(t);return n?Math.round(episodeDone(t)/n*100):(t.status==='completed'?100:0)}
function effectiveStatus(t){if(t.status==='completed'||(episodeTotal(t)>0&&progress(t)===100))return 'completed';if(t.status==='watching'||episodeDone(t)>0)return 'watching';return 'pending'}
function statusLabel(s){return ({watching:'Assistindo',completed:'Concluído',pending:'Quero assistir'})[s]||s}
function toast(msg){const el=$('toast');el.textContent=msg;el.style.display='block';clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.style.display='none',2500)}
function renderAgenda(){
 const entries=[];
 const today=new Date();today.setHours(0,0,0,0);
 const addEntry=(t,date,subtitle,cover,seasonIndex=-1)=>{
  if(!date||!/^\d{4}-\d{2}-\d{2}$/.test(date))return;
  const d=new Date(date+'T12:00:00');
  if(Number.isNaN(d.getTime()))return;
  entries.push({date,title:t.title,subtitle,cover:cover||'',id:t.id,seasonIndex,dayDelta:Math.round((new Date(date+'T00:00:00')-today)/86400000)});
 };
 titles.forEach(t=>{
  addEntry(t,t.premiereDate,'Estreia do título',t.cover||'');
  (t.seasons||[]).forEach((season,i)=>addEntry(t,season.premiereDate,(season.name||`Temporada ${i+1}`)+' · estreia',season.cover||t.cover||'',i));
 });
 entries.sort((a,b)=>a.date.localeCompare(b.date)||a.title.localeCompare(b.title,'pt-BR'));
 const upcoming=entries.filter(x=>x.dayDelta>=0), past=entries.filter(x=>x.dayDelta<0).reverse();
 $('agendaCount').textContent=`${entries.length} ${entries.length===1?'lançamento':'lançamentos'}`;
 const summary=`<div class="agendaSummary"><span class="agendaPill"><strong>${upcoming.length}</strong> próximas</span><span class="agendaPill"><strong>${past.length}</strong> anteriores</span></div>`;
 const card=x=>{
  const date=new Date(x.date+'T12:00:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'});
  const state=x.dayDelta===0?'Hoje':x.dayDelta>0?`Em ${x.dayDelta} dia${x.dayDelta===1?'':'s'}`:`Há ${Math.abs(x.dayDelta)} dia${Math.abs(x.dayDelta)===1?'':'s'}`;
  return `<article class="agendaItem">${x.cover?`<img src="${x.cover}" alt="Capa de ${safe(x.title)}">`:'<div class="detailcover" style="width:52px;height:68px;display:grid;place-items:center">🎬</div>'}<div class="agendaInfo"><strong>${safe(x.title)}</strong><small>${safe(x.subtitle)}</small><span class="agendaDate">${date}</span><br><span class="agendaState">${state}</span><div><button class="secondary" data-agenda-open="${safe(x.id)}" style="font-size:11px;padding:5px 8px;margin-top:7px">Abrir título</button></div></div></article>`;
 };
 let content='';
 if(upcoming.length)content+=`<div class="agendaGroup">Próximas estreias</div><div class="agendaList">${upcoming.map(card).join('')}</div>`;
 if(past.length)content+=`<div class="agendaGroup">Estreias anteriores</div><div class="agendaList">${past.map(card).join('')}</div>`;
 $('agendaList').innerHTML=entries.length?summary+content:'<div class="agendaEmpty">Nenhuma estreia cadastrada. Adicione uma data no título ou em uma temporada para organizar seus lançamentos aqui.</div>';
}
function render(){
 renderAgenda();
 const query=$('search').value.trim().toLocaleLowerCase('pt-BR'), fs=$('filterStatus').value, ft=$('filterType').value;
 const filtered=titles.filter(t=>(t.title+' '+(t.synopsis||'')).toLocaleLowerCase('pt-BR').includes(query)&&(fs==='all'||effectiveStatus(t)===fs)&&(ft==='all'||t.type===ft));
 $('statTitles').textContent=titles.length;
 $('statEpisodes').textContent=titles.reduce((n,t)=>n+episodeDone(t),0);
 const total=titles.reduce((n,t)=>n+episodeTotal(t),0), done=titles.reduce((n,t)=>n+episodeDone(t),0);
 $('statProgress').textContent=total?Math.round(done/total*100)+'%':(titles.length&&titles.every(t=>t.status==='completed')?'100%':'0%');
 $('countLabel').textContent=filtered.length+' '+(filtered.length===1?'título':'títulos');
 const root=$('catalog');
 if(!filtered.length){root.className='';root.innerHTML=`<div class="empty"><div class="big">${titles.length?'🔎':'📚'}</div><h3>${titles.length?'Nenhum resultado':'Sua biblioteca começa aqui'}</h3><p>${titles.length?'Tente mudar a pesquisa ou os filtros.':'Adicione seu primeiro anime, importe uma capa e organize as temporadas.'}</p><button class="primary" id="emptyAdd">${titles.length?'Adicionar título':'＋ Cadastrar primeiro título'}</button></div>`;$('emptyAdd').onclick=()=>openEditor();return}
 root.className='grid';
 root.innerHTML=filtered.map(t=>{const p=progress(t),st=effectiveStatus(t),eps=episodeTotal(t),seasons=(t.seasons||[]).length;return `<article class="card">
 <div class="cover">${t.cover?`<img src="${t.cover}" alt="Capa de ${safe(t.title)}">`:'<div class="placeholder">🎌</div>'}<span class="kind">${safe(t.type)}</span><button class="star" data-action="star" data-id="${t.id}" title="Favoritar" aria-label="Favoritar">${t.favorite?'★':'☆'}</button></div>
 <div class="cardbody"><div class="cardtitle"><h4>${safe(t.title)}</h4><span class="status ${st}">${statusLabel(st)}</span></div>
 <div class="meta">${seasons} ${seasons===1?'temporada':'temporadas'} · ${eps} ${eps===1?'episódio':'episódios'}${t.year?' · '+safe(t.year):''}${t.rating!==''&&t.rating!=null?' · ★ '+safe(t.rating):''}</div>
 <div class="progressline"><span style="width:${p}%"></span></div><div class="progresslabel"><span>${episodeDone(t)} de ${eps} episódios</span><strong>${p}%</strong></div>
 <div class="cardactions"><button data-action="open" data-id="${t.id}">📂 Temporadas</button><button data-action="edit" data-id="${t.id}">✎ Editar</button></div></div></article>`}).join('');
}
function normalizeTitle(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').replace(/\s+/g,' ').trim()}
function findDuplicate(title,type,excludeId=null){const key=normalizeTitle(title);return titles.find(x=>x.id!==excludeId&&x.type===type&&normalizeTitle(x.title)===key)}
function openEditor(id=null){
 editingId=id;const t=id?titles.find(x=>x.id===id):null;
 $('editHeading').textContent=t?'Editar título':'Adicionar título';$('title').value=t?.title||'';$('type').value=t?.type||'Anime';$('status').value=t?.status||'pending';$('year').value=t?.year||'';$('premiereDate').value=t?.premiereDate||'';$('rating').value=t?.rating??'';$('synopsis').value=t?.synopsis||'';coverData=t?.cover||'';previewCover();$('coverFile').value='';$('editDialog').showModal();$('title').focus();
}
function previewCover(){$('coverPreview').innerHTML=coverData?`<img src="${coverData}" alt="Prévia da capa">`:'🖼️'}
$('coverFile').addEventListener('change',e=>{const f=e.target.files?.[0];if(!f)return;if(!f.type.startsWith('image/')){toast('Escolha um arquivo de imagem.');return}if(f.size>5*1024*1024){toast('A imagem deve ter até 5 MB.');e.target.value='';return}const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const max=900,scale=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*scale);c.height=Math.round(im.height*scale);c.getContext('2d').drawImage(im,0,0,c.width,c.height);coverData=c.toDataURL('image/jpeg',.82);previewCover()};im.src=r.result};r.readAsDataURL(f)});
$('removeCover').onclick=()=>{coverData='';$('coverFile').value='';previewCover()};
$('editForm').addEventListener('submit',e=>{e.preventDefault();const title=$('title').value.trim();if(!title)return;const data={title,type:$('type').value,status:$('status').value,year:$('year').value?Number($('year').value):'',premiereDate:$('premiereDate').value||'',rating:$('rating').value===''?'':Number($('rating').value),synopsis:$('synopsis').value.trim(),cover:coverData};
 const duplicate=findDuplicate(title,data.type,editingId);
 if(duplicate){toast('Já existe um cadastro deste título e tipo. Abra o perfil existente para editar ou adicionar temporadas.');return}
 if(editingId){const t=titles.find(x=>x.id===editingId);if(t)Object.assign(t,data)}else{titles.unshift({id:uid(),...data,favorite:false,seasons:[]})}
 persist();$('editDialog').close();render();toast(editingId?'Título atualizado!':'Título cadastrado!')});
function openDetail(id){detailId=id;renderDetail();$('detailDialog').showModal()}
function renderDetail(){
 const t=titles.find(x=>x.id===detailId);if(!t)return;
 const p=progress(t);
 $('detailBody').innerHTML=`<div class="detailtop">${t.cover?`<img class="detailcover" src="${t.cover}" alt="Capa">`:'<div class="detailcover" style="display:grid;place-items:center;font-size:40px">🎌</div>'}<div><h3>${safe(t.title)}</h3><p>${safe(t.type)}${t.year?' · '+safe(t.year):''}${t.rating!==''&&t.rating!=null?' · ★ '+safe(t.rating):''}</p><p style="margin-top:8px">${safe(t.synopsis||'Sem sinopse ou observações.')}</p><p style="margin-top:8px">${episodeDone(t)} / ${episodeTotal(t)} episódios · ${p}%</p></div></div>
 <div class="detailtools"><button class="secondary" data-detail="addseason">＋ Temporada</button><button class="secondary" data-detail="addepisode">＋ Episódios</button><button class="secondary" data-detail="markall">Marcar tudo assistido</button><button class="secondary" data-detail="edit">✎ Editar dados</button><button class="secondary danger" data-detail="delete">Excluir</button></div>
 <div id="seasonList">${(t.seasons||[]).length?`<div class="sectionhead" style="margin:20px 0 10px"><h3>Temporadas</h3><span class="muted" style="font-size:12px">${t.seasons.length} cadastrada(s)</span></div><div class="seasonGallery">${t.seasons.map((s,si)=>{const total=Number(s.totalEpisodes??s.episodes.length)||s.episodes.length,done=s.episodes.filter(e=>e.done).length,pct=total?Math.round(done/total*100):0,img=s.cover||t.cover;return `<button type="button" class="seasonTile ${si===(Number.isInteger(t.activeSeason)?t.activeSeason:0)?'active':''}" data-season-select="${si}" aria-pressed="${si===(Number.isInteger(t.activeSeason)?t.activeSeason:0)}">${img?`<img src="${img}" alt="Imagem de ${safe(s.name||('Temporada '+(si+1)))}">`:'<span class="tilePlaceholder">🎞️</span>'}<span class="seasonTileBody"><strong>${safe(s.name||('Temporada '+(si+1)))}</strong><small>${s.year?safe(s.year)+' · ':''}${done}/${total} episódios</small><span class="tileProgress"><span style="width:${pct}%"></span></span></span></button>`}).join('')}</div><div class="formgroup"><label for="seasonPicker">Temporada selecionada</label><select class="field" id="seasonPicker">${t.seasons.map((s,si)=>`<option value="${si}" ${si===(Number.isInteger(t.activeSeason)?t.activeSeason:0)?'selected':''}>${safe(s.name||('Temporada '+(si+1)))} · ${s.episodes.length} episódios</option>`).join('')}</select><span class="hint">Escolha qual temporada deseja visualizar e atualizar.</span></div>`:''}${(t.seasons||[]).map((s,si)=>`<section class="season" data-season-card="${si}" style="${si===(Number.isInteger(t.activeSeason)?t.activeSeason:0)?'':'display:none'}"><div class="seasonvisual">${s.cover||t.cover?`<img src="${s.cover||t.cover}" alt="Imagem de ${safe(s.name||("Temporada "+(si+1)))}">`:`<div class="detailcover" style="width:76px;height:96px;display:grid;place-items:center">🎞️</div>`}<div class="seasonmeta"><strong>${safe(s.name||("Temporada "+(si+1)))}</strong><p>${s.year?safe(s.year)+" · ":""}${s.premiereDate?("Estreia: "+new Date(s.premiereDate+"T12:00:00").toLocaleDateString("pt-BR")):"Ano e estreia não informados"}</p><div class="seasonbuttons"><button class="secondary" data-season-meta="${si}">Editar informações</button><button class="secondary" data-season-image="${si}">Imagem opcional</button></div></div></div><div class="seasonhead"><strong>${safe(s.name||('Temporada '+(si+1)))} <span class="muted">(${s.episodes.filter(e=>e.done).length}/${releasedCount(s)} lançados assistidos)</span><div class="muted" style="font-size:11px;font-weight:400;margin-top:4px">Total: ${s.totalEpisodes??s.episodes.length} episódios · ${releasedCount(s)} lançados · ${s.episodes.filter(e=>e.done).length?('Último assistido: '+safe([...s.episodes].reverse().find(e=>e.done)?.name||'—')):'Ainda não começou'}</div></strong><button class="secondary" data-next-episode="${si}" style="padding:6px 9px;font-size:11px">✓ Próximo episódio</button><button class="secondary" data-season-delete="${si}" style="padding:6px 9px;font-size:11px">Excluir</button></div><div class="episodes"><div class="formgroup" style="margin:4px 0 10px"><label for="current-${si}">Onde parei nesta temporada</label><select class="field" id="current-${si}" data-current-season="${si}"><option value="-1">Ainda não comecei</option>${s.episodes.map((ep,ei)=>`<option value="${ei}" ${(s.currentEpisode===ei)?'selected':''}>${safe(ep.name||('Episódio '+String(ei+1).padStart(2,'0')))}</option>`).join('')}</select><span class="hint">Escolha o episódio atual para salvar seu ponto de continuação.</span></div>${s.episodes.map((ep,ei)=>`<div class="episode ${ep.done?'done':''}" style="align-items:flex-start"><input type="checkbox" data-ep-season="${si}" data-ep-index="${ei}" ${ep.done?'checked':''} ${!episodeReleased(ep)?'disabled':''} aria-label="Marcar ${safe(ep.name)} como assistido"><div style="flex:1;min-width:0"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span>${safe(ep.name||('Episódio '+String(ei+1).padStart(2,'0')))}${s.currentEpisode===ei?' <b style="color:var(--accent2)">· ESTOU AQUI</b>':''}</span><small>${ep.done?'Assistido':episodeReleased(ep)?'Disponível':'Ainda não lançado'}</small></div><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:7px"><button type="button" class="secondary" data-release-toggle="${si}:${ei}" style="padding:5px 8px;font-size:11px">${episodeReleased(ep)?'Marcar não lançado':'Marcar lançado'}</button><button type="button" class="secondary" data-episode-edit="${si}:${ei}" style="padding:5px 8px;font-size:11px">Editar</button><button type="button" class="secondary danger" data-episode-remove="${si}:${ei}" style="padding:5px 8px;font-size:11px">Remover</button><label style="display:flex;gap:6px;align-items:center;font-size:11px;color:var(--muted)">Data <input type="date" class="field" data-release-date="${si}:${ei}" value="${safe(ep.releaseDate||'')}" style="padding:5px 7px;width:auto;max-width:150px;font-size:11px"></label></div></div></div>`).join('')||'<p class="muted">Nenhum episódio.</p>'}</div></section>`).join('')||'<div class="empty" style="margin-top:18px"><div class="big">🎞️</div><p>Adicione uma temporada e seus episódios.</p></div>'}</div>`;
}
$('detailBody').addEventListener('click',e=>{
 const nextEpisode=e.target.closest('[data-next-episode]');
 if(nextEpisode){
  const si=Number(nextEpisode.dataset.nextEpisode),t=titles.find(x=>x.id===detailId),s=t?.seasons?.[si];
  if(!s)return;
  const ei=(s.episodes||[]).findIndex(ep=>!ep.done&&episodeReleased(ep));
  if(ei<0){toast('Não há próximos episódios lançados pendentes.');return}
  const ep=s.episodes[ei];ep.done=true;ep.watchedAt=new Date().toISOString();s.currentEpisode=ei;
  if(t.seasons.every(season=>season.episodes.length>0&&season.episodes.every(e=>e.done||!episodeReleased(e))))t.status='completed';
  else t.status='watching';
  t.activeSeason=si;persist();renderDetail();render();toast(`${ep.name||'Episódio '+(ei+1)} marcado como assistido.`);
  return;
 }
 const seasonTile=e.target.closest('[data-season-select]');if(seasonTile){const t=titles.find(x=>x.id===detailId);if(!t)return;t.activeSeason=Number(seasonTile.dataset.seasonSelect);persist();renderDetail();return}
 const editEpisode=e.target.closest('[data-episode-edit]');
 if(editEpisode){const [si,ei]=editEpisode.dataset.episodeEdit.split(':').map(Number);const t=titles.find(x=>x.id===detailId),s=t?.seasons?.[si],ep=s?.episodes?.[ei];if(!ep)return;const name=prompt('Nome do episódio:',ep.name||`Episódio ${String(ei+1).padStart(2,'0')}`);if(name===null)return;const trimmed=name.trim();if(!trimmed){toast('O nome do episódio não pode ficar vazio.');return}ep.name=trimmed;persist();renderDetail();render();toast('Episódio atualizado.');return}
 const removeEpisode=e.target.closest('[data-episode-remove]');
 if(removeEpisode){const [si,ei]=removeEpisode.dataset.episodeRemove.split(':').map(Number);const t=titles.find(x=>x.id===detailId),s=t?.seasons?.[si],ep=s?.episodes?.[ei];if(!ep)return;if(!confirm(`Remover ${ep.name||`Episódio ${ei+1}`} desta temporada?`))return;s.episodes.splice(ei,1);s.totalEpisodes=s.episodes.length;if(s.currentEpisode===ei)s.currentEpisode=-1;else if(s.currentEpisode>ei)s.currentEpisode--;persist();renderDetail();render();toast('Episódio removido.');return}
 const releaseButton=e.target.closest('[data-release-toggle]');
 if(releaseButton){const [si,ei]=releaseButton.dataset.releaseToggle.split(':').map(Number);const t=titles.find(x=>x.id===detailId),ep=t?.seasons?.[si]?.episodes?.[ei];if(!ep)return;if(ep.done&&!episodeReleased(ep)){toast('Um episódio assistido não pode ser marcado como não lançado.');return}ep.released=!episodeReleased(ep);if(!ep.released){ep.done=false;ep.watchedAt=null;if(t.seasons[si].currentEpisode===ei)t.seasons[si].currentEpisode=-1}persist();renderDetail();render();toast(ep.released?'Episódio marcado como lançado.':'Episódio marcado como ainda não lançado.');return}
 const action=e.target.closest('[data-detail]')?.dataset.detail;if(action){const t=titles.find(x=>x.id===detailId);if(!t)return;
 if(action==='addseason'){const n=t.seasons.length+1;const name=prompt('Nome da temporada:',`Temporada ${n}`);if(name===null)return;const count=Number(prompt('Quantos episódios já foram lançados nesta temporada?', '1'));if(!Number.isInteger(count)||count<0||count>500){toast('Informe uma quantidade entre 0 e 500.');return}t.seasons.push({name:name.trim()||`Temporada ${n}`,year:'',premiereDate:'',cover:'',totalEpisodes:count,currentEpisode:-1,episodes:Array.from({length:count},(_,i)=>({name:`Episódio ${String(i+1).padStart(2,'0')}`,done:false,watchedAt:null,released:true,releaseDate:''}))});t.activeSeason=t.seasons.length-1;persist();renderDetail();render();toast('Temporada salva com '+count+' episódios!')}
 if(action==='addepisode'){if(!t.seasons.length){if(!confirm('Este título ainda não tem temporadas. Deseja criar a primeira temporada agora?'))return;const name=prompt('Nome da temporada:','Temporada 1');if(name===null)return;const count=Number(prompt('Quantos episódios já foram lançados nesta temporada?','1'));if(!Number.isInteger(count)||count<0||count>500){toast('Informe uma quantidade entre 0 e 500.');return}t.seasons.push({name:name.trim()||'Temporada 1',year:'',premiereDate:'',cover:'',totalEpisodes:count,currentEpisode:-1,episodes:Array.from({length:count},(_,i)=>({name:`Episódio ${String(i+1).padStart(2,'0')}`,done:false,watchedAt:null,released:true,releaseDate:''}))});t.activeSeason=0;persist();renderDetail();render();toast('Temporada criada!');return}let ix=Number.isInteger(t.activeSeason)?t.activeSeason:0;if(t.seasons.length>1){const answer=prompt('Em qual temporada deseja adicionar episódios?\n'+t.seasons.map((s,i)=>`${i+1}. ${s.name}`).join('\n'),String(ix+1));if(answer===null)return;ix=Number(answer)-1}const s=t.seasons[ix];if(!s){toast('Selecione uma temporada válida.');return}const count=Number(prompt('Quantos episódios novos já foram lançados?','1'));if(!Number.isInteger(count)||count<1||count>100){toast('Adicione entre 1 e 100 episódios por vez.');return}const startAt=s.episodes.length;s.episodes.push(...Array.from({length:count},(_,i)=>({name:`Episódio ${String(startAt+i+1).padStart(2,'0')}`,done:false,watchedAt:null,released:true,releaseDate:''})));s.totalEpisodes=s.episodes.length;t.activeSeason=ix;persist();renderDetail();render();toast(count===1?'Episódio adicionado!':`${count} episódios adicionados!`)}
 if(action==='markall'){const all=t.seasons.flatMap(s=>s.episodes).filter(episodeReleased);if(!all.length){toast('Ainda não há episódios lançados para marcar.');return}const mark=!all.every(ep=>ep.done);t.seasons.forEach(s=>s.episodes.forEach(ep=>{if(episodeReleased(ep))ep.done=mark}));if(mark&&all.length===episodeTotal(t))t.status='completed';else if(t.status==='completed')t.status='watching';persist();renderDetail();render();toast(mark?'Episódios lançados marcados como assistidos.':'Marcações removidas.')}
 if(action==='edit'){ $('detailDialog').close();openEditor(t.id)}
 if(action==='delete'){if(confirm(`Excluir "${t.title}" e todos os seus episódios?`)){titles=titles.filter(x=>x.id!==t.id);persist();$('detailDialog').close();render();toast('Título excluído.')}}}
 const seasonMeta=e.target.closest('[data-season-meta]');
 if(seasonMeta){const t=titles.find(x=>x.id===detailId),ix=Number(seasonMeta.dataset.seasonMeta),ss=t?.seasons?.[ix];if(!ss)return;
  const year=prompt('Ano da temporada (opcional):',ss.year||'');if(year===null)return;
  const date=prompt('Data de estreia (AAAA-MM-DD, opcional):',ss.premiereDate||'');if(date===null)return;
  if(date&&!/^\\d{4}-\\d{2}-\\d{2}$/.test(date)){toast('Use o formato AAAA-MM-DD para a data.');return}
  ss.year=year.trim()?Number(year):'';ss.premiereDate=date.trim();persist();renderDetail();render();toast('Informações da temporada atualizadas.');return
 }
 const seasonImage=e.target.closest('[data-season-image]');
 if(seasonImage){const ix=Number(seasonImage.dataset.seasonImage),t=titles.find(x=>x.id===detailId),ss=t?.seasons?.[ix];if(!ss)return;
  const input=document.createElement('input');input.type='file';input.accept='image/*';input.onchange=()=>{const file=input.files?.[0];if(!file)return;if(file.size>5*1024*1024){toast('A imagem deve ter até 5 MB.');return}const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{const scale=Math.min(1,900/Math.max(img.width,img.height)),canvas=document.createElement('canvas');canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);ss.cover=canvas.toDataURL('image/jpeg',.82);persist();renderDetail();render();toast('Imagem da temporada salva.');};img.src=reader.result};reader.readAsDataURL(file)};input.click();return
 }
 const del=e.target.closest('[data-season-delete]');if(del){const t=titles.find(x=>x.id===detailId),ix=Number(del.dataset.seasonDelete);if(confirm(`Excluir ${t.seasons[ix].name} e seus episódios?`)){t.seasons.splice(ix,1);if(!t.seasons.length)t.activeSeason=0;else t.activeSeason=Math.min(Number.isInteger(t.activeSeason)?t.activeSeason:0,t.seasons.length-1);persist();renderDetail();render()}}
});
$('detailBody').addEventListener('change',e=>{const releaseDate=e.target.closest('[data-release-date]');if(releaseDate){const [si,ei]=releaseDate.dataset.releaseDate.split(':').map(Number);const ep=titles.find(x=>x.id===detailId)?.seasons?.[si]?.episodes?.[ei];if(ep){ep.releaseDate=releaseDate.value;persist();toast('Data de lançamento salva.')}return}const picker=e.target.closest('#seasonPicker');if(picker){const t=titles.find(x=>x.id===detailId);t.activeSeason=Number(picker.value);persist();renderDetail();return}const current=e.target.closest('[data-current-season]');if(current){const t=titles.find(x=>x.id===detailId),si=Number(current.dataset.currentSeason),s=t.seasons[si];s.currentEpisode=Number(current.value);if(s.currentEpisode>=0){t.status='watching';s.episodes[s.currentEpisode].started=true}persist();renderDetail();render();toast(s.currentEpisode>=0?'Ponto de continuação salvo!':'Ponto de continuação removido.');return}const box=e.target.closest('[data-ep-season]');if(!box)return;const t=titles.find(x=>x.id===detailId),s=Number(box.dataset.epSeason),i=Number(box.dataset.epIndex);if(box.checked&&!episodeReleased(t.seasons[s].episodes[i])){box.checked=false;toast('Este episódio ainda não foi lançado.');return}t.seasons[s].episodes[i].done=box.checked;if(box.checked){t.seasons[s].episodes[i].watchedAt=new Date().toISOString();if(t.seasons[s].currentEpisode===i)t.seasons[s].currentEpisode=i+1<t.seasons[s].episodes.length?i+1:-1}else{t.seasons[s].currentEpisode=i}if(episodeTotal(t)>0&&progress(t)===100)t.status='completed';else if(box.checked)t.status='watching';else if(t.status==='completed')t.status='watching';persist();renderDetail();render()});
$('agendaList').addEventListener('click',e=>{const b=e.target.closest('[data-agenda-open]');if(b)openDetail(b.dataset.agendaOpen)});
$('catalog').addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const t=titles.find(x=>x.id===b.dataset.id);if(!t)return;if(b.dataset.action==='open')openDetail(t.id);if(b.dataset.action==='edit')openEditor(t.id);if(b.dataset.action==='star'){t.favorite=!t.favorite;persist();render();toast(t.favorite?'Adicionado aos favoritos.':'Removido dos favoritos.')}});
$('addBtn').onclick=()=>openEditor();$('search').addEventListener('input',render);$('filterStatus').addEventListener('change',render);$('filterType').addEventListener('change',render);
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.close).close()));

$('exportBtn').addEventListener('click',()=>{
  const blob=new Blob([JSON.stringify({app:'NEXORI',version:'0.10',exportedAt:new Date().toISOString(),titles},null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='nexori-backup.json';a.click();URL.revokeObjectURL(url);toast('Backup exportado!');
});
$('importBtn').addEventListener('click',()=>$('importFile').click());
$('importFile').addEventListener('change',async e=>{
  const file=e.target.files?.[0];if(!file)return;
  try{
    const parsed=JSON.parse(await file.text());
    const incoming=Array.isArray(parsed)?parsed:parsed.titles;
    if(!Array.isArray(incoming)||!incoming.every(t=>t&&typeof t.title==='string'))throw new Error('invalid');
    if(!confirm(`Restaurar ${incoming.length} títulos? Isso substituirá a biblioteca atual.`))return;
    titles=incoming.map(t=>({...t,id:String(t.id||uid()),type:t.type||'Anime',status:t.status||'pending',premiereDate:t.premiereDate||'',favorite:!!t.favorite,seasons:Array.isArray(t.seasons)?t.seasons.map(s=>({name:s.name||'Temporada',year:s.year||'',premiereDate:s.premiereDate||'',cover:s.cover||'',totalEpisodes:Number.isInteger(s.totalEpisodes)?s.totalEpisodes:(Array.isArray(s.episodes)?s.episodes.length:0),currentEpisode:Number.isInteger(s.currentEpisode)?s.currentEpisode:-1,episodes:Array.isArray(s.episodes)?s.episodes.map(ep=>({name:ep.name||'Episódio',done:!!ep.done,watchedAt:ep.watchedAt||null,released:ep.released!==false,releaseDate:ep.releaseDate||'',started:!!ep.started})):[]})):[]}));
    persist();render();toast('Backup restaurado!');
  }catch{toast('Arquivo inválido. Selecione um backup NEXORI em JSON.')}
  finally{e.target.value=''}
});

// Start with a small demo library only when this browser has no saved data yet.
load();
if(!localStorage.getItem(STORE)){
 titles=[
 {id:uid(),title:'Solo Leveling',type:'Anime',status:'watching',year:2025,rating:'',synopsis:'Exemplo de cadastro — edite ou exclua este título.',cover:'',favorite:true,seasons:[{name:'Temporada 1 (exemplo)',episodes:[{name:'Episódio 01',done:true},{name:'Episódio 02',done:false}]}]},
 {id:uid(),title:'Meu próximo anime',type:'Anime',status:'pending',year:'',rating:'',synopsis:'Este é um título de demonstração. Você pode removê-lo e cadastrar seus próprios títulos.',cover:'',favorite:false,seasons:[]}
 ];persist();
}
render();



(()=>{
 const toggle=document.getElementById('supportToggle');
 const panel=document.getElementById('supportPanel');
 const zoom=document.getElementById('qrZoom');
 const expand=document.getElementById('qrExpand');
 const close=document.getElementById('qrZoomClose');
 const copy=document.getElementById('copyPix');
 const usdtExpand=document.getElementById('usdtQrExpand');
 const usdtZoom=document.getElementById('usdtQrZoom');
 const usdtClose=document.getElementById('usdtQrZoomClose');
 const copyUsdt=document.getElementById('copyUsdt');
 const copyMessage=document.getElementById('copySupportMessage');
 const refresh=document.getElementById('refreshApp');
 if(toggle&&panel){
  toggle.addEventListener('click',()=>{
   const opened=panel.classList.toggle('open');
   toggle.setAttribute('aria-expanded',String(opened));
   if(opened) panel.scrollIntoView({behavior:'smooth',block:'start'});
  });
 }
 if(expand&&zoom) expand.addEventListener('click',()=>zoom.showModal());
 if(usdtExpand&&usdtZoom) usdtExpand.addEventListener('click',()=>usdtZoom.showModal());
 if(usdtClose&&usdtZoom) usdtClose.addEventListener('click',()=>usdtZoom.close());
 if(usdtZoom) usdtZoom.addEventListener('click',e=>{if(e.target===usdtZoom)usdtZoom.close();});
 async function copyText(value,button,original){
  try{
   if(navigator.clipboard&&window.isSecureContext) await navigator.clipboard.writeText(value);
   else{
    const field=document.createElement('textarea');field.value=value;field.style.position='fixed';field.style.opacity='0';
    document.body.appendChild(field);field.select();
    const ok=document.execCommand('copy');field.remove();
    if(!ok) throw new Error('copy');
   }
   button.textContent='✓ Copiado!';
   setTimeout(()=>button.textContent=original,2200);
  }catch(err){button.textContent='Não foi possível copiar';setTimeout(()=>button.textContent=original,2500);}
 }
 if(copyUsdt) copyUsdt.addEventListener('click',()=>copyText(document.getElementById('usdtAddress').textContent.trim(),copyUsdt,'📋 Copiar endereço USDT'));
 if(copyMessage) copyMessage.addEventListener('click',()=>copyText(document.getElementById('supportMessageText').textContent.trim(),copyMessage,'📋 Copiar mensagem para o PIX'));
 if(refresh) refresh.addEventListener('click',()=>{
  refresh.disabled=true;refresh.textContent='⏳ Atualizando...';
  const url=new URL(window.location.href);
  url.searchParams.set('atualizar',Date.now().toString());
  window.location.replace(url.toString());
 });
 if(close&&zoom) close.addEventListener('click',()=>zoom.close());
 if(zoom) zoom.addEventListener('click',e=>{if(e.target===zoom)zoom.close();});
 if(copy){
  copy.addEventListener('click',async()=>{
   const key=document.getElementById('pixKey').textContent.trim();
   try{
    if(navigator.clipboard&&window.isSecureContext) await navigator.clipboard.writeText(key);
    else{
     const field=document.createElement('textarea');field.value=key;field.style.position='fixed';field.style.opacity='0';
     document.body.appendChild(field);field.select();
     const ok=document.execCommand('copy');field.remove();
     if(!ok) throw new Error('copy');
    }
    copy.textContent='✓ Chave copiada!';
    setTimeout(()=>copy.textContent='📋 Copiar chave PIX',2200);
   }catch(err){copy.textContent='Selecione e copie a chave acima';}
  });
 }
})();
