import assert from 'node:assert/strict';
import {chromium,firefox,webkit} from 'playwright';
const base='http://127.0.0.1:5173';
if(process.env.MBDPL_STATE_ID!=='ci-test')throw Error('Run only with disposable CI state');
for(let n=0;;n++){try{if((await fetch(base)).ok)break}catch{}if(n===30)throw Error('Vite failed to start');await new Promise(r=>setTimeout(r,1000))}
for(const [name,engine] of Object.entries({chromium,firefox,webkit})){const browser=await engine.launch();try{for(const viewport of [{width:1440,height:900},{width:768,height:1024},{width:390,height:844},{width:320,height:640}]){const context=await browser.newContext({viewport,serviceWorkers:'block'});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));try{
await page.goto(base);await page.getByRole('heading',{name:'Auction room',exact:true}).waitFor();
assert.equal(await page.locator('.history-panel').count(),1);
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow');
assert.equal(await page.locator('.app').evaluate(e=>getComputedStyle(e).userSelect),'none');
if(viewport.width<=760)await page.getByRole('button',{name:'Menu',exact:true}).click();
await page.getByRole('button',{name:'Teams',exact:true}).click();await page.getByRole('heading',{name:'Meet the teams'}).waitFor();assert.equal(await page.locator('.team-card').count(),6);
if(viewport.width<=760)await page.getByRole('button',{name:'Menu',exact:true}).click();
await page.getByRole('button',{name:'Admin login'}).click();await page.getByLabel('Admin PIN').fill(process.env.ADMIN_PIN);await page.getByRole('button',{name:'Continue to admin'}).click();await page.getByRole('heading',{name:'Manage your league'}).waitFor();
await page.getByRole('button',{name:'Add / edit players'}).click();await page.getByRole('heading',{name:'Player directory'}).waitFor();await page.getByRole('button',{name:'Add player'}).click();await page.getByLabel('Player name').fill('Browser check');assert.equal(await page.getByLabel('Player name').inputValue(),'Browser check');
assert.deepEqual(errors,[]);console.log(`${name} ${viewport.width}x${viewport.height}: PASS`);
}finally{await context.close()}}}finally{await browser.close()}}
