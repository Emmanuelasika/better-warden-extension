// Constrain inline generation to the focused frame. This function sees field
// descriptors and never receives the generated value as an argument.
module.exports = function generationFields(pages, focus, qualifies, newQualifier, currentLogin) {
  const page = pages.find(p => p.frameId === focus?.frameId);
  if (!page || !focus?.focusedFieldOpid) return [];
  const fields = page.details.fields;
  const first = fields.find(f => f.opid === focus.focusedFieldOpid);
  if (!first) return [];
  const scope = selected => [{...page, details:{...page.details, fields:selected}}];
  if (fields.some(f => f.targeted)) {
    // Respect explicit Fill Assist rules, never infer an additional target here.
    return scope(fields.filter(f => f.targeted && f.fieldQualifier === newQualifier));
  }
  if (focus.focusedFieldForm && focus.focusedFieldForm !== first.form) return [];
  const markers = f => [f.htmlName, f.htmlID, f['label-tag'], f['label-aria'], f.placeholder, f.title]
    .filter(Boolean).map(v => String(v).toLowerCase().replace(/[^a-z0-9]/g, ''));
  const auto = (f, name) => (f.autoCompleteType || '').toLowerCase().split(/\s+/).includes(name);
  const old = f => auto(f,'current-password') || auto(f,'one-time-code') ||
    markers(f).some(v => /current|^old$|oldpass|oldpwd|previous|existing|passcode|securitycode|onetime|verifycode|otp|^pin/.test(v));
  const eligible = f => f.type === 'password' && f.viewable && !f.disabled && !f.readonly &&
    !f['aria-hidden'] && !f['aria-disabled'] && !old(f) && f.opid && f.form === first.form;
  const confirmed = f => markers(f).some(v =>
    /^(?:confirm|reenter|repeat|retype|verify)(?:your)?(?:new)?(?:password|passwd|pwd)?$|^(?:new)?(?:password|passwd|pwd)(?:confirm|confirmation|again|repeat|2)$/.test(v));
  const isNew = f => auto(f,'new-password') ||
    markers(f).some(v => /^(?:enter|choose|create)?(?:a|your)?new(?:password|passwd|pwd)$/.test(v));
  const fallback = () => scope(currentLogin || qualifies(first) || (eligible(first) && isNew(first)) ? [first] : []);
  if (!eligible(first) || confirmed(first)) return fallback();
  const after = fields.slice(fields.indexOf(first)+1).filter(f => eligible(f) && f.opid !== first.opid);
  const second = after[0];
  if (!second || after.length !== 1 || second.value || (!first.form && !confirmed(second))) return fallback();
  const pair = (isNew(first) || qualifies(first) || markers(first).some(v=>/^(?:passwd|password|pwd)$/.test(v))) &&
    (confirmed(second) || (auto(first,'new-password') && auto(second,'new-password')));
  return pair ? scope([first,second]) : fallback();
};
