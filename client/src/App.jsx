import React, { useEffect, useRef, useState } from 'react'
import {
  Activity, ArrowUpRight, Award, Bell, CalendarDays, Check, ChevronRight,
  CircleDollarSign, ClipboardList, Clock3, Crown, Download, Gavel, Home,
  LayoutDashboard, LogIn, Menu, Pencil, Plus, Radio, Search, Settings,
  ShieldCheck, Trophy, Users, Wallet, X, Zap, Volume2, VolumeX
} from 'lucide-react'

import initial from './seed.json'
import {freshEvents,minimumBid,validBid} from './live.js'
import {CricketAudio} from './cricket-audio.js'
const money = n => '₹'+Number(n||0).toLocaleString('en-IN')
const teamName = (d,id) => d.teams.find(t=>t.id===id)?.name || 'TBC'
const uid = () => Math.random().toString(36).slice(2,9)
const api = import.meta.env.VITE_API_URL || ''
async function readResponse(r){let body;try{body=await r.json()}catch{throw Error('Server returned an unexpected response (HTTP '+r.status+'). Check deployment and API settings.')}if(!r.ok)throw Object.assign(Error(body.error||'Request failed'),{status:r.status});return body}

export function App(){
  const [data,setData] = useState(initial)
  const stateRef=useRef(null)
  const audio=useRef(null)
  const [sound,setSound]=useState(false)
  const [audioBusy,setAudioBusy]=useState(false)
  const [auctionBusy,setAuctionBusy]=useState(false)
  const toggleSound=async()=>{if(audioBusy)return; if(sound){audio.current?.disable();setSound(false);return}setAudioBusy(true);try{audio.current ||= new CricketAudio();await audio.current.enable();setSound(true)}catch{audio.current?.disable();notify('Sound could not start. Tap Enable sound to try again.')}finally{setAudioBusy(false)}}
  const acceptData=next=>{const old=stateRef.current;if(old&&(old.revision??-1)>=(next.revision??-1))return;stateRef.current=next;setData(next);for(const event of freshEvents(old,next))audio.current?.play(event.type)}
  const [menuOpen,setMenuOpen]=useState(false)
  const [page,setPage] = useState('Auction Room')
  const [admin,setAdmin] = useState(false)
  const [pin,setPin] = useState('')
  const [loginOpen,setLoginOpen] = useState(false)
  const [loginError,setLoginError]=useState('')
  const [loggingIn,setLoggingIn]=useState(false)
  const writeLock=useRef(false)
  const [installPrompt,setInstallPrompt] = useState(null)
  const [toast,setToast] = useState('')
  const [search,setSearch] = useState('')
  const [modal,setModal] = useState(null)
  const [connected,setConnected] = useState(false)
  const [loaded,setLoaded]=useState(false)
  const [adminToken,setAdminToken] = useState('')


  useEffect(()=>{
    if('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(()=>{})
    const handler=e=>{e.preventDefault();setInstallPrompt(e)}
    window.addEventListener('beforeinstallprompt',handler)
    return ()=>window.removeEventListener('beforeinstallprompt',handler)
  },[])
  useEffect(()=>{let alive=true,pending=false,timer,controller;const schedule=()=>{if(alive)timer=setTimeout(refresh,document.hidden?15000:2000)};const refresh=async()=>{if(!alive||pending)return;clearTimeout(timer);pending=true;controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),10000);try{const revision=stateRef.current?.revision;const r=await fetch(`${api}/api/state${Number.isSafeInteger(revision)?'?since='+revision:''}`,{cache:'no-store',signal:controller.signal});if(!alive)return;if(r.status!==204){const next=await readResponse(r);if(!Array.isArray(next.teams)||!Array.isArray(next.players)||!next.auction||!Number.isSafeInteger(next.revision))throw Error('Invalid league data');if(!alive)return;acceptData(next)}setConnected(true);setLoaded(true)}catch{if(alive)setConnected(false)}finally{clearTimeout(timeout);pending=false;schedule()}};const wake=()=>{if(!document.hidden)refresh()};refresh();document.addEventListener('visibilitychange',wake);window.addEventListener('online',wake);return()=>{alive=false;clearTimeout(timer);controller?.abort();document.removeEventListener('visibilitychange',wake);window.removeEventListener('online',wake)}},[])
  const notify = msg=>{setToast(msg);setTimeout(()=>setToast(''),5000)}
  const expireSession=e=>{if(e.status===401){setAdmin(false);setAdminToken('');setPage('Auction Room');setModal(null);setLoginError('Your admin session expired. Sign in again.');setLoginOpen(true)}}
  const update = async fn=>{if(writeLock.current)return false;writeLock.current=true;try{if(!connected)throw Error('Database offline');const next=fn(structuredClone(data));const r=await fetch(`${api}/api/state`,{method:'PUT',headers:{'Content-Type':'application/json','Authorization':`Bearer ${adminToken}`},body:JSON.stringify(next)});const body=await readResponse(r);acceptData(body.data);notify('Saved to database');return true}catch(e){expireSession(e);notify(e.message||'Save failed');return false}finally{writeLock.current=false}}
  const auctionAction=async(action,team,amount)=>{if(writeLock.current)return false;writeLock.current=true;setAuctionBusy(true);try{if(!connected)throw Error('Database offline');const r=await fetch(`${api}/api/auction`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${adminToken}`},body:JSON.stringify({action,team,amount,revision:data.revision})});const body=await readResponse(r);acceptData(body.data);return true}catch(e){expireSession(e);notify(e.message);return false}finally{writeLock.current=false;setAuctionBusy(false)}}
  const install = async()=>{
    if(installPrompt){installPrompt.prompt();await installPrompt.userChoice;setInstallPrompt(null)}
    else notify('On iPhone: Share → Add to Home Screen. On Android: browser menu → Install app.')
  }
  const login=async e=>{e.preventDefault();if(loggingIn)return;setLoggingIn(true);setLoginError('');const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),20000);try{const r=await fetch(`${api}/api/auth/login`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pin}),signal:controller.signal});const body=await readResponse(r);if(typeof body.token!=='string'||!body.token)throw Error('Missing login token');setAdminToken(body.token);setAdmin(true);setPage('Admin Dashboard');setMenuOpen(false);setLoginOpen(false);setPin('')}catch(e){setLoginError(e.name==='AbortError'?'Login timed out. Check your connection and try again.':e.message)}finally{clearTimeout(timer);setLoggingIn(false)}}
  const nav = [['Auction Room',Gavel],['Teams',ShieldCheck]]
  const adminNav = [['Admin Dashboard',LayoutDashboard],['Players',Users]]
  const filteredPlayers = data.players.filter(p=>(p.name+' '+p.role+' '+teamName(data,p.team)).toLowerCase().includes(search.toLowerCase()))
  const saveTeam = async item=>{if(await update(d=>{const i=d.teams.findIndex(x=>x.id===item.id);if(i<0)d.teams.push(item);else d.teams[i]=item;return d}))setModal(null);}
  const savePlayer = async item=>{if(await update(d=>{const i=d.players.findIndex(x=>x.id===item.id);if(i<0)d.players.push(item);else d.players[i]=item;return d}))setModal(null);}
  const saveMatch = async item=>{if(await update(d=>{const i=d.matches.findIndex(x=>x.id===item.id);if(i<0)d.matches.push(item);else d.matches[i]=item;return d}))setModal(null);}
  const deleteItem = (key,id)=>{if(!confirm('Delete this player?'))return;update(d=>{d[key]=d[key].filter(x=>x.id!==id);return d});}
  const startAuction=()=>auctionAction('next')
  const bid=(team,amount)=>auctionAction('bid',team,amount)
  const closeAuction=sold=>auctionAction(sold?'sold':'unsold')
  const current = data.players.find(p=>p.id===data.auction.currentPlayer)
  const lastSale=!data.auction.active&&current?.status==='SOLD'?current:null

  return <div className="app" onContextMenu={e=>{if(!e.target.closest('input,textarea,select'))e.preventDefault()}}>
    <aside className={"sidebar "+(menuOpen?"mobile-open":"")}>
      <div className="brand"><div className="brand-mark"><img src="/logo.webp" alt="MBDPL"/></div><div><b>MBDPL<span> S1</span></b><small>TOURNAMENT HUB</small></div></div>
      <div className="season-label">SEASON 01 <span className="live-dot"/></div>
      <div className="nav-label">TOURNAMENT</div>
      {nav.map(([label,Icon])=><button key={label} className={'nav-item '+(page===label?'active':'')} onClick={()=>{setPage(label);setMenuOpen(false)}}><Icon size={17}/>{label}{label==='Live Centre'&&<i/>}</button>)}
      {admin&&<><div className="nav-label admin-label">ADMIN CONSOLE</div>{adminNav.map(([label,Icon])=><button key={label} className={'nav-item '+(page===label?'active':'')} onClick={()=>{setPage(label);setMenuOpen(false)}}><Icon size={17}/>{label}</button>)}</>}
      <div className="sidebar-bottom"><div className="admin-link">{admin?<><span className="admin-avatar">A</span><span><b>Administrator</b><small>Administrator</small></span><button title="Logout" onClick={()=>{setAdmin(false);setAdminToken('');setPage('Auction Room')}}><LogIn size={16}/></button></>:<button className="login-link" onClick={()=>{setMenuOpen(false);setLoginError('');setLoginOpen(true)}}><ShieldCheck size={16}/> Admin login <ChevronRight size={15}/></button>}</div></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="mobile-brand"><button className="icon-btn" aria-label="Menu" onClick={()=>setMenuOpen(!menuOpen)}><Menu size={20}/></button><img width="36" src="/logo.webp" alt="MBDPL"/> MBDPL <span>S1</span></div><div className="crumb">TOURNAMENT / <b>{page.toUpperCase()}</b></div><div className="top-actions"><button className="sound-toggle" type="button" disabled={audioBusy} aria-pressed={sound} onClick={toggleSound}>{sound?<Volume2 size={18}/>:<VolumeX size={18}/>}<span>{audioBusy?'Loading…':sound?'Sound on':'Enable sound'}</span></button><button className="install-btn" aria-label="Install App" onClick={install}><Download size={15}/><span>Install App</span></button></div></header>
      <div className="content">
        {loaded&&page==='Teams'&&<><PageTitle kicker="THE FRANCHISES" title="Meet the teams" desc="Official team squads and auction budgets."/><TeamGrid data={data} admin={admin} edit={t=>setModal({type:'team',item:t})}/></>}
        {loaded&&page==='Auction Room'&&<>
          <PageTitle kicker="PLAYER ACQUISITION" title="Auction room" desc="Official player auction and live bidding." action={admin&&<button className="primary small" disabled={!connected||auctionBusy||data.auction.active} onClick={startAuction}><Gavel size={15}/> Next player</button>}/>
          <div className="panel history-panel"><div className="panel-head"><div><h3>Recent team bids</h3><small>Latest bids first · updates automatically</small></div><Activity size={18}/></div>{data.auction.history.length?data.auction.history.slice(0,12).map((h,i)=><div className={'history-row '+(i===0?'latest-bid':'')} key={h.id||`${h.at}-${h.team}-${h.amount}-${i}`}><span>{teamName(data,h.team)}</span><b>{money(h.amount)}</b><small>{h.player} · {new Date(h.at).toLocaleTimeString()}</small></div>):<p className="muted">No bids yet.</p>}</div>
          <div className="auction-layout"><div className="auction-main panel">
          {data.auction.active&&current?<><div className="live-tag"><span/> BIDDING LIVE</div><div className="auction-player" key={current.id}><PlayerPhoto p={current} big/><div><small>CURRENT PLAYER</small><h2>{current.name}</h2><p>{current.role} · Base {money(current.base)}</p></div></div><div className="bid-amount" key={`${current.id}-${data.auction.currentBid}-${data.auction.bidTeam}`} aria-live="polite"><small>{data.auction.bidTeam?'CURRENT BID':'OPENING PRICE'}</small><b>{money(data.auction.currentBid)}</b><span>{data.auction.bidTeam?teamName(data,data.auction.bidTeam):'Awaiting first bid'}</span></div>{admin&&<><BidEditor key={current.id} data={data} disabled={!connected||auctionBusy} onBid={bid}/><div className="auction-controls"><button className="primary sold-btn" disabled={!connected||auctionBusy||!data.auction.bidTeam} onClick={()=>{if(confirm(`Confirm sale of ${current.name} to ${teamName(data,data.auction.bidTeam)} for ${money(data.auction.currentBid)}?`))closeAuction(true)}}>Confirm sold</button><button className="secondary" disabled={!connected||auctionBusy} onClick={()=>{if(confirm(`Mark ${current.name} unsold?`))closeAuction(false)}}>Mark unsold</button></div></>}</>:lastSale?<div className="sale-result" key={lastSale.id} aria-live="polite"><span className="sold-stamp"><Trophy size={20}/> SOLD</span><PlayerPhoto p={lastSale} big/><h2>{lastSale.name}</h2><p>Joins <strong>{teamName(data,lastSale.team)}</strong></p><b className="sale-price">{money(lastSale.sold)}</b>{admin&&<button className="primary" disabled={!connected||auctionBusy} onClick={startAuction}>Next player</button>}</div>:<div className="auction-empty"><div className="auction-icon"><Gavel size={28}/></div><h2>THE AUCTION FLOOR</h2><p>{admin?'Start the auction to begin player bidding.':'Auction is not currently live. Check back for updates.'}</p>{admin&&<button className="primary" disabled={!connected||auctionBusy} onClick={startAuction}><Zap size={15}/> Next player / start auction</button>}</div>}
          </div><div className="panel purse-panel"><h3>Team purse</h3><small>Remaining auction budget</small>{data.teams.map(t=><div className="purse-row" key={t.id}><div><span className="team-badge mini" style={{'--team':t.color}}>{t.short}</span><b>{t.name}</b></div><strong>{money(t.purse)}</strong></div>)}</div></div>
          <div className="squad-heading"><span className="eyebrow-text">THE FRANCHISES</span><h2>Team squads</h2></div><TeamGrid data={data} admin={admin} edit={t=>setModal({type:'team',item:t})}/>
        </>}
        {loaded&&admin&&page==='Admin Dashboard'&&<><PageTitle kicker="ADMIN CONSOLE" title="Manage your league" desc="Players, teams and auction controls in one place."/><div className="admin-overview">{[['Registered players',data.players.length],['Sold players',data.players.filter(p=>p.status==='SOLD').length],['Available players',data.players.filter(p=>p.status==='AVAILABLE').length],['Unsold players',data.players.filter(p=>p.status==='UNSOLD').length],['Teams',data.teams.length],['Total remaining purse',money(data.teams.reduce((n,t)=>n+t.purse,0))]].map(([label,value])=><div className="panel" key={label}><small>{label}</small><h2>{value}</h2></div>)}</div><div className="admin-shortcuts"><button className="primary" onClick={()=>setPage('Players')}>Add / edit players</button><button className="primary" onClick={()=>setPage('Teams')}>Edit teams & squads</button><button className="primary" onClick={()=>setPage('Auction Room')}>Manage auction</button></div><div className="panel"><h3>Team overview</h3>{data.teams.map(t=><div className="purse-row" key={t.id}><div><b>{t.name}</b><small>{data.players.filter(p=>p.team===t.id).length} players</small></div><strong>{money(t.purse)}</strong><button className="secondary" onClick={()=>setModal({type:'team',item:t})}>Edit</button></div>)}</div></>}
        {loaded&&admin&&page==='Players'&&<><PageTitle kicker="THE PLAYER POOL" title="Player directory" desc="Manage registered player profiles." action={admin&&<button className="primary small" onClick={()=>setModal({type:'player',item:{id:'p'+uid(),name:'',role:'Batter',team:'',base:3000,sold:0,status:'AVAILABLE'}})}><Plus size={15}/> Add player</button>}/><div className="toolbar"><div className="searchbox"><Search size={16}/><input placeholder="Search players, roles or teams..." value={search} onChange={e=>setSearch(e.target.value)}/></div><span className="result-count">{filteredPlayers.length} PLAYERS</span></div><div className="player-grid">{filteredPlayers.map(p=><div className="player-card" key={p.id}><PlayerPhoto p={p}/><div className="player-info"><b>{p.name}</b><small>{p.role} · {teamName(data,p.team)}</small></div><span className={'status '+p.status.toLowerCase()}>{p.status}</span><div className="player-price"><small>{p.status==='SOLD'?'SOLD FOR':'BASE PRICE'}</small><b>{money(p.status==='SOLD'?p.sold:p.base)}</b></div>{admin&&<button className="edit-icon" onClick={()=>setModal({type:'player',item:p})}><Pencil size={14}/></button>}{admin&&p.status!=='SOLD'&&!(data.auction.active&&data.auction.currentPlayer===p.id)&&<button className="secondary" onClick={()=>deleteItem('players',p.id)}>Delete</button>}</div>)}</div></>}
{!connected&&(!loaded||admin)&&<p role="status" className="offline-notice">{loaded?'Connection unavailable. Showing last received records; editing is disabled until reconnected.':'Connecting to league database…'}</p>}
{admin&&page==='Auction Room'&&<button className="secondary" disabled={!connected||auctionBusy} onClick={()=>{if(confirm('Reset all auction results and restore team budgets?'))auctionAction('reset')}}>Reset auction</button>}
      </div>
      <footer><span>© MBDPL SEASON 1</span><span>BUILT FOR THE LOVE OF THE GAME <b>✦</b></span></footer>
    </main>
    {loginOpen&&<div className="overlay" onClick={()=>{if(!loggingIn)setLoginOpen(false)}}><form className="login-modal" onSubmit={login} onClick={e=>e.stopPropagation()}><button type="button" className="close" aria-label="Close login" disabled={loggingIn} onClick={()=>setLoginOpen(false)}><X/></button><div className="brand-mark"><ShieldCheck/></div><span className="eyebrow-text">RESTRICTED ACCESS</span><h2>Admin sign in</h2><p>Enter your administrator PIN.</p><label>Admin PIN<input autoFocus required maxLength={256} disabled={loggingIn} autoComplete="current-password" type="password" value={pin} onChange={e=>setPin(e.target.value)} placeholder="••••"/></label><button disabled={loggingIn||!pin} className="primary full-btn">{loggingIn?'Signing in…':'Continue to admin'} <ArrowUpRight size={15}/></button>{loginError&&<p className="login-error" role="alert">{loginError}</p>}<small className="auth-hint">Server-authenticated access</small></form></div>}
    {modal&&<EditModal modal={modal} data={data} onClose={()=>setModal(null)} onTeam={saveTeam} onPlayer={savePlayer} onMatch={saveMatch} token={adminToken}/>}
    {toast&&<div className="toast"><Check size={16}/>{toast}</div>}
  </div>
}

function PageTitle({kicker,title,desc,action}){return <div className="page-title"><div><span className="eyebrow-text">{kicker}</span><h1>{title}</h1><p>{desc}</p></div>{action}</div>}
function MatchCard({m,d}){return <div className="match-card"><div className="match-top"><span>{m.round}</span><span className={'match-status '+m.status.toLowerCase()}>{m.status}</span></div><div className="match-teams"><div><span className="team-badge" style={{'--team':d.teams.find(t=>t.id===m.a)?.color||'#1d7bff'}}>{d.teams.find(t=>t.id===m.a)?.short||'TBC'}</span><b>{teamName(d,m.a)}</b><strong>{m.scoreA}</strong></div><span className="versus">VS</span><div><span className="team-badge" style={{'--team':d.teams.find(t=>t.id===m.b)?.color||'#e7b957'}}>{d.teams.find(t=>t.id===m.b)?.short||'TBC'}</span><b>{teamName(d,m.b)}</b><strong>{m.scoreB}</strong></div></div><div className="match-bottom"><span><CalendarDays size={13}/>{m.date}</span><span><Clock3 size={13}/>{m.time}</span></div>{m.result&&<div className="match-result">{m.result}</div>}</div>}
function EditModal({modal,data,onClose,onTeam,onPlayer,onMatch,token}){
 const item=modal.item; const [form,setForm]=useState({...item})
 const [uploading,setUploading]=useState(false); const [uploadError,setUploadError]=useState('');
 const upload=async file=>{if(!file)return;setUploading(true);setUploadError('');let url;try{if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15000000)throw Error('Choose a JPG, PNG or WebP under 15 MB');url=URL.createObjectURL(file);const img=new Image();img.src=url;await img.decode();const canvas=document.createElement('canvas');const scale=Math.min(1,800/Math.max(img.width,img.height));canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);let image;for(const quality of [.82,.65,.45,.25]){image=canvas.toDataURL('image/webp',quality);if(image.startsWith('data:image/webp;')&&image.length<266000)break;}if(!image.startsWith('data:image/webp;')||image.length>=266000)throw Error('Cannot compress photo; try a smaller image');const r=await fetch(`${api}/api/photos`,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({image})});const body=await readResponse(r);setForm(f=>({...f,photoUrl:body.photoUrl}));}catch(e){setUploadError(e.message)}finally{if(url)URL.revokeObjectURL(url);setUploading(false)}};
 const change=(k,v)=>setForm(f=>({...f,[k]:v}))
 const field=(label,key,type='text',opts=null)=><label>{label}{opts?<select value={form[key]||''} onChange={e=>change(key,e.target.value)}>{opts.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>:<input required={!['result','owner'].includes(key)} type={type} value={form[key]??''} onChange={e=>change(key,type==='number'?Number(e.target.value):e.target.value)}/>}</label>
 const submit=e=>{e.preventDefault(); if(modal.type==='team')onTeam(form);if(modal.type==='player')onPlayer(form);if(modal.type==='match')onMatch(form)}
 return <div className="overlay" onClick={onClose}><form className="edit-modal" onSubmit={submit} onClick={e=>e.stopPropagation()}><button type="button" className="close" onClick={onClose}><X/></button><span className="eyebrow-text">ADMIN EDITOR</span><h2>{item.id&&modal.type==='team'?'Edit team':item.id&&modal.type==='player'?'Edit player':item.id&&modal.type==='match'?'Edit fixture':'Add '+modal.type}</h2><div className="form-grid">
 {modal.type==='team'&&<>{field('Team name','name')}{field('Short code','short')}{field('Team owner','owner')}{field('Accent colour','color')}</>}
 {modal.type==='player'&&<><label className="full">Player photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>upload(e.target.files[0])}/>{form.photoUrl&&<><PlayerPhoto p={form}/><button type="button" onClick={()=>setForm(f=>({...f,photoUrl:""}))}>Remove photo</button></>}<small>{uploading?'Uploading…':uploadError}</small></label>{field('Player name','name')}{field('Role','role','text',['Batter','Bowler','All-rounder','Wicketkeeper'].map(x=>({value:x,label:x})))}</>}
 {modal.type==='match'&&<>{field('Round / match label','round')}{field('Date','date','date')}{field('Time','time')}{field('Venue','venue')}{field('Team A','a','text',data.teams.map(t=>({value:t.id,label:t.name})))}{field('Team B','b','text',data.teams.map(t=>({value:t.id,label:t.name})))}{field('Team A score','scoreA')}{field('Team B score','scoreB')}{field('Status','status','text',['UPCOMING','LIVE','COMPLETED'].map(x=>({value:x,label:x})))}{field('Result','result')}</>}
 </div><button disabled={uploading} className="primary full-btn">Save changes <Check size={15}/></button></form></div>
}
function PlayerPhoto({p,big}){return <div className={"player-avatar "+(big?"big":"")}>{p.photoUrl?<img src={p.photoUrl.startsWith("/api/")?api+p.photoUrl:p.photoUrl} alt={p.name} loading={big?"eager":"lazy"} decoding="async" draggable={false}/>:(p.name||'?').split(" ").map(x=>x[0]).join("").slice(0,2)}</div>}

function BidEditor({data,disabled,onBid}){
 const [teamId,setTeamId]=useState('');const [custom,setCustom]=useState('');
 const a=data.auction,team=data.teams.find(t=>t.id===teamId),amount=custom===''?NaN:Number(custom),valid=validBid(a,team,amount);
 return <form className="bid-editor" onSubmit={async e=>{e.preventDefault();if(!disabled&&valid&&await onBid(teamId,amount))setCustom('')}}>
  <h3>Place a team bid</h3><label>Choose team<select required value={teamId} disabled={disabled} onChange={e=>setTeamId(e.target.value)}><option value="">Select full team name</option>{data.teams.map(t=><option key={t.id} value={t.id} disabled={t.purse<minimumBid(a)}>{t.name} — {money(t.purse)} remaining</option>)}</select></label>
  <label>Custom total bid (₹)<input required type="number" inputMode="numeric" min={minimumBid(a)} max={team?.purse} step="1" placeholder={String(minimumBid(a))} value={custom} disabled={disabled} onChange={e=>setCustom(e.target.value)}/></label>
  <div className="quick-bids">{[0,1000,2000,5000].map(n=>{const value=n===0?minimumBid(a):a.currentBid+n;return <button key={n} type="button" className="secondary" disabled={disabled||!team||value>team.purse} onClick={()=>setCustom(String(value))}>{n===0?'Minimum':`+ ${money(n)}`}</button>})}</div>
  <p className="bid-preview">{team?`${team.name} · ${valid?money(team.purse-amount)+' remaining if sold':'Minimum '+money(minimumBid(a))}`:'Choose a team to see its remaining budget.'}</p>
  <button className="primary full-btn" disabled={disabled||!valid}>{disabled?'Please wait…':valid?`Confirm bid · ${money(amount)}`:'Confirm bid'}</button>
 </form>
}
function TeamGrid({data,admin,edit}){
 const squads=new Map(data.teams.map(t=>[t.id,[]]));for(const p of data.players)if(squads.has(p.team))squads.get(p.team).push(p);
 return <div className="team-grid premium-teams">{data.teams.map((t,i)=>{const players=squads.get(t.id);const color=/^#[0-9a-f]{6}$/i.test(t.color)?t.color:'#237bff';return <article className="team-card premium-team" key={t.id} style={{'--team':color}}><div className="team-hero"><span className="franchise-label">FRANCHISE {String(i+1).padStart(2,'0')}</span><div className="team-emblem"><ShieldCheck size={24}/><strong>{t.short}</strong></div><h3>{t.name}</h3>{t.owner&&<p>{t.owner}</p>}<span className="squad-count"><Users size={15}/> {players.length} {players.length===1?'player':'players'}</span></div><div className="team-card-body"><div className="squad-list premium-squad">{players.map(p=><div key={p.id}><PlayerPhoto p={p}/><span><strong>{p.name}</strong><small>{p.role}</small></span><b>{money(p.sold)}</b></div>)}{!players.length&&<p>No players acquired yet</p>}</div><div className="team-footer"><span><Wallet size={16}/> {money(t.purse)} purse</span>{admin&&<button className="secondary" onClick={()=>edit(t)}><Pencil size={14}/> Edit team</button>}</div></div></article>})}</div>
}
