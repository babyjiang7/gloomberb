import {mkdirSync} from 'node:fs'
import rows from './quotes.json'
import {panes} from './layout.json'
const root=process.cwd(),{MODE,WIDTH,OUT,W}=process.env
let listMode='',q='',cfg={},lang='zh-CN',book=false;const width=Number(WIDTH), out=OUT+'/'+MODE+'-'+width
mkdirSync(out)
const {launchBrowser,evaluate,waitFor,sleep}=await import(root+'/scripts/pane-chrome/browser.ts')
const {createReplay,serveWebApp,routeDirectReads,loadLayout,key,shot}=await import(root+'/scripts/pane-chrome/web-app.ts')
const replay=createReplay(out+'/offline',{offline:true})
const original=replay.read.bind(replay)
const all=rows.map(([symbol,exchange,currency,type,name,price,cn])=>({symbol,exchange,currency,type,name,price,cn}))
let state='offline',current='',requests=[],frames=[]
const fixture=data=>({status:200,type:'application/json',bytes:new TextEncoder().encode(JSON.stringify({status:'success',data}))})
replay.read=async(label,load)=>{
 if(!/^GET \/api\/market\/(search|quote)\?/.test(label))return original(label,load)
 const url=new URL(label.slice(4),'http://localhost'),q=(url.searchParams.get('q')||url.searchParams.get('symbol')||'').normalize('NFKC')
 const code=q.split(/[:.]/)[0],venue=url.searchParams.get('exchange')||q.split(':')[1]
 let hit=all.filter(x=>x.symbol===code||x.cn===q||x.name===q)
 if(state==='wrong')hit=hit.filter(x=>x.exchange==='SZSE')
 else if(venue)hit=hit.filter(x=>x.exchange===venue)
 if(state==='other-exchange'&&hit.some(x=>x.symbol==='600519'))hit=hit.map(x=>({...x,exchange:'SZSE'}))
 if(state==='discount'&&hit.some(x=>x.symbol==='600519'))hit=hit.map(x=>({...x,currency:'USD'}))
 if(state==='contract'&&hit.some(x=>x.symbol==='600519'))hit=hit.map(x=>({...x,type:'OPT'}))
 const fail=state==='offline'||!hit.length
 requests.push({current,state,label,returned:fail?[]:hit.map(x=>[x.symbol,x.exchange,x.type,x.currency,x.price])})
 if(fail)return original(label,load)
 if(url.pathname.endsWith('/search'))return fixture(hit.map(({symbol,exchange,currency,type,name})=>({symbol,exchange,currency,type,name,providerId:'fixture'})))
 const x=hit[0];return fixture({symbol:x.symbol,exchangeName:x.exchange,listingExchangeName:x.exchange,instrumentType:x.type,name:x.name,currency:x.currency,price:x.price,lastUpdated:await replay.clock(),change:.13,changePercent:.43})
}
const app=serveWebApp(W+'/bundle',replay)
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
   init=true;const c=JSON.parse(v);if(${JSON.stringify(listMode)}){const f=${JSON.stringify(book?'portfolios':'watchlists')},r=(c[f]??=(f==='portfolios'?[{id:'main',name:'Main Portfolio',currency:'CNY'}]:[{id:'watchlist',name:'Watchlist'}]))[0];if(${JSON.stringify(listMode)}==='active')r.name=${JSON.stringify(q)};else c[f].push({...r,id:'other',name:${JSON.stringify(q)}})};v=JSON.stringify({...c,language:${JSON.stringify(lang)},...(${JSON.stringify(cfg)}),timezone:'Asia/Shanghai',...(${id==='empty'}?{watchlists:[],portfolios:[]}:{})})
   save.call(this,'gloomberb.web.tickers.v1',JSON.stringify(${JSON.stringify(seed)}))
  }
  if(k==='gloomberb.web.tickers.v1')window.rowWrites.push(JSON.parse(v))
  return save.call(this,k,v)
 }
 })()`})
 await cdp.send('Emulation.setDeviceMetricsOverride',{width,height:800,deviceScaleFactor:1,mobile:false})
 await loadLayout(cdp,app.url,replay,structuredClone(book?panes.book:panes.watch),book?'test-book':'test-watch',{freshResources:true,onboardingComplete:true})
 await cdp.send('Page.removeScriptToEvaluateOnNewDocument',{identifier:hook.identifier})
 await sleep(370);await capture(id+'-before')
}
async function query(q){
 if(!await evaluate(cdp,`!!document.querySelector('${panel}') && document.activeElement.matches("input,textarea")`)){
  await key(cdp,'p','KeyP',80,2)
  if(!await waitFor(cdp,`!!document.querySelector('${panel}') && document.activeElement.matches("input,textarea")`,3000))throw Error('focus '+q)
 }
 await evaluate(cdp,'document.activeElement.select()')
 await cdp.send('Input.insertText',{text:q});await sleep(450)
}
async function capture(tag){
 const item=await evaluate(cdp,`(()=>{
 const p=document.querySelector('${panel}'),c=JSON.parse(localStorage.getItem('gloomberb.web.config.v1')||'{}')
 return {trace:window.trace,language:c.language,input:document.activeElement.value,panel:p?.innerText,selected:p?.querySelector('[data-command-bar-row-selected]')?.innerText,
  text:document.body.innerText,panes:c.layout?.instances?.map(x=>[x.paneId,x.binding,x.params]),
  writes:window.rowWrites,records:{rows:JSON.parse(localStorage.getItem('gloomberb.web.tickers.v1')||'{}'),books:c.portfolios,lists:c.watchlists,alerts:c.alerts,plugin:c.pluginConfig?.alerts}}
 })()`)
 const row={tag,width,state,requestCount:requests.length,...item};frames.push(row)
 await Bun.write(out+'/results.json',JSON.stringify(frames,null,2))
 await Bun.write(out+'/requests.json',JSON.stringify(requests,null,2))
 await shot(cdp,null,out+'/'+tag+'.png','png')
 console.log(tag,item.language,item.selected?.slice(0,55).replaceAll('\n',' '),Object.keys(item.records.rows).length)
}

const cases=[]
for(const word of ['Remove Capital','自选移除']){
 for(const kind of ['active','inactive','security']){
  cases.push([word+'-'+kind,word,kind==='security'?word:null,kind])
 }
}
try{
 await routeDirectReads(cdp,replay)
 book=MODE.includes('RP')
 cases.push(['explicit',book?'remove from portfolio':'remove from watchlist',null,'command'])
 for (const [id,queryText,owner,kind] of cases){
 q=queryText;listMode=['active','inactive'].includes(kind)?kind:''
 lang=/remove|delete/i.test(q)&&kind!=='cn'?'en':'zh-CN'
 const ticker='000001:SZSE',row={ticker,name:owner||'平安银行',exchange:'SZSE',currency:'CNY',assetCategory:'EQUITY',watchlists:!book||kind==='dual'?['watchlist']:[],portfolios:book||kind==='dual'?['main']:[],positions:book||kind==='dual'?[{portfolio:'main',shares:10,avgCost:3,currency:'CNY',broker:'manual'}]:[],custom:{},tags:[],broker_contracts:[]}
 await begin(id,{[ticker]:row});await query(q);await capture(id+'-root')
 if(kind==='arrow'){await key(cdp,'ArrowDown','ArrowDown',40);await sleep(200);await capture(id+'-picked')}
 if(kind==='mouse'){
 const xy=await evaluate(cdp,`(()=>{const w=document.createTreeWalker(document.querySelector('${panel}'),NodeFilter.SHOW_TEXT);while(w.nextNode()){const n=w.currentNode;if(!n.data.includes('从')||!n.data.includes('移除'))continue;const r=new Range();r.selectNodeContents(n);const b=r.getBoundingClientRect();if(b.width&&b.height)return {x:b.x+8,y:b.y+b.height/2}}})()`)
 if(xy)for(const type of ['mouseMoved','mousePressed','mouseReleased'])await cdp.send('Input.dispatchMouseEvent',{type,...xy,button:'left',clickCount:1})
 }else if(kind==='cancel') await key(cdp,'Escape','Escape',27);else await enter()
 await sleep(630);await capture(id+'-end')
 const loaded=cdp.once('Page.loadEventFired');await cdp.send('Page.reload',{ignoreCache:true});await loaded;await sleep(540);await capture(id+'-reload')
 }
}finally{await browser.close();app.stop()}process.exit(0)
