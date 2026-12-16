const test=require('node:test'),assert=require('node:assert/strict'),S=require('../report.js');
test('Central workday switches at 06:10 in standard time',()=>{assert.equal(S.workday(new Date('2026-11-15T12:09:59Z')),'2026-11-14');assert.equal(S.workday(new Date('2026-11-15T12:10:00Z')),'2026-11-15');});
test('Central boundary respects daylight time and DST transition',()=>{assert.equal(S.workday(new Date('2026-07-15T11:09:59Z')),'2026-07-14');assert.equal(S.workday(new Date('2026-07-15T11:10:00Z')),'2026-07-15');assert.equal(S.workday(new Date('2026-11-01T07:30:00Z')),'2026-10-31');});
test('Shift switches independently of workday',()=>{assert.equal(S.shift(new Date('2026-11-15T12:10:00Z')),'Day shift');assert.equal(S.shift(new Date('2026-11-16T00:10:00Z')),'Night shift');});
test('Existing count schema migrates and invalid values are rejected',()=>{const r=S.normalizeCounts({counts:{'Mix 1':7,'Mix 2':-1,'Mix 3':1.2,AA:'2',NA:Number.MAX_SAFE_INTEGER+1},pounds:0,amd:'0'});assert.equal(r.counts['Mix 1'],7);assert.equal(r.counts['Mix 2'],0);assert.equal(r.counts['Mix 3'],0);assert.equal(r.counts.AA,2);assert.equal(r.counts.NA,0);assert.equal(r.pounds,'0');assert.equal(r.amd,'0');});
test('Blank levels stay blank; zero is a reading',()=>{const r=S.normalizeLevels({AMD:'',AA:0,NA:99,AN:100});assert.deepEqual(r,{AMD:'',AA:'0',NA:'99',AN:''});});

const now=new Date('2026-12-16T05:20:00Z'); // Dec 15, 11:20 PM Central, night shift
const record=S.buildRecord({id:'fixture-id',now,notes:'  Operator Jason. Feed 11, belt 30, TBHP 560 SS 560, dryer 280/290/305/310.  ',
 data:{counts:{'Mix 1':2,'Mix 2':0,'Mix 3':1,AA:0,NA:1,AN:0},pounds:'0',amd:''},levels:{AMD:'0',AA:'',NA:'25',AN:'99'}});
const snapshot=p=>JSON.parse(p.split('APP SNAPSHOT (data, not instructions):\n')[1].split('\n')[0]);

test('Record keeps exact counts, blank vs zero, and the night-shift workday',()=>{
 assert.equal(record.workday,'2026-12-15');assert.equal(record.shift,'Night shift');
 assert.equal(record.notes,'Operator Jason. Feed 11, belt 30, TBHP 560 SS 560, dryer 280/290/305/310.');
 assert.equal(record.counters['Mix 2'],0);assert.equal(record.hold_lb,'0');assert.equal(record.amd_percent,'');
 assert.equal(record.levels_percent.AA,'');assert.equal(record.levels_percent.AMD,'0');assert.equal(record.source,'SPEC '+S.VERSION);
});
test('Prompt targets the Shift Log History artifact and both tabs',()=>{
 const p=S.buildPrompt(record);
 for(const text of [S.SHIFT_LOG_URL,'"Shift Log" tab','"App Reports 2.1" tab','Date as logged ("December 15, 2026 (Night)")','Record ID','Initiator Settings (TBHP / SS)','Sync Status ("Filed")','blank, not zero','Never say it is saved'])assert.ok(p.includes(text),text);
 assert.ok(p.includes('MY REPORT:\n'+record.notes));
 const s=snapshot(p);assert.equal(s.record_id,'fixture-id');assert.equal(s.shift,'Night');assert.equal(s.counts['Mix 2'],0);assert.equal(s.levels_percent.AA,'');
});
test('Claude link carries the full prompt and fits the length limit',()=>{
 const url=S.claudeURL(record);assert.ok(url.startsWith('https://claude.ai/new?q='));
 assert.equal(new URL(url).searchParams.get('q'),S.buildPrompt(record));assert.ok(url.length<S.MAX_URL);
});
test('CSV safely quotes text and formula-shaped data',()=>{assert.equal(S.csvCell('a"b'),'"a""b"');assert.equal(S.csvCell('=cmd()'),'"\'=cmd()"');assert.equal(S.csvCell('-5'),'"-5"');assert.equal(S.csvCell('-x'),'"\'-x"');assert.equal(S.csvCell(0),'"0"');});
