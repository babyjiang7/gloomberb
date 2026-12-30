import {mkdirSync} from 'node:fs'
import rows from './quotes.json'
import {panes} from './layout.json'
const root=process.cwd(),{MODE,WIDTH,OUT,W}=process.env
const width=Number(WIDTH), out=OUT+'/'+MODE+'-'+width
mkdirSync(out)
const {launchBrowser,evaluate,waitFor,sleep}=await import(root+'/scripts/pane-chrome/browser.ts')
const {createReplay,serveWebApp,routeDirectReads,loadLayout,key,shot}=await import(root+'/scripts/pane-chrome/web-app.ts')
const replay=createReplay(out+'/offline',{offline:true})
const original=replay.read.bind(replay)
const all=rows.map(([symbol,exchange,currency,type,name,price,cn])=>({symbol,exchange,currency,type,name,price,cn}))
let state='offline',current='',requests=[],frames=[]
const fixture=data=>({status:200,type:'application/json',bytes:new TextEncoder().encode(JSON.stringify({status:'success',stale:state==='stale',data}))})
replay.read=async(label,load)=>{
 if(!/^GET \/api\/market\/(search|quote)\?/.test(label))return original(label,load)
 const url=new URL(label.slice(4),'http://localhost'),q=(url.searchParams.get('q')||url.searchParams.get('symbol')||'').normalize('NFKC')
 const code=q.split(/[:.]/)[0],venue=url.searchParams.get('exchange')||q.split(':')[1]
 let hit=all.filter(x=>x.symbol===code||x.cn===q||x.name===q)

 if(venue)hit=hit.filter(x=>x.exchange===venue)
 if(code!=='600519' && q!=='贵州茅台')return original(label,load)
 const search=url.pathname.endsWith('/search')
 const record=(body,status=200)=>{
   requests.push({current,state,label,body,status})
   return {status,type:'application/json',bytes:new TextEncoder().encode(JSON.stringify(body))}
 }
 if(state==='offline'||!hit.length){
   const raw=await original(label,load)
   requests.push({current,state,label,status:raw?.status,body:raw?.bytes?new TextDecoder().decode(raw.bytes).slice(0,160):null})
   return raw
 }
 if(search)return record({status:'success',data:hit.map(({symbol,exchange,currency,type,name})=>({symbol,exchange:state==='wrongSearch'?'SZSE':exchange,currency,type,name,providerId:'fixture'}))})
 if(state==='http503')return record({status:'retryable_error',message:'temporary'},503)
 if(state==='noData')return record({status:'no_data',data:null})
 const x=hit[0]
 const exchange=state==='falsevenue'?'SZSE':x.exchange
 return record({status:'success',data:{symbol:state==='badSymbol'?'600036':x.symbol,
    exchangeName:exchange,listingExchangeName:exchange,instrumentType:state==='badType'?'ETF':x.type,
    name:x.name,currency:state==='quoteFX'?'USD':x.currency,price:state==='preview'?111:222,
    stale:state==='staleQuote',lastUpdated:await replay.clock(),change:.13,changePercent:.43}})
}
const app=serveWebApp(W+'/'+MODE,replay)
const browser=await launchBrowser('discover',width,800,{profileDir:W+'/browser-'+MODE+'-'+WIDTH})
const {cdp}=browser,panel='[data-gloom-role=command-bar-panel]'
const enter=()=>key(cdp,'Enter','Enter',13)
async function begin(id,seed={}){
 current=id
 const hook=await cdp.send('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{
 const save=Storage.prototype.setItem;
 window.rowWrites=[];
 let init=false;
 Storage.prototype.setItem=function(k,v){
  if(!init&&k==='gloomberb.web.config.v1'){
   init=true;v=JSON.stringify({...JSON.parse(v),language:'zh-CN',timezone:'Asia/Shanghai',...(${id==='empty'}?{watchlists:[],portfolios:[]}:{})})
   save.call(this,'gloomberb.web.tickers.v1',JSON.stringify(${JSON.stringify(seed)}))
  }
  if(k==='gloomberb.web.tickers.v1')window.rowWrites.push(JSON.parse(v))
  return save.call(this,k,v)
 }
 })()`})
 await cdp.send('Emulation.setDeviceMetricsOverride',{width,height:800,deviceScaleFactor:1,mobile:false})
 await loadLayout(cdp,app.url,replay,structuredClone(panes.watch),'test-watch',{freshResources:true,onboardingComplete:true})
 await cdp.send('Page.removeScriptToEvaluateOnNewDocument',{identifier:hook.identifier})
 await sleep(600);await capture(id+'-before')
}
async function query(q){
 if(!await evaluate(cdp,`!!document.querySelector('${panel}') && document.activeElement.matches("input,textarea")`)){
  await key(cdp,'p','KeyP',80,2)
  if(!await waitFor(cdp,`!!document.querySelector('${panel}') && document.activeElement.matches("input,textarea")`,3000))throw Error('focus '+q)
 }
 await evaluate(cdp,'document.activeElement.select()')
 await cdp.send('Input.insertText',{text:q});await sleep(800)
}
async function capture(tag){
 const item=await evaluate(cdp,`(()=>{
 const p=document.querySelector('${panel}'),c=JSON.parse(localStorage.getItem('gloomberb.web.config.v1')||'{}')
 return {audit:globalThis.awTrace,language:c.language,input:document.activeElement.value,panel:p?.innerText,selected:p?.querySelector('[data-command-bar-row-selected]')?.innerText,
  text:document.body.innerText,panes:c.layout?.instances?.map(x=>[x.paneId,x.binding,x.params]),
  writes:window.rowWrites,records:{rows:JSON.parse(localStorage.getItem('gloomberb.web.tickers.v1')||'{}'),books:c.portfolios,lists:c.watchlists,alerts:c.alerts,plugin:c.pluginConfig?.alerts}}
 })()`)
 const row={tag,width,state,requestCount:requests.length,...item};frames.push(row)
 await Bun.write(out+'/results.json',JSON.stringify(frames,null,2))
 await Bun.write(out+'/requests.json',JSON.stringify(requests,null,2))
 await shot(cdp,null,out+'/'+tag+'.png','png')
 console.log(tag,item.language,item.selected?.slice(0,55).replaceAll('\n',' '),Object.keys(item.records.rows).length)
}
async function reload(){
 const loaded=cdp.once('Page.loadEventFired');await cdp.send('Page.reload',{ignoreCache:true});await loaded;await sleep(800)
}
const escape=async()=>{await key(cdp,'Escape','Escape',27);await sleep(360)}
try{
 await routeDirectReads(cdp,replay)

 for(const id of MODE==='renew'?['valid','wrongSearch','falsevenue','offline','cancel']:['valid','falsevenue','offline','quoteFX','badType','staleQuote','badSymbol','http503','noData','wrongSearch','coldVenue','cancel']){
   state=id==='coldVenue'?'falsevenue':'preview'
   await begin(id)
   await query('加入自选 贵州茅台')
   await capture(id+'-root')
   await enter()
   await sleep(1200)
   await capture(id+'-action')
   state=id
   if(id==='cancel')await escape()
   else if(id!=='coldVenue')await enter()
   await sleep(1250)
   await capture(id+'-end')
   await reload()
   await capture(id+'-reload')
 }
}finally{await browser.close();app.stop()}
