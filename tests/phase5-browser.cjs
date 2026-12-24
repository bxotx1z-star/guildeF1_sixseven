const {chromium}=require(process.env.F1_PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');
const dir=process.cwd(),base='http://127.0.0.1:3979';
const fetchOriginal=global.fetch;
global.fetch=(u,...args)=>String(u).includes('api.jolpi.ca')?Promise.resolve(new Response(null,{status:403})):fetchOriginal(u,...args);
(async()=>{
 const app=require(dir+'/node_modules/next')({dir,dev:false});await app.prepare();
 const server=require('http').createServer(app.getRequestHandler()).listen(3979,'127.0.0.1');
 const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader']});
 const p=await browser.newPage({reducedMotion:'reduce',viewport:{width:1440,height:900}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const start=Date.now();await p.goto(base+'/technology/car');await p.waitForSelector('[data-model=procedural]');
 console.log('ready ms',Date.now()-start);
 if(process.env.F1_CAR_SCREENSHOT) await p.screenshot({path:process.env.F1_CAR_SCREENSHOT});
 const select=p.getByLabel('เลือกชิ้นส่วน');
 await select.selectOption('power-unit');await p.getByRole('heading',{name:'Power Unit',exact:true}).waitFor();
 assert.equal(await p.getByRole('button',{name:'เปิดตัวถัง'}).getAttribute('aria-pressed'),'true');
 await p.getByRole('button',{name:'แยกชิ้นส่วน'}).click();await p.getByLabel('ระดับการแยกชิ้นส่วน').focus();await p.keyboard.press('ArrowRight');
 await p.getByRole('button',{name:'Straight Mode'}).click();
 assert.equal(await p.getByRole('button',{name:'ทิศทางลม'}).getAttribute('aria-pressed'),'true');
 await p.getByRole('button',{name:'บน',exact:true}).click();
 await p.getByRole('button',{name:'ซูมเข้า'}).click();
 await p.getByRole('button',{name:'มุมเดิม'}).click();
 await p.getByRole('button',{name:'เริ่มทัวร์'}).click();await p.getByRole('button',{name:'ถัดไป'}).click();
 assert.equal(await select.inputValue(),'front-wing');
 await p.getByRole('button',{name:'ออกจากทัวร์'}).click();
 await p.getByLabel('คุณภาพกราฟิก').selectOption('low');
 for(const [i,w] of [320,360,375,390,430,768,1024,1440,1920].entries()){
  await p.setViewportSize({width:w,height:840});
  assert(await p.evaluate(()=>[...document.querySelectorAll('main,.shell,main section, main aside')].every(el=>el.getBoundingClientRect().right<=innerWidth+1)),'overflow '+w);
 }
 await p.locator('main canvas').evaluate(c=>c.dispatchEvent(new Event('webglcontextlost',{cancelable:true})));
 await p.getByText(/สูญเสียการเชื่อมต่อ/).waitFor();await p.getByRole('button',{name:'ลองเปิด 3D ใหม่'}).click();await p.waitForSelector('[data-model=procedural]');
 const fallback=await browser.newPage({viewport:{width:320,height:750}});
 await fallback.addInitScript(()=>{const fn=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t==='webgl2'?null:fn.call(this,t,...a)}});
 await fallback.goto(base+'/technology/car');
 await fallback.getByText(/ผังรถ 2D/).waitFor();
 await fallback.getByRole('button',{name:'Gearbox',exact:true}).click();await fallback.getByRole('heading',{name:'Gearbox',exact:true}).waitFor();
 await fallback.getByRole('button',{name:'เริ่มทัวร์'}).click();await fallback.getByRole('button',{name:'ถัดไป'}).click();
 for(const path of ['/','/basics','/basics/steering-wheel','/drivers','/drivers/norris','/teams','/teams/mclaren','/race-center','/standings','/technology','/technology/power-unit']){
  assert.equal((await p.goto(base+path)).status(),200);await p.waitForSelector('h1');
 }
 await p.getByRole('button',{name:'เก็บพลังงาน',exact:true}).click();await p.getByText(/ทำงานเป็นเครื่องกำเนิด/).waitFor();
 await p.getByRole('button',{name:'จ่ายพลังงานไฟฟ้า',exact:true}).click();await p.getByText(/ทำงานเป็นมอเตอร์/).waitFor();
 assert.deepEqual(errors,[]);
 console.log('9 viewports, controls, cutaway, explode, air, active aero, tour, DPR, context loss, fallback and 11 other routes OK');
 await browser.close();server.close();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
