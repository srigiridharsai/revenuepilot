import React, { useEffect, useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, ArrowDownRight, ArrowUpRight, Bell, CalendarDays, Check, ChevronDown, CircleHelp, Command, CreditCard, Download, Filter, Gauge, Globe2, LayoutDashboard, LifeBuoy, LogOut, Menu, MessageSquareText, MoreHorizontal, Plus, Search, Send, Settings, Sparkles, Target, Users, Wallet, X, Zap } from 'lucide-react';

const seedLeads = [
  {id:1,name:'Aarav Mehta',company:'Northstar Studio',email:'aarav@northstar.in',value:48000,status:'Qualified',source:'Website',date:'2026-12-16'},
  {id:2,name:'Priya Sharma',company:'Bloom & Co.',email:'priya@bloomco.in',value:32000,status:'Proposal',source:'Instagram',date:'2026-12-15'},
  {id:3,name:'Kabir Rao',company:'Rao Fitness',email:'kabir@raofitness.in',value:18500,status:'New',source:'Referral',date:'2026-12-14'},
  {id:4,name:'Ananya Iyer',company:'Mango Tree Cafe',email:'ananya@mangotree.in',value:62000,status:'Won',source:'WhatsApp',date:'2026-12-12'},
  {id:5,name:'Rohan Das',company:'PixelCraft',email:'rohan@pixelcraft.in',value:27000,status:'Contacted',source:'Website',date:'2026-12-11'},
  {id:6,name:'Ishita Nair',company:'Nair Wellness',email:'ishita@nairwellness.in',value:41000,status:'Proposal',source:'Referral',date:'2026-12-10'},
];
const seedTasks = [
  {id:1,title:'Send proposal to Bloom & Co.',due:'Today',done:false,tag:'Sales'},
  {id:2,title:'Follow up with Northstar Studio',due:'Today',done:false,tag:'Follow-up'},
  {id:3,title:'Review this week’s campaign results',due:'Tomorrow',done:false,tag:'Marketing'},
  {id:4,title:'Prepare December client invoices',due:'Dec 22',done:true,tag:'Finance'},
];
const chartData = [{day:'Mon',value:18},{day:'Tue',value:26},{day:'Wed',value:22},{day:'Thu',value:38},{day:'Fri',value:31},{day:'Sat',value:47},{day:'Sun',value:58}];
const money = n => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };

const API_BASE = import.meta.env.PROD ? '' : (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '');

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const raw = response.status === 204 ? '' : await response.text();
  let data = null;
  if (raw) {
    try { data = JSON.parse(raw); } catch { data = raw; }
  }
  if (!response.ok) {
    const detail = typeof data === 'string' ? data : data?.detail;
    throw new Error(detail || `API request failed (${response.status})`);
  }
  return data;
}

const fromApiLead = lead => ({ ...lead, value: Number(lead.value || 0), date: lead.created_at?.slice(0, 10) || '' });
const fromApiTask = task => ({ ...task, due: task.due_date || 'No date' });

function App(){
  const [page,setPage]=useState('Overview'); const [mobileOpen,setMobileOpen]=useState(false);
  const [leads,setLeads]=useState([]); const [tasks,setTasks]=useState([]);
  const [loading,setLoading]=useState(true); const [apiError,setApiError]=useState('');
  const [query,setQuery]=useState(''); const [modal,setModal]=useState(false); const [toast,setToast]=useState('');
  const [draft,setDraft]=useState({name:'',company:'',email:'',value:'',status:'New',source:'Website'});
  const [prompt,setPrompt]=useState(''); const [channel,setChannel]=useState('Instagram'); const [generated,setGenerated]=useState('');
  const [filter,setFilter]=useState('All');
  const notify=(msg)=>{setToast(msg);window.setTimeout(()=>setToast(''),2600)};

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setLoading(true);
      try {
        const [leadRows, taskRows] = await Promise.all([
          apiRequest('/api/leads'),
          apiRequest('/api/tasks'),
        ]);
        if (!active) return;
        setLeads(leadRows.map(fromApiLead));
        setTasks(taskRows.map(fromApiTask));
        setApiError('');
      } catch (error) {
        if (active) setApiError(error.message || 'Could not connect to the RevenuePilot API.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadData();
    return () => { active = false; };
  }, []);
  const total=leads.reduce((s,l)=>s+Number(l.value||0),0); const won=leads.filter(l=>l.status==='Won').reduce((s,l)=>s+Number(l.value||0),0);
  const visible=useMemo(()=>leads.filter(l=>(filter==='All'||l.status===filter)&&`${l.name} ${l.company} ${l.email}`.toLowerCase().includes(query.toLowerCase())),[leads,filter,query]);
  const addLead = async (e) => {
    e.preventDefault();
    try {
      const saved = await apiRequest('/api/leads', {
        method: 'POST',
        body: JSON.stringify({ ...draft, value: Number(draft.value) }),
      });
      setLeads(current => [fromApiLead(saved), ...current]);
      setDraft({name:'',company:'',email:'',value:'',status:'New',source:'Website'});
      setModal(false);
      setApiError('');
      notify('Lead saved to the database');
    } catch (error) {
      setApiError(error.message || 'Could not save the lead.');
      notify('Lead could not be saved');
    }
  };

  const deleteLead = async (id) => {
    try {
      await apiRequest(`/api/leads/${id}`, { method: 'DELETE' });
      setLeads(current => current.filter(lead => lead.id !== id));
      notify('Lead deleted from the database');
    } catch (error) {
      setApiError(error.message || 'Could not delete the lead.');
    }
  };

  const toggleTask = async (id) => {
    const task = tasks.find(item => item.id === id);
    if (!task) return;
    try {
      const saved = await apiRequest(`/api/tasks/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: task.title,
          due_date: task.due_date || null,
          tag: task.tag || 'General',
          done: !task.done,
        }),
      });
      setTasks(current => current.map(item => item.id === id ? fromApiTask(saved) : item));
      setApiError('');
    } catch (error) {
      setApiError(error.message || 'Could not update the task.');
      notify('Task update failed');
    }
  };

  const addTask = async () => {
    const title = window.prompt('What needs to get done?');
    if (!title?.trim()) return;
    try {
      const saved = await apiRequest('/api/tasks', {
        method: 'POST',
        body: JSON.stringify({ title: title.trim(), due_date: null, tag: 'General', done: false }),
      });
      setTasks(current => [fromApiTask(saved), ...current]);
      setApiError('');
      notify('Task saved to the database');
    } catch (error) {
      setApiError(error.message || 'Could not create the task.');
      notify('Task could not be saved');
    }
  };

  const deleteTask = async (id) => {
    try {
      await apiRequest(`/api/tasks/${id}`, { method: 'DELETE' });
      setTasks(current => current.filter(task => task.id !== id));
      notify('Task deleted from the database');
    } catch (error) {
      setApiError(error.message || 'Could not delete the task.');
    }
  };
  const createContent=()=>{if(!prompt.trim())return;setGenerated(`🚀 ${prompt.trim()}\n\nAt ${channel}, your next step should feel simple and valuable. Share one useful insight, show the result customers can expect, and invite them to start a conversation.\n\nReady to grow? Send us a message.\n\n#SmallBusiness #Growth #${channel.replace(/\W/g,'')}`);};
  const nav=[['Overview',LayoutDashboard],['Leads & CRM',Users],['Tasks',CalendarDays],['AI Studio',Sparkles],['Analytics',Activity]];
  const go=(p)=>{setPage(p);setMobileOpen(false);};
  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen?'open':''}`}>
      <div className="brand"><div className="brand-mark"><Gauge size={19}/></div><span>revenue<span className="brand-light">pilot</span></span><button className="mobile-close" onClick={()=>setMobileOpen(false)}><X size={18}/></button></div>
      <div className="workspace"><div className="workspace-avatar">N</div><div><b>Northstar workspace</b><small>Free plan</small></div><ChevronDown size={15}/></div>
      <div className="nav-label">WORKSPACE</div><nav>{nav.map(([label,Icon])=><button key={label} className={`nav-item ${page===label?'active':''}`} onClick={()=>go(label)}><Icon size={18}/><span>{label}</span>{label==='Leads & CRM'&&<em>{leads.length}</em>}</button>)}</nav>
      <div className="nav-label tools-label">MANAGE</div><nav><button className="nav-item" onClick={()=>notify('Billing settings are coming soon')}><CreditCard size={18}/><span>Billing</span></button><button className="nav-item" onClick={()=>notify('Settings are coming soon')}><Settings size={18}/><span>Settings</span></button></nav>
      <div className="sidebar-bottom"><div className="upgrade-card"><div className="upgrade-icon"><Zap size={16}/></div><b>Unlock more growth</b><p>Get smarter workflows and more AI credits.</p><button onClick={()=>notify('Plans will be available soon')}>Explore plans <ArrowUpRight size={14}/></button></div><div className="profile"><div className="profile-avatar">GS</div><div><b>Giri Sai</b><small>Owner account</small></div><MoreHorizontal size={18}/></div></div>
    </aside>
    <main className="main-area"><header className="topbar"><button className="hamburger" onClick={()=>setMobileOpen(true)}><Menu/></button><div className="crumb">Workspace <span>/</span> <b>{page}</b></div><div className="top-actions"><button className="icon-button" onClick={()=>notify('You’re all caught up')}><Search size={18}/></button><button className="icon-button notification" onClick={()=>notify('No new notifications')}><Bell size={18}/><i/></button><div className="top-avatar">GS</div></div></header>
      <div className="page-wrap">
        <div role="status" style={{marginBottom:16,fontSize:11,color:apiError?'#ff9b9b':loading?'#aeb5c8':'#77d6a4'}}>
          {apiError ? `API connection issue: ${apiError}` : loading ? 'Syncing with RevenuePilot API…' : '● Connected to RevenuePilot API'}
        </div>
        {page==='Overview'&&<>
          <div className="welcome-row"><div><div className="eyebrow">THURSDAY, DECEMBER 18, 2026</div><h1>Your business at a glance<span>.</span></h1><p className="subhead">Here’s what’s happening with your business today.</p></div><button className="primary-btn" onClick={()=>setModal(true)}><Plus size={17}/> Add new lead</button></div>
          <div className="metric-grid"><Metric icon={Wallet} label="Pipeline value" value={money(total)} change="12.8%" note="vs. last month" positive/><Metric icon={Target} label="Won revenue" value={money(won)} change="8.2%" note="vs. last month" positive/><Metric icon={Users} label="Active leads" value={String(leads.length).padStart(2,'0')} change="4 new" note="this week" positive/><Metric icon={Activity} label="Conversion rate" value="24.8%" change="2.4%" note="vs. last month" positive/></div>
          <div className="content-grid"><section className="panel revenue-panel"><div className="panel-head"><div><h2>Revenue overview</h2><p>Track how your business is performing</p></div><button className="select-button" onClick={()=>notify('Showing the last 7 days')}>Last 7 days <ChevronDown size={14}/></button></div><div className="chart-summary"><strong>₹2,48,500</strong><span className="trend"><ArrowUpRight size={15}/> 18.6%</span><small>Revenue generated</small></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{top:12,right:6,left:-22,bottom:0}}><defs><linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7667f8" stopOpacity={0.25}/><stop offset="100%" stopColor="#7667f8" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#242b3c" strokeDasharray="4 5" vertical={false}/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill:'#788197',fontSize:11}} dy={10}/><YAxis axisLine={false} tickLine={false} tick={{fill:'#788197',fontSize:11}}/><Tooltip contentStyle={{background:'#171e30',border:'1px solid #30384d',borderRadius:10,color:'#fff'}}/><Area type="monotone" dataKey="value" stroke="#8b7dff" strokeWidth={2.5} fill="url(#revenueFill)"/></AreaChart></ResponsiveContainer></div></section>
          <section className="panel tasks-panel"><div className="panel-head"><div><h2>Today’s priorities</h2><p>Keep the momentum going</p></div><button className="text-link" onClick={()=>go('Tasks')}>View all</button></div><div className="task-list">{tasks.slice(0,4).map(t=><div className={`task-row ${t.done?'completed':''}`} key={t.id}><button className="task-check" onClick={()=>toggleTask(t.id)}>{t.done&&<Check size={13}/>}</button><div className="task-copy"><b>{t.title}</b><small>{t.tag}</small></div><span className="task-due">{t.due}</span></div>)}</div><button className="add-task" onClick={()=>go('Tasks')}><Plus size={15}/> Manage tasks</button></section></div>
          <section className="panel leads-panel"><div className="panel-head"><div><h2>Recent leads</h2><p>Your latest opportunities</p></div><button className="text-link" onClick={()=>go('Leads & CRM')}>View pipeline <ArrowUpRight size={14}/></button></div><LeadTable leads={leads.slice(0,4)}/></section>
          <div className="bottom-grid"><section className="panel ai-banner"><div className="ai-orb"><Sparkles size={22}/></div><div><span className="eyebrow">REVENUEPILOT AI</span><h2>Your next growth move, made easier.</h2><p>Turn a business goal into a practical campaign or follow-up plan.</p></div><button className="secondary-btn" onClick={()=>go('AI Studio')}>Open AI Studio <ArrowUpRight size={15}/></button></section><section className="panel insight-panel"><div className="insight-icon"><Activity size={17}/></div><div><b>Pipeline insight</b><p>You have {leads.filter(l=>l.status==='Proposal').length} proposals waiting. A timely follow-up could move them forward.</p></div></section></div>
        </>}
        {page==='Leads & CRM'&&<><div className="welcome-row"><div><div className="eyebrow">CUSTOMER RELATIONSHIPS</div><h1>Leads & CRM<span>.</span></h1><p className="subhead">Every opportunity, organised in one place.</p></div><button className="primary-btn" onClick={()=>setModal(true)}><Plus size={17}/> Add new lead</button></div><section className="panel leads-panel full-panel"><div className="toolbar"><div className="search-field"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search leads or companies..."/></div><div className="filter-wrap"><Filter size={15}/><select value={filter} onChange={e=>setFilter(e.target.value)}>{['All','New','Contacted','Qualified','Proposal','Won'].map(x=><option>{x}</option>)}</select></div></div><LeadTable leads={visible} onDelete={deleteLead}/></section></>}
        {page==='Tasks'&&<><div className="welcome-row"><div><div className="eyebrow">STAY ON TRACK</div><h1>Tasks & follow-ups<span>.</span></h1><p className="subhead">Small actions create consistent growth.</p></div><button className="primary-btn" onClick={addTask}><Plus size={17}/> Add task</button></div><section className="panel task-page-panel"><div className="panel-head"><div><h2>Your task list</h2><p>{tasks.filter(t=>!t.done).length} tasks remaining</p></div><span className="completion-pill">{tasks.filter(t=>t.done).length}/{tasks.length} completed</span></div>{tasks.map(t=><div className={`task-row large ${t.done?'completed':''}`} key={t.id}><button className="task-check" onClick={()=>toggleTask(t.id)}>{t.done&&<Check size={13}/>}</button><div className="task-copy"><b>{t.title}</b><small>{t.tag}</small></div><span className="task-due">{t.due}</span><button className="icon-button" onClick={()=>deleteTask(t.id)}><X size={15}/></button></div>)}</section></>}
        {page==='AI Studio'&&<><div className="welcome-row"><div><div className="eyebrow">YOUR CREATIVE SIDEKICK</div><h1>AI content studio<span>.</span></h1><p className="subhead">Create a first draft for your next customer-facing post.</p></div><div className="ai-pill"><Sparkles size={14}/> AI ASSISTANT</div></div><div className="studio-grid"><section className="panel studio-form"><div className="studio-title"><div className="studio-icon"><Sparkles/></div><div><h2>Campaign composer</h2><p>Give your idea a direction. We’ll shape a draft.</p></div></div><label>What are you promoting?</label><textarea value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="e.g. A festive offer for my neighbourhood coffee shop..." rows={5}/><label>Choose a channel</label><div className="channel-options">{['Instagram','LinkedIn','WhatsApp','Facebook'].map(c=><button className={channel===c?'chosen':''} onClick={()=>setChannel(c)}>{c}</button>)}</div><button className="primary-btn generate-btn" onClick={createContent}><Sparkles size={16}/> Generate content draft</button><p className="disclaimer">Draft generation is a local demo. Connect an AI provider to enable live model responses.</p></section><section className="panel preview-panel"><div className="panel-head"><div><h2>Draft preview</h2><p>Your content will appear here</p></div><span className="draft-label">DRAFT</span></div>{generated?<><div className="generated-copy">{generated}</div><button className="secondary-btn copy-btn" onClick={()=>{navigator.clipboard?.writeText(generated);notify('Draft copied to clipboard')}}><Download size={15}/> Copy draft</button></>:<div className="empty-preview"><div className="empty-sparkle"><Sparkles/></div><b>Your next great post starts here</b><p>Describe your offer or idea, choose a channel, and generate a draft.</p></div>}</section></div></>}
        {page==='Analytics'&&<><div className="welcome-row"><div><div className="eyebrow">MAKE BETTER DECISIONS</div><h1>Business analytics<span>.</span></h1><p className="subhead">A clearer view of your current sales pipeline.</p></div><button className="secondary-btn" onClick={()=>notify('Report export is coming soon')}><Download size={16}/> Export report</button></div><div className="metric-grid"><Metric icon={Wallet} label="Total pipeline" value={money(total)} change="Live" note="from active leads" positive/><Metric icon={Target} label="Closed revenue" value={money(won)} change={`${leads.filter(l=>l.status==='Won').length} deals`} note="won opportunities" positive/><Metric icon={Users} label="Total leads" value={String(leads.length)} change="Live" note="in your workspace" positive/><Metric icon={Gauge} label="Win rate" value={`${leads.length?Math.round(leads.filter(l=>l.status==='Won').length/leads.length*100):0}%`} change="Live" note="based on current leads" positive/></div><section className="panel analytics-panel"><div className="panel-head"><div><h2>Pipeline breakdown</h2><p>Lead value grouped by stage</p></div></div>{['New','Contacted','Qualified','Proposal','Won'].map(stage=>{const amount=leads.filter(l=>l.status===stage).reduce((s,l)=>s+Number(l.value),0);return <div className="bar-row" key={stage}><span>{stage}</span><div className="bar-track"><div className="bar-fill" style={{width:`${total?amount/total*100:0}%`}}/></div><b>{money(amount)}</b></div>})}</section></>}
      </div><footer className="footer"><span>© 2026 RevenuePilot</span><span><Globe2 size={13}/> Built for ambitious small businesses</span></footer></main>
    {mobileOpen&&<div className="scrim" onClick={()=>setMobileOpen(false)}/>}
    {modal&&<div className="modal-backdrop" onClick={()=>setModal(false)}><form className="modal" onClick={e=>e.stopPropagation()} onSubmit={addLead}><div className="modal-head"><div><h2>Add a new lead</h2><p>Capture the next business opportunity.</p></div><button type="button" className="icon-button" onClick={()=>setModal(false)}><X/></button></div><label>Contact name</label><input required value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})} placeholder="e.g. Aisha Khan"/><label>Company</label><input required value={draft.company} onChange={e=>setDraft({...draft,company:e.target.value})} placeholder="Business name"/><label>Email address</label><input type="email" value={draft.email} onChange={e=>setDraft({...draft,email:e.target.value})} placeholder="name@company.com"/><div className="form-row"><div><label>Potential value (₹)</label><input required type="number" min="0" value={draft.value} onChange={e=>setDraft({...draft,value:e.target.value})} placeholder="25000"/></div><div><label>Stage</label><select value={draft.status} onChange={e=>setDraft({...draft,status:e.target.value})}>{['New','Contacted','Qualified','Proposal','Won'].map(s=><option>{s}</option>)}</select></div></div><label>Lead source</label><select value={draft.source} onChange={e=>setDraft({...draft,source:e.target.value})}>{['Website','Instagram','WhatsApp','Referral','LinkedIn','Other'].map(s=><option>{s}</option>)}</select><div className="modal-actions"><button type="button" className="secondary-btn" onClick={()=>setModal(false)}>Cancel</button><button className="primary-btn" type="submit"><Plus size={16}/> Save lead</button></div></form></div>}
    {toast&&<div className="toast"><Check size={16}/>{toast}</div>}
  </div>
}
function Metric({icon:Icon,label,value,change,note,positive}){return <section className="panel metric-card"><div className="metric-top"><div className="metric-icon"><Icon size={18}/></div><span className="metric-change"><ArrowUpRight size={13}/>{change}</span></div><div className="metric-value">{value}</div><div className="metric-label">{label}</div><div className="metric-note">{note}</div></section>}
function LeadTable({leads,onDelete}){return <div className="table-scroll"><table><thead><tr><th>CONTACT</th><th>COMPANY</th><th>VALUE</th><th>STAGE</th><th>SOURCE</th>{onDelete&&<th/>}</tr></thead><tbody>{leads.map(l=><tr key={l.id}><td><div className="contact-cell"><div className="contact-avatar">{l.name.split(' ').map(n=>n[0]).join('').slice(0,2)}</div><div><b>{l.name}</b><small>{l.email||'No email added'}</small></div></div></td><td>{l.company}</td><td className="value-cell">{money(l.value)}</td><td><span className={`status status-${l.status.toLowerCase()}`}>{l.status}</span></td><td>{l.source}</td>{onDelete&&<td><button className="icon-button" onClick={()=>onDelete(l.id)}><MoreHorizontal size={16}/></button></td>}</tr>)}</tbody></table>{leads.length===0&&<div className="no-results">No leads match this search.</div>}</div>}
export default App;
