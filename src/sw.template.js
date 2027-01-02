// 由 src/build.py 生成根目录 sw.js，不要直接改 sw.js。版本号 C 是核心文件内容的指纹，文件一变就自动换新，不用手动升级。
// C：核心文件（页面、脚本、文案库、海报配置），随版本更新。A：海报大图。K：几乎不变的大文件（扫码组件、字体、今晚不在家的美术），
// 不随版本清空。T：界面主题的图片。
// 安装时只预存核心文件（约 1.4MB）；扫码组件、今晚不在家、Vintage Press 首页图等第一次用到时再存，新用户第一次打开不再在后台多下约 3MB。
// 图片和字体先用缓存里的、同时在后台取新版替换（下次打开生效）；页面、脚本、数据照旧先联网取最新，断网才用缓存。
const C="__VERSION__",A="yaoyibei-art",K="yaoyibei-static",T="yaoyibei-theme";
const L=__CORE__;
const STABLE=p=>/^(vendor\/|art\/fonts\/|art\/posters\/|tonight\/(art|fonts)\/|themes\/\w+\/art\/home-|bottles\/v\d+\/)/.test(p);
// 先用缓存再后台更新的文件：图片、字体、扫码组件
const ASSET=p=>/\.(webp|png|jpe?g|svg|woff2|wasm)$/.test(p)||/^vendor\//.test(p);
const bucket=p=>/^art\/posters\/.*\.webp$/.test(p)?A:STABLE(p)?K:/^themes\/.*\.webp$/.test(p)?T:C;
self.addEventListener("install",e=>e.waitUntil(Promise.all([
 caches.open(C).then(c=>c.addAll(L.filter(u=>!STABLE(u)))),
 caches.open(K).then(async c=>{const miss=[];for(const u of L.filter(STABLE))if(!(await c.match(u)))miss.push(u);return c.addAll(miss)})
]).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C&&k!==A&&k!==K&&k!==T).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
const keep=(name,q,r)=>{if(r.ok&&r.type==="basic"){const cp=r.clone();return caches.open(name).then(c=>c.put(q,cp)).catch(()=>{})}};
// 只接管本站的 GET 请求：登录、云端酒柜、扫码查询等外部请求不经过缓存；只缓存成功的响应，错误页不进缓存
self.addEventListener("fetch",e=>{const q=e.request,u=new URL(q.url);if(q.method!=="GET"||u.origin!==location.origin)return;
const rel=u.pathname.slice(new URL("./",location).pathname.length);
// 复古酒谱海报（themes/…/press/x.webp?v=N）：带版本号，内容不变，看过就直接用缓存；换了版本号存新的、删同一张的旧版
if(u.search&&/^themes\/\w+\/press\/[\w-]+\.webp$/.test(rel))return e.respondWith(caches.open(T).then(async c=>(await c.match(q))||fetch(q).then(async r=>{if(r.ok&&r.type==="basic"){const cp=r.clone();e.waitUntil(c.delete(q,{ignoreSearch:true}).then(()=>c.put(q,cp)).catch(()=>{}))}return r})).catch(()=>fetch(q)).catch(()=>Response.error()));
// 图片、字体、扫码组件：有缓存就马上用，同时后台联网更新缓存；没缓存就联网取
if(!u.search&&q.mode!=="navigate"&&ASSET(rel))return e.respondWith(caches.match(q).then(hit=>{
 const net=fetch(q).then(r=>{const w=keep(bucket(rel),q,r);if(w)e.waitUntil(w);return r});
 if(hit){e.waitUntil(net.catch(()=>{}));return hit}
 return net}).catch(()=>caches.match(q).then(r=>r||Response.error())));
e.respondWith(fetch(q).then(r=>{keep(bucket(rel),q,r);return r}).catch(()=>caches.match(q,{ignoreSearch:q.mode==="navigate"}).then(r=>r||(q.mode==="navigate"?caches.match("index.html"):undefined)).then(r=>r||Response.error())))});
