'use strict';
// Saved methods only. Never fetch, decrypt or stringify a credential.
function savedMethods(cipher, utils) {
  if (!cipher || utils.decryptionFailure(cipher) || !utils.getLogin(cipher)) return null;
  const key = utils.hasFido2Credentials(cipher);
  const password = utils.hasCopyableValue(cipher, 'password');
  if (key && password) return 'Passkey + Password';
  return key ? 'Passkey' : password ? 'Password' : null;
}

function patch(popup, once) {
  // Angular update instructions consume one additional binding slot per row.
  // Shift the pure i18n pipe cache past it in both compiled templates.
  for (const [fn, decls, vars, pipe, row, name, next, parent] of [
    ['yle',20,17,13,'n.cipher','n.cipher.name','n.cipher.organization',''],
    ['ice',17,18,14,'n','n.name','n.organization','3'],
  ]) {
    const start = 'function '+fn+'(e,t){';
    const end = popup.indexOf('}function ', popup.indexOf(start)) + 1;
    const template = popup.slice(popup.indexOf(start), end);
    const local = 'const n=t.$implicit,r=F.XpG('+parent+')';
    let updated = once(template, local+';', local+',method=savedMethods('+row+',r.CipherViewLikeUtils);');
    updated = once(updated, 'F.brH(2,'+pipe+',', 'F.brH(2,'+(pipe+1)+',');
    updated = once(updated, '?null:e.username))', '?null:e.username)+(method?" · "+method:""))');
    updated = once(updated, 'F.JRh('+name+'),F.R7$(2),F.vxM((i='+next,
      'F.JRh('+name+'),F.R7$(),F.BMQ("data-saved-methods",method),F.R7$(),F.vxM((i='+next);
    popup = once(popup,template,updated);
    const count = ','+fn+','+decls+',';
    popup = once(popup,count+vars+',',count+(vars+1)+',');
  }
  return once(popup,'function yle(e,t){',savedMethods.toString()+'\nfunction yle(e,t){');
}
module.exports = {savedMethods,patch};
