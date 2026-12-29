/* Kamba Express — aplicação */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)});
const kz=n=>Number(n).toLocaleString('pt-PT')+' Kz';
const ES={novo:'Novo',aceite:'Aceite',atribuido:'Motoboy atribuído',recolhido:'Pedido recolhido',em_rota:'Em trânsito',chegou:'Motoboy chegou',entregue:'Entregue',falhou:'Não entregue',recusado:'Recusado',cancelado:'Cancelado'};
const ATIVOS=['atribuido','recolhido','em_rota','chegou'];
function dist(a,b,c,d){const R=6371,r=Math.PI/180,x=(c-a)*r,y=(d-b)*r,h=Math.sin(x/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin(y/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
function etaTxt(o){if(o.estado==='chegou')return 'O motoboy chegou ao local.';if(o.estado!=='em_rota')return '';
  let m=null;
  const manualValido=o.eta!=null&&o.etaAt&&(Date.now()-o.etaAt)<60*60000; // o aviso manual só vale durante 1 hora
  if(manualValido){const calc=Math.round(o.eta-(Date.now()-o.etaAt)/60000);if(calc>0&&calc<=180)m=calc}
  if(m==null){const t=D.track[o.id];if(mk.min)m=mk.min;else if(t){const calc=Math.round(dist(t.lat,t.lng,o.lat,o.lng)/20*60);if(calc>0&&calc<=180)m=calc}}
  return m?`Chega em cerca de ${m} min.`:'A calcular o tempo de chegada…'}
const chatHtml=(o,role)=>(o.chat||[]).map(m=>`<div style="text-align:${m.de===role?'right':'left'};margin:4px 0"><span style="display:inline-block;padding:7px 11px;border-radius:12px;background:${m.de===role?'var(--sun)':'#E7ECE6'}">${esc(m.txt)}</span></div>`).join('')||'<p class="hint">Sem mensagens. Escreve a primeira.</p>';
const chatBox=(o,role)=>`<div class="card"><b>Conversa</b><div id="msgs" style="max-height:46vh;overflow:auto;padding-right:4px">${chatHtml(o,role)}</div><div class="row" style="margin-top:8px"><input id="cm" placeholder="Escreve uma mensagem" style="margin:0"><button class="pri sm" data-a="enviar">Enviar</button></div></div>`;
const toS=r=>({id:r.id,user_id:r.user_id,de:r.de,txt:r.txt,ia:!!r.ia,t:Date.parse(r.created_at)});
const suporteMsgs=uid=>(D.suporte||[]).filter(m=>m.user_id===uid).slice().sort((a,b)=>a.t-b.t);
const PONTOS='<div style="text-align:left;margin:4px 0"><span class="kdots" aria-label="A Kamba AI está a escrever"><i></i><i></i><i></i></span></div>';
const suporteHtml=(uid,meId)=>{const ms=suporteMsgs(uid);if(IAOCUPADA&&uid===SESS&&meId===uid)ms.push({de:uid,txt:IAPERG},{fim:1});return ms.length?ms.map(m=>{if(m.fim)return PONTOS;const meu=!m.ia&&m.de===meId;return `<div style="text-align:${meu?'right':'left'};margin:4px 0"><span style="display:inline-block;padding:7px 11px;border-radius:12px;white-space:pre-wrap;background:${meu?'var(--sun)':'#E7ECE6'};color:#14211c">${m.ia?'<b>🤖 Kamba AI</b><br>':''}${esc(m.txt)}</span></div>`}).join(''):'<p class="hint">Ainda sem mensagens.</p>'};
var SUPMODO='',IAOCUPADA=false,IAPERG='';
const suporteBox=uid=>{const meu=uid===SESS&&(me()||{}).role!=='admin';
  const escolha=meu?`<div class="row" style="gap:8px;margin-top:8px"><button class="${SUPMODO==='ia'?'pri':'ghost'} sm" data-a="supModo" data-v="ia" style="margin:0">🤖 Kamba AI</button><button class="${SUPMODO==='humano'?'pri':'ghost'} sm" data-a="supModo" data-v="humano" style="margin:0">🧑 Atendimento humano</button></div>${SUPMODO==='ia'?'<small>As tuas perguntas e o resumo dos teus últimos pedidos são enviados ao Google Gemini. Não escrevas senhas nem dados de pagamento.</small>':''}`:'';
  return `<div class="card" id="supbox" data-uid="${uid}"><b>Conversa com o suporte</b><small>${meu?'Escolhe com quem queres falar.':'Conversa com este utilizador.'}</small>${escolha}<div id="supmsgs" data-uid="${uid}" style="max-height:40vh;overflow:auto;padding-right:4px;margin-top:8px">${suporteHtml(uid,SESS)}</div>${meu&&!SUPMODO?'':`<div class="row" style="margin-top:8px"><input id="supin" maxlength="1000" placeholder="${meu&&SUPMODO==='ia'?'Pergunta à Kamba AI':'Escreve a tua mensagem'}" style="margin:0"><button class="pri sm" data-a="${meu&&SUPMODO==='ia'?'perguntarIA':'enviarSup'}" data-id="${uid}">Enviar</button></div>`}</div>`};
function pintarIA(){for(const id of['#supmsgs','#fabmsgs']){const m=$(id);if(m&&SESS&&(id==='#fabmsgs'||m.dataset.uid===SESS)){m.innerHTML=suporteHtml(SESS,SESS);m.scrollTop=m.scrollHeight}}}
async function enviarIA(t){const uid=SESS;IAOCUPADA=true;IAPERG=t;pintarIA();
  try{const x=await sb.functions.invoke('kamba-ai',{body:{pergunta:t}});
    if(x.error){let m='';try{m=(await x.error.context.json()).error}catch(e){}toast(m||'Kamba AI indisponível. Usa o atendimento humano.');return false}
    const n=Date.now();(D.suporte=D.suporte||[]).push({id:'tmp'+n,user_id:uid,de:uid,txt:t,ia:false,t:n},{id:'tmp'+n+'ia',user_id:uid,de:uid,txt:x.data.resposta,ia:true,t:n+1});return true
  }catch(e){toast('Sem ligação. Tenta de novo.');return false}finally{IAOCUPADA=false;IAPERG='';pintarIA()}}
async function perguntarIA(campo){const id=campo||'#supin',si=$(id),t=(si&&si.value||'').trim();if(!t||IAOCUPADA||!SESS)return;si.value='';
  if(!await enviarIA(t)){const i2=$(id);if(i2&&!i2.value)i2.value=t}}
let D,V={name:'home'},cart=[],cartEmp=null,map=null,mk={},pick=null,watchId=null,simId=null,reg=false,sig='';
const SB_URL='https://autmhnjruzqguadrafez.supabase.co',SB_KEY='sb_publishable_IOjU8XmpjTrDVaH93Ie1HA_E9eWgEuC';
const sb=supabase.createClient(SB_URL,SB_KEY);
let SESS=null,SNAP={users:{},products:{},orders:{},track:{}},seq=0,busy=0,SOCIAL=false,PEND={};
try{PEND=JSON.parse(sessionStorage.getItem('kx_pend')||'{}')||{}}catch(e){PEND={}}
D={users:[],products:[],orders:[],track:{},sub:{},pags:[],revs:[],convites:[],logs:[],avisos:[],avLidos:[],reclam:[],planosRows:[],anuncios:[]};
const load=()=>{};
const me=()=>D.users.find(u=>u.id===SESS);
const toU=r=>({id:r.id,nome:r.nome,role:r.role,tel:r.tel||'',empId:r.emp_id,taxa:r.taxa,taxaKm:r.taxa_km||0,aberta:r.aberta,criado:Date.parse(r.created_at),aprovada:r.aprovada,veiculo:r.veiculo,motivo:r.motivo_recusa,nomeCom:r.nome_comercial,nif:r.nif,categoria:r.categoria,provincia:r.provincia,municipio:r.municipio,morada:r.morada,horario:r.horario,docPath:r.documento_path,status:r.status,foto:r.foto,bio:r.bio,lat:r.lat,lng:r.lng,pontos:r.pontos||0,bloqueado:!!r.bloqueado,bloqMotivo:r.bloqueado_motivo,eliminado:!!r.eliminado});
const fromU=u=>({id:u.id,nome:u.nome,role:u.role,tel:u.tel||null,emp_id:u.empId||null,taxa:u.taxa||0,taxa_km:u.taxaKm||0,aberta:u.aberta!==false,status:u.status||'indisponivel',foto:u.foto||null,bio:u.bio||null,veiculo:u.veiculo||'moto',lat:u.lat==null?null:u.lat,lng:u.lng==null?null:u.lng});
const toP=r=>({id:r.id,empId:r.emp_id,nome:r.nome,preco:r.preco,img:r.img,descr:r.descr,categoria:r.categoria,stock:r.stock,destaque:r.destaque});
const fromP=p=>({id:p.id,emp_id:p.empId,nome:p.nome,preco:p.preco,img:p.img||null,descr:p.descr||null,categoria:p.categoria||null,stock:p.stock==null?null:p.stock,destaque:!!p.destaque});
const toO=r=>({id:r.id,cliId:r.cli_id,empId:r.emp_id,motoId:r.moto_id,items:r.items,taxa:r.taxa,total:r.total,pag:r.pag,ref:r.ref,lat:r.lat,lng:r.lng,estado:r.estado,eta:r.eta,etaAt:r.eta_at?Date.parse(r.eta_at):null,nota:r.nota,criado:Date.parse(r.created_at),chat:[]});
const fromO=o=>({id:o.id,cli_id:o.cliId,emp_id:o.empId,moto_id:o.motoId||null,items:o.items,taxa:o.taxa||0,total:o.total,pag:o.pag||null,ref:o.ref||null,lat:o.lat,lng:o.lng,estado:o.estado,eta:o.eta==null?null:o.eta,eta_at:o.etaAt?new Date(o.etaAt).toISOString():null,nota:o.nota==null?null:o.nota});
function snap(){SNAP={users:{},products:{},orders:{},track:{}};
  D.users.forEach(u=>SNAP.users[u.id]=JSON.stringify(fromU(u)));D.products.forEach(p=>SNAP.products[p.id]=JSON.stringify(fromP(p)));
  D.orders.forEach(o=>SNAP.orders[o.id]=JSON.stringify(fromO(o)));Object.keys(D.track).forEach(id=>SNAP.track[id]=JSON.stringify({order_id:id,lat:D.track[id].lat,lng:D.track[id].lng}))}
const PUB_COLS='id,nome,role,emp_id,taxa,taxa_km,aberta,status,foto,bio,lat,lng,aprovada,nome_comercial,categoria,provincia,municipio,morada,horario,created_at';
async function pull(){
  if(busy)return;const my=seq,q=t=>sb.from(t).select('*');
  try{
    const[pr,pd,sa,pp,an]=await Promise.all([SESS?q('profiles'):sb.from('profiles').select(PUB_COLS),q('products'),q('assinaturas'),q('planos_preco'),sb.from('anuncios').select('*').order('created_at',{ascending:false}).limit(30)]);let od={data:[]},tr={data:[]},ms={data:[]},pg={data:[]},rr={data:[]},cv={data:[]},cu={data:[]},cuu={data:[]},sp={data:[]},al={data:[]},av={data:[]},avl={data:[]},rc={data:[]};
    if(SESS)[od,tr,ms,pg,rr,cv,cu,cuu,sp,al,av,avl,rc]=await Promise.all([q('orders'),q('tracking'),q('messages').order('created_at'),q('pagamentos'),q('reviews'),q('convites'),q('cupoes'),q('cupoes_uso'),q('suporte').order('created_at'),sb.from('admin_logs').select('*').order('created_at',{ascending:false}).limit(60),sb.from('avisos').select('*').order('created_at',{ascending:false}).limit(60),sb.from('avisos_lidos').select('aviso_id,user_id').limit(1000),sb.from('reclamacoes').select('*').order('created_at',{ascending:false}).limit(100)]);
    if(busy||my!==seq)return;const er=[pr,pd,od,tr,ms].find(r=>r.error);if(er){PULLERR=er.error.message;if(Date.now()-PULLT>15000){PULLT=Date.now();toast(er.error.message)}return}PULLERR='';
    const users=pr.data.map(toU),roleOf={};users.forEach(u=>roleOf[u.id]=u.role);
    const orders=od.data.map(toO);ms.data.forEach(m=>{const o=orders.find(x=>x.id===m.order_id);if(o)o.chat.push({de:roleOf[m.de],txt:m.txt,t:Date.parse(m.created_at)})});
    const track={};tr.data.forEach(t=>track[t.order_id]={lat:t.lat,lng:t.lng,t:Date.parse(t.updated_at)});
    const sub={};(sa.data||[]).forEach(a=>sub[a.emp_id]={plano:a.plano,ate:Date.parse(a.ate)});
    D={users,products:pd.data.map(toP),orders,track,sub,pags:pg.data||[],revs:rr.data||[],convites:cv.data||[],cupoes:cu.data||[],cupUso:cuu.data||[],suporte:(sp.data||[]).map(toS),logs:al.data||[],avisos:av.data||[],avLidos:avl.data||[],reclam:rc.data||[],planosRows:pp.data||[],anuncios:an.data||[]};aplicarPlanos(D.planosRows);notifs();snap();refresh();
  }catch(e){PULLERR=String(e&&e.message||e);console.error(e)}
}
function save(){
  seq++;busy++;const ops=[];
  const diff=(n,list,tbl,conv,key)=>{const cur={};list.forEach(x=>cur[x[key||'id']]=JSON.stringify(conv(x)));
    for(const id in cur){if(!(id in SNAP[n]))ops.push(sb.from(tbl).insert(JSON.parse(cur[id])));else if(SNAP[n][id]!==cur[id])ops.push(sb.from(tbl).update(JSON.parse(cur[id])).eq('id',id))}
    for(const id in SNAP[n])if(!(id in cur))ops.push(sb.from(tbl).delete().eq('id',id));SNAP[n]=cur};
  diff('users',D.users,'profiles',fromU);diff('products',D.products,'products',fromP);diff('orders',D.orders,'orders',fromO);
  const cur={};Object.keys(D.track).forEach(id=>cur[id]=JSON.stringify({order_id:id,lat:D.track[id].lat,lng:D.track[id].lng}));
  for(const id in cur){if(!(id in SNAP.track))ops.push(sb.from('tracking').insert(JSON.parse(cur[id])));else if(SNAP.track[id]!==cur[id])ops.push(sb.from('tracking').update(JSON.parse(cur[id])).eq('order_id',id))}
  for(const id in SNAP.track)if(!(id in cur))ops.push(sb.from('tracking').delete().eq('order_id',id));SNAP.track=cur;
  Promise.all(ops).then(rs=>{const er=rs.find(r=>r.error);if(er)toast('Erro ao guardar: '+er.error.message)}).finally(()=>{busy--;setTimeout(pull,250)});
}
const erroAuth=m=>/banned|suspend/i.test(m)?'Esta conta foi suspensa. Fala com o suporte.':/already|registered/i.test(m)?'Esse email já está registado.':/invalid login/i.test(m)?'Email ou senha errados.':/password/i.test(m)?'Senha inválida (mín. 8, com letras e números caracteres).':/fetch|network/i.test(m)?'Sem internet.':m;
async function registar(nome,email,senha,tel,role,cod){
  if(!/^\d{9}$/.test(dig(tel)))return toast('Põe um telefone com 9 dígitos (para chamadas).');
  if(!nome||!email)return toast('Preenche o nome e o email.');if(!validaSenha(senha))return toast('A senha precisa de 8 caracteres, com letras e números.');
  const{data,error}=await sb.auth.signUp({email,password:senha});if(error)return toast(erroAuth(error.message));
  if(!data.session){reg=false;render();return toast('Enviámos um email de confirmação. Abre o link e depois entra com o teu email e senha.')}
  const r=await sb.from('profiles').insert({id:data.user.id,nome,role,tel:dig(tel)||null,termos_em:new Date().toISOString()});if(r.error)return toast('Erro: '+r.error.message);
  SESS=data.user.id;SESSEMAIL=data.user.email||'';await pull();if(cod){await sb.rpc('registar_convite',{p_codigo:cod})}entrar(me())}
const urlB64=b=>{const p='='.repeat((4-b.length%4)%4),r=atob((b+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from([...r].map(c=>c.charCodeAt(0)))};
const pushSuportado=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const iosSemApp=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)&&!window.navigator.standalone;
async function ativarPush(silencioso){
  const falha=m=>{if(!silencioso)toast(m);return 0};
  try{
    if(!pushSuportado())return falha(iosSemApp()?'No iPhone, instala o Kamba no ecrã principal (Partilhar → Adicionar ao ecrã principal) e abre-o por lá.':'Este navegador não suporta notificações.');
    if(Notification.permission==='denied')return falha('As notificações estão bloqueadas. Ativa-as nas definições do site (🔒 ao lado do endereço).');
    if(Notification.permission!=='granted'){if(silencioso)return 0;const p=await Notification.requestPermission();if(p!=='granted')return falha('Sem permissão não conseguimos avisar-te.')}
    const rg0=await navigator.serviceWorker.getRegistration();
    if(!rg0){try{await navigator.serviceWorker.register('sw.js')}catch(e){return falha('Falta o ficheiro sw.js no site (tem de estar na mesma pasta do index.html).')}}
    const reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,no)=>setTimeout(()=>no(new Error('sw-timeout')),8000))]);
    let sub=await reg.pushManager.getSubscription();
    if(!sub){const k=await sb.functions.invoke('push',{body:{action:'chave'}});
      if(k.error||!k.data||!k.data.key)return falha('A função "push" não respondeu. No Supabase, publica-a (Edge Functions) com "Verify JWT" desligado.');
      sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlB64(k.data.key)})}
    const j=sub.toJSON();
    const r=await sb.rpc('registar_push',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_ua:navigator.userAgent});
    if(r.error)return falha(/function|schema cache|does not exist|permission denied/i.test(r.error.message)?'Falta correr o SQL de reparo no Supabase (função registar_push).':'Erro ao registar o aparelho: '+r.error.message);
    if(!silencioso){toast('Avisos ativados 🔔');sb.functions.invoke('push',{body:{action:'teste'}});render()}
    return 1;
  }catch(e){const m=String(e&&e.message||e);return falha(/sw-timeout/.test(m)?'O service worker não arrancou. Confirma que o sw.js está no site e recarrega a página.':(e&&e.name==='AbortError')?'O navegador bloqueou o serviço de notificações. No Brave, ativa "Usar serviços Google para mensagens push"; no Chrome, não uses o modo anónimo.':(e&&e.name==='NotAllowedError')?'Permissão negada. Ativa as notificações nas definições do site.':'Não foi possível ativar os avisos: '+m)}}
const syncPush=()=>{if(SESS&&pushSuportado()&&Notification.permission==='granted')ativarPush(true)};
const pushBanner=()=>{
  if(!SESS||V.name!=='home'||!('Notification' in window)||Notification.permission!=='default')return '';
  try{if(sessionStorage.getItem('kx_nopush'))return ''}catch(e){}
  if(iosSemApp())return `<div class="card"><b>🔔 Avisos no telemóvel</b><small>No iPhone, instala primeiro: toca em Partilhar → Adicionar ao ecrã principal. Depois abre o Kamba e ativa os avisos.</small><button class="ghost" data-a="fecharPush">Agora não</button></div>`;
  if(!pushSuportado())return '';
  return `<div class="card"><b>🔔 Ativar avisos</b><small>Recebe pedidos e atualizações das entregas mesmo com o app fechado.</small><div class="row" style="margin-top:8px"><button class="pri sm" data-a="ativarPush">Ativar</button><button class="ghost sm" data-a="fecharPush" style="margin:0">Agora não</button></div></div>`};
async function loginGoogle(){
  try{sessionStorage.setItem('kx_pend',JSON.stringify({loja:LINK(),conv:CONV()}))}catch(e){}
  const{error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname,queryParams:{prompt:'select_account'}}});
  if(error)toast('Não foi possível entrar com o Google: '+error.message)}
async function registarSocial(){
  if(!SESS)return toast('A sessão expirou. Entra outra vez com o Google.');
  const v=id=>(($('#'+id)||{}).value||'').trim();
  const emp=regRole==='empresa';
  const nome=v('nome'),tel=dig(v('tel')),cod=v('cv').toUpperCase();
  if(!($('#termos')&&$('#termos').checked))return toast('Aceita os termos de uso para criar conta.');
  if(nome.split(/\s+/).filter(Boolean).length<2)return toast('Escreve o nome completo (nome e apelido).');
  if(!validaTel(tel))return toast('O telefone tem 9 dígitos e começa por 9.');
  let ncom='',nif='',cat='',prov='',mun='',mor='',hor='';
  if(emp){ncom=v('ncom');nif=dig(v('nif'));cat=v('cat');prov=v('prov');mun=v('mun');mor=v('mor');hor=v('hor');
    if(ncom.length<3)return toast('Escreve o nome comercial da empresa.');
    if(!validaNIF(nif))return toast('O NIF tem de ter 10 dígitos.');
    if(!cat)return toast('Escolhe a categoria.');
    if(!prov)return toast('Escolhe a província.');
    if(mun.length<2)return toast('Escreve o município.');
    if(mor.length<10)return toast('Escreve a morada completa (mínimo 10 caracteres).');
    if(!DOCF)return toast('Anexa a certidão comercial ou o alvará.');
    if(DOCF.size>5*1024*1024)return toast('O documento tem mais de 5 MB.');}
  toast('A criar a conta…');
  let docPath=null;
  if(emp){const ext=((DOCF.name.split('.').pop())||'pdf').toLowerCase().replace(/[^a-z0-9]/g,'')||'pdf';
    docPath=SESS+'/'+Date.now()+'.'+ext;
    const up=await sb.storage.from('documentos').upload(docPath,DOCF,{contentType:DOCF.type||'application/pdf'});
    if(up.error){toast('O documento não foi enviado: '+up.error.message);docPath=null}}
  const row={id:SESS,nome,role:regRole,tel,termos_em:new Date().toISOString()};
  if(emp)Object.assign(row,{nome_comercial:ncom,nif,categoria:cat,provincia:prov,municipio:mun,morada:mor,horario:hor||null,documento_path:docPath});
  const r=await sb.from('profiles').insert(row);
  if(r.error)return toast('Erro ao criar o perfil: '+r.error.message);
  await pull();
  if(cod){await sb.rpc('registar_convite',{p_codigo:cod})}
  DOCF=null;RF={};regRole='cliente';SOCIAL=false;
  const u=me();if(!u)return toast('Não foi possível concluir. Tenta outra vez.');
  entrar(u);PEND={};try{sessionStorage.removeItem('kx_pend')}catch(e){}}
async function logar(email,senha){
  const{data,error}=await sb.auth.signInWithPassword({email,password:senha});if(error)return toast(erroAuth(error.message));
  SESS=data.user.id;SESSEMAIL=data.user.email||'';await pull();const u=me();if(!u){SOCIAL=true;const md=(data.user&&data.user.user_metadata)||{};RF={nome:md.nome||'',tel:md.tel||'',email:SESSEMAIL};if(md.role==='empresa')regRole='empresa';toast('Completa a tua conta para continuar.');return render()}entrar(u)}
async function sair(){try{const rg=await navigator.serviceWorker.getRegistration();const sb2=rg&&await rg.pushManager.getSubscription();if(sb2)await sb.rpc('remover_push',{p_endpoint:sb2.endpoint})}catch(e){}await sb.auth.signOut();SESS=null;SOCIAL=false;RF={};PEND={};try{sessionStorage.removeItem('kx_pend')}catch(e){}seenO=null;seenM=0;V={name:'home'};await pull();render()}
async function novoMoto(nome,email,senha,tel,empId,veiculo){
  if(!/^\d{9}$/.test(dig(tel)))return toast('Põe o telefone do motoboy (9 dígitos).');
  if(!nome||!email)return toast('Preenche o nome e o email.');if(!validaSenha(senha))return toast('A senha precisa de 8 caracteres, com letras e números.');
  const c2=supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
  const{data,error}=await c2.auth.signUp({email,password:senha});if(error)return toast(erroAuth(error.message));
  const r=await c2.from('profiles').insert({id:data.user.id,nome,role:'motoboy',tel:dig(tel)||null,emp_id:empId,veiculo:veiculo||'moto'});if(r.error)return toast('Erro: '+r.error.message);
  toast('Motoboy criado.');await pull();render()}
const ord=id=>D.orders.find(o=>o.id===id);
const E=id=>D.users.find(u=>u.id===id)||{};
const LINK=()=>{const m=location.hash.match(/loja=([a-f0-9-]+)/);return m?m[1]:((PEND.loja&&/^[a-f0-9-]+$/.test(PEND.loja))?PEND.loja:null)};
const lojaLink=id=>location.href.split('#')[0]+'#loja='+id;
function entrar(u){syncPush();const l=LINK();
  if(l&&u.role==='cliente'&&E(l).role==='empresa'){cart=[];cartEmp=l;V={name:'loja',id:l}}else V={name:'home'};return render()}
const nomeDe=id=>(D.users.find(u=>u.id===id)||{}).nome||'';
const sigf=()=>JSON.stringify([D.orders,D.products,D.users,D.sub,D.pags,D.revs,D.convites,(D.logs||[]).length,(D.avisos||[]).length,(D.avLidos||[]).length,(D.reclam||[]).length,(D.anuncios||[]).length,PROMO.ate>Date.now()?1:0]);
function amigavel(m){m=String(m);if(/schema cache|could not find the .* (column|table|function)|column .* does not exist|relation .* does not exist/i.test(m))return ((typeof me==='function'&&me()||{}).role==='admin')?'A base de dados está desatualizada. Corre o SQL de reparo (Mais › Diagnóstico mostra o que falta).':'Serviço temporariamente indisponível. Tenta daqui a pouco.';return /row-level security|permission denied|not authorized/i.test(m)?'Não tens permissão para fazer isto.':/jwt|token.*expired|not authenticated/i.test(m)?'A sessão expirou. Entra outra vez.':/failed to fetch|networkerror|load failed/i.test(m)?'Sem ligação à internet. Tenta outra vez.':m}
function toast(t){t=amigavel(t);const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(e._t);e._t=setTimeout(()=>e.style.display='none',3500)}

/* ---------- Vistas ---------- */
const WA_NUM='244930329742';  // WhatsApp que recebe os comprovativos
const PLANOS=[
 {k:'basico',n:'Básico',t:'1 mês',p:5000,vip:'selo ⭐ Parceira + 5 pts de nível por entrega',vp:'Uma entrega a mais por semana já paga o plano.',f:['Loja e catálogo de produtos','Pedidos com local no mapa','Motoboy em tempo real','Link da loja para o WhatsApp','Histórico completo de pedidos','Conversa direta com os clientes']},
 {k:'pro',n:'Pro',t:'6 meses',p:29000,vip:'🔥 Destaque no topo da lista + 8 pts de nível por entrega',m:Math.round(29000/6),tag:'Mais escolhido',vp:'Aparecer em primeiro lugar traz mais pedidos todos os dias.',f:['Tudo do Básico','Vários motoboys na equipa','Resumo do dia e faturação','Avaliações dos clientes','Taxa de entrega por distância (mais justa)','Preço por mês mais baixo que o Básico']},
 {k:'premium',n:'Premium',t:'1 ano',p:52000,vip:'👑 Verificada + 10 pts de nível por entrega + suporte prioritário (resposta em até 2 h)',m:Math.round(52000/12),tag:'Melhor valor',vp:'O preço mais baixo por mês, sem surpresas durante 1 ano inteiro.',f:['Tudo do Pro','Selo de confiança para os clientes','Suporte com prioridade máxima','Preço fixo e garantido durante 1 ano','O mais barato por mês de todos os planos']}];
const trialHtml=u=>{const d=Math.ceil(14-(Date.now()-(u.criado||Date.now()))/864e5);
  return d>0?`<div class="trial">🎁 Teste grátis: faltam <b>${d} ${d===1?'dia':'dias'}</b>. Vê os planos no separador Planos.</div>`:`<div class="trial">Estás no Starter grátis: até 20 produtos e 1 motoboy. Vê mais no separador <b>Planos</b>.</div>`};
const PAGAR_INFO='Multicaixa Express: 930 329 742 · PayPay: 944 311 842 · Unitel Money: 940 150 527';
const dig=t=>String(t||'').replace(/\D/g,'');
const num=t=>{let d=dig(t);if(d.length===9)d='244'+d;return d};
const contacto=id=>{const t=num(E(id).tel);return t?`<div class="row" style="gap:8px;margin:8px 0"><a class="ghost call" href="tel:+${t}">📞 Ligar</a><a class="ghost call wa" target="_blank" rel="noopener noreferrer" href="https://wa.me/${t}">WhatsApp</a></div>`:`<p class="hint">${esc(E(id).nome||'Este utilizador')} ainda não tem telefone registado.</p>`};
const PASSOS=['atribuido','recolhido','em_rota','chegou','entregue'];
const stepper=o=>{const i=PASSOS.indexOf(o.estado);return `<div class="steps">${['Atribuído','Recolhido','A caminho','Chegou','Entregue'].map((n,k)=>`<div class="st ${k<=i?'on':''}"><i></i>${n}</div>`).join('')}</div>`};
const ativa=id=>!(E(id).aprovada===false||E(id).bloqueado);
const dmy=t=>new Date(t).toLocaleDateString('pt-PT');
const statusPlanoAntigo=u=>{const a=(D.sub||{})[u.id];
  if(a&&a.ate>Date.now())return `<div class="trial">✅ Plano <b>${(PLANOS.find(p=>p.k===a.plano)||{n:'Bónus'}).n}</b> ativo até <b>${dmy(a.ate)}</b></div>`;
  const d=Math.ceil(7-(Date.now()-(u.criado||Date.now()))/864e5);
  return d>0?`<div class="trial">🎁 Teste grátis: faltam <b>${d} ${d===1?'dia':'dias'}</b>.</div>`:`<div class="trial lock">🔒 Plano expirado: os clientes já não conseguem fazer pedidos. Escolhe um plano em <b>Planos</b>.</div>`};
const pagCard=p=>{const pl=PLANOS.find(x=>x.k===p.plano)||{},m=METODOS.find(x=>x.k===p.metodo)||{n:'',ic:''};
  return `<div class="card o-novo"><div class="row"><b>Pagamento ${({analise:'em análise',cancelado:'recusado'})[p.estado]||'pendente'}</b><span class="tag ${p.estado==='cancelado'?'recusado':'novo'}">${({analise:'Em análise',cancelado:'Recusado'})[p.estado]||'Aguarda'}</span></div><small>${pl.n} · ${pl.t} · <b>${kz(p.valor)}</b></small><small>${m.ic} ${m.n}</small><p style="margin:8px 0">Referência: <b>${esc(p.ref)}</b></p><small>${DADOS[p.metodo]||''}</small>${p.estado==='cancelado'?`<small>❌ ${esc((p.ia&&p.ia.motivo)||'Pagamento recusado.')}</small><button class="pri" data-a="plano" data-v="${p.plano}" style="margin-top:8px">Tentar novamente</button>`:p.comprovativo?`<small>✅ Comprovativo enviado. ${p.ia?esc(p.ia.motivo||''):'Vamos confirmar em breve.'}</small>`:`<label class="ghost" style="display:block;text-align:center;margin-top:10px">📎 Anexar comprovativo<input type="file" accept="image/*" data-cp="${p.id}" hidden></label>`}</div>`};
let SEARCH='',RV={emp:0,moto:0,plat:0},RECOV=false;
const NV={sem:0,bonus:1,basico:1,pro:2,premium:3};
const nivel=id=>{const a=(D.sub||{})[id];return a&&a.ate>Date.now()?a.plano:'sem'};
const badge=id=>({premium:'<span class="tag vip">👑 Verificada</span>',pro:'<span class="tag vip2">🔥 Destaque</span>',basico:'<span class="tag">⭐ Parceira</span>'})[nivel(id)]||'';
const nota=id=>{const rs=(D.revs||[]).filter(r=>r.alvo===id&&r.tipo==='empresa');return rs.length?` · ★${(rs.reduce((t,r)=>t+r.nota,0)/rs.length).toFixed(1)} (${rs.length})`:''};
const stM=m=>D.orders.some(o=>o.motoId===m.id&&ATIVOS.includes(o.estado))?'entrega':(m.status==='disponivel'?'disponivel':'indisponivel');
const lblM=m=>({entrega:'🛵 Em entrega',disponivel:'🟢 Disponível',indisponivel:'⚪ Indisponível'})[stM(m)];
const chip=m=>`<span class="tag st-${stM(m)}">${lblM(m)}</span>`;
const pinfo=p=>`<div class="prod">${p.img?`<img class="pimg" src="${esc(p.img)}" loading="lazy" alt="">`:''}<div><b>${esc(p.nome)}</b><small>${esc(p.descr||'')}</small><small><b>${kz(p.preco)}</b></small></div></div>`;
const stars=(k,t)=>`<div class="card"><b>${t}</b><div class="stars">${[1,2,3,4,5].map(n=>`<button data-a="star" data-k="${k}" data-v="${n}" class="${RV[k]>=n?'on':''}">★</button>`).join('')}</div></div>`;
const typing=()=>(document.activeElement&&document.activeElement.matches('input,select'))||($('#pf')&&$('#pf').files.length);
let CATF='',PCATF='';
function destaques(){const ps=[];D.users.filter(e=>e.role==='empresa'&&ativa(e.id)).forEach(e=>{D.products.filter(p=>p.empId===e.id&&p.img&&p.stock!==0).forEach(p=>ps.push({...p,emp:e}))});
  if(!ps.length)return'';const marcados=ps.filter(p=>p.destaque),resto=ps.filter(p=>!p.destaque).sort(()=>Math.random()-.5);
  const esc2=[...marcados,...resto].slice(0,8);
  return `<h3 class="sec">Produtos em destaque</h3><div class="parc" style="padding-bottom:6px">${esc2.map(p=>`<div class="pr" data-a="go" data-v="loja" data-id="${p.emp.id}" style="min-width:108px"><img class="pimg" style="width:72px;height:72px" src="${esc(p.img)}" loading="lazy" alt=""><small style="font-weight:700">${esc(p.nome)}</small><small>${kz(p.preco)}</small></div>`).join('')}</div>`}
function catChips(){const cats=[...new Set(D.users.filter(e=>e.role==='empresa'&&ativa(e.id)&&e.categoria).map(e=>e.categoria))];
  if(!cats.length)return'';return `<div class="parc" style="padding:2px 2px 10px">${['Todas',...cats].map(c=>`<button class="pill ${((c==='Todas'&&!CATF)||CATF===c)?'on':''}" data-a="catPick" data-v="${c==='Todas'?'':esc(c)}">${esc(c)}</button>`).join('')}</div>`}
function listaEmp(){const u=me()||{},q=(SEARCH||'').toLowerCase();
  const ped=id=>D.orders.filter(o=>o.empId===id&&o.cliId===u.id).length;
  const es=D.users.filter(x=>x.role==='empresa'&&ativa(x.id)&&x.nome.toLowerCase().includes(q)&&(!CATF||x.categoria===CATF)).sort((a,b)=>((NV[nivel(b.id)]||0)-(NV[nivel(a.id)]||0))||(ped(b.id)-ped(a.id)));
  const card=e=>`<div class="gcard" data-a="go" data-v="loja" data-id="${e.id}">${e.foto?`<img class="gimg" src="${esc(e.foto)}" loading="lazy" alt="">`:`<div class="gimg ph" style="background:linear-gradient(135deg,#FFD02E,#FF9F1C)">${esc((e.nome.trim()[0]||'?').toUpperCase())}</div>`}<div class="gbody"><b>${esc(e.nome)}</b><span class="gsub">${D.products.filter(p=>p.empId===e.id).length} produtos${nota(e.id)}</span>${badge(e.id)}${ped(e.id)>=3?' <span class="tag fav">❤ Favorita</span>':''}</div></div>`;
  return es.length?`<div class="grid2">${es.map(card).join('')}</div>`:'<p class="empty">Nenhuma empresa encontrada.</p>'}
const capa=()=>`<div class="capa"><svg viewBox="0 0 400 200"><defs><pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#ffffff1c"/></pattern></defs><rect width="400" height="200" fill="url(#g)"/><path d="M20 175 C110 175 90 50 200 80 S320 135 380 28" fill="none" stroke="#35E08C" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 12" class="dash"/><circle cx="380" cy="28" r="8" fill="#fff"/><circle cx="380" cy="28" r="8" fill="none" stroke="#fff" class="pulse"/><text font-size="30" text-anchor="middle" dy="10">🛵<animateMotion dur="6s" repeatCount="indefinite" path="M20 175 C110 175 90 50 200 80 S320 135 380 28"/></text></svg><div class="chip c1">📍 Mapa em tempo real</div><div class="chip c2">📦 Catálogos</div><div class="chip c3">⚡ Entrega rápida</div><div class="ct">${logo(58)}<div><span class="wm big">Kamba<b>Express</b></span><p>Entregas no ponto exato, com o motoboy a chegar em tempo real.</p></div></div></div>`;
const recView=()=>`<div class="auth">${capa()}<div class="card"><b>Define a nova senha</b><input id="ns" type="password" placeholder="Nova senha (mín. 8, com letras e números)"><button class="pri" data-a="novaSenha">Guardar senha</button></div></div>`;
function confetti(){for(let i=0;i<28;i++){const e=document.createElement('i');e.className='cf';e.style.cssText=`left:${Math.random()*100}vw;background:${['#FFD02E','#2457F5','#12A150','#F25C54'][i%4]};animation-delay:${Math.random()*.4}s`;document.body.appendChild(e);setTimeout(()=>e.remove(),2300)}}
async function subirComp(file){try{
  const b=await createImageBitmap(file),r=Math.min(1,1280/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*r);c.height=Math.round(b.height*r);c.getContext('2d').drawImage(b,0,0,c.width,c.height);
  const blob=await new Promise(res=>c.toBlob(res,'image/jpeg',.85)),path=SESS+'/'+Date.now()+'.jpg';
  const x=await sb.storage.from('comprovativos').upload(path,blob,{contentType:'image/jpeg'});
  if(x.error){toast('Erro ao enviar o comprovativo: '+x.error.message);return null}
  return path}catch(e){toast('Não consegui usar esse ficheiro.');return null}}
async function subir(file){try{
  const b=await createImageBitmap(file),r=Math.min(1,640/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*r);c.height=Math.round(b.height*r);c.getContext('2d').drawImage(b,0,0,c.width,c.height);
  const blob=await new Promise(res=>c.toBlob(res,'image/jpeg',.8)),path=SESS+'/'+Date.now()+'.jpg';
  const x=await sb.storage.from('media').upload(path,blob,{contentType:'image/jpeg'});
  if(x.error){toast('Erro ao enviar a foto: '+x.error.message);return null}
  return sb.storage.from('media').getPublicUrl(path).data.publicUrl}catch(e){toast('Não consegui usar essa foto.');return null}}
async function addProd(){const u=me(),n=$('#pn').value.trim(),p=Math.round(Number($('#pp').value)),d=($('#pd')||{}).value||'',f=$('#pf')&&$('#pf').files[0];
  const cat=($('#pcat')||{}).value||'',stv=($('#pst')||{}).value||'',dest=!!($('#pdest')||{}).checked;
  if(!n||!(p>0))return toast('Põe o nome e um preço válido.');
  const stock=stv.trim()===''?null:Math.max(0,Math.round(Number(stv)));
  let img=null;if(f){toast('A enviar a foto…');img=await subir(f);if(!img)return}
  D.products.push({id:uid(),empId:u.id,nome:n,preco:p,img,descr:d.trim()||null,categoria:cat.trim()||null,stock,destaque:dest});save();toast('Produto guardado.');render()}
let SESSEMAIL='',AC=null,seenO=null,seenM=0;
const CONV=()=>{const m=location.hash.match(/convite=([A-Za-z0-9]+)/);return m?m[1].toUpperCase():((PEND.conv&&/^[A-Za-z0-9]+$/.test(PEND.conv))?PEND.conv.toUpperCase():'')};
const meuCod=u=>u.id.slice(0,6).toUpperCase();
const nConv=u=>(D.convites||[]).filter(c=>c.de===u.id).length;
const logo=(z)=>`<svg width="${z||64}" height="${z||64}" viewBox="0 0 64 64"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE27A"/><stop offset="1" stop-color="#FFB200"/></linearGradient></defs><rect width="64" height="64" rx="18" fill="url(#lg)"/><path d="M32 10c-9 0-16 7-16 16 0 12 16 28 16 28s16-16 16-28c0-9-7-16-16-16z" fill="#0F1512"/><circle cx="32" cy="26" r="9" fill="#FFD02E"/><path d="M29 21l8 5-8 5z" fill="#0F1512"/><path d="M6 46h10M3 53h14" stroke="#0F1512" stroke-width="3" stroke-linecap="round" opacity=".55"/></svg>`;
const logoMini=()=>`<div class="lg">${logo(34)}<span class="wm">Kamba<b>Express</b></span></div>`;
const avatar=u=>u.foto?`<img class="avt" src="${esc(u.foto)}" alt="">`:`<span class="avt">${esc(((u.nome||'?').trim()[0]||'?').toUpperCase())}</span>`;
const perfilHtml0=u=>`<div class="card pf"><label class="avbig">${avatar(u)}<span class="cam">📷</span><input id="fp" type="file" accept="image/*" hidden></label><h2 style="margin:10px 0 0">${esc(u.nome)}</h2><small>${({empresa:'Empresa',motoboy:'Motoboy',admin:'Administrador'})[u.role]||'Cliente'} · ${esc(SESSEMAIL)}</small><small>⭐ ${u.pontos||0} pontos de recompensa</small>${badge(u.id)?`<div>${badge(u.id)}</div>`:''}${cardNivel(u)}</div>
<button class="pri" data-a="opcoes">⚙️ Definições</button>`;
function mapaEmp(){const pts=[];D.users.filter(e=>e.role==='empresa'&&e.lat!=null&&ativa(e.id)).forEach(e=>{
  L.marker([e.lat,e.lng],{icon:ico('🏪',(NV[nivel(e.id)]||0)>=2?'#FFD02E':'#0F1512')}).addTo(map).bindPopup(`<b>${esc(e.nome)}</b> ${badge(e.id)}<br><small>${nota(e.id)}</small><br><button class="pri sm" data-a="go" data-v="loja" data-id="${e.id}" style="margin-top:6px">Ver loja</button>`);pts.push([e.lat,e.lng])});
  if(pts.length)map.fitBounds(pts,{padding:[40,40],maxZoom:15});
  if(navigator.geolocation)navigator.geolocation.getCurrentPosition(p=>{if(!map)return;L.marker([p.coords.latitude,p.coords.longitude],{icon:ico('📍','#2457F5')}).addTo(map).bindPopup('Tu estás aqui');if(!pts.length)map.setView([p.coords.latitude,p.coords.longitude],14)})}
async function upFoto(f){toast('A enviar a foto…');const url=await subir(f);if(!url)return;const u=me();u.foto=url;save();toast('Foto atualizada ✅');render()}
function beep(){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const t=AC.currentTime;
  [[880,0],[1175,.2],[880,.4],[1175,.6]].forEach(([f,d])=>{const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=f;o.connect(g);g.connect(AC.destination);
    g.gain.setValueAtTime(.0001,t+d);g.gain.exponentialRampToValueAtTime(.6,t+d+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d+.17);o.start(t+d);o.stop(t+d+.18)})}catch(e){}}
function avisar(t,x){beep();try{navigator.vibrate&&navigator.vibrate([250,120,250])}catch(e){}toast(t+' '+x);try{if(window.Notification&&Notification.permission==='granted')new Notification(t,{body:x})}catch(e){}}
function notifs(){const u=me();if(!u)return;const cur={};D.orders.forEach(o=>cur[o.id]=o.estado+'|'+(o.motoId||''));
  const nm=D.orders.reduce((n,o)=>n+o.chat.filter(m=>m.de!==u.role).length,0);
  if(seenO){D.orders.forEach(o=>{const w=seenO[o.id];
    if(!w){if(u.role==='empresa'&&o.empId===u.id)avisar('🛎️ Novo pedido!',nomeDe(o.cliId)+' · '+kz(o.total));return}
    if(w===cur[o.id])return;const[we,wm]=w.split('|');
    if(u.role==='motoboy'&&o.motoId===u.id&&wm!==u.id)avisar('🛵 Nova entrega!','Abre o separador Entregas.');
    else if(u.role==='cliente'&&o.cliId===u.id&&we!==o.estado)avisar('📦 Pedido: '+ES[o.estado].toLowerCase(),nomeDe(o.empId));
    else if(u.role==='empresa'&&o.empId===u.id&&we!==o.estado&&['cancelado','entregue'].includes(o.estado))avisar('Pedido '+ES[o.estado].toLowerCase(),nomeDe(o.cliId))});
    if(nm>seenM)avisar('💬 Nova mensagem','Abre a conversa do pedido.')}
  seenO=cur;seenM=nm}
const SUPORTE='940150527';
const SUPORTE_MAIL='kamba.express.fast@gmail.com';
const NIVEIS=['basico','pro','premium'];
const GRACE=3*864e5;
const statusPlano=u=>{const a=(D.sub||{})[u.id],agora=Date.now(),R=' <button class="pri sm" data-a="go" data-v="planos" style="margin-left:6px">';
  if(a&&a.ate>agora){const dias=Math.ceil((a.ate-agora)/864e5),pl=(PLANOS.find(p=>p.k===a.plano)||{n:'Bónus'}).n;
    if(dias<=7)return `<div class="trial warn">⏳ Plano ${pl}: faltam <b>${dias} ${dias===1?'dia':'dias'}</b> (até ${dmy(a.ate)}).${R}Renovar</button></div>`;
    return `<div class="trial">✅ Plano <b>${pl}</b> ativo até <b>${dmy(a.ate)}</b></div>`}
  if(a&&a.ate+GRACE>agora){const dias=Math.ceil((a.ate+GRACE-agora)/864e5);
    return `<div class="trial warn">⚠️ Plano expirado. Tens <b>${dias} ${dias===1?'dia':'dias'}</b> de tolerância antes de a loja ficar oculta.${R}Renovar</button></div>`}
  const d=Math.ceil(7-(agora-(u.criado||agora))/864e5);
  if(d>0)return `<div class="trial ${d<=2?'warn':''}">🎁 Teste grátis: faltam <b>${d} ${d===1?'dia':'dias'}</b>.${R}Ver planos</button></div>`;
  return `<div class="trial lock">🔒 Loja oculta: o teste e o plano terminaram. Os clientes já não te encontram nem fazem pedidos.${R}Escolher plano</button></div>`};
const termosBody=()=>legalBody();
const termosView=()=>`<div class="auth"><button class="ghost" data-a="go" data-v="home">← Voltar</button>${termosBody()}</div>`;
let regRole='cliente',RF={},DOCF=null;
const PROVINCIAS=['Bengo','Benguela','Bié','Cabinda','Cuando Cubango','Cuanza Norte','Cuanza Sul','Cunene','Huambo','Huíla','Luanda','Lunda Norte','Lunda Sul','Malanje','Moxico','Namibe','Uíge','Zaire'];
const CATEGORIAS=['Restaurante / comida','Eletrodomésticos','Farmácia','Supermercado','Moda e bijuteria','Eletrónica','Casa e construção','Outros'];
const NIVEIS_APP=[{n:1,min:0,nome:'Bronze',ben:'Conta inicial'},{n:2,min:100,nome:'Prata',ben:'Selo Prata no perfil'},{n:3,min:300,nome:'Ouro',ben:'Selo Ouro e prioridade no suporte'},{n:4,min:700,nome:'Platina',ben:'Selo Platina e acesso antecipado a novidades'},{n:5,min:1500,nome:'Diamante',ben:'Selo Diamante e prioridade máxima'}];
const nivelInfo=pts=>{const p=Number(pts)||0;let cur=NIVEIS_APP[0],idx=0;NIVEIS_APP.forEach((x,k)=>{if(p>=x.min){cur=x;idx=k}});const nx=NIVEIS_APP[idx+1];const pct=nx?Math.round((p-cur.min)*100/(nx.min-cur.min)):100;return {...cur,pts:p,prox:nx,pct}};
const cardNivel=u=>{const L=nivelInfo(u.pontos);return `<div class="card nivel"><div class="row"><b>Nível ${L.n} · ${L.nome}</b><span class="tag">${L.pts} pts</span></div><div class="bar"><i style="width:${L.pct}%"></i></div><small>${L.prox?`Faltam ${L.prox.min-L.pts} pontos para ${L.prox.nome} (nível ${L.prox.n}).`:'Nível máximo alcançado 🏆'}</small><small><b>Benefício:</b> ${L.ben}</small></div>`};
const validaEmail=e=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const validaSenha=p=>p.length>=8&&/[A-Za-z]/.test(p)&&/\d/.test(p);
const validaTel=t=>/^9\d{8}$/.test(dig(t));
const validaNIF=t=>/^\d{10}$/.test(dig(t));
const colherRF=()=>{const g=i=>($('#'+i)||{}).value||'';return {nome:g('nome'),tel:g('tel'),email:g('email'),ncom:g('ncom'),nif:g('nif'),cat:g('cat'),prov:g('prov'),mun:g('mun'),mor:g('mor'),hor:g('hor')}};
const regHtml=(soc)=>{const emp=regRole==='empresa',p=RF||{};
 return `<div class="seg"><button class="${emp?'':'on'}" data-a="rolePick" data-v="cliente">Sou cliente</button><button class="${emp?'on':''}" data-a="rolePick" data-v="empresa">Sou empresa</button></div>
<input id="nome" placeholder="${emp?'Nome do responsável':'Nome completo (nome e apelido)'}" value="${esc(p.nome||'')}">
${emp?`<input id="ncom" placeholder="Nome comercial da empresa" value="${esc(p.ncom||'')}"><input id="nif" inputmode="numeric" maxlength="10" placeholder="NIF (10 dígitos)" value="${esc(p.nif||'')}"><select id="cat"><option value="">Categoria da empresa</option>${CATEGORIAS.map(c=>`<option ${p.cat===c?'selected':''}>${c}</option>`).join('')}</select><select id="prov"><option value="">Província</option>${PROVINCIAS.map(c=>`<option ${p.prov===c?'selected':''}>${c}</option>`).join('')}</select><input id="mun" placeholder="Município" value="${esc(p.mun||'')}"><input id="mor" placeholder="Morada completa (bairro, rua, referência)" value="${esc(p.mor||'')}"><input id="hor" placeholder="Horário de funcionamento (ex: 08:00–20:00)" value="${esc(p.hor||'')}">`:''}
<input id="tel" type="tel" inputmode="numeric" placeholder="Telefone (9 dígitos, começa por 9)" value="${esc(p.tel||'')}">
${soc?'':`<input id="email" type="email" placeholder="Email" value="${esc(p.email||'')}">
<input id="senha" type="password" placeholder="Senha (mín. 8, com letras e números)">
`}${emp?`<label class="ghost" style="display:block;text-align:center;margin:4px 0 2px">📎 Anexar certidão comercial ou alvará<input id="doc" type="file" accept="image/*,application/pdf" hidden></label><small id="docnm" style="display:block;text-align:center;margin-bottom:10px">${DOCF?'📎 '+esc(DOCF.name):'PDF ou foto, até 5 MB'}</small>`:''}
<input id="cv" placeholder="Código de convite (opcional)" value="${CONV()}">
<label class="row" style="gap:8px;justify-content:flex-start;margin:2px 0 10px;font-size:14px"><input id="termos" type="checkbox" style="width:auto;margin:0"> <span>Tenho 18 anos ou mais e aceito os <b data-a="legal" data-v="termos" style="text-decoration:underline">Termos de Uso</b> e a <b data-a="legal" data-v="privacidade" style="text-decoration:underline">Política de Privacidade</b>, incluindo o tratamento dos meus dados pessoais.</span></label>
<button class="pri" data-a="${soc?'registerSocial':'register'}">${soc?'Concluir':'Criar'} conta ${emp?'de empresa':'de cliente'}</button>`};
const resgateHtml=()=>`<div class="card"><b>Tens um cupão?</b><small>Cupão de plano grátis ou de sorteio. Põe o código abaixo.</small><div class="row" style="margin-top:8px"><input id="rg" placeholder="Código" style="margin:0"><button class="pri sm" data-a="resgatar">Usar</button></div></div>`;
const cuponsAdmin=()=>{const cs=(D.cupoes||[]),uso=(D.cupUso||[]);
 const linhas=cs.slice().reverse().map(c=>{const n=uso.filter(x=>x.codigo===c.codigo).length;
  const tipo={desconto:'Desconto '+c.percent+'%',plano_gratis:'Plano grátis '+(c.dias||0)+' dias',sorteio:'Sorteio · '+(c.dias||0)+' dias'}[c.tipo]||c.tipo;
  const venc=c.vencedor?`<small>🏆 Vencedor: <b>${esc(nomeDe(c.vencedor))}</b></small>`:'';
  const btn=c.tipo==='sorteio'&&!c.vencedor?`<button class="pri sun" data-a="sortear" data-id="${esc(c.codigo)}" style="margin-top:8px">🎲 Sortear entre ${n} empresa(s)</button>`:'';
  return `<div class="card"><div class="row"><b style="font-family:monospace;font-size:17px">${esc(c.codigo)}</b><span class="tag ${c.ativo?'entregue':'recusado'}">${c.ativo?'Ativo':'Inativo'}</span></div><small>${tipo}${c.plano?' · '+esc(c.plano):''} · usos ${c.usos}${c.max_usos?'/'+c.max_usos:''}${c.empresa_alvo?' · só para '+esc(nomeDe(c.empresa_alvo)):''}${c.ate?' · até '+dmy(Date.parse(c.ate)):''}</small>${c.nome?`<small>${esc(c.nome)}</small>`:''}${venc}${btn}</div>`}).join('');
 const emps=D.users.filter(x=>x.role==='empresa');
 return `<h2>Cupões</h2><div class="card"><b>Criar cupão</b>
  <div class="row" style="gap:8px"><input id="cc" placeholder="Código (ex: SORTEIO01)" style="margin:0"><button class="ghost sm" style="width:auto;margin:0" data-a="gerarCod">Gerar</button></div>
  <select id="ct"><option value="desconto">Desconto em %</option><option value="plano_gratis">Plano grátis (sem pagar)</option><option value="sorteio">Sorteio (empresas participam)</option></select>
  <input id="cpc" type="number" inputmode="numeric" placeholder="Percentagem (só desconto, 1 a 100)">
  <select id="cpl"><option value="basico">Básico</option><option value="pro">Pro</option><option value="premium">Premium</option></select>
  <input id="cdi" type="number" inputmode="numeric" placeholder="Dias do plano (plano grátis e sorteio)">
  <input id="cmx" type="number" inputmode="numeric" placeholder="Máximo de usos (vazio = ilimitado)">
  <input id="cat2" type="date" title="Válido até (vazio = sem data)">
  <select id="cal"><option value="">Para todas as empresas</option>${emps.map(e=>`<option value="${e.id}" ${PRESET_EMP===e.id?'selected':''}>${esc(e.nome)}</option>`).join('')}</select>
  <input id="cnm" placeholder="Nota interna (ex: Sorteio de Dezembro)">
  <button class="pri sun" data-a="criarCupao">Criar cupão</button></div>
 <h3 class="sec">Cupões criados</h3>${linhas||'<p class="empty">Ainda não criaste cupões.</p>'}`};
let PRESET_EMP='';
const empresasTodas=()=>{const es=D.users.filter(x=>x.role==='empresa').slice().sort((a,b)=>(a.aprovada===false)-(b.aprovada===false));
 const linha=e=>{const est=e.aprovada===false?(e.motivo?'recusada':'pendente'):'aprovada';
  const tagc={aprovada:'entregue',pendente:'novo',recusada:'recusado'}[est];
  const planoAtual=(D.sub||{})[e.id];
  return `<div class="card"><div class="row"><b>${esc(e.nomeCom||e.nome)}</b><span class="tag ${tagc}">${{aprovada:'Aprovada',pendente:'Pendente',recusada:'Recusada'}[est]}</span></div>
  <small>NIF ${esc(e.nif||'-')} · ${esc(e.categoria||'-')} · ${esc(e.provincia||'-')}, ${esc(e.municipio||'-')}</small>
  <small>Responsável: ${esc(e.nome)} · ${esc(e.tel||'-')}</small>
  <small>Plano: ${planoAtual&&planoAtual.ate>Date.now()?(PLANOS.find(p=>p.k===planoAtual.plano)||{n:'Bónus'}).n+' até '+dmy(planoAtual.ate):'sem plano ativo'} · ${D.products.filter(p=>p.empId===e.id).length} produtos · nível ${nivelInfo(e.pontos).n}</small>
  ${e.motivo?`<small><b>Motivo da recusa:</b> ${esc(e.motivo)}</small>`:''}
  <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap">
  ${e.docPath?`<button class="ghost sm" style="width:auto;margin:0" data-a="verDoc" data-path="${esc(e.docPath)}">📄 Documento</button>`:'<small>Sem documento</small>'}
  ${est!=='aprovada'?`<button class="pri sun sm" style="width:auto" data-a="aprovarEmp" data-id="${e.id}">Aprovar</button><button class="dan" data-a="recusarEmp" data-id="${e.id}">Recusar</button>`:`<button class="dan" data-a="recusarEmp" data-id="${e.id}">Suspender</button>`}
  <button class="ghost sm" style="width:auto;margin:0" data-a="cupaoPara" data-id="${e.id}">🎁 Dar cupão</button>
  </div></div>`};
 return `<h2>Empresas (${es.length})</h2>`+(es.length?es.map(linha).join(''):'<p class="empty">Ainda não há empresas registadas.</p>')};
/* ===== Administração avançada ===== */
const roleN={cliente:'Cliente',empresa:'Empresa',motoboy:'Motoboy',admin:'Admin'};
let CF={q:'',f:'todos'},AV={para:null},PF='curso';
const tabX=(t,r)=>r==='admin'?({contaVer:'contas',planosAdm:'mais',anunciosAdm:'mais',empresas:'mais',cupoes:'mais',avalia:'mais',logs:'mais',reclam:'mais',legalcheck:'mais',diag:'mais',suporteAdm:'mais',suporteVer:'mais'}[t]||t):(r==='empresa'&&t==='resumoEmp')?'home':t;
const NOUSER='<button class="ghost" data-a="go" data-v="contas">← Contas</button><p class="empty">Esta conta já não existe.</p>';
const NIV={info:['ℹ️','Informação'],aviso:['⚠️','Aviso'],grave:['🚨','Grave']};
const dataC=t=>t?new Date(t).toLocaleDateString('pt-PT'):'-';
const contaCard=c=>`<div class="card row" data-a="go" data-v="contaVer" data-id="${c.id}" style="cursor:pointer;gap:12px">${avatar(c)}<div style="flex:1;min-width:0"><b>${esc(c.nomeCom||c.nome)}</b><small>${roleN[c.role]||''} · ${esc(c.tel||'-')}${c.role==='cliente'?' · '+D.orders.filter(o=>o.cliId===c.id).length+' pedidos':''}</small></div>${c.bloqueado?'<span class="tag recusado">Bloqueada</span>':(c.role==='empresa'&&c.aprovada===false)?'<span class="tag novo">Pendente</span>':''}<span>›</span></div>`;
const contasLista=()=>{const q=CF.q.trim().toLowerCase();let us=D.users.filter(x=>x.role!=='admin'&&!x.eliminado);
  if(['cliente','empresa','motoboy'].includes(CF.f))us=us.filter(x=>x.role===CF.f);
  if(CF.f==='bloqueados')us=us.filter(x=>x.bloqueado);
  if(CF.f==='pendentes')us=us.filter(x=>x.role==='empresa'&&x.aprovada===false);
  if(q)us=us.filter(x=>[x.nome,x.nomeCom,x.tel,x.nif].some(v=>String(v||'').toLowerCase().includes(q)));
  us.sort((a,b)=>(b.criado||0)-(a.criado||0));
  return us.length?us.slice(0,80).map(contaCard).join('')+(us.length>80?`<small class="hint">A mostrar 80 de ${us.length}. Usa a pesquisa.</small>`:''):'<p class="empty">Nenhuma conta encontrada.</p>'};
const contasHtml=()=>{const us=D.users.filter(x=>x.role!=='admin'&&!x.eliminado),n=f=>us.filter(f).length;
  const chip=(k,t)=>`<button class="pill ${CF.f===k?'on':''}" data-a="ctFiltro" data-v="${k}">${t}</button>`;
  return `<h2>Contas (${us.length})</h2><div class="af"><input id="cq" type="search" placeholder="Pesquisar por nome, telefone ou NIF" value="${esc(CF.q)}"></div><div class="parc" style="padding:10px 2px 10px">${chip('todos','Todas')}${chip('cliente','Clientes ('+n(x=>x.role==='cliente')+')')}${chip('empresa','Empresas ('+n(x=>x.role==='empresa')+')')}${chip('motoboy','Motoboys ('+n(x=>x.role==='motoboy')+')')}${chip('pendentes','Por aprovar ('+n(x=>x.role==='empresa'&&x.aprovada===false)+')')}${chip('bloqueados','Bloqueadas ('+n(x=>x.bloqueado)+')')}</div><div id="clist">${contasLista()}</div>`};
const contaVer=id=>{const c=E(id);if(!c||!c.id||c.role==='admin')return NOUSER;
  const ped=D.orders.filter(o=>o.cliId===id||o.empId===id||o.motoId===id).slice().sort((a,b)=>(b.criado||0)-(a.criado||0));
  const sub=(D.sub||{})[id],pl=sub?(PLANOS.find(p=>p.k===sub.plano)||{n:sub.plano}).n:'';
  return `<button class="ghost" data-a="go" data-v="contas">← Contas</button>
<div class="card"><div class="row" style="gap:12px">${avatar(c)}<div style="flex:1;min-width:0"><b style="font-size:18px">${esc(c.nomeCom||c.nome)}</b><small>${roleN[c.role]||''}${c.role==='empresa'?(c.aprovada===false?' · por aprovar':' · aprovada'):''}</small></div>${c.bloqueado?'<span class="tag recusado">Bloqueada</span>':'<span class="tag entregue">Ativa</span>'}</div>
<small>📞 ${esc(c.tel||'-')}${c.role==='empresa'?' · NIF '+esc(c.nif||'-'):''}</small>
${c.role==='empresa'?`<small>${esc([c.categoria,c.provincia,c.municipio,c.morada].filter(Boolean).join(' · '))}</small><small>Plano: ${sub?esc(pl)+' até '+dataC(sub.ate):'sem plano pago'}</small>`:''}
${c.role==='motoboy'&&c.empId?`<small>Equipa de: ${esc(E(c.empId).nomeCom||nomeDe(c.empId))}</small>`:''}
<small>Nível ${nivelInfo(c.pontos).n} · ${c.pontos||0} pts · ${ped.length} pedidos · conta criada em ${dataC(c.criado)}</small></div>
${c.bloqueado?`<div class="card" style="background:#FDECEA"><b>Motivo do bloqueio</b><small>${esc(c.bloqMotivo||'—')}</small></div>`:''}
${c.role==='empresa'&&c.aprovada===false?`<div class="card"><b>Aprovação pendente</b><div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap">${c.docPath?`<button class="ghost sm" style="width:auto;margin:0" data-a="verDoc" data-path="${esc(c.docPath)}">📄 Ver documento</button>`:''}<button class="pri sun sm" style="width:auto" data-a="aprovarEmp" data-id="${c.id}">Aprovar</button><button class="dan" data-a="recusarEmp" data-id="${c.id}">Recusar</button></div></div>`:''}
<div class="card"><b>Ações</b>
<button class="ghost" data-a="admAviso" data-id="${id}">⚠️ Enviar aviso</button>
${c.bloqueado?`<button class="ghost" data-a="admDesbloq" data-id="${id}">✅ Desbloquear conta</button>`:`<button class="ghost" data-a="admBloq" data-id="${id}">🚫 Bloquear conta</button>`}
${c.role==='empresa'?`<button class="ghost" data-a="admDias" data-id="${id}">🎁 Dar dias de plano</button>`:''}
<button class="ghost" data-a="admPts" data-id="${id}">⭐ Ajustar pontos</button>
<button class="ghost" data-a="go" data-v="suporteVer" data-id="${id}">💬 Ver conversa de suporte</button>
<button class="dan" data-a="admDel" data-id="${id}" style="width:100%;margin-top:10px">🗑️ Excluir conta</button></div>
<div class="card"><b>Últimos pedidos</b>${ped.length?ped.slice(0,5).map(o=>`<div class="rline"></div><small>#${esc(o.id.slice(0,6).toUpperCase())} · ${esc(ES[o.estado]||o.estado)} · ${kz(o.total)} · ${dataC(o.criado)}</small>`).join(''):'<small>Ainda sem pedidos.</small>'}</div>`};
const pedidosAdm=()=>{const fin=['entregue','falhou','recusado','cancelado'];let os=D.orders.slice().sort((a,b)=>(b.criado||0)-(a.criado||0));
  if(PF==='curso')os=os.filter(o=>!fin.includes(o.estado));else if(PF==='entregue')os=os.filter(o=>o.estado==='entregue');else if(PF==='cancel')os=os.filter(o=>['cancelado','recusado','falhou'].includes(o.estado));
  const chip=(k,t)=>`<button class="pill ${PF===k?'on':''}" data-a="pedFiltro" data-v="${k}">${t}</button>`;
  return `<h2>Pedidos</h2><div class="parc" style="padding:2px 2px 10px">${chip('curso','Em curso')}${chip('entregue','Entregues')}${chip('cancel','Cancelados')}${chip('todos','Todos')}</div>`+(os.length?os.slice(0,60).map(o=>`<div class="card"><div class="row"><b>#${esc(o.id.slice(0,6).toUpperCase())}</b><span class="tag ${o.estado==='entregue'?'entregue':['cancelado','recusado','falhou'].includes(o.estado)?'recusado':'novo'}">${esc(ES[o.estado]||o.estado)}</span></div><small>${esc(nomeDe(o.cliId))} → ${esc(E(o.empId).nomeCom||nomeDe(o.empId))}${o.motoId?' · 🛵 '+esc(nomeDe(o.motoId)):''}</small><small>${kz(o.total)} · ${new Date(o.criado||0).toLocaleString('pt-PT')}</small>${fin.includes(o.estado)?'':`<button class="dan" data-a="admCancelPed" data-id="${o.id}" style="margin-top:8px">Cancelar pedido</button>`}</div>`).join(''):'<p class="empty">Sem pedidos neste filtro.</p>')};
const avisosHtml=()=>{const alvo=AV.para?E(AV.para):null,hist=(D.avisos||[]).slice(0,20);
  return `<h2>Avisos ⚠️</h2><div class="card af"><b>Novo aviso</b><small>${alvo?'Para: <b>'+esc(alvo.nomeCom||alvo.nome)+'</b> · <a data-a="avLimpar" style="color:var(--route);cursor:pointer">mudar</a>':'Aparece no ecrã de quem recebe e chega também como notificação.'}</small>
${alvo?'':`<select id="avDest"><option value="todos">Todos os utilizadores</option><option value="cliente">Todos os clientes</option><option value="empresa">Todas as empresas</option><option value="motoboy">Todos os motoboys</option></select>`}
<select id="avNiv"><option value="info">ℹ️ Informação</option><option value="aviso" selected>⚠️ Aviso</option><option value="grave">🚨 Grave</option></select>
<input id="avT" maxlength="80" placeholder="Título (ex.: Manutenção hoje às 22h)">
<textarea id="avX" maxlength="600" rows="4" placeholder="Mensagem"></textarea>
<label class="chk"><input id="avP" type="checkbox" checked> Enviar também notificação no telemóvel</label>
<button class="pri" data-a="avEnviar">Enviar aviso</button></div>
<h3>Enviados</h3>`+(hist.length?hist.map(a=>{const lidos=(D.avLidos||[]).filter(l=>l.aviso_id===a.id).length,n=NIV[a.nivel]||NIV.aviso;return `<div class="card"><b>${n[0]} ${esc(a.titulo)}</b><small>${esc(a.texto)}</small><small>Para: ${a.para?esc(nomeDe(a.para)||'conta removida'):({todos:'todos',cliente:'clientes',empresa:'empresas',motoboy:'motoboys'})[a.alvo_role||'todos']} · ${new Date(a.created_at).toLocaleString('pt-PT')} · lido por ${lidos}</small></div>`}).join(''):'<p class="empty">Ainda não enviaste avisos.</p>')};
const maisHtml=()=>`<h2>Mais</h2>`+[['empresas','🏪','Empresas','Aprovar, recusar e ver todas'],['cupoes','🎟️','Cupões','Criar e sortear'],['avalia','⭐','Opiniões','O que dizem da plataforma'],['hist','📊','Resumo e gráficos','Receita, pedidos e pontos'],['logs','📜','Registo de ações','O que foi feito na administração'],['suporteAdm','💬','Suporte','Conversas com utilizadores'],['planosAdm','💰','Planos e promoção','Preços, promoção de lançamento e contagem'],['anunciosAdm','📢','Publicidade','Anúncios no ecrã inicial dos clientes'],['reclam','📣','Reclamações','Queixas e pedidos de ajuda ('+((D.reclam||[]).filter(r=>r.estado==='aberta'||r.estado==='em_analise').length)+' em aberto)'],['legalcheck','⚖️','Conformidade legal','O que falta para estar em dia com a lei'],['diag','🩺','Diagnóstico do sistema','Verifica o Supabase, as funções e os ficheiros']].map(x=>`<div class="card row" data-a="go" data-v="${x[0]}" style="cursor:pointer;gap:12px"><span style="font-size:24px">${x[1]}</span><div style="flex:1"><b>${x[2]}</b><small>${x[3]}</small></div><span>›</span></div>`).join('');
const logTxt=l=>{const d=l.detalhes||{},n=esc(nomeDe(l.alvo_id)||d.nome||'');return({bloquear_conta:'Bloqueou a conta de '+n+(d.motivo?': '+esc(d.motivo):''),desbloquear_conta:'Desbloqueou a conta de '+n,eliminar_conta:'Excluiu a conta de '+esc(d.nome||'')+(d.motivo?': '+esc(d.motivo):''),enviar_aviso:'Enviou o aviso “'+esc(d.titulo||'')+'” a '+esc(d.destino||''),dar_dias:'Deu '+(d.dias||0)+' dias de plano a '+n,ajustar_pontos:'Ajustou '+(d.delta>0?'+':'')+(d.delta||0)+' pontos a '+n+(d.motivo?' ('+esc(d.motivo)+')':''),cancelar_pedido:'Cancelou o pedido #'+esc(String(d.pedido||'').slice(0,6).toUpperCase())+(d.motivo?': '+esc(d.motivo):'')})[l.acao]||esc(l.acao)};
const logsHtml=()=>`<button class="ghost" data-a="go" data-v="mais">← Mais</button><h2>Registo de ações</h2>`+((D.logs||[]).length?D.logs.map(l=>`<div class="card"><small>${new Date(l.created_at).toLocaleString('pt-PT')}</small><p style="margin:2px 0">${logTxt(l)}</p></div>`).join(''):'<p class="empty">Ainda sem ações registadas.</p>');
const avisoModal=u=>{if(!u||u.role==='admin')return '';const lidos=new Set((D.avLidos||[]).filter(l=>l.user_id===u.id).map(l=>l.aviso_id));
  const a=(D.avisos||[]).slice().reverse().find(x=>!lidos.has(x.id));if(!a)return '';const n=NIV[a.nivel]||NIV.aviso;
  return `<div class="avmodal"><div class="avbox ${esc(a.nivel)}"><div class="avic">${n[0]}</div><h3>${esc(a.titulo)}</h3><p>${esc(a.texto)}</p><button class="pri" data-a="avLer" data-id="${a.id}">Entendi</button></div></div>`};
const bloqueadoView=u=>`<div class="auth">${capa()}<div class="card authform"><b style="font-size:20px">🚫 Conta suspensa</b><small>${esc(u.bloqMotivo||'A tua conta foi suspensa pela administração.')}</small><small>Se achas que foi engano, fala com o nosso suporte.</small><a class="pri" style="display:block;text-align:center;text-decoration:none" target="_blank" rel="noopener noreferrer" href="https://wa.me/244${SUPORTE}">Falar com o suporte (WhatsApp)</a><button class="ghost" data-a="sairSocial">Sair</button></div></div>`;

const empresasPend=()=>{const pe=D.users.filter(x=>x.role==='empresa'&&x.aprovada===false);
 return `<h2>Empresas por aprovar (${pe.length})</h2>`+(pe.length?pe.map(e=>`<div class="card"><b>${esc(e.nomeCom||e.nome)}</b><small>NIF ${esc(e.nif||'-')} · ${esc(e.categoria||'-')} · ${esc(e.provincia||'-')}, ${esc(e.municipio||'-')}</small><small>${esc(e.morada||'')}${e.horario?' · '+esc(e.horario):''}</small><small>Responsável: ${esc(e.nome)} · ${esc(e.tel||'')}</small><div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap">${e.docPath?`<button class="ghost sm" style="width:auto;margin:0" data-a="verDoc" data-path="${esc(e.docPath)}">📄 Ver documento</button>`:'<small>Sem documento</small>'}<button class="pri sun sm" style="width:auto" data-a="aprovarEmp" data-id="${e.id}">Aprovar</button><button class="dan" data-a="recusarEmp" data-id="${e.id}">Recusar</button></div></div>`).join(''):'<p class="empty">Sem empresas por aprovar.</p>');};
const reciboHtml=o=>{const dt=new Date(o.criado||Date.now());
  return `<button class="ghost no-print" data-a="go" data-v="${me().role==='empresa'?'home':'pedidos'}">Voltar</button>
<div class="card recibo"><div class="rtop">${logo(40)}<div><b class="wm" style="color:var(--ink)">Kamba<span style="color:#B8860B">Express</span></b><small>Recibo de entrega</small></div></div>
<small>Nº ${esc(o.id.slice(0,8).toUpperCase())} · ${dt.toLocaleDateString('pt-PT')} ${dt.toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'})}</small>
<div class="rline"></div>
<div class="row"><small>Empresa</small><b>${esc(nomeDe(o.empId))}</b></div>
<div class="row"><small>Cliente</small><b>${esc(nomeDe(o.cliId))}</b></div>
${o.motoId?`<div class="row"><small>Motoboy</small><b>${esc(nomeDe(o.motoId))}</b></div>`:''}
<div class="rline"></div>
${o.items.map(i=>`<div class="row"><small>${i.q}× ${esc(i.nome)}</small><small>${kz(i.preco*i.q)}</small></div>`).join('')}
<div class="row"><small>Taxa de entrega</small><small>${kz(o.taxa||0)}</small></div>
<div class="rline"></div>
<div class="row" style="font-size:19px"><b>Total</b><b>${kz(o.total)}</b></div>
<small>Pagamento: ${esc(o.pag||'-')}${o.ref?' · Ref: '+esc(o.ref):''}</small>
<div class="rline"></div>
<small style="text-align:center;display:block">Obrigado por usares o Kamba Express 💛</small><small class="hint" style="display:block;text-align:center;margin-top:6px">Documento informativo. Não substitui a fatura fiscal, que é emitida pela loja nos termos da lei.</small>
</div>
<button class="pri sun no-print" data-a="imprimirRecibo">🖨️ Imprimir / Guardar PDF</button>`};
const gBtn=()=>`<button class="gbtn" data-a="google"><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>Continuar com o Google</button><div class="ou"><span>ou com email</span></div>`;
const completarView=()=>`<div class="auth">${capa()}<div class="card authform"><b>Quase lá!</b><small>Entraste com a conta Google${SESSEMAIL?' ('+esc(SESSEMAIL)+')':''}. Completa os dados para continuar.</small>${regHtml(true)}<button class="ghost" data-a="sairSocial">Usar outra conta</button></div><p class="legal"><span data-a="go" data-v="termos">Termos e privacidade</span></p></div>`;
const authView=()=>`<div class="auth">${capa()}${LINK()&&E(LINK()).nome?`<div class="card"><b>${esc(E(LINK()).nome)}</b><small>Entra ou cria a tua conta para fazer o pedido.</small></div>`:''}
<div class="card authform"><div class="seg"><button class="${reg?'':'on'}" data-a="setReg" data-v="0">Entrar</button><button class="${reg?'on':''}" data-a="setReg" data-v="1">Criar conta</button></div>${gBtn()}${reg?regHtml():`<input id="email" type="email" placeholder="Email"><input id="senha" type="password" placeholder="Senha"><button class="pri" data-a="login">Entrar</button>`}${reg?'':'<button class="ghost" data-a="esqueci">Esqueci a minha senha</button>'}</div>
<p class="legal"><span data-a="legal" data-v="termos">Termos de uso</span> · <span data-a="legal" data-v="privacidade">Privacidade</span> · <span data-a="legal" data-v="reclamacoes">Reclamações</span></p>
${landing()}<h3 class="sec">Para empresas</h3>${planosHtml(true)}${contactosHtml(null)}</div>`;
async function registar2(){
  const v=id=>(($('#'+id)||{}).value||'').trim();
  const emp=regRole==='empresa';
  const nome=v('nome'),tel=dig(v('tel')),email=v('email').toLowerCase(),senha=($('#senha')||{}).value||'',cod=v('cv').toUpperCase();
  if(!($('#termos')&&$('#termos').checked))return toast('Aceita os termos de uso para criar conta.');
  if(nome.split(/\s+/).filter(Boolean).length<2)return toast('Escreve o nome completo (nome e apelido).');
  if(!validaTel(tel))return toast('O telefone tem 9 dígitos e começa por 9.');
  if(!validaEmail(email))return toast('Email inválido.');
  if(!validaSenha(senha))return toast('A senha precisa de 8 caracteres, com letras e números.');
  let ncom='',nif='',cat='',prov='',mun='',mor='',hor='';
  if(emp){ncom=v('ncom');nif=dig(v('nif'));cat=v('cat');prov=v('prov');mun=v('mun');mor=v('mor');hor=v('hor');
    if(ncom.length<3)return toast('Escreve o nome comercial da empresa.');
    if(!validaNIF(nif))return toast('O NIF tem de ter 10 dígitos.');
    if(!cat)return toast('Escolhe a categoria.');
    if(!prov)return toast('Escolhe a província.');
    if(mun.length<2)return toast('Escreve o município.');
    if(mor.length<10)return toast('Escreve a morada completa (mínimo 10 caracteres).');
    if(!DOCF)return toast('Anexa a certidão comercial ou o alvará.');
    if(DOCF.size>5*1024*1024)return toast('O documento tem mais de 5 MB.');}
  toast('A criar a conta…');
  const{data,error}=await sb.auth.signUp({email,password:senha,options:{data:{nome,tel,role:regRole}}});
  if(error)return toast(erroAuth(error.message));
  if(!data.session){reg=false;render();return toast('Enviámos um email de confirmação. Abre o link e depois entra com o teu email e senha.')}
  SESS=data.user.id;SESSEMAIL=data.user.email||'';
  let docPath=null;
  if(emp){const ext=((DOCF.name.split('.').pop())||'pdf').toLowerCase().replace(/[^a-z0-9]/g,'')||'pdf';
    docPath=SESS+'/'+Date.now()+'.'+ext;
    const up=await sb.storage.from('documentos').upload(docPath,DOCF,{contentType:DOCF.type||'application/pdf'});
    if(up.error){toast('O documento não foi enviado: '+up.error.message);docPath=null}}
  const row={id:SESS,nome,role:regRole,tel,termos_em:new Date().toISOString()};
  if(emp)Object.assign(row,{nome_comercial:ncom,nif,categoria:cat,provincia:prov,municipio:mun,morada:mor,horario:hor||null,documento_path:docPath});
  const r=await sb.from('profiles').insert(row);
  if(r.error)return toast('Erro ao criar o perfil: '+r.error.message);
  await pull();
  if(cod){await sb.rpc('registar_convite',{p_codigo:cod})}
  DOCF=null;RF={};regRole='cliente';
  const u=me();if(!u)return toast('Conta criada. Entra com o teu email e senha.');
  entrar(u)}
const beneficios=u=>{const a=(D.sub||{})[u.id];
  if(a&&a.ate>Date.now()&&a.plano==='bonus')return '<div class="vipb">🎁 Bónus de convite: 7 dias grátis ativos</div>';
  if(!a||a.ate<=Date.now())return '<div class="card"><small>Sem bónus VIP ativos. Os bónus começam quando o plano é confirmado.</small></div>';
  const k=NIVEIS.indexOf(a.plano);
  return `<div class="card"><b>Os teus bónus VIP (plano ${(PLANOS.find(p=>p.k===a.plano)||{n:''}).n})</b>${PLANOS.filter(p=>NIVEIS.indexOf(p.k)<=k).map(p=>`<div class="vipb">👑 ${p.vip}</div>`).join('')}</div>`};
const MAIL_OP='wilsonwander64@gmail.com';
let PAY={metodo:null,cupao:null,pct:0};
const METODOS=[{k:'express',n:'Multicaixa Express',ic:'📱',c:'#FF8A00'},{k:'transferencia',n:'Transferência bancária',ic:'🏦',c:'#6B7A83'},{k:'paypay',n:'PayPay',ic:'💜',c:'#6D4AFF'},{k:'unitel',n:'Unitel Money',ic:'💛',c:'#F5A800'}];
const DADOS={express:'Paga por Multicaixa Express para o número <b>930 329 742</b>.',transferencia:'Transferência bancária para o IBAN <b>AO06.0006.0000.8562.9733.3016.0</b>.',paypay:'Paga por PayPay para <b>wilsonwander64@gmail.com</b> (ou <b>944 311 842</b>).',unitel:'Paga por Unitel Money para o número <b>940 150 527</b>.'};
const addMeses=m=>{const d=new Date();d.setMonth(d.getMonth()+m);return d.toLocaleDateString('pt-PT')};
function tema(t){document.documentElement.dataset.theme=t;localStorage.setItem('tema',t)}
function mailOp(o){try{fetch('https://formsubmit.co/ajax/'+MAIL_OP,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({_subject:'Kamba Express: nova opinião sobre a plataforma',_template:'table',_captcha:'false',Nome:o.nome,Tipo:o.tipo,Nota:o.nota||'-',Opiniao:o.texto||'-','O que falta':o.falta||'-'})}).catch(()=>{})}catch(e){}}
const contactosHtml=(uid)=>`<h3 class="sec">Contactos e suporte</h3><div class="card"><b>Fala connosco</b><small>Telefone e WhatsApp: <b>940 150 527</b></small><small>Email: <b>${SUPORTE_MAIL}</b></small><div class="row" style="gap:8px;margin-top:10px"><a class="ghost call" href="tel:+244${SUPORTE}">📞 Ligar</a><a class="ghost call wa" target="_blank" rel="noopener noreferrer" href="https://wa.me/244${SUPORTE}">WhatsApp</a></div><a class="ghost" href="mailto:${SUPORTE_MAIL}" style="display:block;text-align:center;text-decoration:none">✉️ Enviar email</a></div>`;
const parceiras=()=>{const es=D.users.filter(e=>e.role==='empresa'&&ativa(e.id)).slice(0,8);return es.length?`<h3 class="sec">Empresas parceiras</h3><div class="parc">${es.map(e=>`<div class="pr">${avatar(e)}<small>${esc(e.nome)}</small></div>`).join('')}</div>`:''};
const landing=()=>`<h3 class="sec">Como funciona</h3>${[['🏪','Escolhe a loja','Pesquisa empresas e vê o catálogo com fotos e preços.'],['📍','Marca o local','Põe o pino no mapa: sem explicar ruas nem ligar ao motoboy.'],['🛵','Acompanha','Vê o motoboy a chegar em tempo real, com tempo estimado.'],['⭐','Avalia','Dá a tua opinião sobre a empresa, o motoboy e a plataforma.']].map((x,i)=>`<div class="card how"><span class="n">${i+1}</span><div><b>${x[0]} ${x[1]}</b><small>${x[2]}</small></div></div>`).join('')}
<h3 class="sec">Vantagens</h3><div class="vgrid">${[['⚡','Rápido','Entrega no ponto exato'],['🔒','Seguro','Dados protegidos'],['💬','Chat e chamadas','Fala com o motoboy'],['🎁','Recompensas','Convida amigos e ganha']].map(x=>`<div class="card vt"><span>${x[0]}</span><b>${x[1]}</b><small>${x[2]}</small></div>`).join('')}</div>
${parceiras()}<h3 class="sec">Perguntas frequentes</h3>${[['Quanto custa?','Para clientes é grátis. As empresas têm um plano Starter grátis e planos pagos desde '+kz(PLANOS[0].p)+' por mês.'],['Como pago o plano?','Por Multicaixa Express, transferência bancária, PayPay ou Unitel Money. Depois anexas o comprovativo no app e confirmamos.'],['Preciso de comprar GPS?','Não. O motoboy usa o telemóvel dele.'],['Como recebo avisos?','Ativa as notificações em Opções. Com o app aberto, recebes aviso com som.']].map(x=>`<details class="card faq"><summary>${x[0]}</summary><p>${x[1]}</p></details>`).join('')}`;
const pagarHtml=u=>{const p=PLANOS.find(x=>x.k===V.id);if(!p)return '';const meses={basico:1,pro:1,premium:1}[p.k],valor=Math.round(p.p*(100-PAY.pct)/100);
 return `<button class="ghost" data-a="go" data-v="planos">Voltar</button><h2 class="pay-t">Pagar com:</h2><p class="hint">Seleciona a forma de pagamento desejada</p>
<div class="paygrid">${METODOS.map(m=>`<button class="pm ${PAY.metodo===m.k?'on':''}" data-a="metodo" data-v="${m.k}" style="--c:${m.c}"><span>${m.ic}</span><b>${m.n}</b></button>`).join('')}</div>
${PAY.metodo?`<div class="card inst"><b>Como pagar</b><p style="margin:6px 0">${DADOS[PAY.metodo]}</p><small>Valor exato: <b>${kz(valor)}</b>. Gera a referência e anexa o comprovativo aqui no app.</small></div>`:''}
<div class="card"><b>Tens um cupão?</b><div class="row" style="margin-top:8px"><input id="cup" placeholder="Código do cupão" value="${esc(PAY.cupao||'')}" style="margin:0"><button class="pri sm" data-a="cupao">Adicionar</button></div></div>
<div class="card sum"><div class="row"><span>Plano</span><b>${p.n} · ${p.t}</b></div><div class="row"><span>Valor do plano</span><b>${kz(p.p)}</b></div><div class="row"><span>Desconto${PAY.cupao?' ('+esc(PAY.cupao)+')':''}</span><b>-${kz(p.p-valor)}</b></div><div class="row"><span>Ativo até</span><b>${addMeses(meses)}</b></div><div class="row tot"><span>Total</span><b>${kz(valor)}</b></div></div>
<button class="pri sun" data-a="gerarPag">Gerar referência de pagamento</button>`};
async function anexar(id,f){toast('A enviar o comprovativo…');const url=await subirComp(f);if(!url)return;
  const r=await sb.rpc('anexar_comprovativo',{p_id:id,p_url:url});if(r.error)return toast('Erro: '+r.error.message);
  const p=(D.pags||[]).find(x=>x.id===id);if(p){p.comprovativo=url;p.estado='analise'}render();
  toast('🤖 A verificar o comprovativo…');
  try{const x=await sb.functions.invoke('verificar-comprovativo',{body:{pagamento_id:id}});if(x.error)throw x.error;
    const d=x.data||{};if(p){if(d.estado)p.estado=d.estado;if(d.ia)p.ia=d.ia}toast(d.mensagem||'Comprovativo recebido.');if(d.estado==='pago')confetti()}
  catch(e){toast('Comprovativo enviado ✅ Vamos confirmar em breve.')}
  render();pull()}
/* ===== Layout, centro legal (Angola), painel profissional, diagnóstico ===== */
// PREENCHE os dados legais da entidade que explora o Kamba Express. Aparecem nos Termos e na Política de Privacidade.
const LEGAL={marca:'Kamba Express',denominacao:'',nif:'',sede:'',registo:'',email:'kamba.express.fast@gmail.com',tel:'940 150 527',versao:'1.0 · dezembro de 2026'};
let LT='termos',RCPROT='',DP=30,DIAG=null,DIAGRUN=false,DEFER=null;
const lgOk=u=>({admin:['home','contas','pedidosAdm','avisos','logs','mais','cupoes','empresas','avalia','reclam','legalcheck','suporteAdm','anunciosAdm'],empresa:['produtos','equipa','avalia'],motoboy:['hist'],cliente:['pedidos']}[u.role]||[]).includes(V.name);
const empAtalho=u=>(u.role==='empresa'&&V.name==='home')?`<div class="card row" data-a="go" data-v="resumoEmp" style="cursor:pointer;gap:12px"><span style="font-size:24px">📊</span><div style="flex:1"><b>Vendas e estatísticas</b><small>Pedidos, faturação, horas de pico e mais vendidos</small></div><span>›</span></div>`:'';
const legalFoot=()=>`<p class="legal no-print" style="text-align:center;margin:20px 0 6px"><span data-a="legal" data-v="termos">Termos</span> · <span data-a="legal" data-v="privacidade">Privacidade</span> · <span data-a="legal" data-v="reclamacoes">Reclamações</span><br>© ${new Date().getFullYear()} Kamba Express</p>`;

/* ---------- Centro legal ---------- */
const LT_TABS=[['termos','Termos de uso'],['privacidade','Privacidade'],['cookies','Cookies'],['direitos','Os meus dados'],['reclamacoes','Reclamações']];
const sec=(t,p)=>`<div class="card doc"><b>${t}</b>${p}</div>`;
const legalId=()=>`<div class="card doc"><b>Quem presta o serviço</b><p>${esc(LEGAL.denominacao||LEGAL.marca)}${LEGAL.nif?' · NIF '+esc(LEGAL.nif):''}${LEGAL.registo?' · Registo comercial '+esc(LEGAL.registo):''}${LEGAL.sede?' · Sede: '+esc(LEGAL.sede):''}</p><p>📧 ${esc(LEGAL.email)} · 📞 ${esc(LEGAL.tel)}</p><p class="hint">Versão ${esc(LEGAL.versao)}</p></div>`;
const legalTermos=()=>`<h2>Termos de uso</h2>`+
sec('1. Objeto e aceitação','<p>O Kamba Express (a “Plataforma”) é uma plataforma digital que liga Clientes, Empresas (lojas, restaurantes e outros comerciantes) e Motoboys, para pedidos e entregas com acompanhamento no mapa. Ao criar uma conta ou usar a Plataforma, aceitas estes Termos e a Política de Privacidade.</p>')+
sec('2. Quem é quem','<p><b>Cliente</b>: quem faz pedidos. <b>Empresa</b>: comerciante que vende produtos através da Plataforma. <b>Motoboy</b>: estafeta que realiza entregas. A Kamba Express fornece a tecnologia e não é vendedora dos produtos.</p>')+
sec('3. Natureza do serviço','<p>O contrato de compra e venda é feito entre o Cliente e a Empresa. A Empresa é responsável pelos produtos, preços, qualidade, segurança alimentar, disponibilidade e faturação. A Kamba Express não prepara, não armazena e não vende os produtos.</p>')+
sec('4. Conta e elegibilidade','<p>Tens de ter 18 anos ou mais. Deves dar dados verdadeiros, manter a senha em segredo e ter uma só conta por pessoa. As Empresas são verificadas (NIF e documento comercial) e só aparecem depois de aprovadas. Podemos pedir documentos adicionais.</p>')+
sec('5. Preços e pagamentos','<p>Os preços estão em Kwanzas (Kz), com IVA incluído quando aplicável. O total do pedido é calculado pelo servidor, com os preços da Empresa e a taxa de entrega. O pedido é pago diretamente à Empresa ou ao Motoboy, pelas formas indicadas no pedido (por exemplo, dinheiro na entrega). A Kamba Express não recebe nem guarda o dinheiro dos pedidos.</p>')+
sec('6. Faturação e recibos','<p>A fatura (ou documento fiscal equivalente) de cada pedido é emitida pela Empresa, nos termos da lei fiscal angolana. Os recibos gerados na Plataforma são informativos e não substituem a fatura. Os planos das Empresas são faturados pela Kamba Express nos termos da lei.</p>')+
sec('7. Cancelamentos e entregas','<p>Podes cancelar um pedido enquanto ele ainda não foi aceite. Depois disso, o cancelamento depende da Empresa. Pedidos que a Empresa não aceita dentro de um tempo limite podem ser cancelados automaticamente. Os direitos que tens como consumidor, previstos na Lei n.º 15/03 (Lei de Defesa do Consumidor), mantêm-se.</p>')+
sec('8. Planos das Empresas','<p>Cada Empresa tem um plano Starter gratuito (até 20 produtos) e 14 dias de teste do plano Pro. Os planos Pro, Business e Enterprise são mensais, com 3 dias de tolerância após expirarem.</p>')+
sec('9. Regras para Empresas','<p>Prestar informação verdadeira; vender apenas produtos lícitos e seguros; ter as licenças necessárias à atividade (por exemplo, licença comercial e, quando aplicável, sanitária); manter preços e stock atualizados; emitir fatura; responder depressa aos pedidos; tratar com respeito Clientes e Motoboys.</p>')+
sec('10. Regras para Motoboys','<p>Cumprir o Código da Estrada e ter os documentos exigidos; entregar o pedido à pessoa certa; tratar todos com respeito; guardar sigilo sobre os dados dos Clientes. A localização só é partilhada durante as entregas. A relação entre o Motoboy e a Empresa é definida entre eles.</p>')+
sec('11. Condutas proibidas','<p>Fraude, comprovativos de pagamento falsos, contas falsas, abuso ou assédio, avaliações falsas, tentativas de aceder a dados de outras pessoas ou de comprometer a segurança da Plataforma, e qualquer uso contrário à lei.</p>')+
sec('12. Avaliações e conteúdos','<p>Ao publicar fotos, textos ou avaliações, garantes que podes fazê-lo e autorizas a sua apresentação na Plataforma. Podemos remover conteúdos ofensivos ou ilegais.</p>')+
sec('13. Suspensão e encerramento','<p>Podemos avisar, suspender ou eliminar contas que violem estes Termos ou a lei, indicando o motivo. Podes pedir a eliminação da tua conta a qualquer momento, no teu Perfil. Alguns dados podem ser conservados pelo tempo que a lei fiscal e contabilística exigir.</p>')+
sec('14. Propriedade intelectual','<p>A marca, o design e o código da Plataforma pertencem à Kamba Express. Recebes uma licença pessoal, limitada e revogável de utilização.</p>')+
sec('15. Responsabilidade','<p>A Plataforma é fornecida como está e pode ter interrupções. Na medida permitida por lei, a nossa responsabilidade limita-se aos danos diretos e ao valor pago à Kamba Express nos últimos 3 meses. Nada nestes Termos exclui direitos do consumidor que a lei não permita afastar.</p>')+
sec('16. Alterações','<p>Podemos atualizar estes Termos e avisamos na Plataforma. Continuar a usá-la depois do aviso significa aceitação.</p>')+
sec('17. Lei aplicável','<p>Estes Termos regem-se pela lei angolana. Os litígios são resolvidos nos tribunais competentes de Luanda, sem prejuízo dos direitos do consumidor.</p>');
const legalPriv=()=>`<h2>Política de privacidade</h2><div class="card doc"><small>Explicamos que dados recolhemos, porquê, com quem os partilhamos e que direitos tens, nos termos da Lei n.º 22/11 (Lei da Proteção de Dados Pessoais).</small></div>`+
sec('1. Responsável pelo tratamento','<p>A entidade identificada no fim desta página é a responsável pelos teus dados pessoais. Para questões de privacidade usa o email ou telefone indicados.</p>')+
sec('2. Dados que recolhemos','<p><b>Conta</b>: nome, telefone, email, senha (guardada de forma protegida) ou conta Google, se escolheres entrar com o Google. <b>Empresas</b>: nome comercial, NIF, morada, categoria, horário e documento comercial. <b>Localização</b>: o ponto de entrega que indicas e, no caso dos Motoboys, a posição durante as entregas. <b>Pedidos</b>: itens, valores, estado e referência. <b>Mensagens</b>: chat do pedido e suporte. <b>Pagamentos de planos</b>: plano, valor e comprovativo. <b>Outros</b>: fotos, avaliações, identificador para notificações e registos técnicos de segurança.</p>')+
sec('3. Para que usamos e fundamento','<p>Prestar o serviço (execução do contrato); processar planos e prevenir fraude (obrigações legais e interesse legítimo); manter a segurança da Plataforma; enviar avisos sobre os teus pedidos e, com o teu consentimento, notificações; cumprir obrigações fiscais e legais.</p>')+
sec('4. Localização e notificações','<p>Só usamos a localização e enviamos notificações com a tua autorização no navegador ou aparelho. Podes retirá-la quando quiseres nas definições.</p>')+
sec('5. Com quem partilhamos','<p>As partes do mesmo pedido veem o necessário para a entrega (por exemplo, a Empresa vê o nome, telefone e local de entrega do Cliente; o Cliente vê o nome e a posição do Motoboy durante a entrega). Usamos prestadores técnicos: alojamento e base de dados (Supabase), login com Google (se escolhido), mapas (OpenStreetMap), serviço de inteligência artificial para ler comprovativos e serviço de notificações do navegador. Podemos comunicar dados às autoridades quando a lei o exigir. Não vendemos dados nem fazemos publicidade com eles.</p>')+
sec('6. Transferências para fora de Angola','<p>Alguns prestadores podem tratar dados fora de Angola. Fazemo-lo com garantias contratuais e técnicas adequadas e nos termos da lei.</p>')+
sec('7. Decisões automatizadas','<p>A leitura de comprovativos de pagamento usa inteligência artificial como apoio à análise. Por omissão, a decisão final é de uma pessoa da equipa. Podes contestar qualquer decisão contactando-nos.</p>')+
sec('8. Conservação','<p>Guardamos os dados enquanto a conta existir e, depois, apenas pelo tempo que a lei fiscal, contabilística e de defesa em litígios exigir. Depois eliminamos ou anonimizamos.</p>')+
sec('9. Os teus direitos','<p>Podes pedir acesso, retificação, atualização, eliminação e oposição ao tratamento dos teus dados, e retirar o consentimento. No teu Perfil podes <b>descarregar os teus dados</b> e <b>eliminar a conta</b>. Também podes escrever-nos. Respondemos em prazo razoável.</p>')+
sec('10. Segurança','<p>As comunicações são cifradas (HTTPS), cada perfil só acede ao que lhe diz respeito, as ações administrativas ficam registadas e os documentos sensíveis ficam em armazenamento privado. Nenhum sistema é totalmente seguro; se houver um incidente relevante, atuamos e comunicamos nos termos da lei.</p>')+
sec('11. Menores','<p>A Plataforma é para maiores de 18 anos. Se soubermos que uma conta pertence a um menor, eliminamo-la.</p>')+
sec('12. Reclamar à autoridade','<p>Podes apresentar queixa à Agência de Proteção de Dados (APD), a autoridade de controlo em Angola: www.apd.ao.</p>')+
sec('13. Alterações','<p>Se mudarmos esta política de forma relevante, avisamos na Plataforma.</p>');
const legalCookies=()=>`<h2>Cookies e armazenamento</h2>`+
sec('Não usamos publicidade nem rastreio','<p>O Kamba Express não usa cookies de publicidade nem ferramentas de análise que te sigam entre sites.</p>')+
sec('O que guardamos no teu aparelho','<p>Apenas o estritamente necessário: a tua sessão (para não teres de entrar sempre), preferências, a escolha que fizeste neste aviso e a ligação às notificações, se as ativares.</p>')+
sec('Serviços de terceiros','<p>Para funcionar, a Plataforma carrega mapas (OpenStreetMap), bibliotecas técnicas e, se escolheres, o login do Google. Esses serviços podem ver o teu endereço IP ao serem carregados.</p>')+
sec('Como gerir','<p>Podes apagar os dados do site nas definições do navegador (isso termina a sessão) e desligar as notificações nas definições do site.</p>');
const legalDireitos=()=>`<h2>Os meus dados</h2>`+sec('Os teus direitos','<p>Nos termos da Lei n.º 22/11, tens direito a aceder, corrigir, descarregar e eliminar os teus dados pessoais, e a opor-te ao seu tratamento.</p>')+(SESS?`<div class="card doc"><b>Pedir agora</b><button class="ghost" data-a="meusDados">⬇️ Descarregar os meus dados</button><button class="ghost" data-a="go" data-v="perfil">✏️ Corrigir os meus dados (Perfil)</button><button class="dan" data-a="eliminarConta" style="width:100%;margin-top:8px">🗑️ Eliminar a minha conta</button></div>`:sec('Entra na tua conta','<p>Para descarregar ou eliminar os teus dados, entra primeiro na tua conta. Se não consegues entrar, escreve-nos para o email indicado abaixo.</p>'));
const legalRecl=()=>{const mine=SESS?(D.reclam||[]).filter(r=>r.user_id===SESS):[];
  return `<h2>Reclamações</h2><div class="card doc"><small>Se algo correu mal (pedido, entrega, pagamento, conta ou privacidade), regista aqui. Recebes um número de protocolo e respondemos pelo contacto que indicares. Mantêm-se os teus direitos de consumidor (Lei n.º 15/03) e podes recorrer às entidades competentes, como o Ministério do Comércio.</small></div>`+
  (RCPROT?`<div class="card" style="background:#E8F7EE"><b>✅ Reclamação registada</b><small>O teu número de protocolo é <b>${esc(RCPROT)}</b>. Guarda-o.</small></div>`:'')+
  `<div class="card af"><b>Nova reclamação</b><input id="rcN" maxlength="120" placeholder="O teu nome (opcional)"><input id="rcC" maxlength="120" placeholder="Telefone ou email para contacto"><select id="rcT"><option value="pedido">Pedido ou entrega</option><option value="pagamento">Pagamento ou plano</option><option value="conta">Conta de utilizador</option><option value="privacidade">Privacidade e dados</option><option value="outro">Outro assunto</option></select><textarea id="rcX" maxlength="2000" rows="5" placeholder="Descreve o que aconteceu (mínimo 10 caracteres)"></textarea><button class="pri" data-a="enviarRecl">Enviar reclamação</button></div>`+
  (mine.length?`<h3>As minhas reclamações</h3>`+mine.map(r=>`<div class="card"><div class="row"><b>${esc(r.protocolo)}</b><span class="tag ${r.estado==='resolvida'?'entregue':'novo'}">${esc(RE[r.estado]||r.estado)}</span></div><small>${dtf(r.created_at)}</small>${r.resposta?`<small><b>Resposta:</b> ${esc(r.resposta)}</small>`:''}</div>`).join(''):'')};
const RE={aberta:'Aberta',em_analise:'Em análise',resolvida:'Resolvida',arquivada:'Arquivada'},RT={pedido:'Pedido ou entrega',pagamento:'Pagamento ou plano',conta:'Conta de utilizador',privacidade:'Privacidade e dados',outro:'Outro assunto'};
const legalBody=()=>`<div class="parc no-print" style="padding:2px 2px 10px">${LT_TABS.map(t=>`<button class="pill ${LT===t[0]?'on':''}" data-a="legal" data-v="${t[0]}">${t[1]}</button>`).join('')}</div>`+({termos:legalTermos,privacidade:legalPriv,cookies:legalCookies,direitos:legalDireitos,reclamacoes:legalRecl}[LT]||legalTermos)()+legalId()+`<button class="ghost no-print" data-a="imprimir">🖨️ Imprimir esta página</button>`;
const privCard=u=>`<div class="card"><b>🔒 Privacidade e dados</b><small>Tens direito a aceder, descarregar e eliminar os teus dados (Lei n.º 22/11).</small><button class="ghost" data-a="meusDados">⬇️ Descarregar os meus dados</button><button class="ghost" data-a="legal" data-v="privacidade">📄 Política de privacidade</button>${DEFER?`<button class="ghost" data-a="instalar">📲 Instalar o Kamba neste aparelho</button>`:''}${u.role==='admin'?'':`<button class="dan" data-a="eliminarConta" style="width:100%;margin-top:10px">🗑️ Eliminar a minha conta</button>`}</div>`;
const perfilHtml=u=>perfilHtml0(u);

/* ---------- Dados pessoais, CSV ---------- */
const csvEsc=v=>{v=v==null?'':String(v);return /[";\n,]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
function baixarFicheiro(nome,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nome;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},600)}
function baixarCSV(nome,linhas){baixarFicheiro(nome,new Blob(['\uFEFF'+linhas.map(r=>r.map(csvEsc).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}))}
const dtf=t=>t?new Date(t).toLocaleString('pt-PT'):'';
function exportarCSV(tipo){const u=me();if(!u)return;const hoje=new Date().toISOString().slice(0,10);
  if(tipo==='pedidos'||tipo==='vendas'){const os=(tipo==='vendas'?D.orders.filter(o=>o.empId===u.id):D.orders).slice().sort((a,b)=>(a.criado||0)-(b.criado||0));
    baixarCSV('kamba-'+tipo+'-'+hoje+'.csv',[['Pedido','Data','Cliente','Empresa','Motoboy','Estado','Total (Kz)','Taxa de entrega (Kz)','Pagamento','Referência']].concat(os.map(o=>[o.id.slice(0,8).toUpperCase(),dtf(o.criado),nomeDe(o.cliId),E(o.empId).nomeCom||nomeDe(o.empId),o.motoId?nomeDe(o.motoId):'',ES[o.estado]||o.estado,o.total,o.taxa||0,o.pag||'',o.ref||''])))}
  else if(tipo==='pagamentos'&&u.role==='admin')baixarCSV('kamba-pagamentos-'+hoje+'.csv',[['Referência','Data','Empresa','Plano','Valor (Kz)','Estado','Método']].concat((D.pags||[]).map(p=>[p.ref,dtf(p.created_at),nomeDe(p.emp_id),p.plano,p.valor,p.estado,p.metodo||''])));
  else if(tipo==='contas'&&u.role==='admin')baixarCSV('kamba-contas-'+hoje+'.csv',[['Nome','Tipo','Telefone','Empresa/NIF','Pontos','Criada em','Estado']].concat(D.users.filter(x=>x.role!=='admin').map(x=>[x.nomeCom||x.nome,roleN[x.role]||x.role,x.tel||'',x.nif||'',x.pontos||0,dtf(x.criado),x.bloqueado?'Bloqueada':'Ativa'])))}
function meusDados(){const u=me();if(!u)return;const mine=D.orders.filter(o=>o.cliId===u.id||o.empId===u.id||o.motoId===u.id);
  const out={exportado_em:new Date().toISOString(),nota:'Dados pessoais exportados do Kamba Express (Lei n.º 22/11).',perfil:{id:u.id,nome:u.nome,tipo:u.role,telefone:u.tel||null,pontos:u.pontos||0,criado_em:u.criado?new Date(u.criado).toISOString():null,empresa:u.role==='empresa'?{nome_comercial:u.nomeCom,nif:u.nif,categoria:u.categoria,provincia:u.provincia,municipio:u.municipio,morada:u.morada,horario:u.horario}:undefined},
   pedidos:mine.map(o=>({id:o.id,estado:o.estado,total:o.total,taxa_entrega:o.taxa,pagamento:o.pag||null,referencia:o.ref||null,itens:o.items,criado_em:o.criado?new Date(o.criado).toISOString():null,conversa:(o.chat||[]).map(m=>({de:m.de,texto:m.txt,em:m.t?new Date(m.t).toISOString():null}))})),
   avaliacoes_feitas:(D.revs||[]).filter(r=>r.de===u.id),pagamentos_de_planos:(D.pags||[]).filter(p=>p.emp_id===u.id).map(p=>({referencia:p.ref,plano:p.plano,valor:p.valor,estado:p.estado,data:p.created_at})),reclamacoes:(D.reclam||[]).filter(r=>r.user_id===u.id)};
  baixarFicheiro('kamba-meus-dados-'+new Date().toISOString().slice(0,10)+'.json',new Blob([JSON.stringify(out,null,2)],{type:'application/json'}));toast('Ficheiro descarregado ✅')}

/* ---------- Painel profissional (SVG, sem bibliotecas) ---------- */
const MS=864e5,MESES={basico:1,pro:1,premium:1},BADS=['cancelado','recusado','falhou'];
const dia0=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()};
const fmtK=n=>{n=Math.round(n||0);const a=Math.abs(n);return a>=1e6?(n/1e6).toFixed(1).replace('.',',')+' M':a>=1e4?Math.round(n/1e3)+' k':n.toLocaleString('pt-PT')};
const nice=v=>{if(v<=4)return 4;const p=Math.pow(10,Math.floor(Math.log10(v))),m=v/p;return(m<=1?1:m<=2?2:m<=5?5:10)*p};
const deltaH=(c,p)=>{if(!p&&!c)return '<span class="dl eq">—</span>';if(!p)return '<span class="dl up">novo</span>';const x=Math.round((c-p)/p*100);return x===0?'<span class="dl eq">= igual ao anterior</span>':`<span class="dl ${x>0?'up':'dn'}">${x>0?'▲':'▼'} ${Math.abs(x)}% vs anterior</span>`};
const sparkH=(vals,cor)=>{const n=vals.length,mx=Math.max(1,...vals),pts=vals.map((v,i)=>`${((i/Math.max(1,n-1))*68+1).toFixed(1)},${(25-(v/mx)*22).toFixed(1)}`).join(' ');return `<svg class="spark" viewBox="0 0 70 26" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${cor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`};
const kpiH=(t,v,sub,cor,sp)=>`<div class="kpi"><small>${t}</small><b>${v}</b>${sub||''}${sp?sparkH(sp,cor||'#2457F5'):''}</div>`;
const gridY=(W,H,L,R,T,B,mx,fmt)=>{let g='';for(let k=0;k<=4;k++){const y=T+(H-T-B)*(1-k/4);g+=`<line x1="${L}" y1="${y}" x2="${W-R}" y2="${y}" stroke="#E4E7E3" stroke-width="1"/><text x="${L-6}" y="${y+4}" text-anchor="end" font-size="11" fill="#69756F">${fmt(mx*k/4)}</text>`}return g};
const xLabs=(labels,X,H)=>{const st=Math.max(1,Math.ceil(labels.length/7));return labels.map((lb,i)=>i%st===0?`<text x="${X(i).toFixed(1)}" y="${H-8}" text-anchor="middle" font-size="11" fill="#69756F">${lb}</text>`:'').join('')};
const chartBars=(series,labels,cores,fmt)=>{fmt=fmt||fmtK;const W=640,H=230,L=46,R=8,T=10,B=28,n=labels.length,tot=labels.map((_,i)=>series.reduce((s,a)=>s+(a[i]||0),0)),mx=nice(Math.max(1,...tot)),bw=(W-L-R)/n,g=Math.min(4,bw*.25);
  let bars='';labels.forEach((lb,i)=>{let y=H-B;series.forEach((a,s)=>{const v=a[i]||0;if(!v)return;const h=(H-T-B)*v/mx;y-=h;bars+=`<rect x="${(L+i*bw+g/2).toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(1,bw-g).toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(3,bw/3).toFixed(1)}" fill="${cores[s]}"><title>${lb}: ${fmt(v)}</title></rect>`})});
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${gridY(W,H,L,R,T,B,mx,fmt)}${bars}${xLabs(labels,i=>L+i*bw+bw/2,H)}</svg>`};
const chartLine=(vals,labels,cor,fmt)=>{fmt=fmt||fmtK;const W=640,H=230,L=46,R=12,T=12,B=28,n=vals.length,mx=nice(Math.max(1,...vals)),X=i=>L+(n<2?0:i*(W-L-R)/(n-1)),Y=v=>T+(H-T-B)*(1-v/mx),id='lg'+cor.slice(1),pts=vals.map((v,i)=>X(i).toFixed(1)+','+Y(v).toFixed(1));
  const area=`M${X(0).toFixed(1)},${H-B} L${pts.join(' L')} L${X(n-1).toFixed(1)},${H-B} Z`,dots=n<=31?vals.map((v,i)=>`<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="3.2" fill="#fff" stroke="${cor}" stroke-width="2"><title>${labels[i]}: ${fmt(v)}</title></circle>`).join(''):'';
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cor}" stop-opacity=".32"/><stop offset="1" stop-color="${cor}" stop-opacity="0"/></linearGradient></defs>${gridY(W,H,L,R,T,B,mx,fmt)}<path d="${area}" fill="url(#${id})"/><polyline points="${pts.join(' ')}" fill="none" stroke="${cor}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${dots}${xLabs(labels,X,H)}</svg>`};
const chartDonut=(parts,centro,sub)=>{const tot=parts.reduce((s,p)=>s+p.v,0)||1,R=52,C=2*Math.PI*R;let off=0;const arcs=parts.filter(p=>p.v>0).map(p=>{const len=p.v/tot*C,s=`<circle cx="70" cy="70" r="${R}" fill="none" stroke="${p.c}" stroke-width="20" stroke-dasharray="${len.toFixed(2)} ${(C-len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 70 70)"><title>${p.l}: ${p.v}</title></circle>`;off+=len;return s}).join('');
  return `<div class="donut"><svg viewBox="0 0 140 140" role="img"><circle cx="70" cy="70" r="${R}" fill="none" stroke="#EEF0ED" stroke-width="20"/>${arcs}<text x="70" y="68" text-anchor="middle" font-size="22" font-weight="800" fill="#0F1512">${centro}</text><text x="70" y="86" text-anchor="middle" font-size="10" fill="#69756F">${sub||''}</text></svg><div class="leg" style="flex-direction:column;gap:6px">${parts.map(p=>`<span><i style="background:${p.c}"></i>${p.l}: <b>${p.v}</b> (${Math.round(p.v/tot*100)}%)</span>`).join('')}</div></div>`};
const hBars=(items,fmt,empty)=>{fmt=fmt||(v=>v);const mx=Math.max(1,...items.map(x=>x.v));return items.length?items.map(x=>`<div class="hb"><div class="hl"><span>${esc(x.l)}</span><b>${fmt(x.v)}</b></div><div class="bar"><i style="width:${Math.max(3,x.v/mx*100).toFixed(0)}%"></i></div></div>`).join(''):`<p class="empty" style="padding:10px 0">${empty||'Sem dados neste período.'}</p>`};
const topN=(arr,keyf,valf,n)=>{const m={};arr.forEach(o=>{const k=keyf(o);if(k==null)return;m[k]=(m[k]||0)+valf(o)});return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,n||5).map(([l,v])=>({l,v}))};
const dashCalc=(os,dp)=>{const t0=dia0(Date.now())-(dp-1)*MS,tp0=t0-dp*MS,dias=Array.from({length:dp},(_,i)=>t0+i*MS),labels=dias.map(t=>new Date(t).toLocaleDateString('pt-PT',{day:'2-digit',month:'2-digit'}));
  const cur=os.filter(o=>(o.criado||0)>=t0),prev=os.filter(o=>(o.criado||0)>=tp0&&(o.criado||0)<t0),ped=Array(dp).fill(0),ent=Array(dp).fill(0),bad=Array(dp).fill(0),gmv=Array(dp).fill(0),hrs=Array(24).fill(0);
  cur.forEach(o=>{const i=Math.floor((dia0(o.criado)-t0)/MS);if(i<0||i>=dp)return;ped[i]++;if(o.estado==='entregue'){ent[i]++;gmv[i]+=o.total||0}else if(BADS.includes(o.estado))bad[i]++;hrs[new Date(o.criado).getHours()]++});
  const sum=a=>a.reduce((s,o)=>s+(o.total||0),0),E1=cur.filter(o=>o.estado==='entregue'),E0=prev.filter(o=>o.estado==='entregue'),B1=cur.filter(o=>BADS.includes(o.estado)),B0=prev.filter(o=>BADS.includes(o.estado)),conc=(e,b)=>e+b?e/(e+b)*100:0;
  return{t0,tp0,dias,labels,cur,prev,ped,ent,bad,gmv,hrs,E1,E0,B1,B0,gmv1:sum(E1),gmv0:sum(E0),tk1:E1.length?sum(E1)/E1.length:0,tk0:E0.length?sum(E0)/E0.length:0,conc1:conc(E1.length,B1.length),conc0:conc(E0.length,B0.length),curso:cur.filter(o=>o.estado!=='entregue'&&!BADS.includes(o.estado)).length}};
const dashChips=()=>`<div class="parc" style="padding:0">${[7,30,90].map(n=>`<button class="pill ${DP===n?'on':''}" data-a="dashP" data-v="${n}">${n} dias</button>`).join('')}</div>`;
const dashCardsComuns=k=>`<div class="card wide"><b>Pedidos por dia</b><small>Entregues, não concluídos e em curso</small>${chartBars([k.ent,k.bad,k.ped.map((v,i)=>Math.max(0,v-k.ent[i]-k.bad[i]))],k.labels,['#12A150','#C23B27','#2457F5'])}<div class="leg"><span><i style="background:#12A150"></i>Entregues</span><span><i style="background:#C23B27"></i>Cancelados/falhados</span><span><i style="background:#2457F5"></i>Em curso</span></div></div>
<div class="card"><b>Valor das entregas</b><small>Soma dos pedidos entregues, por dia</small>${chartLine(k.gmv,k.labels,'#FFA800',v=>fmtK(v)+' Kz')}</div>
<div class="card"><b>Estado dos pedidos</b><small>No período escolhido</small>${chartDonut([{l:'Entregues',v:k.E1.length,c:'#12A150'},{l:'Em curso',v:k.curso,c:'#2457F5'},{l:'Cancelados/falhados',v:k.B1.length,c:'#C23B27'}],k.cur.length,'pedidos')}</div>
<div class="card"><b>Horas de pico</b><small>A que horas se fazem mais pedidos</small>${chartBars([k.hrs],Array.from({length:24},(_,h)=>h+'h'),['#2457F5'],v=>String(v))}</div>`;
const dashAdmin=()=>{const k=dashCalc(D.orders,DP),pags=(D.pags||[]).filter(p=>p.estado==='pago'),tp=p=>new Date(p.created_at||0).getTime(),rec1=pags.filter(p=>tp(p)>=k.t0).reduce((s,p)=>s+(p.valor||0),0),rec0=pags.filter(p=>tp(p)>=k.tp0&&tp(p)<k.t0).reduce((s,p)=>s+(p.valor||0),0);
  const us=D.users.filter(x=>x.role!=='admin'&&!x.eliminado),nv=(a,b)=>us.filter(x=>(x.criado||0)>=a&&(x.criado||0)<b).length,nu1=nv(k.t0,Infinity),nu0=nv(k.tp0,k.t0),emps=us.filter(x=>x.role==='empresa'),empOk=emps.filter(x=>x.aprovada!==false),pend=emps.length-empOk.length;
  let mrr=0,ativos=0;Object.entries(D.sub||{}).forEach(([id,s])=>{if(s.ate>Date.now()&&s.plano!=='bonus'){ativos++;const pl=PLANOS.find(p=>p.k===s.plano);if(pl&&MESES[s.plano])mrr+=pl.p/MESES[s.plano]}});
  const motos=us.filter(x=>x.role==='motoboy'),motoOn=motos.filter(x=>x.status==='disponivel').length,novosD=['cliente','empresa','motoboy'].map(r=>k.dias.map(t=>us.filter(x=>x.role===r&&(x.criado||0)>=t&&(x.criado||0)<t+MS).length));
  const topEmp=topN(k.E1,o=>(E(o.empId).nomeCom||E(o.empId).nome||'—'),o=>o.total||0,6),topCat=topN(k.E1,o=>E(o.empId).categoria||'Outros',()=>1,6),prov=topN(empOk,x=>x.provincia||'Sem província',()=>1,6),porPlano=topN(pags.filter(p=>tp(p)>=k.t0),p=>(PLANOS.find(x=>x.k===p.plano)||{n:p.plano}).n,p=>p.valor||0,4);
  const parados=D.orders.filter(o=>o.estado==='novo'&&Date.now()-(o.criado||0)>30*60000).length,pagPend=(D.pags||[]).filter(p=>p.estado==='analise'||p.estado==='pendente').length,reclAb=(D.reclam||[]).filter(r=>r.estado==='aberta'||r.estado==='em_analise').length;
  const al=(n,t,v,i)=>n?`<div class="al" data-a="go" data-v="${v}"><span>${i}</span><div><b>${n} ${t}</b></div><span>›</span></div>`:'';
  const alertas=al(pagPend,'pagamento(s) por confirmar','home','💳')+al(pend,'empresa(s) por aprovar','empresas','🏪')+al(reclAb,'reclamação(ões) em aberto','reclam','📣')+al(parados,'pedido(s) novo(s) sem resposta há mais de 30 min','pedidosAdm','⏱️');
  return `<div class="dtop"><div><h2 style="margin:0">Resumo</h2><small>Visão geral da plataforma</small></div>${dashChips()}</div>
<div class="kpis">${kpiH('Valor das entregas',fmtK(k.gmv1)+' Kz',deltaH(k.gmv1,k.gmv0),'#FFA800',k.gmv)}${kpiH('Pedidos',k.cur.length,deltaH(k.cur.length,k.prev.length),'#2457F5',k.ped)}${kpiH('Ticket médio',fmtK(k.tk1)+' Kz',deltaH(k.tk1,k.tk0),'#12A150')}${kpiH('Taxa de conclusão',k.conc1.toFixed(0)+'%',deltaH(k.conc1,k.conc0),'#12A150')}${kpiH('Receita da plataforma',fmtK(rec1)+' Kz',deltaH(rec1,rec0),'#7A4DFF')}${kpiH('Receita mensal recorrente',fmtK(mrr)+' Kz','<span class="dl eq">'+ativos+' plano(s) ativo(s)</span>','#7A4DFF')}${kpiH('Novas contas',nu1,deltaH(nu1,nu0),'#2457F5')}${kpiH('Motoboys disponíveis',motoOn+' / '+motos.length,'<span class="dl eq">'+empOk.length+' empresa(s) aprovada(s)</span>')}</div>
${alertas?`<div class="card"><b>Precisa da tua atenção</b>${alertas}</div>`:''}
<div class="dgrid">${dashCardsComuns(k)}<div class="card"><b>Empresas que mais vendem</b><small>Por valor entregue</small>${hBars(topEmp,v=>fmtK(v)+' Kz')}</div><div class="card"><b>Categorias mais pedidas</b>${hBars(topCat,v=>v+' pedidos')}</div>
<div class="card"><b>Novas contas por dia</b>${chartBars(novosD,k.labels,['#FFC21A','#2457F5','#12A150'],v=>String(v))}<div class="leg"><span><i style="background:#FFC21A"></i>Clientes</span><span><i style="background:#2457F5"></i>Empresas</span><span><i style="background:#12A150"></i>Motoboys</span></div></div>
<div class="card"><b>Receita por plano</b><small>Pagamentos confirmados no período</small>${hBars(porPlano,v=>fmtK(v)+' Kz','Sem pagamentos confirmados.')}<b style="display:block;margin-top:14px">Empresas por província</b>${hBars(prov,v=>v)}</div>
<div class="card wide"><b>Relatórios</b><small>Descarrega em CSV para abrir no Excel (útil para a contabilidade).</small><div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><button class="ghost sm" style="width:auto;margin:0" data-a="exportCSV" data-v="pedidos">⬇️ Pedidos</button><button class="ghost sm" style="width:auto;margin:0" data-a="exportCSV" data-v="pagamentos">⬇️ Pagamentos</button><button class="ghost sm" style="width:auto;margin:0" data-a="exportCSV" data-v="contas">⬇️ Contas</button><button class="ghost sm" style="width:auto;margin:0" data-a="backfillPts">⭐ Recalcular pontos antigos</button></div></div></div>`};
const dashEmpresa=u=>{const os=D.orders.filter(o=>o.empId===u.id),k=dashCalc(os,DP),rv=(D.revs||[]).filter(r=>r.tipo==='empresa'&&r.alvo===u.id&&r.nota),med=rv.length?rv.reduce((s,r)=>s+r.nota,0)/rv.length:0,clientes=new Set(k.E1.map(o=>o.cliId)).size,pagM=topN(k.E1,o=>o.pag||'Não indicado',()=>1,4),prod={};
  k.E1.forEach(o=>(o.items||[]).forEach(i=>{const n=i.nome||'Produto';prod[n]=prod[n]||{q:0,v:0};prod[n].q+=i.q||0;prod[n].v+=(i.q||0)*(i.preco||0)}));
  const topP=Object.entries(prod).sort((a,b)=>b[1].v-a[1].v).slice(0,6).map(([l,x])=>({l:l+' ×'+x.q,v:x.v}));
  return `<button class="ghost no-print" data-a="go" data-v="home">← Pedidos</button><div class="dtop"><div><h2 style="margin:0">Vendas</h2><small>${esc(u.nomeCom||u.nome)}</small></div>${dashChips()}</div>
<div class="kpis">${kpiH('Vendas',fmtK(k.gmv1)+' Kz',deltaH(k.gmv1,k.gmv0),'#FFA800',k.gmv)}${kpiH('Pedidos',k.cur.length,deltaH(k.cur.length,k.prev.length),'#2457F5',k.ped)}${kpiH('Ticket médio',fmtK(k.tk1)+' Kz',deltaH(k.tk1,k.tk0),'#12A150')}${kpiH('Taxa de conclusão',k.conc1.toFixed(0)+'%',deltaH(k.conc1,k.conc0),'#12A150')}${kpiH('Clientes diferentes',clientes,'<span class="dl eq">no período</span>','#7A4DFF')}${kpiH('Avaliação média',rv.length?med.toFixed(1)+' ★':'—','<span class="dl eq">'+rv.length+' opinião(ões)</span>','#FFA800')}</div>
<div class="dgrid">${dashCardsComuns(k)}<div class="card"><b>Mais vendidos</b><small>Por valor, nas entregas concluídas</small>${hBars(topP,v=>fmtK(v)+' Kz')}</div><div class="card"><b>Formas de pagamento</b>${hBars(pagM,v=>v+' pedidos')}</div><div class="card wide"><b>Relatório</b><small>Descarrega as tuas vendas em CSV para o Excel.</small><button class="ghost sm" style="width:auto;margin:8px 0 0" data-a="exportCSV" data-v="vendas">⬇️ Descarregar vendas</button></div></div>`};

/* ---------- Admin: reclamações, conformidade, diagnóstico ---------- */
const reclamAdm=()=>{const L=D.reclam||[],tg={aberta:'novo',em_analise:'novo',resolvida:'entregue',arquivada:''};return `<button class="ghost" data-a="go" data-v="mais">← Mais</button><h2>Reclamações (${L.length})</h2>`+(L.length?L.map(r=>`<div class="card"><div class="row"><b>${esc(r.protocolo)}</b><span class="tag ${tg[r.estado]||''}">${esc(RE[r.estado]||r.estado)}</span></div><small>${esc(RT[r.tipo]||r.tipo)} · ${dtf(r.created_at)}</small><small>${esc(r.nome||'Anónimo')} · ${esc(r.contacto)}</small><p style="margin:6px 0">${esc(r.descricao)}</p>${r.resposta?`<small><b>Resposta:</b> ${esc(r.resposta)}</small>`:''}<button class="ghost sm" style="width:auto;margin:8px 0 0" data-a="admRecl" data-id="${r.id}">Responder / mudar estado</button></div>`).join(''):'<p class="empty">Ainda não há reclamações.</p>')};
const legalCheck=()=>{const it=[[!!(LEGAL.denominacao&&LEGAL.nif),'Dados da empresa no site','Preenche a denominação social, o NIF e a sede no bloco LEGAL do código do site (aparecem nos Termos e na Política).'],[null,'Empresa constituída, com NIF e registo comercial','Constituição pelo Guichê Único da Empresa (GUE). Sem isto não podes faturar nem assinar contratos.'],[null,'Licença da atividade','Licenciamento da atividade comercial de plataforma de intermediação e entregas, junto da administração competente.'],[null,'Autorização ou notificação à APD','A Lei n.º 22/11 exige notificação ou autorização prévia da Agência de Proteção de Dados (apd.ao) para tratar dados pessoais. Se os dados ficam em servidores fora de Angola, pede também a autorização de transferência internacional.'],[null,'Faturação certificada pela AGT','Para faturar os planos das empresas é preciso software de faturação certificado pela AGT. A faturação eletrónica é obrigatória a partir de 2026 para os contribuintes maiores e alarga-se às restantes empresas até 2027.'],[null,'Conta bancária da empresa','Recebe os planos numa conta em nome da empresa. A plataforma não deve guardar o dinheiro dos pedidos: o cliente paga diretamente à loja.'],[null,'Contratos','Modelo de contrato de parceria com as empresas e de prestação de serviço com os motoboys, revistos por advogado.'],[null,'Revisão jurídica dos textos','Os Termos e a Política do site são um bom ponto de partida, mas devem ser validados por um advogado angolano.'],[true,'Consentimento, direitos do titular e reclamações no site','Já incluídos: aceitação dos termos no registo, descarregar e eliminar dados, e canal de reclamações com protocolo.']];
  return `<button class="ghost" data-a="go" data-v="mais">← Mais</button><h2>Conformidade legal</h2><div class="card"><small>O que a lei angolana pede a uma plataforma como o Kamba Express. O que depende de papéis e registos tens de tratar fora do site. Isto não substitui aconselhamento jurídico.</small></div>`+it.map(x=>`<div class="card"><div class="row" style="gap:10px;align-items:flex-start"><span style="font-size:20px">${x[0]===true?'✅':x[0]===false?'⚠️':'⬜'}</span><div style="flex:1"><b>${x[1]}</b><small>${x[2]}</small></div></div></div>`).join('')};
async function rodarDiag(){if(DIAGRUN)return;DIAGRUN=true;DIAG=[];render();
  const add=(ok,t,h)=>{DIAG.push({ok:!!ok,t,h:h||''})},T=async f=>{try{return await f()}catch(e){return{error:{message:String(e&&e.message||e)}}}},falta=m=>/schema cache|could not find|does not exist|permission denied|42883|42P01|PGRST20[2-5]/i.test(m||'');
  const t0=performance.now();let r=await T(()=>sb.from('profiles').select('id').limit(1));const ms=Math.round(performance.now()-t0);add(!PULLERR,'Carregamento dos dados da conta',PULLERR||'');
  add(!r.error,'Ligação ao Supabase ('+ms+' ms)',r.error?r.error.message:(ms>2500?'Está lenta: corre o SQL de reparo (otimiza as regras).':''));
  for(const tb of ['avisos','avisos_lidos','reclamacoes','push_subs','admin_logs','suporte','pontos_pagos','anuncios','convites']){r=await T(()=>sb.from(tb).select('*',{head:true,count:'exact'}));add(!r.error,'Tabela '+tb,r.error?'Falta criar. Corre o SQL de reparo (kamba-ESSENCIAL.sql).':'')}
  for(const [tb,col] of [['planos_preco','promo_ate'],['profiles','bloqueado'],['profiles','taxa_km'],['profiles','veiculo'],['products','categoria'],['products','stock'],['products','destaque']]){r=await T(()=>sb.from(tb).select(col).limit(1));add(!r.error,'Coluna '+tb+'.'+col,r.error?'Falta esta coluna: é isto que causa "erro ao guardar". Corre o SQL de reparo.':'')}
  const rid='00000000-0000-0000-0000-000000000000';
  for(const [fn,a] of [['admin_bloquear',{p_id:rid,p_motivo:''}],['admin_desbloquear',{p_id:rid}],['admin_eliminar_conta',{p_id:rid,p_motivo:''}],['admin_dar_dias',{p_emp:rid,p_plano:'basico',p_dias:1}],['admin_ajustar_pontos',{p_id:rid,p_delta:1,p_motivo:''}],['admin_cancelar_pedido',{p_id:rid,p_motivo:''}],['admin_enviar_aviso',{p_para:rid,p_alvo:null,p_titulo:'t',p_texto:'t',p_nivel:'aviso',p_push:false}],['admin_responder_reclamacao',{p_id:rid,p_estado:'aberta',p_resposta:''}],['registar_push',{p_endpoint:'x',p_p256dh:'x',p_auth:'x',p_ua:''}],['registar_reclamacao',{p_nome:'',p_contacto:'',p_tipo:'__teste__',p_texto:''}],['registar_convite',{p_codigo:'zzzzzz'}],['admin_promo',{p_dias:-1}],['admin_definir_precos',{p_k:'x',p_promo:0,p_normal:0}],['admin_salvar_anuncio',{p_id:null,p_titulo:'',p_texto:'',p_cor:'amarelo',p_empresa:null,p_link:null,p_dias:1,p_ativo:true}],['preco_plano',{p_k:'basico'}]]){r=await T(()=>sb.rpc(fn,a));const f=r.error&&falta(r.error.message);add(!f,'Função '+fn,f?'Não existe ou sem permissão. Corre o SQL de reparo.':'')}
  r=await T(()=>sb.functions.invoke('push',{body:{action:'chave'}}));add(!r.error&&!!(r.data&&r.data.key),'Edge Function "push"',r.error?'Não está publicada ou deu erro. Publica-a no Supabase (Edge Functions) e vê os Logs.':'');
  r=await T(()=>sb.functions.invoke('verificar-comprovativo',{body:{pagamento_id:'x'}}));const st=r.error&&r.error.context&&r.error.context.status;add(!r.error||(!!st&&st!==404),'Edge Function "verificar-comprovativo"',(!r.error||(st&&st!==404))?'':'Não está publicada.');
  const sw=await T(()=>fetch('sw.js',{method:'HEAD',cache:'no-store'}));add(sw&&sw.ok,'Ficheiro sw.js no site',sw&&sw.ok?'':'Falta subir o sw.js (na mesma pasta do index.html).');
  const mf=await T(()=>fetch('manifest.json',{method:'HEAD',cache:'no-store'}));add(mf&&mf.ok,'Ficheiro manifest.json no site',mf&&mf.ok?'':'Falta subir o manifest.json e os ícones.');
  const rg=await T(()=>navigator.serviceWorker&&navigator.serviceWorker.getRegistration());add(rg&&!rg.error,'Service worker ativo neste aparelho',rg&&!rg.error?'':'Recarrega a página depois de subir o sw.js.');
  const np=('Notification' in window)?Notification.permission:'sem suporte';add(pushSuportado()&&np!=='denied','Notificações neste aparelho ('+np+')',np==='denied'?'Estão bloqueadas nas definições do site.':'');
  DIAGRUN=false;render()}
const diagHtml=()=>`<button class="ghost" data-a="go" data-v="mais">← Mais</button><h2>Diagnóstico do sistema</h2><div class="card"><small>Testa se o Supabase, as funções e os ficheiros do site estão certos. Não altera nada.</small><button class="pri" data-a="rodarDiag">${DIAGRUN?'A testar…':'Executar testes'}</button></div>`+(DIAG?`<div class="card">${DIAG.map(x=>`<div class="dg"><span>${x.ok?'✅':'❌'}</span><div><b>${esc(x.t)}</b>${x.h?`<small>${esc(x.h)}</small>`:''}</div></div>`).join('')||'<small>A testar…</small>'}</div>`:'');

/* ---------- Banner de cookies, instalação, erros globais ---------- */
(function(){try{if(localStorage.getItem('kx_ok'))return}catch(e){return}
  const b=document.createElement('div');b.id='ckb';b.className='ckb no-print';b.innerHTML='<span>🍪 Usamos apenas armazenamento essencial do navegador (sessão e preferências). Sem publicidade nem rastreio. <a href="#" id="ckl">Saber mais</a></span><button id="cko">Entendi</button>';document.body.appendChild(b);
  b.querySelector('#cko').onclick=()=>{try{localStorage.setItem('kx_ok','1')}catch(e){}b.remove()};
  b.querySelector('#ckl').onclick=e=>{e.preventDefault();LT='cookies';V={name:'termos'};render()}})();
addEventListener('beforeinstallprompt',e=>{e.preventDefault();DEFER=e});
addEventListener('appinstalled',()=>{DEFER=null});
addEventListener('offline',()=>toast('Sem ligação à internet.'));
addEventListener('online',()=>{toast('Ligação restabelecida ✅');try{pull().then(()=>render())}catch(e){}});
let ERRT=0;const erroGlobal=e=>{const m=String((e&&((e.reason&&e.reason.message)||e.message))||'');if(/ResizeObserver|Script error|AbortError|NotAllowedError|Failed to fetch|NetworkError|Load failed/i.test(m))return;if(Date.now()-ERRT<8000)return;ERRT=Date.now();console.error(e);toast('Algo correu mal. Se continuar, recarrega a página.')};
addEventListener('error',erroGlobal);addEventListener('unhandledrejection',erroGlobal);

/* ===== Promoção dos planos, publicidade, introdução, segurança ===== */
let PROMO={ate:0},PULLERR='',PULLT=0,INTRO=(()=>{try{return !localStorage.getItem('kx_intro')&&!LINK()&&!CONV()}catch(e){return false}})();
const PLANO_NORMAL={basico:7500,pro:15000,premium:35000},PLANO_PROMO={basico:7500,pro:15000,premium:35000},PLANO_MESES={basico:1,pro:1,premium:1};
/* Preços vêm da base de dados (a cobrança usa os mesmos). Se a base ainda não tem a promoção, mostra o preço atual sem promoção. */
PLANOS.forEach(p=>Object.assign(p,{basico:{n:'Pro',tag:'Recomendado',vp:'Para começar a crescer.',f:['Até 100 produtos','Até 3 motoboys','Pedidos, clientes e stock','Relatórios básicos','Loja online e marketplace','Kamba AI com limite de utilização']},pro:{n:'Business',tag:'',vp:'Para empresas com mais pedidos.',f:['Até 500 produtos','Até 10 motoboys','Stock e vendas','Relatórios','Entregas','Suporte prioritário']},premium:{n:'Enterprise',tag:'Desde',vp:'Para várias lojas ou necessidades próprias. Fala connosco.',f:['Produtos e motoboys sem limite','Condições à medida','Suporte dedicado']}}[p.k],{t:'1 mês',p:PLANO_NORMAL[p.k],m:0}));
function aplicarPlanos(rows){
  rows=rows||[];const novo=rows.length&&rows[0].preco_normal!==undefined,by={};rows.forEach(r=>by[r.k]=r);
  const ate=novo?rows.reduce((a,r)=>Math.max(a,r.promo_ate?Date.parse(r.promo_ate):0),0):0,ativa=ate>Date.now();PROMO={ate:ativa?ate:0};
  PLANOS.forEach(pl=>{const r=by[pl.k],m=PLANO_MESES[pl.k];
    if(novo&&r){pl.pn=r.preco_normal||PLANO_NORMAL[pl.k];pl.pp=r.preco;pl.promo=ativa&&r.preco<pl.pn;pl.p=pl.promo?r.preco:pl.pn}
    else if(r&&r.preco){pl.pn=r.preco;pl.pp=r.preco;pl.promo=false;pl.p=r.preco}
    else{pl.pn=pl.p;pl.pp=pl.p;pl.promo=false}
    pl.pm=Math.round(pl.p/m);pl.m=m>1?pl.pm:0});
}
const cdBoxes=ms=>{const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4),s=Math.floor(ms%6e4/1e3),p=n=>String(n).padStart(2,'0');return `<span><b>${p(d)}</b>dias</span><span><b>${p(h)}</b>h</span><span><b>${p(m)}</b>min</span><span><b>${p(s)}</b>seg</span>`};
const cdHtml=ate=>`<div class="cd" data-cd="${ate}" aria-live="off">${cdBoxes(Math.max(0,ate-Date.now()))}</div>`;
setInterval(()=>{if(document.hidden)return;document.querySelectorAll('[data-cd]').forEach(el=>{const t=+el.dataset.cd-Date.now();if(t<=0){if(!el.dataset.done){el.dataset.done='1';el.innerHTML='<span><b>Terminou</b></span>';try{aplicarPlanos((D&&D.planosRows)||[]);render()}catch(e){}}return}el.innerHTML=cdBoxes(t)})},1000);
const promoBanner=c=>PROMO.ate>Date.now()?`<div class="promo${c?' sm':''}"><div class="pt"><b>🔥 Mega promoção de lançamento</b><small>Preços especiais por tempo limitado. Depois sobem para ${PLANOS.map(p=>kz(p.pn)).join(' · ')}.</small></div>${cdHtml(PROMO.ate)}</div>`:'';
const planosHtml=c=>(c?`<div class="trial">🎁 <b>Starter grátis</b> e 14 dias de teste do plano Pro.</div>`:'')+promoBanner()+PLANOS.map(p=>{const pm=p.pm||p.p,poup=p.k==='basico'?0:Math.round((1-pm/PLANOS[0].p)*100);
  return `<div class="plan ${p.k}">${p.tag?`<span class="ribbon">${p.tag}</span>`:''}<div class="row"><div><b>${p.n}</b><small>${p.t}</small></div><div class="price">${p.promo?`<s class="was">${kz(p.pn)}</s>`:''}${kz(p.p)}</div></div>${p.m?`<small>≈ ${kz(p.m)} por mês${poup>=5?` · <b class="poup">poupas ${poup}% face ao Básico</b>`:''}</small>`:''}${p.promo?`<small class="promotag">🔥 Preço de lançamento</small>`:''}<ul>${p.f.map(x=>`<li>${x}</li>`).join('')}</ul><div class="vipb">👑 Bónus VIP: ${p.vip}</div>${p.vp?`<small class="porque">💡 ${p.vp}</small>`:''}${c?'':`<button class="pri ${p.k==='pro'?'sun':''}" data-a="plano" data-v="${p.k}">Escolher ${p.n}</button>`}</div>`}).join('');
const promoTopo=u=>(u.role==='empresa'&&V.name==='home')?promoBanner(true):'';

/* ---------- Publicidade ---------- */
const adsAtivos=()=>(D.anuncios||[]).filter(a=>a.ativo&&(!a.fim||Date.parse(a.fim)>Date.now())&&(!a.inicio||Date.parse(a.inicio)<=Date.now()));
const adCard=(a,previa)=>`<div class="ad c-${esc(a.cor)}"><span class="adl">Publicidade</span><b>${esc(a.titulo)}</b>${a.texto?`<small>${esc(a.texto)}</small>`:''}${previa?'':(a.empresa_id&&E(a.empresa_id).id?`<button class="pri sm" style="width:auto" data-a="go" data-v="loja" data-id="${a.empresa_id}">Ver loja</button>`:(a.link?`<a class="pri sm" style="display:inline-block;text-decoration:none" href="${esc(a.link)}" target="_blank" rel="noopener noreferrer">Saber mais</a>`:''))}</div>`;
const adsSlot=u=>{if(u.role!=='cliente'||V.name!=='home')return '';const L=adsAtivos();return L.length?`<div class="ads no-print" aria-label="Publicidade">${L.map(a=>adCard(a)).join('')}</div>`:''};
const anunciosAdm=()=>{const L=D.anuncios||[],agora=Date.now();return `<button class="ghost" data-a="go" data-v="mais">← Mais</button><div class="dtop"><h2 style="margin:0">Publicidade</h2><button class="pri sun sm" style="width:auto" data-a="admNovoAnuncio">+ Novo anúncio</button></div><div class="card"><small>Os anúncios aparecem como carrossel “Publicidade” no ecrã inicial dos clientes. Podes ligar um anúncio a uma loja.</small></div>`+(L.length?L.map(a=>{const exp=a.fim&&Date.parse(a.fim)<agora,st=!a.ativo?'Pausado':exp?'Expirado':'Ativo';return `<div class="card">${adCard(a,true)}<div class="row" style="margin-top:8px;gap:8px;flex-wrap:wrap"><span class="tag ${st==='Ativo'?'entregue':'novo'}">${st}</span><small>${a.fim?'até '+dataC(Date.parse(a.fim)):'sem data de fim'}</small></div><div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><button class="ghost sm" style="width:auto;margin:0" data-a="admAnuncio" data-id="${a.id}" data-v="editar">✏️ Editar</button><button class="ghost sm" style="width:auto;margin:0" data-a="admAnuncio" data-id="${a.id}" data-v="alternar">${a.ativo?'⏸️ Pausar':'▶️ Ativar'}</button><button class="dan" data-a="admAnuncio" data-id="${a.id}" data-v="apagar">🗑️ Apagar</button></div></div>`}).join(''):'<p class="empty">Ainda não criaste anúncios.</p>')};
function salvarAnuncio(id,t,x,c,emp,link,dias,ativo){sb.rpc('admin_salvar_anuncio',{p_id:id,p_titulo:t,p_texto:x,p_cor:c,p_empresa:emp,p_link:link,p_dias:dias,p_ativo:ativo}).then(r=>{if(r.error)return toast('Erro: '+r.error.message);toast('Anúncio guardado ✅');pull().then(()=>render())})}
const planosAdm=()=>{const ate=PROMO.ate;
  return `<button class="ghost" data-a="go" data-v="mais">← Mais</button><h2>Planos e promoção</h2><div class="card"><b>Promoção de lançamento</b>${ate>Date.now()?`<small>Termina em:</small>${cdHtml(ate)}<small>${new Date(ate).toLocaleString('pt-PT')}</small>`:'<small>Não há promoção ativa. Os planos estão ao preço normal.</small>'}<button class="ghost" data-a="admPromo">⏱️ Definir a duração da promoção</button></div>
<div class="card"><b>Preços</b>${PLANOS.map(p=>`<div class="rline"></div><div class="row"><div><b>${p.n}</b><small>${p.t}</small></div><div style="text-align:right"><b>${kz(p.p)}</b>${p.promo?`<small>normal: ${kz(p.pn)}</small>`:''}</div></div><button class="ghost sm" style="width:auto;margin:6px 0 0" data-a="admPreco" data-k="${p.k}">Alterar preços do ${p.n}</button>`).join('')}</div>
<div class="card"><small>Quando a promoção acaba, o preço normal passa a valer sozinho, no site e na cobrança. Para a promoção, o preço atual é o de lançamento.</small></div>`};

/* ---------- Introdução (antes de entrar ou criar conta) ---------- */
const ILU={
 loja:'<svg viewBox="0 0 96 96" aria-hidden="true"><rect x="14" y="40" width="68" height="40" rx="6" fill="#fff" stroke="#0F1512" stroke-width="3"/><path d="M10 40l8-22h60l8 22z" fill="#FFC21A" stroke="#0F1512" stroke-width="3" stroke-linejoin="round"/><rect x="40" y="54" width="16" height="26" rx="3" fill="#2457F5"/><rect x="20" y="52" width="14" height="12" rx="2" fill="#DCEBFF"/><rect x="62" y="52" width="14" height="12" rx="2" fill="#DCEBFF"/></svg>',
 pino:'<svg viewBox="0 0 96 96" aria-hidden="true"><rect x="8" y="14" width="80" height="68" rx="12" fill="#E2EEE2"/><path d="M8 56l30-16 24 12 26-14" fill="none" stroke="#fff" stroke-width="6"/><path d="M48 18c-10 0-17 7-17 16 0 13 17 30 17 30s17-17 17-30c0-9-7-16-17-16z" fill="#C23B27" stroke="#0F1512" stroke-width="3"/><circle cx="48" cy="34" r="6" fill="#fff"/></svg>',
 moto:'<svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="26" cy="68" r="12" fill="#fff" stroke="#0F1512" stroke-width="4"/><circle cx="72" cy="68" r="12" fill="#fff" stroke="#0F1512" stroke-width="4"/><path d="M26 68l14-26h22l10 26M40 42l-6-12h-8M56 42l4-14h12" fill="none" stroke="#0F1512" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><rect x="40" y="22" width="22" height="18" rx="4" fill="#FFC21A" stroke="#0F1512" stroke-width="3"/></svg>',
 estrela:'<svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="34" fill="#E8F7EE"/><path d="M48 22l8.5 17.2 19 2.8-13.7 13.4 3.2 18.9L48 65.4 31 74.3l3.2-18.9L20.5 42l19-2.8z" fill="#FFC21A" stroke="#0F1512" stroke-width="3" stroke-linejoin="round"/></svg>'};
const introView=()=>`<div class="ob"><div class="obs" id="obs">${[['store','Escolhe a loja','Vê catálogos com fotos e preços, num só lugar.'],['pin','Marca o local exato','Aponta no mapa onde queres receber.'],['moto','Acompanha em tempo real','Segue o motoboy até à tua porta.'],['shield','Ajuda sempre à mão','Kamba AI ou a nossa equipa esclarecem as dúvidas.']].map(x=>`<section><div class="obi">${SVGI(x[0])}</div><h1>${x[1]}</h1><p>${x[2]}</p></section>`).join('')}</div><div class="obd"><i class="on"></i><i></i><i></i><i></i></div><button class="pri sun" data-a="introCriar">Criar conta grátis</button><button class="ghost" data-a="introEntrar">Já tenho conta</button></div>`;

/* ---------- Segurança da conta ---------- */
const segCard=u=>`<div class="card"><b>🔑 Segurança</b><small>Usa uma senha forte (8+ caracteres, com letras e números) e nunca a partilhes. Para ajudar alguém, cria uma conta de teste em vez de dar a tua.</small><input id="np1" type="password" autocomplete="new-password" placeholder="Nova senha"><input id="np2" type="password" autocomplete="new-password" placeholder="Repete a nova senha"><button class="ghost" data-a="mudarSenha">Alterar senha</button></div>`;

const adminHtml=u=>{const v=V.name,pg=D.pags||[];
  if(v==='planosAdm')return planosAdm();
  if(v==='anunciosAdm')return anunciosAdm();
  if(v==='reclam')return reclamAdm();
  if(v==='legalcheck')return legalCheck();
  if(v==='diag')return diagHtml();
  if(v==='contaVer')return contaVer(V.id);
  if(v==='pedidosAdm')return pedidosAdm();
  if(v==='avisos')return avisosHtml();
  if(v==='mais')return maisHtml();
  if(v==='logs')return logsHtml();
  if(v==='empresas')return empresasTodas();
  if(v==='contas')return contasHtml();
  if(v==='suporteVer'){const uid=V.id,alvo=E(uid);return `<button class="ghost" data-a="go" data-v="suporteAdm">← Voltar</button><h2>${esc(alvo.nome||'Conta')}</h2><small class="hint">${({cliente:'Cliente',empresa:'Empresa',motoboy:'Motoboy'})[alvo.role]||''} · ${esc(alvo.tel||'')}</small>${suporteBox(uid)}`}
  if(v==='suporteAdm'){const ids=[...new Set((D.suporte||[]).map(m=>m.user_id))];
    const linhas=ids.map(uid=>{const ms=suporteMsgs(uid),last=ms[ms.length-1],alvo=E(uid);return{uid,last,nome:alvo.nome||'Conta',role:alvo.role}}).sort((a,b)=>(b.last?b.last.t:0)-(a.last?a.last.t:0));
    return `<h2>Conversas de suporte</h2>`+(linhas.length?linhas.map(x=>`<div class="card row" data-a="go" data-v="suporteVer" data-id="${x.uid}" style="cursor:pointer"><div><b>${esc(x.nome)}</b><small>${({cliente:'Cliente',empresa:'Empresa',motoboy:'Motoboy'})[x.role]||''}</small><small>${x.last?esc(x.last.txt.slice(0,48)):''}</small></div><span>›</span></div>`).join(''):'<p class="empty">Ainda sem conversas de suporte.</p>')}
  if(v==='cupoes')return cuponsAdmin();
  if(v==='avalia'){const rs=(D.revs||[]).filter(r=>r.tipo==='plataforma').slice().reverse();return `<h2>Opiniões da plataforma</h2>`+(rs.length?rs.map(r=>`<div class="card"><div class="row"><b>${esc(nomeDe(r.de))}</b><span style="color:#FFB800">${'★'.repeat(r.nota||0)}</span></div><small>${esc(r.texto||'')}</small>${r.falta?`<small><b>Falta:</b> ${esc(r.falta)}</small>`:''}</div>`).join(''):'<p class="empty">Ainda sem opiniões.</p>')}
  if(v==='hist')return dashAdmin();
  const card=p=>{const pl=PLANOS.find(x=>x.k===p.plano)||{},aberto=['pendente','analise'].includes(p.estado);return `<div class="card"><div class="row"><b>${esc(nomeDe(p.emp_id))}</b><span class="tag ${p.estado==='pago'?'entregue':p.estado==='cancelado'?'recusado':'novo'}">${({pendente:'Aguarda',analise:'Em análise',pago:'Pago',cancelado:'Recusado'})[p.estado]}</span></div><small>${pl.n} · ${pl.t} · <b>${kz(p.valor)}</b> · ${esc(p.metodo||'')}${p.cupao?' · cupão '+esc(p.cupao):''}</small><small>Ref: <b>${esc(p.ref)}</b></small>${p.ia?`<small>🤖 ${esc(p.ia.decisao==='pago'?'Aprovado pela IA: ':p.ia.decisao==='cancelado'?'Recusado pela IA: ':'IA pede análise: ')+esc(p.ia.motivo||'')}</small>`:''}${p.comprovativo?`<button class="ghost" data-a="verComp" data-path="${esc(p.comprovativo)}">🧾 Ver comprovativo</button>`:'<small>Sem comprovativo ainda.</small>'}${aberto?`<div class="row" style="gap:8px;margin-top:8px"><button class="pri sun" data-a="admConf" data-id="${p.id}">Confirmar</button><button class="dan" data-a="admRec" data-id="${p.id}">Recusar</button></div>`:''}</div>`};
  const pend=pg.filter(p=>['pendente','analise'].includes(p.estado)).slice().reverse(),feitos=pg.filter(p=>!['pendente','analise'].includes(p.estado)).slice().reverse().slice(0,10);
  return empresasPend()+`<h2>Pagamentos</h2>`+(pend.length?pend.map(card).join(''):'<p class="empty">Sem pagamentos pendentes.</p>')+(feitos.length?`<h3 class="sec">Recentes</h3>`+feitos.map(card).join(''):'')};
const authViewOld=()=>`<div class="auth">${capa()}
${LINK()&&E(LINK()).nome?`<div class="card"><b>${esc(E(LINK()).nome)}</b><small>Entra ou cria a tua conta para fazer o pedido.</small></div>`:''}<div class="card">${reg?`<input id="nome" placeholder="Nome (ou nome da empresa)"><input id="tel" type="tel" placeholder="Telefone (ex: 923 000 000)"><input id="cv" placeholder="Código de convite (opcional)" value="${CONV()}"><label class="row" style="gap:8px;justify-content:flex-start;margin:2px 0 10px;font-size:14px"><input id="termos" type="checkbox" style="width:auto;margin:0"> <span>Tenho 18 anos ou mais e aceito os <b data-a="legal" data-v="termos" style="text-decoration:underline">Termos de Uso</b> e a <b data-a="legal" data-v="privacidade" style="text-decoration:underline">Política de Privacidade</b>, incluindo o tratamento dos meus dados pessoais.</span></label>${LINK()?'<input type="hidden" id="role" value="cliente">':'<select id="role"><option value="cliente">Sou cliente</option><option value="empresa">Sou empresa</option></select>'}`:''}
<input id="email" type="email" placeholder="Email"><input id="senha" type="password" placeholder="Senha (mín. 8, com letras e números caracteres)">
<button class="pri" data-a="${reg?'register':'login'}">${reg?'Criar conta':'Entrar'}</button>
<button class="ghost" data-a="toggleReg">${reg?'Já tenho conta':'Criar conta nova'}</button>${reg?'':'<button class="ghost" data-a="esqueci">Esqueci a minha senha</button><button class="ghost" data-a="go" data-v="termos">Termos e privacidade</button>'}</div>${landing()}<h3 class="sec">Para empresas</h3>${planosHtml(true)}${contactosHtml()}
</div>`;

const IC={pedidosAdm:'M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z',avisos:'M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z',mais:'M6 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm12 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-6 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z',empresas:'M12 7V3H2v18h20V7H12zM10 19H4v-2h6v2zm0-4H4v-2h6v2zm0-4H4V9h6v2zm10 8h-8V9h8v10zm-2-8h-4v2h4v-2zm0 4h-4v2h4v-2z',contas:'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',cupoes:'M21.41 11.58l-9-9C12.05 2.22 11.55 2 11 2H4c-1.1 0-2 .9-2 2v7c0 .55.22 1.05.59 1.42l9 9c.36.36.86.58 1.41.58.55 0 1.05-.22 1.41-.59l7-7c.37-.36.59-.86.59-1.41 0-.55-.23-1.06-.59-1.42zM5.5 7C4.67 7 4 6.33 4 5.5S4.67 4 5.5 4 7 4.67 7 5.5 6.33 7 5.5 7z',home:'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',pedidos:'M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z',produtos:'M20 6h-4V4c0-1.1-.9-2-2-2h-4c-1.1 0-2 .9-2 2v2H4c-1.1 0-2 .9-2 2v11c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zM10 4h4v2h-4V4z',equipa:'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',hist:'M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z',suporteAdm:'M20 2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h4l4 4 4-4h4c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-8 11H8v-2h4v2zm4-4H8V7h8v2z',planos:'M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z',avalia:'M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z',mapa:'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 1 0 5z'};
const navs={cliente:[['home','Empresas'],['mapa','Mapa'],['pedidos','Meus pedidos']],empresa:[['home','Pedidos'],['produtos','Produtos'],['equipa','Equipa'],['avalia','Avaliações'],['planos','Planos']],motoboy:[['home','Entregas'],['hist','Histórico']],admin:[['hist','Resumo'],['home','Pagamentos'],['contas','Contas'],['pedidosAdm','Pedidos'],['avisos','Avisos'],['mais','Mais']]};

function orderCard(o,u){const chatBtn=['cancelado','recusado'].includes(o.estado)?'':`<button class="ghost" data-a="go" data-v="chat" data-id="${o.id}">💬 Conversa</button>`;
  const its=o.items.map(i=>`${i.q}× ${esc(i.nome)}`).join(', ');
  let act='';
  if(u.role==='cliente'&&o.estado==='novo')act=`<button class="dan" data-a="cancelar" data-id="${o.id}">Cancelar pedido</button>`;if(u.role==='cliente'&&o.estado==='entregue')act=(o.nota?`<small>Avaliaste ${'★'.repeat(o.nota)} · obrigado!</small>`:`<button class="pri sun" data-a="go" data-v="avaliar" data-id="${o.id}">⭐ Avaliar</button>`)+` <button class="ghost sm" style="width:auto;margin:4px 0 0" data-a="go" data-v="recibo" data-id="${o.id}">🧾 Ver recibo</button>`;if(u.role==='cliente'&&ATIVOS.includes(o.estado))act=`<button class="pri sm" data-a="go" data-v="track" data-id="${o.id}">Acompanhar</button>`;
  if(u.role==='empresa'){
    if(o.estado==='novo')act=`<button class="pri sm" data-a="aceitar" data-id="${o.id}">Aceitar</button> <button class="dan" data-a="recusar" data-id="${o.id}">Recusar</button>`;
    if(o.estado==='aceite'){const ms=D.users.filter(x=>x.role==='motoboy'&&x.empId===u.id);
      act=ms.length?`<select id="m-${o.id}">${ms.map(m=>`<option value="${m.id}">${esc(m.nome)} · ${lblM(m)}</option>`).join('')}</select><button class="pri sm" data-a="atribuir" data-id="${o.id}">Atribuir motoboy</button>`:'<small>Cria um motoboy no separador Motoboys.</small>'}
    if(o.motoId)act+=`<small>Motoboy: ${esc(nomeDe(o.motoId))}</small>`;
    if(o.estado==='entregue')act+=`<button class="ghost sm" style="width:auto;margin:6px 0 0" data-a="go" data-v="recibo" data-id="${o.id}">🧾 Ver recibo</button>`;
  }
  if(u.role==='motoboy')act=`<button class="pri sm" data-a="go" data-v="rota" data-id="${o.id}">Abrir entrega</button>`;
  const quem=u.role==='cliente'?nomeDe(o.empId):nomeDe(o.cliId);
  return `<div class="card o-${o.estado}"><div class="row"><b>${esc(quem)}</b><span class="tag ${o.estado}">${ES[o.estado]}</span></div><small>${its}</small><p style="margin:6px 0"><b>${kz(o.total)}</b> <small style="display:inline">${esc(o.pag||'')}</small></p>${o.ref?`<small>Ref: ${esc(o.ref)}</small>`:''}${u.role==='empresa'&&['novo','aceite',...ATIVOS].includes(o.estado)?contacto(o.cliId):''}${act}${chatBtn}</div>`;
}

const NOORD='<button class="ghost" data-a="go" data-v="home">Voltar</button><p class="empty">Este pedido já não está disponível.</p>';
function body(u){
  const v=V.name;
  if(v==='resumoEmp'&&u.role==='empresa')return dashEmpresa(u);
  if(v==='perfil')return perfilHtml(u);
  if(v==='termos')return '<button class="ghost" data-a="go" data-v="home">← Voltar</button>'+termosBody();
  if(v==='recibo'){const o=ord(V.id);return o?reciboHtml(o):'<p class="empty">Recibo não encontrado.</p>'}
  if(v==='chat'){const o=ord(V.id);if(!o)return '<p class="empty">Este pedido já não está disponível.</p>';const outro=u.role==='cliente'?(o.motoId||o.empId):o.cliId;return `<button class="ghost" data-a="go" data-v="${u.role==='cliente'?'pedidos':'home'}">Voltar</button><h2>Conversa</h2><small class="hint">Pedido de ${esc(nomeDe(o.cliId))} · ${esc(nomeDe(o.empId))}${o.motoId?' · Motoboy: '+esc(nomeDe(o.motoId)):''}</small>${outro?contacto(outro):''}${chatBox(o,u.role)}`}
  if(u.role==='admin')return adminHtml(u);
  if(u.role==='cliente'){
    if(v==='home')return `<h2>Empresas</h2><input id="busca" class="busca" placeholder="🔍 Pesquisar empresa…" value="${esc(SEARCH)}">${catChips()}<div id="lista">${listaEmp()}</div>${destaques()}`;
    if(v==='loja'){const todos=D.products.filter(p=>p.empId===V.id),cats=[...new Set(todos.map(p=>p.categoria).filter(Boolean))];
      const ps=todos.filter(p=>!PCATF||p.categoria===PCATF);const t=cart.reduce((s,i)=>s+i.preco*i.q,0);
      const pcard=p=>`<div class="gcard ${p.stock===0?'esgotado':''}" data-a="go" data-v="produto" data-id="${p.id}">${p.img?`<img class="gimg" src="${esc(p.img)}" loading="lazy" alt="">`:'<div class="gimg ph">📦</div>'}${p.stock===0?'<span class="tag novo" style="position:absolute;margin:8px;background:#C23B27;color:#fff">Esgotado</span>':''}<div class="gbody"><b>${esc(p.nome)}</b><span class="gprice">${kz(p.preco)}</span></div></div>`;
      const chips=cats.length?`<div class="parc" style="padding:2px 2px 10px">${['Todos',...cats].map(c=>`<button class="pill ${((c==='Todos'&&!PCATF)||PCATF===c)?'on':''}" data-a="prodCatPick" data-v="${c==='Todos'?'':esc(c)}">${esc(c)}</button>`).join('')}</div>`:'';
      return `<button class="ghost" data-a="go" data-v="home">Voltar</button><h2 class="lh">${avatar(E(V.id))} ${esc(nomeDe(V.id))}</h2>${E(V.id).aberta===false||!ativa(V.id)?'<div class="card"><b>Loja indisponível</b><small>Volta mais tarde.</small></div>':`<p class="hint">Taxa de entrega: ${kz(E(V.id).taxa||0)} · Preços em Kz, com IVA quando aplicável</p>`}${chips}`+(ps.length?`<div class="grid2">${ps.map(pcard).join('')}</div>`:'<p class="empty">Nenhum produto nesta categoria.</p>')+
      (cart.length?`<div class="card"><b>Pedido</b>${cart.map(i=>`<div class="row"><span>${i.q}× ${esc(i.nome)}</span><button class="dan sm" data-a="rem" data-id="${i.pid}">Tirar</button></div>`).join('')}<small id="txest">Entrega: ${kz(E(V.id).taxa||0)}${E(V.id).taxaKm?' (estimativa, confirma-se no mapa)':''}</small><p><b>Total ${kz(t+(E(V.id).taxa||0))}</b></p><button class="pri" data-a="go" data-v="local">Escolher local de entrega</button></div>`:'')}
    if(v==='produto'){const p=D.products.find(x=>x.id===V.id);if(!p)return '<p class="empty">Produto não encontrado.</p>';
      const esgotado=p.stock===0;
      return `<button class="ghost" data-a="go" data-v="loja" data-id="${p.empId}">Voltar à loja</button>${p.img?`<img class="pdimg" src="${esc(p.img)}" alt="">`:''}<h2 style="margin:0 0 4px">${esc(p.nome)}</h2>${p.categoria?`<p class="hint" style="margin:0 0 4px">🏷️ ${esc(p.categoria)}</p>`:''}<p class="hint" style="margin:0 0 10px">${esc(p.descr||'Sem descrição.')}</p><p style="font-size:24px;font-weight:800;margin:0 0 6px">${kz(p.preco)}</p>${esgotado?'<p style="color:#C23B27;font-weight:700;margin:0 0 14px">Esgotado</p><button class="ghost" disabled>Indisponível</button>':(p.stock!=null&&p.stock<=3?`<p class="hint" style="margin:0 0 14px">Só restam ${p.stock} unidades</p>`:'<div style="margin-bottom:14px"></div>')+`<button class="pri sun" data-a="add" data-id="${p.id}">Adicionar ao pedido</button>`}`}
    if(v==='local')return `<button class="ghost" data-a="go" data-v="loja" data-id="${cartEmp}">Voltar</button><h2>Onde entregamos?</h2><div id="map" class="map"></div><button class="ghost" data-a="gps">Usar a minha localização</button><p id="pk" class="hint">Toca no mapa para marcar o ponto exato.</p><input id="rf" placeholder="Referência (ex: portão azul, 2º andar)"><select id="pg"><option>Dinheiro na entrega</option><option>Multicaixa Express</option><option>TPA na entrega</option></select><button class="pri sun" data-a="confirmar">Confirmar pedido</button>`;
    if(v==='pedidos'){const os=D.orders.filter(o=>o.cliId===u.id).reverse();return '<h2>Meus pedidos</h2>'+(os.length?os.map(o=>orderCard(o,u)).join(''):'<p class="empty">Ainda não fizeste nenhum pedido.</p>')}
    if(v==='avaliar'){const o=ord(V.id);if(!o)return NOORD;return `<button class="ghost" data-a="go" data-v="pedidos">Voltar</button><h2>Avaliar</h2>${stars('emp','Empresa · '+esc(nomeDe(o.empId)))}<input id="ce" placeholder="O que achaste da empresa?">${o.motoId?stars('moto','Motoboy · '+esc(nomeDe(o.motoId)))+'<input id="cm2" placeholder="Comentário sobre o motoboy">':''}${stars('plat','Plataforma Kamba Express')}<input id="cp" placeholder="A tua opinião sobre a plataforma"><input id="cf" placeholder="O que falta na plataforma?"><button class="pri sun" data-a="enviarAv">Enviar avaliação</button>`}
    if(v==='mapa')return `<h2>Empresas no mapa</h2><div id="map" class="map" style="height:60vh"></div><p class="hint">Toca num marcador para ver a loja. As empresas aparecem aqui quando marcam a localização.</p>`;
    if(v==='track'){const o=ord(V.id);if(!o)return NOORD;return `<button class="ghost" data-a="go" data-v="pedidos">Voltar</button><h2 id="st">${ES[o.estado]}</h2><div id="sp">${stepper(o)}</div><div class="card" style="margin-bottom:12px"><b>Painel da viagem</b><div class="stat" style="margin-top:8px"><div><b>${kz(o.total)}</b><small>valor</small></div><div><b id="ri2">–</b><small>distância</small></div><div><b>${etaTxt(o).replace('Chega em cerca de ','').replace('.','')||'–'}</b><small>tempo</small></div></div></div><p id="ri" class="hint" style="margin:0 0 4px"></p><p id="diag" class="hint" style="margin:0 0 8px">${diagCli(o)}</p><button class="ghost" data-a="recentrar" style="margin-bottom:10px">📍 Calibrar / centrar mapa</button><p class="hint" style="margin:0 0 10px">${o.motoId?'Motoboy: '+esc(nomeDe(o.motoId))+'. O ponto azul é ele no mapa.':''}</p><div id="map" class="map"></div>${contacto(o.motoId)}${chatBox(o,'cliente')}`}
  }
  if(u.role==='empresa'){
    if(v==='home'){const os=D.orders.filter(o=>o.empId===u.id).reverse();const hoje=os.filter(o=>new Date(o.criado||0).toDateString()===new Date().toDateString());
      const grp=[['🆕 Novos, por aceitar',os.filter(o=>o.estado==='novo')],['✅ Aceites, a preparar',os.filter(o=>o.estado==='aceite')],['🛵 Em entrega',os.filter(o=>ATIVOS.includes(o.estado))],['📦 Entregues',os.filter(o=>o.estado==='entregue')],['🚫 Recusados / cancelados',os.filter(o=>['recusado','cancelado','falhou'].includes(o.estado))]];
      const secs=grp.filter(([,l])=>l.length).map(([t,l])=>`<h3 class="sec">${t} (${l.length})</h3>`+l.map(o=>orderCard(o,u)).join('')).join('');
      return `<div class="row"><h2>Pedidos</h2><button class="ghost sm" style="width:auto;margin:0" data-a="aberta">${u.aberta===false?'Loja fechada':'Loja aberta'}</button></div>${u.aprovada===false?(u.motivo?`<div class="trial lock">❌ Cadastro recusado: ${esc(u.motivo)}. Corrige os dados e fala connosco.</div>`:'<div class="trial warn">⏳ A tua conta está em verificação. Assim que for aprovada, a loja aparece aos clientes.</div>'):''}${beneficios(u)}${statusPlano(u)}<div class="card"><b>Link da tua loja</b><small>Envia ao cliente no WhatsApp. Ele cria conta, escolhe os produtos e marca o local.</small><button class="pri sun" style="margin-top:10px" data-a="wa">Enviar por WhatsApp</button><button class="ghost" data-a="copiar">Copiar link</button></div><div class="stat"><div><b>${hoje.length}</b><small>hoje</small></div><div><b>${os.filter(o=>o.estado==='entregue').length}</b><small>entregues</small></div><div><b>${kz(os.filter(o=>o.estado==='entregue').reduce((t,o)=>t+o.total,0))}</b><small>faturado</small></div></div>`+(os.length?secs:'<p class="empty">Sem pedidos por agora. Os novos aparecem aqui sozinhos.</p>')}
    if(v==='produtos'){const ps=D.products.filter(p=>p.empId===u.id);
      return `<h2>Produtos</h2><div class="card"><b>Taxa de entrega</b><small>Taxa base, mais um valor por km se a loja tiver a localização marcada (em Perfil). Sem localização marcada, cobra-se só a taxa base.</small><div class="row" style="margin-top:8px;gap:8px"><input id="tx" type="number" inputmode="numeric" value="${u.taxa||0}" placeholder="Base (Kz)" style="margin:0"><input id="txk" type="number" inputmode="numeric" value="${u.taxaKm||0}" placeholder="Por km (Kz)" style="margin:0"></div><button class="pri sm" data-a="taxa" style="margin-top:8px">Guardar</button></div><div class="card"><input id="pn" placeholder="Nome do produto"><input id="pd" placeholder="Descrição (ingredientes, tamanho…)"><input id="pcat" placeholder="Categoria (ex: Bebidas, Pratos)"><div class="row" style="gap:8px"><input id="pp" type="number" inputmode="numeric" placeholder="Preço em Kz" style="margin:0"><input id="pst" type="number" inputmode="numeric" placeholder="Stock (vazio = ilimitado)" style="margin:0"></div><label class="row" style="gap:8px;justify-content:flex-start;margin:10px 0;font-size:14px"><input id="pdest" type="checkbox" style="width:auto;margin:0"> <span>⭐ Destacar este produto na página inicial</span></label><label class="ghost" style="display:block;text-align:center;margin:0 0 10px">📷 Escolher foto<input id="pf" type="file" accept="image/*" hidden></label><small id="pfn"></small><button class="pri" data-a="addProd">Guardar produto</button></div>`+ps.map(p=>`<div class="card row">${pinfo(p)}<div><small>${p.categoria?'🏷️ '+esc(p.categoria)+' · ':''}${p.stock==null?'Stock ilimitado':p.stock===0?'<b style="color:#C23B27">Esgotado</b>':p.stock<=3?'<b style="color:#C9830A">Só '+p.stock+' em stock</b>':'Stock: '+p.stock}${p.destaque?' · ⭐ Em destaque':''}</small><button class="dan" data-a="delProd" data-id="${p.id}" style="margin-top:6px">Apagar</button></div></div>`).join('')}
    if(v==='pagar')return pagarHtml(u);
    if(v==='avalia'){const rs=D.revs.filter(r=>r.alvo===u.id&&r.tipo==='empresa');const m=rs.length?(rs.reduce((t,r)=>t+r.nota,0)/rs.length).toFixed(1):'–';
      return `<h2>Avaliações</h2><div class="stat"><div><b>${m}</b><small>média</small></div><div><b>${rs.length}</b><small>avaliações</small></div><div><b>${D.orders.filter(o=>o.empId===u.id&&o.estado==='entregue').length}</b><small>entregas</small></div></div>`+(rs.length?rs.slice().reverse().map(r=>`<div class="card"><div class="row"><b>${esc(nomeDe(r.de))}</b><span style="color:#FFB800">${'★'.repeat(r.nota)}</span></div><small>${esc(r.texto||'')}</small></div>`).join(''):'<p class="empty">Ainda sem avaliações.</p>')+`<h3 class="sec">Opinião sobre a plataforma</h3>${stars('plat','Como avalias o Kamba Express?')}<input id="cp" placeholder="A tua opinião"><input id="cf" placeholder="O que falta na plataforma?"><button class="pri" data-a="enviarPlat">Enviar</button>`}
    if(v==='planos')return `<h2>Planos</h2>${statusPlano(u)}${resgateHtml()}${(D.pags||[]).filter(p=>['pendente','analise'].includes(p.estado)||(p.estado==='cancelado'&&Date.now()-Date.parse(p.created_at)<2*864e5)).map(pagCard).join('')}${planosHtml(false)}`;
    if(v==='equipa'){const ms=D.users.filter(x=>x.role==='motoboy'&&x.empId===u.id);
      return `<h2>Equipa</h2><div id="map" class="map" style="height:46vh;min-height:280px"></div><div class="card"><input id="mn" placeholder="Nome do motoboy"><input id="mt" type="tel" placeholder="Telefone"><select id="mv">${Object.entries(VEICULOS).map(([k,v])=>`<option value="${k}">${v.ic} ${v.n}</option>`).join('')}</select><input id="me" type="email" placeholder="Email de login"><input id="ms" type="password" placeholder="Senha (mín. 8, com letras e números)"><button class="pri" data-a="addMoto">Criar motoboy</button></div>`+ms.map(m=>`<div class="card"><div class="row"><b>${esc(m.nome)}</b>${chip(m)}</div><small>${esc(m.tel||'')} · ${VEICULOS[m.veiculo||'moto'].ic} ${VEICULOS[m.veiculo||'moto'].n}</small>${contacto(m.id)}</div>`).join('')}
  }
  if(u.role==='motoboy'){
    if(v==='home'){const os=D.orders.filter(o=>o.motoId===u.id&&ATIVOS.includes(o.estado));return `<h2>As minhas entregas</h2><div class="card row"><div><b>${lblM(u)}</b><small>${stM(u)==='entrega'?'A entregar agora':'Toca para mudar o teu estado'}</small></div><button class="pri sun sm" data-a="disp">${u.status==='disponivel'?'Ficar indisponível':'Ficar disponível'}</button></div>`+(os.length?os.map(o=>orderCard(o,u)).join(''):'<p class="empty">Nenhuma entrega atribuída. Quando a empresa te atribuir uma, aparece aqui.</p>')}
    if(v==='hist'){const os=D.orders.filter(o=>o.motoId===u.id&&['entregue','falhou'].includes(o.estado)).reverse();return `<h2>Histórico</h2><div class="card"><b>${os.filter(o=>o.estado==='entregue').length}</b> entregas concluídas</div>`+(os.length?os.map(o=>orderCard(o,{role:'x'})).join(''):'<p class="empty">Ainda não concluíste entregas.</p>')}
    if(v==='rota'){const o=ord(V.id);if(!o)return NOORD;return `<button class="ghost" data-a="go" data-v="home">Voltar</button><h2>Entrega para ${esc(nomeDe(o.cliId))}</h2><button class="ghost" data-a="recentrar" style="margin-bottom:10px">📍 Calibrar / centrar mapa</button><div id="map" class="map"></div>
      <div class="card" style="margin-bottom:12px"><b>Painel da viagem</b><div class="stat" style="margin-top:8px"><div><b>${kz(o.total)}</b><small>valor</small></div><div><b id="ri2">–</b><small>distância</small></div><div><b>${etaTxt(o).replace('Chega em cerca de ','').replace('.','')||'–'}</b><small>tempo</small></div></div></div><p id="ri" class="hint"></p><p id="diag" class="hint">${diagMoto()}</p><div class="card"><b>Estado da entrega</b><p><span class="tag ${o.estado}">${ES[o.estado]}</span> <b>${etaTxt(o)}</b></p>
      <button class="ghost" data-a="est" data-v="recolhido">1. Recolhi o pedido</button>
      <button class="pri" style="margin-top:8px" data-a="iniciar">2. Em trânsito (ligar GPS)</button>
      <p class="hint" style="margin:10px 0 4px">Avisar o cliente: chego em</p><div class="row" style="justify-content:flex-start;flex-wrap:wrap">${[5,10,15,20,30].map(m=>`<button class="ghost sm" style="width:auto;margin:0" data-a="eta" data-v="${m}">${m} min</button>`).join('')}</div>
      <button class="ghost" data-a="est" data-v="chegou">3. Cheguei ao local</button>
      <button class="pri" style="margin-top:8px" data-a="entregue">4. Entregue</button>
      <button class="dan" style="width:100%;margin-top:8px" data-a="falhou">Não consegui entregar</button>
      <button class="ghost" data-a="recentrar">📍 Calibrar / centrar mapa</button><button class="ghost ${VOZ?'pri':''}" data-a="voz">🔊 Voz nas indicações: ${VOZ?'Ligada':'Desligada'}</button><button class="ghost" data-a="sim">Simular movimento (teste sem GPS)</button></div>${contacto(o.cliId)}${chatBox(o,'motoboy')}`}
  }
  return '';
}

function render(){
  killMap();if(RECOV){$('#app').innerHTML=recView();return}const u=me();document.body.dataset.role=u?u.role:'';
  if(!u){$('#app').innerHTML=V.name==='termos'?termosView():((SESS&&SOCIAL)?completarView():(INTRO?introView():authView()));if(V.name!=='termos'&&!(SESS&&SOCIAL)){$('#app').insertAdjacentHTML('afterbegin',pubTop());if(!INTRO)$('#app').insertAdjacentHTML('beforeend',pubAds())}sig=sigf();return}
  if(u.bloqueado||u.eliminado){$('#app').innerHTML=bloqueadoView(u);sig=sigf();return}
  const nv=navs[u.role];
  const tab=V.name==='chat'?(u.role==='cliente'?'pedidos':'home'):['loja','local'].includes(V.name)?'home':['track','avaliar'].includes(V.name)?'pedidos':V.name==='rota'?'home':V.name==='pagar'?'planos':V.name;
  const mm=['track','rota'].includes(V.name);
  const mapfab=mm?`<div class="mapfab"><button data-a="peek" title="${peekMini?'Minimizar o mapa':'Maximizar o mapa'}">${peekMini?'🗗':'⤢'}</button><button data-a="recentrar" title="Centralizar">🎯</button>${V.name==='rota'?`<button data-a="voz" title="Voz nas indicações">${VOZ?'🔊':'🔈'}</button>`:''}</div>`:'';
  $('#app').innerHTML=`<header>${logoMini()}<button class="hb" data-a="opcoes" title="Opções e definições" aria-label="Opções">⚙️</button><button class="hb av" data-a="go" data-v="perfil" title="O meu perfil" aria-label="O meu perfil">${avatar(u)}</button></header>${mapfab}<main id="main" class="${(mm&&peekMini?'mini ':'')+((!mm&&lgOk(u))?'lg':'')}">${mm?'<div class="handle" data-a="peek" title="Puxa para minimizar ou mostrar o mapa completo" aria-label="Minimizar ou expandir"></div>':''}${pushBanner()}${promoTopo(u)}${adsSlot(u)}${empAtalho(u)}${body(u)}${mm?'':legalFoot()}</main><div class="bn">${nv.map(n=>`<button class="${tabX(tab,u.role)===n[0]?'on':''}" data-a="go" data-v="${n[0]}"><svg viewBox="0 0 24 24"><path d="${IC[n[0]]}"/></svg>${n[1]}</button>`).join('')}</div>${avisoModal(u)}`;
  {const mm=['track','rota'].includes(V.name);$('#app').classList.toggle('mapmode',mm);if(mm){const m=$('#map');if(m)$('#app').insertBefore(m,$('main'))}}{const k=u.id+V.name+(V.id||'');$('#app').classList.toggle('noanim',k===lastKey);lastKey=k}sig=sigf();afterRender();
}

/* ---------- Mapa ---------- */
const MAPBOX_TOKEN = 'pk.eyJ1Ijoia2FtYmEtZXhwcmVzcyIsImEiOiJjbXk1MGp6dWUwdzJzMnpvMW1naG94YTZnIn0.ObX-vW7taB4oCUGPJMp80g';
const MAPA_FONTES=[
  {url:'https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/256/{z}/{x}/{y}?access_token='+MAPBOX_TOKEN,atr:'© Mapbox © OpenStreetMap',opts:{maxZoom:19}},
  {url:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',atr:'© OpenStreetMap colaboradores',opts:{maxZoom:19,subdomains:'abcd'}},
  {url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',atr:'Esri, HERE, Garmin, FAO, NOAA, USGS',opts:{maxZoom:19}}];
let mapaFonte=0;try{mapaFonte=Math.min(MAPA_FONTES.length-1,Math.max(0,parseInt(localStorage.getItem('mapaFonte')||'0',10)||0))}catch(e){}
let tileWarn=false,tileWarn2=false;
/* Mapa: tiles da Mapbox (leves, sem carregar a biblioteca pesada). Se falhar, passa sozinho para OpenStreetMap e depois Esri. */
function mkMap(c,z){map=L.map('map').setView(c,z);let erros=0,t=null;
  const poe=()=>{const f=MAPA_FONTES[mapaFonte];if(t)map.removeLayer(t);erros=0;t=L.tileLayer(f.url,Object.assign({attribution:f.atr},f.opts)).addTo(map);
    t.on('tileerror',()=>{erros++;if(erros>=5&&mapaFonte<MAPA_FONTES.length-1){mapaFonte++;try{localStorage.setItem('mapaFonte',String(mapaFonte))}catch(e){}poe()}
      else if(erros===5&&!tileWarn){tileWarn=true;toast('O mapa está a demorar a carregar. Vê a tua internet.')}})};
  poe()}
let OPTCAT='';
function optCats(u){const c=[['dados','👤','Perfil','Nome, telefone e dados da conta'],['seg','🔑','Segurança','Alterar a senha'],['notif','🔔','Notificações','Avisos e som'],['aparencia','🎨','Aparência e mapa','Modo escuro e mapa'],['armazenamento','💾','Armazenamento','Espaço usado e limpeza'],['privacidade','🛡️','Privacidade e dados','Descarregar ou eliminar'],['convites','🎁','Convidar amigos','Código e pontos']];
  if(u.role!=='admin')c.push(['suporte','💬','Ajuda e suporte','Falar com a equipa']);else c.push(['suporte','💬','Contactos e termos','Contactos da Kamba']);return c}
function optCorpo(k,u){
  if(k==='dados')return `<div class="card"><input id="pn2" value="${esc(u.nome)}" placeholder="Nome"><input id="pt2" type="tel" value="${esc(u.tel||'')}" placeholder="Telefone (9 dígitos)">${u.role==='empresa'?`<input id="pb" value="${esc(u.bio||'')}" placeholder="Sobre a empresa (opcional)"><button class="ghost" data-a="locEmp" style="margin:0 0 10px">📍 ${u.lat!=null?'Atualizar':'Marcar'} a localização da loja (estou aqui)</button>`:''}<button class="pri sun" data-a="guardarPerfil">Guardar</button></div>${u.role==='motoboy'?`<div class="card"><b>O meu veículo</b><select id="mv2">${Object.entries(VEICULOS).map(([k,v])=>`<option value="${k}" ${u.veiculo===k?'selected':''}>${v.ic} ${v.n}</option>`).join('')}</select><button class="pri sm" data-a="guardarVeiculo">Guardar</button></div>`:''}`;
  if(k==='seg')return segCard(u);
  if(k==='notif')return `<button class="ghost" data-a="notif">🔔 Ativar notificações e som</button><button class="ghost" data-a="ativarPush">📲 Receber avisos com o app fechado</button>`;
  if(k==='aparencia')return `<button class="ghost" data-a="tema">🌙 Modo escuro / claro</button><button class="ghost" data-a="resetMapa">🗺️ Repor mapa padrão</button>`;
  if(k==='armazenamento')return `<div class="card"><b>Espaço usado neste aparelho</b><p id="espaco" class="hint">A calcular…</p><small>Limpar apaga os ficheiros temporários do site. A conta e os pedidos não são apagados.</small><button class="ghost" data-a="limparCache">🧹 Limpar ficheiros temporários</button></div>`;
  if(k==='privacidade')return privCard(u);
  if(k==='convites')return `<div class="card"><small>Cada amigo que criar conta dá-te 10 pontos${u.role==='empresa'?' e +7 dias grátis':''}. O teu código: <b>${meuCod(u)}</b> · ${nConv(u)} convidado(s)</small><button class="pri" data-a="convidar" style="margin-top:8px">Convidar pelo WhatsApp</button></div>`;
  return `${u.role!=='admin'?suporteBox(u.id):''}${contactosHtml()}<button class="ghost" data-a="go" data-v="termos">📄 Termos e privacidade</button>`}
function optDesenhar(){const o=$('#opt'),u=me()||{},cats=optCats(u),c=cats.find(x=>x[0]===OPTCAT);
  const corpo=c?`<button class="ghost" data-a="optCat" data-v="" style="margin:0 0 10px">← Definições</button><h2>${c[1]} ${c[2]}</h2>${optCorpo(c[0],u)}`
    :`<h2>Definições</h2>${cats.map(x=>`<button class="ghost" data-a="optCat" data-v="${x[0]}" style="display:flex;align-items:center;gap:12px;width:100%;text-align:left;margin:0 0 8px"><span style="font-size:22px">${x[1]}</span><span style="flex:1"><b style="display:block">${x[2]}</b><small>${x[3]}</small></span><span>›</span></button>`).join('')}<button class="ghost" data-a="sair" style="width:100%;color:#C23B27">🚪 Sair da conta</button>`;
  o.innerHTML=`<div class="sheet" style="max-height:85vh;overflow-y:auto">${corpo}<button class="pri" style="margin-top:8px" data-a="fechar">Fechar</button></div>`;
  if(c&&c[0]==='armazenamento'&&navigator.storage&&navigator.storage.estimate)navigator.storage.estimate().then(e=>{const el=$('#espaco');if(el)el.textContent=((e.usage||0)/1048576).toFixed(1)+' MB'});
  else if($('#espaco'))$('#espaco').textContent='Este navegador não mostra o espaço usado.'}
async function limparCache(){try{if(window.caches)for(const k of await caches.keys())await caches.delete(k);toast('Ficheiros temporários limpos.');optDesenhar()}catch(e){toast('Não foi possível limpar.')}}
function showOpt(){const o=$('#opt');OPTCAT='';optDesenhar();
  o.style.display='flex';o.classList.remove('open');
  requestAnimationFrame(()=>requestAnimationFrame(()=>o.classList.add('open')))}
function killMap(){if(map){map.remove();map=null}mk={}}
function distKm(a,b,c,d){const r=Math.PI/180,R=6371,x=(c-a)*r,y=(d-b)*r,h=Math.sin(x/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin(y/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
function setPick(la,lo){pick={lat:la,lng:lo};if(mk.p)mk.p.setLatLng([la,lo]);else mk.p=L.marker([la,lo]).addTo(map);map.setView([la,lo],Math.max(map.getZoom(),16));$('#pk').textContent='Local marcado ✔';
  const e=E(cartEmp);if(e.lat!=null&&e.taxaKm){const km=distKm(e.lat,e.lng,la,lo),est=Math.round((e.taxa||0)+e.taxaKm*km),t=$('#txest');if(t)t.textContent='Entrega estimada: '+kz(est)+' ('+km.toFixed(1)+' km)'}}
function frota(fit){if(!map)return;if(!mk.g)mk.g=L.layerGroup().addTo(map);mk.g.clearLayers();const pts=[];
  D.orders.filter(o=>o.empId===SESS&&ATIVOS.includes(o.estado)).forEach(o=>{const t=D.track[o.id];
    L.marker([o.lat,o.lng],{icon:dotIco(corAleatoria(o.id))}).addTo(mk.g).bindPopup(esc(nomeDe(o.cliId)));pts.push([o.lat,o.lng]);
    if(t){const pv=prevFrota[o.id],br=pv?bearingDeg(pv[0],pv[1],t.lat,t.lng):0;prevFrota[o.id]=[t.lat,t.lng];L.marker([t.lat,t.lng],{icon:navIco(vehCor(E(o.motoId)),br)}).addTo(mk.g).bindPopup(esc(nomeDe(o.motoId))+' · '+ES[o.estado]).bindTooltip(esc(nomeDe(o.motoId)),{permanent:true,direction:'top',offset:[0,-24],className:'lbl'});L.polyline([[t.lat,t.lng],[o.lat,o.lng]],{color:'#35E08C',weight:4,dashArray:'1 9',lineCap:'round'}).addTo(mk.g);pts.push([t.lat,t.lng])}});
  if(fit&&pts.length)map.fitBounds(pts,{padding:[40,40],maxZoom:16})}
let chPed=null,chRec=null;
function desenharGraficos(){
  const cp=$('#chPedidos');
  if(cp){const dias=[];for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);dias.push(d)}
    const labels=dias.map(d=>d.toLocaleDateString('pt-PT',{weekday:'short'}));
    const dados=dias.map(d=>D.orders.filter(o=>new Date(o.criado||0).toDateString()===d.toDateString()).length);
    if(chPed)chPed.destroy();
    chPed=new Chart(cp,{type:'bar',data:{labels,datasets:[{data:dados,backgroundColor:'#FFC21A',borderRadius:6}]},
      options:{plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,ticks:{precision:0}}}}});}
  const cr=$('#chReceita');
  if(cr){const porPlano={basico:0,pro:0,premium:0};(D.pags||[]).forEach(p=>{if(p.estado==='pago'&&porPlano[p.plano]!=null)porPlano[p.plano]+=p.valor});
    if(chRec)chRec.destroy();
    chRec=new Chart(cr,{type:'bar',data:{labels:['Básico','Pro','Premium'],datasets:[{data:[porPlano.basico,porPlano.pro,porPlano.premium],backgroundColor:['#86AEFF','#6EDBA2','#FFD02E'],borderRadius:6}]},
      options:{plugins:{legend:{display:false}},scales:{y:{beginAtZero:true}}}});}
}
function afterRender(){
  if(V.name==='hist'&&(me()||{}).role==='admin')setTimeout(desenharGraficos,0);
  if(V.name==='equipa'&&$('#map')){mkMap([-8.839,13.289],12);frota(true)}
  if(V.name==='mapa'&&$('#map')){mkMap([-8.839,13.289],12);mapaEmp()}
  if(V.name==='local'){mkMap([-8.839,13.289],13);map.on('click',e=>setPick(e.latlng.lat,e.latlng.lng));if(pick)setPick(pick.lat,pick.lng)}
  if(V.name==='track'||V.name==='rota'){const o=ord(V.id);if(!o)return;mkMap([o.lat,o.lng],15);
    mk.d=L.marker([o.lat,o.lng],{icon:dotIco(corAleatoria(o.id))}).addTo(map).bindPopup('Local de entrega');upd(true);
    if(V.name==='rota'){
      if(!D.track[o.id]&&navigator.geolocation)navigator.geolocation.getCurrentPosition(p=>setTrack(o.id,p.coords.latitude,p.coords.longitude),()=>toast('Ativa a localização para aparecer no mapa.'),{enableHighAccuracy:true});
      if(o.estado==='em_rota')garantirGps(o);
    }}
}
const ico=(e,c)=>L.divIcon({className:'',html:`<div class="pin" style="border-color:${c||'#0F1512'}">${e}</div>`,iconSize:[26,26],iconAnchor:[13,13]});
const dropIco=(e,c)=>L.divIcon({className:'',html:`<div class="drop"><i style="background:${c||'#E5533D'}"></i><span>${e}</span></div>`,iconSize:[30,38],iconAnchor:[15,36],popupAnchor:[0,-34]});
const VEICULOS={moto:{ic:'🛵',n:'Mota',c:'#2457F5'},carro:{ic:'🚗',n:'Carro',c:'#12A150'},camiao:{ic:'🚚',n:'Camião',c:'#E67E22'},camioneta:{ic:'🚐',n:'Camioneta',c:'#8B5CF6'}};
const vehCor=m=>(VEICULOS[m.veiculo]||VEICULOS.moto).c;
const PALETA=['#E5533D','#2457F5','#12A150','#8B5CF6','#E67E22','#D6336C','#0E9594','#B08900'];
const corAleatoria=id=>{let h=0;for(const c of String(id))h=(h*31+c.charCodeAt(0))>>>0;return PALETA[h%PALETA.length]};
const dotIco=cor=>L.divIcon({className:'',html:`<div class="dot" style="background:${cor}"></div>`,iconSize:[16,16],iconAnchor:[8,8]});
const navIco=(cor,graus)=>L.divIcon({className:'',html:`<div class="navarrow" style="background:${cor};transform:rotate(${graus||0}deg)"><svg viewBox="0 0 24 24"><path fill="#fff" d="M12 2L4 20l8-5 8 5z"/></svg></div>`,iconSize:[30,30],iconAnchor:[15,15]});
function bearingDeg(a,b,c,d){const r=Math.PI/180,y=Math.sin((d-b)*r)*Math.cos(c*r),x=Math.cos(a*r)*Math.sin(c*r)-Math.sin(a*r)*Math.cos(c*r)*Math.cos((d-b)*r);return(Math.atan2(y,x)*180/Math.PI+360)%360}
let prevPos={},prevFrota={};
let rtAt=0,lastPush=0,lastKey='',peekMini=false,VOZ=false,steps=[],stepIdx=0,lastFala=0;
const MANOBRA={'turn-left':'Vira à esquerda','turn-right':'Vira à direita','turn-slight left':'Vira ligeiramente à esquerda','turn-slight right':'Vira ligeiramente à direita','turn-sharp left':'Vira acentuadamente à esquerda','turn-sharp right':'Vira acentuadamente à direita','turn-straight':'Segue em frente','depart':'Segue em frente','arrive':'Chegaste ao destino','roundabout':'Entra na rotunda','continue':'Continua em frente','merge':'Entra na via principal','on ramp':'Entra no acesso','off ramp':'Sai pelo acesso','fork':'Mantém-te na via'};
function fala(t){if(!VOZ||!window.speechSynthesis)return;const u=new SpeechSynthesisUtterance(t);u.lang='pt-PT';u.rate=1;speechSynthesis.speak(u)}
function dist(a,b,c,d){const R=6371000,r=Math.PI/180,x=(c-a)*r,y=(d-b)*r,h=Math.sin(x/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin(y/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
function checarVoz(ll){if(!VOZ||!steps.length||stepIdx>=steps.length)return;const s=steps[stepIdx],[lo,la]=s.maneuver.location,d=dist(ll[0],ll[1],la,lo);
  if(d<40){const k=(s.maneuver.type+(s.maneuver.modifier?' '+s.maneuver.modifier:'')).trim();fala(MANOBRA[k]||MANOBRA[s.maneuver.type]||'Segue em frente');stepIdx++}}
function rota(ll){const d=mk.d.getLatLng(),a=[ll,[d.lat,d.lng]];
  if(!mk.l)mk.l=L.polyline(a,{color:'#35E08C',weight:6,opacity:.95,dashArray:'2 10',lineCap:'round'}).addTo(map);else if(!mk.road)mk.l.setLatLngs(a);
  if(mk.road&&Date.now()-rtAt<15000)return;rtAt=Date.now();
  fetch(`https://router.project-osrm.org/route/v1/driving/${ll[1]},${ll[0]};${d.lng},${d.lat}?overview=full&geometries=geojson&steps=true`).then(r=>r.json()).then(j=>{
    const r=j.routes&&j.routes[0];if(!r||!map||!mk.l)return;
    mk.road=true;mk.l.setStyle({dashArray:null});mk.l.setLatLngs(r.geometry.coordinates.map(c=>[c[1],c[0]]));
    steps=(r.legs&&r.legs[0]&&r.legs[0].steps)||[];stepIdx=0;
    mk.min=Math.max(1,Math.round(r.duration/60));const i=$('#ri');if(i)i.textContent=(r.distance/1000).toFixed(1)+' km · cerca de '+mk.min+' min pela estrada';const i2=$('#ri2');if(i2)i2.textContent=(r.distance/1000).toFixed(1)+' km'}).catch(()=>{})}
function upd(fit){const t=D.track[V.id];if(!map||!t||!mk.d)return;const ll=[t.lat,t.lng];
  const o2=ord(V.id),vc=vehCor(E(o2.motoId)),pv=prevPos[V.id],br=pv?bearingDeg(pv[0],pv[1],ll[0],ll[1]):0;prevPos[V.id]=ll;
  if(mk.m){mk.m.setLatLng(ll);mk.m.setIcon(navIco(vc,br))}else{mk.m=L.marker(ll,{icon:navIco(vc,br)}).addTo(map).bindPopup('Motoboy');fit=true}
  checarVoz(ll);rota(ll);
  if(fit)map.fitBounds([ll,mk.d.getLatLng()],{paddingTopLeft:[30,30],paddingBottomRight:[30,Math.round(innerHeight*(peekMini?.18:.45))],maxZoom:17});
  else map.panInside(ll,{padding:[36,36],paddingTopLeft:[36,36],paddingBottomRight:[36,Math.round(innerHeight*(peekMini?.2:.48))]})}

/* ---------- GPS do motoboy ---------- */
let gpsRecebido=0,gpsEnviado=0,gpsUltimoErro='';
function setTrack(id,la,lo){load();D.track[id]={lat:la,lng:lo,t:Date.now()};gpsRecebido++;
  if(Date.now()-lastPush>3000){lastPush=Date.now();gpsEnviado++;save()}
  if(V.name==='rota'&&V.id===id){upd();const d=$('#diag');if(d)d.innerHTML=diagMoto()}}
function stopGps(){if(watchId!==null){navigator.geolocation.clearWatch(watchId);watchId=null}if(simId){clearInterval(simId);simId=null}}
function garantirGps(o){
  if(watchId!==null||simId!==null)return;
  if(!navigator.geolocation){gpsUltimoErro='Este navegador não tem GPS.';return}
  watchId=navigator.geolocation.watchPosition(p=>setTrack(o.id,p.coords.latitude,p.coords.longitude),
    e=>{gpsUltimoErro={1:'Permissão de localização negada.',2:'Posição indisponível (ativa o GPS do telemóvel).',3:'Demorou demasiado a responder.'}[e.code]||e.message;
      const d=$('#diag');if(d)d.innerHTML=diagMoto();
      if(!tileWarn2){tileWarn2=true;toast('O GPS parou: '+gpsUltimoErro)}},
    {enableHighAccuracy:true,maximumAge:2000})
}
function diagMoto(){const ativo=watchId!==null||simId!==null;
  return `📡 GPS ${ativo?'ativo ✅':'inativo ❌'} · recebidos ${gpsRecebido} · enviados ${gpsEnviado}${gpsUltimoErro?' · ⚠️ '+esc(gpsUltimoErro):''}`}
function diagCli(o){const t=D.track[o.id];if(!t)return'📡 Ainda sem localização do motoboy.';
  const s=Math.round((Date.now()-t.t)/1000);return `📡 Última posição recebida há ${s<2?'instantes':s+'s'}`}
function iniciar(o){
  o.estado='em_rota';save();stopGps();
  if(!navigator.geolocation){toast('Sem GPS neste aparelho. Usa a simulação.');return}
  watchId=navigator.geolocation.watchPosition(p=>setTrack(o.id,p.coords.latitude,p.coords.longitude),()=>toast('Não consegui o GPS. Ativa a localização ou usa a simulação.'),{enableHighAccuracy:true,maximumAge:2000});
  toast('Entrega iniciada. O cliente já te vê no mapa.');
}
function simular(o){o.estado='em_rota';save();stopGps();let n=0;const la=o.lat+0.012,lo=o.lng-0.012;
  simId=setInterval(()=>{n++;const f=n/30;setTrack(o.id,la+(o.lat-la)*f,lo+(o.lng-lo)*f);if(n>=30){clearInterval(simId);simId=null;toast('Chegaste ao destino.')}},1500)}

/* ---------- Ações ---------- */
function act(a,d){
  const u=me();const val=id=>($('#'+id)||{}).value||'';
  switch(a){
    case'toggleReg':reg=!reg;return render();
    case'seed':{if(D.users.length)return toast('Já existem dados neste navegador.');
      const e=uid(),c=uid(),m=uid();
      D.users.push({id:e,nome:'Pizzaria Kilamba',email:'e@t.com',senha:'123456',role:'empresa'},{id:c,nome:'Cliente Teste',email:'c@t.com',senha:'123456',role:'cliente'},{id:m,nome:'Moto Paulo',email:'m@t.com',senha:'123456',role:'motoboy',empId:e});
      [['Pizza média',4500],['Hambúrguer',2500],['Sumo natural',800]].forEach(p=>D.products.push({id:uid(),empId:e,nome:p[0],preco:p[1]}));
      save();return toast('Contas: e@t.com, c@t.com, m@t.com. Senha: 123456');}
    case'register':return registar2();
    case'registerSocial':return registarSocial();
    case'google':return loginGoogle();
    case'ativarPush':return ativarPush(false);
    case'fecharPush':try{sessionStorage.setItem('kx_nopush','1')}catch(e){}return render();
    case'sairSocial':return sair();
    case'setReg':reg=d.v==='1';return render();
    case'login':return logar(val('email').trim().toLowerCase(),val('senha'));
    case'meutel':{const t=dig(val('mt2'));if(t.length!==9)return toast('Põe um telefone com 9 dígitos.');u.tel=t;save();$('#opt').classList.remove('open');toast('Telefone guardado.');return render();}
    case'peek':peekMini=!peekMini;render();if(map)setTimeout(()=>{map.invalidateSize();if(V.name==='rota'||V.name==='track')upd(true)},60);return;
    case'opcoes':return showOpt();
    case'supModo':{SUPMODO=d.v;const b=$('#supbox');if(b)b.outerHTML=suporteBox(b.dataset.uid);return;}
    case'perguntarIA':return perguntarIA();
    case'optCat':OPTCAT=a&&d.v||'';return optDesenhar();
    case'limparCache':return limparCache();
    case'fechar':{const o=$('#opt');o.classList.remove('open');setTimeout(()=>{if(!o.classList.contains('open')){o.style.display='none';o.innerHTML=''}},280);return;}
    case'sair':stopGps();return sair();
    case'go':{if(d.v==='avaliar'||d.v==='avalia')RV={emp:0,moto:0,plat:0};V={name:d.v,id:d.id||V.id};if(d.v==='loja'&&cartEmp!==d.id){cart=[];cartEmp=d.id}return render();}
    case'add':{if(E(cartEmp).aberta===false||!ativa(cartEmp))return toast('Esta loja está indisponível.');const p=D.products.find(x=>x.id===d.id);if(p.stock===0)return toast('Esse produto está esgotado.');const i=cart.find(x=>x.pid===p.id);const qAtual=i?i.q:0;if(p.stock!=null&&qAtual+1>p.stock)return toast('Só há '+p.stock+' em stock.');if(i)i.q++;else cart.push({pid:p.id,nome:p.nome,preco:p.preco,q:1});toast('🛒 '+p.nome+' adicionado ao pedido.');if(V.name==='produto')V={name:'loja',id:cartEmp};return render();}
    case'rem':cart=cart.filter(x=>x.pid!==d.id);return render();
    case'gps':return navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>setPick(p.coords.latitude,p.coords.longitude),()=>toast('Não consegui a tua localização. Marca no mapa.'),{enableHighAccuracy:true}):toast('Sem GPS. Marca no mapa.');
    case'confirmar':{if(!pick)return toast('Marca o local de entrega no mapa.');
      D.orders.push({id:uid(),cliId:u.id,empId:cartEmp,items:cart.map(i=>({...i})),taxa:E(cartEmp).taxa||0,total:cart.reduce((s,i)=>s+i.preco*i.q,0)+(E(cartEmp).taxa||0),pag:val('pg'),ref:val('rf').trim(),lat:pick.lat,lng:pick.lng,estado:'novo',criado:Date.now(),motoId:null});
      save();cart=[];pick=null;V={name:'pedidos'};toast('Pedido enviado à empresa.');return render();}
    case'wa':window.open('https://wa.me/?text='+encodeURIComponent('Olá! Faz o teu pedido na '+u.nome+' por este link: '+lojaLink(u.id)),'_blank');return;
    case'copiar':{const l=lojaLink(u.id);(navigator.clipboard?navigator.clipboard.writeText(l):Promise.reject()).then(()=>toast('Link copiado.')).catch(()=>prompt('Copia o link:',l));return;}
    case'plano':PAY={metodo:null,cupao:null,pct:0};V={name:'pagar',id:d.v};return render();
    case'star':RV[d.k]=+d.v;document.querySelectorAll('[data-a="star"][data-k="'+d.k+'"]').forEach(b=>b.classList.toggle('on',+b.dataset.v<=RV[d.k]));return;
    case'enviarAv':{const o=ord(V.id);if(!RV.emp)return toast('Dá uma nota à empresa (estrelas).');
      const rows=[{order_id:o.id,de:u.id,alvo:o.empId,tipo:'empresa',nota:RV.emp,texto:val('ce').trim()||null}];
      if(o.motoId&&RV.moto)rows.push({order_id:o.id,de:u.id,alvo:o.motoId,tipo:'motoboy',nota:RV.moto,texto:val('cm2').trim()||null});
      if(RV.plat||val('cp').trim()||val('cf').trim())mailOp({nome:u.nome,tipo:u.role,nota:RV.plat,texto:val('cp').trim(),falta:val('cf').trim()}),rows.push({order_id:o.id,de:u.id,tipo:'plataforma',nota:RV.plat||null,texto:val('cp').trim()||null,falta:val('cf').trim()||null});
      const oid=o.id,nt=RV.emp;sb.from('reviews').insert(rows).then(x=>{if(x.error)return toast('Erro: '+x.error.message);const o2=ord(oid);if(o2){o2.nota=nt;save()}toast('Obrigado pela avaliação! 💛');confetti();V={name:'pedidos'};render()});return;}
    case'enviarPlat':{if(!RV.plat&&!val('cp').trim()&&!val('cf').trim())return toast('Escreve algo ou dá estrelas.');
      mailOp({nome:u.nome,tipo:u.role,nota:RV.plat,texto:val('cp').trim(),falta:val('cf').trim()});sb.from('reviews').insert({de:u.id,tipo:'plataforma',nota:RV.plat||null,texto:val('cp').trim()||null,falta:val('cf').trim()||null}).then(x=>{if(x.error)return toast('Erro: '+x.error.message);RV={emp:0,moto:0,plat:0};toast('Obrigado! Vamos ler com atenção. 💛');render()});return;}
    case'recentrar':{if(!map)return;const o=ord(V.id),t=o&&D.track[o.id];if(!o)return;if(t)map.fitBounds([[t.lat,t.lng],[o.lat,o.lng]],{paddingTopLeft:[30,30],paddingBottomRight:[30,Math.round(innerHeight*.3)],maxZoom:17});else toast('Ainda sem localização do motoboy.');return;}
    case'voz':VOZ=!VOZ;if(VOZ)fala('Navegação por voz ativada.');return render();
    case'backfillPts':sb.rpc('dar_pontos_em_atraso').then(x=>{if(x.error)return toast('Erro: '+x.error.message);toast(x.data+' pedido(s) pontuados.');pull()});return;
    case'imprimirRecibo':window.print();return;
    case'disp':u.status=u.status==='disponivel'?'indisponivel':'disponivel';save();return render();
    case'esqueci':{const em=val('email').trim();if(!em)return toast('Escreve o teu email primeiro.');
      if(!validaEmail(em))return toast('Email inválido.');sb.auth.resetPasswordForEmail(em,{redirectTo:location.href.split('#')[0]}).then(r=>toast(r.error?('Não consegui enviar: '+erroAuth(r.error.message)):'Enviámos um link para o teu email. Verifica também o spam.'));return;}
    case'novaSenha':{const p=val('ns');if(!validaSenha(p))return toast('A senha precisa de 8 caracteres, com letras e números.');
      sb.auth.updateUser({password:p}).then(r=>{if(r.error)return toast(erroAuth(r.error.message));RECOV=false;history.replaceState(null,'',location.pathname);toast('Senha alterada!');render()});return;}
    case'guardarVeiculo':{u.veiculo=val('mv2');save();toast('Veículo atualizado.');return render();}
    case'guardarPerfil':{const n=val('pn2').trim(),t=dig(val('pt2'));if(!n)return toast('Põe o teu nome.');if(t.length!==9)return toast('Põe um telefone com 9 dígitos.');u.nome=n;u.tel=t;if($('#pb'))u.bio=val('pb').trim()||null;save();toast('Perfil guardado ✅');return render();}
    case'locEmp':return navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>{const m=me();m.lat=p.coords.latitude;m.lng=p.coords.longitude;save();toast('Localização da loja guardada 📍');render()},()=>toast('Ativa a localização do telemóvel.'),{enableHighAccuracy:true}):toast('Sem GPS neste aparelho.');
    case'convidar':window.open('https://wa.me/?text='+encodeURIComponent('Vem para o Kamba Express! Entregas com motoboy no mapa em tempo real. Usa o meu código '+meuCod(u)+': '+location.href.split('#')[0]+'#convite='+meuCod(u)),'_blank');return;
    case'notif':{if(window.Notification)Notification.requestPermission().then(p=>toast(p==='granted'?'Notificações ativas ✅':'Permissão negada.'));beep();return;}
    case'metodo':PAY.metodo=d.v;return render();
    case'cupao':{const c=val('cup').trim().toUpperCase();if(!c)return toast('Escreve o código do cupão.');
      sb.rpc('validar_cupao',{p_codigo:c}).then(x=>{if(x.error)return toast(x.error.message);PAY.cupao=c.toUpperCase();PAY.pct=x.data.percent;toast('Cupão aplicado: -'+x.data.percent+'% 🎉');render()});return;}
    case'gerarPag':{const p=PLANOS.find(x=>x.k===V.id);if(!PAY.metodo)return toast('Escolhe a forma de pagamento.');
      const r={id:uid(),emp_id:u.id,plano:p.k,valor:Math.round(p.p*(100-PAY.pct)/100),ref:'KX'+Math.floor(100000+Math.random()*900000),metodo:PAY.metodo,cupao:PAY.cupao};
      sb.from('pagamentos').insert(r).then(x=>{if(x.error)return toast('Erro: '+x.error.message);(D.pags=D.pags||[]).push({...r,estado:'pendente'});toast('Referência gerada ✅ Paga e anexa o comprovativo.');V={name:'planos'};render()});return;}
    case'introCriar':INTRO=false;reg=true;try{localStorage.setItem('kx_intro','1')}catch(e){}return render();
    case'introEntrar':INTRO=false;reg=false;try{localStorage.setItem('kx_intro','1')}catch(e){}return render();
    case'verIntro':INTRO=true;return render();
    case'mudarSenha':{const a=val('np1')||'',b=val('np2')||'';if(a.length<8||!/[A-Za-z]/.test(a)||!/\d/.test(a))return toast('A senha precisa de 8+ caracteres, com letras e números.');if(a!==b)return toast('As senhas não coincidem.');sb.auth.updateUser({password:a}).then(r=>{if(r.error)return toast(erroAuth(r.error.message));const e1=$('#np1'),e2=$('#np2');if(e1)e1.value='';if(e2)e2.value='';toast('Senha alterada ✅')});return;}
    case'admPromo':{const n=parseInt(prompt('A promoção termina daqui a quantos dias? (0 = termina agora)','30'),10);if(isNaN(n))return;sb.rpc('admin_promo',{p_dias:n}).then(r=>{if(r.error)return toast('Erro: '+r.error.message);toast(n===0?'Promoção terminada.':'Promoção atualizada ✅');pull().then(()=>render())});return;}
    case'admPreco':{const pl=PLANOS.find(x=>x.k===d.k);if(!pl)return;const a=parseInt(prompt('Preço de PROMOÇÃO do '+pl.n+' (Kz):',String(pl.pp||pl.p)),10);if(isNaN(a))return;const b=parseInt(prompt('Preço NORMAL do '+pl.n+' (Kz):',String(pl.pn||pl.p)),10);if(isNaN(b))return;sb.rpc('admin_definir_precos',{p_k:d.k,p_promo:a,p_normal:b}).then(r=>{if(r.error)return toast('Erro: '+r.error.message);toast('Preços atualizados ✅');pull().then(()=>render())});return;}
    case'admNovoAnuncio':{const t=(prompt('Título do anúncio (máx. 80):','')||'').trim();if(!t)return;const x=prompt('Texto curto (opcional, máx. 200):','')||'';const c=(prompt('Cor: amarelo, azul, verde, roxo ou laranja','amarelo')||'amarelo').trim().toLowerCase();const nm=(prompt('Ligar a uma loja? Escreve parte do nome (ou deixa vazio):','')||'').trim().toLowerCase();let emp=null;if(nm){const e=D.users.find(u=>u.role==='empresa'&&String(u.nomeCom||u.nome).toLowerCase().includes(nm));if(!e)return toast('Loja não encontrada.');emp=e.id}const dias=parseInt(prompt('Durante quantos dias? (0 = sem data de fim)','14'),10);if(isNaN(dias))return;salvarAnuncio(null,t,x,c,emp,null,dias,true);return;}
    case'admAnuncio':{const a=(D.anuncios||[]).find(z=>z.id===d.id);if(!a)return;
      if(d.v==='apagar'){if(!confirm('Apagar este anúncio?'))return;sb.rpc('admin_apagar_anuncio',{p_id:a.id}).then(r=>{if(r.error)return toast('Erro: '+r.error.message);toast('Anúncio apagado.');pull().then(()=>render())});return}
      if(d.v==='alternar'){salvarAnuncio(a.id,a.titulo,a.texto||'',a.cor,a.empresa_id||null,a.link||null,null,!a.ativo);return}
      const t=(prompt('Título:',a.titulo)||'').trim();if(!t)return;const x=prompt('Texto:',a.texto||'');if(x===null)return;const c=(prompt('Cor: amarelo, azul, verde, roxo ou laranja',a.cor)||a.cor).trim().toLowerCase();const dias=parseInt(prompt('Termina daqui a quantos dias? (0 = sem fim; vazio = não mudar)',''),10);salvarAnuncio(a.id,t,x,c,a.empresa_id||null,a.link||null,isNaN(dias)?null:dias,a.ativo);return;}
    case'legal':LT=d.v;V={name:'termos'};return render();
    case'imprimir':return window.print();
    case'dashP':DP=parseInt(d.v,10)||30;return render();
    case'exportCSV':return exportarCSV(d.v);
    case'meusDados':return meusDados();
    case'instalar':{if(DEFER){DEFER.prompt();DEFER=null;render()}return;}
    case'rodarDiag':return rodarDiag();
    case'enviarRecl':{const n=(val('rcN')||'').trim(),c=(val('rcC')||'').trim(),t=val('rcT')||'',x=(val('rcX')||'').trim();if(c.length<6)return toast('Indica um telefone ou email para te contactarmos.');if(x.length<10)return toast('Descreve o problema (mínimo 10 caracteres).');sb.rpc('registar_reclamacao',{p_nome:n,p_contacto:c,p_tipo:t,p_texto:x}).then(r=>{if(r.error)return toast('Erro: '+r.error.message);RCPROT=r.data;toast('Reclamação registada ✅');pull().then(()=>render())});return;}
    case'admRecl':{const r=(D.reclam||[]).find(x=>x.id===d.id);if(!r)return;const st=(prompt('Estado: aberta, em_analise, resolvida ou arquivada',r.estado==='aberta'?'em_analise':r.estado)||'').trim().toLowerCase();if(!['aberta','em_analise','resolvida','arquivada'].includes(st))return toast('Estado inválido.');const rs=prompt('Resposta para o utilizador (opcional):',r.resposta||'');if(rs===null)return;sb.rpc('admin_responder_reclamacao',{p_id:d.id,p_estado:st,p_resposta:rs}).then(x=>{if(x.error)return toast('Erro: '+x.error.message);toast('Reclamação atualizada ✅');pull().then(()=>render())});return;}
    case'eliminarConta':{if(!confirm('Eliminar a tua conta?\nOs teus dados pessoais serão apagados ou anonimizados e perdes o acesso. Esta ação não pode ser desfeita.'))return;const t=prompt('Para confirmar, escreve ELIMINAR:','');if((t||'').trim().toUpperCase()!=='ELIMINAR')return toast('Eliminação cancelada.');sb.rpc('eliminar_minha_conta').then(async r=>{if(r.error)return toast(r.error.message);toast('Conta eliminada. Até breve 💛');await sair()});return;}
    case'ctFiltro':CF.f=d.v;return render();
    case'pedFiltro':PF=d.v;return render();
    case'avLimpar':AV.para=null;return render();
    case'admAviso':AV.para=d.id;V={name:'avisos'};return render();
    case'avEnviar':{const t=(val('avT')||'').trim(),x=(val('avX')||'').trim();if(t.length<2)return toast('Escreve o título do aviso.');if(x.length<2)return toast('Escreve a mensagem.');
      const dest=AV.para?null:(val('avDest')||'todos'),nome=AV.para?(nomeDe(AV.para)||'esta conta'):({todos:'todos os utilizadores',cliente:'todos os clientes',empresa:'todas as empresas',motoboy:'todos os motoboys'})[dest];
      if(!confirm('Enviar este aviso a '+nome+'?'))return;
      sb.rpc('admin_enviar_aviso',{p_para:AV.para||null,p_alvo:dest,p_titulo:t,p_texto:x,p_nivel:val('avNiv')||'aviso',p_push:!!($('#avP')||{}).checked}).then(r=>{if(r.error)return toast('Erro: '+r.error.message);toast('Aviso enviado a '+(r.data||0)+' pessoa(s) ✅');AV.para=null;pull().then(()=>render())});return;}
    case'avLer':{sb.from('avisos_lidos').insert({aviso_id:d.id,user_id:SESS}).then(()=>{});(D.avLidos=D.avLidos||[]).push({aviso_id:d.id,user_id:SESS});return render();}
    case'admBloq':{const m=prompt('Motivo do bloqueio (o utilizador vai ver esta mensagem):','Violação dos termos de uso');if(m===null)return;sb.rpc('admin_bloquear',{p_id:d.id,p_motivo:m}).then(r=>{if(r.error)return toast('Erro: '+r.error.message);toast('Conta bloqueada 🚫');pull().then(()=>render())});return;}
    case'admDesbloq':{if(!confirm('Desbloquear esta conta?'))return;sb.rpc('admin_desbloquear',{p_id:d.id}).then(r=>{if(r.error)return toast('Erro: '+r.error.message);toast('Conta desbloqueada ✅');pull().then(()=>render())});return;}
    case'admDel':{const c=E(d.id);if(!confirm('Excluir a conta de '+(c.nomeCom||c.nome||'')+'?\nEsta ação não pode ser desfeita.'))return;const m=prompt('Motivo (fica no registo):','');if(m===null)return;sb.rpc('admin_eliminar_conta',{p_id:d.id,p_motivo:m}).then(r=>{if(r.error)return toast('Erro: '+r.error.message);toast('Conta excluída 🗑️');V={name:'contas'};pull().then(()=>render())});return;}
    case'admDias':{const n=parseInt(prompt('Quantos dias de plano oferecer? (1 a 365)','30'),10);if(!n)return;const pl=(prompt('Que plano? (basico, pro ou premium)',((D.sub||{})[d.id]||{}).plano||'basico')||'').trim().toLowerCase();if(!['basico','pro','premium'].includes(pl))return toast('Plano inválido.');sb.rpc('admin_dar_dias',{p_emp:d.id,p_plano:pl,p_dias:n}).then(r=>{if(r.error)return toast('Erro: '+r.error.message);toast('Dias de plano oferecidos 🎁');pull().then(()=>render())});return;}
    case'admPts':{const n=parseInt(prompt('Pontos a somar (ex.: 20) ou subtrair (ex.: -10):','10'),10);if(!n)return;const m=prompt('Motivo (opcional):','')||'';sb.rpc('admin_ajustar_pontos',{p_id:d.id,p_delta:n,p_motivo:m}).then(r=>{if(r.error)return toast('Erro: '+r.error.message);toast('Pontos ajustados ⭐');pull().then(()=>render())});return;}
    case'admCancelPed':{const m=prompt('Motivo do cancelamento:','Cancelado pela administração');if(m===null)return;if(!confirm('Cancelar este pedido?'))return;sb.rpc('admin_cancelar_pedido',{p_id:d.id,p_motivo:m}).then(r=>{if(r.error)return toast('Erro: '+r.error.message);toast('Pedido cancelado.');pull().then(()=>render())});return;}
    case'admConf':case'admRec':{const novo=a==='admConf'?'pago':'cancelado';
      sb.rpc('admin_confirmar_pagamento',{p_id:d.id,p_estado:novo}).then(x=>{if(x.error)return toast('Erro: '+x.error.message);const p=(D.pags||[]).find(q=>q.id===d.id);if(p)p.estado=novo;toast(novo==='pago'?'Pagamento confirmado ✅ Plano ativado.':'Pagamento recusado.');pull();render()});return;}
    case'resetMapa':try{localStorage.removeItem('mapaFonte');localStorage.removeItem('mapaReserva3')}catch(e){}mapaFonte=0;toast('Mapa reposto. Abre o acompanhamento de novo.');return;
    case'tema':tema(document.documentElement.dataset.theme==='dark'?'claro':'dark');return;
    case'cupaoPara':PRESET_EMP=d.id;V={name:'cupoes'};return render();
    case'aprovarEmp':sb.rpc('aprovar_empresa',{p_id:d.id}).then(x=>{if(x.error)return toast('Erro: '+x.error.message);const e=D.users.find(q=>q.id===d.id);if(e)e.aprovada=true;toast('Empresa aprovada ✅');pull();render()});return;
    case'catPick':CATF=d.v;return render();
    case'prodCatPick':PCATF=d.v;return render();
    case'rolePick':RF=colherRF();regRole=d.v;return render();
    case'resgatar':{const c=val('rg').trim();if(!c)return toast('Escreve o código.');sb.rpc('usar_cupao',{p_codigo:c}).then(x=>{if(x.error)return toast(x.error.message);confetti();toast(x.data);pull()});return;}
    case'gerarCod':{const el=$('#cc');if(el)el.value=Array.from({length:8},()=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.random()*32|0]).join('');return;}
    case'criarCupao':{const tp=val('ct'),pc=Number(val('cpc'))||null,dias=Number(val('cdi'))||null,mx=Number(val('cmx'))||null,dt=val('cat2'),al=val('cal'),pl=val('cpl');
      sb.rpc('admin_criar_cupao',{p_codigo:val('cc'),p_tipo:tp,p_percent:tp==='desconto'?pc:null,p_plano:tp==='desconto'?null:pl,p_dias:tp==='desconto'?null:dias,p_max:mx,p_ate:dt?new Date(dt+'T23:59:59').toISOString():null,p_empresa:al||null,p_nome:val('cnm').trim()||null}).then(x=>{if(x.error)return toast('Erro: '+x.error.message);toast('Cupão '+x.data+' criado ✅');pull()});return;}
    case'sortear':sb.rpc('sortear_cupao',{p_codigo:d.id}).then(x=>{if(x.error)return toast('Erro: '+x.error.message);toast('🏆 Vencedor: '+x.data);confetti();pull()});return;
    case'recusarEmp':{const m=prompt('Motivo da recusa (o que a empresa deve corrigir):','');if(m===null)return;sb.rpc('rejeitar_empresa',{p_id:d.id,p_motivo:m||'Dados em falta'}).then(x=>{if(x.error)return toast('Erro: '+x.error.message);toast('Cadastro recusado.');pull()});return;}
    case'verComp':{if(/^https?:/.test(d.path)){window.open(d.path,'_blank','noopener');return}sb.storage.from('comprovativos').createSignedUrl(d.path,300).then(x=>{if(x.error||!x.data)return toast('Não consegui abrir o comprovativo.');window.open(x.data.signedUrl,'_blank','noopener')});return;}
    case'verDoc':sb.storage.from('documentos').createSignedUrl(d.path,300).then(x=>{if(x.error||!x.data)return toast('Não consegui abrir o documento.');window.open(x.data.signedUrl,'_blank')});return;
    case'cancelar':ord(d.id).estado='cancelado';save();return render();
    case'nota':ord(d.id).nota=Number(d.v);save();return toast('Obrigado pela avaliação!'),render();
    case'aberta':u.aberta=(u.aberta===false);save();return render();
    case'taxa':u.taxa=Math.max(0,Number(val('tx'))||0);u.taxaKm=Math.max(0,Number(val('txk'))||0);save();toast('Taxa guardada.');return render();
    case'aceitar':ord(d.id).estado='aceite';save();return render();
    case'recusar':ord(d.id).estado='recusado';save();return render();
    case'atribuir':{const m=val('m-'+d.id);if(!m)return;const o=ord(d.id);o.motoId=m;o.estado='atribuido';save();return render();}
    case'addProd':return addProd();
    case'delProd':D.products=D.products.filter(p=>p.id!==d.id);save();return render();
    case'addMoto':return novoMoto(val('mn').trim(),val('me').trim().toLowerCase(),val('ms'),val('mt').trim(),u.id,val('mv'));
    case'est':ord(V.id).estado=d.v;save();return render();
    case'eta':{const o=ord(V.id);o.eta=Number(d.v);o.etaAt=Date.now();save();toast('Cliente avisado: '+d.v+' min.');return render();}
    case'enviarSup':{const t=val('supin').trim();if(!t)return toast('Escreve uma mensagem.');const uid=d.id;const si=$('#supin');
      sb.from('suporte').insert({user_id:uid,de:u.id,txt:t}).then(x=>{if(x.error)return toast('Mensagem não enviada: '+x.error.message);(D.suporte=D.suporte||[]).push({id:'tmp'+Date.now(),user_id:uid,de:u.id,txt:t,t:Date.now()});if(si)si.value='';const m=$('#supmsgs');if(m){m.innerHTML=suporteHtml(uid,u.id);m.scrollTop=m.scrollHeight}});return;}
    case'enviar':{const t=val('cm').trim();if(!t)return toast('Escreve uma mensagem.');const o=ord(V.id);if(!o)return;const cm=$('#cm');
      sb.from('messages').insert({order_id:o.id,de:u.id,txt:t}).then(x=>{if(x.error)return toast('Mensagem não enviada: '+x.error.message);(o.chat=o.chat||[]).push({de:u.role,txt:t,t:Date.now()});if(cm)cm.value='';const m=$('#msgs');if(m){m.innerHTML=chatHtml(o,u.role);m.dataset.n=String((o.chat||[]).length);m.scrollTop=m.scrollHeight}});return;}
    case'falhou':{stopGps();const o=ord(V.id);o.estado='falhou';delete D.track[o.id];save();}V={name:'home'};toast('Registado: não entregue.');return render();
    case'iniciar':return iniciar(ord(V.id)),render();
    case'sim':return simular(ord(V.id)),render();
    case'entregue':stopGps();{const o=ord(V.id);o.estado='entregue';delete D.track[o.id];save();}V={name:'home'};toast('Entrega concluída.');return render();
  }
}
document.addEventListener('click',()=>{try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch(e){}try{navigator.vibrate&&navigator.vibrate(8)}catch(e){}},true);
document.addEventListener('input',e=>{if(e.target.id==='cq'){CF.q=e.target.value;const l=$('#clist');if(l)l.innerHTML=contasLista()}});
addEventListener('input',e=>{if(e.target.id==='busca'){SEARCH=e.target.value;$('#lista').innerHTML=listaEmp()}});
document.addEventListener('change',e=>{if(e.target.id==='doc'){DOCF=e.target.files[0]||null;const n=$('#docnm');if(n)n.textContent=DOCF?'📎 '+DOCF.name:'';return}if(e.target.dataset&&e.target.dataset.cp&&e.target.files[0]){anexar(e.target.dataset.cp,e.target.files[0]);return}if(e.target.id==='fp'&&e.target.files[0]){upFoto(e.target.files[0]);return}if(e.target.id==='pf'){const n=$('#pfn');if(n)n.textContent=e.target.files[0]?'📎 '+e.target.files[0].name:''}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const fechaOpt=b.closest('#opt')&&['go','legal','sair','instalar'].includes(b.dataset.a);load();act(b.dataset.a,b.dataset);if(fechaOpt){const o=$('#opt');o.classList.remove('open');o.style.display='none';o.innerHTML=''}});

/* ---------- Atualização automática (como se fosse tempo real) ---------- */
function refresh(){
  if(V.name==='rota'){const o=ord(V.id);if(o&&o.estado==='em_rota')garantirGps(o)}
  if(map&&['track','rota'].includes(V.name)){const o=ord(V.id);upd();const m=$('#msgs');if(m&&o)m.innerHTML=chatHtml(o,V.name==='track'?'cliente':'motoboy');const dg=$('#diag');if(dg&&o)dg.innerHTML=V.name==='track'?diagCli(o):diagMoto();if(V.name==='track'&&o){$('#st').textContent=ES[o.estado];$('#sp').innerHTML=stepper(o);$('#ti').innerHTML='<b>'+etaTxt(o)+'</b>'}
    if(o&&o.estado==='entregue'){toast('🎉 Pedido entregue! Bom proveito.');confetti();V={name:'pedidos'};render()}}
  else if(map&&V.name==='equipa'){if(sigf()!==sig&&!typing())render();else frota()}else if(V.name==='chat'){const o=ord(V.id),m=$('#msgs');if(o&&m&&me()){const n=String((o.chat||[]).length);if(m.dataset.n!==n){m.dataset.n=n;m.innerHTML=chatHtml(o,me().role);m.scrollTop=m.scrollHeight}}}
  else if($('#supmsgs')){const el=$('#supmsgs'),uid2=el.dataset.uid,n2=String(suporteMsgs(uid2).length);if(el.dataset.n!==n2){el.dataset.n=n2;el.innerHTML=suporteHtml(uid2,SESS);el.scrollTop=el.scrollHeight}}
  else if(!map&&sigf()!==sig&&!typing())render();
}
setInterval(pull,20000);
document.body.insertAdjacentHTML('beforeend','<div id="splash">'+logo(104)+'<div class="wm big">Kamba<b>Express</b></div><p>Entregas no ponto exato</p></div>');setTimeout(()=>{const x=$('#splash');if(x){x.classList.add('off');setTimeout(()=>x.remove(),800)}},1800);
tema(localStorage.getItem('tema')||'claro');if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
$('#app').innerHTML='<div class="spin"></div>';
sb.auth.onAuthStateChange(ev=>{if(ev==='PASSWORD_RECOVERY'){RECOV=true;render()}});
(async()=>{if(/type=recovery/.test(location.hash))RECOV=true;if(LINK()||CONV())reg=true;const{data}=await sb.auth.getSession();SESS=data.session?data.session.user.id:null;SESSEMAIL=data.session?(data.session.user.email||''):'';await pull();
  {const us=data.session&&data.session.user;if(us&&!me()&&us.app_metadata&&us.app_metadata.provider&&us.app_metadata.provider!=='email'){SOCIAL=true;const md=us.user_metadata||{};RF={nome:md.full_name||md.name||'',email:us.email||''}}}
  const u=me(),l=LINK();if(u&&u.role==='cliente'&&l&&E(l).role==='empresa'){cart=[];cartEmp=l;V={name:'loja',id:l}}
  if(u){PEND={};try{sessionStorage.removeItem('kx_pend')}catch(e){}syncPush()}
  render();sb.channel('db').on('postgres_changes',{event:'*',schema:'public'},p=>{if(p.table==='tracking'){const r=p.new||{};if(r.order_id&&r.lat!=null){D.track[r.order_id]={lat:r.lat,lng:r.lng,t:Date.now()};if(!busy)refresh()}}else pull()}).subscribe()})();

/* ---------- Botão flutuante da Kamba AI ---------- */
(function(){
  const css=document.createElement('style');
  css.textContent=`.kdots{display:inline-flex;gap:4px;padding:12px 13px;border-radius:12px;background:#E7ECE6}.kdots i{width:7px;height:7px;border-radius:50%;background:#55665e;animation:kd 1.2s infinite}.kdots i:nth-child(2){animation-delay:.2s}.kdots i:nth-child(3){animation-delay:.4s}@keyframes kd{0%,60%,100%{transform:translateY(0);opacity:.4}30%{transform:translateY(-6px);opacity:1}}
#kfab{position:fixed;z-index:900;width:56px;height:56px;border-radius:50%;border:2px solid #fff;padding:0;margin:0;font-size:27px;line-height:1;background:linear-gradient(135deg,#FFD02E,#FF9F1C);box-shadow:0 6px 18px rgba(0,0,0,.3);touch-action:none;user-select:none;cursor:grab;display:none}
#kbox{position:fixed;z-index:901;right:12px;top:72px;width:min(330px,calc(100vw - 24px));height:min(430px,60vh);background:#fff;color:#14211c;border-radius:18px;box-shadow:0 12px 40px rgba(0,0,0,.35);display:none;flex-direction:column;overflow:hidden}
#kbox header{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:#14211c;color:#fff}#kbox header button{background:none;border:0;color:#fff;font-size:20px;width:auto;margin:0;padding:4px 6px}
#fabmsgs{flex:1;overflow:auto;padding:10px}#kbox footer{display:flex;gap:8px;padding:10px;border-top:1px solid #e3e8e2}#kin{flex:1;min-width:0;margin:0;background:#fff;color:#14211c}#kenv{width:auto;margin:0;border:0;border-radius:12px;padding:0 14px;background:#14211c;color:#fff;font-weight:700}`;
  document.head.appendChild(css);
  const fab=document.createElement('button');fab.id='kfab';fab.type='button';fab.textContent='🤖';fab.setAttribute('aria-label','Falar com a Kamba AI');
  const box=document.createElement('div');box.id='kbox';
  box.innerHTML='<header><b>🤖 Kamba AI</b><button type="button" id="kx" aria-label="Fechar">✕</button></header><div id="fabmsgs"></div><small style="padding:0 12px;color:#66756d">Usa o Google Gemini com o resumo dos teus pedidos. Não escrevas senhas.</small><footer><input id="kin" maxlength="1000" placeholder="Tens alguma dúvida?"><button type="button" id="kenv">Enviar</button></footer>';
  document.body.append(fab,box);
  let pos=null,ini=null,moveu=false,aberto=false,dono='',visto='';
  try{pos=JSON.parse(localStorage.getItem('kfabPos'))}catch(e){}
  const lim=(v,max)=>Math.min(Math.max(v,6),max-62);
  function por(){const p=pos||{x:innerWidth-70,y:innerHeight-160};fab.style.left=lim(p.x,innerWidth)+'px';fab.style.top=lim(p.y,innerHeight)+'px'}
  fab.addEventListener('pointerdown',e=>{const r=fab.getBoundingClientRect();ini={x:e.clientX,y:e.clientY,dx:e.clientX-r.left,dy:e.clientY-r.top};moveu=false;fab.setPointerCapture(e.pointerId)});
  fab.addEventListener('pointermove',e=>{if(!ini)return;if(!moveu&&Math.hypot(e.clientX-ini.x,e.clientY-ini.y)<8)return;moveu=true;pos={x:e.clientX-ini.dx,y:e.clientY-ini.dy};por()});
  fab.addEventListener('pointerup',()=>{ini=null;if(moveu)try{localStorage.setItem('kfabPos',JSON.stringify(pos))}catch(e){}});
  fab.addEventListener('pointercancel',()=>{ini=null});
  fab.addEventListener('click',()=>{if(moveu){moveu=false;return}aberto=!aberto;visto='';sinc()});
  box.querySelector('#kx').onclick=()=>{aberto=false;sinc()};
  box.querySelector('#kenv').onclick=()=>perguntarIA('#kin');
  box.querySelector('#kin').addEventListener('keydown',e=>{if(e.key==='Enter')perguntarIA('#kin')});
  function sinc(){
    const u=SESS?me():null,o=$('#opt'),ver=!!u&&u.role!=='admin'&&!u.bloqueado&&V.name==='home'&&!(o&&o.classList.contains('open'));
    if(dono!==(SESS||'')){dono=SESS||'';aberto=false;visto='';box.querySelector('#kin').value='';box.querySelector('#fabmsgs').innerHTML=''}
    fab.style.display=ver?'block':'none';box.style.display=ver&&aberto?'flex':'none';
    if(ver&&aberto){const n=suporteMsgs(SESS).length+':'+IAOCUPADA;if(n!==visto){visto=n;pintarIA();if(!suporteMsgs(SESS).length&&!IAOCUPADA)box.querySelector('#fabmsgs').innerHTML='<p style="color:#66756d">Olá! Escreve a tua dúvida e eu ajudo.</p>'}}
  }
  addEventListener('resize',por);por();setInterval(sinc,500);
})();

/* ---------- Interface profissional ---------- */
const ICP={gear:'M12 15a3 3 0 100-6 3 3 0 000 6zM19 12l2-1-2-4-2 1-2-1V4h-6v3L7 8 5 7l-2 4 2 1-0 1-2 1 2 4 2-1 2 1v3h6v-3l2-1 2 1 2-4-2-1z',user:'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6',lock:'M6 11h12v10H6zM8 11V7a4 4 0 018 0v4',bell:'M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4',palette:'M12 3a9 9 0 100 18c2 0 1-3 3-3h3c4 0 3-15-6-15zM7 11h.1M10 7h.1M15 7h.1',db:'M4 6c0-4 16-4 16 0s-16 4-16 0v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0',shield:'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM9 12l2 2 4-4',gift:'M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7C9 1 3 5 12 7c9-2 3-6 0 0',chat:'M4 4h16v13H9l-5 4z',out:'M10 4H4v16h6M15 8l4 4-4 4M19 12H9',pin:'M12 22s7-7 7-12a7 7 0 10-14 0c0 5 7 12 7 12zM12 12a2 2 0 100-4 2 2 0 000 4z',store:'M4 10v11h16V10M3 10l2-6h14l2 6H3M10 21v-6h4v6',moto:'M5 20a3 3 0 100-6 3 3 0 000 6zM19 20a3 3 0 100-6 3 3 0 000 6zM5 17h7l4-8h-4M15 6h3l1 11',box:'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',moon:'M20 14A8 8 0 1110 4a7 7 0 0010 10z',map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',phone:'M5 3h4l2 5-3 2a12 12 0 006 6l2-3 5 2v4c0 4-18 1-16-16z',mail:'M3 5h18v14H3zM3 6l9 7 9-7',star:'M12 3l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z',check:'M4 12l5 5L20 6',x:'M5 5l14 14M19 5L5 19',alert:'M12 3l10 18H2zM12 10v4M12 17h.1',camera:'M3 7h4l2-3h6l2 3h4v13H3zM12 17a4 4 0 100-8 4 4 0 000 8z',trash:'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14',search:'M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l5 5',doc:'M6 3h9l4 4v14H6zM9 11h7M9 15h7',card:'M3 5h18v14H3zM3 10h18',bot:'M5 8h14v12H5zM12 8V4M9 13h.1M15 13h.1M9 17h6',tag:'M3 3h8l10 10-8 8L3 11zM7 7h.1',nav:'M3 11l18-8-8 18-2-8z',info:'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v6M12 7h.1',sound:'M4 9v6h4l5 5V4L8 9zM17 8c3 2 3 6 0 8'};
const SVGI=n=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICP[n]}"/></svg>`;
const EMO={'⚙':'gear','👤':'user','👥':'user','🔑':'lock','🔒':'lock','🔔':'bell','🎨':'palette','💾':'db','🛡':'shield','🎁':'gift','💬':'chat','🚪':'out','📍':'pin','🏪':'store','🏬':'store','🏍':'moto','🛵':'moto','📦':'box','🛒':'box','🌙':'moon','🗺':'map','📞':'phone','📲':'phone','✉':'mail','📧':'mail','⭐':'star','🏆':'star','✅':'check','❌':'x','⚠':'alert','🚫':'alert','📷':'camera','🗑':'trash','🔍':'search','🔎':'search','📄':'doc','🧾':'doc','💳':'card','💰':'card','🤖':'bot','🏷':'tag','🧭':'nav','📡':'nav','ℹ':'info','🔊':'sound','🧹':'trash','📢':'bell'};
const EMRE=/(\p{Extended_Pictographic})\uFE0F?/gu;
// ícones só em menus, botões e títulos; o resto dos emojis fica como está
function semEmoji(n){const p=n.parentElement,t=n.nodeValue;
  if(!p||![...t.matchAll(EMRE)].some(m=>EMO[m[1]])||!p.closest('button,h2,.secmini,#opt span')||p.closest('#supmsgs,#fabmsgs,#kfab,#kbox,#toast,.leaflet-container,svg,option,.capa'))return;
  const f=document.createDocumentFragment();let u=0;
  for(const m of t.matchAll(EMRE)){const k=EMO[m[1]];if(!k)continue;f.append(t.slice(u,m.index));u=m.index+m[0].length;const e=document.createElement('span');e.innerHTML=SVGI(k);f.append(e.firstChild)}
  f.append(t.slice(u));n.replaceWith(f)}
function limpar(r){if(r.nodeType===3)return semEmoji(r);if(r.nodeType!==1)return;const w=document.createTreeWalker(r,4),l=[];while(w.nextNode())l.push(w.currentNode);l.forEach(semEmoji)}
const pubTop=()=>`<div class="pub"><b>Kamba <span>Express</span></b><div><button data-a="introEntrar">Entrar</button><button class="p" data-a="introCriar">Criar conta</button></div></div>`;
const pubAds=()=>`<div class="ads">${[['store','Tens um negócio?','Cria a tua loja e começa grátis.'],['pin','Entrega no ponto certo','Localização no mapa, sem confusão de moradas.'],['shield','Suporte próximo','WhatsApp 940 150 527 e Kamba AI.']].map(x=>`<article>${SVGI(x[0])}<div><b>${x[1]}</b><small>${x[2]}</small></div></article>`).join('')}</div>`;
const pref=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k)||'';localStorage.setItem(k,v)}catch(e){return''}};
function aplicarPrefs(){document.documentElement.style.fontSize=pref('k_fonte')==='g'?'18px':'';document.body.style.zoom=pref('k_fonte')==='g'?'1.08':'';document.body.classList.toggle('calmo',pref('k_calmo')==='1');document.body.classList.toggle('semia',pref('k_semia')==='1')}
const cats0=optCats,corpo0=optCorpo;
optCats=u=>{const c=cats0(u);c.splice(1,0,['conta','mail','Conta e email','Mudar email e sessões']);c.push(['prefs','gear','Preferências','Texto, animações e botão da IA'],['sobre','info','Sobre','Partilhar a Kamba Express']);return c};
optCorpo=(k,u)=>k==='conta'?`<div class="card"><b>Mudar email</b><p class="hint" id="kmail"></p><input id="knm" type="email" placeholder="Novo email"><button class="pri" data-k="email">Guardar email</button></div><button class="ghost" data-k="sairTodos">Terminar sessão em todos os aparelhos</button>`
 :k==='prefs'?`<button class="ghost" data-k="k_fonte" data-v="g">Texto maior: ${pref('k_fonte')==='g'?'ligado':'desligado'}</button><button class="ghost" data-k="k_calmo" data-v="1">Reduzir animações: ${pref('k_calmo')==='1'?'ligado':'desligado'}</button><button class="ghost" data-k="k_semia" data-v="1">Botão da Kamba AI: ${pref('k_semia')==='1'?'escondido':'visível'}</button><button class="ghost" data-k="pos">Repor posição do botão da IA</button>`
 :k==='sobre'?`<div class="card"><b>Kamba Express</b><small>Entregas no ponto exato, feitas em Angola.</small></div><button class="ghost" data-k="partilhar">Partilhar a aplicação</button>`:corpo0(k,u);
const des0=optDesenhar;optDesenhar=()=>{des0();const m=$('#kmail');if(m)sb.auth.getUser().then(r=>{m.textContent='Atual: '+(r.data&&r.data.user&&r.data.user.email||'—')})};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;
  if(k==='email'){const v=($('#knm').value||'').trim();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v))return toast('Escreve um email válido.');const r=await sb.auth.updateUser({email:v});return toast(r.error?'Não foi possível: '+r.error.message:'Pedido enviado. Se chegar um email de confirmação, abre-o para concluir.')}
  if(k==='sairTodos'){if(!confirm('Terminar a sessão em todos os aparelhos?'))return;await sb.auth.signOut({scope:'global'});return location.reload()}
  if(k==='pos'){pref('kfabPos','null');return location.reload()}
  if(k==='partilhar'){const d={title:'Kamba Express',url:location.origin};if(navigator.share)return navigator.share(d).catch(()=>{});await navigator.clipboard.writeText(d.url);return toast('Link copiado.')}
  pref(k,pref(k)===b.dataset.v?'':b.dataset.v);aplicarPrefs();optDesenhar()});
document.addEventListener('scroll',e=>{const o=e.target;if(o&&o.id==='obs'){const i=Math.round(o.scrollLeft/o.clientWidth);document.querySelectorAll('.obd i').forEach((d,n)=>d.classList.toggle('on',n===i))}},true);
document.head.insertAdjacentHTML('beforeend',`<style>svg.ic{width:1.25em!important;height:1.25em!important;vertical-align:-.25em;flex:none;display:inline-block;position:static}
.pub{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;background:#0F1512;color:#fff;position:sticky;top:0;z-index:50}.pub span{color:#FFD02E}.pub div{display:flex;gap:6px}.pub button{width:auto;margin:0;padding:8px 13px;border-radius:999px;border:1px solid #ffffff40;background:none;color:#fff;font-weight:600;font-size:13px}.pub button.p{background:#FFD02E;border-color:#FFD02E;color:#0F1512}
.ob{padding:18px;text-align:center}.obs{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}.obs section{min-width:100%;scroll-snap-align:center;padding:14px 10px;box-sizing:border-box}.obi{width:150px;height:150px;margin:12px auto 22px;border-radius:40px;display:grid;place-items:center;background:linear-gradient(145deg,#14211c,#245543);color:#FFD02E;box-shadow:0 18px 40px #14211c40}.obi svg.ic{width:72px!important;height:72px!important;stroke-width:1.4}.obd{display:flex;justify-content:center;gap:6px;margin:6px 0 18px}.obd i{width:7px;height:7px;border-radius:9px;background:#b9c3bd;transition:.2s}.obd i.on{width:22px;background:#0F1512}
.ads{display:grid;gap:10px;padding:16px}.ads article{display:flex;gap:12px;align-items:center;padding:14px;border-radius:16px;background:var(--card);border:1px solid var(--line)}.ads article svg.ic{width:40px!important;height:40px!important;padding:9px;box-sizing:border-box;border-radius:12px;background:#FFF1B8;color:#0F1512}.ads small{display:block;color:var(--mut)}
#app .card{border:1px solid var(--line);box-shadow:0 1px 3px #0f15120d}#app button.pri,#opt button.pri{letter-spacing:.2px}
.calmo *{animation:none!important;transition:none!important}.semia #kfab,.semia #kbox{display:none!important}</style>`);
new MutationObserver(l=>l.forEach(m=>{if(m.type==='characterData')semEmoji(m.target);else m.addedNodes.forEach(limpar)})).observe(document.body,{childList:true,subtree:true,characterData:true});
aplicarPrefs();limpar(document.body);

/* ---------- Painel da empresa: stock e clientes ---------- */
function painelEmpresa(){
  const u=SESS&&me(),a=$('#app');if(!u||u.role!=='empresa'||!a||$('#pemp'))return;let h='';
  if(V.name==='produtos'){const ps=D.products.filter(p=>p.empId===u.id),baixo=ps.filter(p=>p.stock!=null&&p.stock<=3).length;
    if(ps.length)h=`<h2>Controlo de stock</h2><p class="hint">${ps.length} produto(s) · ${baixo} com stock baixo</p>${[...ps].sort((x,y)=>(x.stock??1e9)-(y.stock??1e9)).map(p=>`<div class="card"><b>${esc(p.nome)}</b><small style="display:block${p.stock!=null&&p.stock<=3?';color:#C23B27;font-weight:700':''}">${kz(p.preco)} · ${p.stock==null?'stock ilimitado':p.stock+' em stock'}</small><div class="row" style="gap:8px;margin-top:8px"><button class="ghost sm" data-emp="stock" data-id="${p.id}" style="margin:0">Alterar stock</button><button class="ghost sm" data-emp="preco" data-id="${p.id}" style="margin:0">Alterar preço</button></div></div>`).join('')}`}
  if(V.name==='resumoEmp'){const c={};D.orders.filter(o=>o.empId===u.id).forEach(o=>{const x=c[o.cliId]||(c[o.cliId]={n:0,t:0,d:0});x.n++;if(o.estado==='entregue')x.t+=o.total||0;x.d=Math.max(x.d,o.criado||0)});
    const l=Object.entries(c).sort((x,y)=>y[1].t-x[1].t).slice(0,20);
    h=`<h2>Os meus clientes</h2>${l.length?l.map(([id,x])=>`<div class="card"><b>${esc(nomeDe(id)||'Cliente')}</b><small style="display:block">${x.n} pedido(s) · ${kz(x.t)} em entregas concluídas · último: ${new Date(x.d).toLocaleDateString('pt-PT')}</small></div>`).join(''):'<p class="hint">Os clientes aparecem aqui depois do primeiro pedido.</p>'}`}
  if(!h)return;const d=document.createElement('div');d.id='pemp';d.innerHTML=h;
  const alvo=a.querySelector('main')||a,nav=alvo.querySelector(':scope>nav');nav?alvo.insertBefore(d,nav):alvo.appendChild(d)}
const render0=render;render=function(){const r=render0.apply(this,arguments);painelEmpresa();return r};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-emp]');if(!b)return;
  const p=D.products.find(x=>x.id===b.dataset.id);if(!p||p.empId!==SESS)return;const k=b.dataset.emp;
  const v=prompt(k==='stock'?'Quantidade em stock (vazio = ilimitado):':'Novo preço em Kz:',k==='stock'?(p.stock??''):p.preco);if(v===null)return;
  const t=v.trim(),n=Number(t);if((t===''&&k==='preco')||(t!==''&&(!Number.isInteger(n)||n<0||(k==='preco'&&n===0))))return toast('Escreve um número inteiro válido.');
  const val=t===''?null:n;const r=await sb.from('products').update({[k]:val}).eq('id',p.id);
  if(r.error)return toast('Não foi possível guardar: '+r.error.message);
  p[k]=val;toast('Guardado.');await pull();render()});

/* ---------- Logística: motoboy livre mais próximo ---------- */
const kmEntre=(a,b)=>{const r=Math.PI/180,x=Math.sin((b.lat-a.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((b.lng-a.lng)*r/2)**2;return 12742*Math.asin(Math.sqrt(x))};
const ESCOLHA={};
document.addEventListener('change',e=>{const s=e.target;if(s.id&&s.id.startsWith('m-'))ESCOLHA[s.id]=s.value});
function sugerirMotoboy(){
  const u=SESS&&me();if(!u||u.role!=='empresa')return;
  document.querySelectorAll('select[id^="m-"]').forEach(sel=>{if(sel.dataset.sug)return;sel.dataset.sug='1';
    const l=[...sel.options].map(o=>{const m=D.users.find(x=>x.id===o.value)||{},livre=m.id&&stM(m)==='disponivel';
      const km=livre&&u.lat!=null&&m.lat!=null?kmEntre(u,m):null;return{o,livre,km}});
    l.sort((a,b)=>(b.livre-a.livre)||((a.km??1e9)-(b.km??1e9)));
    l.forEach(x=>{if(x.km!=null)x.o.textContent+=' · '+x.km.toFixed(1)+' km';sel.appendChild(x.o)});
    const p=l[0];if(!p)return;sel.value=ESCOLHA[sel.id]||p.o.value;
    const aviso=!p.livre?'Nenhum motoboy livre neste momento.':u.lat==null?'Marca a localização da loja em Definições › Perfil para ver o mais próximo.':p.km==null?'Há motoboy livre, ainda sem localização.':'Sugerido: o mais próximo da loja (última posição conhecida).';
    sel.insertAdjacentHTML('beforebegin',`<small class="hint" style="display:block">${aviso}</small>`)})}
const render1=render;render=function(){const r=render1.apply(this,arguments);sugerirMotoboy();return r};
// o motoboy disponível partilha a posição; ao ficar indisponível, é apagada
function posicaoMoto(){const u=SESS&&me();if(!u||u.role!=='motoboy'||u.status!=='disponivel'||document.hidden||!navigator.geolocation)return;
  navigator.geolocation.getCurrentPosition(p=>{const m=me();if(!m||m.status!=='disponivel')return;const n={lat:p.coords.latitude,lng:p.coords.longitude};
    if(m.lat!=null&&kmEntre(m,n)<0.05)return;m.lat=n.lat;m.lng=n.lng;save()},()=>{},{enableHighAccuracy:true,timeout:15000})}
document.addEventListener('click',e=>{if(!e.target.closest('[data-a="disp"]'))return;setTimeout(()=>{const m=SESS&&me();if(!m||m.role!=='motoboy')return;
  if(m.status==='disponivel')posicaoMoto();else{m.lat=null;m.lng=null;save()}},0)},true);
setInterval(posicaoMoto,60000);setTimeout(posicaoMoto,8000);

/* ---------- Números do negócio (admin) ---------- */
const COMISSAO=0.02;
function negocio(){
  const u=SESS&&me(),a=$('#app');if(!u||u.role!=='admin'||V.name!=='hist'||!a||$('#neg'))return;
  const ini=new Date();ini.setDate(1);ini.setHours(0,0,0,0);
  const mes=D.orders.filter(o=>o.criado>=+ini),ent=mes.filter(o=>o.estado==='entregue'),falhas=mes.filter(o=>['cancelado','recusado','falhou'].includes(o.estado)).length;
  const venda=o=>Math.max(0,(o.total||0)-(o.taxa||0)),gmv=ent.reduce((t,o)=>t+venda(o),0);
  const subs=Object.values(D.sub||{}).filter(s=>s.ate>Date.now()&&s.plano!=='bonus'),mrr=subs.reduce((t,s)=>t+((PLANOS.find(p=>p.k===s.plano)||{}).p||0),0);
  const por={};ent.forEach(o=>por[o.empId]=(por[o.empId]||0)+venda(o));
  const meta=[10,25,50,90].find(n=>subs.length<n)||90;
  const linha=(n,v)=>`<div class="row" style="padding:6px 0;border-top:1px solid var(--line)"><span>${n}</span><b>${v}</b></div>`;
  const d=document.createElement('div');d.id='neg';
  d.innerHTML=`<h2>Negócio · este mês</h2><div class="card">${linha('Vendas concluídas (sem entrega)',kz(gmv))}${linha('Comissão estimada (2%)',kz(Math.round(gmv*COMISSAO)))}${linha('Mensalidades ativas (estimativa)',kz(mrr))}${linha('Pedidos entregues',ent.length)}${linha('Taxa de conclusão',ent.length+falhas?Math.round(ent.length*100/(ent.length+falhas))+'%':'—')}${linha('Empresas com plano ativo',subs.length+' de '+meta+' (meta)')}</div>
  <div class="card"><b>Comissão por empresa</b>${Object.entries(por).sort((x,y)=>y[1]-x[1]).map(([id,v])=>linha(esc(nomeDe(id)||'Empresa'),kz(Math.round(v*COMISSAO)))).join('')||'<p class="hint">Ainda sem vendas concluídas este mês.</p>'}<small class="hint">Só cálculo: o site não cobra nada automaticamente.</small></div>`;
  const alvo=a.querySelector('main')||a,nav=alvo.querySelector(':scope>nav');nav?alvo.insertBefore(d,nav):alvo.appendChild(d)}
const render2=render;render=function(){const r=render2.apply(this,arguments);negocio();return r};

/* ---------- Destaques pagos ---------- */
let DQ={ativos:[],meus:[]},DQUEM='';
async function carregarDestaques(){if(!SESS)return;const [a,m]=await Promise.all([sb.rpc('destaques_ativos'),sb.from('destaques').select('*').order('created_at',{ascending:false}).limit(50)]);
  const n={ativos:(a.data||[]).map(x=>x.emp_id),meus:m.data||[]};if(JSON.stringify(n)!==JSON.stringify(DQ)){DQ=n;render()}}
function verDestaques(){
  const u=SESS&&me(),a=$('#app');if(!u||!a||$('#dq'))return;if(DQUEM!==SESS){DQUEM=SESS;DQ={ativos:[],meus:[]};setTimeout(carregarDestaques,0)}
  let h='',topo=false;
  if(u.role==='cliente'&&V.name==='home'){topo=true;const l=DQ.ativos.filter(id=>E(id).role==='empresa'&&ativa(id));
    if(l.length)h=`<h2>Em destaque</h2>${l.map(id=>`<button class="card" data-a="go" data-v="loja" data-id="${id}" style="display:flex;align-items:center;gap:10px;width:100%;text-align:left">${avatar(E(id))}<b>${esc(nomeDe(id))}</b></button>`).join('')}`}
  if(u.role==='empresa'&&V.name==='planos'){const p=DQ.meus.find(x=>x.emp_id===u.id&&x.estado==='pendente'),ate=DQ.meus.filter(x=>x.emp_id===u.id&&x.estado==='pago').map(x=>Date.parse(x.ate)).sort((x,y)=>y-x)[0];
    h=`<h2>Destaque no marketplace</h2><div class="card"><small>A tua loja aparece no topo para os clientes.</small>${ate>Date.now()?`<p><b>Em destaque até ${new Date(ate).toLocaleDateString('pt-PT')}</b></p>`:''}${p?`<p><b>Pedido de ${p.dias} dias: ${kz(p.preco)}</b></p><small>${PAGAR_INFO}. Envia o comprovativo pelo WhatsApp 940 150 527. Ativamos depois de confirmar o pagamento.</small>`:`<div class="row" style="gap:8px;margin-top:8px"><button class="pri sm" data-dq="7" style="margin:0">7 dias · 2 000 Kz</button><button class="pri sm" data-dq="30" style="margin:0">30 dias · 6 000 Kz</button></div>`}</div>`}
  if(u.role==='admin'&&V.name==='home'){const l=DQ.meus.filter(x=>x.estado==='pendente');
    if(l.length)h=`<h2>Destaques por confirmar</h2>${l.map(x=>`<div class="card"><b>${esc(nomeDe(x.emp_id))}</b><small style="display:block">${x.dias} dias · ${kz(x.preco)}</small><div class="row" style="gap:8px;margin-top:8px"><button class="pri sm" data-dq="ok" data-id="${x.id}" style="margin:0">Confirmar pagamento</button><button class="ghost sm" data-dq="nao" data-id="${x.id}" style="margin:0">Recusar</button></div></div>`).join('')}`}
  if(!h)return;const d=document.createElement('div');d.id='dq';d.innerHTML=h;const alvo=a.querySelector('main')||a,nav=alvo.querySelector(':scope>nav');
  if(topo)alvo.querySelector(':scope>header')?alvo.querySelector(':scope>header').after(d):alvo.prepend(d);else nav?alvo.insertBefore(d,nav):alvo.appendChild(d)}
const render3=render;render=function(){const r=render3.apply(this,arguments);verDestaques();return r};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-dq]');if(!b||b.disabled)return;const k=b.dataset.dq;
  if((k==='ok'||k==='nao')&&!confirm(k==='ok'?'Já confirmaste que o dinheiro entrou?':'Recusar este pedido?'))return;b.disabled=true;
  const r=k==='7'||k==='30'?await sb.from('destaques').insert({emp_id:SESS,dias:+k}):await sb.rpc('admin_destaque',{p_id:b.dataset.id,p_ok:k==='ok'});
  b.disabled=false;if(r.error)return toast('Erro: '+r.error.message);toast('Guardado.');carregarDestaques()});
setInterval(carregarDestaques,60000);

/* ---------- Termos e privacidade: atualização de dezembro de 2026 ---------- */
function termosNovos(){
  const a=$('#app');if(V.name!=='termos'||!a||$('#tn'))return;
  const s=(t,x)=>`<p><b>${t}</b><br>${x}</p>`;
  const d=document.createElement('div');d.id='tn';d.className='card';
  d.innerHTML='<h2>Atualização de 26/12/2026</h2><p class="hint">Se algum texto mais abaixo ou acima for diferente, vale esta atualização.</p>'
  +s('Planos','Starter grátis (20 produtos, 1 motoboy). Planos mensais: Pro 7 500 Kz, Business 15 000 Kz e Enterprise desde 35 000 Kz. Teste de 14 dias com os limites do Pro.')
  +s('Destaques','7 dias por 2 000 Kz e 30 dias por 6 000 Kz. O destaque começa depois de confirmarmos o pagamento e não garante vendas.')
  +s('Comissão','Atualmente não cobramos comissão sobre as vendas. Se isso mudar, as empresas serão avisadas com pelo menos 30 dias de antecedência e poderão deixar a plataforma sem penalização.')
  +s('Kamba AI','As perguntas e um resumo dos últimos pedidos (estado, valor e data) e do plano são enviados ao Google Gemini para gerar a resposta. A IA pode errar; para pagamentos, contas e reclamações usa o atendimento humano.')
  +s('Localização do motoboy','Enquanto está disponível e com o site aberto, a posição é partilhada para sugerir entregas. Ao ficar indisponível, é apagada.');
  const alvo=a.querySelector('main')||a,h=alvo.querySelector('h2');h?h.before(d):alvo.appendChild(d)}
const render4=render;render=function(){const r=render4.apply(this,arguments);termosNovos();return r};

/* ---------- Importar catálogo (CSV) ---------- */
function lerCatalogo(txt){const ok=[],mas=[];
  txt.replace(/^\uFEFF/,'').split(/\r?\n/).forEach((l,i)=>{if(!l.trim())return;const sep=l.includes(';')?';':l.includes('\t')?'\t':',';
    const [nome='',preco='',stock='',categoria='']=l.split(sep).map(x=>x.trim().replace(/^"|"$/g,''));
    if(i===0&&/^nome$/i.test(nome))return;const p=preco.replace(/\s|kz/gi,'');
    if(!nome||!/^\d+$/.test(p)||!+p||(stock&&!/^\d+$/.test(stock)))return mas.push(i+1);
    ok.push({nome:nome.slice(0,80),preco:+p,stock:stock?+stock:null,categoria:categoria||null})});
  return{ok,mas}}
function verImportar(){const u=SESS&&me(),a=$('#app');if(!u||u.role!=='empresa'||V.name!=='produtos'||!a||$('#imp'))return;
  const d=document.createElement('div');d.id='imp';d.className='card';
  d.innerHTML='<b>Importar vários produtos</b><small style="display:block">No Excel ou Google Sheets: colunas <b>nome; preço; stock; categoria</b>, um produto por linha. Guarda como CSV. Stock e categoria são opcionais.</small><input id="impf" type="file" accept=".csv,.txt,text/csv,text/plain" style="margin-top:8px">';
  const alvo=a.querySelector('main')||a,nav=alvo.querySelector(':scope>nav');nav?alvo.insertBefore(d,nav):alvo.appendChild(d)}
const render5=render;render=function(){const r=render5.apply(this,arguments);verImportar();return r};
document.addEventListener('change',async e=>{if(e.target.id!=='impf')return;const f=e.target.files[0];e.target.value='';if(!f)return;
  if(f.size>200000)return toast('Ficheiro demasiado grande.');const {ok,mas}=lerCatalogo(await f.text());
  const tem=new Set(D.products.filter(p=>p.empId===SESS).map(p=>p.nome.toLowerCase())),novos=ok.filter(p=>!tem.has(p.nome.toLowerCase())&&tem.add(p.nome.toLowerCase()));
  if(!novos.length)return toast('Não há produtos novos válidos neste ficheiro.');
  if(!confirm(`Importar ${novos.length} produto(s)?`+(ok.length-novos.length?`\n${ok.length-novos.length} repetido(s) ignorado(s).`:'')+(mas.length?`\nLinhas com erro: ${mas.slice(0,8).join(', ')}`:'')))return;
  const r=await sb.from('products').insert(novos.map(p=>({...p,id:uid(),emp_id:SESS})));
  if(r.error)return toast('Nada foi importado: '+r.error.message);toast(novos.length+' produto(s) importado(s).');await pull();render()});

/* ---------- Relatório da empresa ---------- */
let RELDIAS=30;
const relPedidos=()=>D.orders.filter(o=>o.empId===SESS&&o.criado>=Date.now()-RELDIAS*864e5);
function relCSV(){const cel=v=>{let t=String(v??'');if(/^[=+\-@]/.test(t))t="'"+t;return'"'+t.replace(/"/g,'""')+'"'};
  const l=[['Data','Referência','Cliente','Produtos','Estado','Taxa de entrega','Total']].concat(relPedidos().map(o=>[new Date(o.criado).toLocaleDateString('pt-PT'),o.ref||'',nomeDe(o.cliId)||'Cliente',(o.items||[]).map(i=>i.q+'x '+i.nome).join(', '),o.estado,o.taxa||0,o.total||0]));
  return'\uFEFF'+l.map(r=>r.map(cel).join(';')).join('\r\n')}
function verRelatorio(){const u=SESS&&me(),a=$('#app');if(!u||u.role!=='empresa'||V.name!=='resumoEmp'||!a||$('#rel'))return;
  const ent=relPedidos().filter(o=>o.estado==='entregue'),tot=ent.reduce((t,o)=>t+(o.total||0)-(o.taxa||0),0),top={};
  ent.forEach(o=>(o.items||[]).forEach(i=>top[i.nome]=(top[i.nome]||0)+i.q));
  const d=document.createElement('div');d.id='rel';
  d.innerHTML=`<h2>Relatório</h2><div class="card"><div class="row" style="gap:8px">${[7,30,90].map(n=>`<button class="${RELDIAS===n?'pri':'ghost'} sm" data-rel="${n}" style="margin:0">${n} dias</button>`).join('')}</div><p><b>${kz(tot)}</b> em vendas concluídas (sem entrega)<br>${ent.length} entregue(s) · média ${kz(ent.length?Math.round(tot/ent.length):0)}</p>${Object.entries(top).sort((x,y)=>y[1]-x[1]).slice(0,5).map(([n,q])=>`<small style="display:block">${q} × ${esc(n)}</small>`).join('')}<button class="ghost" data-rel="csv">Descarregar para Excel (CSV)</button></div>`;
  const alvo=a.querySelector('main')||a,nav=alvo.querySelector(':scope>nav');nav?alvo.insertBefore(d,nav):alvo.appendChild(d)}
const render6=render;render=function(){const r=render6.apply(this,arguments);verRelatorio();return r};
document.addEventListener('click',e=>{const b=e.target.closest('[data-rel]');if(!b)return;
  if(b.dataset.rel!=='csv'){RELDIAS=+b.dataset.rel;return render()}
  if(!relPedidos().length)return toast('Não há pedidos neste período.');
  const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([relCSV()],{type:'text/csv;charset=utf-8'}));l.download=`kamba-relatorio-${RELDIAS}dias.csv`;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(l.href),5000)});

/* ---------- Motoboy a deslizar no mapa ---------- */
function deslizar(m){
  if(m._desliza)return;m._desliza=true;const por=m.setLatLng.bind(m);let quadro=0,antes=Date.now();
  m.setLatLng=ll=>{const a=m.getLatLng(),b=L.latLng(ll),agora=Date.now(),dur=Math.min(Math.max(agora-antes,800),6000);antes=agora;
    cancelAnimationFrame(quadro);
    if(Math.abs(b.lat-a.lat)+Math.abs(b.lng-a.lng)>0.02){por(b);return m} // salto muito grande: vai direto
    const ini=performance.now(),passo=t=>{const f=Math.min(Math.max((t-ini)/dur,0),1);por([a.lat+(b.lat-a.lat)*f,a.lng+(b.lng-a.lng)*f]);if(f<1)quadro=requestAnimationFrame(passo)};
    quadro=requestAnimationFrame(passo);return m}}
const upd0=upd;upd=function(fit){const r=upd0.apply(this,arguments);if(mk.m)deslizar(mk.m);return r};
// quem acompanha pede a posição a cada 3 s (não depende só do tempo real)
let aLer=false;
setInterval(async()=>{const u=SESS&&me();if(aLer||!u||u.role==='motoboy'||V.name!=='rota'||document.hidden||!map)return;aLer=true;const id=V.id;
  try{const r=await sb.from('tracking').select('lat,lng').eq('order_id',id).maybeSingle(),p=r.data,t=D.track[id];
    if(p&&p.lat!=null&&V.name==='rota'&&V.id===id&&(!t||t.lat!==p.lat||t.lng!==p.lng)){D.track[id]={lat:p.lat,lng:p.lng,t:Date.now()};
      if(SNAP.track)SNAP.track[id]=JSON.stringify({order_id:id,lat:p.lat,lng:p.lng});upd()}
  }catch(e){}finally{aLer=false}},3000);
