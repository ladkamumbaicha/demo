import React, { useEffect, useMemo, useState } from 'react'
import {
  Activity, ArrowUpRight, Award, Bell, CalendarDays, Check, ChevronRight,
  CircleDollarSign, ClipboardList, Clock3, Crown, Download, Gavel, Home,
  LayoutDashboard, LogIn, Menu, Pencil, Plus, Radio, Search, Settings,
  ShieldCheck, Trophy, Users, Wallet, X, Zap
} from 'lucide-react'

import initial from './seed.json'
const money = n => '₹'+Number(n||0).toLocaleString('en-IN')
const teamName = (d,id) => d.teams.find(t=>t.id===id)?.name || 'TBC'
const uid = () => Math.random().toString(36).slice(2,9)
const api = import.meta.env.VITE_API_URL || ''

export function App(){
  const [data,setData] = useState(initial)
  const [menuOpen,setMenuOpen]=useState(false)
  const [page,setPage] = useState('Auction Room')
  const [admin,setAdmin] = useState(false)
  const [pin,setPin] = useState('')
  const [loginOpen,setLoginOpen] = useState(false)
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
  useEffect(()=>{let alive=true;const refresh=async()=>{try{const r=await fetch(`${api}/api/state`,{cache:'no-store'});if(!r.ok)throw Error();const next=await r.json();if(alive){setData(old=>(old.revision??-1)>(next.revision??-1)?old:next);setConnected(true);setLoaded(true)}}catch{if(alive)setConnected(false)}};refresh();const timer=setInterval(refresh,1500);return()=>{alive=false;clearInterval(timer)}},[])
  const notify = msg=>{setToast(msg);setTimeout(()=>setToast(''),3500)}
  const update = async fn=>{try{if(!connected)throw Error('Database offline');const next=fn(structuredClone(data));const r=await fetch(`${api}/api/state`,{method:'PUT',headers:{'Content-Type':'application/json','Authorization':`Bearer ${adminToken}`},body:JSON.stringify(next)});const body=await r.json();if(!r.ok)throw Error(body.error);setData(body.data);notify('Saved to database');return true}catch(e){notify(e.message||'Save failed');return false}}
  const auctionAction=async(action,team,increment)=>{try{if(!connected)throw Error('Database offline');const r=await fetch(`${api}/api/auction`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${adminToken}`},body:JSON.stringify({action,team,increment,revision:data.revision})});const body=await r.json();if(!r.ok)throw Error(body.error);setData(body.data)}catch(e){notify(e.message)}}
  const install = async()=>{
    if(installPrompt){installPrompt.prompt();await installPrompt.userChoice;setInstallPrompt(null)}
    else notify('On iPhone: Share → Add to Home Screen. On Android: browser menu → Install app.')
  }
  const login=async e=>{e.preventDefault();try{const r=await fetch(`${api}/api/auth/login`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pin})});const body=await r.json();if(!r.ok)throw Error(body.error);setAdminToken(body.token);setAdmin(true);setLoginOpen(false);setPin('')}catch(e){notify(e.message)}}
  const nav = [['Auction Room',Gavel],['Teams',ShieldCheck]]
  const adminNav = [['Players',Users]]
  const filteredPlayers = data.players.filter(p=>(p.name+' '+p.role+' '+teamName(data,p.team)).toLowerCase().includes(search.toLowerCase()))
  const saveTeam = async item=>{if(await update(d=>{const i=d.teams.findIndex(x=>x.id===item.id);if(i<0)d.teams.push(item);else d.teams[i]=item;return d}))setModal(null);}
  const savePlayer = async item=>{if(await update(d=>{const i=d.players.findIndex(x=>x.id===item.id);if(i<0)d.players.push(item);else d.players[i]=item;return d}))setModal(null);}
  const saveMatch = async item=>{if(await update(d=>{const i=d.matches.findIndex(x=>x.id===item.id);if(i<0)d.matches.push(item);else d.matches[i]=item;return d}))setModal(null);}
  const deleteItem = (key,id)=>{if(!confirm('Delete this player?'))return;update(d=>{d[key]=d[key].filter(x=>x.id!==id);return d});}
  const startAuction=()=>auctionAction('next')
  const bid=(team,increment)=>auctionAction('bid',team,increment)
  const closeAuction=sold=>auctionAction(sold?'sold':'unsold')
  const current = data.players.find(p=>p.id===data.auction.currentPlayer)

  return <div className="app">
    <aside className={"sidebar "+(menuOpen?"mobile-open":"")}>
      <div className="brand"><div className="brand-mark"><img src="/logo.webp" alt="MBDPL"/></div><div><b>MBDPL<span> S1</span></b><small>TOURNAMENT HUB</small></div></div>
      <div className="season-label">SEASON 01 <span className="live-dot"/></div>
      <div className="nav-label">TOURNAMENT</div>
      {nav.map(([label,Icon])=><button key={label} className={'nav-item '+(page===label?'active':'')} onClick={()=>{setPage(label);setMenuOpen(false)}}><Icon size={17}/>{label}{label==='Live Centre'&&<i/>}</button>)}
      {admin&&<><div className="nav-label admin-label">ADMIN CONSOLE</div>{adminNav.map(([label,Icon])=><button key={label} className={'nav-item '+(page===label?'active':'')} onClick={()=>{setPage(label);setMenuOpen(false)}}><Icon size={17}/>{label}</button>)}</>}
      <div className="sidebar-bottom"><div className="admin-link">{admin?<><span className="admin-avatar">A</span><span><b>Administrator</b><small>Administrator</small></span><button title="Logout" onClick={()=>{setAdmin(false);setAdminToken('');setPage('Auction Room')}}><LogIn size={16}/></button></>:<button className="login-link" onClick={()=>setLoginOpen(true)}><ShieldCheck size={16}/> Admin login <ChevronRight size={15}/></button>}</div></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="mobile-brand"><button className="icon-btn" aria-label="Menu" onClick={()=>setMenuOpen(!menuOpen)}><Menu size={20}/></button><img width="36" src="/logo.webp" alt="MBDPL"/> MBDPL <span>S1</span></div><div className="crumb">TOURNAMENT / <b>{page.toUpperCase()}</b></div><div className="top-actions"><span className={'connection '+(connected?'good':'')}>{connected?'● DATABASE CONNECTED':'● OFFLINE'}</span><button className="install-btn" onClick={install}><Download size={15}/> Install App</button></div></header>
      <div className="content">
        {loaded&&page==='Teams'&&<><PageTitle kicker="THE FRANCHISES" title="Meet the teams" desc="Official team squads and auction budgets."/><div className="team-grid">{data.teams.map((t,i)=><div className="team-card" key={t.id}><div className="team-card-top" style={{'--team':t.color}}><span className="team-large">{t.short}</span><span className="team-number">FRANCHISE 0{i+1}</span></div><div className="team-card-body"><h3>{t.name}</h3><p>{t.owner}</p><div className="team-metrics"><div><small>SQUAD</small><b>{data.players.filter(p=>p.team===t.id).length}</b></div></div><div className="squad-list">{data.players.filter(p=>p.team===t.id).map(p=><div key={p.id}><PlayerPhoto p={p}/><span>{p.name}<small>{p.role}</small></span><b>{money(p.sold)}</b></div>)}{!data.players.some(p=>p.team===t.id)&&<p>No players acquired</p>}</div><div className="team-footer"><span><Wallet size={14}/> {money(t.purse)} purse</span>{admin&&<button onClick={()=>setModal({type:'team',item:t})}><Pencil size={14}/> Edit</button>}</div></div></div>)}</div></>}
        {loaded&&page==='Auction Room'&&<><PageTitle kicker="PLAYER ACQUISITION" title="Auction room" desc="Official player auction and live bidding." action={admin&&<button className="primary small" disabled={data.auction.active} onClick={startAuction}><Gavel size={15}/> Next player</button>}/><div className="auction-layout"><div className="auction-main panel">{data.auction.active&&current?<><div className="live-tag"><span/> BIDDING LIVE</div><div className="auction-player"><PlayerPhoto p={current} big/><div><small>CURRENT PLAYER</small><h2>{current.name}</h2><p>{current.role} · Base {money(current.base)}</p></div></div><div className="bid-amount"><small>CURRENT BID</small><b>{money(data.auction.currentBid)}</b><span>{data.auction.bidTeam?teamName(data,data.auction.bidTeam):'Opening bid'}</span></div>{admin&&<div className="bid-actions">{data.teams.map(t=><React.Fragment key={t.id}><button onClick={()=>bid(t.id,1000)} disabled={t.purse<data.auction.currentBid+1000}>{t.short} + ₹1,000</button><button onClick={()=>bid(t.id,2000)} disabled={t.purse<data.auction.currentBid+2000}>{t.short} + ₹2,000</button></React.Fragment>)}</div>}{admin&&<div className="auction-controls"><button className="primary" disabled={!data.auction.bidTeam} onClick={()=>closeAuction(true)}>Hammer sold</button><button className="secondary" onClick={()=>closeAuction(false)}>Mark unsold</button></div>}</>:<div className="auction-empty"><div className="auction-icon"><Gavel size={28}/></div><h2>THE AUCTION FLOOR</h2><p>{admin?'Start the auction to begin player bidding.':'Auction is not currently live. Check back for updates.'}</p>{admin&&<button className="primary" onClick={startAuction}><Zap size={15}/> Next player / start auction</button>}</div>}</div><div className="panel purse-panel"><h3>Team purse</h3><small>Remaining auction budget</small>{data.teams.map(t=><div className="purse-row" key={t.id}><div><span className="team-badge mini" style={{'--team':t.color}}>{t.short}</span><b>{t.name}</b></div><strong>{money(t.purse)}</strong></div>)}</div></div><div className="panel history-panel"><div className="panel-head"><div><h3>Recent bids</h3><small>Live auction activity</small></div><Activity size={18}/></div>{data.auction.history.length?data.auction.history.map((h,i)=><div className="history-row" key={i}><span>{teamName(data,h.team)}</span><b>{money(h.amount)}</b><small>{h.player} · {new Date(h.at).toLocaleTimeString()}</small></div>):<p className="muted">No bids yet. Start the auction to see activity.</p>}</div></>}
        {loaded&&admin&&page==='Players'&&<><PageTitle kicker="THE PLAYER POOL" title="Player directory" desc="Manage registered player profiles." action={admin&&<button className="primary small" onClick={()=>setModal({type:'player',item:{id:'p'+uid(),name:'New Player',role:'Batter',team:'',base:3000,sold:0,status:'AVAILABLE'}})}><Plus size={15}/> Add player</button>}/><div className="toolbar"><div className="searchbox"><Search size={16}/><input placeholder="Search players, roles or teams..." value={search} onChange={e=>setSearch(e.target.value)}/></div><span className="result-count">{filteredPlayers.length} PLAYERS</span></div><div className="player-grid">{filteredPlayers.map(p=><div className="player-card" key={p.id}><PlayerPhoto p={p}/><div className="player-info"><b>{p.name}</b><small>{p.role} · {teamName(data,p.team)}</small></div><span className={'status '+p.status.toLowerCase()}>{p.status}</span><div className="player-price"><small>{p.status==='SOLD'?'SOLD FOR':'BASE PRICE'}</small><b>{money(p.status==='SOLD'?p.sold:p.base)}</b></div>{admin&&<button className="edit-icon" onClick={()=>setModal({type:'player',item:p})}><Pencil size={14}/></button>}{admin&&p.status!=='SOLD'&&!(data.auction.active&&data.auction.currentPlayer===p.id)&&<button className="secondary" onClick={()=>deleteItem('players',p.id)}>Delete</button>}</div>)}</div></>}
{!connected&&<p role="status" className="offline-notice">{loaded?'Connection unavailable. Showing last received records; editing is disabled until reconnected.':'Connecting to league database…'}</p>}
{admin&&page==='Auction Room'&&<button className="secondary" disabled={!connected} onClick={()=>{if(confirm('Reset all auction results and restore team budgets?'))auctionAction('reset')}}>Reset auction</button>}
      </div>
      <footer><span>© MBDPL SEASON 1</span><span>BUILT FOR THE LOVE OF THE GAME <b>✦</b></span></footer>
    </main>
    {loginOpen&&<div className="overlay" onClick={()=>setLoginOpen(false)}><form className="login-modal" onSubmit={login} onClick={e=>e.stopPropagation()}><button type="button" className="close" onClick={()=>setLoginOpen(false)}><X/></button><div className="brand-mark"><ShieldCheck/></div><span className="eyebrow-text">RESTRICTED ACCESS</span><h2>Admin sign in</h2><p>Enter the configured administrator password.</p><label>Admin password<input autoFocus type="password"  value={pin} onChange={e=>setPin(e.target.value)} placeholder="••••"/></label><button className="primary full-btn">Continue to admin <ArrowUpRight size={15}/></button><small className="auth-hint">Server-authenticated access</small></form></div>}
    {modal&&<EditModal modal={modal} data={data} onClose={()=>setModal(null)} onTeam={saveTeam} onPlayer={savePlayer} onMatch={saveMatch} token={adminToken}/>}
    {toast&&<div className="toast"><Check size={16}/>{toast}</div>}
  </div>
}

function PageTitle({kicker,title,desc,action}){return <div className="page-title"><div><span className="eyebrow-text">{kicker}</span><h1>{title}</h1><p>{desc}</p></div>{action}</div>}
function MatchCard({m,d}){return <div className="match-card"><div className="match-top"><span>{m.round}</span><span className={'match-status '+m.status.toLowerCase()}>{m.status}</span></div><div className="match-teams"><div><span className="team-badge" style={{'--team':d.teams.find(t=>t.id===m.a)?.color||'#1d7bff'}}>{d.teams.find(t=>t.id===m.a)?.short||'TBC'}</span><b>{teamName(d,m.a)}</b><strong>{m.scoreA}</strong></div><span className="versus">VS</span><div><span className="team-badge" style={{'--team':d.teams.find(t=>t.id===m.b)?.color||'#e7b957'}}>{d.teams.find(t=>t.id===m.b)?.short||'TBC'}</span><b>{teamName(d,m.b)}</b><strong>{m.scoreB}</strong></div></div><div className="match-bottom"><span><CalendarDays size={13}/>{m.date}</span><span><Clock3 size={13}/>{m.time}</span></div>{m.result&&<div className="match-result">{m.result}</div>}</div>}
function EditModal({modal,data,onClose,onTeam,onPlayer,onMatch,token}){
 const item=modal.item; const [form,setForm]=useState({...item})
 const [uploading,setUploading]=useState(false); const [uploadError,setUploadError]=useState('');
 const upload=async file=>{if(!file)return;setUploading(true);setUploadError('');let url;try{if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15000000)throw Error('Choose a JPG, PNG or WebP under 15 MB');url=URL.createObjectURL(file);const img=new Image();img.src=url;await img.decode();const canvas=document.createElement('canvas');const scale=Math.min(1,800/Math.max(img.width,img.height));canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);let image;for(const quality of [.82,.65,.45,.25]){image=canvas.toDataURL('image/webp',quality);if(image.startsWith('data:image/webp;')&&image.length<266000)break;}if(!image.startsWith('data:image/webp;')||image.length>=266000)throw Error('Cannot compress photo; try a smaller image');const r=await fetch(`${api}/api/photos`,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({image})});const body=await r.json();if(!r.ok)throw Error(body.error||'Upload failed');setForm(f=>({...f,photoUrl:body.photoUrl}));}catch(e){setUploadError(e.message)}finally{if(url)URL.revokeObjectURL(url);setUploading(false)}};
 const change=(k,v)=>setForm(f=>({...f,[k]:v}))
 const field=(label,key,type='text',opts=null)=><label>{label}{opts?<select value={form[key]||''} onChange={e=>change(key,e.target.value)}>{opts.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>:<input required={!['result','owner'].includes(key)} type={type} value={form[key]??''} onChange={e=>change(key,type==='number'?Number(e.target.value):e.target.value)}/>}</label>
 const submit=e=>{e.preventDefault(); if(modal.type==='team')onTeam(form);if(modal.type==='player')onPlayer(form);if(modal.type==='match')onMatch(form)}
 return <div className="overlay" onClick={onClose}><form className="edit-modal" onSubmit={submit} onClick={e=>e.stopPropagation()}><button type="button" className="close" onClick={onClose}><X/></button><span className="eyebrow-text">ADMIN EDITOR</span><h2>{item.id&&modal.type==='team'?'Edit team':item.id&&modal.type==='player'?'Edit player':item.id&&modal.type==='match'?'Edit fixture':'Add '+modal.type}</h2><div className="form-grid">
 {modal.type==='team'&&<>{field('Team name','name')}{field('Short code','short')}{field('Team owner','owner')}{field('Accent colour','color')}</>}
 {modal.type==='player'&&<><label className="full">Player photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>upload(e.target.files[0])}/>{form.photoUrl&&<><PlayerPhoto p={form}/><button type="button" onClick={()=>setForm(f=>({...f,photoUrl:""}))}>Remove photo</button></>}<small>{uploading?'Uploading…':uploadError}</small></label>{field('Player name','name')}{field('Role','role','text',['Batter','Bowler','All-rounder','Wicketkeeper'].map(x=>({value:x,label:x})))}</>}
 {modal.type==='match'&&<>{field('Round / match label','round')}{field('Date','date','date')}{field('Time','time')}{field('Venue','venue')}{field('Team A','a','text',data.teams.map(t=>({value:t.id,label:t.name})))}{field('Team B','b','text',data.teams.map(t=>({value:t.id,label:t.name})))}{field('Team A score','scoreA')}{field('Team B score','scoreB')}{field('Status','status','text',['UPCOMING','LIVE','COMPLETED'].map(x=>({value:x,label:x})))}{field('Result','result')}</>}
 </div><button disabled={uploading} className="primary full-btn">Save changes <Check size={15}/></button></form></div>
}
function PlayerPhoto({p,big}){return <div className={"player-avatar "+(big?"big":"")}>{p.photoUrl?<img src={p.photoUrl.startsWith("/api/")?api+p.photoUrl:p.photoUrl} alt={p.name} loading="lazy"/>:p.name.split(" ").map(x=>x[0]).join("").slice(0,2)}</div>}
