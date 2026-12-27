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
  if(!/^\d{9}$/.test(dig(tel)))return toast('Põe o tele