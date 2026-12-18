const test=require('node:test'),assert=require('node:assert/strict'),R=require('../src/engine.js');
const fresh=()=>{const s=R.create({},42);s.nextSpawn=1e6;s.enemies=[];return s;};
test('six base cores and exactly three authored evolution recipes',()=>{assert.equal(Object.keys(R.TYPES).length,9);assert.equal(R.RECIPES.length,3);assert.equal(new Set(R.RECIPES.flatMap(x=>[x.a,x.b])).size,6);});
test('deterministic same-seed simulation',()=>{const a=R.create({},42),b=R.create({},42);for(let i=0;i<2000;i++){R.step(a,1/120);R.step(b,1/120);}assert.deepEqual(R.snapshot(a),R.snapshot(b));});
test('left wall reflects right and counts one bank',()=>{let s=fresh();s.shotCd=10;R.ball(s,'ember',1,R.LEFT+6,200,-470,0,10);R.step(s,1/120);assert.ok(s.balls[0].vx>0);assert.equal(s.balls[0].banks,1);});
test('right wall reflects left',()=>{let s=fresh();s.shotCd=10;R.ball(s,'ember',1,R.RIGHT-6,200,470,0,10);R.step(s,1/120);assert.ok(s.balls[0].vx<0);});
test('top wall reflects downward',()=>{let s=fresh();s.shotCd=10;R.ball(s,'frost',1,200,R.TOP+6,0,-470,10);R.step(s,1/120);assert.ok(s.balls[0].vy>0);});
test('returned balls charge only inside catch range',()=>{let s=fresh();s.shotCd=10;let c=s.charge;R.ball(s,'frost',1,s.x,517,0,470,10);R.ball(s,'frost',1,150,517,0,470,10);R.step(s,1/120);assert.equal(s.catches,1);assert.equal(s.charge,c+1);assert.equal(s.balls.length,0);});
test('large frame input is clamped',()=>{let s=fresh();R.step(s,60);assert.ok(s.time<=1/30);});
test('offer selection refuses invalid state and index',()=>{let s=fresh();assert.equal(R.applyOffer(s,0),false);s.phase='draft';R.makeOffers(s);assert.equal(R.applyOffer(s,99),false);});
test('draft has three choices, respects four slots and max levels',()=>{let s=fresh();s.loadout=['ember','frost','spark','thorn'].map(id=>({id,level:3}));for(let j=0;j<50;j++){R.makeOffers(s);assert.equal(s.offers.length,3);assert.ok(s.offers.every(o=>o.kind!=='ball'));}});
test('an existing upgradable core appears in each draft',()=>{let s=fresh();for(let i=0;i<30;i++)assert.ok(R.makeOffers(s).some(o=>o.kind==='ball'&&['ember','frost'].includes(o.id)));});
test('evolution requires both materials at level three',()=>{let s=fresh();assert.equal(R.evolve(s,'steam'),false);s.loadout[0].level=3;s.loadout[1].level=2;assert.equal(R.evolve(s,'steam'),false);s.loadout[1].level=3;assert.equal(R.evolve(s,'steam'),true);assert.deepEqual(s.loadout,[{id:'steam',level:1}]);assert.equal(R.evolve(s,'steam'),false);});
test('all three recipes consume exactly the two source cores',()=>{for(let r of R.RECIPES){let s=fresh();s.loadout=[{id:r.a,level:3},{id:r.b,level:3}];assert.ok(R.evolve(s,r.out));assert.equal(s.loadout[0].id,r.out);}});
test('rerolls are finite and not available during battle',()=>{let s=fresh();assert.equal(R.reroll(s),false);s.phase='draft';s.rerolls=1;assert.ok(R.reroll(s));assert.equal(R.reroll(s),false);});
test('shop never spends unavailable currency',()=>{let s=fresh();s.phase='shop';R.makeOffers(s);s.coins=9;assert.equal(R.applyOffer(s,0),false);assert.equal(s.coins,9);s.coins=10;assert.ok(R.applyOffer(s,0));assert.equal(s.coins,0);});
test('zero generation split cannot recursively split',()=>{let s=fresh();R.spawn(s,'boss',480,200);let e=s.enemies[0];let b={type:'echo',level:1,power:10,banks:0,generation:0,split:false,x:480,y:200,vx:0,vy:-470};R.impact(s,b,e);assert.equal(s.balls.length,2);R.impact(s,b,e);assert.equal(s.balls.length,2);R.impact(s,s.balls[0],e);assert.equal(s.balls.length,2);});
test('damage statistics exclude overkill',()=>{let s=fresh();R.spawn(s,'guard',300,200);let e=s.enemies[0];R.hit(s,e,10000,'ember');assert.equal(s.damage.ember,e.maxHp);assert.equal(s.kills,1);R.hit(s,e,10,'ember');assert.equal(s.kills,1);});
test('pulse requires full charge and clears enemy projectiles',()=>{let s=fresh();assert.equal(R.pulse(s),false);s.charge=100;s.bullets=[{x:1,y:1}];assert.ok(R.pulse(s));assert.equal(s.charge,0);assert.deepEqual(s.bullets,[]);});
test('dash cannot bypass cooldown or court bounds',()=>{let s=fresh();s.x=R.RIGHT-25;assert.ok(R.dash(s,1));assert.ok(s.x<=R.RIGHT-22);assert.ok(s.invuln>0);assert.equal(R.dash(s,1),false);});
test('settlement pays once only',()=>{let s=fresh();s.phase='win';s.coins=100;let m=R.settle(s,{});assert.equal(m.credits,155);assert.equal(m.runs,1);assert.equal(m.wins,1);assert.deepEqual(R.settle(s,m),m);});
test('base purchases have real costs and hard caps',()=>{let m=R.metaSafe({credits:10000});for(let i=0;i<5;i++)assert.ok(R.buy(m,'forge'));assert.equal(R.buy(m,'forge'),false);assert.equal(R.buy(m,'bogus'),false);assert.equal(R.buy(R.metaSafe(), 'ward'),false);});
test('negative and invalid meta data is clamped',()=>{let m=R.metaSafe({credits:-100,forge:Infinity,ward:99,archive:'bad'});assert.equal(m.credits,0);assert.equal(m.forge,0);assert.equal(m.ward,5);assert.equal(m.archive,0);});
test('valid runs roundtrip, corrupt versions and invalid cores rejected',()=>{let s=R.create({},10);assert.deepEqual(R.snapshot(R.restore(R.snapshot(s))),R.snapshot(s));assert.equal(R.restore({v:20}),null);s.loadout[0].id='not-a-core';assert.equal(R.restore(s),null);});
test('ball and enemy caps are enforced',()=>{let s=fresh();for(let i=0;i<1000;i++){R.ball(s,'ember',1,300,200,0,-470,10);R.spawn(s,'guard',300,200);}assert.equal(s.balls.length,140);assert.equal(s.enemies.length,70);});
test('draft and shop simulation are frozen',()=>{let s=fresh();for(let phase of ['draft','shop','win','lose']){s.phase=phase;let before=R.snapshot(s);R.step(s,1/120);assert.deepEqual(R.snapshot(s),before);}});
test('normal progression reaches a real boss at the ninth phase',()=>{let s=fresh();s.wave=8;s.waveTime=23.999;R.step(s,1/120);assert.equal(s.wave,9);assert.ok(s.enemies.some(e=>e.kind==='boss'));});
test('defeating the real boss ends the run in victory',()=>{let s=fresh();R.spawn(s,'boss',480,150);R.hit(s,s.enemies[0],3000,'steam');assert.equal(s.phase,'win');});
test('shot and muzzle share a consistent origin and direction',()=>{const s=fresh();s.auto=false;s.aimX=670;s.aimY=160;R.step(s,1/120);const b=s.balls[0],f=s.fx.find(x=>x.type==='muzzle');assert.equal(f.x,s.x+14);assert.equal(f.y,493);assert.ok(Math.abs(b.x-b.vx/120-f.x)<1e-9);assert.ok(Math.abs(b.y-b.vy/120-f.y)<1e-9);assert.equal(f.core,b.type);assert.ok(s.fireAnim>0);});
test('damage-over-time does not keep enemies in a perpetual flash frame',()=>{const s=fresh();R.spawn(s,'boss',480,200);const e=s.enemies[0];R.hit(s,e,.2,'ember',true);assert.equal(e.flash,0);R.hit(s,e,12,'ember');assert.equal(e.flash,.12);});
test('death sprites and impact effects stay bounded and expire',()=>{const s=fresh();s.xp=-10000;s.shotCd=10;for(let i=0;i<300;i++){s.enemies=[];R.spawn(s,'guard',300,200);R.hit(s,s.enemies[0],100,'ember');}assert.equal(s.ghosts.length,28);assert.equal(s.fx.length,210);for(let i=0;i<80;i++)R.step(s,1/120);assert.equal(s.ghosts.length,0);assert.equal(s.fx.length,0);});
test('legacy saves gain new visual fields and exclude transient death sprites',()=>{const s=fresh(),old=R.snapshot(s);delete old.ghosts;delete old.fireAnim;delete old.moveDir;delete old.lastCore;delete old.aimAngle;const restored=R.restore(old);assert.ok(restored);assert.deepEqual(restored.ghosts,[]);assert.equal(restored.fireAnim,0);assert.equal(restored.lastCore,'ember');R.step(restored,1/120);R.spawn(restored,'guard',300,200);R.hit(restored,restored.enemies[0],100,'ember');assert.equal(restored.ghosts.length,1);assert.deepEqual(R.snapshot(restored).ghosts,[]);});
test('mid-run bosses lock wave progression and lead to real supplies instead of victory',()=>{for(const [wave,id] of [[3,'maw'],[6,'oracle']]){const s=fresh();s.wave=wave;s.waveTime=23.999;s.shotCd=100;R.step(s,1/120);assert.equal(s.encounter,id);assert.equal(s.enemies[0].bossId,id);const t=s.waveTime;for(let i=0;i<400;i++)R.step(s,1/120);assert.equal(s.wave,wave);assert.equal(s.waveTime,t);s.hp=50;R.hit(s,s.enemies.find(e=>e.kind==='boss'),9999,'steam');assert.equal(s.phase,'shop');assert.equal(s.wave,wave+1);assert.equal(s.hp,68);assert.equal(s.encounter,null);assert.deepEqual(s.hazards,[]);assert.deepEqual(s.bossesDefeated,[id]);}});
test('three boss clears end only at the final guardian and settlement remains single use',()=>{const s=fresh();for(const [wave,id] of [[3,'maw'],[6,'oracle'],[9,'bell']]){s.phase='play';s.wave=wave;assert.ok(R.beginBoss(s,id));R.hit(s,s.enemies[0],9999,'steam');assert.equal(s.phase,id==='bell'?'win':'shop');}assert.deepEqual(s.bossesDefeated,['maw','oracle','bell']);const m=R.settle(s,{});assert.equal(m.wins,1);assert.deepEqual(R.settle(s,m),m);});
test('three scheduled events are deterministic and never repeat within a run',()=>{const a=R.create({},135),b=R.create({},135);assert.deepEqual(a.eventOrder,b.eventOrder);const seen=[];for(const wave of [2,5,7]){a.phase='play';a.wave=wave;a.waveTime=23.999;a.xp=-100;a.nextSpawn=100;R.step(a,1/120);assert.equal(a.phase,'event');seen.push(a.encounterEvent);assert.ok(R.chooseEncounter(a,'leave'));}assert.equal(new Set(seen).size,3);assert.equal(a.eventHistory.length,3);assert.equal(a.eventIndex,3);});
test('event choices apply once and respect health, currency, and passive caps',()=>{const s=fresh();const open=id=>{s.phase='play';s.eventOrder=[id,...Object.keys(R.ENCOUNTERS).filter(k=>k!==id)];s.eventIndex=0;assert.ok(R.openEncounter(s));};s.hp=18;open('altar');assert.equal(R.chooseEncounter(s,'power'),false);s.hp=19;assert.ok(R.chooseEncounter(s,'power'));assert.equal(s.hp,1);assert.equal(s.alterations.power,1.18);assert.equal(R.chooseEncounter(s,'power'),false);s.coins=17;open('merchant');assert.equal(R.chooseEncounter(s,'bank'),false);s.coins=18;assert.ok(R.chooseEncounter(s,'bank'));assert.equal(s.coins,0);assert.equal(s.passives.bank,1);open('merchant');s.coins=100;s.passives.bank=4;assert.equal(R.chooseEncounter(s,'bank'),false);assert.ok(R.chooseEncounter(s,'leave'));});
test('event healing clamps and cache choices give the advertised rewards',()=>{const s=fresh();const open=id=>{s.encounterEvent=id;s.phase='event';};s.hp=90;open('spring');R.chooseEncounter(s,'heal');assert.equal(s.hp,100);open('spring');R.chooseEncounter(s,'ward');assert.equal(s.hp,112);assert.equal(s.maxHp,112);open('cache');R.chooseEncounter(s,'coins');assert.equal(s.coins,24);open('cache');R.chooseEncounter(s,'reroll');assert.equal(s.rerolls,4);s.charge=90;open('rift');R.chooseEncounter(s,'seal');assert.equal(s.charge,100);});
test('event modal freezes the entire combat state and reload preserves its choice',()=>{const s=fresh();R.openEncounter(s);s.hazards=[{x:480,width:80,kind:'star',life:1,max:1,damage:17}];const before=R.snapshot(s);R.step(s,1/30,{move:1});assert.deepEqual(R.snapshot(s),before);const restored=R.restore(before);assert.deepEqual(R.snapshot(restored),before);const choice=R.eventChoices(restored)[0].id;assert.ok(R.chooseEncounter(restored,choice));assert.equal(restored.eventHistory[0].id,before.encounterEvent);});
test('rift pact changes real outgoing damage and expires on the next wave',()=>{const a=fresh(),b=fresh();b.phase='event';b.encounterEvent='rift';assert.ok(R.chooseEncounter(b,'pact'));R.step(a,1/120);R.step(b,1/120);assert.equal(b.balls[0].power,a.balls[0].power*1.35);b.waveTime=23.999;R.step(b,1/120);assert.equal(b.wave,2);assert.equal(b.pact,null);});
test('each boss has delayed damage, and dodging or leaving the lane avoids it',()=>{for(const id of Object.keys(R.BOSSES)){const s=fresh();s.xp=-10000;s.shotCd=100;R.beginBoss(s,id);const e=s.enemies[0];e.shot=0;e.hp=e.maxHp*.4;R.step(s,1/120);assert.ok(s.hazards.length>0);assert.equal(s.hp,100);s.bullets=[];s.hazards=[{x:s.x,width:80,kind:'fissure',life:.01,max:1,damage:20}];const safe=R.restore(R.snapshot(s));safe.x=R.LEFT+22;R.step(s,1/30);R.step(safe,1/30);assert.equal(s.hp,80);assert.equal(safe.hp,100);assert.equal(s.hazards.length,0);R.step(s,1/30);assert.equal(s.hp,80);const dash=fresh();dash.hazards=[{x:dash.x,width:80,kind:'star',life:.01,max:1,damage:17}];R.dash(dash,1);R.step(dash,1/30);assert.equal(dash.hp,100);}});
test('oracle summons and persisted boss attacks resume without skipping warnings',()=>{const s=fresh();s.wave=6;R.beginBoss(s,'oracle');s.shotCd=100;const e=s.enemies[0];e.summon=.001;e.shot=.001;R.step(s,1/120);assert.equal(s.enemies.filter(e=>e.kind==='seer').length,2);const copy=R.restore(R.snapshot(s));assert.equal(copy.encounter,'oracle');assert.equal(copy.hazards.length,1);assert.equal(copy.enemies[0].attack,1);R.step(copy,1/120);assert.ok(copy.hazards[0].life<s.hazards[0].life);});
test('old 0.5 saves migrate without changing the existing final boss',()=>{const s=fresh();s.wave=9;R.spawn(s,'boss',480,155);const old=R.snapshot(s);for(const k of ['encounter','bossesDefeated','hazards','eventOrder','eventIndex','encounterEvent','eventHistory','alterations','pact'])delete old[k];delete old.enemies[0].bossId;const restored=R.restore(old);assert.equal(restored.encounter,'bell');assert.equal(restored.eventIndex,3);assert.equal(restored.alterations.power,1);R.step(restored,1/120);assert.equal(restored.phase,'play');});
test('invalid event and boss save data are rejected',()=>{const s=fresh();s.phase='event';s.encounterEvent='unknown';assert.equal(R.restore(R.snapshot(s)),null);s.phase='play';s.encounterEvent=null;s.eventOrder=['spring'];assert.equal(R.restore(R.snapshot(s)),null);});
test('projectile trail storage is bounded and never inflates the saved run',()=>{const s=fresh();s.shotCd=100;R.ball(s,'ember',1,480,350,200,-400,12);for(let i=0;i<40;i++)R.step(s,1/120);assert.ok(s.balls[0].trail.length<=7);assert.equal(R.snapshot(s).balls[0].trail,undefined);});
test('lethal ground strike cannot turn into victory from a later collision in the same frame',()=>{const s=fresh();R.beginBoss(s,'bell');const e=s.enemies[0];e.hp=1;s.hp=1;s.shotCd=10;s.hazards=[{x:s.x,width:80,kind:'bell',life:.001,max:1,damage:20}];R.ball(s,'ember',1,e.x,e.y,0,0,100);R.step(s,1/120);assert.equal(s.phase,'lose');assert.equal(e.hp,1);assert.deepEqual(s.bossesDefeated,[]);});
test('hero progression selects forms at exact thresholds and clamps malformed visual input',()=>{for(const [level,tier,sprite] of [[1,1,'hero'],[4,1,'hero'],[5,2,'hero-veteran'],[9,2,'hero-veteran'],[10,3,'hero-ascendant'],[11,3,'hero-ascendant'],[12,4,'hero-ascendant'],[50,4,'hero-ascendant']])assert.deepEqual([R.heroForm(level).tier,R.heroForm(level).sprite],[tier,sprite]);for(const level of [NaN,Infinity,-2,undefined])assert.equal(R.heroForm(level).tier,1);});
test('real XP milestones emit one ascension and freeze it during the upgrade choice',()=>{for(const before of [3,4,9,11]){const s=fresh();s.level=before;s.xp=s.xpNeed;s.shotCd=100;R.step(s,1/120);assert.equal(s.level,before+1);assert.equal(s.phase,'draft');const milestone=[4,9,11].includes(before),f=s.fx.find(f=>f.type===(milestone?'ascend':'levelup'));assert.ok(f);assert.equal(f.heroLevel,s.level);assert.equal(s.events.filter(e=>e==='ascend').length,milestone?1:0);const life=f.life;R.step(s,1/30);assert.equal(f.life,life);assert.ok(R.applyOffer(s,0));s.events=[];R.step(s,1/120);assert.ok(f.life<life);assert.ok(!s.events.includes('ascend'));}});
test('all core ranks and player levels strengthen bounded art without shrinking evolutions',()=>{for(const id of Object.keys(R.TYPES)){const scales=[1,2,3].map(l=>R.spellArt(id,l,1).scale);assert.ok(scales[0]<scales[1]&&scales[1]<scales[2]);assert.ok(R.spellArt(id,1,15).scale>scales[0]);assert.ok(R.spellArt(id,3,999).scale<=1.95);}for(const r of R.RECIPES)assert.ok(R.spellArt(r.out,1,15).scale>=R.spellArt(r.a,3,15).scale);});
test('rank damage and collision stay consistent while shot and impact retain growth metadata',()=>{const powers=[];for(const rank of [1,2,3]){const s=fresh();s.level=15;s.loadout=[{id:'ember',level:rank}];R.step(s,1/120);const b=s.balls[0],m=s.fx.find(f=>f.type==='muzzle');powers.push(b.power);assert.equal(b.r,6);assert.equal(b.heroLevel,15);assert.equal(m.level,rank);assert.equal(m.heroLevel,15);R.spawn(s,'guard',400,200);R.impact(s,b,s.enemies[0]);const f=s.fx.find(f=>f.type==='impact');assert.equal(f.level,rank);assert.equal(f.heroLevel,15);}assert.ok(Math.abs(powers[1]/powers[0]-1.6)<1e-9);assert.ok(Math.abs(powers[2]/powers[0]-2.2)<1e-9);});
test('legacy high-level saves gain projectile art metadata without losing stats or RNG',()=>{const s=fresh();s.level=15;s.hp=73;s.coins=81;R.ball(s,'echo',3,480,300,0,-470,40);const old=R.snapshot(s);delete old.balls[0].heroLevel;const before=JSON.stringify(old),restored=R.restore(old);assert.equal(JSON.stringify(old),before);assert.equal(restored.rng,old.rng);assert.equal(restored.hp,73);assert.equal(restored.coins,81);assert.equal(R.heroForm(restored.level).tier,4);assert.equal(restored.balls[0].heroLevel,15);assert.equal(restored.balls[0].power,40);R.spawn(restored,'guard',400,200);R.impact(restored,restored.balls[0],restored.enemies[0]);assert.ok(restored.balls.every(b=>b.heroLevel===15));});
test('legacy victories unlock chapter two and direct entry starts with the advertised loadout',()=>{assert.equal(R.unlocked({},2),false);assert.equal(R.create({},42,2).chapter,1);const old={v:1,wins:1,credits:321,forge:2,ward:1};assert.equal(R.unlocked(old,2),true);const s=R.create(old,42,2);assert.equal(s.chapter,2);assert.equal(s.level,10);assert.equal(s.xpNeed,79);assert.equal(s.hp,142);assert.equal(s.charge,100);assert.equal(s.forge,2);assert.deepEqual(s.loadout,[{id:'ember',level:2},{id:'frost',level:2},{id:'spark',level:2}]);assert.ok(s.enemies.every(e=>e.kind==='iceguard'));assert.equal(R.metaSafe(old).credits,321);});
test('continuing after settlement carries combat build and resets chapter rewards exactly once',()=>{const s=fresh();s.level=13;s.loadout=[{id:'steam',level:2},{id:'tempest',level:3}];s.passives.power=3;s.coins=100;s.kills=80;s.maxHp=154;s.hp=10;s.phase='win';s.bossesDefeated=['maw','oracle','bell'];assert.equal(R.nextChapter(s),false);const m=R.settle(s,{}),before=m.credits;assert.equal(R.nextChapter(s),true);assert.equal(s.chapter,2);assert.equal(s.level,13);assert.equal(s.hp,154);assert.equal(s.passives.power,3);assert.equal(s.loadout[0].id,'steam');assert.equal(s.coins,0);assert.equal(s.kills,0);assert.equal(s.paid,false);assert.deepEqual(s.damage,{});assert.equal(R.nextChapter(s),false);assert.equal(m.credits,before);s.phase='win';s.wave=7;s.coins=20;const m2=R.settle(s,m);assert.equal(m2.credits,before+14+35+140);assert.equal(m2.chapter2Wins,1);assert.deepEqual(R.settle(s,m2),m2);});
test('chapter two schedules six waves, three unique events, two bosses and only its final victory',()=>{const s=R.create({wins:1},42,2);s.xp=-1e6;const bosses=[],events=[];for(let n=0;n<20&&s.phase!=='win';n++){s.enemies=[];s.balls=[];s.shotCd=99;s.nextSpawn=99;s.waveTime=R.chapter(s).duration;R.step(s,1/120);if(s.encounter){const id=s.encounter;bosses.push(id);R.hit(s,s.enemies.find(e=>e.kind==='boss'),99999,'ember');if(id==='reaper')assert.equal(s.phase,'shop');}if(s.phase==='shop'){s.phase='play';s.offers=[];}if(s.phase==='event'){events.push(s.encounterEvent);assert.ok(R.chooseEncounter(s,'leave'));}}assert.equal(s.phase,'win');assert.equal(s.wave,7);assert.deepEqual(bosses,['reaper','queen']);assert.equal(events.length,3);assert.equal(new Set(events).size,3);assert.deepEqual(s.bossesDefeated,bosses);});
test('crystal shields resist three straight impacts and a banked shot breaks them immediately',()=>{const s=R.create({wins:1},42,2),e=s.enemies[0];e.hp=e.maxHp=1000;const b={type:'ember',level:1,power:20,banks:0,generation:1,x:e.x,y:e.y,vx:0,vy:-470};R.impact(s,b,e);assert.equal(e.hp,991);assert.equal(e.guard,2);R.impact(s,{...b,banks:1},e);assert.equal(e.hp,971);assert.equal(e.guard,0);assert.ok(s.fx.some(f=>f.type==='shatter'));R.impact(s,b,e);assert.equal(e.hp,951);});
test('frost hound windup locks a target before a real accelerated pounce',()=>{const s=R.create({wins:1},42,2);s.enemies=[];s.shotCd=s.nextSpawn=99;R.spawn(s,'icehound',400,200);const e=s.enemies[0];e.pounce=0;s.x=600;R.step(s,1/120);assert.equal(e.y,200);assert.equal(e.targetX,600);assert.ok(e.windup>0);s.x=200;for(let i=0;i<82;i++)R.step(s,1/120);assert.ok(e.rush>0);assert.ok(e.x>400);assert.equal(e.targetX,600);const y=e.y;R.step(s,1/30);assert.ok(e.y-y>e.speed/30);});
test('ice curses telegraph first, slow only on an actual hit, and dash clears chill',()=>{const s=R.create({wins:1},42,2);s.enemies=[];s.shotCd=s.nextSpawn=99;R.spawn(s,'icewitch',s.x,220);s.enemies[0].shot=0;R.step(s,1/120);assert.equal(s.chill,0);assert.equal(s.hazards[0].kind,'ice');assert.ok(s.hazards[0].life>1.5);s.enemies=[];s.bullets=[];s.hazards[0].life=.001;const hp=s.hp;R.step(s,1/120);assert.equal(s.hp,hp-14);assert.equal(s.chill,1.2);const x=s.x;R.step(s,1/30,{move:1});assert.ok(Math.abs(s.x-x-7.7)<1e-7);assert.ok(R.dash(s,1));assert.equal(s.chill,0);s.bullets=[{x:s.x,y:520,vx:0,vy:0,r:6,life:2,kind:'ice'}];R.step(s,1/120);assert.equal(s.chill,0);});
test('queen blizzards retain an open corridor in both phases and summons stay bounded',()=>{for(const rage of [false,true]){const s=R.create({wins:1},42,2);s.enemies=[];s.shotCd=s.nextSpawn=99;R.beginBoss(s,'queen');const e=s.enemies[0];if(rage)e.hp=e.maxHp*.4;for(let turn=0;turn<4;turn++){e.shot=0;e.summon=0;s.hazards=[];s.bullets=[];R.step(s,1/120);assert.equal(s.hazards.length,3);assert.ok(s.hazards.every(h=>h.life>1.4));const safe=R.LEFT+92+turn*184;assert.ok(s.hazards.every(h=>Math.abs(h.x-safe)>h.width/2+12));}assert.ok(s.enemies.filter(e=>e.kind==='icehound').length<=6);}});
test('chapter two saves retain warnings, pounce, shield and chill while older runs remain chapter one',()=>{const s=R.create({wins:1},42,2);R.spawn(s,'icehound',400,200);R.spawn(s,'icewitch',600,200);s.shotCd=99;s.nextSpawn=99;s.enemies.at(-1).shot=0;s.chill=.8;R.step(s,1/120);const snap=R.snapshot(s);assert.deepEqual(R.snapshot(R.restore(snap)),snap);const old=R.snapshot(fresh());delete old.chapter;delete old.chill;assert.equal(R.restore(old).chapter,1);const bad={...snap,chapter:3};assert.equal(R.restore(bad),null);assert.equal(R.restore({...snap,wave:9}),null);});
test('character migration trusts victories or saved unlocks, never kills or attempts',()=>{
  const old={v:1,credits:321,forge:3,ward:2,archive:1,runs:30,best:9999},before=JSON.stringify(old);
  assert.deepEqual(R.metaSafe(old).unlockedCharacters,['forge','storm']);assert.equal(R.characterUnlocked(old,'warden'),false);assert.equal(JSON.stringify(old),before);
  for(const reliable of [{wins:1},{chapter2Wins:1},{unlockedCharacters:['warden']}]){
    const m=R.metaSafe({...old,...reliable});assert.deepEqual(m.unlockedCharacters,reliable.unlockedCharacters?['forge','storm','warden']:['forge','storm','warden','briar']);assert.equal(m.credits,321);assert.equal(m.forge,3);assert.equal(m.runs,30);
    assert.equal(R.characterUnlocked(JSON.parse(JSON.stringify(m)),'warden'),true);
  }
  for(const wins of ['1',-1,NaN,Infinity])assert.equal(R.characterUnlocked({wins},'warden'),false);
  assert.deepEqual(R.metaSafe({unlockedCharacters:['unknown','warden','warden','forge']}).unlockedCharacters,['forge','storm','warden']);
  assert.deepEqual(R.metaSafe({unlockedCharacters:'warden'}).unlockedCharacters,['forge','storm']);assert.equal(R.characterUnlocked({},'toString'),false);
});
test('new run character selection validates locks and keeps the original forge build',()=>{
  for(const id of ['warden','unknown','toString','constructor'])assert.equal(R.create({},42,1,id).character,'forge');
  const forge=R.create({wins:1},42,1,'forge'),warden=R.create({wins:1},42,1,'warden');
  assert.equal(R.character(forge),R.CHARACTERS.forge);assert.equal(R.character('warden'),R.CHARACTERS.warden);assert.equal(R.character('unknown'),R.CHARACTERS.forge);assert.equal(R.character('toString'),R.CHARACTERS.forge);
  assert.deepEqual(forge.loadout,[{id:'ember',level:1},{id:'frost',level:1}]);assert.deepEqual(warden.loadout,[{id:'frost',level:1},{id:'thorn',level:1}]);
  assert.equal(warden.lastCore,'frost');assert.equal(warden.hp,forge.hp);assert.equal(warden.charge,forge.charge);
  warden.loadout[0].level=3;assert.equal(R.create({wins:1},42,1,'warden').loadout[0].level,1);
});
test('a chapter-two victory record unlocks both chapter entry and the frost warden loadout',()=>{
  const s=R.create({chapter2Wins:1,forge:2,ward:1},42,2,'warden');assert.equal(R.unlocked({chapter2Wins:1},2),true);
  assert.equal(s.chapter,2);assert.equal(s.character,'warden');assert.equal(s.level,10);assert.equal(s.hp,142);assert.equal(s.forge,2);assert.equal(s.charge,100);
  assert.deepEqual(s.loadout,[{id:'frost',level:2},{id:'thorn',level:2},{id:'leech',level:2}]);
});
test('the final guardian unlocks the warden at settlement and permanently keeps the reward',()=>{
  const s=fresh();s.wave=9;R.beginBoss(s,'bell');R.hit(s,s.enemies[0],99999,'ember');assert.equal(s.phase,'win');
  const m=R.settle(s,{credits:90});assert.equal(R.characterUnlocked(m,'warden'),true);assert.deepEqual(m.unlockedCharacters,['forge','storm','warden','briar']);assert.equal(m.wins,1);assert.equal(m.credits,90+s.earned);
  assert.deepEqual(R.settle(s,m),m);assert.equal(R.metaSafe(JSON.parse(JSON.stringify(m))).unlockedCharacters.length,4);
  const lost=fresh();lost.phase='lose';lost.kills=999;lost.wave=9;const failed=R.settle(lost,{});assert.equal(R.characterUnlocked(failed,'warden'),false);
  const mid=fresh();R.beginBoss(mid,'maw');R.hit(mid,mid.enemies[0],99999,'ember');assert.equal(R.characterUnlocked(R.settle(mid,{}),'warden'),false);
});
test('warden frost ring trades burst for four seconds of poison and slow while forge stays unchanged',()=>{
  for(const id of ['forge','warden']){
    const s=R.create({wins:1},42,1,id);s.enemies=[];s.nextSpawn=s.shotCd=100;s.charge=100;R.spawn(s,'guard',300,250);R.spawn(s,'boss',600,250);
    const [mob,boss]=s.enemies;mob.hp=mob.maxHp=1000;boss.shot=100;const oldBoss=boss.hp;s.bullets=[{x:480,y:350}];
    assert.ok(R.pulse(s));assert.equal(s.charge,0);assert.deepEqual(s.bullets,[]);assert.equal(mob.y,180);assert.equal(boss.y,180);
    assert.equal(mob.hp,1000-(id==='warden'?18:25));assert.equal(boss.hp,oldBoss-(id==='warden'?40:65));
    assert.equal(mob.slow,id==='warden'?4:2);assert.equal(mob.poison,id==='warden'?4:0);assert.equal(mob.poisonD,id==='warden'?8:0);assert.equal(s.fx.find(f=>f.type==='pulse').character,id);
    const hp=mob.hp,y=mob.y;for(let i=0;i<30;i++)R.step(s,1/30);
    assert.ok(Math.abs(hp-mob.hp-(id==='warden'?8:0))<1e-8);assert.ok(Math.abs(mob.y-y-8*.55)<1e-8);
  }
});
test('warden control duration survives ordinary frost hits and does not weaken stronger poison',()=>{
  const s=R.create({wins:1},42,1,'warden');s.enemies=[];R.spawn(s,'boss',480,250);const e=s.enemies[0];e.poison=2;e.poisonD=16;e.poisonOwner='thorn';s.charge=100;
  R.pulse(s);assert.equal(e.poison,4);assert.equal(e.poisonD,16);assert.equal(e.poisonOwner,'thorn');
  R.impact(s,{type:'frost',level:1,power:10,banks:0,generation:1,x:e.x,y:e.y,vx:0,vy:-470},e);assert.equal(e.slow,4);
  const restored=R.restore(R.snapshot(s));assert.equal(restored.character,'warden');assert.equal(restored.enemies[0].slow,4);assert.equal(restored.enemies[0].poisonD,16);
});
test('warden catches add exactly one energy beyond passives and still cap at full charge',()=>{
  for(const id of ['forge','warden'])for(const charge of [0,99]){
    const s=R.create({wins:1},42,1,id);s.enemies=[];s.nextSpawn=s.shotCd=100;s.passives.catch=2;s.charge=charge;
    R.ball(s,'frost',1,s.x,517,0,470,10);R.ball(s,'frost',1,150,517,0,470,10);R.step(s,1/120);
    assert.equal(s.catches,1);assert.equal(s.charge,Math.min(100,charge+1+(id==='warden'?1:0)+.7));
    R.dash(s);assert.equal(s.fx.find(f=>f.type==='dash').character,id);
  }
});
test('old or unknown character saves keep their existing build, progress and RNG',()=>{
  const s=fresh();s.level=11;s.hp=73;s.coins=94;s.loadout=[{id:'steam',level:2},{id:'thorn',level:3}];const base=R.snapshot(s);
  for(const id of [undefined,'unknown','constructor']){
    const old={...base,character:id},before=JSON.stringify(old),copy=R.restore(old);assert.ok(copy);assert.equal(copy.character,'forge');assert.deepEqual(copy.loadout,base.loadout);
    for(const key of ['level','hp','coins','rng','wave'])assert.equal(copy[key],old[key]);assert.equal(JSON.stringify(old),before);
  }
  const warden=R.create({wins:1},42,1,'warden');warden.loadout=[{id:'plague',level:2},{id:'frost',level:3}];assert.deepEqual(R.snapshot(R.restore(R.snapshot(warden))),R.snapshot(warden));
});
test('paid first-chapter checkpoint reloads the earned reward and carries the chosen build once',()=>{
  const s=R.create({wins:1},42,1,'warden');s.level=13;s.loadout=[{id:'plague',level:2},{id:'frost',level:3}];s.passives.catch=2;s.maxHp=154;s.hp=73;s.wave=9;
  R.beginBoss(s,'bell');R.hit(s,s.enemies[0],99999,'thorn');const m=R.settle(s,{wins:1}),snap=R.snapshot(s),copy=R.restore(snap);assert.ok(copy);assert.equal(copy.phase,'win');assert.equal(copy.encounter,null);assert.equal(copy.earned,s.earned);
  assert.deepEqual(R.settle(copy,m),m);assert.equal(R.nextChapter(copy),true);assert.equal(copy.character,'warden');assert.deepEqual(copy.loadout,s.loadout);assert.equal(copy.level,13);assert.equal(copy.hp,154);assert.equal(copy.passives.catch,2);assert.equal(copy.earned,undefined);
  assert.equal(R.nextChapter(copy),false);assert.deepEqual(R.settle(copy,m),m);assert.equal(R.restore({...snap,paid:false}),null);assert.equal(R.restore({...snap,bossesDefeated:[]}),null);assert.equal(R.restore({...snap,chapter:2,wave:7}),null);assert.equal(R.restore({...snap,phase:'lose'}),null);
});
test('core offers show precise unmodified damage using the actual shot rank scaling',()=>{
  const expected={ember:[12,19.2,26.4],frost:[10,16,22],spark:[10,16,22],thorn:[11,17.6,24.2],leech:[13,20.8,28.6],echo:[9,14.4,19.8],steam:[26,41.6,57.2],tempest:[23,36.8,50.6],plague:[25,40,55]};
  for(const [id,values] of Object.entries(expected))for(const rank of [1,2,3]){
    const s=fresh();s.loadout=[{id,level:rank}];R.step(s,1/120);assert.ok(Math.abs(s.balls[0].power-values[rank-1])<1e-9);assert.equal(s.balls[0].power,R.basePower(id,rank));
    if(rank<3){s.forge=5;s.passives.power=4;s.alterations.power=1.18;const offer=R.makeOffers(s).find(o=>o.kind==='ball'&&o.id===id);assert.ok(offer.desc.includes(values[rank-1]+' → '+values[rank]));assert.ok(offer.desc.includes('不含刻印、鍛造或事件加成'));}
  }
  const s=fresh(),seen=new Set();s.loadout=[];for(let i=0;i<100;i++)for(const o of R.makeOffers(s))if(o.kind==='ball'){seen.add(o.id);assert.ok(o.desc.includes('基礎直接傷害 '+expected[o.id][0]+'（'));}assert.equal(seen.size,6);
});
test('upgraded element descriptions match damage-over-time and fixed utility effects',()=>{
  for(const [id,phrase] of [['ember','灼燒 10/秒'],['thorn','中毒 12/秒'],['frost','減速 45%，持續 2 秒'],['leech','0.35 生命'],['spark','2 名附近敵人'],['echo','42% 發射傷害']]){
    const s=fresh();s.loadout=[{id,level:1}];assert.ok(R.makeOffers(s).find(o=>o.kind==='ball'&&o.id===id).desc.includes(phrase));
  }
});
test('hazard collision uses the shared visible padding at its exact boundary',()=>{
  for(const offset of [R.HAZARD_PADDING+40-.01,R.HAZARD_PADDING+40]){const s=fresh();s.shotCd=100;s.x=480+offset;s.hazards=[{x:480,width:80,kind:'star',life:.001,max:1,damage:17}];R.step(s,1/120);assert.equal(s.hp,offset<52?83:100);}
});
test('save reload preserves legal pulse knockback on every boss without breaking legacy placement',()=>{
  for(const id of Object.keys(R.BOSSES)){
    const s=R.create({wins:1},42,['reaper','queen'].includes(id)?2:1,'warden');R.beginBoss(s,id);s.charge=100;R.pulse(s);const before=R.snapshot(s),copy=R.restore(before);assert.ok(copy);assert.equal(copy.enemies[0].y,s.enemies[0].y);assert.deepEqual(R.snapshot(copy),before);
    s.charge=100;R.pulse(s);assert.equal(R.restore(R.snapshot(s)).enemies[0].y,R.TOP+R.BOSSES[id].r);
  }
  const old=fresh();R.spawn(old,'boss',480,150);delete old.enemies[0].bossId;old.enemies[0].y=155;assert.equal(R.restore(R.snapshot(old)).enemies[0].y,232);
});

const trial=(character='forge',seed=42)=>R.createTrial({wins:1},seed,character);
const boss=s=>s.enemies.find(e=>e.kind==='boss'&&!e.dead);
const clearTrialBoss=s=>R.hit(s,boss(s),99999,'ember');
const directBall=(type='thorn',extra={})=>({type,level:1,power:20,banks:0,generation:0,split:false,x:480,y:250,vx:0,vy:-470,...extra});

test('storm is available immediately while briar requires a reliable victory or explicit unlock',()=>{
  assert.equal(R.characterUnlocked({},'storm'),true);assert.equal(R.characterUnlocked({},'briar'),false);
  assert.equal(R.create({},1,1,'storm').character,'storm');assert.equal(R.create({},1,1,'briar').character,'forge');
  for(const meta of [{wins:1},{chapter2Wins:1},{unlockedCharacters:['briar']}]){
    assert.equal(R.characterUnlocked(meta,'briar'),true);
    assert.deepEqual(R.create(meta,1,1,'briar').loadout,[{id:'thorn',level:1},{id:'leech',level:1}]);
  }
  assert.equal(R.characterUnlocked({runs:200,best:999,trialWins:5},'briar'),false);
  assert.deepEqual(R.create({},1,1,'storm').loadout,[{id:'spark',level:1},{id:'echo',level:1}]);
});

test('storm bank damage is multiplicative and each primary projectile charges only once',()=>{
  const s=trial('storm'),e=boss(s);s.charge=0;s.passives.bank=2;
  const straight=directBall('frost');R.impact(s,straight,e);assert.equal(s.damage.frost,20);assert.equal(s.charge,0);
  const banked=directBall('frost',{banks:2});R.impact(s,banked,e);
  assert.equal(s.damage.frost,20+20*(1+2*.18*2)*1.25);assert.equal(s.charge,2);assert.equal(banked.stormCharged,true);
  R.impact(s,banked,e);assert.equal(s.charge,2);
  R.impact(s,directBall('frost',{banks:3,generation:1}),e);assert.equal(s.charge,2);
  s.charge=99;R.impact(s,directBall('frost',{banks:1}),e);assert.equal(s.charge,100);
  const forge=trial('forge');R.impact(forge,directBall('frost',{banks:1}),boss(forge));assert.equal(forge.damage.frost,20);
});

test('storm charged projectiles survive save reload without refunding energy',()=>{
  const s=trial('storm');s.charge=0;R.ball(s,'frost',1,480,250,0,-470,20);s.balls[0].banks=1;
  R.impact(s,s.balls[0],boss(s));const copy=R.restore(R.snapshot(s));assert.ok(copy);assert.equal(copy.balls[0].stormCharged,true);
  R.impact(copy,copy.balls[0],boss(copy));assert.equal(copy.charge,2);
  const malformed=R.snapshot(s);malformed.balls[0].stormCharged='true';assert.equal(R.restore(malformed),null);
});

test('briar requires poison before the hit and shares one healing cooldown across all projectiles',()=>{
  const s=trial('briar'),e=boss(s);s.hp=50;s.charge=0;
  R.impact(s,directBall(),e);assert.equal(s.hp,50);assert.equal(s.charge,0);assert.equal(e.poison,4);
  R.impact(s,directBall('frost'),e);assert.equal(s.hp,50.6);assert.equal(s.charge,1);assert.equal(s.traitCd,.3);
  for(let i=0;i<20;i++)R.impact(s,directBall('frost',{generation:1}),e);
  assert.equal(s.hp,50.6);assert.equal(s.charge,1);
  const copy=R.restore(R.snapshot(s));assert.equal(copy.traitCd,.3);copy.shotCd=100;
  for(let i=0;i<10;i++)R.step(copy,1/30);
  R.impact(copy,directBall('leech'),boss(copy));assert.ok(Math.abs(copy.hp-51.55)<1e-9);assert.equal(copy.charge,2);
  copy.traitCd=0;copy.hp=copy.maxHp-.1;copy.charge=99.8;R.impact(copy,directBall('frost'),boss(copy));
  assert.equal(copy.hp,copy.maxHp);assert.equal(copy.charge,100);
});

test('new pulses apply their advertised lightning or poison and self-healing values',()=>{
  for(const id of ['storm','briar']){
    const s=trial(id),e=boss(s),before=e.hp;s.hp=50;s.charge=100;s.bullets=[{x:480,y:400}];
    assert.ok(R.pulse(s));assert.deepEqual(s.bullets,[]);assert.equal(s.charge,0);
    assert.equal(e.hp,before-(id==='storm'?90:25));assert.equal(e.y,232-(id==='storm'?45:35));
    assert.equal(e.slow,id==='storm'?1:0);assert.equal(s.hp,id==='storm'?50:68);
    assert.equal(e.poison,id==='briar'?5:0);assert.equal(e.poisonD,id==='briar'?12:0);
    assert.equal(s.fx.find(f=>f.type==='pulse').character,id);
    if(id==='storm')assert.ok(s.fx.some(f=>f.type==='arc'&&f.core==='spark'));
    s.hp=s.maxHp-1;s.charge=100;R.pulse(s);assert.equal(s.hp,id==='briar'?s.maxHp:s.maxHp-1);
  }
});

test('briar ordinary and evolved poison hits preserve her longer pulse toxin without changing forge poison',()=>{
  for(const type of ['thorn','plague'])for(const level of [1,2,3]){
    const s=trial('briar'),e=boss(s);R.pulse(s);R.impact(s,directBall(type,{level}),e);
    assert.equal(e.poison,5);assert.equal(e.poisonD,Math.max(12,4+level*4));
    e.poison=5;e.poisonD=20;R.spawn(s,'guard',e.x+30,e.y);const target=s.enemies.at(-1);target.hp=100;
    R.impact(s,directBall('plague'),target);assert.equal(e.poison,5);assert.equal(e.poisonD,20);
  }
  const s=trial('forge'),e=boss(s);e.poison=5;e.poisonD=20;R.impact(s,directBall('thorn'),e);
  assert.equal(e.poison,4);assert.equal(e.poisonD,8);
});

test('trial meta uses known role records and finite positive seconds without changing legacy fields',()=>{
  const old={credits:93,runs:7,wins:2,chapter2Wins:1,best:150,forge:3,trialWins:2.9,trialBest:100.75,trialCleared:99,trialTimes:{forge:120.5,storm:99.25,warden:0,briar:-2,unknown:2}},before=JSON.stringify(old);
  const m=R.metaSafe(old);assert.equal(m.trialWins,2);assert.equal(m.trialBest,100.75);assert.equal(m.trialCleared,5);
  assert.deepEqual(m.trialTimes,{forge:120.5,storm:99.25});assert.equal(m.credits,93);assert.equal(m.best,150);assert.equal(JSON.stringify(old),before);
  for(const bad of [-1,0,NaN,Infinity,'12',null]){
    const safe=R.metaSafe({trialWins:bad,trialBest:bad,trialCleared:bad,trialTimes:{storm:bad}});
    assert.equal(safe.trialWins,0);assert.equal(safe.trialBest,0);assert.equal(safe.trialCleared,0);assert.deepEqual(safe.trialTimes,{});
  }
  assert.deepEqual(R.metaSafe({trialTimes:[]}).trialTimes,{});assert.deepEqual(R.metaSafe({trialTimes:'storm'}).trialTimes,{});
});

test('five-boss trial requires a chapter victory and starts with each role chapter-two equipment',()=>{
  for(const meta of [{},{best:999,runs:50},{unlockedCharacters:['briar','warden']},{trialWins:2}])assert.equal(R.createTrial(meta,42,'storm'),null);
  assert.ok(R.createTrial({chapter2Wins:1},42,'briar'));
  assert.deepEqual(R.TRIAL_BOSSES,['maw','oracle','bell','reaper','queen']);
  for(const id of Object.keys(R.CHARACTERS)){
    const s=trial(id);assert.equal(s.trial,true);assert.equal(s.trialReward,false);assert.equal(s.character,id);assert.equal(s.level,10);
    assert.equal(s.wave,1);assert.equal(s.chapter,1);assert.equal(s.encounter,'maw');assert.equal(s.hp,130);assert.equal(s.charge,100);
    assert.deepEqual(s.loadout,R.CHARACTERS[id].chapter2Loadout.map(id=>({id,level:2})));
    assert.equal(s.enemies.length,1);assert.equal(boss(s).hp,R.BOSSES.maw.hp);assert.equal(s.xp,0);
    assert.equal(R.openEncounter(s),false);assert.equal(R.beginBoss(s,'queen'),false);
  }
});

test('trial clears all five bosses in order with exactly four mandatory three-choice rewards',()=>{
  const s=trial('storm');let drafts=0;
  for(let i=0;i<5;i++){
    assert.equal(s.wave,i+1);assert.equal(s.chapter,i<3?1:2);assert.equal(s.encounter,R.TRIAL_BOSSES[i]);
    s.hp=50;s.charge=0;s.shotCd=100;R.step(s,1/30);const time=s.time;
    clearTrialBoss(s);assert.deepEqual(s.bossesDefeated,R.TRIAL_BOSSES.slice(0,i+1));assert.equal(s.xp,0);
    assert.deepEqual(s.enemies,[]);assert.deepEqual(s.balls,[]);assert.deepEqual(s.bullets,[]);assert.deepEqual(s.hazards,[]);
    if(i===4){assert.equal(s.phase,'win');assert.equal(s.level,14);assert.equal(s.trialReward,false);assert.deepEqual(s.offers,[]);break;}
    drafts++;assert.equal(s.phase,'draft');assert.equal(s.wave,i+1);assert.equal(s.trialReward,true);assert.equal(s.offers.length,3);
    assert.equal(s.hp,70);assert.equal(s.charge,28);assert.equal(s.level,11+i);
    const frozen=R.snapshot(s);R.step(s,1/30);assert.deepEqual(R.snapshot(s),frozen);assert.equal(s.time,time);
    assert.equal(R.applyOffer(s,3),false);assert.equal(s.phase,'draft');assert.equal(R.beginBoss(s,R.TRIAL_BOSSES[i+1]),false);
    assert.ok(R.applyOffer(s,0));assert.equal(s.trialReward,false);assert.equal(s.phase,'play');assert.equal(R.applyOffer(s,0),false);
  }
  assert.equal(drafts,4);assert.ok(Math.abs(s.time-5/30)<1e-9);assert.equal(R.nextChapter(s),false);
});

test('trial active and reward checkpoints roundtrip every stage without changing choices or RNG',()=>{
  for(const character of Object.keys(R.CHARACTERS)){
    let s=trial(character,77);
    for(let i=0;i<5;i++){
      for(let frame=0;frame<20;frame++)R.step(s,1/120);
      const before=R.snapshot(s),copy=R.restore(before);assert.ok(copy,character+' stage '+i);assert.deepEqual(R.snapshot(copy),before);
      for(let frame=0;frame<20;frame++){R.step(s,1/120);R.step(copy,1/120);}
      assert.deepEqual(R.snapshot(copy),R.snapshot(s));
      clearTrialBoss(s);clearTrialBoss(copy);assert.deepEqual(R.snapshot(copy),R.snapshot(s));
      if(i===4){assert.equal(R.restore(R.snapshot(s)),null);break;}
      const pending=R.snapshot(s),resumed=R.restore(pending);assert.ok(resumed);assert.deepEqual(R.snapshot(resumed),pending);
      assert.ok(R.applyOffer(s,1));assert.ok(R.applyOffer(resumed,1));assert.deepEqual(R.snapshot(resumed),R.snapshot(s));s=resumed;
    }
  }
});

test('trial rerolls preserve the mandatory reward and resume at the next boss only after selection',()=>{
  const s=trial();clearTrialBoss(s);const rolls=s.rerolls;assert.ok(R.reroll(s));assert.equal(s.rerolls,rolls-1);assert.equal(s.phase,'draft');assert.equal(s.wave,1);
  const copy=R.restore(R.snapshot(s));assert.ok(copy);assert.equal(copy.offers.length,3);assert.ok(R.applyOffer(copy,2));assert.equal(copy.encounter,'oracle');
  copy.phase='pause';assert.equal(R.restore(R.snapshot(copy)).phase,'play');
});

test('trial save rejects skipped bosses, mismatched chapter, terminal state, and malformed pending choices',()=>{
  const original=R.snapshot(trial());
  const reject=change=>{const raw=structuredClone(original);change(raw);assert.equal(R.restore(raw),null);};
  for(const value of [1,'true',null])reject(s=>s.trial=value);
  reject(s=>s.wave=2);reject(s=>s.wave=1.5);reject(s=>s.chapter=2);reject(s=>s.encounter='queen');
  reject(s=>s.bossesDefeated=['maw']);reject(s=>s.enemies=[]);reject(s=>s.enemies.push({...s.enemies[0],id:99}));
  reject(s=>s.enemies[0].dead=true);reject(s=>s.enemies[0].bossId='oracle');reject(s=>s.paid=true);
  reject(s=>s.trialReward=true);reject(s=>delete s.trialReward);reject(s=>s.phase='shop');reject(s=>s.level=11);reject(s=>s.xp=9);
  for(const phase of ['win','lose'])reject(s=>{s.phase=phase;s.paid=true;s.bossesDefeated=['maw','oracle','bell'];});
  const s=trial();clearTrialBoss(s);const draft=R.snapshot(s);
  for(const change of [s=>s.offers=[],s=>s.offers.pop(),s=>s.offers[0]={kind:'unknown',id:'bad'},s=>s.offers[0]={kind:'ball',id:'plague'},s=>s.offers[1]=s.offers[0],s=>s.trialReward=false,s=>s.bossesDefeated=[],s=>s.encounter='maw',s=>s.balls=[{x:480,y:200}]]){
    const raw=structuredClone(draft);change(raw);assert.equal(R.restore(raw),null);
  }
  const normal=R.snapshot(R.create({},42));normal.trialReward=true;assert.equal(R.restore(normal),null);
});

test('trial summons keep their boss rules but cannot create ordinary waves or XP upgrades',()=>{
  const s=trial();s.shotCd=999;s.waveTime=999;s.xp=0;s.nextSpawn=-1;
  for(let i=0;i<120;i++)R.step(s,1/120);assert.equal(s.wave,1);assert.equal(s.enemies.length,1);assert.equal(s.phase,'play');
  clearTrialBoss(s);R.applyOffer(s,0);const e=boss(s);e.summon=0;s.shotCd=999;R.step(s,1/120);
  assert.equal(s.enemies.filter(e=>e.kind==='seer').length,2);assert.ok(R.restore(R.snapshot(s)));
  for(const minion of s.enemies.filter(e=>e.kind!=='boss'))R.hit(s,minion,999,'ember');
  assert.equal(s.xp,0);assert.equal(s.phase,'play');assert.equal(s.bossesDefeated.length,1);
  while(s.wave<5){clearTrialBoss(s);R.applyOffer(s,0);}
  boss(s).summon=0;R.step(s,1/120);assert.equal(s.enemies.filter(e=>e.kind==='icehound').length,2);assert.ok(R.restore(R.snapshot(s)));
});

test('boss kills through direct, split, lightning, splash, poison and pulse stop before the next stage',()=>{
  for(const method of ['direct','split','chain','splash','poison','pulse']){
    const s=trial('storm'),e=boss(s);e.hp=1;s.shotCd=100;s.charge=100;
    if(method==='direct'||method==='split'){
      R.ball(s,'echo',2,e.x,e.y,0,0,50,method==='split'?1:0);R.step(s,1/120);
    }else if(method==='chain'||method==='splash'){
      R.spawn(s,'guard',e.x+60,e.y);const target=s.enemies.at(-1);target.hp=100;
      R.impact(s,directBall(method==='chain'?'tempest':'steam',{x:target.x,y:target.y}),target);
    }else if(method==='poison'){e.poison=1;e.poisonD=1000;R.step(s,1/120);}
    else R.pulse(s);
    assert.equal(s.phase,'draft',method);assert.equal(s.wave,1);assert.equal(s.offers.length,3);assert.deepEqual(s.bossesDefeated,['maw']);
    assert.equal(s.balls.length,0,method+' must not spawn children after clearing');assert.equal(s.enemies.length,0);
    const rng=s.rng;R.step(s,1/30);assert.equal(s.rng,rng);assert.equal(s.bossesDefeated.length,1);
  }
});

test('lethal breach wins precedence over later boss damage-over-time in the same frame',()=>{
  for(const trialMode of [false,true]){
    const s=trialMode?trial():fresh();if(!trialMode)R.beginBoss(s,'bell');const e=boss(s);e.hp=.01;e.burn=1;e.burnD=100;
    R.spawn(s,'guard',480,R.FLOOR);s.enemies.unshift(s.enemies.pop());s.hp=1;s.shotCd=100;
    R.step(s,1/120);assert.equal(s.phase,'lose');assert.equal(s.hp,0);assert.equal(e.hp,.01);assert.deepEqual(s.bossesDefeated,[]);
    R.hit(s,e,99999,'ember');assert.equal(s.phase,'lose');assert.ok(!s.events.includes('win'));
  }
});

test('trial settlement pays independently, keeps partial progress, and cannot pay twice',()=>{
  const base=R.metaSafe({credits:19,runs:17,wins:4,chapter2Wins:2,best:95,forge:2,ward:1,archive:3});
  for(const cleared of [0,1,2,3,4,5]){
    const s=trial();for(let i=0;i<cleared;i++){clearTrialBoss(s);if(i<4)R.applyOffer(s,0);}
    s.time=205.5;s.coins=9999;s.kills=500;if(cleared<5)s.phase='lose';
    const m=R.settle(s,base);assert.equal(s.earned,cleared*25+(cleared===5?100:0));assert.equal(m.credits,base.credits+s.earned);
    for(const key of ['runs','wins','chapter2Wins','best','forge','ward','archive'])assert.equal(m[key],base[key]);
    assert.equal(m.trialCleared,cleared);assert.equal(m.trialWins,cleared===5?1:0);assert.equal(m.trialBest,cleared===5?205.5:0);
    assert.deepEqual(m.trialTimes,cleared===5?{forge:205.5}:{});assert.deepEqual(R.settle(s,m),m);assert.equal(R.nextChapter(s),false);
  }
  const active=trial();assert.deepEqual(R.settle(active,base),base);assert.equal(active.paid,false);
});

test('trial fastest records update independently per character only on complete positive-time victories',()=>{
  const complete=(id,time)=>{const s=trial(id);s.phase='win';s.bossesDefeated=R.TRIAL_BOSSES.slice();s.wave=5;s.chapter=2;s.time=time;return s;};
  let m=R.metaSafe({wins:1});
  for(const [id,time] of [['storm',200.5],['forge',180.25],['storm',220],['storm',190.75],['briar',250]])m=R.settle(complete(id,time),m);
  assert.equal(m.trialWins,5);assert.equal(m.trialBest,180.25);assert.deepEqual(m.trialTimes,{forge:180.25,storm:190.75,briar:250});
  for(const bad of [0,-1,NaN,Infinity])m=R.settle(complete('warden',bad),m);
  assert.equal(m.trialBest,180.25);assert.equal(m.trialTimes.warden,undefined);
  const lost=complete('storm',1);lost.phase='lose';R.settle(lost,m);assert.equal(m.trialTimes.storm,190.75);
  const forged=trial();forged.phase='win';const safe=R.settle(forged,m);assert.equal(safe.trialWins,m.trialWins);assert.equal(forged.earned,0);
});

test('new role chapter continuation preserves its build and old saves gain only a zero trait cooldown',()=>{
  for(const id of ['storm','briar']){
    const s=R.create({wins:1},42,1,id);s.enemies=[];s.wave=9;s.loadout=[{id:id==='storm'?'tempest':'plague',level:2}];
    R.beginBoss(s,'bell');R.hit(s,boss(s),99999,'ember');R.settle(s,{wins:1});const resumed=R.restore(R.snapshot(s));
    assert.ok(resumed);assert.ok(R.nextChapter(resumed));assert.equal(resumed.character,id);assert.deepEqual(resumed.loadout,s.loadout);
  }
  const old=R.snapshot(R.create({},42));delete old.traitCd;delete old.character;const copy=R.restore(old);
  assert.equal(copy.character,'forge');assert.equal(copy.traitCd,0);assert.deepEqual(copy.loadout,old.loadout);assert.equal(copy.rng,old.rng);
});
