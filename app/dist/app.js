import {tree,light} from './tree.js'
const $ = s => document.querySelector(s)
const icons = {
  gift:'M3 8H21V12H3Z M5 12V21H19V12 M12 8V21 M12 8C-1 8 7 -4 12 8C17 -4 25 8 12 8',
  heart:'M12 21L3.8 13C-3 5 7 -1 12 6C17 -1 27 5 20.2 13Z',
  user:'M16 8A4 4 0 1 1 8 8A4 4 0 1 1 16 8 M4 21C4 12 20 12 20 21',
  menu:'M3 5H21 M3 12H21 M3 19H21',
  close:'M5 5L19 19M19 5L5 19',
  wand:'M3 19L14 8L17 11L6 22ZM11 11L14 14 M6 3V9 M3 6H9 M19 2V6M17 4H21M19 15V21M16 18H22',
  compass:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12 M16.5 7.5L14 14L7.5 16.5L10 10Z',
  search:'M18 10.5A7.5 7.5 0 1 1 3 10.5A7.5 7.5 0 1 1 18 10.5 M16 16L22 22',
  filter:'M3 7H8 M12 7H21 M3 17H13M17 17H21 M12 7A2 2 0 1 1 8 7A2 2 0 1 1 12 7 M17 17A2 2 0 1 1 13 17A2 2 0 1 1 17 17',
  pin:'M12 22S4 14 4 9A8 8 0 1 1 20 9Q20 14 12 22 M15 9A3 3 0 1 1 9 9A3 3 0 1 1 15 9',
  leaf:'M21 3C17 7 3 2 4 14C6 24 23 20 21 3 M3 22L15 10',
  pause:'M8 5V19 M16 5V19',play:'M6 4V20L20 12Z'
}
const icon = name => `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name==='pause'?3:2}" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`
document.querySelectorAll('[data-icon]').forEach(node => node.outerHTML=icon(node.dataset.icon))
const colors=['#ffda49','#67f3bb','#ff92b8','#92deff','#ffedb9']
for(let i=0;i<36;i++){
  $('#lights').innerHTML+=`<svg viewBox="0 0 94 53"><path d="M0 6Q47 37 94 6" fill="none" stroke="#5b1727" stroke-width="3"/><g style="animation-delay:-${i%7*.54}s;color:${colors[i%5]}" transform="rotate(${i%2?9:-9} 47 22)"><rect x="42" y="20" width="10" height="10" rx="2" fill="#30332c"/><ellipse cx="47" cy="37" rx="7" ry="11" fill="currentColor"/><ellipse cx="44" cy="35" rx="1.4" ry="4" fill="#fff9"/></g></svg>`
}
for(let i=0;i<62;i++){
  $('#snow').innerHTML+=`<i style="left:${i*37%101}%;top:0;font-size:${12+i%6*3}px;animation-duration:${16+i%11}s;animation-delay:-${i*11.7%29}s">${i%4?'•':'❄'}</i>`
}
function motion(paused){
  document.documentElement.classList.toggle('paused',paused)
  $('#pause').innerHTML=icon(paused?'play':'pause')
  $('#pause').title=paused?'Play animations':'Pause animations'
  $('#pause').setAttribute('aria-label',$('#pause').title)
}
motion(matchMedia('(prefers-reduced-motion: reduce)').matches)
$('#pause').onclick=()=>motion(!document.documentElement.classList.contains('paused'))
const now=new Date(), y=now.getFullYear()
const days=Math.round((new Date(y+(now.getMonth()===11&&now.getDate()>25?1:0),11,25)-new Date(y,now.getMonth(),now.getDate()))/86400000)
$('#countdown').textContent=days?`${days} day${days===1?'':'s'} until Christmas`:'Merry Christmas!'
$('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',$('nav').classList.toggle('open'))

const api=window.WISH_API
if(typeof api!=='string'){
  $('#notice').innerHTML='Couldn’t load Wishmas settings. <button>Try again</button>'
  $('#notice button').onclick=()=>location.reload()
  throw new Error('Missing Wishmas configuration')
}
const money=n=>'₹'+Number(n).toLocaleString('en-IN')
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const validLink=url=>{try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password&&u.hostname.includes('.')}catch{return false}}
const key='wishmas-v1-'+(api||'preview')
const userKey=key+'-user'
const tokenKey=key+'-token'
let user=sessionStorage.getItem(userKey)||''
const read=()=>JSON.parse(localStorage.getItem(key)||'{}')
const personal=()=>JSON.parse(localStorage.getItem(key+'-profile-'+user)||'{"saved":[],"mine":[],"gifts":[]}')
let state=personal(), wishes=[],filter='all',busy=false,initial=[]
function save(next){
  localStorage.setItem(key+'-profile-'+user,JSON.stringify(api?{saved:next.saved,mine:[],gifts:[]}:next))
  state=next
}
function identify(name,token){
  user=name
  if(user)sessionStorage.setItem(userKey,name)
  else sessionStorage.removeItem(userKey)
  if(token)sessionStorage.setItem(tokenKey,token)
  else sessionStorage.removeItem(tokenKey)
  state=personal()
  $('#account span').textContent=name?'My activity':'Sign in'
  $('#account').setAttribute('aria-label',name?'My activity':'Sign in')
}
identify(user,sessionStorage.getItem(tokenKey))
function login(next=activity,register=false){
  const title=register?'Create an account':'Sign in to Wishmas'
  const form=api?`<form class="welcome">
    <label>Username<input class="field" name="username" autocomplete="username" required minlength="3" maxlength="24" pattern="[a-zA-Z0-9_]{3,24}" placeholder="Letters, digits or underscores"></label>
    <label>Password<input class="field" type="password" name="password" required minlength="10" maxlength="128" autocomplete="${register?'new-password':'current-password'}" placeholder="At least 10 characters"></label>
    <p class="hint">Use a unique password for this demo. Never enter your Amazon or AWS credentials here.</p>
    <button class="btn red">${register?'Create account':'Sign in'}</button>
    <button class="subaction" type="button" id="switch">${register?'Already registered? Sign in':'New to Wishmas? Create an account'}</button>
    </form>`:`<div class="welcome"><p>This preview uses two demo profiles. Pick one to try posting or gifting, then switch profiles in My activity.</p>
    <button class="btn green" data-demo="Riya">Continue as Riya</button><button class="btn red" data-demo="Dev">Continue as Dev</button>
    <p class="hint">These profiles share a board in this browser. The downloadable app supports username and password sign-in.</p></div>`
  show(`<h2>${title}</h2>`+form)
  async function signedIn(name,token){
    identify(name,token)
    modal.close()
    await refresh()
    if(user)next()
  }
  if(!api){
    document.querySelectorAll('[data-demo]').forEach(b=>b.onclick=()=>signedIn(b.dataset.demo))
    return
  }
  $('#switch').onclick=()=>login(next,!register)
  $('form.welcome').onsubmit=async e=>{
    e.preventDefault()
    if(busy)return
    busy=true
    const btn=e.target.querySelector('.btn')
    btn.disabled=true
    try{
      const r=await request({action:register?'register':'login',...Object.fromEntries(new FormData(e.target))})
      await signedIn(r.username,r.token)
    }catch(err){fail(err.message)}
    finally{busy=false;btn.disabled=false}
  }
}
async function logout(){
  busy=true
  try{
    if(api)await request({action:'logout'})
    identify('','')
    modal.close()
    reset()
    await refresh()
  }catch(err){fail(err.message)}
  finally{busy=false}
}
const byId=id=>wishes.find(w=>w.id===id)
const remaining=w=>w.price-w.raised
const closed=w=>w.price?!remaining(w):!!w.condition
const papers=['#ffebd8','#e2f4ff','#e3f6e7','#f3eafe','#ffe4e8','#fff2c9','#ffe9ce']
function art(w){
  if(w.photo)return `<img style="width:100%;height:100%;object-fit:contain;min-height:0" alt="" src="${safe(w.photo)}">`
  if(w.art===6)return '<img width="48%" alt="" src="gift.svg">'
  return `<span class="product" style="--pos:${w.art%3*50}% ${w.art>2?100:0}%"></span>`
}
function progress(w){
  if(!w.price)return `<div class="reuse">${icon('leaf')}${w.condition?'Gift offered · '+safe(w.condition):'A pre-loved item is welcome'}</div>`
  return `<div class="money"><b>${money(w.raised)} pledged</b><span>of ${money(w.price)}</span></div><div class="track"><div style="width:${100*w.raised/w.price}%"></div></div>`
}
const meta=w=>`<div class="meta">${icon('user')}${safe(w.name)} &nbsp;·&nbsp; ${icon('pin')}${safe(w.city)}</div>`
function card(w){
  const saved=state.saved.includes(w.id)
  const status=closed(w)?(w.price?'Fully pledged':'Matched'):w.price?w.category:'Pre-loved'
  return `<article class="card" style="--paper:${papers[w.art]}">
    <button class="art" data-action="detail" data-id="${w.id}" aria-label="Open ${safe(w.title)}">${art(w)}</button>
    <span class="tag">${icon(w.price?'gift':'leaf')}${safe(status)}</span>
    <button class="heart" data-action="save" data-id="${w.id}" aria-label="Save ${safe(w.title)}" aria-pressed="${saved}">${icon('heart')}</button>
    <div class="details"><h3>${safe(w.title)}</h3>${meta(w)}<p>${safe(w.story)}</p>
    <div class="bottom">${progress(w)}<button class="btn ${!w.price||closed(w)?'green':'red'}" data-action="detail" data-id="${w.id}">${closed(w)?'View wish':w.price?'Chip in':'Offer this gift'}</button></div></div></article>`
}
function render(){
  tree(wishes,closed,safe,detail)
  const q=$('#search').value.trim().toLowerCase(),budget=Number($('#budget').value)
  const list=wishes.filter(w=>
    (filter==='all'||(filter==='saved'&&state.saved.includes(w.id))||(filter==='used'&&!w.price)||(filter==='fund'&&w.price&&!closed(w)))&&
    (!budget||(!closed(w)&&remaining(w)<=budget))&&[w.title,w.city,w.name,w.story,w.category].join(' ').toLowerCase().includes(q))
  document.querySelectorAll('[data-filter]').forEach(b=>{
    b.classList.toggle('active',filter===b.dataset.filter)
    b.setAttribute('aria-pressed',filter===b.dataset.filter)
  })
  $('#grid').innerHTML=list.map(card).join('')||`<div class="empty"><h3>${filter==='saved'&&!state.saved.length?'Tap a heart to save a wish.':'No wishes match these filters.'}</h3><button data-action="reset">Show all wishes</button></div>`
}
function reset(tab='all'){
  filter=tab;$('#budget').value='';$('#search').value='';render()
}
$('#budget').onchange=render
$('#search').oninput=render
$('#browse').onclick=()=>reset()
const modal=$('dialog')
function show(html){
  $('#content').innerHTML=html
  $('#error').textContent=''
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
  modal.querySelector('h2').id='title'
}
const heading=w=>`<div class="head"><div class="thumb" style="--paper:${papers[w.art]}">${art(w)}</div><div><h2>${safe(w.title)}</h2>${meta(w)}</div></div>`
function detail(w){
  const left=remaining(w)
  const info=heading(w)+`<p>${safe(w.story)}</p>`+(w.url&&validLink(w.url)?`<p><a class="link" target="_blank" rel="noopener noreferrer nofollow" href="${safe(w.url)}">View item on ${safe(new URL(w.url).hostname)}</a></p>`:'')+progress(w)
  if(closed(w))return show(info+`<h3>${w.price?'Fully pledged!':'A donor has offered this gift!'}</h3><p>${safe(w.note)}</p><button class="btn green" data-action="close">Back to wishes</button>`)
  if(!user)return show(info+'<button class="btn red" data-action="join" data-id="'+w.id+'">Sign in to '+(w.price?'chip in':'offer this gift')+'</button>')
  if(state.mine.includes(w.id))return show(info+'<p>This is your wish. A different account can help with it.</p><button class="btn green" data-action="close">Back to wishes</button>')
  if(!w.price){
    show(info+`<form id="offer"><label>Condition<select class="field" name="condition"><option>Like new</option><option>Gently used</option><option>Well used</option></select></label>
    <label>Tell ${safe(w.name)} about your item<textarea class="field" maxlength="180" name="note" placeholder="Size, fit and signs of wear" required></textarea></label><p class="hint">Demo offer only. Keep contact and delivery details out of this public note.</p><button class="btn green">Confirm offer</button></form>`)
    $('#offer').onsubmit=e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.target));if(!data.note.trim())return fail('Add a short description of the item.');submit({action:'offer',id:w.id,...data})}
    return
  }
  show(info+`<form id="pledge"><div class="money"><label for="amount">Your pledge (₹)</label><input class="field" id="amount" type="number" min="1" max="${left}" required value="${Math.min(left,500)}"></div>
    <input id="slider" aria-label="Choose pledge in rupees" type="range" min="1" max="${left}" value="${Math.min(left,500)}">
    <div class="choice">${[100,250,500].filter(n=>n<left).map(n=>`<button type="button" data-value="${n}">${money(n)}</button>`).join('')}<button type="button" data-value="${left}">Full gift</button></div>
    <b id="after"></b><p class="hint">This is a demo pledge. No money will be taken.</p><button class="btn red" id="confirm">Confirm pledge</button></form>`)
  function update(n){
    const valid=n>=1&&n<=left&&Number.isInteger(n)
    $('#slider').value=n
    $('#after').textContent=valid?(n===left?'You’ll complete this wish!':money(left-n)+' left after your pledge'):'Enter ₹1 to '+money(left)
    $('dialog .money b').textContent=money(w.raised+(valid?n:0))+' with your pledge';
    $('dialog .track div').style.width=100*(w.raised+(valid?n:0))/w.price+'%'
    $('#confirm').textContent=valid?'Pledge '+money(n):'Confirm pledge'
    document.querySelectorAll('[data-value]').forEach(b=>b.setAttribute('aria-pressed',n===Number(b.dataset.value)))
  }
  const set=n=>{$('#amount').value=n;update(+n)}
  $('#slider').oninput=e=>set(e.target.value)
  $('#amount').oninput=e=>update(+e.target.value)
  document.querySelectorAll('[data-value]').forEach(b=>b.onclick=()=>set(b.dataset.value))
  update(+$('#amount').value)
  $('#pledge').onsubmit=e=>{e.preventDefault();submit({action:'pledge',id:w.id,amount:+$('#amount').value})}
}
function create(){
  show(`<h2>Make a wish</h2><form id="new">
  <label>What would you love?<input class="field" name="title" placeholder="A warm leather jacket" maxlength="60" required></label>
  <div class="choice"><button type="button" aria-pressed="true" data-kind="new">New gift</button><button type="button" aria-pressed="false" data-kind="used">Pre-loved gift</button></div>
  <div class="row"><label>Category<select name="category" class="field">${['Winter wear','School','Arts','Home','Toys','Other'].map(c=>'<option>'+c+'</option>').join('')}</select></label><label id="cost">Price (₹)<input class="field" type="number" min="1" max="100000" name="price" placeholder="3,500" required></label></div>
  <label>Product link (optional)<input class="field" type="url" name="url" maxlength="1500" placeholder="https://www.amazon.in/…"></label>
  <label>Your story<textarea class="field" name="story" maxlength="240" placeholder="Why would this make your winter special?" required></textarea></label>
  <div class="row"><label>First name<input class="field" name="name" maxlength="30" required></label><label>City<input class="field" name="city" maxlength="40" required></label></div>
  <label>Gift photo (optional)<input id="photo" type="file" class="field" accept="image/png,image/jpeg,image/webp"></label>
  <p class="hint">Demo board. Use fictional details and a product photo only. Don’t include addresses or phone numbers.</p>
  <button class="btn red">Post my wish</button></form>`)
  document.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{
    document.querySelectorAll('[data-kind]').forEach(t=>t.setAttribute('aria-pressed',t===b))
    $('#cost').hidden=$('[name=price]').disabled=b.dataset.kind==='used'
  })
  $('#new').onsubmit=async e=>{
    e.preventDefault()
    const data=Object.fromEntries(new FormData(e.target))
    for(const k in data)data[k]=data[k].trim()
    if(!data.name||!data.title||!data.city||!data.story)return fail('Fill in each required field.')
    if(data.url&&!validLink(data.url))return fail('Use an HTTPS product link.')
    const file=$('#photo').files[0]
    const btn=e.target.querySelector('.btn')
    btn.disabled=true
    try{
      if(file){
        if(file.size>8000000)throw Error('Pick a photo under 8 MB.')
        const img=await createImageBitmap(file)
        const scale=Math.min(1,480/Math.max(img.width,img.height))
        const c=document.createElement('canvas')
        c.width=Math.max(1,img.width*scale);c.height=Math.max(1,img.height*scale)
        c.getContext('2d').drawImage(img,0,0,c.width,c.height)
        data.photo=c.toDataURL('image/jpeg',.78)
        if(data.photo.length>180000)throw Error('Try a smaller photo.')
      }
      await submit({...data,action:'create',price:Number(data.price||0)})
    }catch(err){fail(err.message||'Try a different photo.')}finally{btn.disabled=false}
  }
}
function activity(){
  const mine=state.mine.map(byId).filter(Boolean)
  const entries=state.gifts.filter(g=>byId(g.id))
  const entry=(w,caption)=>`<div class="entry"><button data-action="detail" data-id="${w.id}">${safe(w.title)}</button><small>${safe(caption)}</small></div>`
  show(`<h2>My activity</h2><p class="hint">Signed in as <b>${safe(user)}</b> · <button class="link" data-action="logout">Sign out</button></p><h3>My wishes</h3>
  ${mine.map(w=>entry(w,w.price?money(w.raised)+' of '+money(w.price)+' pledged':w.condition?'Gift offered · '+w.condition:'Waiting for an offer')).join('')||'<p>You haven’t made a wish yet.</p>'}
  <h3>My gifts</h3>${entries.map(g=>entry(byId(g.id),g.amount?money(g.amount)+' pledged':'Offered · '+g.condition)).join('')||'<p>No gifts yet. Find a wish you’d like to help with.</p>'}
  <button class="btn red" data-action="create">Make a wish</button>`)
}
function how(){
  show(`<h2>How it works</h2><h3>Share a wish</h3><p>Add an item, a story and your city. Choose a price for a new gift or ask for a pre-loved one.</p><h3>Be someone’s Santa</h3><p>Filter by the amount still needed. You can pledge as little as ₹1 or cover the balance. Already have a requested item? Offer it with a note about its condition.</p><h3>Light up the Wish Tree</h3><p>Finish a pledge or offer a pre-loved gift to add an ornament with the recipient’s story.</p><h3>Check back</h3><p>Open My activity to see your wishes and gifts. Tap a heart to save a wish for later.</p><p class="hint">${api?'This board is shared between visitors.':'This preview stores changes in this browser only.'} All pledges and delivery arrangements are simulated.</p><button class="btn green" data-action="explore">Explore wishes</button>`)
}
document.addEventListener('click',e=>{
  const el=e.target.closest('button,a')
  if(!el||el.id==='menu')return
  $('nav').classList.remove('open');$('#menu').setAttribute('aria-expanded','false')
  const {action,id,filter:f}=el.dataset
  if(action==='account')return user?activity():login()
  if(action==='logout'&&!busy)return logout()
  if(action==='join')return login(()=>detail(byId(id)))
  if(!user&&action==='create')return login(create)
  if(!user&&action==='save')return login(()=>{save({...state,saved:[...new Set([id,...state.saved])]});render()})
  if(!user&&f==='saved')return login(()=>reset('saved'))
  if(action==='tree'){
    modal.close()
    $('#tree').scrollIntoView()
    return
  }
  if(f){filter=f;render();return}
  if(!action||busy)return
  if(action==='save'){
    save({...state,saved:state.saved.includes(id)?state.saved.filter(i=>i!==id):[id,...state.saved]})
    render()
  }
  if(action==='detail')detail(byId(id))
  if(action==='activity')activity()
  if(action==='create')create()
  if(action==='close')modal.close()
  if(action==='how')how()
  if(['reset','explore','used'].includes(action)){
    modal.close();reset(action==='used'?'used':'all');$('#wishes').scrollIntoView()
  }
})
modal.oncancel=e=>{if(busy)e.preventDefault()}
const fail=msg=>$('#error').textContent=msg
function localChange(input){
  const current=read()
  const rows=structuredClone(current.board||initial)
  const {action,...fields}=input
  let w=rows.find(row=>row.id===fields.id)
  if(action==='create'){
    w={...fields,id:crypto.randomUUID(),raised:0,art:6}
    rows.unshift(w)
  }else{
    if(!w||closed(w)||fields.amount>remaining(w))throw Error('Someone else just helped. Reopen this wish to see the new balance.')
    if(action==='pledge')w.raised+=fields.amount
    else Object.assign(w,fields)
    if(closed(w))w.completed=Date.now()
  }
  localStorage.setItem(key,JSON.stringify({board:rows}))
  wishes=rows
  return w
}
async function request(input){
  const token=sessionStorage.getItem(tokenKey)
  const headers=token?{Authorization:'Bearer '+token}:{}
  if(input)headers['Content-Type']='application/json'
  const response=await fetch(api,{cache:'no-store',headers,...(input?{method:'POST',body:JSON.stringify(input)}:{})})
  const result=await response.json()
  if(response.status===401&&user)identify('','')
  if(!response.ok)throw Error(result.error||'Unable to reach the board. Please try again.')
  return result
}
async function submit(input){
  if(busy)return
  busy=true
  const btn=$('dialog form .btn')
  btn.disabled=true
  try{
    const w=api?await request(input):navigator.locks?await navigator.locks.request(key,()=>localChange(input)):localChange(input)
    if(api)wishes=[w,...wishes.filter(item=>item.id!==w.id)]
    const posted=input.action==='create'
    save(posted?{...state,mine:[w.id,...state.mine]}:{...state,gifts:[input,...state.gifts]})
    reset()
    if(closed(w)){
      light(w.id)
      render()
      // Another donor may have finished a different wish while this tab was open.
      if(api)await refresh()
    }
    const result=posted?'Wish posted!':input.action==='offer'?'Gift offered!':closed(w)?'Wish fully pledged!':'Thank you, Santa!'
    const note=posted?'Your wish is on the board. Track it in My activity.':input.amount?money(input.amount)+' pledged for '+safe(w.name)+'’s wish.':'Your offer is now matched to '+safe(w.name)+'’s wish.'
    show(`<div class="success"><div id="confetti"></div><img src="gift.svg" alt=""><h2>${result}</h2><p>${note}</p>${progress(w)}<p class="hint">Demo only · No money or items have been sent.</p>${closed(w)?'<button class="btn green" data-action="tree">See your ornament</button><button class="subaction" data-action="explore">Back to wishes</button>':'<button class="btn green" data-action="explore">Back to wishes</button>'}</div>`)
    for(let i=0;i<40;i++)$('#confetti').innerHTML+=`<i style="left:${Math.random()*95}%;background:${colors[i%5]};animation-delay:${Math.random()*.6}s"></i>`
  }catch(err){
    fail(err.name==='QuotaExceededError'?'Browser storage is full. Try posting without a photo.':err.message)
    if(api)refresh()
  }finally{busy=false;btn.disabled=false}
}
async function refresh(){
  try{
    if(api){
      const origin=user
      const board=await request()
      if(origin!==user)return
      if(user&&!board.username)identify('','')
      wishes=board.rows
      state={...personal(),mine:board.mine,gifts:board.gifts}
    }
    else{
      if(!initial.length)initial=(await (await fetch('seed.json')).json()).map(([title,name,city,story,price,raised,category],art)=>({id:'seed'+art,title,name,city,story,price,raised,category,art}))
      state=personal();wishes=read().board||initial
    }
    $('#notice').textContent=''
    render()
  }catch{
    $('#notice').innerHTML='Couldn’t load wishes. <button>Try again</button>'
    $('#notice button').onclick=refresh
  }
}
window.addEventListener('storage',e=>{if(e.key===key){refresh()}})
if(api){
  $('#mode').textContent='Shared demo • No real payments or deliveries'
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!busy)refresh()})
}
refresh()
