'use strict';
const fs = require('node:fs');
const {join,resolve} = require('node:path');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const pin = require('../upstream.json');
const root = join(__dirname, '..');
const cache = join(root,'.cache');
const file = 'oss-dist-chrome-'+pin.version+'.zip';
const tag = 'browser-v'+pin.version;
const run = (bin,args)=>execFileSync(bin,args,{cwd:root,stdio:'inherit'});
if (!/^\d+\.\d+\.\d+$/.test(pin.version)) throw Error('Invalid release');
if (process.argv[2]==='--check') {
  const versions=execFileSync('git',['ls-remote','--tags','--refs','https://github.com/bitwarden/clients.git','refs/tags/browser-v*'],{encoding:'utf8'})
    .trim().split('\n').map(l=>l.split('refs/tags/')[1]).filter(t=>/^browser-v\d+\.\d+\.\d+$/.test(t))
    .sort(new Intl.Collator('en',{numeric:true}).compare);
  const latest=versions.at(-1);
  if (!latest) throw Error('No browser tags found');
  console.log({tested:tag,latestTag:latest});
  if (latest!==tag) process.exitCode=2;
} else {
  const archive = process.argv[2]?resolve(process.argv[2]):join(cache,file);
  fs.mkdirSync(cache,{recursive:true});
  if (!process.argv[2] && !fs.existsSync(archive)) {
    run('curl',['--fail','--location','--proto','=https','--output',archive,
      'https://github.com/bitwarden/clients/releases/download/'+tag+'/'+file]);
  }
  const hash=createHash('sha256').update(fs.readFileSync(archive)).digest('hex');
  if (hash!==pin.sha256) throw Error('Archive does not match the reviewed release. Check '+archive);
  const input=fs.mkdtempSync(join(cache,'oss-'));
  run('tar',['-xf',archive,'-C',input]);
  run(process.execPath,['tools/build.cjs',input,'--stage']);
  fs.writeFileSync(join(cache,'fixture-path'),input);
}
