/* Kamba Express — aplicação (Parte 1/3) */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)});
const kz=n=>Number(n).toLocaleString('pt-PT')+' Kz';
const ES={novo:'Novo',aceite:'Aceite',atribuido:'Motoboy atribuído',recolhido:'Pedido recolhido',em_rota:'Em trânsito',chegou:'Motoboy chegou',entregue:'Entregue',falhou:'Não entregue',recusado:'Recusado',cancelado:'Cancelado'};
const ATIVOS=['atribuido','recolhido','em_rota','chegou'];
function distKm(a,b,c,d){const R=6371,r=Math.PI/180,x=(c-a)*r,y=(d-b)*r,h=Math.sin(x/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin(y/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
const distM=(a,b,c,d)=>distKm(a,b,c,d)*1000;
function etaTxt(o){if(!o)return '';if(o.estado==='chegou')return 'O motoboy chegou ao local.';if(o.estado!=='em_rota')return '';
  let m=null;
  const manualValido=o.eta!=null&&o.etaAt&&(Date.now()-o.etaAt)<60*60000;
  if(manualValido){const calc=Math.round(o.eta-(Date.now()-o.etaAt)/60000);if(calc>0&&calc<=180)m=calc}
  if(m==null){const t=D.track&&D.track[o.id];if(mk&&mk.min)m=mk.min;else if(t&&o.lat!=null&&o.lng!=null){const calc=Math.round((distKm(t.lat,t.lng,o.lat,o.lng)/20)*60);if(calc>0&&calc<=180)m=calc}}
  return m?`Chega em cerca de ${m} min.`:'A calcular o tempo de chegada…'}
const chatHtml=(o,role)=>(o.chat||[]).map(m=>`<div style="text-align:${m.de===role?'right':'left'};margin:4px 0"><span style="display:inline-block;padding:7px 11px;border-radius:12px;background:${m.de===role?'var(--sun)':'#E7ECE6'}">${esc(m.txt)}</span></div>`).join('')||'<p class="hint">Sem mensagens. Escreve a primeira.</p>';
const chatBox=(o,role)=>`<div class="card"><b>Conversa</b><div id="msgs" style="max-height:46vh;overflow:auto;padding-right:4px">${chatHtml(o,role)}</div><div class="row" style="margin-top:8px"><input id="cm" placeholder="Escreve uma mensagem" style="margin:0"><button class="pri sm" data-a="enviar">Enviar</button></div></div>`;
const toS=r=>({id:r.id,user_id:r.user_id,de:r.de,txt:r.txt,t:Date.parse(r.created_at)});
const suporteMsgs=uid=>(D.suporte||[]).filter(m=>m.user_id===uid).slice().sort((a,b)=>a.t-b.t);
const suporteHtml=(uid,meId)=>{const ms=suporteMsgs(uid);return ms.length?ms.map(m=>`<div style="text-align:${m.de===meId?'right':'left'};margin:4px 0"><span style="display:inline-block;padding:7px 11px;border-radius:12px;background:${m.de===meId?'var(--sun)':'#E7ECE6'}">${esc(m.txt)}</span></div>`).join(''):'<p class="hint">Ainda sem mensagens. Escreve a primeira.</p>'};
const suporteBox=uid=>`<div class="card"><b>Conversa com o suporte</b><small>Escreve diretamente à equipa Kamba Express sobre qualquer assunto.</small><div id="supmsgs" data-uid="${uid}" style="max-height:40vh;overflow:auto;padding-right:4px;margin-top:8px">${suporteHtml(uid,SESS)}</div><div class="row" style="margin-top:8px"><input id="supin" placeholder="Escreve a tua mensagem" style="margin:0"><button class="pri sm" data-a="enviarSup" data-id="${uid}">Enviar</button></div></div>`;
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
const erroAuth=m=>/banned|suspend/i.test(m)?'Esta conta foi suspensa. Fala com o suporte.':/already|registered/i.test(m)?'Esse email já está registado.':/invalid login/i.test(m)?'Email ou senha errados.':/password/i.test(m)?'Senha inválida (mín. 8, com letras e números).':/fetch|network/i.test(m)?'Sem internet.':m;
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
    if(Notification.permission==='denied')return falha('As notificações estão bloqueadas. Ativa-as nas definições do site.');
    if(Notification.permission!=='granted'){if(silencioso)return 0;const p=await Notification.requestPermission();if(p!=='granted')return falha('Sem permissão não conseguimos avisar-te.')}
    const rg0=await navigator.serviceWorker.getRegistration();
    if(!rg0){try{await navigator.serviceWorker.register('sw.js')}catch(e){return falha('Falta o ficheiro sw.js no site.')}}
    const reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,no)=>setTimeout(()=>no(new Error('sw-timeout')),8000))]);
    let sub=await reg.pushManager.getSubscription();
    if(!sub){const k=await sb.functions.invoke('push',{body:{action:'chave'}});
      if(k.error||!k.data||!k.data.key)return falha('A função "push" não respondeu.');
      sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlB64(k.data.key)})}
    const j=sub.toJSON();
    const r=await sb.rpc('registar_push',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_ua:navigator.userAgent});
    if(r.error)return falha('Erro ao registar o aparelho: '+r.error.message);
    if(!silencioso){toast('Avisos ativados 🔔');sb.functions.invoke('push',{body:{action:'teste'}});render()}
    return 1;
  }catch(e){return falha('Não foi possível ativar os avisos: '+String(e&&e.message||e))}}
const syncPush=()=>{if(SESS&&pushSuportado()&&Notification.permission==='granted')ativarPush(true)};
const pushBanner=()=>{
  if(!SESS||V.name!=='home'||!('Notification' in window)||Notification.permission!=='default')return '';
  try{if(sessionStorage.getItem('kx_nopush'))return ''}catch(e){}
  if(iosSemApp())return `<div class="card"><b>🔔 Avisos no telemóvel</b><small>No iPhone, instala primeiro: Partilhar → Adicionar ao ecrã principal.</small><button class="ghost" data-a="fecharPush">Agora não</button></div>`;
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
  if(nome.split(/\s+/).filter(Boolean).length<2)return toast('Escreve o nome completo.');
  if(!validaTel(tel))return toast('O telefone tem 9 dígitos e começa por 9.');
  let ncom='',nif='',cat='',prov='',mun='',mor='',hor='';
  if(emp){ncom=v('ncom');nif=dig(v('nif'));cat=v('cat');prov=v('prov');mun=v('mun');mor=v('mor');hor=v('hor');
    if(ncom.length<3||!validaNIF(nif)||!cat||!prov||mun.length<2||mor.length<10||!DOCF)return toast('Preenche todos os dados e o documento da empresa.');}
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
  await pull();if(cod){await sb.rpc('registar_convite',{p_codigo:cod})}
  DOCF=null;RF={};regRole='cliente';SOCIAL=false;
  const u=me();if(!u)return toast('Não foi possível concluir.');
  entrar(u);PEND={};try{sessionStorage.removeItem('kx_pend')}catch(e){}}
async function logar(email,senha){
  const{data,error}=await sb.auth.signInWithPassword({email,password:senha});if(error)return toast(erroAuth(error.message));
  SESS=data.user.id;SESSEMAIL=data.user.email||'';await pull();const u=me();if(!u){SOCIAL=true;const md=(data.user&&data.user.user_metadata)||{};RF={nome:md.nome||'',tel:md.tel||'',email:SESSEMAIL};if(md.role==='empresa')regRole='empresa';toast('Completa a tua conta para continuar.');return render()}entrar(u)}
async function sair(){try{const rg=await navigator.serviceWorker.getRegistration();const sb2=rg&&await rg.pushManager.getSubscription();if(sb2)await sb.rpc('remover_push',{p_endpoint:sb2.endpoint})}catch(e){}await sb.auth.signOut();SESS=null;SOCIAL=false;RF={};PEND={};try{sessionStorage.removeItem('kx_pend')}catch(e){}seenO=null;seenM=0;V={name:'home'};await pull();render()}
async function novoMoto(nome,email,senha,tel,empId,veiculo){
  if(!/^\d{9}$/.test(dig(tel)))return toast('Põe o telefone do motoboy (9 dígitos).');
  if(!nome||!email||!validaSenha(senha))return toast('Verifica os dados e a senha do motoboy.');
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
function amigavel(m){m=String(m);if(/schema cache|could not find the .* (column|table|function)|column .* does not exist|relation .* does not exist/i.test(m))return ((typeof me==='function'&&me()||{}).role==='admin')?'A base de dados está desatualizada.':'Serviço temporariamente indisponível.';return /row-level security|permission denied|not authorized/i.test(m)?'Não tens permissão para fazer isto.':/jwt|token.*expired|not authenticated/i.test(m)?'A sessão expirou.':/failed to fetch|networkerror|load failed/i.test(m)?'Sem ligação à internet.':m}
function toast(t){t=amigavel(t);const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(e._t);e._t=setTimeout(()=>e.style.display='none',3500)}
/* Kamba Express — aplicação (Parte 2/3) */
const LEGAL={denominacao:'',nif:'',sede:'',registo:'',email:'suporte@kambaexpress.ao',tel:'',pais:'Angola',lei:'Lei n.º 22/11 (Proteção de Dados Pessoais) e legislação comercial de Angola'};
let CONSENT=null;try{CONSENT=localStorage.getItem('kx_consent')}catch(e){}
const temConsent=()=>CONSENT==='all';
const legalLine=()=>`<p class="legal"><span data-a="legal" data-doc="termos">Termos</span> · <span data-a="legal" data-doc="privacidade">Privacidade</span> · <span data-a="legal" data-doc="reclamacoes">Reclamações</span><br>© 2026 Kamba Express</p>`;
const cookieBar=()=>CONSENT?'':`<div class="ckb" role="region" aria-label="Cookies"><span>Usamos armazenamento essencial para sessão e mapa. <a href="#" data-a="legal" data-doc="cookies">Saber mais</a></span><button data-a="consent">Aceitar</button></div>`;
const docHtml=k=>{
  const L=LEGAL,org=L.denominacao||'Kamba Express (identificação em atualização)';
  if(k==='termos')return `<div class="doc"><p><b>1. Objeto:</b> Plataforma de intermediação que liga clientes, empresas e estafetas em ${esc(L.pais)}.</p><p><b>2. Contas e elegibilidade:</b> Dados verdadeiros e 18+ ou com representante legal.</p><p><b>3. Pagamentos e planos:</b> Taxas, comissões e planos visíveis antes da confirmação.</p><p><b>4. Entregas:</b> Responsabilidade operacional conforme o papel de cada parte.</p><p><b>5. Suspensão:</b> Contas com fraude, abuso ou violação podem ser bloqueadas.</p><p><b>6. Lei aplicável:</b> ${esc(L.lei)}.</p></div>`;
  if(k==='privacidade')return `<div class="doc"><p><b>Responsável:</b> ${esc(org)} · NIF: ${esc(L.nif||'pendente')} · ${esc(L.email)}</p><p><b>Dados tratados:</b> Conta, contactos, moradas, GPS durante entregas ativas, encomendas e comprovativos.</p><p><b>Finalidade:</b> Execução do serviço, segurança, faturação e suporte.</p><p><b>Direitos:</b> Acesso, retificação, oposição e eliminação através de ${esc(L.email)} ou do suporte na app.</p></div>`;
  if(k==='cookies')return `<div class="doc"><p><b>Essenciais:</b> Sessão Supabase, preferências de interface e cache PWA (sempre ativos).</p><p><b>Mapa e GPS:</b> Usados apenas quando abres o mapa ou partilhas localização numa entrega.</p></div>`;
  return `<div class="doc"><p><b>Canal direto:</b> Usa o formulário abaixo para registar a tua reclamação. A equipa responde no painel de suporte.</p><p><b>Entidade:</b> ${esc(org)} · ${esc(L.email)}</p></div>`;
};
let estadoAnterior='',seenO=null,seenM=0,PULLERR='',PULLT=0,AUDIO=null,SON=1,SESSEMAIL='';
const som=()=>{if(!SON)return;try{if(!AUDIO)AUDIO=new(window.AudioContext||window.webkitAudioContext)();if(AUDIO.state==='suspended')AUDIO.resume();const o=AUDIO.createOscillator(),g=AUDIO.createGain();o.type='triangle';o.frequency.value=880;g.gain.setValueAtTime(.14,AUDIO.currentTime);g.gain.exponentialRampToValueAtTime(.001,AUDIO.currentTime+.28);o.connect(g);g.connect(AUDIO.destination);o.start();o.stop(AUDIO.currentTime+.3)}catch(e){}};
const alerta=(t,b)=>{som();toast(t+(b?' — '+b:''));if('Notification' in window&&Notification.permission==='granted')navigator.serviceWorker?.ready.then(r=>r.showNotification(t,{body:b||'',icon:'icon-192.png',badge:'icon-192.png'})).catch(()=>{})};
function notifs(){
  const u=me();if(!u)return;
  const mine=D.orders.filter(o=>u.role==='cliente'?o.cliId===u.id:u.role==='empresa'?o.empId===u.id:u.role==='motoboy'?o.motoId===u.id:false);
  const sig=mine.map(o=>o.id+':'+o.estado).join('|');
  if(estadoAnterior&&sig!==estadoAnterior){
    mine.forEach(o=>{const prev=(estadoAnterior.match(new RegExp(o.id+':(\\w+)'))||[])[1];if(prev&&prev!==o.estado)alerta('Pedido #'+(o.id||'').slice(0,6),ES[o.estado]||o.estado)});
  }
  estadoAnterior=sig;
  const totM=mine.reduce((s,o)=>s+(o.chat||[]).length,0);
  if(seenM&&totM>seenM)alerta('Nova mensagem','Tens uma mensagem nova no pedido.');
  seenM=totM;
  if(u.role==='empresa'){const n=D.orders.filter(o=>o.empId===u.id&&o.estado==='novo').length;if(seenO!==null&&n>seenO)alerta('Novo pedido','Chegou um pedido novo.');seenO=n}
  if(u.role==='motoboy'){const n=D.orders.filter(o=>o.estado==='aceite'&&!o.motoId).length;if(seenO!==null&&n>seenO)alerta('Corrida disponível','Há um pedido pronto para recolha.');seenO=n}
}
const PLANOS={basico:{nome:'Básico',preco:15000,dias:30,desc:'Até 50 pedidos/mês e mapa'},pro:{nome:'Pro',preco:35000,dias:30,desc:'Pedidos ilimitados e destaque'},premium:{nome:'Premium',preco:65000,dias:30,desc:'Prioridade máxima e suporte VIP'}};
const PLANO_ORD=['basico','pro','premium'];
let PROMO={pct:0,ate:0,label:''};
function aplicarPlanos(rows){
  if(!rows||!rows.length)return;
  let maxPct=0,maxAte=0,maxLbl='';
  rows.forEach(r=>{const k=r.plano;if(!PLANOS[k])return;if(r.preco!=null)PLANOS[k].preco=Number(r.preco);if(r.dias!=null)PLANOS[k].dias=Number(r.dias);if(r.descricao)PLANOS[k].desc=r.descricao;const ate=r.promo_ate?Date.parse(r.promo_ate):0;const pct=Number(r.promo_pct||0);if(ate>Date.now()&&pct>0){PLANOS[k].promoPct=pct;PLANOS[k].promoAte=ate;if(pct>maxPct){maxPct=pct;maxAte=ate;maxLbl=r.promo_label||''}}else{delete PLANOS[k].promoPct;delete PLANOS[k].promoAte}});
  PROMO=maxPct>0?{pct:maxPct,ate:maxAte,label:maxLbl}:{pct:0,ate:0,label:''};
}
const planoPreco=k=>{const p=PLANOS[k];if(!p)return 0;const ativo=p.promoAte&&p.promoAte>Date.now()&&p.promoPct>0;return ativo?Math.round(p.preco*(1-p.promoPct/100)):p.preco};
const planoEmPromo=k=>{const p=PLANOS[k];return !!(p&&p.promoAte&&p.promoAte>Date.now()&&p.promoPct>0)};
function cdHtml(ate){const s=Math.max(0,Math.floor((ate-Date.now())/1000));const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60),sec=s%60;const p=n=>String(n).padStart(2,'0');return `<div class="cd" data-ate="${ate}">${d?`<span><b>${d}</b>dias</span>`:''}<span><b>${p(h)}</b>h</span><span><b>${p(m)}</b>m</span><span><b>${p(sec)}</b>s</span></div>`}
function promoBanner(compact){if(!PROMO.ate||PROMO.ate<=Date.now()||!PROMO.pct)return '';return `<div class="promo ${compact?'sm':''}"><div class="pt"><b>🔥 Promoção ${PROMO.pct}% nos planos</b><small>${esc(PROMO.label||'Aproveita antes que termine.')}</small></div>${cdHtml(PROMO.ate)}</div>`}
setInterval(()=>{document.querySelectorAll('.cd[data-ate]').forEach(el=>{const ate=Number(el.dataset.ate);if(ate<=Date.now())return;const s=Math.floor((ate-Date.now())/1000),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60),sec=s%60,p=n=>String(n).padStart(2,'0');const bs=el.querySelectorAll('b');if(bs.length===4){bs[0].textContent=d;bs[1].textContent=h;bs[2].textContent=m;bs[3].textContent=sec}else if(bs.length===3){bs[0].textContent=p(h);bs[1].textContent=p(m);bs[2].textContent=p(sec)}})},1000);
const subOf=id=>D.sub[id]||{plano:null,ate:0};
const planoAtivo=id=>subOf(id).ate>Date.now();
const testeRestante=u=>{const fim=(u.criado||Date.now())+14*86400000;return Math.ceil((fim-Date.now())/86400000)};
const podeUsar=u=>u.role!=='empresa'||planoAtivo(u.id)||testeRestante(u)>0;
const pagOf=id=>D.pags.find(p=>p.id===id);
const compUrl=async path=>{if(!path)return '';if(/^https?:\/\//.test(path))return path;const{data,error}=await sb.storage.from('comprovativos').createSignedUrl(path,3600);return error?'':(data&&data.signedUrl||'')};
const fmtData=t=>t?new Date(t).toLocaleString('pt-PT',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
const METODOS={multicaixa:{nome:'Multicaixa Express',cor:'#E8790A',ic:'📱',dados:'Número Express: 923 000 000 · Kamba Express',passo:'Abre o Multicaixa Express → Transferências → mete o número e o valor exato → guarda o comprovativo.'},transferencia:{nome:'Transferência IBAN',cor:'#2457F5',ic:'🏦',dados:'AO06 0040 0000 1234 5678 9010 2 · BAI',passo:'Faz a transferência para o IBAN indicado e tira captura do talão.'},referencia:{nome:'Referência Bancária',cor:'#12A150',ic:'🧾',dados:'Entidade: 10124 · Referência no talão',passo:'Paga no ATM ou Homebanking com a entidade e referência e envia o comprovativo.'},mao:{nome:'Em mão ao agente',cor:'#7C3AED',ic:'🤝',dados:'Pagamento presencial mediante recibo',passo:'Combina com o agente ou envia o recibo assinado.'}};
let pagMetodo='multicaixa',pagPlano='pro',pagPedido=null,pagArquivo=null,pagPreview='';
const planoMeta=k=>PLANOS[k]||{nome:k,preco:0,dias:30,desc:''};
const estadoPag=s=>s==='aprovado'?'Aprovado':s==='rejeitado'?'Rejeitado':'Em análise';
const corPag=s=>s==='aprovado'?'entregue':s==='rejeitado'?'recusado':'novo';
const isAdmin=u=>u&&u.role==='admin';
const adsAtivos=()=>((D.anuncios||[]).filter(a=>a.ativo!==false&&(!a.ate||Date.parse(a.ate)>Date.now())));
const adCor=c=>['amarelo','azul','verde','roxo','laranja'].includes(c)?c:'amarelo';
function adsHtml(local){
  const list=adsAtivos().filter(a=>!a.local||a.local==='ambos'||a.local===local);
  if(!list.length)return '';
  return `<div class="ads">${list.map(a=>`<div class="ad c-${adCor(a.cor)}"><span class="adl">Patrocinado</span><b>${esc(a.titulo)}</b>${a.texto?`<small>${esc(a.texto)}</small>`:''}${a.url?`<button class="pri sm" data-a="abrirAd" data-url="${esc(a.url)}">${esc(a.cta||'Ver')}</button>`:''}</div>`).join('')}</div>`;
}
const CATS=['Restaurante','Mercado','Farmácia','Bebidas','Moda','Eletrónica','Serviços','Outro'];
const PROVINCIAS=['Luanda','Bengo','Benguela','Bié','Cabinda','Cuando','Cuanza Norte','Cuanza Sul','Cunene','Huambo','Huíla','Lunda Norte','Lunda Sul','Malanje','Moxico','Moxico Leste','Namibe','Uíge','Zaire'];
const dig=s=>String(s||'').replace(/\D/g,'');
const validaNIF=s=>/^\d{9,14}$/.test(dig(s));
const validaTel=s=>/^9\d{8}$/.test(dig(s));
const validaSenha=s=>s.length>=8&&/[A-Za-z]/.test(s)&&/\d/.test(s);
const inits=n=>(String(n||'').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('')||'KX').toUpperCase();
const avHtml=(u,cls='')=>u&&u.foto?`<img class="avt ${cls}" src="${esc(u.foto)}" alt="${esc(u.nome||'')}">`:`<span class="avt ${cls}">${esc(inits(u&&u.nome))}</span>`;
const empNome=e=>(e&&e.nomeCom)||e.nome||'Empresa';
const empMorada=e=>[e.morada,e.municipio,e.provincia].filter(Boolean).join(', ');
const aprovaEmp=e=>!e.nif||e.aprovada!==false;
const badge=id=>{const e=E(id);if(e.role!=='empresa')return '';const k=subOf(id).plano;if(k==='premium'&&planoAtivo(id))return ' <span class="tag vip">★ VIP</span>';if(k==='pro'&&planoAtivo(id))return ' <span class="tag vip2">Pro</span>';return ''};
const convCod=u=>('KX-'+(u.id||'').replace(/-/g,'').slice(0,6)).toUpperCase();
const pontosDe=u=>(u.pontos||0)+(D.convites||[]).filter(c=>c.convidador_id===u.id).length*10;
const nivelDe=p=>p>=150?['Ouro',300,'Entrega grátis em 1 pedido por mês']:p>=50?['Prata',150,'10% de desconto na taxa de entrega']:['Bronze',50,'Convida amigos para ganhar pontos'];
const avalMedia=id=>{const r=(D.revs||[]).filter(x=>x.alvo_id===id);return r.length?(r.reduce((s,x)=>s+x.nota,0)/r.length).toFixed(1):null};
const nota=id=>{const m=avalMedia(id);return m?'★ '+m:'Novo'};
const ped=id=>D.orders.filter(o=>o.empId===id&&o.estado==='entregue').length;
const emRota=id=>D.orders.some(o=>o.empId===id&&o.estado==='em_rota');
const estadoEmp=e=>!e.aberta?'Fechada':emRota(e.id)?'Em entrega':'Aberta';
const clsEmp=e=>!e.aberta?'recusado':emRota(e.id)?'st-entrega':'st-disponivel';
const kmEmp=e=>(pick&&e.lat!=null)?distKm(pick.lat,pick.lng,e.lat,e.lng):null;
const taxaCalc=(e,km)=>{const base=Number(e.taxa||0),porKm=Number(e.taxaKm||0);return km==null?base:Math.round(base+km*porKm)};
const emRotaMoto=id=>D.orders.some(o=>o.motoId===id&&o.estado==='em_rota');
const estadoMoto=m=>m.status==='disponivel'?(emRotaMoto(m.id)?'Em entrega':'Disponível'):'Indisponível';
const clsMoto=m=>m.status==='disponivel'?(emRotaMoto(m.id)?'st-entrega':'st-disponivel'):'recusado';
const motivoRecusa=o=>o.estado==='recusado'?(o.chat||[]).slice().reverse().find(m=>m.de==='empresa'&&m.txt.startsWith('Motivo: '))?.txt.replace('Motivo: ','')||'':'';
const motivosEmp=o=>`<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">${['Sem stock','Fora de horário','Morada fora da área','Pedido duplicado'].map(m=>`<button class="dan sm" data-a="recMot" data-id="${o.id}" data-m="${m}">${m}</button>`).join('')}</div>`;
const menuBtn=()=>`<button class="hb" data-a="menu" aria-label="Menu">☰</button>`;
const backBtn=()=>`<button data-a="back">← Voltar</button>`;
const brandHtml=(big=false)=>`<span class="wm${big?' big':''}">Kamba<b>Express</b></span>`;
const hBar=(t,b,u)=>`<header><div class="lg">${b}${u?`<button class="av" data-a="tab" data-t="perfil" aria-label="Perfil">${avHtml(u)}</button>`:''}<b>${t}</b></div>${u?`<button data-a="gear" aria-label="Definições">⚙</button>`:''}</header>`;
const navHtml=u=>{const T=u.role==='empresa'?[['home','Início'],['pedidos','Pedidos'],['produtos','Produtos'],['pagamentos','Planos'],['perfil','Conta']]:u.role==='motoboy'?[['home','Corridas'],['ativas','Ativas'],['historico','Histórico'],['perfil','Conta']]:[['home','Lojas'],['pedidos','Pedidos'],['pagamentos','Pagos'],['perfil','Conta']];
  const ic={home:'M12 3 3 10v11h6v-6h6v6h6V10z',pedidos:'M7 4h10l1 3H6l1-3zm-2 5h14v11H5V9zm4 3v2h6v-2H9z',produtos:'M4 7l8-4 8 4v10l-8 4-8-4V7zm8 2.2L6.6 6.5 12 3.8l5.4 2.7L12 9.2z',pagamentos:'M3 6h18v12H3V6zm2 4v6h14v-6H5z',ativas:'M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 14.5 9 2.5 2.5 0 0 1 12 11.5z',historico:'M12 3a9 9 0 1 0 9 9h-2a7 7 0 1 1-7-7V3zm1 5h-2v5l4.2 2.5 1-1.7-3.2-1.8V8z',perfil:'M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4zm0 2c-4.4 0-8 2.2-8 5v1h16v-1c0-2.8-3.6-5-8-5z'};
  return `<nav class="bn">${T.map(([k,l])=>`<button class="${V.name===k?'on':''}" data-a="tab" data-t="${k}"><svg viewBox="0 0 24 24"><path d="${ic[k]}"/></svg>${l}</button>`).join('')}</nav>`};
let regRole='cliente',RF={},DOCF=null;
function authView(){
  if(SOCIAL){const emp=regRole==='empresa';
    return `<div class="auth">${capa()}<div class="card"><h2>Completar conta</h2><small>Falta só este passo para usar o Kamba Express.</small>
      <div class="seg"><button type="button" class="${!emp?'on':''}" data-a="regRole" data-r="cliente">Cliente</button><button type="button" class="${emp?'on':''}" data-a="regRole" data-r="empresa">Empresa</button></div>
      <input id="nome" placeholder="Nome completo" value="${esc(RF.nome||'')}">
      <input id="tel" type="tel" inputmode="numeric" maxlength="9" placeholder="Telefone (9 dígitos, ex: 923000000)" value="${esc(RF.tel||'')}">
      ${emp?`<input id="ncom" placeholder="Nome comercial da empresa" value="${esc(RF.ncom||'')}">
        <input id="nif" inputmode="numeric" maxlength="14" placeholder="NIF (9 a 14 dígitos)" value="${esc(RF.nif||'')}">
        <select id="cat"><option value="">Categoria</option>${CATS.map(c=>`<option ${RF.cat===c?'selected':''}>${c}</option>`).join('')}</select>
        <select id="prov"><option value="">Província</option>${PROVINCIAS.map(p=>`<option ${RF.prov===p?'selected':''}>${p}</option>`).join('')}</select>
        <input id="mun" placeholder="Município" value="${esc(RF.mun||'')}">
        <input id="mor" placeholder="Morada completa e ponto de referência" value="${esc(RF.mor||'')}">
        <input id="hor" placeholder="Horário (ex: 08:00 - 20:00)" value="${esc(RF.hor||'')}">
        <label class="hint" style="display:block;margin:6px 0">Documento da empresa (alvará, certidão ou BI)</label><input id="docf" type="file" accept="image/*,.pdf">`:''}
      <input id="cv" placeholder="Código de convite (opcional)" value="${esc(RF.cv||CONV()||'')}">
      <label class="chk"><input type="checkbox" id="termos" checked> Aceito os <a href="#" data-a="legal" data-doc="termos">Termos</a> e a <a href="#" data-a="legal" data-doc="privacidade">Privacidade</a></label>
      <button class="pri sun" data-a="regSocial">Concluir conta</button><button class="ghost" data-a="sair">Sair</button></div>${legalLine()}</div>`}
  const gBtn=`<button type="button" class="gbtn" data-a="google"><svg width="20" height="20" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.3 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.2 5.5-4.7 7.2l7.3 5.7c4.3-4 6.8-9.8 6.8-17.4z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.5-.8-3.1-.8-4.6s.3-3.1.8-4.6l-7.9-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 12-2.1 16-5.8l-7.3-5.7c-2.1 1.4-4.9 2.3-8.7 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>Entrar com Google</button>`;
  if(reg)return `<div class="auth">${capa()}<p class="authlink" style="text-align:center;margin:0 0 12px">Já tens conta? <a href="#" data-a="toLogin">Entrar</a></p><div class="card authform"><h2>Criar conta</h2>${gBtn}<div class="ou">ou</div><input id="n" placeholder="Nome"><input id="e" type="email" placeholder="Email"><input id="p" type="password" placeholder="Senha (mín. 8, letras e números)"><input id="t" placeholder="Telefone (9 dígitos)"><select id="r"><option value="cliente">Cliente</option><option value="empresa">Empresa</option></select><input id="cv" placeholder="Código de convite (opcional)" value="${esc(CONV()||'')}"><label class="chk"><input type="checkbox" id="termos"> Aceito os <a href="#" data-a="legal" data-doc="termos">Termos</a> e a <a href="#" data-a="legal" data-doc="privacidade">Privacidade</a></label><button class="pri sun" data-a="reg">Criar conta</button></div>${legalLine()}</div>`;
  return `<div class="auth">${capa()}<p class="authlink" style="text-align:center;margin:0 0 12px">Ainda não tens conta? <a href="#" data-a="toReg">Criar conta</a></p><div class="card authform"><h2>Entrar</h2>${gBtn}<div class="ou">ou</div><input id="e" type="email" placeholder="Email"><input id="p" type="password" placeholder="Senha"><button class="pri sun" data-a="login">Entrar</button></div>${legalLine()}</div>`;
}
function render(){
  const u=me();document.body.dataset.role=u?u.role:'';
  if(!SESS){document.body.classList.remove('mapmode');$('#app').innerHTML=authView();return}
  if(!u){$('#app').innerHTML='<div class="spin"></div>';return}
  if(u.eliminado){document.body.classList.remove('mapmode');$('#app').innerHTML=`<div class="auth"><div class="card"><h2>Conta removida</h2><p class="hint">Esta conta foi eliminada pela administração.</p><button class="ghost" data-a="sair">Sair</button></div></div>`;return}
  if(u.bloqueado){document.body.classList.remove('mapmode');$('#app').innerHTML=`<div class="auth"><div class="card"><h2>Conta suspensa</h2><p class="hint">${esc(u.bloqMotivo||'Contacta o suporte para mais informações.')}</p>${suporteBox(u.id)}<button class="ghost" data-a="sair">Sair</button></div></div>`;return}
  const t={home:brandHtml(),pedidos:'Pedidos',produtos:'Produtos',pagamentos:u.role==='empresa'?'Planos':'Pagamentos',ativas:'Ativas',historico:'Histórico',perfil:'Conta',loja:'Loja',track:'Entrega',info:'Sobre',legal:V.doc==='privacidade'?'Privacidade':V.doc==='cookies'?'Cookies':V.doc==='reclamacoes'?'Reclamações':'Termos',diag:'Diagnóstico'}[V.name]||'Kamba Express';
  const b=['home','pedidos','produtos','pagamentos','ativas','historico','perfil'].includes(V.name)?menuBtn():backBtn();
  const isMap=(u.role==='cliente'&&V.name==='loja')||(u.role==='motoboy'&&V.name==='home')||V.name==='track';
  document.body.classList.toggle('mapmode',isMap);
  const fab=isMap?`<div class="mapfab"><button data-a="loc" title="A minha localização">📍</button><button data-a="fit" title="Ver rota">🗺️</button>${V.name==='track'?`<button data-a="voz" title="Voz">${VOZ?'🔊':'🔇'}</button>`:''}<button data-a="peek" title="Painel">⇅</button></div>`:'';
  $('#app').innerHTML=hBar(t,b,u)+fab+(isMap?`<div id="map" class="map"></div>`:'')+`<main id="main" class="${u.role==='admin'?'lg':''}"><div class="handle" data-a="peek"></div>`+body(u)+legalLine()+`</main>`+navHtml(u)+cookieBar();
  if(V.name==='home'&&u.role==='cliente')renderVitrine();
  if(isMap)setTimeout(()=>initMap(u),40);
  if(u.role==='empresa'&&V.name==='home'&&!V.dashTab)setTimeout(()=>renderDash(u),60);
}
function body(u){
  if(V.name==='legal')return docHtml(V.doc)+(V.doc==='reclamacoes'?`<div class="card af"><b>Enviar reclamação</b><input id="rcAss" placeholder="Assunto"><textarea id="rcTxt" rows="3" placeholder="Descreve o que aconteceu"></textarea><button class="pri sun" style="margin-top:8px" data-a="sendReclam">Enviar reclamação</button></div>`:'');
  if(V.name==='diag')return diagView(u);
  if(V.name==='info')return `<div class="card">${capa()}<div class="row"><div><b>Kamba Express</b><small>Entregas no ponto exato em ${esc(LEGAL.pais)}</small></div><span class="tag">${esc(u.role)}</span></div><p class="hint" style="margin-top:10px">Plataforma para clientes, lojas e estafetas acompanharem pedidos e rotas em tempo real.</p><button class="ghost" data-a="diag">Abrir diagnóstico técnico</button></div>`;
  if(V.name==='pagamentos')return u.role==='empresa'?planosView(u):pagsView(u);
  if(V.name==='perfil'){
    const p=pontosDe(u),[nv,prox,vant]=nivelDe(p),pct=Math.min(100,Math.round(p/prox*100)),cod=convCod(u);
    const revs=(D.revs||[]).filter(r=>r.alvo_id===u.id),med=revs.length?(revs.reduce((s,x)=>s+x.nota,0)/revs.length).toFixed(1):null;
    const emp=u.role==='empresa';
    return `<div class="card pf"><div class="avbig">${avHtml(u,'')}<span class="cam" data-a="fotoPick">📷</span></div><input id="fotoFile" type="file" accept="image/*" style="display:none"><h2 style="margin:10px 0 2px">${esc(u.nome)}</h2><small>${esc(u.role)} · ${nota(u.id)}</small></div>
      <div class="card nivel"><div class="row"><b>Nível ${nv}</b><span class="tag">${p} pts</span></div><div class="bar"><i style="width:${pct}%"></i></div><small>${esc(vant)} · Próximo nível: ${prox} pts</small><div class="row" style="margin-top:10px"><small>Código: <b>${cod}</b></small><button class="ghost sm" data-a="copiarConv" data-cod="${cod}" style="margin:0">Copiar</button></div></div>
      <div class="card"><b>Dados da conta</b><input id="pn" value="${esc(u.nome)}" placeholder="Nome"><input id="pt" value="${esc(u.tel||'')}" placeholder="Telefone"><textarea id="pb" rows="2" placeholder="Bio / apresentação">${esc(u.bio||'')}</textarea>${emp?`<input id="pnc" value="${esc(u.nomeCom||'')}" placeholder="Nome comercial"><input id="pmo" value="${esc(u.morada||'')}" placeholder="Morada"><input id="pho" value="${esc(u.horario||'')}" placeholder="Horário"><input id="ptx" type="number" value="${u.taxa||0}" placeholder="Taxa base (Kz)"><input id="ptk" type="number" value="${u.taxaKm||0}" placeholder="Taxa por km (Kz)">`:''}${u.role==='motoboy'?`<select id="pve"><option value="moto" ${u.veiculo==='moto'?'selected':''}>Mota</option><option value="carro" ${u.veiculo==='carro'?'selected':''}>Carro</option><option value="bicicleta" ${u.veiculo==='bicicleta'?'selected':''}>Bicicleta</option></select>`:''}<button class="pri sun" data-a="saveProf">Guardar perfil</button></div>
      ${revs.length?`<div class="card"><b>Avaliações (${med} ★)</b>${revs.slice(0,8).map(r=>`<div class="dg"><div><b>${'★'.repeat(r.nota)}</b><small>${esc(r.comentario||'')}</small></div></div>`).join('')}</div>`:''}
      ${suporteBox(u.id)}<button class="ghost" data-a="sair">Sair da conta</button>`;
  }
  if(u.role==='cliente'){
    if(V.name==='loja'){const e=E(V.id),km=kmEmp(e),tx=taxaCalc(e,km);return `<div class="card"><div class="lh">${avHtml(e)}<div><b>${esc(empNome(e))}</b><small>${nota(e.id)}${badge(e.id)} · ${esc(estadoEmp(e))}</small></div></div><small style="margin-top:6px">${esc(empMorada(e))}</small><small id="ri2">${km!=null?km.toFixed(1)+' km · ':''}Taxa: ${kz(tx)}</small></div>`+prodsHtml(e.id)+cartHtml(e.id)}
    if(V.name==='track'){const o=ord(V.id);if(!o)return '<p class="empty">Pedido não encontrado.</p>';const e=E(o.empId),m=E(o.motoId);return `<div class="card"><div class="row"><b>Pedido #${o.id.slice(0,6)}</b><span class="tag ${o.estado}">${ES[o.estado]||o.estado}</span></div><small>${esc(empNome(e))} · ${kz(o.total)}</small><div class="stat" style="margin-top:10px"><div><b id="ti">${etaTxt(o).replace('Chega em cerca de ','').replace('.','')||'–'}</b><small>tempo</small></div><div><b>${m.nome?esc(m.nome.split(' ')[0]):'–'}</b><small>motoboy</small></div><div><b>${o.pag||'–'}</b><small>pagamento</small></div></div><div id="ri" class="hint"></div>${stepsHtml(o.estado)}</div>`+chatBox(o,'cliente')+(o.estado==='entregue'&&!o.nota?revBox(o.id,o.empId):'')}
    if(V.name==='pedidos')return ordersList(D.orders.filter(o=>o.cliId===u.id));
    return pushBanner()+adsHtml('home')+'<div class="card"><b>Descobrir lojas</b><small>Escolhe uma loja e acompanha a entrega no mapa.</small></div><div id="vitrine"></div>';
  }
  if(u.role==='empresa'){
    if(!podeUsar(u))return `<div class="card trial lock"><b>Período de teste terminado</b><small>Ativa um plano para continuar a receber pedidos.</small></div>`+planosView(u);
    if(V.name==='pedidos')return ordersList(D.orders.filter(o=>o.empId===u.id),'empresa');
    if(V.name==='produtos')return prodsEmpView(u);
    return pushBanner()+adsHtml('home')+trialBanner(u)+`<div id="dash"></div>`+ordersList(D.orders.filter(o=>o.empId===u.id&&o.estado!=='entregue'&&o.estado!=='cancelado'&&o.estado!=='recusado'),'empresa');
  }
  if(u.role==='motoboy'){
    if(V.name==='track'){const o=ord(V.id);if(!o)return '';return `<div class="card"><div class="row"><b>Corrida #${o.id.slice(0,6)}</b><span class="tag ${o.estado}">${ES[o.estado]||o.estado}</span></div><small>${esc(o.ref||'Sem referência')}</small><div id="ri" class="hint" style="margin-top:6px"></div>${motoActions(o,u)}</div>`+chatBox(o,'motoboy')}
    if(V.name==='ativas')return ordersList(D.orders.filter(o=>o.motoId===u.id&&o.estado!=='entregue'&&o.estado!=='cancelado'),'motoboy');
    if(V.name==='historico')return ordersList(D.orders.filter(o=>o.motoId===u.id&&o.estado==='entregue'),'motoboy');
    return pushBanner()+`<div class="card"><div class="row"><div><b>${esc(estadoMoto(u))}</b><small>${esc(u.veiculo||'moto')}</small></div><button class="pri sm" data-a="toggleDisp">${u.status==='disponivel'?'Ficar offline':'Ficar online'}</button></div></div>`+ordersList(D.orders.filter(o=>o.motoId===u.id&&o.estado!=='entregue'&&o.estado!=='cancelado'||(o.estado==='aceite'&&!o.motoId)),'motoboy');
  }
  return adminView(u);
}
let rtAt=0,rtLastPos=null,steps=[],stepIdx=0,VOZ=1;
const MANOBRA={turn:'Vira',depart:'Segue em frente',arrive:'Chegaste ao destino',roundabout:'Entra na rotunda',merge:' Junta-te à via','turn left':'Vira à esquerda','turn right':'Vira à direita','turn slight left':'Mantém à esquerda','turn slight right':'Mantém à direita','turn sharp left':'Vira forte à esquerda','turn sharp right':'Vira forte à direita'};
function fala(t){if(!VOZ||!('speechSynthesis' in window))return;try{speechSynthesis.cancel();const m=new SpeechSynthesisUtterance(t);m.lang='pt-PT';speechSynthesis.speak(m)}catch(e){}}
function checarVoz(ll){if(!VOZ||!steps.length||stepIdx>=steps.length)return;const s=steps[stepIdx],[lo,la]=s.maneuver.location;if(distM(ll[0],ll[1],la,lo)<40){const k=(s.maneuver.type+(s.maneuver.modifier?' '+s.maneuver.modifier:'')).trim();fala(MANOBRA[k]||MANOBRA[s.maneuver.type]||'Segue em frente');stepIdx++}}
function rota(ll){
  if(!map||!mk||!mk.d)return;
  const d=mk.d.getLatLng(),a=[ll,[d.lat,d.lng]];
  if(!mk.l)mk.l=L.polyline(a,{color:'#35E08C',weight:6,opacity:.95,dashArray:'2 10',lineCap:'round'}).addTo(map);
  else if(!mk.road)mk.l.setLatLngs(a);
  const moveuPouco=rtLastPos&&distM(rtLastPos[0],rtLastPos[1],ll[0],ll[1])<45;
  if(mk.road&&(Date.now()-rtAt<20000||moveuPouco))return;
  rtAt=Date.now();rtLastPos=ll;
  fetch(`https://router.project-osrm.org/route/v1/driving/${ll[1]},${ll[0]};${d.lng},${d.lat}?overview=full&geometries=geojson&steps=true`)
    .then(r=>r.json()).then(j=>{
      const r=j.routes&&j.routes[0];if(!r||!map||!mk.l)return;
      mk.road=true;mk.l.setStyle({dashArray:null});
      mk.l.setLatLngs(r.geometry.coordinates.map(c=>[c[1],c[0]]));
      steps=(r.legs&&r.legs[0]&&r.legs[0].steps)||[];stepIdx=0;
      mk.min=Math.max(1,Math.round(r.duration/60));
      const i=$('#ri');if(i)i.textContent=(r.distance/1000).toFixed(1)+' km · cerca de '+mk.min+' min pela estrada';
      const i2=$('#ri2');if(i2)i2.textContent=(r.distance/1000).toFixed(1)+' km';
      const ti=$('#ti');if(ti)ti.textContent=mk.min+' min';
    }).catch(()=>{
      const km=distKm(ll[0],ll[1],d.lat,d.lng),minEst=Math.max(1,Math.round((km/20)*60));
      const i2=$('#ri2');if(i2)i2.textContent=km.toFixed(1)+' km';
      const ti=$('#ti');if(ti)ti.textContent='~'+minEst+' min';
    });
}
function refresh(){
  const u=me();if(!u)return;
  if(V.name==='home'&&u.role==='cliente')renderVitrine();
  if(V.name==='track'){const o=ord(V.id);if(o){const m=$('#msgs');if(m)m.innerHTML=chatHtml(o,'cliente');const ti=$('#ti');if(ti)ti.textContent=etaTxt(o).replace('Chega em cerca de ','').replace('.','')||'–';const t=D.track[o.id];if(t&&mk.m){mk.m.setLatLng([t.lat,t.lng]);rota([t.lat,t.lng])}}}
  const sm=$('#supmsgs');if(sm)sm.innerHTML=suporteHtml(sm.dataset.uid,u.id);
}
/* Kamba Express — aplicação (Parte 3/3) */
const stepsHtml=es=>{const i=['novo','aceite','atribuido','recolhido','em_rota','chegou','entregue'].indexOf(es);return `<div class="steps">${['Recebido','Aceite','Motoboy','Recolha','Trânsito','Chegou','Entregue'].map((l,n)=>`<div class="st ${n<=i?'on':''}"><i></i>${l}</div>`).join('')}</div>`};
const revBox=(oid,aid)=>`<div class="card" data-rev="${oid}" data-alvo="${aid}"><b>Avalia a entrega</b><div class="stars">${[1,2,3,4,5].map(n=>`<button data-a="star" data-n="${n}">★</button>`).join('')}</div><input id="rtxt" placeholder="Comentário (opcional)"><button class="pri sm" data-a="sendRev">Enviar avaliação</button></div>`;
const ordersList=(list,role='cliente')=>list.length?list.map(o=>{const e=E(o.empId),m=E(o.motoId);return `<div class="card"><div class="row"><b>#${o.id.slice(0,6)} · ${esc(empNome(e))}</b><span class="tag ${o.estado}">${ES[o.estado]||o.estado}</span></div><small>${kz(o.total)} · ${esc(o.pag||'–')}${m.nome?' · Motoboy: '+esc(m.nome):''}</small>${motivoRecusa(o)?`<small class="poup">Motivo: ${esc(motivoRecusa(o))}</small>`:''}<div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap"><button class="pri sm" data-a="track" data-id="${o.id}">Abrir</button>${role==='empresa'&&o.estado==='novo'?`<button class="pri sm" data-a="aceitar" data-id="${o.id}">Aceitar</button>${motivosEmp(o)}`:''}${role==='empresa'&&o.estado==='aceite'&&!o.motoId?`<button class="ghost sm" data-a="dispMoto" data-id="${o.id}" style="margin:0">Libertar para motoboys</button>`:''}${role==='motoboy'&&o.estado==='aceite'&&!o.motoId?`<button class="pri sm" data-a="pegar" data-id="${o.id}">Aceitar corrida</button>`:''}</div></div>`}).join(''):'<p class="empty">Sem pedidos por aqui.</p>';
const motoActions=(o,u)=>`<div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap">${o.estado==='aceite'&&!o.motoId?`<button class="pri sm" data-a="pegar" data-id="${o.id}">Pegar</button>`:''}${o.estado==='atribuido'&&o.motoId===u.id?`<button class="pri sm" data-a="estado" data-id="${o.id}" data-s="recolhido">Recolhido</button>`:''}${o.estado==='recolhido'&&o.motoId===u.id?`<button class="pri sm" data-a="estado" data-id="${o.id}" data-s="em_rota">Iniciar rota</button>`:''}${o.estado==='em_rota'&&o.motoId===u.id?`<button class="pri sm" data-a="estado" data-id="${o.id}" data-s="chegou">Cheguei</button>`:''}${o.estado==='chegou'&&o.motoId===u.id?`<button class="pri sm" data-a="estado" data-id="${o.id}" data-s="entregue">Entregue</button>`:''}</div>`;
const prodsHtml=eid=>{const ps=D.products.filter(p=>p.empId===eid);if(!ps.length)return '<p class="empty">Esta loja ainda não tem produtos.</p>';return `<div class="grid2">${ps.map(p=>`<div class="gcard ${p.stock===0?'esgotado':''}" data-a="addCart" data-id="${p.id}">${p.img?`<img class="gimg" src="${esc(p.img)}" alt="${esc(p.nome)}">`:`<div class="gimg ph">${esc(inits(p.nome))}</div>`}<div class="gbody"><b>${esc(p.nome)}</b><span class="gsub">${esc(p.categoria||'Produto')}</span><span class="gprice">${kz(p.preco)}</span></div></div>`).join('')}</div>`};
const cartHtml=eid=>{if(cartEmp!==eid||!cart.length)return '';const sub=cart.reduce((s,x)=>s+x.preco*x.qtd,0),e=E(eid),tx=taxaCalc(e,kmEmp(e));return `<div class="card sum"><b>Carrinho (${cart.reduce((s,x)=>s+x.qtd,0)})</b>${cart.map(x=>`<div class="row"><span>${esc(x.nome)} ×${x.qtd}</span><b>${kz(x.preco*x.qtd)}</b></div>`).join('')}<div class="row"><span>Taxa entrega</span><b>${kz(tx)}</b></div><div class="row tot"><span>Total</span><b>${kz(sub+tx)}</b></div><input id="ref" placeholder="Ponto de referência / bairro"><select id="pag"><option value="Multicaixa Express">Multicaixa Express</option><option value="Transferência">Transferência</option><option value="Em mão">Em mão</option></select><button class="pri sun" data-a="fazerPedido" data-id="${eid}">Confirmar pedido</button></div>`};
const prodsEmpView=u=>{const ps=D.products.filter(p=>p.empId===u.id);return `<div class="card af"><b>Novo produto</b><input id="pn2" placeholder="Nome"><input id="pp2" type="number" placeholder="Preço (Kz)"><input id="pc2" placeholder="Categoria"><input id="pi2" placeholder="URL da imagem (opcional)"><button class="pri sun" data-a="addProd">Adicionar</button></div>`+(ps.length?ps.map(p=>`<div class="card row"><div><b>${esc(p.nome)}</b><small>${kz(p.preco)}</small></div><button class="dan" data-a="delProd" data-id="${p.id}">Apagar</button></div>`).join(''):'<p class="empty">Sem produtos.</p>')};
const trialBanner=u=>{if(planoAtivo(u.id))return `<div class="trial"><b>Plano ${esc(planoMeta(subOf(u.id).plano).nome)} ativo</b> · até ${fmtData(subOf(u.id).ate)}</div>`;const d=testeRestante(u);return `<div class="trial ${d<=3?'warn':''}"><b>Período de teste:</b> ${d>0?d+' dias restantes':'expirado'}.</div>`};
const planosView=u=>promoBanner()+'<div class="grid2">'+PLANO_ORD.map(k=>{const p=PLANOS[k],pr=planoPreco(k),em=planoEmPromo(k);return `<div class="plan ${k}">${k==='pro'?'<span class="ribbon">Mais escolhido</span>':''}<b>${p.nome}</b><div class="price">${em?`<span class="was">${kz(p.preco)}</span>`:''}${kz(pr)}</div><small>${esc(p.desc)}</small><button class="pri sun" style="margin-top:10px" data-a="escolherPlano" data-p="${k}">Ativar</button></div>`}).join('')+'</div>';
const pagsView=u=>`<div class="card"><b>Pagamentos e comprovativos</b><small>Histórico de subscrições e pedidos.</small></div>`+(D.pags||[]).filter(p=>p.user_id===u.id).map(p=>`<div class="card row"><div><b>${esc(p.plano||'Pedido')} · ${kz(p.valor||0)}</b><small>${fmtData(Date.parse(p.created_at))}</small></div><span class="tag ${corPag(p.estado)}">${estadoPag(p.estado)}</span></div>`).join('')||'<p class="empty">Sem comprovativos.</p>';
function renderVitrine(){const el=$('#vitrine');if(!el)return;const emps=D.users.filter(u=>u.role==='empresa'&&aprovaEmp(u));el.innerHTML=emps.length?`<div class="grid2">${emps.map(e=>`<div class="gcard" data-a="abrirLoja" data-id="${e.id}"><div class="gimg ph">${esc(inits(empNome(e)))}</div><div class="gbody"><b>${esc(empNome(e))}${badge(e.id)}</b><span class="gsub">${nota(e.id)} · ${esc(estadoEmp(e))}</span><span class="gprice">${kz(taxaCalc(e,kmEmp(e)))}</span></div></div>`).join('')}</div>`:'<p class="empty">Nenhuma loja disponível.</p>'}
function renderDash(u){const el=$('#dash');if(!el)return;const mine=D.orders.filter(o=>o.empId===u.id),ent=mine.filter(o=>o.estado==='entregue'),fat=ent.reduce((s,o)=>s+Number(o.total||0),0);el.innerHTML=`<div class="kpis"><div class="kpi"><small>Pedidos</small><b>${mine.length}</b></div><div class="kpi"><small>Entregues</small><b>${ent.length}</b></div><div class="kpi"><small>Faturação</small><b>${kz(fat)}</b></div><div class="kpi"><small>Avaliação</small><b>${nota(u.id)}</b></div></div>`}
function adminView(u){if(!isAdmin(u))return '<p class="empty">Acesso restrito.</p>';const pend=D.users.filter(x=>x.role==='empresa'&&x.nif&&x.aprovada===false);return `<div class="kpis"><div class="kpi"><small>Utilizadores</small><b>${D.users.length}</b></div><div class="kpi"><small>Pedidos</small><b>${D.orders.length}</b></div><div class="kpi"><small>Pendentes</small><b>${pend.length}</b></div><div class="kpi"><small>Reclamações</small><b>${(D.reclam||[]).length}</b></div></div><div class="card"><b>Empresas por aprovar</b>${pend.length?pend.map(e=>`<div class="row" style="margin-top:8px"><div><b>${esc(empNome(e))}</b><small>NIF ${esc(e.nif)}</small></div><button class="pri sm" data-a="aprovarEmp" data-id="${e.id}">Aprovar</button></div>`).join(''):'<p class="hint">Sem pendentes.</p>'}</div>`}
function diagView(u){return `<div class="card"><b>Diagnóstico</b><small>Sessão: ${SESS?'ativa':'anónima'} · Pull erro: ${esc(PULLERR||'nenhum')} · Pedidos: ${D.orders.length}</small><button class="ghost" data-a="pullNow">Forçar sincronização</button></div>`}
function capa(){return `<div class="capa"><svg viewBox="0 0 400 180"><defs><pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#ffffff18"/></pattern></defs><rect width="400" height="180" fill="url(#g)"/><path class="dash" d="M60 135 Q160 40 240 105 T350 55" fill="none" stroke="#FFD02E" stroke-width="5" stroke-dasharray="10 8"/><circle cx="60" cy="135" r="8" fill="#fff"/><circle cx="350" cy="55" r="8" fill="#35E08C"/><circle class="pulse" cx="350" cy="55" r="8" fill="none" stroke="#35E08C" stroke-width="3"/></svg><span class="chip c1">📍 GPS vivo</span><span class="chip c2">⚡ ETA real</span><span class="chip c3">🛡️ Seguro</span><div class="ct">${brandHtml(true)}<p>Entregas no ponto exato em Angola</p></div></div>`}
const CONV=()=>{const m=location.hash.match(/conv=([A-Z0-9-]+)/i);return m?m[1].toUpperCase():((PEND.conv&&/^[A-Z0-9-]+$/i.test(PEND.conv))?PEND.conv.toUpperCase():'')};

function initMap(u){
  if(!window.L||!$('#map'))return;
  if(map){try{map.remove()}catch(e){}map=null}
  mk={};
  const center=pick?[pick.lat,pick.lng]:[-8.8383,13.2344];
  map=L.map('map',{zoomControl:false}).setView(center,13);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OSM'}).addTo(map);
  if(V.name==='track'){
    const o=ord(V.id);
    if(o&&o.lat!=null&&o.lng!=null){
      mk.d=L.marker([o.lat,o.lng],{icon:L.divIcon({className:'',html:'<div class="pin">📍</div>',iconSize:[26,26]})}).addTo(map);
      const t=D.track[o.id];
      const start=t?[t.lat,t.lng]:[o.lat+0.01,o.lng+0.01];
      mk.m=L.marker(start,{icon:L.divIcon({className:'',html:'<div class="navarrow" style="background:#FFD02E">🛵</div>',iconSize:[30,30]})}).addTo(map);
      rota(start);
      map.fitBounds([start,[o.lat,o.lng]],{padding:[50,50]});
    }
  }
}

document.addEventListener('click',async e=>{
  const el=e.target.closest('[data-a]');if(!el)return;
  const a=el.dataset.a,id=el.dataset.id;
  if(a==='toReg'){reg=true;render()}
  else if(a==='toLogin'){reg=false;render()}
  else if(a==='google')loginGoogle();
  else if(a==='login')logar($('#e').value.trim(),$('#p').value);
  else if(a==='reg')registar($('#n').value.trim(),$('#e').value.trim(),$('#p').value,$('#t').value.trim(),$('#r').value,$('#cv').value.trim());
  else if(a==='regRole'){regRole=el.dataset.r;render()}
  else if(a==='regSocial')registarSocial();
  else if(a==='sair')sair();
  else if(a==='tab'){V={name:el.dataset.t};render()}
  else if(a==='back'){V={name:'home'};render()}
  else if(a==='diag'){V={name:'diag'};render()}
  else if(a==='pullNow'){await pull();toast('Sincronizado.')}
  else if(a==='legal'){e.preventDefault();V={name:'legal',doc:el.dataset.doc};render()}
  else if(a==='consent'){CONSENT='all';try{localStorage.setItem('kx_consent','all')}catch(x){}render()}
  else if(a==='ativarPush')ativarPush(false);
  else if(a==='fecharPush'){try{sessionStorage.setItem('kx_nopush','1')}catch(x){}render()}
  else if(a==='abrirLoja'){cartEmp=id;V={name:'loja',id};render()}
  else if(a==='track'){V={name:'track',id};render()}
  else if(a==='peek')$('#main')?.classList.toggle('mini');
  else if(a==='voz'){VOZ=VOZ?0:1;toast(VOZ?'Voz ligada':'Voz desligada');render()}
  else if(a==='loc')navigator.geolocation?.getCurrentPosition(p=>{pick={lat:p.coords.latitude,lng:p.coords.longitude};map?.setView([pick.lat,pick.lng],15);toast('Localização atualizada.')},()=>toast('Sem permissão de GPS.'));
  else if(a==='fit'){if(mk.l&&map)map.fitBounds(mk.l.getBounds(),{padding:[40,40]})}
  else if(a==='addCart'){const p=D.products.find(x=>x.id===id);if(!p)return;const ex=cart.find(x=>x.id===id);if(ex)ex.qtd++;else cart.push({id:p.id,nome:p.nome,preco:p.preco,qtd:1});toast('Adicionado: '+p.nome);render()}
  else if(a==='fazerPedido'){
    const e=E(id),sub=cart.reduce((s,x)=>s+x.preco*x.qtd,0),tx=taxaCalc(e,kmEmp(e)),ref=$('#ref')?.value.trim()||'',pag=$('#pag')?.value||'Multicaixa Express';
    const lat=pick?pick.lat:-8.8383,lng=pick?pick.lng:13.2344,oid=uid();
    const o={id:oid,cliId:SESS,empId:id,motoId:null,items:cart,taxa:tx,total:sub+tx,pag,ref,lat,lng,estado:'novo',eta:null,etaAt:null,nota:null,criado:Date.now(),chat:[]};
    D.orders.unshift(o);cart=[];cartEmp=null;save();V={name:'track',id:oid};render();toast('Pedido enviado!');
  }
  else if(a==='enviar'){const o=ord(V.id),txt=$('#cm')?.value.trim();if(!o||!txt)return;const u=me();o.chat.push({de:u.role,txt,t:Date.now()});sb.from('messages').insert({order_id:o.id,de:SESS,txt}).then(()=>{});$('#cm').value='';refresh()}
  else if(a==='enviarSup'){const uid2=el.dataset.id,txt=$('#supin')?.value.trim();if(!txt)return;sb.from('suporte').insert({user_id:uid2,de:SESS,txt}).then(()=>pull());$('#supin').value=''}
  else if(a==='aceitar'){const o=ord(id);if(o){o.estado='aceite';save();render()}}
  else if(a==='recMot'){const o=ord(id);if(o){o.estado='recusado';o.chat.push({de:'empresa',txt:'Motivo: '+el.dataset.m,t:Date.now()});save();render()}}
  else if(a==='dispMoto'){const o=ord(id);if(o){o.motoId=null;save();toast('Disponível para motoboys.');render()}}
  else if(a==='pegar'){const o=ord(id);if(o){o.motoId=SESS;o.estado='atribuido';save();V={name:'track',id};render()}}
  else if(a==='estado'){const o=ord(id);if(o){o.estado=el.dataset.s;save();render()}}
  else if(a==='toggleDisp'){const u=me();u.status=u.status==='disponivel'?'indisponivel':'disponivel';save();render()}
  else if(a==='addProd'){const u=me(),nome=$('#pn2').value.trim(),preco=Number($('#pp2').value||0),categoria=$('#pc2').value.trim()||'Geral',img=$('#pi2').value.trim()||null;if(!nome||!preco)return toast('Preenche nome e preço.');D.products.unshift({id:uid(),empId:u.id,nome,preco,categoria,img,stock:null,destaque:false});save();render()}
  else if(a==='delProd'){D.products=D.products.filter(p=>p.id!==id);save();render()}
  else if(a==='aprovarEmp'){const x=E(id);x.aprovada=true;save();render()}
  else if(a==='copiarConv'){navigator.clipboard?.writeText(el.dataset.cod);toast('Código copiado.')}
  else if(a==='saveProf'){const u=me();u.nome=$('#pn').value.trim()||u.nome;u.tel=$('#pt').value.trim();u.bio=$('#pb').value.trim();if(u.role==='empresa'){u.nomeCom=$('#pnc')?.value.trim()||u.nomeCom;u.morada=$('#pmo')?.value.trim()||u.morada;u.horario=$('#pho')?.value.trim()||u.horario;u.taxa=Number($('#ptx')?.value||0);u.taxaKm=Number($('#ptk')?.value||0)}if(u.role==='motoboy'&&$('#pve'))u.veiculo=$('#pve').value;save();toast('Perfil guardado.');render()}
  else if(a==='abrirAd'){window.open(el.dataset.url,'_blank','noopener')}
  else if(a==='escolherPlano'){V={name:'pagamentos'};toast('Plano '+el.dataset.p+' selecionado.');render()}
  else if(a==='star'){const box=el.closest('[data-rev]');if(!box)return;box.dataset.nota=el.dataset.n;box.querySelectorAll('.stars button').forEach((b,i)=>b.classList.toggle('on',i<Number(el.dataset.n)))}
  else if(a==='sendRev'){const box=el.closest('[data-rev]');if(!box)return;const notaV=Number(box.dataset.nota||5),comentario=$('#rtxt')?.value.trim()||'';const o=ord(box.dataset.rev);if(o)o.nota=notaV;sb.from('reviews').insert({order_id:box.dataset.rev,autor_id:SESS,alvo_id:box.dataset.alvo,nota:notaV,comentario}).then(()=>pull());toast('Obrigado pela avaliação!')}
  else if(a==='sendReclam'){const ass=$('#rcAss')?.value.trim(),txt=$('#rcTxt')?.value.trim();if(!ass||!txt)return toast('Preenche assunto e descrição.');sb.from('reclamacoes').insert({user_id:SESS,assunto:ass,descricao:txt}).then(()=>pull());toast('Reclamação enviada.')}
  else if(a==='menu'){$('#opt').innerHTML=`<div class="sheet"><div class="secmini">Navegação</div><button class="ghost" data-a="tab" data-t="home">Início</button><button class="ghost" data-a="tab" data-t="perfil">Conta</button><button class="ghost" data-a="diag">Diagnóstico</button><div class="secmini">Legal</div><button class="ghost" data-a="legal" data-doc="termos">Termos</button><button class="ghost" data-a="legal" data-doc="privacidade">Privacidade</button><button class="ghost" data-a="sair">Sair</button></div>`;$('#opt').style.display='block';setTimeout(()=>$('#opt').classList.add('open'),10)}
  else if(a==='gear'){SON=SON?0:1;toast(SON?'Sons ligados':'Sons desligados')}
});
document.addEventListener('click',e=>{if(e.target.id==='opt'){$('#opt').classList.remove('open');setTimeout(()=>$('#opt').style.display='none',280)}});

(async function boot(){
  const sp=document.createElement('div');sp.id='splash';sp.innerHTML=`${brandHtml(true)}<p>A carregar…</p>`;document.body.appendChild(sp);
  try{const{data}=await sb.auth.getSession();if(data&&data.session){SESS=data.session.user.id;SESSEMAIL=data.session.user.email||''}}catch(e){}
  await pull();
  if(SESS&&!me()){SOCIAL=true}
  render();
  sb.channel('kx-rt').on('postgres_changes',{event:'*',schema:'public'},()=>{clearTimeout(boot._t);boot._t=setTimeout(pull,300)}).subscribe();
  setInterval(()=>{if(document.visibilityState==='visible')pull()},25000);
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
  setTimeout(()=>{sp.classList.add('off');setTimeout(()=>sp.remove(),650)},500);
})();
