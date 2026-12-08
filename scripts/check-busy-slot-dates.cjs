const fs = require('node:fs');
const assert = require('node:assert/strict');
const { stripTypeScriptTypes } = require('node:module');
const { execFileSync } = require('node:child_process');
if (!process.env.BUSY_DATES_CHILD) {
  for (const TZ of ['UTC', 'Europe/Vienna', 'America/New_York']) {
    process.stdout.write(execFileSync(process.execPath, [__filename], {
      env: { ...process.env, TZ, BUSY_DATES_CHILD: '1' }, encoding: 'utf8',
    }));
  }
  process.exit(0);
}
function load(path, bindings, entry) {
  const source = fs.readFileSync(path, 'utf8')
    .replace(/^import[\s\S]*?from '[^']+'\n/gm, '').replaceAll('export ', '');
  return Function(...Object.keys(bindings), stripTypeScriptTypes(source) + '\nreturn ' + entry)(...Object.values(bindings));
}
const booking = load('src/lib/booking.ts', {}, '{getViennaDateParts, viennaDateTimeToUtc}');
const dates = load('src/lib/busy-slot-dates.ts', booking, '{busySlotBounds, splitBusySlotDays}');
const cases = [
  ['2026-12-10', '2026-12-09T23:00:00.000Z', '2026-12-10T22:59:59.999Z', 24],
  ['2026-07-10', '2026-07-09T22:00:00.000Z', '2026-07-10T21:59:59.999Z', 24],
  ['2026-03-29', '2026-03-28T23:00:00.000Z', '2026-03-29T21:59:59.999Z', 23],
  ['2026-10-25', '2026-10-24T22:00:00.000Z', '2026-10-25T22:59:59.999Z', 25],
];
for (const [date, start, end, hours] of cases) {
  const bounds = dates.busySlotBounds(date);
  assert.equal(bounds.start.toISOString(), start);
  assert.equal(bounds.end.toISOString(), end);
  assert.equal(bounds.end - bounds.start + 1, hours * 3_600_000);
}
assert.equal(dates.busySlotBounds('2026-12-10', 9, 18).start.toISOString(), '2026-12-10T08:00:00.000Z');
for (const args of [['2026-02-30'], [''], ['2026-12-10', 18, 9], ['2026-03-29', 2, 3], ['2026-10-25', 2, 3]]) {
  assert.throws(() => dates.busySlotBounds(...args));
}
const ui = fs.readFileSync('src/components/admin/busy-slots-manager.tsx', 'utf8');
const handler = ui.slice(ui.indexOf('  async function handleSubmit('), ui.indexOf('\n  return (\n    <form'));
const formatter = ui.slice(ui.indexOf('function formatRange('));
const formatRange = Function('getViennaDateParts', stripTypeScriptTypes(formatter) + '\nreturn formatRange')(booking.getViennaDateParts);
for (const [date, start, end] of cases) assert.match(formatRange({slot_start:start, slot_end:end}), /ganzer Tag/);
assert.match(formatRange({slot_start:'2026-12-10T08:00:00Z',slot_end:'2026-12-10T17:00:00Z'}), /09:00–18:00/);
async function submit(options = {}) {
  let payload, error;
  const values = { submitting:false, mode:'single', date:'2026-12-10', wholeDay:true,
    startHour:9, endHour:18, rangeStart:'2026-12-10', rangeEnd:'2026-12-11', reason:' Mock ',
    ...options, ...dates, setError:value=>{error=value}, setSubmitting:()=>{}, onSaved:()=>{},
    fetch:async (_url, init)=>{payload=JSON.parse(init.body);return {ok:true,json:async()=>({ok:true})}} };
  const run = Function(...Object.keys(values), stripTypeScriptTypes(handler) + '\nreturn handleSubmit')(...Object.values(values));
  await run({preventDefault(){}});
  return {payload,error};
}
const field = new Proxy(()=>{}, {get:()=>()=>field});
const z = {string:()=>field,literal:()=>field,boolean:()=>field,object:()=>({safeParse:data=>({success:true,data})})};
async function route(payload, authorized=true, fail=false) {
  const writes=[];
  const POST = load('src/app/api/admin/busy-slots/route.ts', {
    ...dates,z,isAdminLoggedIn:async()=>authorized,
    NextResponse:{json:(body,options={})=>({body,status:options.status||200})},
    supabaseAdmin:{from:()=>({insert:async rows=>{writes.push(rows);return {error:fail?{code:'MOCK'}:null}}})},
    console:{error(){}},
  }, 'POST');
  return {response:await POST({json:async()=>payload}),writes};
}
async function checkActiveBlockList() {
  const now = '2026-12-08T09:00:00.000Z';
  class Clock extends Date { constructor(value) { super(value === undefined ? now : value); } }
  const rows = [
    {id:'active',slot_start:'2026-12-07T23:00:00Z',slot_end:'2026-12-08T22:59:59Z'},
    {id:'future',slot_start:'2026-12-09T08:00:00Z',slot_end:'2026-12-09T09:00:00Z'},
    {id:'expired',slot_start:'2026-12-07T08:00:00Z',slot_end:'2026-12-07T09:00:00Z'},
    {id:'ends-now',slot_start:'2026-12-08T08:00:00Z',slot_end:now},
  ];
  for (const options of [{}, {denied:true}, {dbError:true}]) {
    let queries=0, selected=rows;
    const chain={ select:()=>chain,
      gt(field,value){selected=rows.filter(row=>new Date(row[field])>new Date(value));return chain},
      gte(field,value){selected=rows.filter(row=>new Date(row[field])>=new Date(value));return chain},
      order:async()=>({data:selected,error:options.dbError?{code:'MOCK'}:null}),
    };
    const GET=load('src/app/api/admin/busy-slots/route.ts',{
      Date:Clock,z,...dates,isAdminLoggedIn:async()=>!options.denied,
      NextResponse:{json:(body,options={})=>({body,status:options.status||200})},
      supabaseAdmin:{from(){queries++;return chain}},console:{error(){}},
    },'GET');
    const response=await GET();
    if(options.denied){assert.equal(response.status,401);assert.equal(queries,0)}
    else if(options.dbError)assert.equal(response.status,500);
    else {assert.equal(response.status,200);assert.deepEqual(response.body.slots.map(row=>row.id),['active','future'])}
  }
}
(async()=>{
  await checkActiveBlockList();
  const single=await submit();
  assert.equal(single.payload.startIso,cases[0][1]);assert.equal(single.payload.endIso,cases[0][2]);
  const hours=await submit({wholeDay:false});assert.equal(hours.payload.startIso,'2026-12-10T08:00:00.000Z');
  for (const options of [{date:''},{wholeDay:false,startHour:18,endHour:9},{mode:'range',rangeEnd:'2026-12-09'}]) {
    const r=await submit(options);assert.equal(r.payload,undefined);assert(r.error);
  }
  for (const [first,last,count] of [['2026-12-10','2026-12-11',2],['2026-03-28','2026-03-30',3],['2026-10-24','2026-10-26',3],['2026-12-31','2027-01-01',2]]) {
    const {payload}=await submit({mode:'range',rangeStart:first,rangeEnd:last});
    const {response,writes}=await route(payload);
    assert.equal(response.status,200);assert.equal(response.body.count,count);assert.equal(writes.length,1);
    assert.equal(writes[0][0].slot_start,dates.busySlotBounds(first).start.toISOString());
    assert.equal(writes[0].at(-1).slot_end,dates.busySlotBounds(last).end.toISOString());
    for(let i=1;i<count;i++) assert.equal(new Date(writes[0][i].slot_start)-new Date(writes[0][i-1].slot_end),1);
  }
  const denied=await route(single.payload,false);assert.equal(denied.response.status,401);assert.equal(denied.writes.length,0);
  const invalid=await route({...single.payload,startIso:'bad'});assert.equal(invalid.response.status,400);assert.equal(invalid.writes.length,0);
  const failed=await route(single.payload,true,true);assert.equal(failed.response.status,500);
  console.log('PASS actual helper, UI submit/display and API mocks in '+process.env.TZ+'; winter/summer/DST/year boundary/auth/errors. No external services.');
})().catch(error=>{console.error(error);process.exitCode=1});
