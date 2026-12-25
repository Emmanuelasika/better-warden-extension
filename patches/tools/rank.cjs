// Runs in the popup only. Never expand the vault's existing search results.
module.exports = async function rankForSite(rows, url, service) {
  try {
    if (rows.length < 2 || !/^https?:\/\//i.test(url)) return rows;
    const current = new URL(url);
    const matches = new Set(await service.filterCiphersForUrl(rows, url, []));
    if (!matches.size) return rows;
    const exact = [], related = [], rest = [];
    function sameOrigin(entry) {
      // Only give an additional boost to ordinary, literal web origins.
      if (!entry?.uri || ![null, undefined, 0, 1, 2, 3].includes(entry.match)) return false;
      try {
        const value = entry.uri.trim();
        const saved = new URL(value.includes("://") ? value : "https://" + value);
        return !saved.username && !saved.password && saved.origin === current.origin;
      } catch { return false; }
    }
    for (const row of rows) {
      const login = row.type?.login ?? row.login;
      if (!matches.has(row) || !login) rest.push(row);
      else if ((login.uris ?? [login]).some(sameOrigin)) exact.push(row);
      else related.push(row);
    }
    return [...exact, ...related, ...rest];
  } catch {
    return rows;
  }
};
