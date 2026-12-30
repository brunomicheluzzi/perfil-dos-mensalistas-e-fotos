// Faz o app rodar fora do Claude: mesmo formato do banco do Claude, com o Firestore por trás.
import config from './config.js';
const V='https://www.gstatic.com/firebasejs/10.14.1/';
const loc=new URL(location.href),guard=(f,d)=>{try{return f()}catch{return d}};

function instalavel(){
  const add=(t,o)=>document.head.append(Object.assign(document.createElement(t),o));
  // No iPhone o ícone tem memória separada do Safari: sem manifesto ele guarda o endereço aberto, com o código do grupo.
  if(iphone()){add('meta',{name:'apple-mobile-web-app-capable',content:'yes'});add('meta',{name:'apple-mobile-web-app-title',content:'Futebol'})}
  else add('link',{rel:'manifest',href:'manifest.webmanifest'});add('link',{rel:'apple-touch-icon',href:'site/icone-192.png'});
  add('meta',{name:'theme-color',content:'#323a45'});
  // Saiu versão nova: o app recarrega sozinho, esperando fechar a janela que estiver aberta.
  const sw=navigator.serviceWorker;if(!sw)return;
  if(sw.controller)sw.addEventListener('controllerchange',()=>{const d=document.querySelector('dialog[open]');d?d.addEventListener('close',()=>setTimeout(()=>location.reload(),1500),{once:true}):location.reload()},{once:true});
  sw.register('sw.js').then(r=>document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{})})).catch(()=>{})}
const iphone=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const noIcone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
let convite=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();convite=e});

export async function open(main,{onPhoto,onError,onGroups}){
  instalavel();
  const tela=(h,p,bt)=>{main.innerHTML=`<section class="pitch"><div class="w"><h1>${h}</h1><p>${p}</p>${bt?`<button class="pri" id="entrar">${bt}</button>`:''}<p id="aviso" role="status"></p></div></section>`;return document.getElementById('entrar')};
  const para=()=>new Promise(()=>{});
  const cfg=globalThis.QUARTA_TESTE?.config||config;
  if(!cfg){tela('Quase lá','O app ainda não está ligado ao Firebase. Siga o passo a passo do README.');return para()}
  const [A,U,F]=await Promise.all(['app','auth','firestore'].map(m=>import(V+'firebase-'+m+'.js')));
  const app=A.initializeApp(cfg),auth=U.getAuth(app),fs=F.initializeFirestore(app,{localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})});
  globalThis.QUARTA_TESTE?.ligar?.(A,U,F,auth,fs);
  await auth.authStateReady();
  const google=globalThis.QUARTA_TESTE?.google?()=>globalThis.QUARTA_TESTE.google(U,auth):()=>{const g=new U.GoogleAuthProvider();g.setCustomParameters({prompt:'select_account'});return U.signInWithPopup(auth,g)};
  const codigo=()=>[...crypto.getRandomValues(new Uint8Array(20))].map(n=>'abcdefghijkmnpqrstuvwxyz23456789'[n%32]).join('');
  const ir=g=>{guard(()=>localStorage.quartaGrupo=g);const u=new URL(loc);u.search='?g='+g;u.hash='';location.replace(u)};
  const login=async()=>{const{user}=await google();
    const l=await F.getDocs(F.query(F.collection(fs,'grupos'),F.where('dono','==',user.uid)));
    const todos=await Promise.all(l.docs.map(async x=>({id:x.id,...(await F.getDoc(F.doc(fs,'grupos/'+x.id+'/meta/config'))).data()}))),vivos=todos.filter(x=>!x.fora),ult=guard(()=>localStorage.quartaGrupo);
    if(vivos.some(x=>x.id===ult))return ir(ult);
    // Celular novo: abre o primeiro grupo criado (só os seguintes têm data de criação).
    if(todos.length)return ir((vivos.length?vivos:todos).sort((a,b)=>(a.ts||0)-(b.ts||0))[0].id);
    const d=await F.getDoc(F.doc(fs,'sistema/dono'));
    if(d.exists())throw{code:'outro-dono',email:user.email||''};
    const g=codigo(),b=F.writeBatch(fs);
    b.set(F.doc(fs,'sistema/dono'),{uid:user.uid});b.set(F.doc(fs,'grupos',g),{dono:user.uid});await b.commit();ir(g)};
  const falha=x=>x?.code==='outro-dono'?'Login feito'+(x.email?' com '+x.email:'')+'! Só falta o convite: cole abaixo o link que o organizador mandou. (Esta conta não é a do organizador.)':/operation-not-allowed|configuration-not-found|admin-restricted/.test(x?.code||'')?'Esse jeito de entrar ainda não está ativado no Firebase.':/unauthorized-domain/.test(x?.code||'')?'Este endereço ainda não está autorizado no Firebase.':/popup-blocked|not-supported/.test(x?.code||'')?'O navegador bloqueou a janela do Google. Abra este endereço direto no Safari ou no Chrome.':/popup|cancel/.test(x?.code||'')?'O login foi fechado antes de terminar.':'Não consegui entrar. Confira a internet e tente de novo.'+(x?.code?' ('+x.code+')':'');
  const code=loc.searchParams.get('g')||guard(()=>localStorage.quartaGrupo,'')||'';
  const porta=(h,p)=>{const b=tela(h,p,'Sou o organizador');b.onclick=()=>{const a=document.getElementById('aviso');a.textContent='Abrindo o Google…';login().catch(x=>{console.error(x);a.textContent=falha(x)})};
    b.classList.remove('pri');b.insertAdjacentHTML('beforebegin','<form id="colar" style="margin-bottom:22px"><label for="convite">Link do convite<input id="convite" autocomplete="off" required></label><button class="pri" style="margin-top:10px">Abrir convite</button></form>');
    document.getElementById('colar').onsubmit=e=>{e.preventDefault();const c=(document.getElementById('convite').value.match(/[?&]g=([a-z0-9]{20})(?![a-z0-9])/)||[])[1];if(c)ir(c);else document.getElementById('aviso').textContent='Esse link não tem o código do grupo. Copie o convite inteiro que o organizador mandou.'};
    return para()};
  if(!/^[a-z0-9]{20}$/.test(code))return porta('Futebol de quarta','Vai jogar? Cole o convite que o organizador mandou. Depois você entra com o Google ou sem conta.');
  if(!auth.currentUser){
    const b=tela('Você foi convidado','Crie seu perfil, coloque sua foto e confirme presença. Só você mexe no seu perfil.','Entrar com Google'),a=document.getElementById('aviso');
    b.insertAdjacentHTML('afterend','<button id="semconta" style="margin-left:8px">Entrar sem conta</button>');
    const vai=(f,t)=>()=>{a.textContent=t;f().then(()=>location.reload()).catch(x=>{console.error(x);a.textContent=falha(x)})};
    b.onclick=vai(google,'Abrindo o Google…');document.getElementById('semconta').onclick=vai(()=>U.signInAnonymously(auth),'Entrando…');
    if(iphone()&&!noIcone())a.insertAdjacentHTML('beforebegin','<p>Quer o ícone na tela inicial? Adicione antes (Compartilhar, Adicionar à Tela de Início) e crie o perfil por ele.</p>');
    a.insertAdjacentHTML('afterend','<details id="trazer"><summary>Já tenho perfil sem conta</summary><form><label for="acesso">Cole o código do seu acesso<input id="acesso" autocomplete="off" required></label><p>No lugar onde você criou o perfil, abra Ajustes e toque em Copiar meu acesso.</p><button>Abrir meu perfil</button></form></details>');
    const errado='Esse código não funcionou. Copie de novo em Ajustes.';
    if(guard(()=>sessionStorage.trazendo)){guard(()=>sessionStorage.removeItem('trazendo'));a.textContent=errado;document.getElementById('trazer').open=true}
    document.querySelector('#trazer form').onsubmit=e=>{e.preventDefault();
      try{const{u,r}=JSON.parse(atob(document.getElementById('acesso').value.trim().replace(/^perfil-/,'')));if(typeof u!=='string'||typeof r!=='string'||!u||!r)throw 0;
        // Mesmo formato em que o Firebase guarda o login; ao recarregar, ele confere o código com o servidor.
        localStorage.setItem('firebase:authUser:'+cfg.apiKey+':[DEFAULT]',JSON.stringify({uid:u,emailVerified:false,isAnonymous:true,providerData:[],stsTokenManager:{refreshToken:r},apiKey:cfg.apiKey,appName:'[DEFAULT]'}));sessionStorage.trazendo=1;location.reload()}
      catch{a.textContent=errado}};
    return para()}
  guard(()=>sessionStorage.removeItem('trazendo'));
  const grupo=await F.getDoc(F.doc(fs,'grupos',code));
  if(!grupo.exists()){guard(()=>localStorage.removeItem('quartaGrupo'));return porta('Link inválido','Peça ao organizador para mandar o convite de novo.')}
  const meu=grupo.data().dono===auth.currentUser.uid,ficha=async id=>(await F.getDoc(F.doc(fs,'grupos/'+id+'/meta/config'))).data()||{};
  // Grupo excluído pelo organizador: amigos não entram mais; o organizador vai para outro grupo dele.
  if((await ficha(code).catch(()=>({}))).fora){guard(()=>localStorage.removeItem('quartaGrupo'));
    if(meu){const l=await F.getDocs(F.query(F.collection(fs,'grupos'),F.where('dono','==',auth.currentUser.uid)));for(const x of l.docs)if(!(await ficha(x.id)).fora){ir(x.id);return para()}}
    else return porta('Grupo encerrado','O organizador encerrou este grupo. Peça a ele o convite do grupo novo.')}
  guard(()=>localStorage.quartaGrupo=code);
  const uid=auth.currentUser.uid,base='grupos/'+code+'/',erro=x=>({code:x?.code==='permission-denied'?'invalid_argument':x?.code||'unavailable'});
  // Sem sinal na quadra o Firestore guarda e envia depois; não deixa a tela esperando.
  const grava=p=>{let solto=false;p=p.catch(x=>{if(solto)onError(erro(x));else throw erro(x)});return Promise.race([p,new Promise(r=>setTimeout(()=>{solto=true;r()},2500))])};
  const ouve=(r,n,e)=>F.onSnapshot(r,{includeMetadataChanges:true},n,x=>e?.(erro(x)));
  const col=q=>({where:(a,o,v)=>col(F.query(q,F.where(a,o,v))),onSnapshot:(n,e)=>ouve(q,n,e)});
  const doc=p=>{const r=F.doc(fs,base+p);return{onSnapshot:(n,e)=>ouve(r,n,e),set:d=>grava(F.setDoc(r,d)),update:d=>grava(F.updateDoc(r,d)),delete:()=>grava(F.deleteDoc(r))}};
  const fotos={};
  // Organizador vê todos os seus grupos; amigo vê os grupos cujos convites já abriu neste celular.
  const dono=grupo.data().dono===uid,vistos=new Set(guard(()=>JSON.parse(localStorage.quartaGrupos||'[]'),[]));vistos.add(code);guard(()=>localStorage.quartaGrupos=JSON.stringify([...vistos]));
  // Administradores: ids dos logins escolhidos pelo organizador; org é a ficha do próprio organizador.
  const refAdm=F.doc(fs,base+'meta/admins');let adm=(await F.getDoc(refAdm).catch(()=>null))?.data()||{};
  const sou=()=>!dono&&(adm.ids||[]).includes(uid);let ajuda=sou();
  if(ajuda)ajuda=await F.getDoc(F.doc(fs,base+'pay/x')).then(()=>true,()=>false); // regras antigas ainda não conhecem administradores
  const era=sou();
  F.onSnapshot(refAdm,s=>{if(s.metadata.hasPendingWrites&&!dono)return;adm=s.data()||{};if(!s.metadata.fromCache&&sou()!==era)return location.reload();onPhoto()},()=>{});
  const lista=async()=>{if(dono)(await F.getDocs(F.query(F.collection(fs,'grupos'),F.where('dono','==',uid)))).docs.forEach(x=>vistos.add(x.id));
    const l=await Promise.all([...vistos].map(async id=>{try{if(!(await F.getDoc(F.doc(fs,'grupos',id))).exists())return null;const c=await ficha(id);if(c.fora&&!dono)return null;const n=dono?(await F.getDocs(F.collection(fs,'grupos/'+id+'/players')).catch(()=>null))?.docs.filter(x=>!x.data().old).length:undefined;return{id,name:c.name||'Futebol de '+['domingo','segunda','terça','quarta','quinta','sexta','sábado'][c.wd??3],wd:c.wd??3,time:c.time||'',n,fora:!!c.fora}}catch{return null}}));onGroups(l.filter(Boolean),code)};
  lista().catch(()=>{});
  onGroups([],code);
  const cria=async(o,pl)=>{const g=codigo(),b0='grupos/'+g+'/';await F.setDoc(F.doc(fs,'grupos',g),{dono:uid});const b=F.writeBatch(fs);b.set(F.doc(fs,b0+'meta/config'),{...o,ts:Date.now()});pl.forEach(([k,p])=>b.set(F.doc(fs,b0+'players/'+k),p));await b.commit();
    for(const[,p]of pl)if(p.photo){const d=await F.getDoc(F.doc(fs,base+'photos/'+p.photo)).catch(()=>null);if(d?.exists())await F.setDoc(F.doc(fs,b0+'photos/'+p.photo),d.data()).catch(()=>{})}
    return g};
  // Excluir só esconde o grupo: nada é apagado e dá para trazer de volta.
  const tira=async(id,fora)=>{await F.setDoc(F.doc(fs,'grupos/'+id+'/meta/config'),{fora},{merge:true});await lista()};
  return{collection:c=>col(F.collection(fs,base+c)),doc,uid,owner:dono||ajuda,chefe:dono,cria,
    admins:()=>adm.ids||[],org:()=>adm.org||'',
    admin:(id,on)=>F.setDoc(refAdm,{ids:on?F.arrayUnion(id):F.arrayRemove(id)},{merge:true}),
    marca:id=>F.setDoc(refAdm,{org:id},{merge:true}),vai:ir,tira,
    link:loc.origin+loc.pathname+'?g='+code,
    nome:auth.currentUser.displayName||'',anonimo:auth.currentUser.isAnonymous,
    // Liga o perfil feito sem conta ao Google da pessoa, sem perder nada.
    guardar:()=>(globalThis.QUARTA_TESTE?.ligarConta?globalThis.QUARTA_TESTE.ligarConta(U,auth):U.linkWithPopup(auth.currentUser,new U.GoogleAuthProvider())).then(()=>location.reload()).catch(x=>{console.error(x);throw /already-in-use/.test(x?.code||'')?'Esse Google já tem outro perfil. Para usar aquele, toque em Sair e entre com o Google.':falha(x)}),
    // Quem tem este código entra como a pessoa: só vai para a área de transferência, nunca para o link.
    acesso:()=>'perfil-'+btoa(JSON.stringify({u:uid,r:auth.currentUser.refreshToken})),
    sair:()=>U.signOut(auth).then(()=>location.reload()),
    instalado:noIcone(),
    instalar:async()=>{if(!convite)return false;convite.prompt();convite=null;return true},
    assets:{
      async upload(b){const d=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b)}),r=F.doc(F.collection(fs,base+'photos'));await F.setDoc(r,{d});fotos[r.id]=d;return{id:r.id}},
      delete:id=>F.deleteDoc(F.doc(fs,base+'photos/'+id)),
      src(id){if(!(id in fotos)){fotos[id]='';F.getDoc(F.doc(fs,base+'photos/'+id)).then(s=>{const d=s.data()?.d||'';if(/^data:image\/(?:jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(d)){fotos[id]=d;onPhoto()}}).catch(()=>{delete fotos[id]})}return fotos[id]}}}}
