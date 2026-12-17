// Simulação mínima dos serviços do Google Apps Script, para testar Codigo.gs no Node.
const MOCK = { mails: [], triggers: [], props: {}, cache: {}, now: new Date(), files: [], folders: {} };
function shift(d){ return new Date(d.getTime() - 3*3600000); }
function pad(n,l=2){ return String(n).padStart(l,'0'); }
function isoWeek(d){ const t=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())); const day=t.getUTCDay()||7; t.setUTCDate(t.getUTCDate()+4-day); const y=new Date(Date.UTC(t.getUTCFullYear(),0,1)); return [t.getUTCFullYear(), Math.ceil(((t-y)/86400000+1)/7)]; }
const Utilities = {
  getUuid(){ const h=()=>Math.floor(Math.random()*16).toString(16); return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,h); },
  formatDate(d, tz, f){
    const s = shift(d);
    const map = { yyyy:s.getUTCFullYear(), MM:pad(s.getUTCMonth()+1), dd:pad(s.getUTCDate()), HH:pad(s.getUTCHours()), mm:pad(s.getUTCMinutes()), ss:pad(s.getUTCSeconds()) };
    if (f === 'H') return String(s.getUTCHours());
    if (f === 'u') return String(s.getUTCDay() || 7);
    if (f === "YYYY-'S'ww") { const [y,w]=isoWeek(s); return y+'-S'+pad(w); }
    return f.replace(/yyyy|MM|dd|HH|mm|ss/g, k => map[k]);
  },
  newBlob(content, type, name){ return { content, type, name, getAs(t){ return { kind:'pdf', from:content, name:'', setName(n){ this.name=n; return this; } }; } }; }
};
class Range {
  constructor(sh, r, c, nr, nc){ Object.assign(this,{sh,r,c,nr,nc}); }
  setValues(v){ v.forEach((row,i)=>row.forEach((x,j)=>this.sh.set(this.r+i,this.c+j,x))); return this; }
  setValue(x){ this.sh.set(this.r,this.c,x); return this; }
  getValues(){ const o=[]; for(let i=0;i<this.nr;i++){ const row=[]; for(let j=0;j<this.nc;j++) row.push(this.sh.get(this.r+i,this.c+j)); o.push(row);} return o; }
  setNumberFormat(){ return this; } setFontWeight(){ return this; }
}
class Sheet {
  constructor(name){ this.name=name; this.rows=[]; }
  getName(){ return this.name; }
  set(r,c,x){ while(this.rows.length<r) this.rows.push([]); this.rows[r-1][c-1]=x; }
  get(r,c){ const v=(this.rows[r-1]||[])[c-1]; return v===undefined?'':v; }
  appendRow(a){ this.rows.push(a.slice()); }
  getLastRow(){ return this.rows.length; }
  getLastColumn(){ return Math.max(0,...this.rows.map(r=>r.length)); }
  getRange(r,c,nr=1,nc=1){ if (typeof r==='string') return new Range(this,1,1,0,0); return new Range(this,r,c,nr,nc); }
  clear(){ this.rows=[]; } setFrozenRows(){} deleteRows(a,n){ this.rows.splice(a-1,n); }
}
const ss = { sheets: [new Sheet('Página1')], getSheetByName(n){ return this.sheets.find(s=>s.name===n)||null; }, insertSheet(n){ const s=new Sheet(n); this.sheets.push(s); return s; }, deleteSheet(s){ this.sheets=this.sheets.filter(x=>x!==s); }, getSheets(){ return this.sheets; }, getId(){ return 'PLANILHA'; }, getName(){ return 'Céu Inscrições'; } };
const SpreadsheetApp = { getActiveSpreadsheet(){ return ss; }, openById(){ return ss; }, getUi(){ return { createMenu(){ const m={addItem(){return m;},addSeparator(){return m;},addToUi(){}}; return m; } }; } };
const CacheService = { getScriptCache(){ return { get(k){ return MOCK.cache[k]||null; }, put(k,v){ MOCK.cache[k]=v; } }; } };
const LockService = { getScriptLock(){ return { waitLock(){}, releaseLock(){} }; } };
const PropertiesService = { getScriptProperties(){ return { getProperty(k){ return MOCK.props[k]||null; }, setProperty(k,v){ MOCK.props[k]=v; } }; } };
const MailApp = { sendEmail(o){ MOCK.mails.push(o); } };
const ScriptApp = { getProjectTriggers(){ return MOCK.triggers; }, deleteTrigger(t){ MOCK.triggers=MOCK.triggers.filter(x=>x!==t); }, newTrigger(h){ const b={ timeBased(){return b;}, everyHours(){return b;}, create(){ MOCK.triggers.push({getHandlerFunction(){return h;}}); } }; return b; } };
function mkFile(name){ return { name, created:new Date(MOCK.files.length*1000), trashed:false, getDateCreated(){return this.created;}, setTrashed(v){this.trashed=v;} }; }
const DriveApp = {
  getFoldersByName(n){ const f=MOCK.folders[n]; let used=false; return { hasNext(){ return !!f && !used; }, next(){ used=true; return f; } }; },
  createFolder(n){ const f={ name:n, files:[], getFiles(){ const l=this.files.filter(x=>!x.trashed); let i=0; return { hasNext(){return i<l.length;}, next(){return l[i++];} }; } }; MOCK.folders[n]=f; return f; },
  getFileById(){ return { makeCopy(name, folder){ const f=mkFile(name); MOCK.files.push(f); folder.files.push(f); return f; } }; }
};
const ContentService = { MimeType:{JSON:'json'}, createTextOutput(s){ return { s, setMimeType(){ return this; } }; } };

const Session = { getActiveUser(){ return { getEmail(){ return MOCK.usuario||''; } }; } };
const HtmlService = { createHtmlOutput(h){ const o={ html:h, setTitle(){return o;}, addMetaTag(){return o;} }; return o; } };
