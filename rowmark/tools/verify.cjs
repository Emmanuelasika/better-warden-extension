const path=require('node:path');
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const root=path.join(__dirname,'..');
const pw=process.argv[2]?path.resolve(process.argv[2]):require.resolve('playwright');
const head=process.argv[3]||require(pw).chromium.executablePath();
const full=process.argv[4]||head;
const original=fs.readFileSync(path.join(root,'.cache','fixture-path'),'utf8');
function test(file,...args) {
  execFileSync(process.execPath,['tools/'+file+'.cjs',...args],{cwd:root,stdio:'inherit',timeout:150000});
}
test('methods-test','staged');
for(const name of ['test','more','passkey-test','methods-preview']) test(name,pw,head,'staged');
test('test',pw,head,'staged',original);
test('smoke',pw,full,'staged');
