// Isolated browser, dummy WebAuthn inputs, no real vault, devices, accounts or network.
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium}=require(process.argv[2]||'playwright');
const target=path.resolve(__dirname,'..',process.argv[4]||'extension','content');
async function run(){
 const browser=await chromium.launch({executablePath:process.argv[3]});
 try {
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url()==='https://fixture.test/'?
    r.fulfill({contentType:'text/html',body:'<input autocomplete="username webauthn">'}):r.abort());
  await page.goto('https://fixture.test/');
  await page.evaluate(()=>{
    window.calls=[];window.requests=[];window.aborts=[];
    window.action='ok';
    const native=method=>async opts=>{calls.push(method);return {id:'device'}};
    navigator.credentials.get=native('get');
    navigator.credentials.create=native('create');
    window.chrome??={};
    chrome.runtime={
      connect:()=>({onDisconnect:{addListener(){}}}),
      sendMessage:(msg,cb)=>{
        if(msg.command==='fido2AbortRequest'){
          aborts.push(msg.abortedRequestId);
          window.finish?.({error:{name:'AbortError'}});
          cb?.({});return;
        }
        if(!['fido2GetCredentialRequest','fido2RegisterCredentialRequest'].includes(msg.command)){cb?.(null);return;}
        requests.push({id:msg.requestId,mediation:msg.data.mediation,fallback:msg.data.fallbackSupported});
        switch(action){
          case 'hold':window.finish=cb;return;
          case 'fallback':cb({error:{fallbackRequested:true}});return;
          case 'denied':cb({error:{name:'NotAllowedError',message:'test denied'}});return;
          case 'empty':cb(null);return;
          default:cb({credentialId:'AQ',authenticatorData:'Ag',clientDataJSON:'Aw',signature:'BA',userHandle:'BQ'});
        }
      }
    };
  });
  for (const f of ['fido2-content-script.js','fido2-page-script.js']) await page.addScriptTag({path:path.join(target,f)});
  const result=await page.evaluate(async()=>{
    const result={};
    const publicKey={rpId:'fixture.test',challenge:new Uint8Array(32)};
    const request=(mediation='conditional',signal)=>navigator.credentials.get({publicKey,mediation,signal});
    const until=async predicate=>{for(let n=0;n<150;n++){if(predicate())return;await new Promise(r=>setTimeout(r,10));}throw Error('Request timed out');};
    const exercise=async()=>{
      document.querySelector('input').focus();
      result.id=(await request())?.id;
      result.options=requests[0]?.fallback;
      action='empty';result.empty=await request();
      action='fallback';result.noFallback=await request();
      action='denied';try{await request()}catch(e){result.denied=e.name}
      const before=requests.length;
      const a=new AbortController();a.abort();
      try{await request('conditional',a.signal)}catch(e){result.preAborted=e.name}
      result.early=requests.length===before;
      action='hold';const b=new AbortController();
      const p=request('conditional',b.signal).catch(e=>e.name);
      await until(()=>window.finish);
      b.abort();result.aborted=await p;
      await until(()=>aborts.length>0);
      result.cancelled=aborts.length===1 && aborts[0]===requests.at(-1).id;
      result.automaticCalls=calls.slice();
      action='fallback';result.explicit=(await request('required')).id;
      result.create=(await navigator.credentials.create({publicKey:{...publicKey,rp:{id:'fixture.test',name:'Test'},user:{id:new Uint8Array(4),name:'Test',displayName:'Test'},pubKeyCredParams:[{type:'public-key',alg:-7}]}})).id;
      result.nonPasskey=(await navigator.credentials.get({password:true})).id;
      result.calls=calls.slice();
      return result;
    };
    return Promise.race([exercise(),new Promise((_,reject)=>setTimeout(()=>reject(Error("Timeout "+JSON.stringify({result,requests,calls}))),5000))]);
  });
  assert.deepEqual(errors,[]);
  assert.deepEqual(result,{id:'AQ',options:false,empty:null,noFallback:null,denied:'NotAllowedError',preAborted:'AbortError',early:true,aborted:'AbortError',cancelled:true,automaticCalls:[],explicit:'device',create:'device',nonPasskey:'device',calls:['get','create','get']});
  console.log('PASS: no native automatic requests, Bitwarden selection OK, cancellation and permission denial preserved, device fallback on explicit sign-in and creation, other calls unchanged');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
