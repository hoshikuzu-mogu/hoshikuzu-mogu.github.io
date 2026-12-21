const assets={"img/tanu-minaizo.webp": "derby-assets/img/tanu-minaizo.webp", "img/tanu-hyoro.webp": "derby-assets/img/tanu-hyoro.webp", "img/tanu-pa.webp": "derby-assets/img/tanu-pa.webp", "img/chibi.webp": "derby-assets/img/chibi.webp", "img/tanu-hasamari.webp": "derby-assets/img/tanu-hasamari.webp", "img/tanu-mi.webp": "derby-assets/img/tanu-mi.webp", "img/tanu-puri.webp": "derby-assets/img/tanu-puri.webp", "img/tanu-omekashi.webp": "derby-assets/img/tanu-omekashi.webp", "img/tanu-almond.webp": "derby-assets/img/tanu-almond.webp", "img/tanu-maru.webp": "derby-assets/img/tanu-maru.webp", "img/tanu-uzumari.webp": "derby-assets/img/tanu-uzumari.webp", "se/decision49.mp3": "derby-assets/se/decision49.mp3", "se/finish-gong.mp3": "derby-assets/se/finish-gong.mp3", "se/decision22.mp3": "derby-assets/se/decision22.mp3", "se/ready1316.mp3": "derby-assets/se/ready1316.mp3", "se/system49.mp3": "derby-assets/se/system49.mp3", "se/big.mp3": "derby-assets/se/big.mp3", "se/merge0.mp3": "derby-assets/se/merge0.mp3", "se/drop.mp3": "derby-assets/se/drop.mp3", "se/cursor5.mp3": "derby-assets/se/cursor5.mp3", "se/shakin3.mp3": "derby-assets/se/shakin3.mp3", "se/over.mp3": "derby-assets/se/over.mp3", "se/go1316.mp3": "derby-assets/se/go1316.mp3"};
// ファイル名、名前、ひとこと、基礎の強さ。画像はレース中に左右反転。
const runners = [
  ['omekashi','イチオクエンホシイ','リボンもばっちり！',103,'先行'],
  ['hasamari','ネボウシマシタ','すりぬけ上手だよ',97,'差し'],
  ['puri','オシリガオモイ','おしりで風をきる！',104,'逃げ'],
  ['almond','ゴハンタベタイ','おやつはゴールで',100,'先行'],
  ['pa','オカワリクダサイ','主役はぼくだよ！',105,'逃げ'],
  ['hyoro','アシガオソイ','遠くまで見えるよ',101,'差し'],
  ['maru','オヤツマダデスカ','ぴょんっといくよ',99,'気まぐれ'],
  ['uzumari','キョウハヤスム','土からとびだすよ',96,'追込'],
  ['minaizo','マダネムタイ','まだ見てないよ…',95,'追込'],
  ['mi','モウカエリタイ','しっぽで加速！',102,'気まぐれ']
];
const tickets=[
  ['単勝',1,true,'1着を当てる'],
  ['複勝',1,false,'3着以内の1匹を当てる'],
  ['狸連',2,false,'1・2着の2匹を選ぶ（順不同）'],
  ['狸単',2,true,'1着 → 2着の順に選ぶ'],
  ['三連複',3,false,'上位3匹を選ぶ（順不同）'],
  ['三連単',3,true,'1着 → 2着 → 3着の順に選ぶ']
];
// Sum probabilities of all valid prefixes under weighted drawing without replacement.
function ticketProbability(group,picks,kind){
  if(picks.length!==tickets[kind][1]||new Set(picks).size!==picks.length)return 0;
  if(kind<2)return kind?picks[0].place:picks[0].win;
  const ordered=tickets[kind][2];
  function next(left,total){
    if(!left.length)return 1;
    let p=0;
    for(let i=0;i<(ordered?1:left.length);i++){
      const w=left[i].weight;
      p+=w/total*next(left.filter((_,j)=>i!==j),total-w);
    }
    return p;
  }
  return next(picks,group.reduce((s,a)=>s+a.weight,0));
}
function ticketOdds(group,picks,kind){
  const p=ticketProbability(group,picks,kind);
  return p?Math.round(85/p):0;
}
function settle(order,picks,kind,stake,rate){
  const [,count,ordered]=tickets[kind];
  if(!rate||picks.length!==count)return 0;
  const top=order.slice(0,kind===1?3:count);
  const hit=picks.every((a,i)=>ordered?top[i]===a:top.includes(a));
  return hit?Math.round(stake*rate/100):0;
}
function rareGuest(random=Math.random){return random()<.15}
const guests=[
  {file:'okusuri',name:'オクスリノメタネ',image:'derby-assets/guest/okusuri.webp'},
  {file:'ichinose',name:'イチノセモドキ',image:'derby-assets/guest/ichinose.webp'},
  {file:'shiitaurus',name:'シィタウロス',image:'derby-assets/guest/shiitaurus.webp'}
];
const guestFor=a=>guests.find(g=>g.file===a.file);
function raceGuest(last){
  return guestFor(last.order.find(guestFor)||{})||(last.guest?guests[0]:null);
}
function field(random=Math.random,withGuest=rareGuest(random)){
  const guest=withGuest && (guests.find(g=>g.file===withGuest)||guests[Math.floor(random()*guests.length)]);
  const guestLane=withGuest?Math.floor(random()*6):-1;
  const pool=runners.slice();
  const group=Array.from({length:6},(_,i)=>{
    const [file,name,note,power,style]=i===guestLane?[guest.file,guest.name,'今日はゲストで参戦！',100,'差し']:pool.splice(Math.floor(random()*pool.length),1)[0];
    const form=Math.floor(random()*3);
    return {file,name,note,style,i,mark:'△○◎'[form],weight:power*[90,100,112][form],place:0};
  });
  const total=group.reduce((s,a)=>s+a.weight,0);
  // Sum the probabilities of all ordered triples containing each entrant.
  for(const a of group){
    a.win=a.weight/total;
    for(const b of group) if(a!==b){
      const ab=a.win*b.weight/(total-a.weight);
      for(const c of group) if(c!==a && c!==b){
        const abc=ab*c.weight/(total-a.weight-b.weight);
        a.place+=abc; b.place+=abc; c.place+=abc;
      }
    }
  }
  for(const a of group) a.odds=[Math.round(85/a.win),Math.round(85/a.place)];
  group.slice().sort((a,b)=>b.weight-a.weight).forEach((a,i)=>a.pop=i+1);
  return group;
}
function draw(group,random=Math.random){
  const pool=group.slice(), order=[];
  let sum=pool.reduce((s,a)=>s+a.weight,0);
  while(pool.length){
    let x=random()*sum;
    const i=pool.findIndex(a=>(x-=a.weight)<0);
    const [next]=pool.splice(i,1);
    order.push(next); sum-=next.weight;
  }
  return order;
}
// Integer hundredths of a star. Ticket prices are whole stars, except a final stake below 1.
function payout(stake,odds,rank,kind){
  return rank<=[1,3][kind]?Math.round(stake*odds/100):0;
}
// Independent pace profiles. Only the closing section targets the drawn order.
const gags={
  hasamari:{slot:0,kind:'sleep',tag:'Zzz',line:'ネボウシマシタ、まだ寝てる！',reply:'起きた！ みんな待って〜！'},
  puri:{slot:0,kind:'heavy',tag:'よいしょ',line:'オシリガオモイ、腰が上がらない！',reply:'よっこいしょ！ やっと立てた！'},
  hyoro:{slot:0,kind:'tiny',tag:'ちょこちょこ',line:'アシガオソイ、全力でこの歩幅！',reply:'足の回転だけは一番だ！'},
  mi:{slot:1,kind:'home',tag:'帰る！',line:'モウカエリタイ、逆走中！',reply:'そっちじゃない！ 戻ってきた！'},
  almond:{slot:1,kind:'dash',tag:'ごはん！',line:'ゴハンタベタイ、いい匂いに反応！',reply:'ゴールの先が食堂だって！'},
  uzumari:{slot:1,kind:'rest',tag:'本日休業',line:'キョウハヤスム、ここで休憩！',reply:'休憩おわり！ 出勤します！'},
  minaizo:{slot:2,kind:'sleep',tag:'Zzz',line:'マダネムタイ、ここで二度寝！',reply:'起きた！ 夢でも走ってた？'},
  pa:{slot:2,kind:'double',tag:'もう一杯！',line:'オカワリクダサイ、加速を注文！',reply:'おかわり！ もう一回加速！'},
  maru:{slot:2,kind:'hop',tag:'まだ？',line:'オヤツマダデスカ、背伸びしてる！',reply:'おやつを探してぴょんぴょん！'},
  omekashi:{slot:2,kind:'rich',tag:'１億！？',line:'イチオクエンホシイ、賞金に反応！',reply:'もらえるのは、ほし★だよ！'}
};
const signals=[
  ['blue','青',.05,'夢はまだ、|走ってる。'],
  ['green','緑',.14,'追い風は、|君の声だ。'],
  ['red','赤',.46,'この一歩で、|覆せ。'],
  ['gold','金',.796,'星に願うな。|つかみに行け。'],
  ['rainbow','虹',1,'この瞬間、|君が伝説だ。']
];
// Choose the final signal after settlement. For a uniformly selected runner
// the target mix is 55/25/12/5/3, including guaranteed guest reveals.
function signalPlan(order,pick,rng=Math.random){
  const visitor=order.find(guestFor);
  if(visitor&&visitor!==pick&&order[0]===visitor)
    return {level:4,initial:4,subject:visitor,guest:guestFor(visitor)};
  const guest=guestFor(pick)||null;
  const p=pick.win/(visitor&&!guest?1-visitor.win:1);
  const won=order[0]===pick;
  const blue=signals[0][2];
  // Reserve rainbow for 5% of ordinary wins and 25% of selected guest wins.
  const rainbow=p*(guest ? .25 : .05);
  const targets=[0,.25,.12,.05];
  const excess=targets.reduce((sum,m,j)=>sum+m*(signals[j][2]-blue),0);
  const scale=(p-blue-rainbow*(1-blue))/excess;
  // Bayes weighting keeps P(win | final color) calibrated for each pick.
  let roll=rng()*(won?p:1-p),level=0;
  for(let j=1;j<signals.length;j++){
    const q=signals[j][2],mass=j===4?rainbow:targets[j]*scale;
    roll-=mass*(won?q:1-q);
    if(roll<0){level=j;break}
  }
  // Only non-blue signals other than guest rainbows can upgrade.
  const initial=!level||(guest&&level===4)||rng()>=.584?level:[0,0,0,2,3][level];
  return {level,initial,subject:pick,guest};
}
function cutScene(rank,gap,perfect,guest,pickIsGuest,rng=Math.random){
  const one=(a,b)=>rng()<.5?a:b;
  if(guest)return [guest.file,pickIsGuest?'★ ゲストに届け！':'★ ライバーゲスト',guest.name];
  if(perfect===3)return ['max','応援パーフェクト！',one('君が呼ぶなら、|何度でも。','その声が、|翼になった。')];
  if(gap<.08)return ['duel','大接戦！',one('あと一歩。|譲れない。','ほんの一瞬が、|永遠になる。')];
  if(rank===1)return ['front','ただいま先頭！',one('背中で、|語れ。','振り向くな。|星は前にある。')];
  if(rank>=5)return ['chase','ここから追い上げ！',one('最後尾から、|主役になれ。','逆転は、|ここからだ。')];
  return ['sprint','ラストスパート！',one('限界の、|その先へ。','今だけは、|光より速く。')];
}
function planRace(group,order,rng=Math.random){
  const beats=[0,1.55,3.3,5,6.8,8.5,10.2,11.9,13.5,14.85,15.9];
  const paths=group.map(()=>[0]);
  const mode=rng(),breakaway=mode<.22,duel=mode>=.22&&mode<.58;
  const escape=group.find(a=>a.style==='逃げ')||group.find(a=>a.style==='先行')||group[0];
  let last=-1;
  beats.slice(1).forEach((t,k)=>{
    const u=k/9;
    const bias={'逃げ':.95-1.52*u,'先行':.44-.4*u,'差し':u*1.22-.62,'追込':1.95*u-1.1,'気まぐれ':0};
    const wave=group.map(a=>({a,key:bias[a.style]+(rng()-.5)*(a.style==='気まぐれ'?3:1.65)
      +(breakaway&&a===escape&&k<6?3:0)-(a.i===last&&k%2?.85:0)})).sort((a,b)=>b.key-a.key);
    last=wave[0].a.i;
    const spread=k===9?.34:k===8?.6:.8+rng()*.36;
    wave.forEach(({a},j)=>{
      let offset=spread*(.5-j/5);
      if(breakaway&&k<6)offset=j===0?.86:offset-.1;
      if(duel&&j===1)offset=spread*.46;
      paths[a.i].push(t+offset);
    });
  });
  const ends=[];
  let end=16.6;
  order.forEach((a,r)=>{
    if(r===1)end+=duel?.014+rng()*.06:.085+rng()*.22;
    if(r>1)end+=.064+rng()*.096;
    ends[a.i]=end;
  });
  // One gag per scene at most. Leave the final sprint and guest entrance clear.
  const antics=[];
  const scenes=[0,4.44,8.55].map((at,slot)=>({
    at, options:group.filter(a=>gags[a.file]?.slot===slot)
  })).filter(s=>s.options.length);
  for(const {at,options} of scenes){
    if(rng()>.65)continue;
    const a=options[Math.floor(rng()*options.length)];
    antics.push({i:a.i,at,...gags[a.file]});
  }
  if(!antics.length&&scenes.length){
    const {at,options}=scenes[Math.floor(rng()*scenes.length)];
    const a=options[Math.floor(rng()*options.length)];
    antics.push({i:a.i,at,...gags[a.file]});
  }
  return {beats,paths,ends,duel,antics};
}
function cheerTime(t,boost){
  if(!boost||t<=boost.at||t>=boost.at+1.65)return t;
  return t+boost.power*Math.sin(Math.PI*(t-boost.at)/1.65)**2;
}
const needsPhoto=gap=>gap>0&&gap<80;
function locate(plan,t){
  const {beats,paths,ends}=plan;
  const event=plan.antics?.find(e=>t>=e.at&&t<e.at+1.7);
  return paths.map((p,i)=>{
    if(t>=ends[i])return 16.6;
    let clock=t;
    if(event?.i===i){
      const dt=t-event.at,kind=event.kind;
      const pulse=Math.sin(Math.PI*dt/1.7)**2;
      if(kind==='dash'||kind==='rich')clock+=.42*pulse;
      else if(kind==='double')clock+=.23*Math.sin(2*Math.PI*dt/1.7)**2;
      else if(kind==='hop')clock-=.17*Math.sin(2*Math.PI*dt/1.7)**2;
      else {
        const delay=({home:.86,tiny:.46,heavy:.64})[kind]??.76;
        clock=event.at+(dt<.76?dt*(1-delay/.76):dt-delay*(1.7-dt)/.94);
      }
    }
    const k=beats.findIndex(x=>x>clock);
    const j=k<0?beats.length:k;
    const start=beats[j-1],stop=beats[j]??ends[i];
    const f=(clock-start)/(stop-start);
    return p[j-1]+((p[j]??16.6)-p[j-1])*(f-.05*Math.sin(2*Math.PI*f));
  });
}
// Keep pinch zoom and scrolling available. Cancel the native single-finger
// tap on release before Safari interprets successive taps as smart zoom.
function bindCheering(doc,scoreTap){
  const root=doc.documentElement;
  const surface=e=>!e.target.closest('a,button:not(#cheer),input,select,summary,[contenteditable]');
  let finger=null;
  function down(e){
    if(e.pointerType!=='touch'&&e.button===0&&surface(e))scoreTap();
  }
  function begin(e){
    finger=e.touches.length===1&&surface(e)?e.touches[0]:null;
  }
  function moved(t){
    return !finger||t.identifier!==finger.identifier||
      Math.hypot(t.clientX-finger.clientX,t.clientY-finger.clientY)>12;
  }
  function move(e){
    if(e.touches.length!==1||moved(e.touches[0]))finger=null;
  }
  function cancel(){finger=null}
  function end(e){
    const single=e.touches.length===0&&e.changedTouches.length===1&&!moved(e.changedTouches[0]);
    cancel();
    if(!single)return;
    if(e.cancelable)e.preventDefault();
    scoreTap();
  }
  function doubleClick(e){if(surface(e)&&e.cancelable)e.preventDefault()}
  const listeners={pointerdown:down,touchstart:begin,touchmove:move,touchcancel:cancel,touchend:end,dblclick:doubleClick};
  root.classList.add('derby-running');
  for(const [name,fn] of Object.entries(listeners)){
    doc.addEventListener(name,fn,{capture:true,passive:name!=='touchend'&&name!=='dblclick'});
  }
  return ()=>{
    for(const [name,fn] of Object.entries(listeners))doc.removeEventListener(name,fn,true);
    root.classList.remove('derby-running');
  };
}
if(typeof module!=='undefined') module.exports={signals,signalPlan,cutScene,gags,rareGuest,ticketProbability,ticketOdds,settle,tickets,field,draw,payout,planRace,locate,cheerTime};
if(typeof document!=='undefined') (function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const btnSound=$('btnSound');
  const money=n=>(n/100).toLocaleString('ja-JP',{maximumFractionDigits:2})+'★';
  function ls(k,v){ try{ if(v===undefined){ var s=localStorage.getItem(k); return s?JSON.parse(s):null; } localStorage.setItem(k,JSON.stringify(v)); }catch(e){ return null; } }
  var soundOn=ls('mogu-derby-sound'); if(soundOn===null) soundOn=true;
  function paintSoundBtn(){ btnSound.textContent=soundOn?'♪ おと ON':'♪ おと OFF'; btnSound.setAttribute('aria-pressed',String(soundOn)); }
  paintSoundBtn();
  var ac=null;
  function audio(){ if(!ac){ try{ ac=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ ac=false; } } if(ac&&(ac.state==='suspended'||ac.state==='interrupted')) ac.resume().catch(()=>{}); return ac; }
  var BUF={};
  function loadSE(){
    var a=audio(); if(!a||loadSE.done) return; loadSE.done=true;
    ['drop','merge0','big','over','decision22','system49','cursor5','decision49','ready1316','go1316','finish-gong','shakin3'].forEach(function(n){
      fetch(assets['se/'+n+'.mp3']).then(function(r){ return r.arrayBuffer(); }).then(function(ab){ return new Promise(function(ok,ng){ a.decodeAudioData(ab,ok,ng); }); }).then(function(b){ BUF[n]=b; }).catch(function(){});
    });
  }
  function play(n,rate,vol){
    if(!soundOn)return false; if(!BUF[n]){const clip=new Audio(assets['se/'+n+'.mp3']);clip.volume=vol||.5;clip.playbackRate=rate||1;clip.preservesPitch=false;clip.play().catch(()=>{});return false;} var a=audio(); if(!a) return false;
    var src=a.createBufferSource(), g=a.createGain(); src.buffer=BUF[n]; src.playbackRate.value=rate||1; g.gain.value=vol||.5;
    src.connect(g); g.connect(a.destination); src.start(); return true;
  }
  /* ---- みんなのランキング（Supabase） ---- */
  const rankingEnabled=true;
  var SB='https://uglxilcwbgqoofnzngux.supabase.co/rest/v1/rpc/', KEY='sb_publishable_R83zSq90hslRd5jl04sIPg_hZlLxfRC';
  function rpc(fn,body){
    return fetch(SB+fn,{method:'POST',headers:{'apikey':KEY,'Content-Type':'application/json'},body:JSON.stringify(body||{})})
      .then(function(r){ return r.json().catch(function(){return null;}).then(function(d){ if(!r.ok) throw new Error('server'); return d; }); });
  }
  var uid=ls('mogu-derby-uid');
  if(!uid){ uid='u'+Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join(''); ls('mogu-derby-uid',uid); }
  var myName=ls('mogu-derby-name')||'';
  var elRkForm=document.getElementById('rkForm'), elRkName=document.getElementById('rkName'), elRkLine=document.getElementById('rkLine');
  var ovRank=document.getElementById('ovRank'), elRkList=document.getElementById('rkList'), elRkMe=document.getElementById('rkMe');
  var elRkEdit=document.getElementById('rkEdit'), elRkName2=document.getElementById('rkName2'), elRkMsg=document.getElementById('rkMsg');
  function cleanName(v){ return String(v||'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,12); }
  function rkLine(d){ return d&&d.me?('最高所持数 '+money(d.me.v)+'　'+d.me.r+'位 / '+d.total+'人中'):''; }
  function submitScore(sc,done,name=myName){
    rpc('mogu_derby_rank_submit',{p_uid:uid,p_name:name,p_v:sc}).then(function(d){ done(d); }).catch(function(){ done(null); });
  }
  function showRank(){
    if(!ovRank.open) ovRank.showModal(); elRkList.innerHTML='<li class="empty">よみこみ中…</li>'; elRkMe.textContent=''; elRkMsg.textContent='';
    elRkEdit.hidden=true; elRkName2.value=myName;
    rpc('mogu_derby_rank_get',{p_uid:uid}).then(function(d){
      elRkList.innerHTML='';
      var top=(d&&d.top||[]).slice(0,10);
      if(!top.length){ elRkList.innerHTML='<li class="empty">まだだれもいないよ！</li>'; }
      top.forEach(function(t){
        var li=document.createElement('li'); if(t.me) li.className='me';
        var a=document.createElement('span'); a.className='r'; a.textContent=t.r;
        var b=document.createElement('span'); b.className='n'; b.textContent=t.name||'ななしさん';
        var c=document.createElement('span'); c.className='v'; c.textContent=money(t.v);
        li.appendChild(a); li.appendChild(b); li.appendChild(c); elRkList.appendChild(li);
      });
      if(d&&d.me){
        elRkMe.textContent='あなた '+d.me.r+'位 / '+d.total+'人中';
        const score=document.createElement('span');
        score.textContent=money(d.me.v);elRkMe.append(score);
      }
      elRkEdit.hidden=!(d&&d.me);
    }).catch(function(){ elRkList.innerHTML='<li class="empty">よみこめなかったよ</li>'; });
  }
  document.getElementById('btnRkSend').addEventListener('click',function(){
    var nm=cleanName(elRkName.value); if(!nm){ elRkLine.textContent='なまえを入れてね'; return; }
    this.disabled=true; elRkLine.textContent='ランキングに送っています…';
    var sc=best;
    submitScore(sc,function(d){ if(d){myName=nm;ls("mogu-derby-name",nm)} elRkForm.hidden=!!d; document.getElementById('btnRkSend').disabled=false; elRkLine.textContent=d?rkLine(d):'（ランキングにつながらなかったよ）'; },nm);
  });
  document.getElementById('btnRank1').addEventListener('click',showRank);
  document.getElementById('btnRankClose').addEventListener('click',function(){ ovRank.close(); });
  document.getElementById('btnRkRename').addEventListener('click',function(){
    var nm=cleanName(elRkName2.value); if(!nm){ elRkMsg.textContent='なまえを入れてね'; return; }
    rpc('mogu_derby_rank_rename',{p_uid:uid,p_name:nm}).then(function(){ myName=nm; ls('mogu-derby-name',nm); elRkMsg.textContent='なまえをかえたよ'; showRank(); setTimeout(function(){ elRkMsg.textContent='かえたよ！'; },400); }).catch(function(){ elRkMsg.textContent='うまくいかなかったよ'; });
  });
  // 「もどる」: HPから来たときは、押した場所（メニュー）に戻る
  document.getElementById('backLink').addEventListener('click',function(e){
    var ref=document.referrer||''; if(ref&&ref.indexOf(location.origin)===0&&history.length>1){ e.preventDefault(); history.back(); }
  });
  const key="mogu-derby-wallet";
  let state=ls(key)||{balance:100000,best:100000,count:0}, best=state.best;
  let group,pick,kind=0,stake=10000;
  const colors=['#a9dfff','#ffbdda','#bcead7','#ffde8f','#cfc2ff','#ffc6ab'];
  const number=a=>'<span class="num" style="--lane:'+colors[a.i]+'">'+(a.i+1)+'</span>';
  const photo=a=>guestFor(a)?'<img class="guestArt" src="'+guestFor(a).image+'" alt="">':'<img src="'+assets['img/tanu-'+a.file+'.webp']+'" alt="">';
  const odds=n=>(n/100).toFixed(2);
  // 配布許可を確認した音源・ゲスト素材の相対URLを設定。


  const host={name:'星屑もぐ',image:document.querySelector('.call img').src};
  const music={
    paddock:{src:'derby-assets/bgm/neorock83.mp3',offset:0,level:.19,loop:true},
    race1:{src:'derby-assets/bgm/fantasy03.mp3',offset:.49,level:.28},
    race2:{src:'derby-assets/bgm/fantasy12.mp3',offset:.96,level:.25},
    result:{src:'derby-assets/bgm/cyber13.mp3',offset:0,level:.18,loop:true},
    guest:{src:'derby-assets/bgm/fantasy15.mp3',offset:.49,level:.30}
  };
  let scene='paddock',unlocked=false,active=null,epoch=0,started=0;
  // Decode before the first gesture without opening a live audio output.
  let decoder;
  try{
    const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    decoder=new Offline(2,1,44100);
  }catch{}
  const pending=new Map(),decoded=new Map();
  function bufferFor(key){
    if(decoded.has(key))return decoded.get(key);
    if(!pending.has(key)){
      const request=fetch(music[key].src).then(r=>{
        if(!r.ok)throw Error('BGM unavailable');
        return r.arrayBuffer();
      }).catch(()=>{pending.delete(key);return null});
      pending.set(key,request);
    }
    const context=ac||decoder;
    if(!context)return Promise.resolve(null);
    const task=pending.get(key).then(bytes=>{
      if(!bytes)throw Error('No BGM data');
      return new Promise((ok,fail)=>context.decodeAudioData(bytes.slice(0),ok,fail));
    }).catch(()=>{decoded.delete(key);return null});
    decoded.set(key,task);
    return task;
  }
  const nextRace=()=>state.count%2?'race2':'race1';
  function warm(key){
    if(!soundOn)return;
    bufferFor(key);
    if(key==='paddock')bufferFor(nextRace());
    if(key==='race1'||key==='race2'){
      bufferFor('guest');
      bufferFor('result');
    }
  }
  function stopTrack(seconds){
    if(!active)return;
    const {node,gain}=active;active=null;
    const now=ac.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value,now);
    gain.gain.linearRampToValueAtTime(0,now+seconds);
    node.stop(now+seconds+.005);
  }
  let musicHeld=false;
  async function syncMusic(){
    const id=++epoch,key=scene,track=music[key];
    if(musicHeld||!unlocked||!track||!soundOn||document.hidden){
      stopTrack(soundOn&&!document.hidden ? .12 : 0);return;
    }
    if(!audio())return;
    if(active?.key===key)return;
    stopTrack(key==='guest' ? .09 : .15);
    // A slow transfer must not start music halfway through an unrelated action.
    const requested=performance.now();
    warm(key);
    const ready=bufferFor(key);
    if(ac.state!=='running'){
      try{await ac.resume()}catch{return}
    }
    const buffer=await ready;
    if(!buffer||id!==epoch||scene!==key||!soundOn||document.hidden||musicHeld)return;
    if(performance.now()-requested>300||ac.state!=='running')return;
    const elapsed=(performance.now()-started)/1000;
    const remaining=key==='guest'?6.27-elapsed:21.07-elapsed;
    if(!track.loop&&remaining<=.1)return;
    const node=ac.createBufferSource(),gain=ac.createGain(),now=ac.currentTime;
    node.buffer=buffer;node.loop=!!track.loop;
    node.connect(gain);gain.connect(ac.destination);
    gain.gain.setValueAtTime(0,now);
    const fade=track.loop ? .65:Math.min(.38,remaining*.4);
    gain.gain.linearRampToValueAtTime(track.level,now+fade);
    if(!track.loop){
      gain.gain.setValueAtTime(track.level,now+Math.max(fade,remaining-1.15));
      gain.gain.linearRampToValueAtTime(0,now+remaining);
    }
    const offset=track.loop?track.offset:track.offset+elapsed;
    node.start(now,offset);
    active={node,gain,key};

  }
  function changeMusic(next){
    scene=next==='race'?nextRace():next;
    started=performance.now();
    if(!unlocked)warm(scene);
    syncMusic();
  }
  function unlock(){
    if(!soundOn)return;
    unlocked=true;
    syncMusic();
  }
  document.addEventListener('click',event=>{
    if(event.target.closest('#btnSound'))return;
    if(event.target.closest('#start,#btnRetry')&&soundOn){unlocked=true;audio();return}
    // Retry a missed paddock cue only on a deliberate prediction change.
    const choosing=scene==='paddock'&&!active&&event.target.closest('.choose,#types button,#pickThis');
    if(!unlocked||ac?.state!=='running'||choosing)unlock();
  },true);
  document.addEventListener('visibilitychange',syncMusic);
  window.addEventListener('pagehide',()=>{epoch++;stopTrack(0)});
  window.addEventListener('pageshow',syncMusic);
  // Give both the opening and promoted lines their own reading time.
  const cutMs={arrival:4000,beforeUpgrade:4000,standard:4500,rainbow:5500};
  const starsFor=level=>'★'.repeat(level+1)+'☆'.repeat(4-level);
  const albumKey='mogu-derby-cuts-v1';
  const album=$('album'),replay=$('replay'),box=$('cutin');
  const cards={},sections=[];
  for(const star of [host,...guests]){
    const ids=[];
    if(star!==host)ids.push(star.file+'-entry');
    for(const [tone] of signals)ids.push((star.file||'mogu')+'-'+tone);
    for(const id of ids)cards[id]={star};
    sections.push({star,ids});
  }
  const extras=[];
  for(const [r,g,p] of [[1,1,3],[2,0,0],[1,1,0],[5,1,0],[3,1,0]]){
    for(const roll of [0,1]){
      const [theme,,words]=cutScene(r,g,p,null,false,()=>roll);
      const id=theme+roll;
      cards[id]={star:host,words};
      extras.push(id);
    }
  }
  sections.push({star:host,ids:extras});
  const found=ls(albumKey)||{};
  function albumProgress(){
    const ids=Object.keys(cards);
    const count=ids.filter(id=>found[id]).length;
    $('albumCount').textContent=count+'/'+ids.length;
    $('collection').textContent=count+' / '+ids.length;
    $('progress').value=count/ids.length;
    return count;
  }
  function collect(id,data){
    Object.assign(found,ls(albumKey)||{});
    if(!found[id]||data.initial<data.level){
      found[id]=data;
      ls(albumKey,found);
      albumProgress();
    }
  }
  function recordCut(plan,theme,words,upgrade){
    const {guest,initial,subject}=plan;
    const level=upgrade?plan.level:initial;
    const id=extras.find(k=>cards[k].words===words)||
      (guest?.file||'mogu')+'-'+signals[level][0];
    collect(id,{initial,level,i:subject.i,theme,words});
  }
  let timer;
  function watch(id){
    const {star}=cards[id],data=found[id];
    if(id.endsWith('-entry')){
      introduceGuest({file:star.file,i:data.i},true);
      return;
    }
    const plan={...data,subject:{i:data.i},guest:star===host?null:star};
    replay.prepend(box);
    replay.showModal();
    displayCut(plan,data.theme,data.words);
    if(plan.initial!==plan.level)timer=setTimeout(()=>paintSignal(box,plan,true),cutMs.beforeUpgrade);
  }
  replay.onclick=()=>replay.close();
  replay.onclose=()=>{
    clearTimeout(timer);
    box.hidden=true;
    $('race').append(box);
  };
  $('openAlbum').onclick=()=>{
    Object.assign(found,ls(albumKey)||{});
    const count=albumProgress();
    $('storageNote').hidden=!count||!!ls(albumKey);
    selectShelf(0);
    album.showModal();
  };
  function syncCutRatio(){
    const width=window.innerWidth;
    album.style.setProperty('--cut-ratio',Math.min(width,476)/Math.min(224,Math.max(158,width*.48)));
  }
  syncCutRatio();
  window.addEventListener('resize',syncCutRatio);
  const tabs=album.querySelectorAll('nav button');
  tabs.forEach((tab,i)=>tab.onclick=()=>selectShelf(i));
  function selectShelf(page){
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',i===page));
    const list=$('cardList');
    list.replaceChildren();
    for(const [index,{star,ids}] of sections.entries()){
      if(page!==(ids===extras?2:index?1:0))continue;
      const seen=ids.filter(k=>found[k]).length;
      const heading=document.createElement('h3');
      const score=document.createElement('small');
      score.textContent=seen+' / '+ids.length;
      heading.append(ids===extras?'もぐの特別なセリフ':index&&!seen?'ゲスト '+index+'　？？？':star.name,score);
      list.append(heading);
      const row=document.createElement('div');
      row.className=ids===extras?'quotes':'cuts';
      for(const id of ids){
        const button=document.createElement('button'),data=found[id];
        button.disabled=!data;
        const no=String(Object.keys(cards).indexOf(id)+1).padStart(2,'0');
        button.dataset.number='No. '+no;
        if(ids!==extras){
          button.dataset.slot=id.split('-')[1];
          if(button.dataset.slot==='rainbow')button.className='featured';
        }
        if(data){
          const [tone,label]=signals[data.level]||['entry','参戦'];
          button.dataset.tone=tone;
          const still=renderStill(star,data,tone);
          still.setAttribute('aria-hidden','true');
          const caption=document.createElement('footer');
          caption.textContent=button.dataset.number+'　'+(data.level>data.initial?'昇格！ ':'')+label+'　▶ 再生';
          button.append(still,caption);
          const words=tone==='rainbow'?still.querySelector('.type').textContent:
            tone==='entry'?'参戦':(data.initial===data.level?data.words:signals[data.level][3]).replace('|','');
          button.setAttribute('aria-label',star.name+' '+label+' '+words+'を再生');
          button.onclick=()=>watch(id);
        }else{
          button.textContent='？';
          button.setAttribute('aria-label',no+' 未発見');
        }
        const frame=document.createElement("i");
        frame.setAttribute("aria-hidden","true");
        button.append(frame);
        row.append(button);
      }
      list.append(row);
    }
    album.scrollTop=0;
  }
  $('albumClose').onclick=()=>album.close();

  function cutIn(plan,rank,gap,perfect){
    const guest=plan.guest;
    const [theme,,line]=cutScene(rank,gap,perfect,guest,pick.file===guest?.file);
    const words=(!guest&&plan.initial===plan.level&&plan.level<4&&Math.random()<.5?line:signals[plan.initial][3]);
    displayCut(plan,theme,words);
    recordCut(plan,theme,words,false);
  }
  // Share the live renderer, but keep gallery frames silent and independent of the race clock.
  const emptyCut=box.cloneNode(true);
  emptyCut.removeAttribute('id');
  function renderStill(star,data,tone){
    if(tone==='entry'){
      const still=document.createElement('section');
      still.className='entryStill';
      still.append(...Array.from(arrival.children,child=>child.cloneNode(true)));
      fillArrival(still,star,data.i);
      return still;
    }
    const still=emptyCut.cloneNode(true);
    still.className='cutStill';
    const plan={...data,subject:{i:data.i},guest:star===host?null:star};
    drawCut(still,plan,data.theme,data.words,true);
    return still;
  }
  function displayCut(plan,theme,words){
    play('shakin3',1,.66);
    drawCut(box,plan,theme,words,false);
  }
  function drawCut(box,plan,theme,words,preview){
    const guest=plan.guest,performer=guest||host;
    const img=box.querySelector(':scope > img');
    box.querySelector('.stage')?.remove();
    box.classList.remove('legend');
    box.classList.toggle('rare',!!guest);
    box.classList.remove('promoted');
    img.src=performer.image;
    img.alt=performer.name;
    box.dataset.theme=theme;
    box.querySelector('b').textContent=performer.name;
    setQuote(box,words);
    paintSignal(box,plan,preview&&plan.initial!==plan.level,preview);
    box.hidden=false;
  }
  function showLegend(box,{guest,subject},upgrade){
    const performer=guest||host;
    box.classList.add('legend');
    const stage=document.createElement('section');
    stage.className='stage';
    stage.dataset.star=guest?.file||'mogu';
    stage.innerHTML='<section class="portrait"><img alt=""></section><section class="light"></section><section class="type"></section><section class="seal"></section>';
    stage.querySelector('img').src=performer.image;
    stage.querySelector('.seal').textContent=(upgrade?'昇格！　':'')+performer.name+'　'+(subject.i+1)+'番 優勝確定 '+starsFor(4);
    box.append(stage);
    const line=(t,x,y,size,a,offsets=[])=>{
     const row=document.createElement('section');row.className='word'
     row.style.cssText='left:'+x+'%;top:'+y+'%;font-size:'+size+'cqw;transform:rotate('+a+'deg) skew(-6deg)'
     for(const [i,ch] of [...t].entries()){
     const e=document.createElement('mark')
     e.dataset.letter=e.textContent=ch
     e.style.cssText=offsets[i]||''
     row.append(e)
     }
     stage.querySelector('.type').append(row)
    }
    const big=['transform:rotate(-5deg)','transform:translateY(.04em) rotate(6deg)','font-size:.6em;transform:translateY(.16em)'];
    if(guest?.file==='shiitaurus'){
     stage.querySelector('.type').setAttribute('aria-label',"𝐈'𝐦 DEATH ！！ （私は死神だ！）");
     line("I'm",5,23,22,-14);
     line('DEATH!!',4,53,21,-8,['font-size:1.12em','','','','','font-size:.82em;margin-left:.08em','font-size:.82em']);
     line('（私は死神だ！）',2,79,8.5,-8);
    }else if(guest?.file==='okusuri'){
     line('君の声が、',3,15,10,-13,['font-size:1.23em','','font-size:1.2em']);
     line('いちばん',3,36,12,-14);
     line('効く。',5,55,34,-9,big);
    }else if(guest?.file==='ichinose'){
     line('もどきでも、',3,16,9,-14,['font-size:1.2em']);
     line('速さは',3,31,14,-13,['font-size:1.45em']);
     line('本物。',4,56,35,-10,big);
    }else{
     line('この瞬間、',3,14,9,-12,['','','font-size:1.32em','font-size:1.18em'])
    line('君が',3,31,17,-16,['font-size:1.35em','transform:translateY(.14em)'])
    line('伝説だ。',3,58,32,-10,['transform:rotate(-5deg)','transform:translateY(.04em) rotate(6deg)','font-size:.67em;transform:translateY(.12em)','font-size:.56em;transform:translate(-.14em,.23em)'])
    }
    for(const [x,y,k] of [[7,65,1],[62,56,.72],[78,78,.58],[28,13,.44],[92,21,.8],[23,42,.48],[39,91,.6],[52,32,.45]]){
     const e=document.createElement('section');e.className='flare'
     e.style.cssText='left:'+x+'%;top:'+y+'%;transform:translate(-50%,-50%) rotate(-13deg) scale('+k+')'
     stage.append(e)
    }
    }
  function setQuote(box,words){
    const [lead,finish]=words.split('|');
    const quote=box.querySelector('span');
    const first=document.createElement('i'),last=document.createElement('strong');
    // Keep the two phrases intact. Emphasize one key kanji per line.
    for(const [el,text,space] of [[first,lead,55],[last,finish,71]]){
      const key=text.search(/[夢風歩願声瞬星最限背逆速本効光翼一永君勝主伝前]/);
      const focus=el===last&&/[伝本効]/.test(text)?text.search(/[伝本効]/):Math.max(0,key);
      const units=text.length+.48-(/[、。]$/.test(text) ? .42 : 0);
      el.style.setProperty('--type',Math.min(el===first?9.15:12.4,space/units)+'cqw');
      el.setAttribute('aria-label',text);
      [...text].forEach((glyph,index)=>{
        const part=document.createElement('em');
        part.textContent=part.dataset.glyph=glyph;
        part.classList.toggle('key',index===focus);
        part.setAttribute('aria-hidden','true');
        el.append(part);
      });
    }
    quote.replaceChildren(first,last);
  }
  function paintSignal(box,plan,upgrade,preview=false){
    const level=upgrade?plan.level:plan.initial;
    const [tone,label,,line]=signals[level];
    box.dataset.tone=tone;
    box.classList.toggle('promoted',upgrade);
    box.querySelector('small').textContent=(upgrade?'昇格！ ':'')+label+' ｜ '+(plan.subject.i+1)+'番 '+'期待度 '+starsFor(level);
    if(tone==='rainbow'){
      showLegend(box,plan,upgrade);
    }else if(upgrade){
      setQuote(box,line);
    }
    if(upgrade&&!preview)play('decision49',1.18,.34);
  }
  let picks=[],rate=0,viewed;
  const selection=()=>picks.map(a=>a.i+1).join(tickets[kind][2]?' → ':'・');
  const ticket=()=>tickets[kind][0]+'　'+selection()+'番　'+money(stake)+' × '+odds(rate);
  const compact=matchMedia('(max-width: 600px) and (orientation: portrait)');
  const gameBar=document.querySelector('.gbar');
  // Some in-app browsers overlay their toolbars on the layout viewport.
  function fitVisibleHeight(){
    const view=window.visualViewport;
    if(!view||view.scale!==1||view.height<480)return;
    document.documentElement.style.setProperty('--visible-height',Math.floor(view.height)+'px');
  }
  fitVisibleHeight();
  window.visualViewport?.addEventListener('resize',fitVisibleHeight);
  function fitHeader(){
    if(compact.matches)$('backLink').before(gameBar);
    else document.querySelector('.night').after(gameBar);
  }
  fitHeader();
  compact.addEventListener('change',fitHeader);
  function screen(name,title){
    if(compact.matches)window.scrollTo(0,0);
    changeMusic(name);
    for(const id of ['paddock','race','result']) $(id).hidden=id!==name;
    $('phase').textContent=title;
    $('extras').hidden=name==='race';
    if(name!=='race')albumProgress();
    $('btnRank1').hidden=!rankingEnabled||name==='race';
    for(const [id,n] of [['wallet',state.balance],['record',best]]){
      $(id).textContent=money(n);
      $(id).classList.toggle('long',money(n).length>11);
    }
  }
  document.addEventListener('pointerdown',()=>{if(soundOn)loadSE()},{once:true});
  document.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button||!soundOn||button.disabled||button===btnSound||button.id==='start'||button.id==='cheer')return;
    const confirm=button.id==='btnRetry'||button.id==='pickThis';
    play(confirm?'system49':'decision22',1,confirm ? .32 : .45);
  },true);
  btnSound.onclick=()=>{
    soundOn=!soundOn; ls('mogu-derby-sound',soundOn);paintSoundBtn();if(soundOn)unlock();else syncMusic();
    if(soundOn){audio();loadSE();play('decision22',1,.45)}
    else if(ac) ac.suspend();
  };
  function update(){
    const [,count,ordered,help]=tickets[kind];
    const missing=count-picks.length;
    $('how').textContent=help;
    $('types').querySelectorAll('button').forEach((button,k)=>button.setAttribute('aria-pressed',k===kind));
    group.forEach((a,i)=>{
      const row=$('entries').children[i],j=picks.indexOf(a);
      row.querySelector('.choose').setAttribute('aria-pressed',j>=0);
      row.classList.toggle('chosen',j>=0);
      row.querySelector('.slot').textContent=j<0?'':ordered&&count>1?(j+1)+'着':'✓';
      row.querySelectorAll('b').forEach((b,k)=>b.classList.toggle('active',kind===k));
    });
    const label=picks.length?selection()+'番':'未選択';
    rate=ticketOdds(group,picks,kind);
    $('form').textContent=tickets[kind][0]+'　'+label;
    $('rate').textContent=rate?odds(rate)+'倍':'あと'+missing+'匹';
    $('start').disabled=!rate;
    $('start').textContent=rate?'この予想でスタート！':'あと'+missing+'匹選んでね';
    $('estimate').textContent=rate?'的中で '+money(Math.round(stake*rate/100)):'';
  }
  function choose(a){
    const count=tickets[kind][1];
    if(count===1)picks=[a];
    else if(picks.includes(a))picks=picks.filter(p=>p!==a);
    else if(picks.length<count)picks.push(a);
    else picks[picks.length-1]=a;
    pick=picks[0];update();
  }
  const formLabels={'◎':'絶好調','○':'好調','△':'不調'};
  function inspect(a){
    viewed=a;
    const past=state.runs?.[a.file]||[];
    $('portrait').innerHTML=photo(a);
    $('profileName').textContent=(a.i+1)+'番　'+a.name;
    $('note').textContent='「'+a.note+'」';
    $('condition').textContent=a.mark+'　'+formLabels[a.mark];
    $('pop').textContent=a.pop+'番人気';
    $('style').textContent=a.style;
    $('styleHelp').textContent=({'逃げ':'スタートから先頭を狙うよ','先行':'前の方で粘るのが得意！','差し':'後半にじわじわ追い上げるよ','追込':'最後の直線で一気に勝負！','気まぐれ':'ペースは走ってからのお楽しみ'})[a.style];
    $('profileOdds').textContent='単勝 '+odds(a.odds[0])+'倍　複勝 '+odds(a.odds[1])+'倍';
    $('past').textContent=past.length?past.map(n=>n+'着').join('　'):'まだ出走記録がないよ';
    $('pickThis').textContent=picks.includes(a)?'選択中':'この子を選ぶ';
    if(!$('profile').open)$('profile').showModal();
  }
  $('prev').onclick=()=>inspect(group[(viewed.i+5)%6]);
  $('next').onclick=()=>inspect(group[(viewed.i+1)%6]);
  $('closeProfile').onclick=()=>$('profile').close();
  $('pickThis').onclick=()=>{if(!picks.includes(viewed))choose(viewed);$('profile').close()};
  tickets.forEach(([label,count],k)=>{
    const btn=document.createElement('button');btn.textContent=label;
    btn.onclick=()=>{if(kind===k)return;kind=k;picks=count===1?picks.slice(0,1):[];pick=picks[0];update()};
    $('types').append(btn);
  });
  $('clear').onclick=()=>{picks=[];pick=null;update()};
  const arrival=$('arrival');
  function fillArrival(target,guest,i){
    target.dataset.star=guest.file;
    target.querySelector('img').src=guest.image;
    target.querySelector('small').textContent='★ ライバーゲスト　'+(i+1)+'番';
    target.querySelector('b').textContent=guest.name;
  }
  function introduceGuest(entrant,preview=false){
    const guest=guestFor(entrant);
    fillArrival(arrival,guest,entrant.i);
    arrival.setAttribute('aria-label',guest.name+'参戦！');
    arrival.showModal();
    if(!preview)collect(guest.file+'-entry',{i:entrant.i});
    if(unlocked)play('shakin3',1.14,.64);
    const timer=setTimeout(()=>arrival.close(),cutMs.arrival);
    arrival.onclose=()=>clearTimeout(timer);
    arrival.onclick=()=>arrival.close();
  }
  function paddock(){
    group=field();
    const special=group.find(a=>guestFor(a));
    picks=!special&&kind<2?[group[0]]:[];pick=picks[0];
    $('guestNotice').hidden=!special;
    if(special)$('guestNotice').textContent='★ ライバーゲスト出走　'+(special.i+1)+'番 '+special.name;
    const favorite=group.find(a=>a.pop===1);
    const close=favorite.win<.19;
    $('forecast').textContent=close?'混戦・波乱注意':'本命 '+(favorite.i+1)+'番';
    const hot=group.find(a=>a.pop===(close?2:1));
    $('tip').textContent='もぐのイチオシ　'+(hot.i+1)+'番 '+hot.name;
    $('tip').onclick=()=>inspect(hot);
    screen('paddock','第'+(state.count+1)+'レース　出走表');
    $('entries').replaceChildren();
    group.forEach(a=>{
      const row=document.createElement('div');
      row.className=guestFor(a)?'entry special':'entry';
      row.innerHTML='<button class="inspect" aria-label="'+a.name+'の詳細を見る">'+photo(a)+'<small>詳細</small></button><button class="choose">'+number(a)+'<span class="identity"><strong>'+a.name+'</strong><small>'+a.style+'　'+a.pop+'番人気</small></span><span class="fitness" data-mark="'+a.mark+'"><span>'+a.mark+'</span>'+formLabels[a.mark]+'</span><b>'+odds(a.odds[0])+'</b><b>'+odds(a.odds[1])+'</b><span class="slot"></span></button>';
      row.querySelector('.inspect').onclick=()=>inspect(a);
      row.querySelector('.choose').onclick=()=>choose(a);
      $('entries').append(row);
    });
    const amounts=[100,1000,5000,10000,20000,50000,100000].filter(n=>n<=state.balance);
    if(!amounts.length) amounts.push(state.balance);
    if(!amounts.includes(stake)) stake=amounts.at(-1);
    $('stake').replaceChildren(...amounts.map(n=>new Option(money(n),n)));
    $('stake').value=stake;
    update();
    if(special)introduceGuest(special);
  }
  $('stake').onchange=e=>{stake=Number(e.target.value);update()};
  $('start').onclick=()=>{
    if(arrival.open||!rate||!pick||$('paddock').hidden||stake<=0||stake>state.balance)return;
    if(soundOn){unlocked=true;loadSE();audio();}
    const order=draw(group),rank=order.indexOf(pick)+1;
    const paid=settle(order,picks,kind,stake,rate);
    screen('race','第'+(state.count+1)+'レース　出走！');
    $('wallet').textContent=money(state.balance-stake);
    $('wallet').classList.toggle('long',money(state.balance-stake).length>11);
    $('bet').textContent=ticket();
    // Commit once, including the receipt, so reopening cannot reroll or double-pay.
    state.balance+=paid-stake; state.count++;
    state.streak=paid?(state.streak||0)+1:0;
    state.bestStreak=Math.max(state.bestStreak||0,state.streak);
    state.runs??={};
    for(const [i,a] of order.entries())state.runs[a.file]=[i+1,...(state.runs[a.file]||[])].slice(0,5);
    const plan=planRace(group,order);
    const gap=Math.round((plan.ends[order[1].i]-16.6)*1000);
    const photoGap=16.6-locate(plan,16.6)[order[1].i];
    state.last={guest:group.some(a=>guestFor(a)),ids:picks.map(a=>a.i),photoGap,gap,order,rank,paid,summary:ticket(),fresh:state.balance>best};
    best=state.best=Math.max(best,state.balance);
    ls(key,state);
    $('track').innerHTML=group.map(a=>'<div class="lane '+(picks.includes(a)?'pick':'')+'">'+number(a)+'<div class="rail"><div class="runner">'+photo(a)+'</div></div></div>').join('');
    const sprites=[...document.querySelectorAll('.runner')];
    sprites.forEach((s,i)=>s.firstChild.style.animationDelay=(-i*.07)+'s');
    $('live').textContent='位置について…';
    if(!compact.matches)document.querySelector('.win').scrollIntoView({block:'start'});
    const rails=sprites.map(s=>s.parentNode);
    const badges=rails.map(r=>r.parentNode.querySelector('.num'));
    const callTimes=[2.2,4.44,6.5,8.55,10.7,12.85,14.85,16.6,Infinity];
    let start=null,previous=-1,spoken=-1,lastCue=-1;
    let round=-1,score=0,perfect=0,taps=0,boost=null,cheerPending=false;
    const cheer=$('cheer'),track=$('track'),target=sprites[pick.i];
    const text=$('cheerText'),counter=$('cheerScore'),fill=$('cheerFill');
    const windows=[1.4,5.6,9.8],limit=5;
    track.className='gated';track.style.setProperty('--zoom',1);track.style.removeProperty('--goal');track.style.removeProperty('--pan');
    cheer.className='';cheer.disabled=true;
    text.textContent='応援チャンスは3回！';
    counter.textContent='5連打でMAX';
    fill.style.width='0%';
    $('standing').textContent=pick.name+' を応援！';
    $('remaining').textContent='READY';
    function tap(t){
      if(cheer.disabled||round<0||round>=3||t<windows[round]||t>=windows[round]+3||taps>=limit)return;
      taps++;score+=20;
      fill.style.width=(100*taps/limit)+'%';
      counter.textContent=taps+' / '+limit;
      if(taps===limit){
        perfect++;
        boost={at:t,power:.48};
        cheerPending=true;
        cheer.className='maxed';cheer.disabled=true;
        text.textContent='MAX！　急加速！';
        counter.textContent='＋100点';
        play('decision49',1,.48);
      }else play('cursor5',2**([0,2,4,7][taps-1]/12),.34);
      state.last.cheer={score,perfect};
      state.cheerBest=Math.max(state.cheerBest||0,score);
      ls(key,state);
    }
    const releaseCheering=bindCheering(document,()=>{
      if(start!==null)tap((performance.now()-start)/1000);
    });
    // Keyboard and assistive activation only.
    cheer.onclick=e=>{if(!e.detail&&start!==null)tap((performance.now()-start)/1000)};
    function cheerFrame(t){
      if(t<windows[0])return;
      const next=t>=windows[2]+3?3:t>=windows[2]?2:t>=windows[1]?1:0;
      if(next!==round){
        round=next;taps=0;cheer.className='';
        if(next===3){
          cheer.disabled=true;
          text.textContent=score===300?'パーフェクト！':'応援スコア';
          counter.textContent=score+' / 300';
          fill.style.width=(score/3)+'%';
          return;
        }
        cheer.className='active';cheer.disabled=false;
        fill.style.width='0%';counter.textContent='0 / '+limit;
      }
      if(round===3)return;
      const left=windows[round]+3-t;
      if(left<=0){
        cheer.disabled=true;cheer.className='';
        text.textContent='次の応援まであと'+Math.ceil(windows[round+1]-t)+'秒';
        counter.textContent=score+'点';
      }else if(taps<limit){
        const label='応援チャンス！ 連打　'+(Math.ceil(left*10)/10).toFixed(1)+'秒';
        if(text.textContent!==label)text.textContent=label;
      }
    }
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const signal=signalPlan(order,picks.find(guestFor)||pick);
    const overlay=$('cutin');
    const holdMs=signal.level===4?cutMs.rainbow:cutMs.standard;
    let finalAt=null,shown=false,heldAt=null;
    overlay.hidden=true;
    let countShown=0;
    function frame(now){
      if(start===null)start=now+1950;
      if(now<start){
        const count=Math.ceil((start-now)/650);
        if(count!==countShown){
          countShown=count;
          track.dataset.signal=count;
          $('remaining').textContent='あと '+count;
          play('ready1316',1,.52);
        }
        return requestAnimationFrame(frame);
      }
      // Run only the cut-in timeline while the race clock is held.
      if(heldAt!==null){
        const held=now-heldAt;
        if(finalAt===null){
          if(held<cutMs.beforeUpgrade)return requestAnimationFrame(frame);
          finalAt=now;
          paintSignal(overlay,signal,true);
          recordCut(signal,overlay.dataset.theme,signals[signal.initial][3],true);
        }
        if(now-finalAt<holdMs)return requestAnimationFrame(frame);
        start+=held;
        started+=held;
        heldAt=null;
        overlay.hidden=true;
        track.classList.remove('frozen');
        musicHeld=false;
        if(signal.guest)changeMusic('guest');
        else syncMusic();
      }
      const elapsed=(now-start)/1000;
      const t=Math.max(.001,elapsed-Math.min(.52,Math.max(0,elapsed-16.28)/2));
      track.classList.remove('gated');
      if(previous<0&&t<1){
        track.dataset.signal='START！';
        play('go1316',1,.68);
        // One more musical cue if the download missed the countdown.
        if(!active&&elapsed<.3)syncMusic();
      }
      if(t>.55&&track.hasAttribute('data-signal'))delete track.dataset.signal;


      cheerFrame(t);
      const pos=locate(plan,t);
      const boosted=cheerTime(t,boost);
      target.classList.toggle('boost',boosted>t);
      if(boosted>t)pos[pick.i]=locate(plan,boosted)[pick.i];
      const event=plan.antics.find(e=>t>=e.at&&t<e.at+1.7);
      if(event)pos[event.i]=locate(plan,t)[event.i];
      const running=group.slice().sort((a,b)=>pos[b.i]-pos[a.i]||(t>=16.6?plan.ends[a.i]-plan.ends[b.i]:a.i-b.i));
      const leader=running[0].i;
      const ranks=group.map(a=>running.indexOf(a)+1);
      // Withhold visual hints from the start of finish slow motion through the run-out.
      const pendingPhoto=needsPhoto(gap)&&t>=16.28;
      // Leave room past the line for the run-out. Ranking and photo timing use the original positions.
      const zoom=reduced?0:Math.min(1,Math.max(0,(t-14.6)/1.15));
      const span=3.4-1.26*zoom;
      const camera=Math.min(16.6-.65*span,Math.max(0,t-1.55+.5*zoom));
      track.style.setProperty('--zoom',1+zoom*.21);
      const width=rails[0].clientWidth-42;
      const pixels=width/span;
      track.style.setProperty('--goal',((16.6-camera)*pixels+52)+'px');
      track.style.setProperty('--pan',(-camera*pixels)+'px');
      sprites.forEach((s,i)=>{
        const past=Math.max(0,t-plan.ends[i]);
        const runOut=.32*width*(-Math.expm1(-past/.68));
        s.style.transform='translateX('+((pos[i]-camera)*pixels+runOut)+'px)';
        const acting=event?.i===i&&t<event.at+(event.kind==='double'||event.kind==='hop'?1.5:.76);
        if(acting&&!s.dataset.gag){
          s.dataset.gag=event.kind;
          s.dataset.say=event.tag;
        }else if(!acting&&s.dataset.gag){
          delete s.dataset.gag;
          delete s.dataset.say;
        }
        s.classList.toggle('asleep',acting&&event.kind==='sleep');
        s.classList.toggle('turning',acting&&event.kind==='home');
        s.classList.toggle('lead',!pendingPhoto&&i===leader);
        const label=pendingPhoto?'？':ranks[i]+'位';
        if(rails[i].dataset.rank!==label)rails[i].dataset.rank=label;
        badges[i].classList.toggle('first',!pendingPhoto&&i===leader);
      });
      $('remaining').textContent=t>=16.6?'GOAL':('残り '+Math.max(1,Math.ceil((16.6-t)*100))+'m');
      $('standing').textContent=pick.name+'　'+(pendingPhoto?'？位':ranks[pick.i]+'位');
      // Align calls with the three gag windows. Standings still update every frame.
      const cue=callTimes.findIndex(time=>t<time);
      if(cue!==lastCue&&(shown||t<12.85||t>=15.22)){
        lastCue=cue;
        const name=group[leader].name;
        let line;
        if(t>=16.6){
          play('finish-gong',1,.56);
          line=needsPhoto(gap)?'大接戦！ 写真判定へ…':order[0].name+'がゴール！';
        }else if(t>=14.85)line='最後の直線！ 勝つのは誰だ？';
        else if(t>=12.85)line='残りわずか！ ラストスパート！';
        else if(event)line=event.line;
        else if(cheerPending)line=['いけいけ！ ','その調子！ ','追い風だよ！ '][perfect-1]+pick.name+'！';
        else if(spoken<0)line=name+'が飛び出した！';
        else if(leader===spoken)line=pos[leader]-pos[running[1].i]<.1?'先頭争いは大接戦！':name+'が粘る！';
        else line=name+(cue===1?'が抜け出した！':cue===3?'が先頭へ！':'が前に出た！');
        $('live').textContent=line;
        spoken=leader;
        cheerPending=false;
      }
      previous=leader;
      if(!shown&&t>=12.85&&t<15.22){
        shown=true;
        heldAt=now;
        if(signal.initial===signal.level)finalAt=now;
        track.classList.add('frozen');
        cheer.disabled=true;
        musicHeld=true;
        epoch++;
        stopTrack(.09);
        cutIn(signal,ranks[pick.i],pos[leader]-pos[running[1].i],perfect);
      }
      if(t<18.6)return requestAnimationFrame(frame);
      releaseCheering();
      cheer.onclick=null;play(paid?'big':'over');result();
    }
    requestAnimationFrame(frame);
  };
  function result(){
    const {order,rank,paid,summary,fresh}=state.last;
    screen('result','第'+state.count+'レース　結果');
    order.forEach(a=>{const item=runners.find(r=>r[0]===a.file);if(item)a.name=item[1]});
    $('guestRecord').hidden=!state.last.guest;
    const guest=raceGuest(state.last);
    if(guest){
      $('guestRecord').querySelector('img').src=guest.image;
      $('guestRecord').querySelector('strong').textContent=guest.name;
    }
    const winner=order[0],gap=state.last.gap;
    $('champ').innerHTML=photo(winner)+'<div><small>★　優勝　★</small><strong>'+winner.name+'</strong></div>';
    $('photo').hidden=!needsPhoto(gap);
    if(!$('photo').hidden){
      $('photo').innerHTML='<span>写真判定　'+(gap/1000).toFixed(3)+'秒差</span>'+order.slice(0,2).map((a,i)=>'<div>'+number(a)+a.name+'<i style="right:'+(i*Math.min(73,state.last.photoGap*670)+18)+'px">'+photo(a)+'</i></div>').join('');
    }
    $('verdict').textContent=paid?(fresh?'的中！ 最高記録こうしん！':'的中！ おめでとう！'):'おしい！ また挑戦してね';
    const selected=i=>state.last.ids?.includes(order[i].i)??(rank===i+1);
    $('finish').innerHTML=order.map((a,i)=>'<div class="placing '+(selected(i)?'mine':'')+'"><strong>'+(i+1)+'着</strong>'+number(a)+photo(a)+'<span>'+a.name+'</span><small>'+(selected(i)?'予想':'')+'</small></div>').join('');
    const receipt=summary.split('　');
    if(receipt[0]==='馬連'||receipt[0]==='馬単')receipt[0]='狸'+receipt[0].slice(1);
    if(!state.last.ids&&receipt.length===3&&order[rank-1])receipt[1]=(order[rank-1].i+1)+'番';
    $('summary').textContent=receipt.join('　');
    const support=state.last.cheer?.score||0;
    $('report').textContent='応援 '+support+'点　自己ベスト '+(state.cheerBest||0)+'点';
    $('sequence').textContent='連続的中 '+(state.streak||0)+'回　最高 '+(state.bestStreak||0)+'回';
    $('paid').textContent='払い戻し　'+money(paid);
    $('allowance').hidden=state.balance!==0;
    $('btnRetry').hidden=!state.balance;
    const text='たぬきダービーで '+money(best)+(best>100000?' まで増やしたよ！':' から遊んだよ！')+' #もぐもぐくずもち';
    $('btnShare').href='https://twitter.com/intent/tweet?text='+encodeURIComponent(text)+'&url='+encodeURIComponent('https://hoshikuzu-mogu.github.io/derby.html');
    $('rankBest').textContent='最高所持数 '+money(best);elRkForm.hidden=!rankingEnabled||!!myName;elRkLine.textContent='';
    if(rankingEnabled&&myName)submitScore(best,d=>{elRkLine.textContent=d?rkLine(d):'ランキングにつながらなかったよ'});
  }
  $('allowance').onclick=()=>{
    if(state.balance!==0)return;
    state.balance=100000;ls(key,state);
    $('wallet').textContent=money(state.balance);
    $('allowance').hidden=true;$('btnRetry').hidden=false;
  };
  $('btnRetry').onclick=()=>{
    if(!state.balance)return;
    delete state.last;ls(key,state);paddock();window.scrollTo(0,0);
  };
  window.addEventListener('storage',e=>{if(e.key===key)location.reload()});
  if(state.last)result();else paddock();
})();
