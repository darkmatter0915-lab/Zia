import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base=new URL('rift-forge/',process.env.SITE);
const local=new URL('../../public/rift-forge/',import.meta.url);
const html=readFileSync(new URL('index.html',local),'utf8');
const release=JSON.parse(readFileSync(new URL('src/release.js',local),'utf8').split('window.RIFT_RELEASE = ')[1].replace(/;\s*$/,''));
const css=readFileSync(new URL('src/style.css',local),'utf8');
const cssImages=[...css.matchAll(/\.\.\/(assets\/[\w/-]+\.webp\?v=[a-f0-9]+)/g)].map(m=>'./'+m[1]);
const paths=[...new Set([
 './?release='+release.version,
 ...[...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map(m=>m[1]),
 ...cssImages,...Object.values(release.sprites),
 release.frontispiece,release.wardenFrontispiece,release.stormFrontispiece,release.briarFrontispiece,
 release.trialCover,release.floor,release.frostFloor
])];
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
await Promise.all(paths.map(async path=>{
 const response=await fetch(new URL(path,base),{cache:'no-store',signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw new Error(`Live asset ${path}: HTTP ${response.status}`);
 const file=path.split('?')[0]==='./'?'index.html':path.split('?')[0];
 if(digest(Buffer.from(await response.arrayBuffer()))!==digest(readFileSync(new URL(file,local))))throw new Error(`Published content differs: ${path}`);
}));
console.log(`LIVE_RIFT_ART_VERIFIED ${release.version}: entry, scripts, stylesheet and all ${Object.keys(release.sprites).length} atlases, title artwork and both arena floors match the release.`);
