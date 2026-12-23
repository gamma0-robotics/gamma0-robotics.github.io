// Decorative layers use the existing section boundaries and native scrolling.
(() => {
  const find=selector=>document.querySelector(selector)
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const still=()=>reduce.matches || !!navigator.connection?.saveData

  // Keep the curves in SVG so that they stay crisp on wide displays.
  function ribbon(section,light){
    const ns='http://www.w3.org/2000/svg'
    const svg=document.createElementNS(ns,'svg')
    svg.setAttribute('aria-hidden','true')
    svg.setAttribute('viewBox','0 0 620 270')
    svg.classList.add('ribbon')
    const accent=light?'#6b45d4':'#c7a1ff'
    const base=light?'#9357df':'#967df0'
    const glimmer=light?'#8979ef':'#e8daff'
    const parts=[]
    for(let i=0;i<=36;i++){
      const u=i/36, v=Math.sin(u*Math.PI)
      const d=light
        ? 'M-8 '+(194-45*u)+' C138 '+(218-156*u)+' 175 '+(-38+171*u)+' 317 '+(97+88*u)+' S478 '+(263-198*u)+' 630 '+(76-52*u)
        : 'M-8 '+(94+44*u)+' C145 '+(56+146*u)+' 219 '+(311-187*u)+' 361 '+(146-51*u)+' S506 '+(75+187*u)+' 630 '+(148-95*u)
      parts.push('<path d="'+d+'" stroke="'+(i%7===0?accent:base)+'" stroke-width=".85" opacity="'+(.25+v*.22)+'"/>')
      if(i%4===0)parts.push('<path d="'+d+'" pathLength="100" stroke="'+glimmer+'" stroke-width="2.9" stroke-dasharray=".02 32" stroke-dashoffset="'+(i*4.25)+'"/>')
      if(i===4||i===17||i===30)parts.push('<path class="highlight'+(i===17?' reverse':'')+'" d="'+d+'" pathLength="100" stroke="'+glimmer+'" opacity=".85" stroke-width="1.6" stroke-dasharray="4 110" stroke-dashoffset="8"/>')
    }
    svg.innerHTML=parts.join('')
    section.querySelector('.wrap').prepend(svg)
  }
  ribbon(find('#method'),true)
  ribbon(find('#experiments'),false)

  // Measure only when the active label, its language or its size changes.
  function follow(group){
    function measure(){
      const active=group.querySelector('[aria-pressed="true"]')
      if(!active?.offsetWidth)return
      group.style.setProperty('--rule-width',active.offsetWidth+'px')
      group.style.setProperty('--rule-x',active.offsetLeft+'px')
      group.classList.add('tracked')
    }
    const sizes=new ResizeObserver(measure)
    for(const item of group.children)sizes.observe(item)
    new MutationObserver(measure).observe(group,{
      subtree:true,attributes:true,attributeFilter:['aria-pressed']
    })
    measure()
  }
  document.querySelectorAll('.filters,.systems').forEach(follow)

  // Reveal once on first entry. Content stays visible if scripting is disabled.
  const appearing=new Set()
  function lift(el,delay=0){
    if(still()||!el.animate)return
    // Keep method tabs stationary if a visitor chooses a system during entry.
    const from=el.matches('.systems') ? {opacity:.05} : {opacity:.05,translate:'0 17px'}
    const anim=el.animate([from,{opacity:1,translate:'0 0'}],
      {duration:640,delay,easing:'cubic-bezier(.17,.72,.2,1)',fill:'backwards'})
    appearing.add(anim)
    anim.onfinish=anim.oncancel=()=>appearing.delete(anim)
  }
  reduce.addEventListener('change',()=>{
    if(still())for(const anim of appearing)anim.cancel()
  })
  const entering=new IntersectionObserver(entries=>{
    let delay=0
    for(const {target,isIntersecting,boundingClientRect} of entries){
      if(!isIntersecting)continue
      entering.unobserve(target)
      if(boundingClientRect.bottom<=0)continue
      lift(target,delay)
      delay=Math.min(135,delay+45)
    }
  },{rootMargin:'0px 0px 28px 0px'})
  const sections='.abstract-side,.abstract p,.method .eyebrow,#method-title,.systems,.system-panel,.explanation,.results-head,#summary,#experiments-title,#trials figure'
  document.querySelectorAll(sections).forEach(el=>entering.observe(el))
  new MutationObserver(changes=>{
    for(const {addedNodes,removedNodes} of changes){
      for(const node of removedNodes)if(node.nodeType===1)entering.unobserve(node)
      for(const node of addedNodes)if(node.nodeType===1)entering.observe(node)
    }
  }).observe(find('#trials'),{childList:true})
  new MutationObserver(()=>lift(find('#summary strong'))).observe(find('#summary'),{childList:true})

  // Match each score to its metric and group even when the method column is pinned.
  const board=find('#leaderboard')
  function guideColumn(){
    const cell=board.querySelector('td[data-metric]:hover')
    const button=board.querySelector('button[data-col]:focus-visible') || (cell
      ? board.querySelector('button[data-col="'+cell.dataset.metric+'"]')
      : board.querySelector('button[data-col]:hover'))
    board.querySelectorAll('.guide').forEach(el=>el.classList.remove('guide'))
    if(!button)return
    const head=button.closest('th')
    head.classList.add('guide')
    if(head.rowSpan===1){
      let index=head.cellIndex
      for(const group of board.querySelectorAll('th[scope=colgroup]')){
        if(index<group.colSpan){group.classList.add('guide');break}
        index-=group.colSpan
      }
    }
    board.querySelectorAll('td[data-metric="'+button.dataset.col+'"]').forEach(el=>el.classList.add('guide'))
  }
  let redraw=0
  function requestGuide(){
    if(!redraw)redraw=requestAnimationFrame(()=>{redraw=0;guideColumn()})
  }
  board.addEventListener('pointerover',e=>{if(e.pointerType==='mouse')requestGuide()})
  for(const name of ['pointerleave','focusin','focusout'])board.addEventListener(name,requestGuide)
  new MutationObserver(requestGuide).observe(board.tBodies[0],{childList:true})

  // Use the title's exact outline. Draw the curved field once at each size,
  // then gather the points on a separate, transparent layer.
  function addClosingScene(canvas){
    const c=canvas.getContext('2d')
    if(!c)return
    const symbol=new Path2D(find('#gamma').getAttribute('d'))
    let seed=3988
    function rand(){
      seed=seed*16807%2147483647
      return seed/2147483647
    }
    const dots=[]
    for(let y=1;y<300;y+=3.4)for(let x=1;x<258;x+=3.4){
      const px=x+rand()*1.8,py=y+rand()*1.8
      if(!c.isPointInPath(symbol,px,py,'evenodd'))continue
      dots.push([px-128,py-150,rand()-.5,rand(),rand()])
    }
    const base=document.createElement('canvas')
    const bg=base.getContext('2d')
    let w,h,rim,unit,dpr,spread
    function arc(x){return rim+h*.125*x*x}
    function landscape(){
      seed=184
      const cx=w/2
      const light=bg.createLinearGradient(0,0,w,0)
      for(const [u,tone] of [[0,'#9881ff00'],[.13,'#a074f85a'],[.34,'#c6a8ffad'],[.5,'#fff7ff'],[.66,'#c8abffad'],[.87,'#a080fc5a'],[1,'#957cff00']])light.addColorStop(u,tone)
      bg.strokeStyle=light
      bg.beginPath()
      bg.moveTo(0,arc(-1))
      bg.quadraticCurveTo(cx,arc(0)-h*.125,w,arc(1))
      for(const [line,alpha,blur] of [[16,.105,29],[3,.44,12],[.86,1,2]]){
        bg.globalAlpha=alpha
        bg.shadowColor='#9d59ff'
        bg.shadowBlur=blur*dpr
        bg.lineWidth=line
        bg.stroke()
      }
      bg.shadowBlur=0
      // Rows are packed close to the horizon, opening up towards the viewer.
      for(let i=0;i<34;i++){
        const t=i/33
        const spacing=3.55+t*t*15
        for(let j=-Math.floor(cx/spacing);j<=cx/spacing;j++){
          const dx=spacing*(j+.5*(i%2)), u=dx/cx
          const y=arc(u)+(h-rim)*Math.pow(t,1.7)
          const size=(.58+1.05*t)*(.7+rand()*.65)
          const opacity=(1-t)*(.92-.86*Math.abs(u))*(.42+.58*rand())
          bg.globalAlpha=opacity
          bg.fillStyle=i%3===0?'#aa98ff':'#dabcff'
          bg.fillRect(cx+dx,y,size,size)
        }
      }
      bg.fillStyle='#d8caff'
      for(let i=0;i<Math.min(1300,w*1.2);i++){
        const u=rand()*2-1,v=rand()
        const y=arc(u)-h*(.012+.45*v*v)
        const size=.35+rand()**3*1.35
        bg.globalAlpha=(1-v)*(.95-.85*Math.abs(u))*(.3+.7*rand())
        bg.fillRect(cx*(1+u),y,size,size)
      }
      bg.globalAlpha=1
      bg.save()
      bg.translate(cx,rim)
      bg.scale(Math.min(115,w/5),h*.05)
      const gleam=bg.createRadialGradient(0,0,0,0,0,1)
      gleam.addColorStop(0,'#feefffc7')
      gleam.addColorStop(.3,'#c59cff55')
      gleam.addColorStop(1,'#b377ff00')
      bg.fillStyle=gleam
      bg.fillRect(-1,-1,2,2)
      bg.restore()
    }
    function paint(p){
      c.clearRect(0,0,w,h)
      c.drawImage(base,0,0,w,h)
      const cy=rim-218*unit
      c.save()
      c.translate(w/2,cy)
      const ink=c.createLinearGradient(0,-155*unit,15*unit,155*unit)
      ink.addColorStop(0,'#ffffff')
      ink.addColorStop(.48,'#e9d9ff')
      ink.addColorStop(1,'#b28aff')
      c.fillStyle=ink
      if(p>.5){
        c.save()
        c.globalAlpha=(p-.5)*1.29
        c.scale(unit,unit)
        c.translate(-128,-150)
        c.shadowColor='#b878ff'
        c.shadowBlur=18*dpr
        c.fill(symbol,'evenodd')
        c.restore()
      }
      for(const [x,y,a,b,k] of dots){
        const t=Math.min(1,Math.max(0,(p-.34*b)/.66)), tail=(1-t)**2.12
        const dx=x*unit+spread*a*tail
        const dy=y*unit-h*.14*(1-t)*Math.sin(Math.PI*t)*(1.2-1.6*k)+((218-y)*unit+h*(.24*k-.17))*tail
        c.globalAlpha=Math.min(1,t*3)*(.45+.55*k)
        const size=.46+2.6*unit*k
        c.fillRect(dx,dy,size,size)
      }
      c.restore()
    }
    let frame=0,progress=0,done=false
    function resize(){
      if(!canvas.clientWidth||!canvas.clientHeight)return
      const ratio=Math.min(devicePixelRatio,2,2700/canvas.clientWidth)
      if(canvas.clientWidth===w && canvas.clientHeight===h && ratio===dpr)return
      w=canvas.clientWidth;h=canvas.clientHeight;dpr=ratio
      base.width=canvas.width=Math.round(w*dpr)
      base.height=canvas.height=Math.round(h*dpr)
      bg.setTransform(dpr,0,0,dpr,0,0)
      c.setTransform(dpr,0,0,dpr,0,0)
      rim=h*.51;unit=h*.278/300;spread=Math.min(w*.92,1060)
      landscape()
      paint(progress)
      if(done)base.width=0
    }
    function finish(){
      cancelAnimationFrame(frame)
      done=true
      progress=1
      paint(progress)
      base.width=0
      visible.disconnect()
      reduce.removeEventListener('change',finish)
    }
    function gather(now){
      progress=Math.min(1,Math.max(0,now-start)/1500)
      if(progress>=1){finish();return}
      paint(progress)
      frame=requestAnimationFrame(gather)
    }
    let start
    const visible=new IntersectionObserver(entries=>{
      const current=entries.at(-1)
      if(done)return
      if(frame){
        if(!current.isIntersecting)finish()
      }else if(current.intersectionRatio>=.38){
        if(still()){finish();return}
        start=performance.now()
        frame=requestAnimationFrame(gather)
      }
    },{threshold:[0,.38]})
    resize()
    new ResizeObserver(resize).observe(canvas)
    reduce.addEventListener('change',finish)
    visible.observe(canvas)
  }

  if(window.Path2D){
    const sky=document.createElement('canvas')
    sky.className='closing-sky'
    sky.setAttribute('aria-hidden','true')
    find('footer').prepend(sky)
    const nearby=new IntersectionObserver(entries=>{
      if(!entries.at(-1).isIntersecting)return
      nearby.disconnect()
      addClosingScene(sky)
    },{rootMargin:'300px'})
    nearby.observe(sky)
  }
})()
