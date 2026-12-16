import React, { useEffect, useMemo, useState } from 'react'
import {
  Activity, ArrowUpRight, Award, Bell, CalendarDays, Check, ChevronRight,
  CircleDollarSign, ClipboardList, Clock3, Crown, Download, Gavel, Home,
  LayoutDashboard, LogIn, Menu, Pencil, Plus, Radio, Search, Settings,
  ShieldCheck, Trophy, Users, Wallet, X, Zap
} from 'lucide-react'

const initial = {
  tournament:{name:'Mira Bhayandar Darji Premier League',short:'MBDPL',season:'SEASON 1',tagline:'One community. One trophy. One champion.',status:'DEMO SEASON',venue:'Mira Bhayandar, Maharashtra',budget:1000000,currency:'₹'},
  teams:[
    {id:'t1',name:'Darji Strikers',short:'DS',color:'#1d7bff',owner:'Team Owner 01',purse:720000,played:2,won:2,lost:0,points:4,nrr:'+1.82'},
    {id:'t2',name:'Bhayandar Blazers',short:'BB',color:'#e7b957',owner:'Team Owner 02',purse:680000,played:2,won:1,lost:1,points:2,nrr:'+0.42'},
    {id:'t3',name:'Mira Mavericks',short:'MM',color:'#8b6cff',owner:'Team Owner 03',purse:750000,played:2,won:1,lost:1,points:2,nrr:'-0.18'},
    {id:'t4',name:'Royal Darji XI',short:'RD',color:'#22c99a',owner:'Team Owner 04',purse:810000,played:2,won:0,lost:2,points:0,nrr:'-2.06'}
  ],
  players:[
    {id:'p1',name:'Aarav Patel',role:'All-rounder',team:'t1',base:5000,sold:18000,status:'SOLD'},
    {id:'p2',name:'Vivaan Shah',role:'Batter',team:'t2',base:5000,sold:15000,status:'SOLD'},
    {id:'p3',name:'Reyansh Mehta',role:'Bowler',team:'t3',base:5000,sold:12000,status:'SOLD'},
    {id:'p4',name:'Aditya Desai',role:'Wicketkeeper',team:'t1',base:5000,sold:22000,status:'SOLD'},
    {id:'p5',name:'Ishaan Joshi',role:'Batter',team:'',base:5000,sold:0,status:'AVAILABLE'},
    {id:'p6',name:'Kabir Shah',role:'Bowler',team:'',base:5000,sold:0,status:'AVAILABLE'},
    {id:'p7',name:'Arjun Patel',role:'All-rounder',team:'',base:5000,sold:0,status:'AVAILABLE'},
    {id:'p8',name:'Dev Malhotra',role:'Batter',team:'',base:5000,sold:0,status:'UNSOLD'}
  ],
  matches:[
    {id:'m1',round:'LEAGUE MATCH 01',date:'2026-12-20',time:'10:00 AM',venue:'Mira Bhayandar Cricket Ground',a:'t1',b:'t2',scoreA:'142/6 (12)',scoreB:'128/8 (12)',result:'Darji Strikers won by 14 runs',status:'COMPLETED'},
    {id:'m2',round:'LEAGUE MATCH 02',date:'2026-12-20',time:'02:00 PM',venue:'Mira Bhayandar Cricket Ground',a:'t3',b:'t4',scoreA:'116/7 (12)',scoreB:'110/9 (12)',result:'Mira Mavericks won by 6 runs',status:'COMPLETED'},
    {id:'m3',round:'LEAGUE MATCH 03',date:'2026-12-21',time:'10:00 AM',venue:'Mira Bhayandar Cricket Ground',a:'t1',b:'t3',scoreA:'—',scoreB:'—',result:'',status:'UPCOMING'},
    {id:'m4',round:'LEAGUE MATCH 04',date:'2026-12-21',time:'02:00 PM',venue:'Mira Bhayandar Cricket Ground',a:'t2',b:'t4',scoreA:'—',scoreB:'—',result:'',status:'UPCOMING'}
  ],
  auction:{active:false,currentPlayer:'p5',currentBid:5000,bidTeam:'',history:[]},
  announcements:['Welcome to MBDPL Season 1 — client demo is now live.','All teams, player profiles and match results shown here are sample data.']
}
const money = n => '₹'+Number(n||0).toLocaleString('en-IN')
const load = () => { try { return {...initial,...JSON.parse(localStorage.getItem('mbdpl-data')||'{}')} } catch { return initial } }
const save = d => localStorage.setItem('mbdpl-data',JSON.stringify(d))
const teamName = (d,id) => d.teams.find(t=>t.id===id)?.name || 'TBC'
const uid = () => Math.random().toString(36).slice(2,9)
const api = import.meta.env.VITE_API_URL || ''

function App(){
  const [data,setData] = useState(load)
  const [page,setPage] = useState('Overview')
  const [admin,setAdmin] = useState(false)
  const [pin,setPin] = useState('')
  const [loginOpen,setLoginOpen] = useState(false)
  const [installPrompt,setInstallPrompt] = useState(null)
  const [toast,setToast] = useState('')
  const [search,setSearch] = useState('')
  const [modal,setModal] = useState(null)
  const [connected,setConnected] = useState(false)
  const [adminToken,setAdminToken] = useState('')

  useEffect(()=>{ save(data) },[data])
  useEffect(()=>{
    if('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(()=>{})
    const handler=e=>{e.preventDefault();setInstallPrompt(e)}
    window.addEventListener('beforeinstallprompt',handler)
    return ()=>window.removeEventListener('beforeinstallprompt',handler)
  },[])
  useEffect(()=>{
    if(!api) return
    fetch(`${api}/api/health`).then(r=>r.json()).then(async x=>{
      setConnected(!!x.ok && x.database==='connected')
      if(x.database==='connected'){
        const response=await fetch(`${api}/api/state`)
        if(response.ok){const saved=await response.json();if(saved)setData(saved)}
      }
    }).catch(()=>setConnected(false))
  },[])
  const notify = msg=>{setToast(msg);setTimeout(()=>setToast(''),2600)}
  const update = fn=>setData(old=>{const next=fn(structuredClone(old)); if(api && adminToken) fetch(`${api}/api/state`,{method:'PUT',headers:{'Content-Type':'application/json','Authorization':`Bearer ${adminToken}`},body:JSON.stringify(next)}).then(r=>{if(!r.ok)notify('Cloud save failed. Check admin session and MongoDB.')}).catch(()=>notify('Cloud save failed. Changes remain in this browser.')); return next})
  const install = async()=>{
    if(installPrompt){installPrompt.prompt();await installPrompt.userChoice;setInstallPrompt(null)}
    else notify('On iPhone: Share → Add to Home Screen. On Android: browser menu → Install app.')
  }
  const login = async e=>{e.preventDefault();if(api && connected){try{const r=await fetch(`${api}/api/auth/login`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pin})});const body=await r.json();if(!r.ok)throw Error(body.error||'Login failed');setAdminToken(body.token);setAdmin(true);setLoginOpen(false);setPin('');notify('Secure admin session started');return}catch(err){notify(err.message);return}}if(pin==='2468'){setAdmin(true);setLoginOpen(false);setPin('');notify('Demo admin access enabled (browser only)')}else notify('Incorrect demo PIN')}
  const nav = [
    ['Overview',Home],['Live Centre',Radio],['Teams',ShieldCheck],['Players',Users],
    ['Fixtures & Results',CalendarDays],['Points Table',Trophy],['Auction Room',Gavel]
  ]
  const adminNav = [['Admin Dashboard',LayoutDashboard],['Manage Tournament',Settings]]
  const stats = [
    ['TEAMS',data.teams.length,Users],['REGISTERED PLAYERS',data.players.length,Activity],
    ['MATCHES',data.matches.length,CalendarDays],['AUCTION SOLD',data.players.filter(p=>p.status==='SOLD').length,Wallet]
  ]
  const filteredPlayers = data.players.filter(p=>(p.name+' '+p.role+' '+teamName(data,p.team)).toLowerCase().includes(search.toLowerCase()))
  const saveTeam = item=>{update(d=>{const i=d.teams.findIndex(x=>x.id===item.id);if(i<0)d.teams.push(item);else d.teams[i]=item;return d});setModal(null);notify('Team saved')}
  const savePlayer = item=>{update(d=>{const i=d.players.findIndex(x=>x.id===item.id);if(i<0)d.players.push(item);else d.players[i]=item;return d});setModal(null);notify('Player saved')}
  const saveMatch = item=>{update(d=>{const i=d.matches.findIndex(x=>x.id===item.id);if(i<0)d.matches.push(item);else d.matches[i]=item;return d});setModal(null);notify('Fixture saved')}
  const deleteItem = (key,id)=>{if(!confirm('Delete this demo item?'))return;update(d=>{d[key]=d[key].filter(x=>x.id!==id);return d});notify('Item deleted')}
  const startAuction = ()=>update(d=>{d.auction.active=true;d.auction.currentPlayer=d.players.find(p=>p.status==='AVAILABLE')?.id||'';d.auction.currentBid=d.players.find(p=>p.status==='AVAILABLE')?.base||5000;d.auction.bidTeam='';return d})
  const bid = teamId=>update(d=>{const t=d.teams.find(x=>x.id===teamId);if(!t||t.purse<d.auction.currentBid+1000)return d;d.auction.currentBid+=1000;d.auction.bidTeam=teamId;d.auction.history.unshift({team:teamId,amount:d.auction.currentBid,at:new Date().toLocaleTimeString()});return d})
  const closeAuction = sold=>update(d=>{const p=d.players.find(x=>x.id===d.auction.currentPlayer);if(p){p.status=sold&&d.auction.bidTeam?'SOLD':'UNSOLD';p.team=sold?d.auction.bidTeam:'';p.sold=sold?d.auction.currentBid:0;if(sold){const t=d.teams.find(x=>x.id===p.team);t.purse-=p.sold}}d.auction.active=false;d.auction.currentPlayer=d.players.find(x=>x.status==='AVAILABLE')?.id||'';d.auction.currentBid=d.players.find(x=>x.status==='AVAILABLE')?.base||5000;d.auction.bidTeam='';return d})
  const current = data.players.find(p=>p.id===data.auction.currentPlayer)

  return <div className="app">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Trophy size={23}/></div><div><b>MBDPL<span> S1</span></b><small>TOURNAMENT HUB</small></div></div>
      <div className="season-label">SEASON 01 <span className="live-dot"/></div>
      <div className="nav-label">TOURNAMENT</div>
      {nav.map(([label,Icon])=><button key={label} className={'nav-item '+(page===label?'active':'')} onClick={()=>setPage(label)}><Icon size={17}/>{label}{label==='Live Centre'&&<i/>}</button>)}
      {admin&&<><div className="nav-label admin-label">ADMIN CONSOLE</div>{adminNav.map(([label,Icon])=><button key={label} className={'nav-item '+(page===label?'active':'')} onClick={()=>setPage(label)}><Icon size={17}/>{label}</button>)}</>}
      <div className="sidebar-bottom"><div className="demo-card"><div className="demo-chip">DEMO MODE</div><b>Season 1 preview</b><p>Sample tournament data. Safe to explore and edit.</p><button onClick={()=>notify('Demo reset is available by clearing this site’s local storage.')}>About demo <ArrowUpRight size={13}/></button></div><div className="admin-link">{admin?<><span className="admin-avatar">A</span><span><b>Demo Admin</b><small>Administrator</small></span><button title="Logout" onClick={()=>{setAdmin(false);setAdminToken('');setPage('Overview')}}><LogIn size={16}/></button></>:<button className="login-link" onClick={()=>setLoginOpen(true)}><ShieldCheck size={16}/> Admin login <ChevronRight size={15}/></button>}</div></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="mobile-brand"><Trophy size={20}/> MBDPL <span>S1</span></div><div className="crumb">TOURNAMENT / <b>{page.toUpperCase()}</b></div><div className="top-actions"><span className={'connection '+(connected?'good':'')}>{connected?'● DATABASE CONNECTED':'● DEMO DATA'}</span><button className="icon-btn" onClick={()=>notify('No new announcements')}><Bell size={17}/></button><button className="install-btn" onClick={install}><Download size={15}/> Install App</button></div></header>
      <div className="content">
        {page==='Overview'&&<><section className="hero"><div className="hero-copy"><div className="eyebrow"><span/> {data.tournament.status} <span className="line"/></div><h1>{data.tournament.name}<em>{data.tournament.season}</em></h1><p>{data.tournament.tagline}</p><div className="hero-meta"><span><CalendarDays size={14}/> Season 1</span><span><Activity size={14}/> {data.tournament.venue}</span></div><div className="hero-buttons"><button className="primary" onClick={()=>setPage('Live Centre')}><Radio size={16}/> Explore live centre</button><button className="secondary" onClick={()=>setPage('Fixtures & Results')}>View fixtures <ArrowUpRight size={15}/></button></div></div><div className="hero-art"><div className="orb orb1"/><div className="orb orb2"/><div className="ball"><span/></div><div className="hero-stamp"><small>THE ROAD TO</small><b>GLORY</b><span>✦ MBDPL ✦</span></div><div className="hero-season">2026 <span>•</span> 2027</div></div></section>
          <div className="stats-grid">{stats.map(([label,value,Icon])=><div className="stat-card" key={label}><div className="stat-top"><span>{label}</span><Icon size={17}/></div><b>{value.toString().padStart(2,'0')}</b><small>Season 1 overview</small></div>)}</div>
          <div className="section-head"><div><span className="eyebrow-text">THE COMPETITION</span><h2>League overview</h2></div><button className="text-btn" onClick={()=>setPage('Points Table')}>Full standings <ChevronRight size={15}/></button></div>
          <div className="overview-grid"><div className="panel"><div className="panel-head"><div><h3>Top of the table</h3><small>Current demo standings</small></div><Trophy size={18}/></div><div className="table-head"><span>TEAM</span><span>P</span><span>W</span><span>PTS</span></div>{[...data.teams].sort((a,b)=>b.points-a.points).map((t,i)=><div className="table-row" key={t.id}><div className="team-cell"><span className="team-badge" style={{'--team':t.color}}>{t.short}</span><b>{t.name}</b>{i===0&&<Crown size={14} className="crown"/>}</div><span>{t.played}</span><span>{t.won}</span><b>{t.points}</b></div>)}</div><div className="panel announce"><div className="panel-head"><div><h3>League bulletin</h3><small>Latest tournament updates</small></div><Bell size={18}/></div>{data.announcements.map((a,i)=><div className="announcement" key={i}><span className="announce-icon"><Zap size={15}/></span><p>{a}</p></div>)}</div></div>
          <div className="section-head"><div><span className="eyebrow-text">ON THE CALENDAR</span><h2>Upcoming fixtures</h2></div><button className="text-btn" onClick={()=>setPage('Fixtures & Results')}>All fixtures <ChevronRight size={15}/></button></div><div className="fixture-strip">{data.matches.filter(m=>m.status==='UPCOMING').slice(0,2).map(m=><MatchCard key={m.id} m={m} d={data}/>)}</div>
        </>}
        {page==='Live Centre'&&<><PageTitle kicker="MATCHDAY EXPERIENCE" title="Live centre" desc="Follow match action and the live tournament desk."/><div className="live-banner"><div className="live-tag"><span/> LIVE MATCH CENTRE</div><h2>THE GAME IS <em>ON.</em></h2><p>Live scoring controls are available in the admin console. This demo shows sample match data.</p><button className="primary" onClick={()=>setPage(admin?'Admin Dashboard':'Auction Room')}>Open tournament desk <ArrowUpRight size={15}/></button></div><div className="section-head"><div><span className="eyebrow-text">LATEST ACTION</span><h2>Match centre</h2></div></div><div className="fixture-strip">{data.matches.map(m=><MatchCard key={m.id} m={m} d={data}/>)}</div></>}
        {page==='Teams'&&<><PageTitle kicker="THE FRANCHISES" title="Meet the teams" desc="Four demo franchises competing for the Season 1 title." action={admin&&<button className="primary small" onClick={()=>setModal({type:'team',item:{id:'t'+uid(),name:'New Team',short:'NT',color:'#1d7bff',owner:'Team Owner',purse:100000,played:0,won:0,lost:0,points:0,nrr:'0.00'}})}><Plus size={15}/> Add team</button>}/><div className="team-grid">{data.teams.map((t,i)=><div className="team-card" key={t.id}><div className="team-card-top" style={{'--team':t.color}}><span className="team-large">{t.short}</span><span className="team-number">FRANCHISE 0{i+1}</span></div><div className="team-card-body"><h3>{t.name}</h3><p>{t.owner}</p><div className="team-metrics"><div><small>PLAYED</small><b>{t.played}</b></div><div><small>POINTS</small><b>{t.points}</b></div><div><small>SQUAD</small><b>{data.players.filter(p=>p.team===t.id).length}</b></div></div><div className="team-footer"><span><Wallet size={14}/> {money(t.purse)} purse</span>{admin&&<button onClick={()=>setModal({type:'team',item:t})}><Pencil size={14}/> Edit</button>}</div></div></div>)}</>}
        {page==='Players'&&<><PageTitle kicker="THE PLAYER POOL" title="Player directory" desc="Browse the registered players and their auction status." action={admin&&<button className="primary small" onClick={()=>setModal({type:'player',item:{id:'p'+uid(),name:'New Player',role:'Batter',team:'',base:5000,sold:0,status:'AVAILABLE'}})}><Plus size={15}/> Add player</button>}/><div className="toolbar"><div className="searchbox"><Search size={16}/><input placeholder="Search players, roles or teams..." value={search} onChange={e=>setSearch(e.target.value)}/></div><span className="result-count">{filteredPlayers.length} PLAYERS</span></div><div className="player-grid">{filteredPlayers.map(p=><div className="player-card" key={p.id}><div className="player-avatar">{p.name.split(' ').map(x=>x[0]).join('').slice(0,2)}</div><div className="player-info"><b>{p.name}</b><small>{p.role} · {teamName(data,p.team)}</small></div><span className={'status '+p.status.toLowerCase()}>{p.status}</span><div className="player-price"><small>{p.status==='SOLD'?'SOLD FOR':'BASE PRICE'}</small><b>{money(p.status==='SOLD'?p.sold:p.base)}</b></div>{admin&&<button className="edit-icon" onClick={()=>setModal({type:'player',item:p})}><Pencil size={14}/></button>}</div>)}</div></>}
        {page==='Fixtures & Results'&&<><PageTitle kicker="MATCH SCHEDULE" title="Fixtures & results" desc="The road to the MBDPL Season 1 final." action={admin&&<button className="primary small" onClick={()=>setModal({type:'match',item:{id:'m'+uid(),round:'LEAGUE MATCH',date:'2026-12-22',time:'10:00 AM',venue:'Mira Bhayandar Cricket Ground',a:data.teams[0]?.id,b:data.teams[1]?.id,scoreA:'—',scoreB:'—',result:'',status:'UPCOMING'}})}><Plus size={15}/> Add fixture</button>}/><div className="fixture-list">{data.matches.map(m=><div className="fixture-wrap" key={m.id}><MatchCard m={m} d={data}/>{admin&&<button className="edit-fixture" onClick={()=>setModal({type:'match',item:m})}><Pencil size={14}/> Edit match</button>}</div>)}</div></>}
        {page==='Points Table'&&<><PageTitle kicker="THE RACE FOR THE TITLE" title="Points table" desc="Standings update as match results are entered."/><div className="panel standings"><div className="table-head standings-head"><span>POS / TEAM</span><span>P</span><span>W</span><span>L</span><span>NRR</span><span>PTS</span></div>{[...data.teams].sort((a,b)=>b.points-a.points).map((t,i)=><div className="table-row standings-row" key={t.id}><div className="team-cell"><b className="rank">{String(i+1).padStart(2,'0')}</b><span className="team-badge" style={{'--team':t.color}}>{t.short}</span><b>{t.name}</b></div><span>{t.played}</span><span>{t.won}</span><span>{t.lost}</span><span>{t.nrr}</span><b>{t.points}</b></div>)}</div><p className="footnote">Demo standings only. Official points and net run rate should be updated after verified match results.</p></>}
        {page==='Auction Room'&&<><PageTitle kicker="PLAYER ACQUISITION" title="Auction room" desc="A live bidding simulation for the MBDPL Season 1 player pool." action={admin&&<button className="primary small" onClick={startAuction}><Gavel size={15}/> Start auction</button>}/><div className="auction-layout"><div className="auction-main panel">{data.auction.active&&current?<><div className="live-tag"><span/> BIDDING LIVE</div><div className="auction-player"><div className="player-avatar big">{current.name.split(' ').map(x=>x[0]).join('').slice(0,2)}</div><div><small>CURRENT PLAYER</small><h2>{current.name}</h2><p>{current.role} · Base {money(current.base)}</p></div></div><div className="bid-amount"><small>CURRENT BID</small><b>{money(data.auction.currentBid)}</b><span>{data.auction.bidTeam?teamName(data,data.auction.bidTeam):'Opening bid'}</span></div>{admin&&<div className="bid-actions">{data.teams.map(t=><button key={t.id} onClick={()=>bid(t.id)} disabled={t.purse<data.auction.currentBid+1000}>{t.short} + ₹1,000</button>)}</div>}{admin&&<div className="auction-controls"><button className="primary" onClick={()=>closeAuction(true)}>Hammer sold</button><button className="secondary" onClick={()=>closeAuction(false)}>Mark unsold</button></div>}</>:<div className="auction-empty"><div className="auction-icon"><Gavel size={28}/></div><h2>THE AUCTION FLOOR</h2><p>{admin?'Start the auction to begin player bidding.':'Auction is not currently live. Check back for updates.'}</p>{admin&&<button className="primary" onClick={startAuction}><Zap size={15}/> Start demo auction</button>}</div>}</div><div className="panel purse-panel"><h3>Team purse</h3><small>Remaining auction budget</small>{data.teams.map(t=><div className="purse-row" key={t.id}><div><span className="team-badge mini" style={{'--team':t.color}}>{t.short}</span><b>{t.name}</b></div><strong>{money(t.purse)}</strong></div>)}</div></div><div className="panel history-panel"><div className="panel-head"><div><h3>Recent bids</h3><small>Live auction activity</small></div><Activity size={18}/></div>{data.auction.history.length?data.auction.history.slice(0,8).map((h,i)=><div className="history-row" key={i}><span>{teamName(data,h.team)}</span><b>{money(h.amount)}</b><small>{h.at}</small></div>):<p className="muted">No bids yet. Start the demo auction to see activity.</p>}</div></>}
        {page==='Admin Dashboard'&&admin&&<><PageTitle kicker="CONTROL ROOM" title="Admin dashboard" desc="Manage the tournament demo from one control centre."/><div className="stats-grid">{stats.map(([label,value,Icon])=><div className="stat-card" key={label}><div className="stat-top"><span>{label}</span><Icon size={17}/></div><b>{value}</b><small>Current demo records</small></div>)}</div><div className="admin-grid"><div className="panel"><h3>Quick actions</h3><div className="quick-actions"><button onClick={()=>setPage('Teams')}><Users/> Manage teams <ChevronRight/></button><button onClick={()=>setPage('Players')}><Activity/> Manage players <ChevronRight/></button><button onClick={()=>setPage('Fixtures & Results')}><CalendarDays/> Manage fixtures <ChevronRight/></button><button onClick={()=>setPage('Auction Room')}><Gavel/> Open auction room <ChevronRight/></button><button onClick={()=>setPage('Manage Tournament')}><Settings/> Tournament settings <ChevronRight/></button></div></div><div className="panel"><h3>Demo system status</h3><div className="system-line"><span>Frontend demo</span><b className="ok">ACTIVE</b></div><div className="system-line"><span>MongoDB API</span><b className={connected?'ok':'warn'}>{connected?'CONNECTED':'NOT CONFIGURED'}</b></div><div className="system-line"><span>Live event transport</span><b className="warn">DEMO / API DEPENDENT</b></div><div className="system-line"><span>Installable PWA</span><b className="ok">CONFIGURED</b></div><p className="footnote">For a real event, configure MongoDB and deploy the API before using this system for official records.</p></div></div></>}
        {page==='Manage Tournament'&&admin&&<><PageTitle kicker="LEAGUE CONFIGURATION" title="Tournament settings" desc="Changes saved here are reflected across the public tournament pages."/><form className="panel settings-form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);update(d=>{d.tournament={...d.tournament,name:f.get('name'),short:f.get('short'),season:f.get('season'),tagline:f.get('tagline'),venue:f.get('venue'),status:f.get('status')};d.announcements=[f.get('announcement'),...d.announcements.slice(1)];return d});notify('Tournament settings updated on the public demo')}}><h3>Public tournament identity</h3><div className="form-grid"><label>League name<input name="name" defaultValue={data.tournament.name}/></label><label>Short name<input name="short" defaultValue={data.tournament.short}/></label><label>Season label<input name="season" defaultValue={data.tournament.season}/></label><label>Venue<input name="venue" defaultValue={data.tournament.venue}/></label><label className="full">Tagline<input name="tagline" defaultValue={data.tournament.tagline}/></label><label>Tournament status<select name="status" defaultValue={data.tournament.status}><option>DEMO SEASON</option><option>REGISTRATION OPEN</option><option>AUCTION LIVE</option><option>TOURNAMENT LIVE</option><option>COMPLETED</option></select></label><label className="full">Latest announcement<textarea name="announcement" defaultValue={data.announcements[0]}/></label></div><button className="primary" type="submit"><Check size={16}/> Save and publish changes</button></form><div className="panel danger-zone"><h3>Demo data</h3><p>Reset all changes made in this browser and restore sample data.</p><button className="secondary" onClick={()=>{if(confirm('Reset all local demo edits?')){localStorage.removeItem('mbdpl-data');setData(structuredClone(initial));notify('Demo data reset')}}}>Reset demo data</button></div></>}
      </div>
      <footer><span>© MBDPL SEASON 1 · CLIENT PREVIEW</span><span>BUILT FOR THE LOVE OF THE GAME <b>✦</b></span></footer>
    </main>
    {loginOpen&&<div className="overlay" onClick={()=>setLoginOpen(false)}><form className="login-modal" onSubmit={login} onClick={e=>e.stopPropagation()}><button type="button" className="close" onClick={()=>setLoginOpen(false)}><X/></button><div className="brand-mark"><ShieldCheck/></div><span className="eyebrow-text">RESTRICTED ACCESS</span><h2>Admin sign in</h2><p>Enter the demo PIN to access tournament controls.</p><label>4-digit demo PIN<input autoFocus type="password" inputMode="numeric" maxLength="4" value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,''))} placeholder="••••"/></label><button className="primary full-btn">Continue to admin <ArrowUpRight size={15}/></button><small className="demo-hint">DEMO PIN: 2468 · Change before production use</small></form></div>}
    {modal&&<EditModal modal={modal} data={data} onClose={()=>setModal(null)} onTeam={saveTeam} onPlayer={savePlayer} onMatch={saveMatch}/>}
    {toast&&<div className="toast"><Check size={16}/>{toast}</div>}
  </div>
}

function PageTitle({kicker,title,desc,action}){return <div className="page-title"><div><span className="eyebrow-text">{kicker}</span><h1>{title}</h1><p>{desc}</p></div>{action}</div>}
function MatchCard({m,d}){return <div className="match-card"><div className="match-top"><span>{m.round}</span><span className={'match-status '+m.status.toLowerCase()}>{m.status}</span></div><div className="match-teams"><div><span className="team-badge" style={{'--team':d.teams.find(t=>t.id===m.a)?.color||'#1d7bff'}}>{d.teams.find(t=>t.id===m.a)?.short||'TBC'}</span><b>{teamName(d,m.a)}</b><strong>{m.scoreA}</strong></div><span className="versus">VS</span><div><span className="team-badge" style={{'--team':d.teams.find(t=>t.id===m.b)?.color||'#e7b957'}}>{d.teams.find(t=>t.id===m.b)?.short||'TBC'}</span><b>{teamName(d,m.b)}</b><strong>{m.scoreB}</strong></div></div><div className="match-bottom"><span><CalendarDays size={13}/>{m.date}</span><span><Clock3 size={13}/>{m.time}</span></div>{m.result&&<div className="match-result">{m.result}</div>}</div>}
function EditModal({modal,data,onClose,onTeam,onPlayer,onMatch}){
 const item=modal.item; const [form,setForm]=useState({...item})
 const change=(k,v)=>setForm(f=>({...f,[k]:v}))
 const field=(label,key,type='text',opts=null)=><label>{label}{opts?<select value={form[key]||''} onChange={e=>change(key,e.target.value)}>{opts.map(o=><option value={o.value}>{o.label}</option>)}</select>:<input type={type} value={form[key]??''} onChange={e=>change(key,type==='number'?Number(e.target.value):e.target.value)}/>}</label>
 const submit=e=>{e.preventDefault(); if(modal.type==='team')onTeam(form);if(modal.type==='player')onPlayer(form);if(modal.type==='match')onMatch(form)}
 return <div className="overlay" onClick={onClose}><form className="edit-modal" onSubmit={submit} onClick={e=>e.stopPropagation()}><button type="button" className="close" onClick={onClose}><X/></button><span className="eyebrow-text">ADMIN EDITOR</span><h2>{item.id&&modal.type==='team'?'Edit team':item.id&&modal.type==='player'?'Edit player':item.id&&modal.type==='match'?'Edit fixture':'Add '+modal.type}</h2><div className="form-grid">
 {modal.type==='team'&&<>{field('Team name','name')}{field('Short code','short')}{field('Team owner','owner')}{field('Remaining purse','purse','number')}{field('Accent colour','color')}</>}
 {modal.type==='player'&&<>{field('Player name','name')}{field('Role','role','text',['Batter','Bowler','All-rounder','Wicketkeeper'].map(x=>({value:x,label:x})))}{field('Team','team','text',[{value:'',label:'Unassigned'},...data.teams.map(t=>({value:t.id,label:t.name}))])}{field('Base price','base','number')}{field('Status','status','text',['AVAILABLE','SOLD','UNSOLD'].map(x=>({value:x,label:x})))}</>}
 {modal.type==='match'&&<>{field('Round / match label','round')}{field('Date','date','date')}{field('Time','time')}{field('Venue','venue')}{field('Team A','a','text',data.teams.map(t=>({value:t.id,label:t.name})))}{field('Team B','b','text',data.teams.map(t=>({value:t.id,label:t.name})))}{field('Team A score','scoreA')}{field('Team B score','scoreB')}{field('Status','status','text',['UPCOMING','LIVE','COMPLETED'].map(x=>({value:x,label:x})))}{field('Result','result')}</>}
 </div><button className="primary full-btn">Save changes <Check size={15}/></button></form></div>
}
