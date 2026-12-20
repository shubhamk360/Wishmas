// Each bauble belongs to a completed pledge or a matched pre-loved gift.
const samples = [
  {id:'sample1',title:'A scarf for the morning bus',name:'Meera',city:'Shimla',story:'The first bus comes before sunrise. A knitted scarf would make the wait warmer.',price:450,raised:450,art:6},
  {id:'sample2',title:'My first storybooks',name:'Kabir',city:'Delhi',story:'I want to read a different bedtime story to my little sister every night of the holidays.',condition:'Gently used',art:6}
]
const positions=[[47,31],[60,47],[33,51],[46,63],[72,68],[25,71],[57,79],[38,82],[79,83],[18,84]]
const colors=['#f7384e','#ffc534','#5699ff','#ff85a8','#c697ff','#fb763a']
let page=0,highlight=''
export function light(id){page=0;highlight=id}
export function tree(wishes,closed,safe,detail){
  const active=wishes.filter(closed).sort((a,b)=>(b.completed||0)-(a.completed||0))
  const items=[...active,...samples]
  const total=Math.ceil(items.length/positions.length)
  page=Math.min(page,total-1)
  const visible=items.slice(page*10,page*10+10)
  const el=document.querySelector('#baubles')
  if(el.dataset.layout===JSON.stringify([visible.map(w=>w.id),highlight,active.length]))return
  el.dataset.layout=JSON.stringify([visible.map(w=>w.id),highlight,active.length])
  document.querySelector('#lit').textContent=active.length===0?'Light the next ornament':active.length+' '+(active.length===1?'wish':'wishes')+' lit up'
  document.querySelector('#storyList').innerHTML=''
  el.innerHTML=''
  visible.forEach((w,i)=>{
    const sample=samples.includes(w)
    const button=document.createElement('button')
    const name=w.name+' · '+w.title
    button.className='bauble'+(highlight===w.id?' lit':'')
    button.style.cssText='left:'+positions[i][0]+'%;top:'+positions[i][1]+'%;--hue:'+colors[i%colors.length]+';animation-delay:-'+i*.2+'s'
    button.title=name
    button.setAttribute('aria-label','Read '+name)
    const row=document.createElement('button')
    row.className='storyLink'
    row.style.setProperty('--hue',colors[i%colors.length])
    row.innerHTML='<span>'+safe(w.title)+'</span><small>'+safe(w.name)+' · '+safe(w.city)+(sample?' · Sample story':'')+'</small>'
    button.onclick=row.onclick=()=>detail(w)
    el.append(button)
    document.querySelector('#storyList').append(row)
  })
  const more=document.querySelector('#moreStories')
  more.hidden=total<=1
  more.textContent='More stories · '+(page+1)+' of '+total
  more.onclick=()=>{page=(page+1)%total;el.dataset.layout='';tree(wishes,closed,safe,detail)}
}
