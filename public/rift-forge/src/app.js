(()=>{
 const $=id=>document.getElementById(id),canvas=$('canvas'),renderer=makeRenderer(canvas),layer=$('layer');
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const KEY='rift-forge.v1.';let storageOK=true;
 function read(key,fallback){try{return JSON.parse(localStorage.getItem(KEY+key))??fallback;}catch{storageOK=false;return fallback;}}
 function write(key,value){try{localStorage.setItem(KEY+key,JSON.stringify(value));return true;}catch{storageOK=false;return false;}}
 function remove(key){try{localStorage.removeItem(KEY+key);}catch{storageOK=false;}}
 let meta=RF.metaSafe(read('meta',{})),saved=RF.restore(read('run',null)),state=null;
 let selectedCharacter=read('character','forge');if(!RF.characterUnlocked(meta,selectedCharacter))selectedCharacter='forge';
 let muted=read('muted',false),audio=null,lastSound=0,acc=0,last=performance.now(),lastSave=0,lastHud=0,previousPhase='',dir=1,drawDirty=true,portrait=innerHeight>innerWidth,toastTimer,bossTimer,resultTimer,lastDeck='',qaFrozen=false;
 let effects=read('effects','full'),moveMode=read('moveMode','buttons');renderer.setQuality(effects);document.body.dataset.controls=moveMode;
 const keys=new Set();
 const controls=makeRiftControls({canvas,rail:$('move-rail'),left:$('left'),right:$('right'),enabled:()=>!!state&&state.phase==='play'&&layer.hidden,onDirection:d=>{dir=d;},onActivity:unlockAudio,onAim:(x,y,begin,hover)=>{const p=renderer.point(x,y);if(begin&&(p.x<RF.LEFT||p.x>RF.RIGHT||p.y<RF.TOP||p.y>RF.FLOOR))return false;if(hover&&state.auto)return false;state.auto=false;state.aimX=RF.clamp(p.x,RF.LEFT,RF.RIGHT);state.aimY=RF.clamp(p.y,RF.TOP,450);return true;}});
 function unlockAudio(){if(audio?.state==='suspended')audio.resume().catch(()=>{});}
 function clearInput(){keys.clear();controls.reset();}
 function sound(type){if(muted)return;try{audio ||= new (window.AudioContext||window.webkitAudioContext)();unlockAudio();const now=audio.currentTime;if(type==='hit'&&now-lastSound<.055)return;lastSound=now;
 const seq={hit:[480,.035,'sine'],kill:[180,.075,'triangle'],upgrade:[720,.22,'sine'],evolve:[320,.55,'triangle'],hurt:[90,.15,'sawtooth'],pulse:[120,.4,'triangle'],encounter:[540,.25,'sine'],dash:[400,.1,'sine'],win:[980,.7,'sine'],lose:[160,.7,'sine'],draft:[620,.15,'sine'],boss:[75,.5,'triangle']}[type];if(!seq)return;
 const o=audio.createOscillator(),g=audio.createGain();if(type==='hit'){const pitches={ember:380,frost:720,spark:960,thorn:320,leech:250,echo:550,steam:440,tempest:860,plague:290};seq[0]=pitches[state?.lastCore]||480;}o.type=seq[2];o.frequency.setValueAtTime(seq[0],now);o.frequency.exponentialRampToValueAtTime(seq[0]*(type==='upgrade'||type==='win'?1.7:.55),now+seq[1]);g.gain.setValueAtTime(type==='hit'?.022:.04,now);g.gain.exponentialRampToValueAtTime(.0001,now+seq[1]);o.connect(g);g.connect(audio.destination);o.onended=()=>{o.disconnect();g.disconnect();};o.start(now);o.stop(now+seq[1]+.02);}catch{}}
 function toast(text){$('toast').textContent=text;$('toast').classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('on'),2300);}
 function settleRun(){
  const before=meta.credits;
  meta=RF.settle(state,meta);
  state.earned??=meta.credits-before;
  if(!write('meta',meta))return;
  if(state.trial){
   remove('trialRun');
  }else if(state.phase==='win'&&state.chapter===1){
   saved=RF.snapshot(state);
   write('run',saved);
  }else{
   remove('run');
   saved=null;
  }
 }
 function persist(){
  if(state&&['win','lose'].includes(state.phase)){settleRun();return;}
  if(state&&['play','draft','shop','event'].includes(state.phase)){
   const snapshot=RF.snapshot(state);
   if(!state.trial)saved=snapshot;
   write(state.trial?'trialRun':'run',snapshot);
  }
  write('meta',meta);
 }
 function trialSave(){
  const run=RF.restore(read('trialRun',null));
  return run?.trial===true&&RF.characterUnlocked(meta,run.character)?run:null;
 }
 function timeLabel(seconds,precise=false){
  const ticks=Math.round(seconds*(precise?10:1));
  const total=precise?Math.floor(ticks/10):ticks;
  return Math.floor(total/60)+':'+String(total%60).padStart(2,'0')+(precise?'.'+ticks%10:'');
 }
 const heroSprite=(id,level=1)=>id==='forge'?RF.heroForm(level).sprite:'hero-'+id;
 const characterArt=id=>renderer.portrait(heroSprite(id));
 const coverUrl=path=>'url("'+new URL(path,document.baseURI).href+'")';
 const titleArt=id=>id==='forge'?RIFT_RELEASE.frontispiece:RIFT_RELEASE[id+'Frontispiece'];
 const chapterCores=id=>RF.character(id).chapter2Loadout.map(core=>RF.TYPES[core].name).join('／');
 function characterBanner(){
  const c=RF.character(selectedCharacter),art=characterArt(c.id);
  return `<button id="choose-character" class="character-banner" style="--character-color:${c.color}" ${renderer.status.ready?'':'disabled'}>
   ${art?`<img src="${art}" alt="">`:''}
   <span><strong>${c.name}</strong><em>${c.subtitle}</em></span>
   <b>更換角色</b>
  </button>`;
 }
 function characterCard(c){
  const unlocked=RF.characterUnlocked(meta,c.id),active=selectedCharacter===c.id;
  const record=meta.trialTimes[c.id];
  const skill=c.pulseName+' · '+(c.pulseSlow?'緩速45% '+c.pulseSlow+'秒':'毒傷 '+c.pulsePoison+'/秒');
  return `<button id="character-${c.id}" class="character-card ${unlocked?'':'locked'}" style="--character-color:${c.color}" aria-pressed="${active}" ${unlocked?'':'disabled'}>
   <span class="character-status">${unlocked?(active?'已選擇':record?timeLabel(record,true):'可選擇'):'未解鎖'}</span>
   <img src="${characterArt(c.id)}" alt="">
   <strong>${c.name}</strong><em>${c.subtitle}</em>
   <span class="character-cores">${c.loadout.map(id=>`<span><img src="${renderer.icon(id)}" alt="">${RF.TYPES[id].name}</span>`).join('')}</span>
   <span class="skill-numbers">${skill}</span>
   ${unlocked?'':`<span class="character-lock">${c.unlockDesc}</span>`}
  </button>`;
 }
 function chooseCharacter(replay=false){
  const current=RF.character(selectedCharacter);
  const record=meta.trialTimes[current.id];
  panel(`<p class="eyebrow">出征角色</p>
   <h2>選擇你的戰鬥節奏</h2>
   <div class="character-grid">${['forge','storm','warden','briar'].map(id=>characterCard(RF.character(id))).join('')}</div>
   <div class="role-detail" style="--character-color:${current.color}">
    <div><h3>${current.pulseName} · 脈衝</h3><p>${current.pulseDesc}</p></div>
    <div><h3>${current.passiveName} · 被動</h3><p>${current.passiveDesc}</p></div>
   </div>
   <div class="footer">
    <span class="subtle">${record?'五王試煉最佳時間 '+timeLabel(record,true):'續玩時沿用存檔中的角色與配裝。'}</span>
    ${replay?'<button id="character-back">返回結算</button>':''}
    <button id="character-done" class="primary">${replay?'以'+current.name+'再戰':'確定 · '+current.name}</button>
   </div>`,'character-panel');
  for(const c of Object.values(RF.CHARACTERS)){
   on('character-'+c.id,()=>{
    if(!RF.characterUnlocked(meta,c.id))return;
    selectedCharacter=c.id;
    // Start loading the illustration while the player reads the skill details.
    const cover=new Image();
    cover.src=titleArt(c.id);
    write('character',selectedCharacter);
    const scroll=layer.firstElementChild.scrollTop;
    chooseCharacter(replay);
    layer.firstElementChild.scrollTop=scroll;
    $('character-'+c.id).focus({preventScroll:true});
   });
  }
  on('character-done',()=>{
   if(!replay)home();
   else if(state.trial)startTrial();
   else start(false,state.chapter);
  });
  on('character-back',results);
 }
 function panel(html,cls=''){layer.innerHTML=`<section class="panel ${cls}" role="dialog" aria-modal="true">${html}</section>`;layer.hidden=false;drawDirty=true;clearInput();if(audio?.state==='running')audio.suspend().catch(()=>{});const focus=layer.querySelector('button:not(:disabled)');if(focus)focus.focus({preventScroll:true});}
 function bossReveal(){const el=$('boss-reveal'),boss=RF.BOSSES[state.encounter||'bell'];el.querySelector('img').src=renderer.portrait(boss.sprite);el.querySelector('img').alt=boss.name;el.querySelector('small').textContent=boss.english;el.querySelector('strong').textContent=boss.name;el.querySelector('em').textContent=boss.subtitle;el.style.setProperty('--boss-color',boss.color);el.classList.add('on');clearTimeout(bossTimer);bossTimer=setTimeout(()=>el.classList.remove('on'),2700);}
 function close(){layer.hidden=true;clearInput();drawDirty=true;renderer.resize();unlockAudio();acc=0;last=performance.now();}
 function on(id,fn){const e=$(id);if(e)e.onclick=fn;}
 function assetNotice(){
  const s=renderer.status,count=s.loaded+' / '+s.total;
  if(s.ready)return '戰鬥素材已就緒';
  if(s.failed.length)return '戰鬥素材未完整載入（'+count+'），請重試。<button id="retry-assets" class="small">重新載入素材</button>';
  if(s.slow.length)return '素材下載較慢（'+count+'），完成後會自動恢復。<button id="retry-assets" class="small">重新載入素材</button>';
  return '正在載入角色與怪物… '+count;
 }
 function refreshHomeAssets(){if(!state&&$('asset-status'))home();}
 function bindAssetRetry(){on('retry-assets',()=>{renderer.load().then(refreshHomeAssets);});}
 function home(){
  clearTimeout(resultTimer);
  clearTimeout(bossTimer);
  $('boss-reveal').classList.remove('on');
  $('toast').classList.remove('on');
  state=null;
  previousPhase='';
  $('hud').style.display='none';
  $('dock').style.display='none';
  delete document.body.dataset.chapter;
  saved=RF.restore(read('run',null));
  const ready=renderer.status.ready;
  const unlocked=RF.unlocked(meta,2);
  const challenge=unlocked&&trialSave();
  const trialProgress=challenge?(challenge.phase==='draft'?'已擊破 '+challenge.wave+' 王 · 待強化':'繼續第 '+challenge.wave+' 戰'):meta.trialBest?'最佳 '+timeLabel(meta.trialBest,true):'五場連戰 · 計時挑戰';
  const hero=RF.character(selectedCharacter);
  document.body.style.setProperty('--frontispiece',coverUrl(titleArt(hero.id)));
  document.body.style.setProperty('--trial-art',coverUrl(RIFT_RELEASE.trialCover));
  panel(`
   <header class="home-masthead" data-character="${hero.id}">
    <div class="english" lang="en">RIFT FORGE</div>
    <h1>彈核熔爐</h1>
    ${characterBanner()}
   </header>
   ${saved?`<div class="resume-strip">
    <span>${RF.character(saved).name} · ${RF.chapter(saved).name} · ${saved.phase==='win'?'已通關':'第 '+Math.min(saved.wave,RF.chapter(saved).waves)+' 波'}</span>
    <button id="resume" class="primary" ${ready?'':'disabled'}>${saved.phase==='win'?'承接第一章配裝':'繼續上次'}</button>
   </div>`:''}
   <div class="destinations">
    <button id="start" class="destination foundry-route" ${ready?'':'disabled'}>
     <small>第一章</small><strong>沉沒鑄造所</strong>
     <span>8 波敵襲 · 3 場頭目戰</span><b>${ready?'進入裂隙':'素材載入中…'}</b>
    </button>
    <button id="chapter-2" class="destination ice-route" ${ready&&unlocked?'':'disabled'}>
     <small>第二章</small><strong>霜骸王庭</strong>
     <span>6 波敵襲 · 2 場頭目戰</span><b>${unlocked?'挑戰第二章':'通關第一章解鎖'}</b>
    </button>
    <button id="trial" class="destination trial-route" ${ready&&unlocked?'':'disabled'}>
     <small>頭目連戰</small><strong>五王試煉</strong>
     <span>${trialProgress}</span><b>${unlocked?(challenge?'接續試煉':'選擇試煉'):'通關第一章解鎖'}</b>
    </button>
   </div>
   <div class="menu-buttons">
    <button class="ghost small" id="base">熔爐基地 · ${meta.credits} 碎晶</button>
    <button class="ghost small" id="codex">進化圖鑑</button>
    <button class="ghost small" id="help">操作說明</button>
   </div>
   <div class="home-status">
    <div id="asset-status" role="status">${assetNotice()}</div>
    <div id="status">${storageOK?'本機自動存檔':'此環境無法儲存，關閉頁面會遺失進度。'}</div>
    <small class="stamp">戰鬥美術版 ${RIFT_RELEASE.version}</small>
   </div>`,'home');
  on('choose-character',()=>chooseCharacter());
  on('start',()=>start(false));
  on('chapter-2',()=>chapterBrief());
  on('trial',()=>trialBrief());
  on('resume',()=>start(true));
  on('base',showBase);
  on('codex',()=>codex(false));
  on('help',help);
  bindAssetRetry();
 }
 function enterRun(run){
  if(!run)return;
  clearTimeout(resultTimer);
  $('boss-reveal').classList.remove('on');
  lastDeck='';
  sound('upgrade');
  state=run;
  $('hud').style.display='flex';
  $('dock').style.display='flex';
  previousPhase='';
  close();
  updateHud();
  persist();
  if(state.phase==='win'){
   previousPhase=state.phase;
   results();
  }else if(state.phase!=='play')phaseView();
  else if(!state.trial)toast(moveMode==='rail'?'自動射擊中 · 左下滑動移動，觸碰戰場瞄準。':'自動射擊中 · 點按或長按左右鍵移動，觸碰戰場瞄準。');
 }
 function start(resume,chapterId=1,characterId=selectedCharacter){
  if(!renderer.status.ready||!resume&&!RF.unlocked(meta,chapterId))return;
  enterRun(resume&&saved?RF.restore(saved):RF.create(meta,Date.now(),chapterId,characterId));
 }
 function startTrial(characterId=selectedCharacter){
  if(!renderer.status.ready)return;
  enterRun(RF.createTrial(meta,Date.now(),characterId));
 }
 function trialRoute(cleared=0,active=-1){
  return `<ol class="trial-route-map">${RF.TRIAL_BOSSES.map((id,i)=>{
   const boss=RF.BOSSES[id];
   const status=i<cleared?'cleared':i===active?'next':'';
   return `<li class="${status}" style="--boss-color:${boss.color}">
    <img src="${renderer.portrait(boss.sprite)}" alt=""><span>${boss.name}</span>
    ${status?`<small>${status==='cleared'?'已擊破':'迎戰'}</small>`:''}
   </li>`;
  }).join('')}</ol>`;
 }
 function trialRecords(){
  return `<div class="trial-records">
   <span>最高進度 <b>${meta.trialCleared} / 5</b></span>
   <span>通關 <b>${meta.trialWins} 次</b></span>
   <span>最快 <b>${meta.trialBest?timeLabel(meta.trialBest,true):'—'}</b></span>
  </div>`;
 }
 function trialBrief(fromResults=false){
  if(!RF.unlocked(meta,2))return;
  const pending=trialSave();
  const c=RF.character(selectedCharacter);
  panel(`<header class="trial-hero"><h2>五王試煉</h2><p>${c.name} · Lv.10</p></header>
   ${trialRecords()}${trialRoute()}
   <p class="trial-instructions">帶著二階${chapterCores(c.id)}出戰。每場之間回復 20 生命、充能 25%，再挑一項強化。選擇與暫停期間不計時。</p>
   <p class="subtle">每王 25 碎晶，全勝再得 100。試煉和章節分開存檔。</p>
   ${pending?`<div class="resume-strip"><span>${RF.character(pending).name} · ${pending.phase==='draft'?'等待強化':'第 '+pending.wave+' 戰'} · ${timeLabel(pending.time,true)}</span>
    <button id="resume-trial" class="primary">繼續試煉</button></div>`:''}
   <div class="footer">
    <button id="trial-back">返回</button>
    <button id="start-trial" class="${pending?'':'primary'}">${pending?'重新挑戰':'開始試煉'}</button>
   </div>`,'trial-panel');
  on('trial-back',fromResults?results:home);
  on('resume-trial',()=>enterRun(pending));
  on('start-trial',()=>{
   if(!pending){startTrial();return;}
   panel(`<h2>重新挑戰五王？</h2><p>目前${RF.character(pending).name}已擊破 ${pending.bossesDefeated.length} 王。重新挑戰會覆蓋這場試煉的進度。</p>
    <div class="footer"><button id="cancel-trial">保留進度</button><button id="confirm-trial" class="primary">重新挑戰</button></div>`);
   on('cancel-trial',()=>trialBrief(fromResults));
   on('confirm-trial',()=>startTrial());
  });
 }
 function chapterBrief(carry=false){if(!RF.unlocked(meta,2))return;panel(`<p class="eyebrow">CHAPTER II / THE FROSTBONE COURT</p><h2>踏入霜骸王庭</h2><p class="subtle">${carry?'承接本局等級、彈核、刻印與生命上限；生命與脈衝補滿。第一章碎晶已結算，第二章重新計算戰利品。':'以'+RF.character(selectedCharacter).name+'從 Lv.10 出發，裝備二階'+chapterCores(selectedCharacter)+'與強化刻印，繼承基地加成。'}</p><div class="bestiary">${[['iceguard','晶盾衛士','直射可逐步破盾，牆面反彈可一擊破盾。'],['icehound','裂冰獵犬','停下蓄力後，朝鎖定位置撲擊。'],['icewitch','寒咒巫靈','冰封落點會先預告；閃避可解除寒霜緩速。']].map(([id,name,desc])=>`<div><img src="${renderer.portrait(id)}" alt="${name}"><h3>${name}</h3><p>${desc}</p></div>`).join('')}</div><ol class="route-preview"><li><span>第 3 波後</span>凜獄斬刑者</li><li><span>第 6 波後</span>霜骸女王</li></ol><div class="footer"><button id="enter-chapter-2" class="primary">${carry?'承接配裝，進入第二章':'進入霜骸王庭'}</button><button id="chapter-back">返回</button></div>`,'chapter-panel');on('enter-chapter-2',()=>{if(carry){if(!RF.nextChapter(state))return;lastDeck='';previousPhase='';close();updateHud();persist();toast('第二章 · 霜骸王庭');}else start(false,2);});on('chapter-back',()=>carry?results():home());}
 function baseCost(k){const c=RF.cost(meta,k);return `${c} 碎晶`;}
 function showBase(){const rows=[['forge','棱鏡工坊','每級使起始直接傷害增加 4.5%。',5],['ward','護壁熔爐','每級使起始生命增加 12。',5],['archive','配方檔案庫','每級增加 1 次本局重抽。',3]];
 panel(`<p class="eyebrow">THE FOUNDRY / 永久成長</p><h2>熔爐基地</h2><p class="subtle">碎晶 ${meta.credits} · 出征 ${meta.runs} 次 · 擊破守衛 ${meta.wins} 次</p>${rows.map(([k,name,desc,max])=>`<div class="recipe"><div><h3>${name} <span class="subtle">${meta[k]} / ${max}</span></h3><p>${desc}</p></div><button id="buy-${k}" ${meta[k]>=max||meta.credits<RF.cost(meta,k)?'disabled':''}>${meta[k]>=max?'已滿級':baseCost(k)}</button></div>`).join('')}<div class="notice">每次結算可帶回戰鬥碎晶的 70%，另有抵達波次獎勵。基地僅提供有限幅度的成長，不要求等待或付費。</div><div class="footer"><button id="back">返回</button><span class="subtle">最高單局擊破 ${meta.best}</span></div>`,'base-panel');
 for(const [k] of rows)on('buy-'+k,()=>{if(RF.buy(meta,k)){write('meta',meta);sound('upgrade');showBase();}});on('back',home);}
 function codex(inRun){const recipes=RF.RECIPES.map(r=>{const a=state?.loadout.find(i=>i.id===r.a),b=state?.loadout.find(i=>i.id===r.b),available=!!(a?.level===3&&b?.level===3),t=RF.TYPES[r.out];return `<div class="recipe"><div><h3 style="color:${t.color}">${t.name}</h3><p>${RF.TYPES[r.a].name} ${inRun?`(${a?.level||0}/3)`:'3 階'} ＋ ${RF.TYPES[r.b].name} ${inRun?`(${b?.level||0}/3)`:'3 階'}</p><p>${t.desc}</p></div>${inRun?`<button id="evo-${r.out}" ${available?'class="primary"':'disabled'}>${available?'熔合進化':'條件未滿'}</button>`:`<span class="subtle">2 格 → 1 格</span>`}</div>`;}).join('');
 panel(`<p class="eyebrow">THE ALCHEMIST'S CODEX</p><h2>讓組合產生質變</h2><p class="subtle">兩個指定球核各升至 3 階，即可合為新的 1 階進化核。</p>${recipes}<div class="notice">進化會消耗兩個材料球核、釋放一格裝備欄。四格上限讓每個選擇都有意義。本版實作指定配方進化，沒有任意兩球的通用融合。</div><div class="footer"><button id="back">${inRun?'返回戰鬥':'返回'}</button></div>`);
 for(const r of RF.RECIPES)on('evo-'+r.out,()=>{if(RF.evolve(state,r.out)){persist();updateHud();sound('evolve');toast('進化完成：'+RF.TYPES[r.out].name);codex(true);}});on('back',()=>inRun?close():home());}
 function help(){panel(`<p class="eyebrow">FIELD MANUAL</p><h2>瞄準、反彈、接回來</h2><div class="info-grid"><div><h3>電腦</h3><p><kbd>A</kbd> <kbd>D</kbd> 或方向鍵移動。<br>點擊戰場切換為手動瞄準，滑鼠控制方向。虛線會標示碰牆後的路徑。<br><kbd>Space</kbd> 閃避 · <kbd>Q</kbd> 脈衝 · <kbd>E</kbd> 圖鑑。<br><kbd>Esc</kbd> 暫停；「自動」按鈕恢復自動瞄準。</p></div><div><h3>手機</h3><p>建議橫向。左下方向鍵可點按小移或長按移動；暫停選單可切換成滑桿。右手觸碰戰場瞄準，沿虛線預判反彈。<br>閃避時有短暫無敵；敵人抵達封鎖線會扣血。<br>接住返回底部的球可充能。滿能量脈衝可清除敵彈、擊退敵人。</p></div></div><div class="notice">第一章第 3、6 波後迎戰中途頭目，第 8 波後是最終戰；通關解鎖霜衛、緋棘醫師、五王試煉與第二章。第二章第 3 波後迎戰斬刑者，第 6 波後迎戰女王。途中有 3 次不重複的隨機事件，可選擇收益與風險。升級、事件、商店、圖鑑與暫停畫面不推進戰鬥。存檔存在本機瀏覽器，每 10 秒及重大選擇後儲存；沒有帳號或雲端同步。切換分頁或橫直轉向時自動暫停。若手機出現卡頓，可在暫停選單切換「精簡特效」。</div><div class="footer"><button id="back">${state?'返回戰鬥':'返回'}</button></div>`);on('back',()=>state?close():home());}
 function pause(){if(!state||state.phase!=='play')return;persist();panel(`<p class="eyebrow">PAUSED / 戰鬥已暫停</p><h2>熔火尚未熄滅</h2><p class="subtle"><span class="character-name" style="color:${RF.character(state).color}">${RF.character(state).name} · ${RF.character(state).pulseName}</span><br>${state.trial?'五王試煉 · 第 '+state.wave+' 戰':RF.chapter(state).name+' · 第 '+Math.min(RF.chapter(state).waves,state.wave)+' 波'} · ${Math.floor(state.time/60)}:${String(Math.floor(state.time%60)).padStart(2,'0')} · ${state.kills} 擊破</p><div class="row" style="margin-top:24px"><button id="continue" class="primary">繼續戰鬥</button><button id="help">操作說明</button><button id="quality">特效：${effects==='lite'?'精簡':'完整'}</button><button id="move-mode">移動：${moveMode==='rail'?'滑桿':'按鈕'}</button><button id="quit">儲存並返回標題</button></div><div class="notice">${storageOK?'已儲存本局狀態及基地進度。':'無法寫入本機儲存，此分頁關閉後無法續玩。'}</div>`);on('continue',close);on('move-mode',()=>{moveMode=moveMode==='rail'?'buttons':'rail';document.body.dataset.controls=moveMode;write('moveMode',moveMode);pause();});on('quality',()=>{effects=effects==='full'?'lite':'full';renderer.setQuality(effects);write('effects',effects);pause();});on('help',help);on('quit',()=>{persist();home();});}
 function trialResults(){
  const win=state.phase==='win';
  const count=state.bossesDefeated.length;
  const hero=RF.character(state);
  const best=meta.trialTimes[hero.id];
  const boss=RF.BOSSES[RF.TRIAL_BOSSES[count]];
  panel(`<header class="trial-hero">
    <h2>${win?'五王盡破':'試煉止步'}</h2><p>${hero.name} · ${timeLabel(state.time,true)}</p>
   </header>
   ${trialRoute(count,win?-1:count)}
   <div class="kpi">
    <div><span class="subtle">擊破頭目</span><strong>${count} / 5</strong></div>
    <div><span class="subtle">帶回碎晶</span><strong>+${state.earned}</strong></div>
    <div><span class="subtle">角色最佳</span><strong>${best?timeLabel(best,true):'—'}</strong></div>
   </div>
   <p class="notice">${win?'全角色最快 '+timeLabel(meta.trialBest,true)+' · 累計通關 '+meta.trialWins+' 次':boss.name+' · '+boss.subtitle}</p>
   <div class="footer">
    <button id="again" class="primary">再戰五王</button>
    <button id="choose-next-character">更換角色再戰</button>
    <button id="home">標題畫面</button>
   </div>`,'trial-panel');
  on('again',()=>startTrial(state.character));
  on('choose-next-character',()=>chooseCharacter(true));
  on('home',home);
 }
 function formTitle(){
  const tier=RF.heroForm(state.level);
  const mark={warden:'霜紋',storm:'雷羽',briar:'緋棘'}[state.character];
  return mark?mark+' '+tier.tier+' 階':tier.name;
 }
 function growthView(){
  const form=RF.heroForm(state.level);
  const next=RF.HERO_FORMS.find(f=>f.min>state.level);
  const forge=state.character==='forge';
  const upgrade=next?(forge?'下一造型 Lv.'+next.min+' · '+next.name:'下一光效覺醒 Lv.'+next.min):'完整形態已覺醒';
  const name=RF.character(state).name;
  return `<div class="growth-strip" data-tier="${form.tier}">
   <img src="${renderer.portrait(heroSprite(state.character,state.level))}" alt="${name}">
   <span><strong>${name} · Lv.${state.level} · ${formTitle()}${form.min===state.level?(forge?' · 外觀覺醒':' · 光效覺醒'):''}</strong>
    <small>${upgrade} · 技能光效隨等級成長</small></span>
  </div>`;
 }
 function offerView(){
  const shop=state.phase==='shop',trial=state.trial;
  const upcoming=trial&&RF.BOSSES[RF.TRIAL_BOSSES[state.wave]];
  const title=trial?'下一戰 · '+upcoming.name:shop?'選擇一件補給':'選擇你的下一次連鎖';
  const note=trial?`生命 ${Math.ceil(state.hp)} / ${state.maxHp} · ${upcoming.subtitle}。選好強化後開戰。`:
   shop?'每件 10 碎晶，最多購入一件。持有 '+state.coins+' 碎晶。':'戰鬥已暫停，點選下方一項強化即可繼續。';
  const heading=trial?'五王試煉 · 已擊破 '+state.wave+' / 5 · '+timeLabel(state.time,true):shop?'SALVAGE EXCHANGE / 波次間補給':'CORE RESONANCE / LEVEL '+state.level;
  panel(`<p class="eyebrow">${heading}</p><h2>${title}</h2><p class="subtle">${note}</p>${shop?'':growthView()}<div class="cards">${state.offers.map((o,i)=>{const t=RF.TYPES[o.id],recipe=o.kind==='ball'&&RF.RECIPES.find(r=>r.a===o.id||r.b===o.id),partner=recipe&&RF.TYPES[recipe.a===o.id?recipe.b:recipe.a],partnerLevel=partner&&state.loadout.find(v=>v.id===(recipe.a===o.id?recipe.b:recipe.a))?.level;return `<button class="choice" style="--core:${t?.color||'#dcc08f'}" id="offer-${i}" ${shop&&state.coins<10?'disabled':''}><span class="tag">${esc(o.tag)}</span><span class="symbol" style="color:${t?.color||'#dcc08f'}">${t?`<img src="${renderer.icon(o.id)}" alt="">`:'刻'}</span><h3>${esc(o.title)}</h3><p>${esc(o.desc)}</p>${partner?`<span class="synergy">可與 ${partner.name} 熔合${partnerLevel?' · 已有 '+partnerLevel+' 階':''}</span>`:''}<span class="next">${shop?'10 碎晶':'選取'} ↗</span></button>`;}).join('')}</div><div class="footer"><button id="reroll" ${state.rerolls<=0?'disabled':''}>重抽 · 剩 ${state.rerolls} 次</button>${shop?'<button id="skip">保留碎晶，繼續</button>':'<span class="subtle">選擇期間戰鬥完全暫停</span>'}</div>`);
 state.offers.forEach((o,i)=>on('offer-'+i,()=>{if(RF.applyOffer(state,i)){close();persist();updateHud();sound('upgrade');if(RF.ready(state).length)toast('配方已滿足！點「進化」完成熔合。');}}));on('reroll',()=>{if(RF.reroll(state)){persist();offerView();}});on('skip',()=>{state.phase='play';state.offers=[];close();persist();});}
 function encounterView(){const info=RF.ENCOUNTERS[state.encounterEvent],choices=RF.eventChoices(state),icons={spring:'frost',cache:'spark',altar:'leech',rift:'echo',merchant:'thorn'};
 panel(`<div class="encounter-heading" style="--event-color:${info.color}"><div class="encounter-seal" aria-hidden="true"><img src="${renderer.icon(icons[state.encounterEvent])}" alt=""></div><div><p class="eyebrow">${info.tag} · 遭遇 ${state.eventIndex} / 3</p><h2>${info.name}</h2><p class="subtle">${info.desc}</p></div></div><div class="event-stats">生命 ${Math.ceil(state.hp)} / ${state.maxHp} · 碎晶 ${state.coins} · 重抽 ${state.rerolls} 次</div><div class="cards event-choices">${choices.map(c=>`<button class="choice" id="event-${c.id}" style="--core:${info.color}" ${c.disabled?'disabled':''}><span class="tag">${c.id==='leave'?'保留現狀':'你的選擇'}</span><h3>${c.title}</h3><p>${c.desc}</p><span class="next">${c.disabled?'條件未滿':'選擇 ↗'}</span></button>`).join('')}</div><div class="notice">戰鬥已暫停。選擇後繼續，事件與選擇都會保存；重新載入不會重抽事件。</div>`,'encounter-panel');
 choices.forEach(c=>on('event-'+c.id,()=>{if(RF.chooseEncounter(state,c.id)){close();persist();updateHud();sound('upgrade');toast(c.id==='leave'?'繼續前進':c.title+' · '+c.desc);}}));
 }
 function results(){settleRun();if(state.trial){trialResults();return;}const win=state.phase==='win',c=RF.chapter(state),earned=state.earned;
 const unlock=win&&state.chapter===1&&RF.characterUnlocked(meta,'warden')?`<div class="character-unlock"><img src="${characterArt('warden')}" alt="霜衛"><img src="${characterArt('briar')}" alt="緋棘醫師"><span><small>角色已解鎖</small><strong>霜衛 · 緋棘醫師</strong><em>可選擇霜毒控場或以毒回血，並挑戰五王試煉。</em></span></div>`:'';const top=Object.entries(state.damage).sort((a,b)=>b[1]-a[1]).slice(0,3);panel(`<p class="eyebrow">${win?'THE SEAL IS BROKEN':'RETURN TO THE FOUNDRY'}</p><h2>${win?RF.BOSSES[c.final].name+'已擊破':'帶著經驗，回到熔爐'}</h2><p class="subtle">${win?(state.chapter===1?'第二章「霜骸王庭」已解鎖，帶著目前配裝繼續遠征。':'霜骸王庭已解放。你完成了兩章遠征的最後試煉。'):'這次失敗仍會留下基地資源。下一局換個組合。'}</p>${unlock}<div class="kpi"><div><span class="subtle">擊破</span><strong>${state.kills}</strong></div><div><span class="subtle">帶回碎晶</span><strong>+${earned}</strong></div><div><span class="subtle">接回彈核</span><strong>${state.catches}</strong></div></div>${win?(state.chapter===2?`<div class="chapter-result"><img src="${renderer.portrait('queen')}" alt="霜骸女王"><strong>王庭封印已解除</strong></div>`:'<div class="boss-result" role="img" aria-label="熔鐘守衛的插畫"></div>'):''}<p class="subtle">擊破頭目：${state.bossesDefeated.length} / ${c.bosses} · 已探索事件：${state.eventHistory.length}</p><h3>你的主要傷害來源</h3>${top.map(([id,n])=>`<div class="recipe"><span>${RF.TYPES[id]?.name||'脈衝'}</span><strong>${Math.round(n).toLocaleString()}</strong></div>`).join('')}<div class="footer">${win&&state.chapter===1?'<button id="next-chapter" class="primary">前往第二章 ↗</button>':''}<button id="again" class="${win&&state.chapter===1?'':'primary'}">${state.chapter===2?'再戰霜骸王庭':'再次進入裂隙'}</button>${RF.unlocked(meta,2)?'<button id="trial">五王試煉</button>':''}<button id="choose-next-character">更換角色再戰</button><button id="base">返回基地</button><button id="home">標題畫面</button></div><div class="notice">${win&&state.chapter===1?'第一章配裝已保存；稍後可從標題「承接第一章配裝」繼續。<br>':''}傷害統計使用實際扣除的生命，不把溢出傷害算進去。脈衝不會遞迴生成額外彈核。</div>`);on('trial',()=>trialBrief(true));on('next-chapter',()=>chapterBrief(true));on('again',()=>start(false,state.chapter,state.character));on('choose-next-character',()=>chooseCharacter(true));on('base',()=>{state=null;$('hud').style.display='none';$('dock').style.display='none';showBase();});on('home',home);}
 function phaseView(){if(!state)return;if(state.phase==='draft'||state.phase==='shop'){$('boss-reveal').classList.remove('on');persist();offerView();}if(state.phase==='event'){persist();encounterView();}if(state.phase==='win'||state.phase==='lose'){settleRun();const ended=state;clearTimeout(resultTimer);resultTimer=setTimeout(()=>{if(state===ended)results();},850);}previousPhase=state.phase;}
 function updateHud(){if(!state)return;
  const chapterId=String(state.chapter);
  if(document.body.dataset.chapter!==chapterId)document.body.dataset.chapter=chapterId;
  const c=RF.chapter(state);$('hp').textContent=Math.ceil(state.hp)+' / '+state.maxHp;$('hpbar').style.width=100*state.hp/state.maxHp+'%';$('xpbar').style.width=(state.trial?state.charge:Math.min(100,100*state.xp/state.xpNeed))+'%';$('wave').textContent=state.trial?'試煉 '+state.wave+' / 5':state.encounter?RF.BOSSES[state.encounter].name:state.wave===c.waves+1?'頭目戰':(state.chapter===2?'王庭 ':'敵襲 ')+state.wave+' / '+c.waves;$('wavebar').style.width=(state.trial?100*state.wave/5:state.encounter||state.wave===c.waves+1?100:Math.min(100,state.waveTime/c.duration*100))+'%';$('level').textContent='LV '+state.level;$('coins').textContent=state.trial?state.bossesDefeated.length*25:state.coins;$('clock').textContent=Math.floor(state.time/60)+':'+String(Math.floor(state.time%60)).padStart(2,'0');
 const deckKey=state.loadout.map(i=>i.id+i.level).join('|');if(deckKey!==lastDeck){lastDeck=deckKey;$('deck').innerHTML=state.loadout.map(i=>`<div class="core" style="--core:${RF.TYPES[i.id].color}"><span class="gem" style="color:${RF.TYPES[i.id].color}"><img src="${renderer.icon(i.id)}" alt=""></span><span><span class="name">${RF.TYPES[i.id].name}</span><br><span class="lv">${'◆'.repeat(i.level)}${'◇'.repeat(3-i.level)}</span></span></div>`).join('');}$('auto').textContent=state.auto?'自動瞄準':'手動瞄準';$('sound').textContent=muted?'音效 關':'音效 開';const role=RF.character(state);$('pulse').innerHTML=`<span>${role.pulseName}</span><small>${state.charge>=100?'Q · 就緒':Math.floor(state.charge)+'%'}</small>`;$('pulse').title=role.pulseDesc;$('pulse').setAttribute('aria-label',role.pulseName+' · '+(state.charge>=100?'已就緒':Math.floor(state.charge)+'%'));$('dock').dataset.character=role.id;$('pulse').disabled=state.charge<100;$('pulse').classList.toggle('ready',state.charge>=100);$('dash').textContent=state.dashCd>0?'閃避 '+state.dashCd.toFixed(1):'閃避';$('dash').disabled=state.dashCd>0;$('dash').style.setProperty('--cooldown',Math.max(0,state.dashCd/3.5*100)+'%');$('pulse').style.setProperty('--charge',state.charge+'%');$('evolve').classList.toggle('ready',RF.ready(state).length>0);}
 on('pause',pause);on('auto',()=>{if(state){state.auto=!state.auto;updateHud();}});on('sound',()=>{muted=!muted;write('muted',muted);if(!muted)sound('upgrade');updateHud();});on('evolve',()=>{if(state?.phase==='play')codex(true);});on('pulse',()=>{if(state&&layer.hidden)RF.pulse(state);});on('dash',()=>{if(state&&layer.hidden)RF.dash(state,dir);});
 addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code))e.preventDefault();if(e.repeat)return;if(e.code==='Escape'){if(layer.hidden)pause();else if(state?.phase==='play')close();return;}if(!layer.hidden)return;keys.add(e.code);if(e.code==='Space')RF.dash(state,dir);if(e.code==='KeyQ')RF.pulse(state);if(e.code==='KeyE')codex(true);});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{clearInput();if(state?.phase==='play'&&layer.hidden)pause();});
 addEventListener('rift-art-ready',()=>{drawDirty=true;});
 addEventListener('rift-assets-progress',()=>{const box=$('asset-status');if(box&&!state){box.innerHTML=assetNotice();bindAssetRetry();}});
 addEventListener('rift-assets-ready',refreshHomeAssets);
 addEventListener('resize',()=>{drawDirty=true;const next=innerHeight>innerWidth;if(next!==portrait)clearInput();if(next!==portrait&&state?.phase==='play'&&layer.hidden){pause();toast('畫面已轉向，準備好後繼續戰鬥。');}portrait=next;});
 window.visualViewport?.addEventListener('resize',()=>{drawDirty=true;renderer.resize();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){persist();if(state?.phase==='play'&&layer.hidden)pause();acc=0;}});addEventListener('pagehide',persist);
 // Keep modal keyboard navigation inside its dialog.
 layer.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const items=[...layer.querySelectorAll('button:not(:disabled),a[href]')];if(!items.length)return;const first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){last.focus();e.preventDefault();}else if(!e.shiftKey&&document.activeElement===last){first.focus();e.preventDefault();}});
 function frame(now){const dt=Math.min(.08,(now-last)/1000);last=now;
  if(state&&layer.hidden&&state.phase==='play'&&!qaFrozen){acc+=dt;const move=controls.move(dt)+(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);if(move)dir=Math.sign(move);let count=0;while(acc>=1/120&&count++<10){RF.step(state,1/120,{move:RF.clamp(move,-1,1)});acc-=1/120;if(state.phase!=='play'){acc=0;break;}}}
  else acc=0;
  if(state){if(state.phase!==previousPhase)phaseView();for(const e of state.events){if(layer.hidden)sound(e);if(e==='ascend'&&!state.trial)toast('Lv.'+state.level+' · '+formTitle()+' 覺醒');if(e==='wave'&&!state.trial&&state.wave<=RF.chapter(state).waves)toast(RF.chapter(state).name+' · 第 '+state.wave+' 波');if(e==='boss'&&state.encounter)bossReveal();if(e==='boss-clear'&&!state.trial)toast('頭目已擊破 · 回復 18 生命，脈衝充能 +25%');if(e==='hurt'&&navigator.vibrate)navigator.vibrate(35);if(e==='pulse'&&navigator.vibrate)navigator.vibrate(15);}state.events=[];if(layer.hidden&&now-lastHud>110){updateHud();lastHud=now;}if(now-lastSave>10000){persist();lastSave=now;}}
  if(!document.hidden&&(layer.hidden||drawDirty)){renderer.draw(state,now/1000);drawDirty=false;}requestAnimationFrame(frame);
 }
 if(new URLSearchParams(location.search).get('qa')==='1')window.__RIFT={RF,renderer,freeze(value=true){qaFrozen=value;},get state(){return state;},get meta(){return meta;},get audioState(){return audio?.state||'uninitialized';},start,close,persist,results,home,phaseView};
 const layoutObserver=new ResizeObserver(()=>{renderer.resize();drawDirty=true;});layoutObserver.observe($('hud'));layoutObserver.observe($('dock'));
 home();renderer.ready.then(refreshHomeAssets);requestAnimationFrame(frame);window.RiftBoot?.ready();
})();
