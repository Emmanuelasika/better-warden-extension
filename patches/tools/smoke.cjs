// Temporary test profile. No existing profile, account or vault.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require(process.argv[2] || 'playwright');
const root = path.join(__dirname, '..');
const dir = path.join(root,process.argv[4]||'extension');
async function run(){
 const ctx = await chromium.launchPersistentContext('', {
    headless:true, executablePath:process.argv[3],
    args:['--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36','--host-resolver-rules=MAP * ~NOTFOUND','--load-extension='+dir,'--disable-extensions-except='+dir,'--no-first-run','--disable-background-networking']
 });
 try {
    const sw=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker',{timeout:12000});
    const origin=sw.url().split('/background.js')[0];
    assert.match(origin,/^chrome-extension:\/\/[a-p]{32}$/);
    assert(!origin.includes('nngceckbapebfimnlniiiahkandclblb'));
    await sw.evaluate(async()=>{for(let i=0;i<40;i++){if((await chrome.storage.local.get("stateVersion")).stateVersion)break;await new Promise(r=>setTimeout(r,150));}});
    const page=await ctx.newPage();
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.goto(origin+'/popup/index.html');await page.bringToFront();await page.waitForFunction(()=>document.body.innerText.trim().length>0,null,{timeout:12000}).catch(()=>{});
    const ui=await page.locator('body').innerText();
    console.log('Isolated Chromium extension popup ready',/log in|email address|sign in|get started/i.test(ui),errors);
    assert.match(ui,/log in|email address|sign in|get started/i);
    assert.deepEqual(errors,[]);
    const code=fs.readFileSync(path.join(dir,'assets/popup/app.js'),'utf8');
    const start=code.indexOf('this.filteredCiphers$=(0,Xi.z)([this._filteredCipherList$');
    assert(start>0);
    const statement=code.slice(start,code.indexOf(',this.autoFillCiphers$=',start));
    // Exercise the exact packaged pipeline with its bundled RxJS, in the empty test popup.
    const result=await page.evaluate('('+String(async function(){
        let req;
        self.webpackChunk_bitwarden_browser.push([['site-search-test'],{},r=>{req=r}]);
        const Xi=req(33338),fi=req(44500),vi=req(27442),Ii=req(93695);
        const src=()=>{let next;const stream=new (Ii.of(1).constructor)(subscriber=>{next=value=>subscriber.next(value)});return {stream,send:x=>next(x)}};
        const items=src(),search=src(),tab=src();
        const target={_filteredCipherList$:items.stream,_hasSearchText:search.stream,
          vaultPopupAutofillService:{currentAutofillTab$:tab.stream},
          cipherService:{filterCiphersForUrl:async (rows,url)=>{
            await new Promise(resolve=>setTimeout(resolve,url.includes('slow')?45:1));
            return rows.filter(r=>r.login.uris[0].uri===url);
          }}};
        (function(){/*sitePipeline*/}).call(target);
        const seen=[];
        const sub=target.filteredCiphers$.subscribe(rows=>seen.push(rows[0].id));
        const sites=['other','slow','accounts.google'];
        const rows=sites.map(id=>({id,login:{uris:[{uri:'https://'+id+'.com'}]}}));
        items.send(rows); search.send(false); tab.send({url:'https://slow.com'});
        search.send(true); tab.send({url:'https://accounts.google.com'});
        await new Promise(resolve=>setTimeout(resolve,85));
        search.send(false);
        tab.send(null);
        sub.unsubscribe();
        return seen;
    }).replace('/*sitePipeline*/',()=>statement+';')+')()');
    console.log('Popup stream with fake matches, stale lookup cancelled', result);
    assert.deepEqual(result,['other','accounts.google','other','other']);
 } finally {await ctx.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
