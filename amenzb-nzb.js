function _parseItems(string) {
  const itemRegex = /<item>([\s\S]*?)<\/item>/g, items = [];
  for (const itemMatch of string.matchAll(itemRegex)) {
    const itemString = itemMatch[1], item = {};
    const enclosureMatch = itemString.match(/<enclosure url="([^"]+)"[^>]*>/);
    enclosureMatch && (item.link = enclosureMatch[1]);
    const titleMatch = itemString.match(/<title>([^<]+)<\/title>/);
    titleMatch && (item.title = titleMatch[1]);
    const nzbnameMatch = itemString.match(/<newznab:attr name="nzbname" value="([^"]+)"\/>/);
    nzbnameMatch && (item.nzbname = nzbnameMatch[1]);
    const filesMatch = itemString.match(/<newznab:attr name="files" value="([^"]+)"\/>/);
    filesMatch && (item.files = Number(filesMatch[1]));
    items.push(item);
  }
  return items;
}

function _findByName(string, name, files) {
  const items = _parseItems(string);
  const nameWithoutExt = name.replace(/\.[^.]+$/, "");
  return (items.find(item => item.nzbname?.includes(name) && item.files >= files) || items.find(item => item.title?.includes(name) && item.files >= files) || items.find(item => item.nzbname?.includes(nameWithoutExt) && item.files >= files) || items.find(item => item.title?.includes(nameWithoutExt) && item.files >= files))?.link?.replaceAll("&amp;", "&");
}

export default new class AmeNZB {
  url=atob("aHR0cHM6Ly9hbWVuemIubW9lL2FwaT8=");
  async batch({hash, name, files, fetch: fetchFn}, options) {
    if (!navigator.onLine || !options?.ameapi) return;
    const search = new URLSearchParams({ apikey: options.ameapi, t: "search", info_hash: hash });
    const res = await fetchFn(this.url + search.toString());
    if (!res.ok) return;
    const enclosureMatch = (await res.text()).match(/<enclosure url="([^"]+)"[^>]*>/);
    if (enclosureMatch) return enclosureMatch[1].replaceAll("&amp;", "&");
    const stringSearch = new URLSearchParams({ apikey: options.ameapi, t: "search", q: name });
    const stringRes = await fetchFn(this.url + stringSearch.toString());
    return stringRes.ok ? _findByName(await stringRes.text(), name, files.length) : void 0;
  }
  async single({hash, file, fetch: fetchFn}, options) {
    if (!navigator.onLine || !options?.ameapi) return;
    const search = new URLSearchParams({ apikey: options.ameapi, t: "search", info_hash: hash });
    const res = await fetchFn(this.url + search.toString());
    if (!res.ok) return;
    const enclosureMatch = (await res.text()).match(/<enclosure url="([^"]+)"[^>]*>/);
    if (enclosureMatch) return enclosureMatch[1].replaceAll("&amp;", "&");
    const stringSearch = new URLSearchParams({ apikey: options.ameapi, t: "search", q: file });
    const stringRes = await fetchFn(this.url + stringSearch.toString());
    return stringRes.ok ? _findByName(await stringRes.text(), file, 1) : void 0;
  }
  async test() {
    try {
      const {ok} = await fetch(this.url);
      if (!ok) throw new Error(`Failed to load data from ${this.url}! Is the site down?`);
      return !0;
    } catch (error) {
      throw new Error(`Could not reach ${this.url}! Does the site work in your region? Try enabling DoH or using a VPN.`);
    }
  }
};
