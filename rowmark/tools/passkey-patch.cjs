const conditionalSuggestion = require('./conditional.cjs');
module.exports = function passkeyPatch(pin, once) {
    const pageFile = 'content/fido2-page-script.js';
    const contentFile = 'content/fido2-content-script.js';
    const page = pin(pageFile, '7c330eb16d567ac71a8eab0ec4695b6198f27466ebae65df05b6dddfc54391d4');
    const content = pin(contentFile, '5aa78d9e0a21e683bf92446117dbad0ec86ec7825e2d17e3062b8e307d459ee3');
    const start = page.indexOf('            const abortSignal = ', page.indexOf('function getWebAuthnCredential(options)'));
    const end = page.indexOf('\n            try {\n                const response = yield messenger.request({', start);
    const old = page.slice(start, end);
    if (start<0 || end<0 || !old.includes('options.mediation === "conditional"') ||
        !old.includes('browserResponse(internalAbortControllers[1])')) throw Error('Conditional block missing');
    const replacement = [
        '            const fallbackSupported = browserNativeWebauthnSupport;',
        '            if (options.mediation === "conditional") {',
        '                return yield (' + conditionalSuggestion.toString() + ')(options, messenger, MessageTypes, WebauthnUtils);',
        '            }',
    ].join('\n');
    // Keep Bitwarden's existing cancellation handler attached until the
    // pending conditional request completes. Its finally runs too early
    // when the request promise is returned without awaiting it.
    const handler = '                    return handleCredentialGetRequestMessage(requestId, message.data);';
    const wait = '                    if (message.data?.mediation === "conditional") return yield handleCredentialGetRequestMessage(requestId, message.data);';
    return {[pageFile]:once(page,old,replacement),[contentFile]:once(content,handler,wait+'\n'+handler)};
};
