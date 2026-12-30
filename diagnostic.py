"""Use only on a disposable export of 84172cd22 with an existing clean bundle."""
from pathlib import Path
import subprocess
import sys

mode=sys.argv[1]
assert mode in ('trace','strict','renew')
files={}
def inject(path,anchor,body):
    p=Path('src')/path
    s=p.read_text()
    files.setdefault(p,s)
    assert s.count(anchor)==1,anchor
    p.write_text(s.replace(anchor,body+'\n'+anchor))

try:
    inject('cli/named-listings.ts','  if (!quote || isQuoteStaleForCurrentSession(quote)',"""
  ;((globalThis as any).awTrace ??= []).push({event:"verify",key:choice.key,search:found.result.symbol,
    quote:quote?.symbol,venue:quote?.listingExchangeName,currency:quote?.currency,price:quote?.price,
    type:quote?.instrumentType,stale:quote?.stale,expired:isQuoteStaleForCurrentSession(quote),
    valid:!!quote && verifiedListing(choice,found,quote)})""")
    inject('sources/provider-router/financial-routes.ts','    if (providerQuote) {\n      return providerQuote.value;',"""
    if(ticker.startsWith("600519")) ((globalThis as any).awTrace ??= []).push({event:"route",ticker,forceRefresh,
      provider:providerQuote?.value.price,cached:cached?.value.price,failed:misses.failure!==undefined,
      lastKnown:misses.lastKnownQuote?.price})"""+("""
    if(ticker.startsWith("600519") && forceRefresh && !providerQuote) throw new Error("Diagnostic: no successful refresh");""" if mode in ('strict','renew') else ''))
    if mode=='renew':
        inject('sources/provider-router/search.ts','    const cached = this.searchCache.get(cacheKey);',"""
    if (query.includes('600519')) this.searchCache.delete(cacheKey);""")
    subprocess.run(['bun','scripts/build-web.ts','--out',mode],check=True)
finally:
    for p,original in files.items():
        p.write_text(original)
