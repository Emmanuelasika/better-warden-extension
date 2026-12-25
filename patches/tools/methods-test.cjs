const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.join(__dirname,'..',process.argv[2]||'staged');
const code = fs.readFileSync(path.join(root,'assets/popup/app.js'),'utf8');
const lib = code.split('61325:function')[1].split('},24072:function')[0];
const req = id => id===51661 ? {gC:{Login:1,Card:3}} : {};
req.d = (_,exports)=>{req.utils=exports.n};
Function('return function'+lib+'}')()({}, {},req);
const utils=req.utils();
const fn = code.slice(code.indexOf('function savedMethods('),code.indexOf('function yle('));
const fixtures=[
 [{type:1,login:{password:'dummy'}},'Password'],
 [{type:1,login:{fido2Credentials:[{}]}},'Passkey'],
 [{type:1,login:{fido2Credentials:[{}],password:'dummy'}},'Passkey + Password'],
 [{type:1,login:{username:'demo'}},null],
 [{type:{login:{fido2Credentials:[{}]}},copyableFields:['LoginPassword']},'Passkey + Password'],
 [{type:{login:{}},copyableFields:['LoginPassword']},'Password'],
 [{type:{login:{fido2Credentials:[{}]}},copyableFields:[]},'Passkey'],
 [{type:3},null],
 [{type:1,login:{password:'dummy'},decryptionFailure:true},null]
];
for(const [name,index,pipe] of [['ice',7,14],['yle',9,13]]){
 const template=code.split('function '+name+'(e,t){')[1].split('}function ')[0];
 const render=Function('F',fn+'return function(e,t){'+template+'}');
 let cursor,attr,title;
 const chain=()=>chain;
 const parent={CipherViewLikeUtils:utils,i18nService:{},cipherItemTitleKey:()=>()=>'',showFillTextOnHover:()=>false,showLaunchButton:()=>false,showAutofillInMenu:()=>false,showViewInMenu:()=>false};
 const run=render({XpG:()=>parent,R7$:(step=1)=>cursor+=step,HbH:chain,Y8G:(k,v)=>{if(k==='appA11yTitle')title=v;return chain},JRh:chain,vxM:chain,brH:(p,offset)=>{assert.equal(offset,pipe+1);return 'Fill'},BMQ:(k,v)=>{assert.equal(cursor,index);assert.equal(k,'data-saved-methods');attr=v}});
 for(const [cipher,expected] of fixtures){
   cursor=0;
   run(2,{$implicit:name==='ice'?cipher:{cipher,actions:{}}});
   assert.equal(attr,expected);
   assert.equal(title,expected?'Fill · '+expected:'Fill');
 }
 console.log(name, 'packaged row bindings verified');
}
