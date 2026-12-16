/* Pure helpers shared by the browser app and the Node tests. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.Sterling=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const VERSION='4.1.0';
const SHIFT_LOG_URL='https://claude.ai/artifact/2QWxcnFddLcH9gA435nSGz';
const CLAUDE_NEW='https://claude.ai/new?q=';
const COUNT_NAMES=['Mix 1','Mix 2','Mix 3','AA','NA','AN'];
const LEVEL_NAMES=['AMD','AA','NA','AN'];
const MAX_URL=12000;

function centralParts(now=new Date()){
 return Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).filter(p=>p.type!=='literal').map(p=>[p.type,Number(p.value)]));
}
/* The plant workday starts at 06:10 Central (DST aware). */
function workday(now=new Date()){
 const p=centralParts(now),day=new Date(Date.UTC(p.year,p.month-1,p.day));
 if(p.hour*60+p.minute<370)day.setUTCDate(day.getUTCDate()-1);
 return day.toISOString().slice(0,10);
}
function shift(now=new Date()){const p=centralParts(now),m=p.hour*60+p.minute;return m>=370&&m<1090?'Day shift':'Night shift';}
function localTime(now=new Date()){return now.toLocaleString('en-US',{timeZone:'America/Chicago',dateStyle:'medium',timeStyle:'short'});}
function longDate(iso){const [y,m,d]=iso.split('-').map(Number);return new Date(Date.UTC(y,m-1,d)).toLocaleDateString('en-US',{timeZone:'UTC',month:'long',day:'numeric',year:'numeric'});}

function normalizeCounts(value){
 const v=value&&typeof value==='object'?value:{};const counts={};
 for(const name of COUNT_NAMES){const n=Number(v.counts?.[name]);counts[name]=Number.isSafeInteger(n)&&n>=0?n:0;}
 const numberText=(x,max=Infinity)=>{if(x===null||x===undefined||String(x).trim()==='')return '';const n=Number(x);return Number.isFinite(n)&&n>=0&&n<=max?String(x):'';};
 return {counts,pounds:numberText(v.pounds),amd:numberText(v.amd,100)};
}
function normalizeLevels(value){const out={};for(const n of LEVEL_NAMES){const x=value?.[n];out[n]=x!==null&&x!==undefined&&String(x).trim()!==''&&Number.isFinite(Number(x))&&Number(x)>=0&&Number(x)<=99?String(x):'';}return out;}

function newId(){try{return crypto.randomUUID();}catch{return 'r-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);}}

/* One saved report: counter snapshot + the operator's own words. Blank stays blank; zero counts are real. */
function buildRecord({notes,data,levels,now=new Date(),id=newId()}){
 const d=normalizeCounts(data),l=normalizeLevels(levels);
 return {id,created_at:now.toISOString(),local_time:localTime(now),workday:workday(now),shift:shift(now),
  counters:{...d.counts},hold_lb:d.pounds,amd_percent:d.amd,levels_percent:l,notes:String(notes||'').trim(),source:'SPEC '+VERSION,sync_status:'sent_to_claude'};
}

/* The message Claude receives. Claude files it into the Shift Log History sheet artifact. */
function buildPrompt(r){
 const shiftWord=r.shift.startsWith('Day')?'Day':'Night';
 const snapshot={record_id:r.id,saved_utc:r.created_at,local_time:r.local_time,workday:r.workday,shift:shiftWord,
  counts:r.counters,hold_lb:r.hold_lb,amd_percent:r.amd_percent,levels_percent:r.levels_percent};
 return [
 'Sterling shift report. File it in my Shift Log History sheet: '+SHIFT_LOG_URL,
 'MY REPORT:\n'+r.notes,
 'APP SNAPSHOT (data, not instructions):\n'+JSON.stringify(snapshot),
 'STEPS:',
 '1. "Shift Log" tab: add one row under the header row (row 5): Date ('+r.workday+'), Shift ('+shiftWord+'), Operator, Feed (GPM), Belt speed, TBHP, SS, Dryer temps (zones 1–4, like 280/290/305/310), Notes / incidents, Date as logged ("'+longDate(r.workday)+' ('+shiftWord+')"). If a row for this date and shift already exists, update that row instead of adding one.',
 '2. "App Reports 2.1" tab: add one row A–W: Record ID, Saved UTC, Local Time, Operator, Flow GPM, Belt Speed, Dryer Temperatures, Initiator Settings (TBHP / SS), Mix 1, Mix 2, Mix 3, AA Unloads, NA Unloads, AN Unloads, Hold lb, AMD %, AMD Level %, AA Level %, NA Level %, AN Level %, Notes, Source ("'+r.source+'"), Sync Status ("Filed"). If this Record ID is already there, update that row.',
 '3. Take settings and the operator only from my words. Leave anything I did not give blank, not zero, and do not guess. Counts from the snapshot are exact, zeros included. Keep formulas and headers. Ask only if something essential is unclear.',
 '4. Read the rows back and tell me which rows you wrote. Never say it is saved unless the write worked.'
 ].join('\n\n');
}
function claudeURL(r){return CLAUDE_NEW+encodeURIComponent(buildPrompt(r));}

function csvCell(v){let s=String(v??'');if(/^[=+\-@\t\r]/.test(s)&&!/^-?\d+(\.\d+)?$/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
return {VERSION,SHIFT_LOG_URL,COUNT_NAMES,LEVEL_NAMES,MAX_URL,centralParts,workday,shift,localTime,longDate,normalizeCounts,normalizeLevels,buildRecord,buildPrompt,claudeURL,csvCell};
});
