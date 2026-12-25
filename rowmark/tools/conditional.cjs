// Called only for public-key get({mediation:"conditional"}). The existing
// interactive path still handles intentional device and security-key fallback.
module.exports = async function conditionalSuggestion(options, messenger, MessageTypes, WebauthnUtils) {
    const signal = options.signal;
    if (signal?.aborted) throw signal.reason;
    let cancel;
    const aborted = signal && new Promise((_, reject) => {
        cancel = () => reject(signal.reason);
        signal.addEventListener("abort", cancel, {once:true});
    });
    try {
        const request = messenger.request({
            type: MessageTypes.CredentialGetRequest,
            data: WebauthnUtils.mapCredentialRequestOptions(options, false),
        }, signal);
        const response = await (aborted ? Promise.race([request, aborted]) : request);
        if (signal?.aborted) throw signal.reason;
        if (response?.type !== MessageTypes.CredentialGetResponse || !response.result) return null;
        return WebauthnUtils.mapCredentialAssertResult(response.result);
    } catch (error) {
        if (signal?.aborted) throw signal.reason;
        // Never start a second automatic picker, including on a vault miss.
        if (error?.name === 'NotAllowedError') throw rehydrateDOMException(error);
        return null;
    } finally {
        if (cancel) signal.removeEventListener("abort", cancel);
    }
};
