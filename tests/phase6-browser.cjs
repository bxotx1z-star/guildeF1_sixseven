const { chromium } = require(process.env.F1_PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const http = require('node:http');

const root = process.cwd();
const base = 'http://127.0.0.1:3981';
const original = global.fetch;
const start = Date.parse('2024-09-01T13:07:00Z');
const year = new Date().getUTCFullYear();
const races = [
  ['monza','Monza','Italy','45.6156','9.2811'],
  ['monaco','Monte Carlo','Monaco','43.7347','7.4206'],
].map(([id,city,country,lat,long],i)=>({season:String(year),round:String(i+1),date:year+'-01-01',
 raceName:city+' GP',Circuit:{circuitId:id,circuitName:city,Location:{locality:city,country,lat,long}}}));
const driverIds=[1,4];
global.fetch=(url,...args)=>{
 const u=new URL(String(url));
 if(u.hostname==='api.jolpi.ca'){
  const list=u.pathname.endsWith('races.json')?races:[];
  return Promise.resolve(Response.json({MRData:{limit:'100',offset:'0',total:String(list.length),RaceTable:{Races:list}}}));
 }
 if(u.hostname!=='api.openf1.org')return original(url,...args);
 const endpoint=u.pathname.split('/').at(-1),season=+(u.searchParams.get('year')??2024);
 if(season===2023)return Promise.resolve(new Response(null,{status:403}));
 const session_key=8751,meeting_key=123;
 const d=Number(u.searchParams.get('driver_number'));
 const rows={
  meetings:[{year:season,meeting_key,meeting_name:'Fixture GP'}],
  sessions:[{year:season,meeting_key,session_key,session_name:'Race',date_start:'2024-09-01T13:00:00Z',date_end:'2024-09-01T15:00:00Z'}],
  drivers:driverIds.map(driver_number=>({driver_number,session_key,full_name:'Fixture Driver '+driver_number})),
  laps:[{session_key,driver_number:d,lap_number:3,date_start:new Date(start).toISOString(),lap_duration:89.1}],
  car_data:Array.from({length:45},(_,i)=>({session_key,driver_number:d,date:new Date(start+(i+1)*300).toISOString(),
    speed:170+i,rpm:8000+i*12,n_gear:5,throttle:60,brake:i<2?100:0})),
  location:Array.from({length:30},(_,i)=>({session_key,driver_number:d,date:new Date(start+(i+1)*300).toISOString(),x:i*7,y:i**2})),
 };
 return Promise.resolve(Response.json(rows[endpoint]??[]));
};
(async()=>{
 const application=require(root+'/node_modules/next')({dir:root,dev:false});
 await application.prepare();
 const server=http.createServer(application.getRequestHandler()).listen(3981,'127.0.0.1');
 const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({reducedMotion:'reduce',viewport:{width:1440,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 async function visit(path){assert.equal((await page.goto(base+path)).status(),200);await page.waitForSelector('h1');}
 const startTime=Date.now();
 await visit('/simulator/strategy');
 await page.getByRole('heading',{name:'เปรียบเทียบแผน'}).waitFor();
 console.log('strategy navigation ms',Date.now()-startTime);
 await page.getByLabel('สนาม',{exact:true}).selectOption('monaco');
 await page.getByText('จำนวนรอบ 78').waitFor();
 await page.getByLabel('จำนวนครั้งเข้า Pit').selectOption('2');
 await page.getByLabel('ยางช่วง 3').selectOption('Soft');
 await page.getByRole('button',{name:'Three-stop',exact:true}).click();
 await page.getByLabel('สถานการณ์').selectOption('sc');
 await page.getByText(/ช่วง SC โมเดล/).waitFor();
 await page.getByLabel('เข้าพิทช่วง 1').focus();await page.keyboard.press('ArrowRight');
 await visit('/circuits');
 await page.getByRole('searchbox').fill('mon');
 await page.getByLabel('ประเทศ').selectOption('Italy');
 await page.getByText('พบ 1 สนาม').waitFor();
 await page.getByRole('button',{name:'ดูตำแหน่งบนลูกโลก'}).click();
 await page.locator('main canvas').waitFor();
 await page.getByRole('link',{name:'Monza · ดูโปรไฟล์'}).click();
 await page.getByText(/5.793 กม./).waitFor();
 await visit('/telemetry?season=2024');
 await page.getByLabel('กรังด์ปรีซ์',{exact:true}).selectOption('123');
 await page.getByLabel('เซสชันย้อนหลัง').selectOption('8751');
 await page.getByLabel('นักขับ A').selectOption('1');
 await page.getByLabel('รอบ A').selectOption('3');
 await page.getByRole('img',{name:'กราฟความเร็ว'}).waitFor();
 await page.getByLabel('นักขับ B (เปรียบเทียบ)').selectOption('4');
 await page.getByLabel('รอบ B').selectOption('3');
 await page.getByText(/B · Fixture Driver 4 · รอบ/).waitFor();
 await page.getByRole('button',{name:'เล่น',exact:true}).click();
 await page.getByRole('button',{name:'หยุด',exact:true}).click();
 await page.getByRole('button',{name:'ซูมกราฟ'}).click();
 await page.getByLabel('ตำแหน่งรถ A').selectOption('1');
 await page.getByRole('img',{name:'เส้นทางที่รถ A วิ่งในรอบนี้'}).waitFor();
 const telemetry = new URL(page.url()).pathname + new URL(page.url()).search;
 await visit('/telemetry?season=2023');
 await page.getByRole('alert').getByText(/ไม่อนุญาต/).waitFor();
 for(const path of ['/simulator','/simulator/strategy','/circuits','/circuits/monza',telemetry]){
  await visit(path);
  for(const width of [320,360,375,390,430,768,1024,1440,1920]){
   await page.setViewportSize({width,height:850});
   assert(await page.evaluate(()=>[...document.querySelectorAll('main,header,.shell,main section,main svg')].every(el=>el.getBoundingClientRect().right<=innerWidth+2)),path+' overflow at '+width);
  }
 }
 const previous=['/','/basics','/basics/steering-wheel','/race-center','/standings','/drivers','/drivers/norris','/teams','/teams/mclaren','/technology','/technology/car','/technology/power-unit'];
 for(const path of previous)await visit(path);
 assert.deepEqual(errors,[]);
 console.log('45 responsive cases, 12 previous routes, strategy, circuit search/globe, telemetry including comparison, 403 and playback passed');
 await browser.close();server.close();process.exit(0);
})().catch(error=>{console.error(error);process.exit(1)});
