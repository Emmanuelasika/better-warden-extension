const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const dir=path.join(__dirname,'..',process.argv[4]||'extension');
const read=f=>fs.readFileSync(path.join(dir,f),'utf8');
const bg=read('background.js'), app=read('assets/popup/app.js');
function part(str,a,b) {
 const i=str.indexOf(a), j=str.indexOf(b,i+a.length);
 assert(i>=0 && j>i,a);
 return str.slice(i,j);
}
const service = Function('rx','fy','return new class {' + part(bg,'sortCiphersByLastUsed(e,t){','softDelete(e,t){')+'}')(
 {getLogin:e=>e.login,getType:e=>e.type},{Login:1});
service.i18nService={collator:new Intl.Collator('en')};
const fake=(name,n)=>({id:name,name:'accounts.google.com',type:1,login:{username:name+'@example.org',matchesUri:()=>true},localData:n?{lastUsedDate:n}:null,icon:{imageEnabled:false}});
const list=[fake('alex'),fake('bea',2),fake('drew'),fake('zoe',3),fake('chris',2)];
const picker={ciphers:list,cipherService:service,passkeyAction:1,url:'https://accounts.google.com',getEquivalentDomains:async()=>[],accountService:{},searchService:{isSearchable:()=>true,searchCiphers:()=>list},searchText:'example'};
const initial=part(app,'this.displayedCiphers=this.ciphers.filter(n=>n.login.matchesUri(t,i)&&lh.cipherHasNoOtherPasskeys',',this.passkeyAction=F1.Register');
Function('t','i','lh','e',initial).call(picker,picker.url,[],{cipherHasNoOtherPasskeys:x=>x.id!=='bea'},{});
assert.deepEqual(picker.displayedCiphers.map(c=>c.id),['zoe','chris','alex','drew']);
const runGen=async (self,_,__,fn)=>{
 const gen=fn.call(self);let next=gen.next();while(!next.done)next=gen.next(await next.value);return next.value;
};
const methods=Function('d1','F1','b','Ko','return new class {'+part(app,'setDisplayedCiphersToAllDomainMatch(){','abort(e){this.unload')+'}')(runGen,{Register:1},{_:()=>1},{F6:()=>1});
const sorted=['zoe','bea','chris','alex','drew'];
const promptOrder=part(bg,'(yield this.fillCipherPolicy.ciphersForIds(n,e,xF.SavePrompt))','.map(e=>{const t=l(e.organizationId)');
async function verifyPickers(){
 for(const method of ['search','setDisplayedCiphersToAllDomainMatch']){
    await methods[method].call(picker);
    assert.deepEqual(picker.displayedCiphers.map(x=>x.id),sorted);
 }
 picker.passkeyAction=2;
 await methods.search.call(picker);
 assert.deepEqual(picker.displayedCiphers,list);
 console.log('Save passkey: recent, ties, unused, eligibility, query and clear OK');
 const entries=await runGen({fillCipherPolicy:{ciphersForIds:()=>list},cipherService:service},null,null,
    Function('return function*(){const n=0,e=[],xF={};return '+promptOrder+'}')());
 assert.deepEqual(entries.map(c=>c.id),sorted);
 return entries;
}
const pair=require('./pair.cjs');
async function checkForm(page){
 await page.setContent('<form><input type=password name=old autocomplete=current-password value="unchanged"><input type=password name=Passwd aria-label="New password" autocomplete=new-password><input type=password name=PasswdAgain aria-label="Confirm new password"></form><form><input type=password name=confirmPassword></form>');
 const fields=await page.evaluate(()=>Array.from(document.querySelectorAll('input'),(el,i)=>({htmlName:el.name,opid:'f'+i,tagName:'input',type:el.type,autoCompleteType:el.autocomplete,form:el.form===document.forms[0]?'form1':'form2',value:el.value,viewable:!!el.offsetWidth,'label-aria':el.ariaLabel})));
 const select=(group,focus='f1')=>pair([{frameId:2,details:{fields:group}},{frameId:0,details:{fields:group}}],{frameId:0,focusedFieldOpid:focus,focusedFieldForm:'form1'},f=>f.opid==='f1','new',false);
 const selected=select(fields);
 assert.equal(selected.length,1);assert.equal(selected[0].frameId,0);
 assert.deepEqual(selected[0].details.fields.map(f=>f.opid),['f1','f2']);
 for(const change of [{disabled:true},{viewable:false},{readonly:true},{'aria-hidden':true},{form:'other'},{value:'existing'},{autoCompleteType:'current-password'},{type:'text'},{htmlName:'other','label-aria':'Access code'}]){
  assert.equal(select([fields[1],{...fields[2],...change}])[0].details.fields.length,1);
 }
 for(const htmlName of ['confirmPassword','password_confirmation','PasswdAgain','repeat_password']){
  assert.equal(select([fields[1],{...fields[2],htmlName,'label-aria':''}])[0].details.fields.length,2);
 }
 const generate=part(bg,'generateLoginFillScript(e,t,i,r){','generateCardFillScript(e,t,i,r){');
 const helpers=[part(bg,'static loadPasswordFields(e,t,i,r,n,a){','isRegistrationPasswordField(e,t){'),part(bg,'static fillByOpid(e,t,i){','static forCustomFieldsOnly'),part(bg,'static setFillScriptForFocus(e,t){','static fillByOpid'),part(bg,'static fieldHasDisqualifyingAttributeValue(e){','static collectExcludedPasswordFieldIds')].join('\n');
 const generator=Function('cq','HB','rq','HF','return class uq {'+helpers+generate+'}')(runGen,{FieldIgnoreList:[]},()=>false,101);
 const instance=new generator();
 instance.isRegistrationPasswordField=(d,f)=>f.opid==='f1';
 instance.requiresInsecurePageConfirmation=instance.inUntrustedIframe=()=>false;
 const script={script:[]};
 await instance.generateLoginFillScript(script,selected[0].details,{},{
   cipher:{login:{password:'synthetic-fixture'}},inlineMenuFillType:101,focusedFieldOpid:'f1',fillNewPassword:true
 });
 const ops=script.script.filter(op=>op[0]==='fill_by_opid');
 assert.deepEqual(ops.map(o=>o[1]),['f1','f2']);
 assert.deepEqual(await page.evaluate(ops=>{
   const els=document.querySelectorAll('input');
   for(const [,opid,v] of ops)els[Number(opid.slice(1))].value=v;
   return [...els].map(el=>el.value);
 },ops),['unchanged','synthetic-fixture','synthetic-fixture','']);
 console.log('Change password: generated fill operations for new and confirm only, current and unrelated unchanged, negative cases OK');
}
async function run(){
 const entries=await verifyPickers();
 const {chromium}=require(process.argv[2]||'playwright');
 const browser=await chromium.launch({executablePath:process.argv[3]});
 try{
   const page=await browser.newPage({viewport:{width:442,height:290},deviceScaleFactor:1.5});
   await checkForm(page);
   const errors=[];
   page.on('pageerror',err=>{errors.push(err.message);console.log(err.message)});
   await page.route('**/*',r=>{
     const url=new URL(r.request().url());
     return url.origin==='https://fixture.test'&&/^\/notification\/bar\.(js|css|html)$/.test(url.pathname)?r.fulfill({path:path.join(dir,url.pathname)}):r.abort();
   });
   await page.addInitScript(data=>{
     window.updates=[];
     window.chrome ??= {}; window.chrome.i18n={getMessage:key=>({notificationChangeSave:'Update',updateLogin:'Update existing login'}[key]||key)};
     window.chrome.runtime={sendMessage:(msg,cb)=>{
       if(msg.command==='bgSaveCipher')updates.push(msg.cipherId);
       cb?.(msg.command==='bgGetDecryptedCiphers'?data:[]);
     }};
   },JSON.parse(JSON.stringify(entries)));
   await page.goto('https://fixture.test/notification/bar.html?parentOrigin=https://fixture.test');
   await page.evaluate(()=>window.postMessage({command:'initNotificationBar',initData:{type:'change',theme:'dark'}},location.origin));
   const field=page.locator('input[type=search]');
   await field.waitFor({timeout:3000});
   await page.screenshot({path:path.join(dir,'..','update.png')});
   assert.equal(await page.getByText('zoe@example.org',{exact:true}).count(),1);
   await field.fill('drew');
   await page.getByText('zoe@example.org',{exact:true}).waitFor({state:'hidden'});
   await page.locator('input[type=search]').evaluate(el=>el.closest('header')?.blur());
   await page.screenshot({path:path.join(dir,'..','update-filtered.png')});
   await field.fill('NO MATCH');
   await page.getByText('No matching accounts').waitFor({timeout:1500});
   await field.press('Escape');
   await field.fill('GOOGLE DREW');
   const button=page.locator('[class*="notification-body-"] button');
   assert.equal(await button.count(),1);
   await button.click({timeout:1500});
   assert.deepEqual(await page.evaluate(()=>updates),['drew']);
   assert.deepEqual(errors,[]);
   console.log('Update existing login: sorted, search, empty state, clear, filtered update sent to correct fake ID');
 } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
