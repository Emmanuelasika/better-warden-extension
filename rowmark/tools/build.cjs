const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const rank = require('./rank.cjs');
const source = fs.realpathSync(process.argv[2]);
const output = path.join(__dirname, '..', process.argv[3] === '--stage' ? 'staged' : 'extension');
const read = file => fs.readFileSync(path.join(source, file), 'utf8');
const tool = file => fs.readFileSync(path.join(__dirname, file), 'utf8').replace(/^\uFEFF/, '').trimEnd();
const manifest = JSON.parse(read('manifest.json'));
if (manifest.version !== '2026.11.2' || source.toLowerCase() === output.toLowerCase()) throw Error('Wrong source');
if (fs.existsSync(output)) throw Error('Output already exists. Move the previous build before rebuilding.');
function pin(file, sha) {
    const bytes = fs.readFileSync(path.join(source, file));
    if (crypto.createHash('sha256').update(bytes).digest('hex') !== sha) throw Error('Unsupported file ' + file);
    return bytes.toString('utf8');
}
function once(text, anchor, replacement) {
    if (text.split(anchor).length !== 2) throw Error('Ambiguous patch ' + anchor);
    return text.replace(anchor, () => replacement);
}
let popup = pin('assets/popup/app.js', 'f58cbdabf5ececd75c0ec1f4daf0e555ffd5e66ca13fe694725de1d29f895901');
const popupCss = pin('popup/main.css', '586e84d0083071a43f176ee929d2e2c13c724df36984f7defaa792ce646354f7');
popup = require('./methods.cjs').patch(popup, once);
let menu = pin('overlay/menu-list.js', 'a84374d4c1b447155085acb8021583316d4720507f165ededc5ce8bb7076963b');
const css = pin('overlay/menu-list.css', '9085402b154c52eb3b8daa4caa710c1a21ed9a0eb3a76ac529e5a267abb210c5');
// Reuse the site's native matching policy. switchMap discards older lookups on tab/query changes.
popup = once(popup, 'this.filteredCiphers$=this._filteredCipherList$.pipe((0,vi.t)({refCount:!1,bufferSize:1})),',
    'this.filteredCiphers$=(0,Xi.z)([this._filteredCipherList$,this._hasSearchText,this.vaultPopupAutofillService.currentAutofillTab$]).pipe(' +
    '(0,fi.n)(([rows,active,tab])=>active&&tab?.url?(' + rank.toString() +
    ')(rows,tab.url,this.cipherService):(0,Ii.of)(rows)),(0,vi.t)({refCount:!0,bufferSize:1})),');
menu = once(menu, [
    '        this.ciphers = this.getFilteredCiphersForTotpField(ciphers);',
    '        this.currentCipherIndex = 0;',
    '        this.showInlineMenuAccountCreation = showInlineMenuAccountCreation;',
    '        this.resetInlineMenuContainer();'
].join('\n'), tool('inline.txt'));
menu = once(menu, '    resetInlineMenuContainer() {', '    resetInlineMenuContainer(keepSearch = false) {');
menu = once(menu, '            this.inlineMenuListContainer.innerHTML = "";', [
    '            clearTimeout(this.cipherListScrollDebounceTimeout);',
    '            this.cipherListScrollIsDebounced = false;',
    '            this.lastPasskeysListItemHeight = this.passkeysHeadingHeight = this.ciphersListHeight = 0;',
    '            this.passkeysHeadingElement = this.loginHeadingElement = this.lastPasskeysListItem = undefined;',
    '            if (keepSearch) {',
    '                for (const child of [...this.inlineMenuListContainer.children]) {',
    '                    if (child !== this.siteSearchBar) child.remove();',
    '                }',
    '            } else {',
    '                this.siteSearchControls?.keys.abort();',
    '                this.siteSearchBar = this.siteSearchItems = this.siteSearchControls = undefined;',
    '                this.inlineMenuListContainer.innerHTML = "";',
    '            }',
].join('\n'));
let background = pin('background.js', '42efec7a5d9f99bd43575993dccc3f9f25fc0c13e12b521a0f0b341da1d73d22');
let bar = pin('notification/bar.js', '950f0d7c300519c8c6ff3d0ae93cd1cb3873724cfd88a97a996c29aae10b8360');
const recent = '.slice().sort((a,b)=>this.cipherService.sortCiphersByLastUsedThenName(a,b))';
const initial = 'this.displayedCiphers=this.ciphers.filter(n=>n.login.matchesUri(t,i)&&lh.cipherHasNoOtherPasskeys(n,e.userHandle))';
popup = once(popup, initial, initial + recent);
const cleared = 'this.displayedCiphers=this.ciphers.filter(i=>i.login.matchesUri(e,t))';
const searched = 'this.displayedCiphers=yield this.searchService.searchCiphers(e,null,this.searchText,this.ciphers)';
for (const anchor of [cleared,searched]) {
    popup = once(popup,anchor,'('+anchor+',this.passkeyAction===F1.Register&&(this.displayedCiphers=this.displayedCiphers'+recent+'))');
}
const queue = '(yield this.fillCipherPolicy.ciphersForIds(n,e,xF.SavePrompt))';
background = once(background,queue,queue+recent);
const barAnchor = '    const isSafari = false;\n    return lit_html_b '+String.fromCharCode(96)+'\n    <div class='+'$'+'{notificationBodyStyles({ isSafari, theme })}>';
bar = once(bar,barAnchor,barAnchor.replace('    return lit_html_b',()=>tool('update.txt')+'\n    return lit_html_b'));
const original = 'this.focusedFieldMatchesFillType(fy.Login)||(a=this.getFilteredPageDetails(a,e=>!0===e.targeted&&e.fieldQualifier===iv||this.inlineMenuFieldQualificationService.isNewPasswordField(e)));';
background = once(background,original,'a=('+require('./pair.cjs').toString()+')(a,this.focusedFieldData,f=>this.inlineMenuFieldQualificationService.isNewPasswordField(f),iv,this.focusedFieldMatchesFillType(fy.Login));if(!a[0]?.details?.fields?.length)return;');
// Both fields must still pass Bitwarden loadPasswordFields. Do not lose one
// because it was classified as registration while the other was not.
const pairGate = 'r.inlineMenuFillType===HF&&r.fillNewPassword&&!r.cipher.id&&h.length===2&&h[0].opid===r.focusedFieldOpid&&h[0].form===h[1].form';
background = once(background,'const g=p.length>0?p:m,f=r.focusedFieldOpid', 'const pairedGeneration='+pairGate+',g=pairedGeneration?h:p.length>0?p:m,f=r.focusedFieldOpid');
background = once(background,'g.forEach(e=>{f&&!k(e)||(o=e,n.push(o)', 'g.forEach(e=>{f&&!pairedGeneration&&!k(e)||(o=e,n.push(o)');


const passkeys = require('./passkey-patch.cjs')(pin,once);
delete manifest.key;
delete manifest.update_url;
manifest.name = manifest.short_name = manifest.action.default_title = 'Rowmark';
manifest.author='Rowmark contributors';
manifest.homepage_url='https://github.com/Emmanuelasika/rowmark';
manifest.description='Independent browser client with searchable autofill, recent logins and saved-method labels.';
manifest.icons = manifest.action.default_icon = {128:'rowmark.png'};
fs.cpSync(source, output, { recursive:true, filter: file => path.basename(file) !== '_metadata' && !file.endsWith('.map') });
const write = (file, content) => fs.writeFileSync(path.join(output, file), content);
fs.copyFileSync(path.join(__dirname,'../docs/rowmark.png'),path.join(output,'rowmark.png'));
write('assets/popup/app.js', popup);
write('popup/main.css', popupCss + '\n' + tool('methods.css'));
write('background.js', background);
for (const [file,code] of Object.entries(passkeys)) write(file,code);
write('notification/bar.js', bar);
write('overlay/menu-list.js', menu);
write('overlay/menu-list.css', css + '\n' + tool('inline.css'));
write('manifest.json', JSON.stringify(manifest, null, 2));
console.log('Created ' + output);
