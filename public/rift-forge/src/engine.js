/* Rift Forge: independent, deterministic combat rules. No third-party game code. */
const RF = (() => {
  const W=960,H=600,LEFT=112,RIGHT=848,TOP=82,FLOOR=486,HAZARD_PADDING=12;
  const TYPES={
    ember:{name:'燼火核',color:'#ff9b64',icon:'焰',power:12,desc:'命中附加灼燒，持續 3 秒。'},
    frost:{name:'霜晶核',color:'#8be3ef',icon:'霜',power:10,desc:'命中減速 45%，持續 2 秒。'},
    spark:{name:'電弧核',color:'#ead384',icon:'雷',power:10,desc:'電弧跳向附近 2 個敵人。'},
    thorn:{name:'毒棘核',color:'#9dd99a',icon:'棘',power:11,desc:'施加持續 4 秒的毒素。'},
    leech:{name:'血珀核',color:'#f394ba',icon:'血',power:13,desc:'每次直接命中回復 0.35 生命。'},
    echo:{name:'裂響核',color:'#bda7ee',icon:'裂',power:9,desc:'首次命中生成 2 顆弱化子彈核。'},
    steam:{name:'熔霜星爆',color:'#ffd9b1',icon:'爆',power:26,desc:'命中產生範圍爆發，同時灼燒與減速。'},
    tempest:{name:'雷枝共振',color:'#b4f3e6',icon:'嵐',power:23,desc:'四目標電弧，首次命中分裂。'},
    plague:{name:'血棘花冠',color:'#e5a6b6',icon:'冠',power:25,desc:'劇毒蔓延周圍敵人，命中回復生命。'}
  };
  const RECIPES=[{a:'ember',b:'frost',out:'steam'},{a:'spark',b:'echo',out:'tempest'},{a:'thorn',b:'leech',out:'plague'}];
  const PASSIVES={
    power:{name:'重鑄棱鏡',desc:'直接傷害 +22%；發射間隔 +7%。'},
    haste:{name:'急速齒輪',desc:'發射間隔 −15%；直接傷害 −5%。'},
    bank:{name:'折射刻印',desc:'每次牆面反彈 +18% 傷害，最多計 3 次。'},
    ward:{name:'生命鍍層',desc:'生命上限 +18，立刻回復 18。'},
    catch:{name:'回收磁環',desc:'接球範圍 +18；回收獲得更多脈衝能量。'}
  };
  const BOSSES={
    maw:{name:'熔獄巨顎',english:'CINDERMAW',subtitle:'看準熔裂預告，閃過重擊',sprite:'maw',color:'#ff9b64',hp:680,r:48,wave:3},
    oracle:{name:'裂星司祭',english:'THE RIFT ORACLE',subtitle:'穿過星隕間隙，優先清除召喚物',sprite:'oracle',color:'#bca8ff',hp:1250,r:43,wave:6},
    bell:{name:'熔鐘守衛',english:'THE BELL GUARDIAN',subtitle:'封鎖線最後的試煉',sprite:'boss',color:'#f0bf81',hp:2000,r:54,wave:9},
    reaper:{name:'凜獄斬刑者',english:'THE RIME EXECUTIONER',subtitle:'避開雙重斬線，閃避可解除寒霜緩速',sprite:'reaper',color:'#93ddeb',hp:2300,r:50,wave:3},
    queen:{name:'霜骸女王',english:'THE FROSTBONE QUEEN',subtitle:'尋找暴風雪空隙，優先清除召喚獵犬',sprite:'queen',color:'#b5b5ff',hp:3900,r:48,wave:7}
  };
  const CHAPTERS={
    1:{name:'沉沒鑄造所',english:'THE SUNKEN FOUNDRY',waves:8,duration:24,final:'bell',mid:{3:'maw',6:'oracle'},shops:[4,7],events:[3,6,8],mobs:['guard','runner','seer'],bosses:3},
    2:{name:'霜骸王庭',english:'THE FROSTBONE COURT',waves:6,duration:28,final:'queen',mid:{3:'reaper'},shops:[4],events:[2,5,6],mobs:['iceguard','icehound','icewitch'],bosses:2}
  };
  const TRIAL_BOSSES=['maw','oracle','bell','reaper','queen'];
  const CHARACTERS={
    forge:{id:'forge',name:'鍊金行者',english:'FORGE WALKER',color:'#f0bf81',subtitle:'火霜均衡・爆發驅散',desc:'火與冰交替削弱敵陣，以熔脈爆發清出空間。',pulseName:'熔脈爆發',pulseDesc:'清除敵彈、擊退敵人 70；造成 25 傷害（Boss 65），減速 45% 持續 2 秒。',passiveName:'熔爐本源',passiveDesc:'接球回復 1 能量，刻印加成另計。',unlockDesc:'初始角色',loadout:['ember','frost'],chapter2Loadout:['ember','frost','spark'],catchBonus:0,pulseDamage:25,pulseBossDamage:65,pulseSlow:2,pulsePoison:0,pulsePoisonDuration:0},
    warden:{id:'warden',name:'霜衛',english:'RIME WARDEN',color:'#8be3ef',subtitle:'霜毒控制・回收循環',desc:'以冰霜延緩進軍、毒刺持續削血；接球更快重啟霜環。',pulseName:'霜環',pulseDesc:'清除敵彈、擊退敵人 70；造成 18 傷害（Boss 40），減速 45% 持續 4 秒，施加每秒 8 毒傷持續 4 秒。',passiveName:'寒潮回流',passiveDesc:'每次接球額外回復 1 能量，刻印加成另計。',unlockDesc:'擊破第一章最終 Boss「'+BOSSES.bell.name+'」',loadout:['frost','thorn'],chapter2Loadout:['frost','thorn','leech'],catchBonus:1,pulseDamage:18,pulseBossDamage:40,pulseSlow:4,pulsePoison:8,pulsePoisonDuration:4},
    storm:{
      id:'storm',name:'雷弦遊俠',english:'STORM RANGER',color:'#e3d77d',subtitle:'反彈蓄雷・連鎖分裂',
      desc:'沿牆折射電弧與裂響，讓每次反彈成為下一輪雷擊的引線。',
      pulseName:'雷弦齊射',pulseDesc:'清除敵彈、擊退敵人 45；雷擊造成 32 傷害（Boss 90），減速 45% 持續 1 秒。',
      passiveName:'折弦蓄雷',passiveDesc:'反彈後直接命中傷害 +25%；每顆主彈首次反彈命中回復 2 能量，分裂子彈不回能。',
      unlockDesc:'初始角色',loadout:['spark','echo'],chapter2Loadout:['spark','echo','frost'],catchBonus:0,
      bankDamageBonus:.25,bankCharge:2,pulseDamage:32,pulseBossDamage:90,pulseKnockback:45,pulseSlow:1,pulsePoison:0,pulsePoisonDuration:0
    },
    briar:{
      id:'briar',name:'緋棘醫師',english:'BRIAR PHYSICIAN',color:'#ed97b0',subtitle:'荊毒續戰・鮮血療癒',
      desc:'先以毒棘感染，再用血珀追擊；持續命中中毒敵人可延長續戰。',
      pulseName:'荊血再生',pulseDesc:'清除敵彈、擊退敵人 35；造成 10 傷害（Boss 25），施加每秒 12 毒傷持續 5 秒，回復 18 生命。',
      passiveName:'毒血循環',passiveDesc:'直接命中已中毒敵人，額外回復 0.6 生命與 1 能量；每 0.3 秒最多觸發一次。',
      unlockDesc:'擊破第一章最終 Boss「'+BOSSES.bell.name+'」',loadout:['thorn','leech'],chapter2Loadout:['thorn','leech','frost'],catchBonus:0,
      poisonHeal:.6,poisonCharge:1,traitCooldown:.3,pulseDamage:10,pulseBossDamage:25,pulseKnockback:35,pulseSlow:0,pulsePoison:12,pulsePoisonDuration:5,pulseHeal:18
    }
  };
  const character=sOrId=>{const id=typeof sOrId==='string'?sOrId:sOrId?.character;return Object.hasOwn(CHARACTERS,id)?CHARACTERS[id]:CHARACTERS.forge;};
  const chapter=s=>CHAPTERS[s.chapter||1]||CHAPTERS[1];
  const ENCOUNTERS={
    spring:{name:'月泉餘燼',tag:'REST / 休整',desc:'鑄造所深處，一池仍未冷卻的月泉映出你的輪廓。',color:'#8be3ef',choices:[{id:'heal',title:'飲下月泉',desc:'立即回復 32 生命。'},{id:'ward',title:'淬鍊護甲',desc:'本局生命上限 +12，並回復 12 生命。'}]},
    cache:{name:'封存的行囊',tag:'DISCOVERY / 遺藏',desc:'前一位鍊金師留下的行囊裡，碎晶與配方都還完好。',color:'#ead384',choices:[{id:'coins',title:'帶走碎晶',desc:'獲得 24 碎晶，可用於補給或帶回基地。'},{id:'reroll',title:'抄錄配方',desc:'本局重抽次數 +2。'}]},
    altar:{name:'猩紅契壇',tag:'SACRIFICE / 獻祭',desc:'石壇索取鮮血，也承諾更熾烈的力量。代價由你決定。',color:'#f394ba',choices:[{id:'power',title:'以血重鑄',desc:'失去 18 生命；本局直接傷害 +18%。生命須高於 18。'},{id:'heal',title:'熄滅祭火',desc:'拒絕契約，回復 12 生命。'}]},
    rift:{name:'失控的共鳴',tag:'ANOMALY / 裂隙',desc:'裂隙正在放大所有攻擊。你可以承受風險，也可以把它封住。',color:'#bda7ee',choices:[{id:'pact',title:'接受共鳴',desc:'本波及其頭目戰：直接傷害 +35%，受到的傷害 +25%。'},{id:'seal',title:'封住裂隙',desc:'安全回收能量，脈衝充能 +35%。'}]},
    merchant:{name:'迷途的鑄匠',tag:'TRADE / 交易',desc:'一位鑄匠願意替你的彈核刻上折射紋路。',color:'#9dd99a',choices:[{id:'bank',title:'購買折射刻印',desc:'花費 18 碎晶；折射刻印 +1（上限 4）。'},{id:'coins',title:'交換沿途見聞',desc:'獲得 8 碎晶，不需支付費用。'}]}
  };
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const HERO_FORMS=[
    {min:1,tier:1,name:'裂隙行者',sprite:'hero',color:'#d9b580',size:89,desc:'輕裝與赤紅短披風'},
    {min:5,tier:2,name:'重鑄先鋒',sprite:'hero-veteran',color:'#f0bd73',size:94,desc:'重鑄肩甲、金邊披風與強化拳砲'},
    {min:10,tier:3,name:'覺醒鑄師',sprite:'hero-ascendant',color:'#91e9ee',size:98,desc:'覺醒重甲、冠盔與發光符文'},
    {min:12,tier:4,name:'熔爐化身',sprite:'hero-ascendant',color:'#ffe4a2',size:100,desc:'完整符文環、能量紋章與武器光冕'}
  ];
  const safeLevel=n=>Number.isFinite(n)?clamp(Math.floor(n),1,999):1;
  const basePower=(id,rank=1)=>TYPES[id].power*(1+(clamp(safeLevel(rank),1,3)-1)*.6);
  const burnDamage=rank=>4+rank*3,poisonDamage=rank=>4+rank*4;
  function elementDesc(id,rank){
    const burn='灼燒 '+burnDamage(rank)+'/秒，持續 3 秒',poison='中毒 '+poisonDamage(rank)+'/秒，持續 4 秒';
    return {
      ember:burn+'。',frost:'減速 45%，持續 2 秒。',spark:'連鎖至最多 2 名附近敵人，各造成 55% 命中傷害。',thorn:poison+'。',
      leech:'每次直接命中回復 0.35 生命。',echo:'首次命中分裂 2 顆子彈，各繼承 42% 發射傷害。',
      steam:burn+'、減速 45% 2 秒；範圍爆炸造成 65% 命中傷害，附加灼燒 9/秒 3 秒與減速 1.5 秒。',
      tempest:'連鎖至最多 4 名附近敵人，各造成 55% 命中傷害；首次命中分裂 2 顆 42% 發射傷害子彈。',
      plague:poison+'；周圍敵人中毒 14/秒 4 秒；直接命中回復 1.1 生命。'
    }[id];
  }
  function offerDesc(id,rank,previous){
    const display=n=>Number(n.toFixed(2));
    return '基礎直接傷害 '+(previous?display(basePower(id,previous))+' → ':'')+display(basePower(id,rank))+'（不含刻印、鍛造或事件加成）。'+elementDesc(id,rank);
  }
  const heroForm=level=>HERO_FORMS.filter(f=>safeLevel(level)>=f.min).at(-1);
  function spellArt(id,rank=1,heroLevel=1){
    rank=clamp(safeLevel(rank),1,3);const evolved=RECIPES.some(r=>r.out===id);
    return {rank,grade:rank+(evolved?1:0),scale:Math.min(1.95,(.9+(rank-1)*.23+(evolved?.52:0))*(1+Math.min(19,safeLevel(heroLevel)-1)*.01)),heroTier:heroForm(heroLevel).tier};
  }
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function rand(s){s.rng=(Math.imul(1664525,s.rng)+1013904223)>>>0;return s.rng/4294967296;}
  function shuffle(s,a){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(rand(s)*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  function metaSafe(m={}){
    m=m&&typeof m==='object'?m:{};const num=(x,max)=>Number.isFinite(x)?clamp(Math.floor(x),0,max):0;
    const seconds=x=>Number.isFinite(x)&&x>0?x:0;
    const result={v:1,credits:num(m.credits,1e7),forge:num(m.forge,5),ward:num(m.ward,5),archive:num(m.archive,3),runs:num(m.runs,1e6),wins:num(m.wins,1e6),best:num(m.best,1e7),chapter2Wins:num(m.chapter2Wins,1e6),unlockedCharacters:['forge','storm'],trialWins:num(m.trialWins,1e6),trialBest:seconds(m.trialBest),trialCleared:num(m.trialCleared,5),trialTimes:{}};
    // Older versions recorded victories, never inferred them from a wave or kill count.
    for(const id of ['warden','briar'])if(result.wins>0||result.chapter2Wins>0||Array.isArray(m.unlockedCharacters)&&m.unlockedCharacters.includes(id))result.unlockedCharacters.push(id);
    if(m.trialTimes&&typeof m.trialTimes==='object'&&!Array.isArray(m.trialTimes)){
      for(const id of Object.keys(CHARACTERS)){const time=seconds(m.trialTimes[id]);if(time)result.trialTimes[id]=time;}
    }
    return result;
  }
  function characterUnlocked(meta,id){return Object.hasOwn(CHARACTERS,id)&&metaSafe(meta).unlockedCharacters.includes(id);}
  function unlocked(meta,id){const m=metaSafe(meta);return id===1||id===2&&(m.wins>0||m.chapter2Wins>0);}
  function create(meta={},seed=Date.now(),chapterId=1,characterId='forge'){
    meta=metaSafe(meta);
    const hero=character(characterUnlocked(meta,characterId)?characterId:'forge');
    const s={v:1,character:hero.id,chapter:1,chill:0,rng:seed>>>0,phase:'play',time:0,wave:1,waveTime:0,nextSpawn:0.4,spawned:0,bossSpawned:false,
      hp:100+meta.ward*12,maxHp:100+meta.ward*12,x:480,aimX:480,aimY:140,auto:true,invuln:0,dashCd:0,traitCd:0,charge:40,
      level:1,xp:0,xpNeed:9,coins:0,kills:0,catches:0,rerolls:2+meta.archive,loadout:hero.loadout.map(id=>({id,level:1})),
      passives:{power:0,haste:0,bank:0,ward:0,catch:0},forge:meta.forge,shotCd:0,shotIndex:0,fireAnim:0,lastCore:hero.loadout[0],moveDir:0,aimAngle:-Math.PI/2,
      enemies:[],balls:[],bullets:[],fx:[],ghosts:[],texts:[],events:[],offers:[],uid:0,damage:{},peakBalls:0,peakEnemies:0,paid:false,telegraph:0,lane:0,
      encounter:null,bossesDefeated:[],hazards:[],eventOrder:[],eventIndex:0,encounterEvent:null,eventHistory:[],alterations:{power:1},pact:null};
    if(chapterId===2&&unlocked(meta,2)){
      s.chapter=2;s.level=10;for(let i=1;i<10;i++)s.xpNeed=Math.round(s.xpNeed*1.18+2);
      s.maxHp+=30;s.hp=s.maxHp;s.charge=100;s.rerolls+=2;s.passives.power=1;s.passives.haste=1;
      s.loadout=hero.chapter2Loadout.map(id=>({id,level:2}));
    }
    for(const x of [350,480,610])spawn(s,chapter(s).mobs[0],x,x===480?116:134);s.eventOrder=shuffle(s,Object.keys(ENCOUNTERS));return s;
  }
  function createTrial(meta={},seed=Date.now(),characterId='forge'){
    if(!unlocked(meta,2))return null;
    const s=create(meta,seed,2,characterId);
    Object.assign(s,{trial:true,trialReward:false,chapter:1,wave:1,enemies:[],balls:[],bullets:[],fx:[],ghosts:[],texts:[],events:[],offers:[]});
    beginBoss(s,TRIAL_BOSSES[0]);
    return s;
  }
  function nextChapter(s){
    if(s.trial||s.phase!=='win'||s.chapter!==1||!s.paid||!s.bossesDefeated.includes('bell'))return false;
    Object.assign(s,{chapter:2,phase:'play',wave:1,waveTime:0,time:0,nextSpawn:1.4,bossSpawned:false,encounter:null,bossesDefeated:[],hazards:[],enemies:[],balls:[],bullets:[],fx:[],ghosts:[],texts:[],events:[],offers:[],eventIndex:0,encounterEvent:null,eventHistory:[],pact:null,chill:0,telegraph:0,coins:0,kills:0,catches:0,damage:{},peakBalls:0,peakEnemies:0,paid:false,earned:undefined,shotCd:.5,fireAnim:0,dashCd:0,invuln:1,x:480});
    s.hp=s.maxHp;s.charge=100;s.rerolls++;s.eventOrder=shuffle(s,Object.keys(ENCOUNTERS));
    for(const x of [350,480,610])spawn(s,'iceguard',x,134);event(s,'chapter');return true;
  }
  function spawn(s,kind,x,y,bossId='bell'){if(s.enemies.length>=70)return;
    const stats={guard:[26,29,8],runner:[19,19,16],seer:[23,23,7],iceguard:[28,85,8],icehound:[21,62,14],icewitch:[24,76,6],boss:[54,2000,0]}[kind];
    if(!stats||kind==='boss'&&!BOSSES[bossId])return;const boss=kind==='boss'&&BOSSES[bossId];
    // Keep the full crown/shoulders below the arena edge and boss health bar.
    if(boss)y=Math.max(232,y);
    const hp=boss?boss.hp:stats[1]*(1+(s.wave-1)*(s.chapter===2?.16:.25));
    s.enemies.push({id:++s.uid,kind,...(boss?{bossId,attack:0,summon:8}:{}),...(kind==='iceguard'?{guard:3}:{}),...(kind==='icehound'?{pounce:3.4,windup:0,rush:0,targetX:x}:{}),x,y,r:boss?boss.r:stats[0],hp,maxHp:hp,speed:stats[2],slow:0,burn:0,poison:0,burnD:0,poisonD:0,burnOwner:'ember',poisonOwner:'thorn',flash:0,cast:0,age:0,shot:boss?2.2:2+rand(s)*2,seed:rand(s)*6.28,dead:false});
  }
  function fx(s,type,x,y,color,size=1,x2=0,y2=0,core='',level=1,heroLevel=s.level){if(s.fx.length>=210)return;const life=['ascend','levelup'].includes(type)?1.1:type==='pulse'?.75:type==='death'?.6:type==='muzzle'?.18:type==='wall'?.28:['nova','bloom','siphon'].includes(type)?.65:type==='impact'?.48:.4;s.fx.push({type,x,y,color,size,x2,y2,core,level,heroLevel,character:character(s).id,life,max:life});}
  function event(s,type){if(s.events.length<12)s.events.push(type);}
  function hit(s,e,d,owner,secondary=false){if(s.phase!=='play'||e.dead||d<=0)return;
    const actual=Math.min(e.hp,d);e.hp-=actual;e.flash=Math.max(e.flash,!secondary?.12:actual>2?.07:0);s.damage[owner]=(s.damage[owner]||0)+actual;
    if(!secondary&&s.texts.length<32)s.texts.push({x:e.x+(rand(s)-0.5)*15,y:e.y-15,text:Math.round(d),life:0.65,color:TYPES[owner]?.color||'#fff'});
    if(e.hp<=0){e.dead=true;if(s.ghosts.length>=28)s.ghosts.shift();s.ghosts.push({kind:e.kind,bossId:e.bossId,x:e.x,y:e.y,r:e.r,life:.55,max:.55,seed:e.seed});s.kills++;if(!s.trial)s.xp+=e.kind==='boss'?(s.chapter===2?65:30):(s.chapter===2?6:3);s.coins+=e.kind==='boss'?35:2;s.charge=clamp(s.charge+3,0,100);fx(s,'death',e.x,e.y,TYPES[owner]?.color||'#edc889',e.r/12);event(s,'kill');if(e.kind==='boss')defeatBoss(s,e.bossId||'bell');}
  }
  function beginBoss(s,id){if(!BOSSES[id]||s.encounter||s.trial&&(s.phase!=='play'||id!==TRIAL_BOSSES[s.wave-1]))return false;s.encounter=id;s.bossSpawned=true;s.enemies=[];s.balls=[];s.bullets=[];s.hazards=[];s.telegraph=0;spawn(s,'boss',480,155,id);event(s,'boss');return true;}
  function advanceWave(s){s.wave++;s.waveTime=0;s.nextSpawn=1.6;s.pact=null;event(s,'wave');
    const c=chapter(s);if(s.wave===c.waves+1){beginBoss(s,c.final);return;}
    if(c.shops.includes(s.wave)){s.phase='shop';makeOffers(s);}
    else if(c.events.includes(s.wave))openEncounter(s);
  }
  function defeatTrialBoss(s,id){
    if(id!==TRIAL_BOSSES[s.wave-1]||s.bossesDefeated.length!==s.wave-1)return;
    s.bossesDefeated.push(id);
    Object.assign(s,{encounter:null,enemies:[],balls:[],bullets:[],hazards:[],telegraph:0,chill:0,traitCd:0,shotCd:.5,fireAnim:0,invuln:1});
    if(s.wave===TRIAL_BOSSES.length){
      s.phase='win';s.trialReward=false;s.offers=[];event(s,'win');
      return;
    }
    s.hp=Math.min(s.maxHp,s.hp+20);
    s.charge=clamp(s.charge+25,0,100);
    s.level++;
    s.xp=0;
    s.xpNeed=Math.round(s.xpNeed*1.18+2);
    s.phase='draft';
    s.trialReward=true;
    makeOffers(s);
    event(s,'boss-clear');event(s,'draft');
  }
  function defeatBoss(s,id){
    if(s.phase!=='play')return;
    if(s.trial){defeatTrialBoss(s,id);return;}
    if(!s.bossesDefeated.includes(id))s.bossesDefeated.push(id);s.encounter=null;s.bullets=[];s.hazards=[];s.telegraph=0;
    if(id===chapter(s).final){s.phase='win';s.offers=[];event(s,'win');return;}
    s.enemies=[];s.balls=[];s.hp=Math.min(s.maxHp,s.hp+18);s.charge=clamp(s.charge+25,0,100);advanceWave(s);event(s,'boss-clear');
  }
  function openEncounter(s){if(s.trial||s.phase!=='play'||s.encounter)return false;const id=s.eventOrder[s.eventIndex];if(!ENCOUNTERS[id])return false;s.eventIndex++;s.encounterEvent=id;s.phase='event';s.offers=[];event(s,'encounter');return true;}
  function eventChoices(s){const data=ENCOUNTERS[s.encounterEvent];if(!data)return [];return data.choices.map(c=>({...c,disabled:(c.id==='power'&&s.hp<=18)||(c.id==='bank'&&(s.coins<18||s.passives.bank>=4))})).concat({id:'leave',title:'繼續前進',desc:'不接受任何效果。',disabled:false});}
  function chooseEncounter(s,id){if(s.phase!=='event'||!eventChoices(s).some(c=>c.id===id&&!c.disabled))return false;const encounter=s.encounterEvent;
    if(id!=='leave'){
      if(encounter==='spring'){if(id==='ward')s.maxHp+=12;s.hp=Math.min(s.maxHp,s.hp+(id==='ward'?12:32));}
      if(encounter==='cache'){if(id==='coins')s.coins+=24;else s.rerolls+=2;}
      if(encounter==='altar'){if(id==='power'){s.hp-=18;s.alterations.power+=.18;}else s.hp=Math.min(s.maxHp,s.hp+12);}
      if(encounter==='rift'){if(id==='pact')s.pact={wave:s.wave,damage:1.35,incoming:1.25};else s.charge=clamp(s.charge+35,0,100);}
      if(encounter==='merchant'){if(id==='bank'){s.coins-=18;s.passives.bank++;}else s.coins+=8;}
    }
    s.eventHistory.push({id:encounter,choice:id,wave:s.wave});s.encounterEvent=null;s.phase='play';event(s,'upgrade');return true;
  }
  function hazard(s,x,width,kind,delay=1.25,damage=kind==='star'?17:20){if(s.hazards.length>=12)return;s.hazards.push({x:clamp(x,LEFT+width/2,RIGHT-width/2),width,kind,life:delay,max:delay,damage});}
  function enemyBall(s,e,angle,speed,kind){if(s.bullets.length<90)s.bullets.push({x:e.x,y:e.y+15,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,r:6,life:8,kind});}
  function bossAttack(s,e){const id=e.bossId||'bell',rage=e.hp<e.maxHp*.5;e.attack=(e.attack||0)+1;e.cast=.35;
    if(id==='maw'){const n=rage?7:5;for(let i=0;i<n;i++)enemyBall(s,e,Math.PI*.22+i/(n-1)*Math.PI*.56,rage?154:128,'maw');hazard(s,s.x,rage?108:86,'fissure',1.3);e.shot=rage?2.5:3.2;}
    else if(id==='oracle'){const aim=Math.atan2(520-e.y,s.x-e.x);for(let i=-2;i<=2;i++)enemyBall(s,e,aim+i*.16,rage?176:148,'oracle');const target=clamp(s.x,LEFT+55,RIGHT-55);hazard(s,target,78,'star',1.45);if(rage)hazard(s,target<480?target+155:target-155,78,'star',1.45);e.shot=rage?2.3:3.1;}
    else if(id==='reaper'){
      const target=clamp(s.x,LEFT+65,RIGHT-65);hazard(s,target,94,'ice',1.4,24);
      hazard(s,target<480?target+160:target-160,94,'ice',1.7,24);
      const n=rage?7:5;for(let i=0;i<n;i++)enemyBall(s,e,Math.PI*.22+i/(n-1)*Math.PI*.56,rage?166:138,'ice');e.shot=rage?2.7:3.5;
    }
    else if(id==='queen'){
      // Four lanes always leave at least one 184px corridor completely safe.
      const safe=(e.attack-1)%4;for(let i=0;i<4;i++)if(i!==safe)hazard(s,LEFT+92+i*184,rage?118:98,'blizzard',1.5+(i%2)*.2,22);
      const aim=Math.atan2(520-e.y,s.x-e.x);for(let i=-1;i<=1;i++)enemyBall(s,e,aim+i*.28,rage?178:148,'ice');e.shot=rage?3:3.8;
    }
    else{const n=rage?9:5;for(let i=0;i<n;i++)enemyBall(s,e,Math.PI*.18+i/(n-1)*Math.PI*.64,rage?150:132,'boss');if(rage||e.attack%2===0)hazard(s,s.x,rage?92:72,'bell',1.3);e.shot=rage?1.9:2.7;}
  }
  function applyPoison(e,damage,duration,owner,preserve=false){
    if(!preserve||e.poison<=0||e.poisonD<=damage){e.poisonD=damage;e.poisonOwner=owner;}
    e.poison=preserve?Math.max(e.poison,duration):duration;
  }
  function impact(s,b,e){
    if(s.phase!=='play'||e.dead)return;
    const id=b.type,lv=b.level,kind=TYPES[id],hero=character(s),poisoned=e.poison>0;
    let d=b.power*(1+s.passives.bank*.18*Math.min(3,b.banks));
    if(b.banks>0&&hero.bankDamageBonus)d*=1+hero.bankDamageBonus;
    if(e.kind==='iceguard'&&e.guard>0){if(b.banks>0){e.guard=0;fx(s,'shatter',e.x,e.y,'#a9edff',1.5);}else{e.guard--;d*=.45;if(e.guard===0)fx(s,'shatter',e.x,e.y,'#a9edff',1.5);}}
    if(d>0&&hero.bankCharge&&b.banks>0&&!b.generation&&!b.stormCharged){
      b.stormCharged=true;s.charge=clamp(s.charge+hero.bankCharge,0,100);
    }
    if(d>0&&hero.poisonHeal&&poisoned&&s.traitCd<=0){
      s.hp=Math.min(s.maxHp,s.hp+hero.poisonHeal);
      s.charge=clamp(s.charge+hero.poisonCharge,0,100);
      s.traitCd=hero.traitCooldown;
      fx(s,'siphon',e.x,e.y,hero.color,.6,s.x,518,'leech',lv,b.heroLevel||s.level);
    }
    hit(s,e,d,id);
    if(s.phase!=='play')return;
    fx(s,'impact',b.x,b.y,kind.color,1,b.vx,b.vy,id,lv,b.heroLevel||s.level);event(s,'hit');
    const fire=id==='ember'||id==='steam',cold=id==='frost'||id==='steam';
    if(fire){e.burn=3;e.burnD=burnDamage(lv);e.burnOwner=id;}if(cold)e.slow=Math.max(e.slow,2);
    if(id==='thorn'||id==='plague')applyPoison(e,poisonDamage(lv),4,id,hero.id==='briar');
    if(id==='leech'||id==='plague'){s.hp=Math.min(s.maxHp,s.hp+(id==='plague'?1.1:.35));fx(s,'siphon',e.x,e.y,kind.color,1,s.x,518,id,lv,b.heroLevel||s.level);}
    if(id==='spark'||id==='tempest'){
      let last=e;const seen=new Set([e.id]);for(let n=0;n<(id==='tempest'?4:2);n++){
        const near=s.enemies.filter(q=>!q.dead&&!seen.has(q.id)&&dist(q,last)<160).sort((a,c)=>dist(a,last)-dist(c,last))[0];
        if(!near)break;hit(s,near,d*.55,id,true);if(s.phase!=='play')return;fx(s,'arc',last.x,last.y,kind.color,1,near.x,near.y,id,lv,b.heroLevel||s.level);seen.add(near.id);last=near;
      }
    }
    if(id==='steam'||id==='plague'){
      fx(s,id==='steam'?'nova':'bloom',e.x,e.y,kind.color,id==='steam'?3:2.2,0,0,id,lv,b.heroLevel||s.level);
      for(const q of s.enemies)if(!q.dead&&q.id!==e.id&&dist(q,e)<(id==='steam'?86:68)){
        if(id==='steam'){hit(s,q,d*.65,id,true);if(s.phase!=='play')return;q.slow=Math.max(q.slow,1.5);q.burn=3;q.burnD=9;q.burnOwner=id;}
        else applyPoison(q,14,4,id,hero.id==='briar');
      }
    }
    if((id==='echo'||id==='tempest')&&b.generation===0&&!b.split){
      b.split=true;for(const a of [-.65,.65]){const angle=Math.atan2(b.vy,b.vx)+a;ball(s,id,lv,b.x,b.y,Math.cos(angle)*450,Math.sin(angle)*450,b.power*.42,1,b.heroLevel||s.level);}
    }
  }
  function ball(s,type,level,x,y,vx,vy,power,generation=0,heroLevel=s.level){if(s.balls.length>=140)return;s.balls.push({type,level,heroLevel,x,y,vx,vy,power,generation,r:generation?4:6,age:0,banks:0,last:-1,lock:0,split:false,dead:false});s.peakBalls=Math.max(s.peakBalls,s.balls.length);}
  function shoot(s){
    if(s.balls.length>=140)return;
    let tx=s.aimX,ty=Math.min(450,s.aimY);
    if(s.auto){const target=s.enemies.filter(e=>!e.dead).sort((a,b)=>(b.y*1.8-Math.abs(b.x-s.x))-(a.y*1.8-Math.abs(a.x-s.x)))[0];if(target){tx=target.x;ty=target.y;}else{tx=480+Math.sin(s.time)*180;ty=140;}}
    const muzzleX=s.x+14,muzzleY=493;let dx=tx-muzzleX,dy=Math.min(-55,ty-muzzleY);const len=Math.hypot(dx,dy);dx/=len;dy/=len;
    const item=s.loadout[s.shotIndex++%s.loadout.length],power=basePower(item.id,item.level)*(1+s.forge*.045)*(1+s.passives.power*.22)*Math.pow(.95,s.passives.haste)*s.alterations.power*(s.pact?.wave===s.wave?s.pact.damage:1);
    s.fireAnim=.14;s.lastCore=item.id;s.aimAngle=Math.atan2(dy,dx);ball(s,item.id,item.level,muzzleX,muzzleY,dx*470,dy*470,power);fx(s,'muzzle',muzzleX,muzzleY,TYPES[item.id].color,.7,dx,dy,item.id,item.level,s.level);
    s.shotCd=.27*Math.pow(.85,s.passives.haste)*Math.pow(1.07,s.passives.power);
  }
  function damagePlayer(s,d){if(s.phase!=='play'||s.invuln>0)return false;s.hp=Math.max(0,s.hp-d*(s.pact?.wave===s.wave?s.pact.incoming:1));s.invuln=.55;fx(s,'hurt',s.x,520,'#f37878',2);event(s,'hurt');if(s.hp<=0){s.phase='lose';s.offers=[];event(s,'lose');}return true;}
  function ready(s){return RECIPES.filter(r=>s.loadout.some(i=>i.id===r.a&&i.level===3)&&s.loadout.some(i=>i.id===r.b&&i.level===3));}
  function evolve(s,out){const r=ready(s).find(r=>r.out===out);if(!r)return false;s.loadout=s.loadout.filter(i=>i.id!==r.a&&i.id!==r.b);s.loadout.push({id:out,level:1});event(s,'evolve');fx(s,'ring',s.x,500,TYPES[out].color,5);return true;}
  function makeOffers(s){
    const balls=[];for(const [id,t] of Object.entries(TYPES)){const own=s.loadout.find(i=>i.id===id);if(own&&own.level<3)balls.push({kind:'ball',id,title:t.name+' '+(own.level+1)+' 階',desc:offerDesc(id,own.level+1,own.level),tag:'強化已有彈核'});else if(!own&&s.loadout.length<4&&!RECIPES.some(r=>r.out===id))balls.push({kind:'ball',id,title:t.name+' 1 階',desc:offerDesc(id,1),tag:'新彈核 · 佔用 1 格'});}
    const pool=balls.concat(Object.entries(PASSIVES).filter(([id])=>s.passives[id]<4).map(([id,p])=>({kind:'passive',id,title:p.name,desc:p.desc,tag:'刻印 · 含明確取捨'})));
    const own=shuffle(s,balls.filter(o=>s.loadout.some(i=>i.id===o.id)))[0];
    const picks=shuffle(s,pool.filter(o=>o!==own)).slice(0,own?2:3);if(own)picks.unshift(own);
    while(picks.length<3)picks.push({kind:'heal',id:'heal'+picks.length,title:'補給藥劑',desc:'回復 28 生命，滿血時改獲得 8 碎晶。',tag:'補給'});
    s.offers=picks;return picks;
  }
  function applyOffer(s,index){if(!['draft','shop'].includes(s.phase))return false;const o=s.offers[index];if(!o)return false;
    if(s.trial&&(s.phase!=='draft'||!s.trialReward))return false;
    if(s.phase==='shop'&&s.coins<10)return false;if(s.phase==='shop')s.coins-=10;
    if(o.kind==='ball'){const i=s.loadout.find(i=>i.id===o.id);if(i)i.level=Math.min(3,i.level+1);else if(s.loadout.length<4)s.loadout.push({id:o.id,level:1});else return false;}
    if(o.kind==='passive'){s.passives[o.id]++;if(o.id==='ward'){s.maxHp+=18;s.hp=Math.min(s.maxHp,s.hp+18);}}
    if(o.kind==='heal'){if(s.hp===s.maxHp)s.coins+=8;else s.hp=Math.min(s.maxHp,s.hp+28);}
    s.offers=[];s.phase='play';event(s,'upgrade');
    if(s.trialReward){
      s.trialReward=false;s.wave++;s.chapter=s.wave<=3?1:2;
      return beginBoss(s,TRIAL_BOSSES[s.wave-1]);
    }
    return true;
  }
  function reroll(s){if(!['draft','shop'].includes(s.phase)||s.rerolls<=0)return false;s.rerolls--;makeOffers(s);return true;}
  function pulse(s){
    if(s.phase!=='play'||s.charge<100)return false;const hero=character(s);s.charge=0;s.bullets=[];
    if(hero.pulseHeal)s.hp=Math.min(s.maxHp,s.hp+hero.pulseHeal);
    for(const e of s.enemies){
      if(e.dead)continue;
      if(hero.id==='storm')fx(s,'arc',s.x,493,hero.color,1,e.x,e.y,'spark',2,s.level);
      hit(s,e,e.kind==='boss'?hero.pulseBossDamage:hero.pulseDamage,'pulse',true);
      if(s.phase!=='play')break;
      e.y=Math.max(TOP+e.r,e.y-(hero.pulseKnockback??70));e.slow=Math.max(e.slow,hero.pulseSlow);
      if(hero.pulsePoison&&!e.dead)applyPoison(e,hero.pulsePoison,hero.pulsePoisonDuration,'pulse',true);
    }
    fx(s,'pulse',s.x,500,hero.id==='forge'?'#d6ecea':hero.color,12);event(s,'pulse');return true;
  }
  function dash(s,dir=1){if(s.phase!=='play'||s.dashCd>0)return false;const from=s.x;s.x=clamp(s.x+dir*125,LEFT+22,RIGHT-22);s.chill=0;fx(s,'dash',from,520,'#a3dfeb',1,s.x,520);s.invuln=.65;s.dashCd=3.5;fx(s,'ring',s.x,520,'#a3dfeb',2);event(s,'dash');return true;}
  function step(s,dt,input={}){
    if(s.phase!=='play')return;dt=clamp(dt,0,1/30);s.time+=dt;if(!s.encounter&&!s.trial)s.waveTime+=dt;s.shotCd-=dt;s.invuln=Math.max(0,s.invuln-dt);s.dashCd=Math.max(0,s.dashCd-dt);s.traitCd=Math.max(0,(s.traitCd||0)-dt);s.fireAnim=Math.max(0,(s.fireAnim||0)-dt);s.moveDir=input.move||0;for(const g of s.ghosts)g.life-=dt;s.ghosts=s.ghosts.filter(g=>g.life>0);
    s.chill=Math.max(0,(s.chill||0)-dt);s.x=clamp(s.x+(input.move||0)*330*(s.chill>0?.7:1)*dt,LEFT+22,RIGHT-22);
    if(Number.isFinite(input.x))s.x=clamp(input.x,LEFT+22,RIGHT-22);
    for(const f of s.fx)f.life-=dt;for(const t of s.texts){t.life-=dt;t.y-=28*dt;}s.fx=s.fx.filter(f=>f.life>0);s.texts=s.texts.filter(t=>t.life>0);
    if(s.shotCd<=0)shoot(s);
    const c=chapter(s);
    if(!s.trial&&s.wave<=c.waves&&!s.encounter){s.nextSpawn-=dt;if(s.nextSpawn<=0){const count=s.wave<3?2:3;for(let j=0;j<count;j++){const k=rand(s);spawn(s,c.mobs[k<(s.chapter===2?.46:.52)?0:k<(s.chapter===2?.76:.79)?1:2],LEFT+40+rand(s)*(RIGHT-LEFT-80),TOP+27);}s.nextSpawn=Math.max(1.7,(s.chapter===2?3.5:4)-s.wave*.2);}}
    if(!s.trial&&s.waveTime>=c.duration&&s.wave<=c.waves&&!s.encounter){const id=c.mid[s.wave];if(id&&!s.bossesDefeated.includes(id))beginBoss(s,id);else advanceWave(s);if(s.phase!=='play')return;}
    for(const e of s.enemies){if(e.dead)continue;e.age+=dt;e.flash=Math.max(0,e.flash-dt);e.cast=Math.max(0,(e.cast||0)-dt);e.slow=Math.max(0,e.slow-dt);
      if(e.burn>0){e.burn-=dt;hit(s,e,e.burnD*dt,e.burnOwner,true);if(s.phase!=='play')return;}if(e.poison>0){e.poison-=dt;hit(s,e,e.poisonD*dt,e.poisonOwner,true);if(s.phase!=='play')return;}if(e.dead)continue;
      let speed=e.speed;
      if(e.kind==='icehound'){
        if(e.windup>0){e.windup=Math.max(0,e.windup-dt);speed=0;if(e.windup===0){e.rush=1.15;e.cast=.3;}}
        else if(e.rush>0){e.rush=Math.max(0,e.rush-dt);speed*=3.3;e.x=clamp(e.x+clamp(e.targetX-e.x,-95,95)*dt,LEFT+e.r,RIGHT-e.r);}
        else{e.pounce-=dt;if(e.pounce<=0){e.pounce=4;e.windup=.65;e.targetX=s.x;speed=0;}}
      }
      e.y+=speed*(e.slow>0?.55:1)*dt;
      if(e.kind==='boss'){e.x=480+Math.sin(e.age*(e.bossId==='maw'?.48:.7))*(e.bossId==='maw'?200:160);if(e.bossId==='oracle'){e.summon-=dt;if(e.summon<=0){spawn(s,'seer',clamp(e.x-90,LEFT+25,RIGHT-25),TOP+35);spawn(s,'seer',clamp(e.x+90,LEFT+25,RIGHT-25),TOP+35);e.summon=e.hp<e.maxHp*.5?8:11;}}}
      if(e.kind==='runner')e.x=clamp(e.x+Math.sin(e.age*4+e.seed)*16*dt,LEFT+e.r,RIGHT-e.r);
      if(e.kind==='boss'&&e.bossId==='queen'){e.summon-=dt;if(e.summon<=0){if(s.enemies.filter(q=>!q.dead&&q.kind!=='boss').length<6)for(const x of [e.x-95,e.x+95])spawn(s,'icehound',clamp(x,LEFT+28,RIGHT-28),TOP+45);e.summon=e.hp<e.maxHp*.5?9:12;}}
      if(['seer','icewitch','boss'].includes(e.kind)){
        e.shot-=dt;if(e.shot<=0){if(e.kind==='boss')bossAttack(s,e);else if(e.kind==='icewitch'){e.cast=.4;const aim=Math.atan2(520-e.y,s.x-e.x);for(const offset of [-.18,.18])enemyBall(s,e,aim+offset,138,'ice');hazard(s,s.x,62,'ice',1.6,14);e.shot=6.2;}else{e.cast=.28;enemyBall(s,e,Math.atan2(520-e.y,s.x-e.x),150,'seer');e.shot=4;}}
      }
      if(e.y+e.r>=FLOOR){e.dead=true;damagePlayer(s,e.kind==='iceguard'?18:e.kind==='icehound'?15:e.kind==='guard'?14:e.kind==='runner'?10:12);if(s.phase!=='play')return;}
    }
    if(s.phase!=='play')return;
    for(const h of s.hazards){h.life-=dt;if(h.life<=0){const cold=['ice','blizzard'].includes(h.kind);fx(s,'hazard',h.x,520,cold?'#a9edff':h.kind==='star'?'#c5aaff':'#ff9b64',h.width,0,0,h.kind);if(Math.abs(s.x-h.x)<h.width/2+HAZARD_PADDING&&damagePlayer(s,h.damage)&&cold)s.chill=1.2;}}s.hazards=s.hazards.filter(h=>h.life>0);
    if(s.telegraph>0){s.telegraph-=dt;if(s.telegraph<=0){fx(s,'arc',s.lane,TOP,'#ff767b',4,s.lane,540);if(Math.abs(s.x-s.lane)<43)damagePlayer(s,20);}}
    if(s.phase!=='play')return;
    const active=s.enemies.filter(e=>!e.dead);s.peakEnemies=Math.max(s.peakEnemies,active.length);
    for(let bi=0,limit=s.balls.length;bi<limit;bi++){const b=s.balls[bi];if(!b||b.dead)continue;b.trail??=[];b.trailClock=(b.trailClock||0)+dt;if(b.trailClock>=.025){b.trail.push({x:b.x,y:b.y});if(b.trail.length>7)b.trail.shift();b.trailClock=0;}b.age+=dt;b.lock=Math.max(0,b.lock-dt);b.x+=b.vx*dt;b.y+=b.vy*dt;
      if(b.x-b.r<LEFT){b.x=LEFT+b.r;b.vx=Math.abs(b.vx);b.banks++;fx(s,'wall',b.x,b.y,TYPES[b.type].color,.35);}if(b.x+b.r>RIGHT){b.x=RIGHT-b.r;b.vx=-Math.abs(b.vx);b.banks++;fx(s,'wall',b.x,b.y,TYPES[b.type].color,.35);}
      if(b.y-b.r<TOP){b.y=TOP+b.r;b.vy=Math.abs(b.vy);b.banks++;fx(s,'wall',b.x,b.y,TYPES[b.type].color,.35);}
      for(const e of active){if(e.dead||(e.id===b.last&&b.lock>0))continue;const dx=b.x-e.x,dy=b.y-e.y,r=b.r+e.r;if(Math.abs(dx)>r||Math.abs(dy)>r)continue;const distance=Math.hypot(dx,dy);if(distance<r){const nx=distance?dx/distance:0,ny=distance?dy/distance:-1,dot=b.vx*nx+b.vy*ny;b.x=e.x+nx*(r+.5);b.y=e.y+ny*(r+.5);if(dot<0){b.vx-=2*dot*nx;b.vy-=2*dot*ny;}b.last=e.id;b.lock=.1;impact(s,b,e);break;}}
      if(s.phase!=='play')return;
      if(b.y>518){if(Math.abs(b.x-s.x)<52+s.passives.catch*18){s.catches++;s.charge=clamp(s.charge+1+character(s).catchBonus+s.passives.catch*.35,0,100);fx(s,'catch',b.x,516,TYPES[b.type].color,.6);}b.dead=true;}
      if(b.age>12)b.dead=true;
    }
    for(const b of s.bullets){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;if(Math.hypot(b.x-s.x,b.y-520)<18+b.r){if(damagePlayer(s,b.kind==='ice'?10:8)&&b.kind==='ice')s.chill=1.2;b.life=0;}if(b.x<LEFT-30||b.x>RIGHT+30||b.y>570)b.life=0;}
    s.enemies=s.enemies.filter(e=>!e.dead);s.balls=s.balls.filter(b=>!b.dead);s.bullets=s.bullets.filter(b=>b.life>0);
    if(!s.trial&&s.phase==='play'&&s.xp>=s.xpNeed){s.xp-=s.xpNeed;s.level++;s.xpNeed=Math.round(s.xpNeed*1.18+2);s.phase='draft';makeOffers(s);const form=heroForm(s.level),ascended=HERO_FORMS.some(f=>f.min===s.level);fx(s,ascended?'ascend':'levelup',s.x,520,form.color,form.tier);if(ascended)event(s,'ascend');event(s,'draft');}
  }
  function settle(s,m){
    m=metaSafe(m);if(!['win','lose'].includes(s.phase)||s.paid)return m;s.paid=true;
    if(s.trial){
      let cleared=0;
      while(cleared<TRIAL_BOSSES.length&&s.bossesDefeated?.[cleared]===TRIAL_BOSSES[cleared])cleared++;
      const victory=s.phase==='win'&&cleared===TRIAL_BOSSES.length;
      s.earned=cleared*25+(victory?100:0);m.credits+=s.earned;
      m.trialCleared=Math.max(m.trialCleared,cleared);
      if(victory){
        m.trialWins++;
        if(Number.isFinite(s.time)&&s.time>0){
          m.trialBest=m.trialBest?Math.min(m.trialBest,s.time):s.time;
          const id=character(s).id,previous=m.trialTimes[id];
          m.trialTimes[id]=previous?Math.min(previous,s.time):s.time;
        }
      }
      return metaSafe(m);
    }
    const reward=Math.floor(s.coins*.7)+s.wave*5+(s.phase==='win'?(s.chapter===2?140:80):0);s.earned=reward;m.credits+=reward;m.runs++;if(s.phase==='win'){m.wins++;if(s.chapter===2)m.chapter2Wins++;}m.best=Math.max(m.best,s.kills);return metaSafe(m);
  }
  function cost(m,k){return 50+metaSafe(m)[k]*45;}
  function buy(m,k){if(!['forge','ward','archive'].includes(k))return false;const max=k==='archive'?3:5,c=cost(m,k);if(m[k]>=max||m.credits<c)return false;m.credits-=c;m[k]++;return true;}
  function snapshot(s){const o=JSON.parse(JSON.stringify(s));o.events=[];o.fx=[];o.ghosts=[];o.texts=[];for(const b of o.balls){delete b.trail;delete b.trailClock;}return o;}
  function validTrialSave(raw){
    if(!['play','pause','draft'].includes(raw.phase)||raw.paid!==false||typeof raw.trialReward!=='boolean')return false;
    if(!Number.isInteger(raw.wave)||raw.wave<1||raw.wave>TRIAL_BOSSES.length||raw.chapter!==(raw.wave<=3?1:2))return false;
    const pending=raw.phase==='draft',cleared=pending?raw.wave:raw.wave-1;
    if(raw.trialReward!==pending||pending&&raw.wave===TRIAL_BOSSES.length)return false;
    if(!Array.isArray(raw.bossesDefeated)||raw.bossesDefeated.length!==cleared||raw.bossesDefeated.some((id,i)=>id!==TRIAL_BOSSES[i]))return false;
    if(raw.level!==10+cleared||raw.xp!==0||!Number.isFinite(raw.maxHp)||raw.maxHp<130||raw.maxHp>1000||raw.hp>raw.maxHp)return false;
    if(!raw.passives||Object.keys(PASSIVES).some(id=>!Number.isInteger(raw.passives[id])||raw.passives[id]<0||raw.passives[id]>4))return false;
    if(raw.encounterEvent!==null||raw.pact!==null||!Array.isArray(raw.offers))return false;
    if(pending){
      if(raw.encounter!==null||raw.enemies.length||raw.balls.length||raw.bullets.length||raw.hazards?.length||raw.offers.length!==3)return false;
      if(new Set(raw.offers.map(o=>o.kind+':'+o.id)).size!==3)return false;
      return raw.offers.every(o=>{
        if(o.kind==='passive')return Object.hasOwn(PASSIVES,o.id)&&raw.passives[o.id]<4;
        if(o.kind==='heal')return /^heal[0-2]$/.test(o.id);
        if(o.kind!=='ball'||!Object.hasOwn(TYPES,o.id))return false;
        const own=raw.loadout.find(i=>i.id===o.id);
        return own?own.level<3:raw.loadout.length<4&&!RECIPES.some(r=>r.out===o.id);
      });
    }
    const id=TRIAL_BOSSES[raw.wave-1],bosses=raw.enemies.filter(e=>e.kind==='boss');
    if(raw.encounter!==id||raw.offers.length||bosses.length!==1||bosses[0].bossId!==id||bosses[0].dead||!(bosses[0].hp>0))return false;
    return raw.enemies.every(e=>e.kind==='boss'||id==='oracle'&&e.kind==='seer'||id==='queen'&&e.kind==='icehound');
  }
  function restore(raw){try{
    const checkpoint=!raw?.trial&&raw?.phase==='win'&&raw.chapter===1&&raw.paid===true&&Array.isArray(raw.bossesDefeated)&&raw.bossesDefeated.includes('bell');
    if(!raw||raw.v!==1||!checkpoint&&!['play','pause','draft','shop','event'].includes(raw.phase)||!Array.isArray(raw.loadout)||raw.loadout.length<1||raw.loadout.length>4)return null;
    if(raw.trial!==undefined&&typeof raw.trial!=='boolean'||!raw.trial&&raw.trialReward)return null;
    if(raw.chapter!==undefined&&![1,2].includes(raw.chapter))return null;
    if(raw.loadout.some(i=>!TYPES[i.id]||![1,2,3].includes(i.level)))return null;
    if(!Number.isFinite(raw.hp)||raw.hp<=0||raw.hp>1000||!Number.isFinite(raw.time)||raw.time<0||!Number.isFinite(raw.wave)||raw.wave<1||raw.wave>9)return null;
    for(const [k,max] of [['balls',140],['enemies',70],['bullets',90]])if(!Array.isArray(raw[k])||raw[k].length>max||raw[k].some(e=>!Number.isFinite(e.x)||!Number.isFinite(e.y)))return null;
    if(raw.balls.some(b=>b.stormCharged!==undefined&&typeof b.stormCharged!=='boolean'))return null;
    if(raw.traitCd!==undefined&&(!Number.isFinite(raw.traitCd)||raw.traitCd<0||raw.traitCd>.3))return null;
    if(raw.wave>chapter(raw).waves+1)return null;
    if(raw.enemies.some(e=>!['guard','runner','seer','iceguard','icehound','icewitch','boss'].includes(e.kind)||e.bossId&&!BOSSES[e.bossId]))return null;
    if(raw.encounter&&!BOSSES[raw.encounter]||raw.phase==='event'&&!ENCOUNTERS[raw.encounterEvent])return null;
    if(raw.hazards&&(!Array.isArray(raw.hazards)||raw.hazards.length>12||raw.hazards.some(h=>!Number.isFinite(h.x)||!Number.isFinite(h.width)||h.width<1||h.width>200||!Number.isFinite(h.life)||h.life<0||h.life>5||!Number.isFinite(h.max)||h.max<=0||!Number.isFinite(h.damage)||!['star','fissure','bell','ice','blizzard'].includes(h.kind))))return null;
    if(raw.eventOrder&&(!Array.isArray(raw.eventOrder)||raw.eventOrder.length!==5||new Set(raw.eventOrder).size!==5||raw.eventOrder.some(id=>!ENCOUNTERS[id])))return null;
    if(raw.eventIndex!==undefined&&(!Number.isInteger(raw.eventIndex)||raw.eventIndex<0||raw.eventIndex>5))return null;
    if(raw.alterations&&(!Number.isFinite(raw.alterations.power)||raw.alterations.power<1||raw.alterations.power>2))return null;
    if(raw.pact&&(!Number.isInteger(raw.pact.wave)||raw.pact.damage!==1.35||raw.pact.incoming!==1.25))return null;
    if(raw.bossesDefeated&&(!Array.isArray(raw.bossesDefeated)||raw.bossesDefeated.length>(raw.trial?5:3)||raw.bossesDefeated.some(id=>!BOSSES[id])))return null;
    if(raw.trial&&!validTrialSave(raw))return null;
    const s=Object.assign(create({},1),raw);s.character=character(raw.character).id;s.events=[];s.fx=[];s.ghosts=[];s.texts=[];s.fireAnim=0;
    s.chill=Number.isFinite(s.chill)?clamp(s.chill,0,1.2):0;
    s.balls=s.balls.map(b=>({...b,heroLevel:safeLevel(b.heroLevel??s.level)}));
    // Existing 0.5 runs retain their current wave and do not replay missed events.
    if(raw.eventOrder===undefined)s.eventIndex=[3,6,8].filter(w=>w<=s.wave).length;
    // Legacy bosses lacked an ID; current saves may legally be above 232 after a pulse.
    for(const e of s.enemies)if(e.kind==='boss'){const legacy=!e.bossId;e.bossId??='bell';e.attack??=0;e.summon??=8;e.y=Math.max(legacy?232:TOP+BOSSES[e.bossId].r,e.y);if(!checkpoint)s.encounter=e.bossId;}
    if(checkpoint)s.encounter=null;
    if(s.phase==='pause')s.phase='play';return s;
  }catch{return null;}}
  return {W,H,LEFT,RIGHT,TOP,FLOOR,HAZARD_PADDING,TYPES,RECIPES,HERO_FORMS,heroForm,spellArt,basePower,PASSIVES,BOSSES,CHAPTERS,TRIAL_BOSSES,chapter,CHARACTERS,character,characterUnlocked,unlocked,nextChapter,ENCOUNTERS,clamp,rand,create,createTrial,spawn,step,hit,impact,ball,ready,evolve,makeOffers,applyOffer,reroll,pulse,dash,settle,buy,cost,metaSafe,snapshot,restore,beginBoss,openEncounter,eventChoices,chooseEncounter};
})();
if(typeof module!=='undefined')module.exports=RF;
