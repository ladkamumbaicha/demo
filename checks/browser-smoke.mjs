import assert from 'node:assert/strict';
import {chromium,firefox,webkit} from 'playwright';
const base='http://127.0.0.1:5173';
if(process.env.MBDPL_STATE_ID!=='ci-test')throw Error('Run only with disposable CI state');
for(let n=0;;n++){try{if((await fetch(base)).ok)break}catch{}if(n===30)throw Error('Vite failed to start');await new Promise(r=>setTimeout(r,1000))}
for(const [name,engine] of Object.entries({chromium,firefox,webkit})){const browser=await engine.launch();try{for(const viewport of [{width:1440,height:900},{width:768,height:1024},{width:390,height:844},{width:320,height:640}]){const context=await browser.newContext({viewport,serviceWorkers:'block'});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));try{
await page.goto(base);await page.getByRole('heading',{name:'Auction room',exact:true}).waitFor();
assert.equal(await page.locator('.history-panel').count(),1);assert.equal(await page.locator('.sold-tracker').count(),1);await page.getByRole('button',{name:'Zoom view'}).click();assert.equal(await page.locator('.broadcast-mode').count(),1);await page.getByRole('button',{name:'Exit zoom'}).click();
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow');
assert.equal(await page.locator('.app').evaluate(e=>getComputedStyle(e).userSelect),'text');
await page.getByRole('button',{name:'Team squads & budgets',exact:true}).click();await page.getByRole('heading',{name:'Meet the teams'}).waitFor();assert.equal(await page.locator('.team-card').count(),6);
await page.getByRole('button',{name:'Admin login'}).click();await page.getByLabel('Admin PIN').fill(process.env.ADMIN_PIN);await page.getByRole('button',{name:'Continue to admin'}).click();await page.getByRole('heading',{name:'Manage your league'}).waitFor();
await page.getByRole('button',{name:'Add / edit players'}).click();await page.getByRole('heading',{name:'Player directory'}).waitFor();await page.getByRole('button',{name:'Add player'}).click();await page.getByLabel('Player name').fill('Browser check');assert.equal(await page.getByLabel('Player name').inputValue(),'Browser check');
if(name==='chromium'&&viewport.width===1440){
 await page.getByRole('button',{name:'Save changes'}).click();await page.locator('.edit-modal').waitFor({state:'hidden'});await page.getByRole('button',{name:'Live auction console',exact:true}).click();await page.getByLabel('Player number / name').fill('1');await page.getByRole('button',{name:'Bring player to stage'}).click();await page.getByText('BIDDING LIVE',{exact:true}).waitFor();
 const observer=await context.newPage();await observer.goto(base+'/?live=1');await observer.getByText('BIDDING LIVE',{exact:true}).waitFor();await observer.getByRole('button',{name:'Enable sound'}).click();await observer.getByRole('button',{name:'Sound on'}).waitFor();
 await page.getByLabel('Choose team').selectOption('t1');await page.getByLabel('Custom total bid (₹)').fill('4321');await page.getByRole('button',{name:'Confirm bid · ₹4,321'}).click();await observer.locator('.bid-amount').getByText('₹4,321',{exact:true}).waitFor();
 page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Confirm sold'}).click();await observer.locator('.sale-result').waitFor();await observer.locator('.sold-tracker').getByText('Browser check',{exact:true}).waitFor();assert.equal(await observer.locator('.sale-price').textContent(),'₹4,321');await observer.close();await page.getByRole('button',{name:'Player roster',exact:true}).click();await page.getByRole('button',{name:'Delete player',exact:true}).waitFor();page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Delete player',exact:true}).click();await page.getByText('0 PLAYERS',{exact:true}).waitFor();
}
assert.deepEqual(errors,[]);console.log(`${name} ${viewport.width}x${viewport.height}: PASS`);
}finally{await context.close()}}}finally{await browser.close()}}
