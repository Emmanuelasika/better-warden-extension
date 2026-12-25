const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.argv[2]);
(async()=>{
 const browser=await chromium.launch({executablePath:process.argv[3]});
 try{
 const page=await browser.newPage({deviceScaleFactor:2});
 const css=fs.readFileSync(path.join(__dirname,'..',process.argv[4]||'extension','popup','main.css'),'utf8');
 const rows=['Passkey','Password','Passkey + Password'];
 for (const width of [320,456]){
  await page.setViewportSize({width,height:231});
  await page.setContent('<style>'+css.slice(css.lastIndexOf('/* A compact label'))+
  'body{background:#10182b;color:#eff4ff;font:14px Arial;margin:9px}header,.row,.name,.mark{display:flex;align-items:center}header{justify-content:space-between;font-weight:bold;height:25px}.row{height:52px;gap:10px;padding:0 12px;border:1px solid #354661;border-radius:8px;margin:6px 0}.mark{background:#5643ed;width:23px;height:23px;justify-content:center;border-radius:6px;font-weight:bold}.info{min-width:0;flex:1}.name{gap:6px}.name b,small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}small{display:block;color:#a8b8d2;margin-top:3px;font-size:12px}.badge{display:flex}aside{font-size:13px;color:#8abfff}</style><header>Autofill suggestions<span>3 ⌃</span></header>'+
  rows.map((r,i)=>'<div class="row"><span class="mark">S</span><div class="info"><div class="name"><b>accounts.example.org</b><span class="badge" data-saved-methods="'+r+'"></span></div><small>'+['studio','hello','accounts'][i]+'@example.com</small></div><aside>Fill</aside> ⧉ ⋮</div>').join(''));
  const check=await page.locator('.badge').evaluateAll(nodes=>nodes.map(n=>[n.getBoundingClientRect().right<=n.parentElement.getBoundingClientRect().right+1,getComputedStyle(n,'::before').content]));
  assert(check.every(([fits,content])=>fits&&content!=='none'));
  await page.screenshot({path:'methods-'+width+'.png'});
 }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
