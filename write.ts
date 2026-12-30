// Run from an isolated source root with Bun. The only transport is a local synthetic response.
import assert from "node:assert/strict";
const src = process.cwd() + "/src/";
const {setCloudApiFetchTransport} = await import(src+"api-client/index");
const {GloomberbCloudProvider} = await import(src+"sources/gloomberb-cloud/index");
const {AssetDataRouter} = await import(src+"sources/provider-router");
const {AppPersistence} = await import(src+"data/app-persistence");
const {TickerRepository} = await import(src+"data/ticker-repository");
const {verifiedAddWithChoice,namedListings} = await import(src+"cli/named-listings");
const {resolveCounterAdd} = await import(src+"cli/counter-add");
const {addSymbol}=await import(src+"cli/symbol-rows");
const {addTickerToWatchlist}=await import(src+"portfolio/mutations");
const reports=[];
for(const kind of ["watchlist","counter"]){
  for(const overlap of [false,true]){
    const symbol=kind==="counter"?"80700":"600519";
    const exchange=kind==="counter"?"HKEX":"SSE";
    const name=kind==="counter"?"腾讯控股-R":"贵州茅台";
    const db=process.env.GLOOMBERB_HOME+"-"+kind+"-"+overlap+".sqlite";
    const persistence=new AppPersistence(db);
    const store=new TickerRepository(persistence.tickers);
    const cloud=new GloomberbCloudProvider();
    const router=new AssetDataRouter(null,[cloud],persistence.resources);
    let phase="preview";
    const calls=[];
    const hold=Promise.withResolvers<void>();
    setCloudApiFetchTransport(async url=>{
      const path=new URL(url).pathname;
      const info={symbol,exchange,currency:"CNY",type:"EQUITY",name};
      if(path.endsWith("/search")) return Response.json({status:"success",data:[info]});
      if(!path.endsWith("/quote")) throw Error(path);
      const when=phase;
      calls.push(when);
      if(when==="ambient") await hold.promise;
      if(when==="confirm") return Response.json({status:"retryable_error",message:"unavailable"},{status:503});
      const price={preview:111,ambient:123,retry:222}[when];
      return Response.json({status:"success",data:{...info,exchangeName:exchange,listingExchangeName:exchange,
         instrumentType:"EQUITY",price,lastUpdated:Date.now(),change:1,changePercent:1}});
    });
    const choice=kind==="counter"?null:(await namedListings(name,new Map(),router)).choices[0];
    async function check(){
      if(kind==="counter"){
        const answer=await resolveCounterAdd(name,store,router);
        return answer && !answer.error ? answer.quote?.price??true : null;
      }
      const result=await verifiedAddWithChoice(choice,store,router,kind,"main");
      return result?.quote.price??null;
    }
    const preview=await check();
    assert.ok(preview);
    phase="ambient";
    const ambient=cloud.getQuote(symbol,exchange);
    for(let i=0;i<100&&!calls.includes("ambient");i++) await Bun.sleep(5);
    assert.ok(calls.includes("ambient"));
    if(!overlap){hold.resolve();await ambient}
    phase="confirm";
    const pending=addSymbol(name,{
      store, dataProvider:router, target:{kind:"watchlist",id:"mine"},
      add:row=>addTickerToWatchlist(row,"mine")
    });
    await Bun.sleep(250);
    hold.resolve();
    const confirmation=(await pending).row.status;
    const background=await ambient;
    persistence.close();
    const reopened=new AppPersistence(db);
    const rows=await new TickerRepository(reopened.tickers).loadAllTickers();
    const saved=rows.map(({metadata:m})=>[m.ticker,m.exchange,m.currency,m.watchlists]);
    reopened.close();
    const report={kind,overlap,preview,ambient:background.price,confirmation,calls,saved};
    console.log(JSON.stringify(report));
    reports.push(report);
  }
}
await Bun.write(import.meta.dir+"/"+Bun.argv[2]+".json",JSON.stringify(reports,null,2));
