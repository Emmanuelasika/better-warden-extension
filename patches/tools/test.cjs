const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require(process.argv[2] || 'playwright');
const root = path.join(__dirname, '..');
const dir = process.argv[5] ? path.resolve(process.argv[5]) : path.join(root,process.argv[4]||'extension');
const rank = require('./rank.cjs');
async function rankings(){
  const url = 'https://accounts.google.com/v3/signin';
  const create = (domain, match=0) => ({login:{username:'demo@example.org',uris:[{uri:'https://'+domain,match}]}});
  const rows = Array.from({length:1000},(_,i)=>create(i+'.example.org'));
  const related = create('google.com'), direct = create('accounts.google.com'), blocked = create('accounts.google.com',5);
  const related2 = create('mail.google.com'), other = create('accounts.google.com.evil.example');
  const modern = {type:{login:direct.login}};
  rows.push(other,blocked,related,related2,modern,direct);
  const previous = [...rows];
  const service = { async filterCiphersForUrl(all,tab,types) {
    assert.equal(all,rows); assert.equal(tab,url); assert.deepEqual(types,[]);
    return [related,direct,modern,related2];
  }};
  const results = await rank(rows,url,service);
  assert.deepEqual(results,[modern,direct,related,related2,...rows.slice(0,1002)]);
  assert.deepEqual(rows,previous);
  assert.equal(await rank(rows,'brave://settings/',service),rows);
  assert.equal(await rank(rows,url,{filterCiphersForUrl:()=>Promise.reject(Error())}),rows);
  assert.equal(await rank(rows,url,{filterCiphersForUrl:()=>[]}),rows);
  console.log('Site ranking OK, 1006 results, exact and related, stable order, denied and lookalike domains, fallback');
}
async function overlay(browser,lit,theme,width){
  const page = await browser.newPage({viewport:{width,height:180},deviceScaleFactor:1.5});
  const errors = [];
  page.on('pageerror', e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const url = new URL(route.request().url());
    if (url.origin === 'https://fixture.test' && /^\/overlay\/menu-list\.(css|js|html)$/.test(url.pathname))
      return route.fulfill({path:path.join(dir,url.pathname)});
    return route.abort();
  });
  await page.goto('https://fixture.test/overlay/menu-list.html');
  const read = () => page.evaluate(()=>({
    ids: menu.ciphers?.slice(0,2).map(i=>i.id), total:menu.ciphers?.length, page:menu.currentCipherIndex,
    active:menu.shadowDom.activeElement?.tagName, has:!!el('.site-search'), height:menu.inlineMenuListContainer.offsetHeight,
    fills:messages.filter(m=>m.command==='fillAutofillInlineMenuCipher'), empty:!!el('.site-search-empty'),
    overflow:menu.inlineMenuListContainer.scrollWidth>menu.inlineMenuListContainer.offsetWidth
  }));
  const click = async target=>{
    const [x,y]=await page.evaluate(selector=>{
      const r=el(selector).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];
    },target);
    await page.mouse.click(x,y);
  };
  await page.evaluate(async ({lit,theme})=>{
    window.menu=document.querySelector('autofill-inline-menu-list');
    window.el=s=>menu.shadowDom.querySelector(s);
    window.messages=[];
    menu.postMessageToParent=m=>messages.push(m);
    window.rows=Array.from({length:1000},(_,i)=>({id:'i'+i,icon:{imageEnabled:false},name:'accounts.google.com',login:{username:'demo'+i+'@example.org'},notes:'never_search_this'}));
    rows[0].login.passkey={rpName:'Google',userName:'special-key@example.org'};
    rows[999].login.username='studio+photos@example.org';
    window.options={theme,translations:{locale:'en',passkeys:'Passkeys',passwords:'Passwords',view:'View',username:'Username',listPageTitle:'Test'},styleSheetUrl:location.origin+'/overlay/menu-list.css',authStatus:2,inlineMenuFillType:1,portKey:'fake',showPasskeysLabels:true,showAnimations:false,useLitComponents:lit,ciphers:rows};
    await menu.initAutofillInlineMenuList(options);
  },{lit,theme});
  await page.waitForTimeout(150);
  const first = await read();
  console.log({lit,theme,width,first,errors});
  const snap = label=>page.screenshot({path:path.join(root,theme+'-'+(lit?'lit':'legacy')+'-'+label+'.png')});
  if(process.argv[5]){assert(!first.has && first.total===1000);await snap('upstream');await page.close();return;}
  await snap('all');
  assert(first.has && !first.active && first.page<1000 && first.total===1000);
  assert(!first.overflow && first.height<=180);
  await click('.site-search input');
  const type = value=>page.keyboard.insertText(value);
  await type('STUDIO+photos');
  await snap('filtered');
  assert.deepEqual((await read()).ids,['i999']);
  await page.keyboard.press('Enter');
  assert.equal((await read()).fills.length,0);
  await page.keyboard.press('ArrowDown');
  assert.equal((await read()).active,'BUTTON');
  await page.keyboard.press('ArrowUp');
  assert.equal((await read()).active,'INPUT');
  await page.keyboard.press('Escape');
  assert.equal((await read()).total,1000);
  await type('never_search_this');
  assert((await read()).empty);
  await click('.site-search button');
  await type('google special-key@');
  assert.deepEqual((await read()).ids,['i0']);
  await page.keyboard.press('Escape');
  await type('studio');
  await page.evaluate(()=>menu.updateListItems({ciphers:rows}));
  assert.equal((await read()).active,'INPUT');
  await click('.fill-cipher-button, [data-fill-cipher]');
  const fills=(await read()).fills;
  assert.equal(fills.length,1);
  assert.equal(fills[0].inlineMenuCipherId,'i999');
  assert.equal(fills[0].usePasskey,false);
  await click('.site-search button');
  await page.evaluate(()=>{const list=el('.inline-menu-list-actions,[data-cipher-list-scroll]');list.scrollTop=list.scrollHeight;});
  await page.waitForTimeout(450);
  assert((await read()).page>first.page);
  await page.evaluate(()=>menu.updateListItems({ciphers:[]}));
  assert(!(await read()).has);
  await page.evaluate(()=>menu.initAutofillInlineMenuList({...options,authStatus:1,ciphers:[]}));
  assert(!(await read()).has);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('Overlay OK',lit,theme,width);
}
async function main(){
  await rankings();
  const browser=await chromium.launch({executablePath:process.argv[3]});
  try{
    for (const lit of [true,false]) for(const [theme,width] of [['dark',450],['light',265]]) await overlay(browser,lit,theme,width);
  } finally {await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
