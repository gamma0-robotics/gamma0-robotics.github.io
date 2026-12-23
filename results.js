// The order on the page is independent of the table numbers in the paper.
;(() => {
  const L=locale
  // Repeat the film's custom glyph in dark ink. Keep the title text selectable.
  const gammaMark='<svg class="result-gamma" aria-hidden="true" viewBox="-9 -7 275 316"><use href="#gamma" fill="currentColor" stroke="currentColor" stroke-width="9"/></svg><span class="sr">γ₀</span>'
  function definition(dataset){
    const mean=L('Avg.','平均'), success=L('Success','成功次数'), progress=L('Prog. %','进度 %')
    const split=[L('Atomic','原子'),L('Comp.','组合'),mean]
    const tasks=[success,progress]
    const overall=L('Overall','总体')
    if(dataset===0)return {
      heading:L('γ₀ on 234 equally weighted tasks','γ₀ 在 234 项任务中的平均成功率'),
      intro:L('Success reached 78.8% on seen tasks, 20.1% on unseen tasks and 6.4% in unseen scenes.','在已见任务、未见任务和未见场景中，γ₀ 的成功率分别为 78.8%、20.1% 和 6.4%。'),
      note:L('Table 1 · LocoManiLab with SONIC, without domain randomization. Each group separates atomic and compositional tasks. Each seen task had 20 trials and each held-out task had 10.','表 1 · LocoManiLab 使用 SONIC，关闭域随机化。各组分别统计原子任务和组合任务。每个已见任务测试 20 次，其余任务各测试 10 次。'),
      groups:[[overall,10],[L('Seen tasks','已见任务'),1,split],[L('Unseen tasks','未见任务'),4,split],[L('Unseen scenes','未见场景'),7,split]]
    }
    if(dataset===1)return {
      heading:L('γ₀ completed 357 of 420 trials in the single-task setting','γ₀ 在 420 次单任务测试中成功完成 357 次'),
      intro:L('We selected a configuration for each task using the evaluation seeds, which may inflate the single-task score. With one policy for all seven tasks, γ₀ achieved 74.76% (314/420).','单任务评测为每项任务分别选择配置。使用评测种子筛选配置可能高估单任务成绩。七项任务共用同一策略时，γ₀ 的成功率为 74.76%（314/420）。'),
      note:L('Table 2 · HumanoidArena with SONIC. All seven tasks carry equal weight. Values show mean ± standard deviation across seeds where reported. The single-task result uses the best first run per task from 81 task–configuration pairs. The multi-task result uses one checkpoint with fixed inference settings.','表 2 · HumanoidArena 使用 SONIC，七项任务等权重。原表提供标准差时，以均值 ± 跨种子标准差展示。单任务结果从 81 个任务与配置组合中按任务选取首次运行成绩最佳的配置。多任务结果使用同一模型和固定的推理设置。'),
      groups:[[overall,10],[L('Human–object interaction (HOI)','人与物体交互（HOI）'),1,['Football','DoubleDesk','P&PBox',mean]],[L('Human–scene interaction (HSI)','人与场景交互（HSI）'),5,['OpenDoor','SitSofa','Boxing','VisNavi',mean]]]
    }
    return {
      heading:L('γ₀ completed 30 of 40 trials without assistance','γ₀ 在 40 次真机测试中独立完成 30 次'),
      intro:L('Across all four household tasks, γ₀ completed 89.6% of the reference steps on average, including trials that ended in failure.','在四项家庭任务中，计入未成功的尝试后，γ₀ 平均完成了 89.6% 的参考步骤。'),
      note:L('Table 3 · Real Robot. Five policies ran ten trials each on four tasks, for 200 trials in total. Success counts completed trials. SR is the success rate. Progress measures the share of reference steps completed.','表 3 · 真机实验。五个策略各执行四项任务，每项任务测试十次，共 200 次。成功次数统计独立完成任务的次数，进度为已完成的参考步骤占比。'),
      groups:[[overall,9,[success,L('SR %','成功率 %'),progress]],[L('Make the bed','整理床铺'),1,tasks],[L('Put away the cup','收纳水杯'),3,tasks],[L('Fetch a drink','取饮料'),5,tasks],[L('Move the pillow','搬抱枕'),7,tasks]]
    }
  }

  function method(name){
    return name.replace('γ0','γ₀').replace('Ψ0','Ψ₀').replace('λ0','λ₀')
      .replace('(Ours)',L('(Ours)','（本文）')).replace('(multi-task)',L('(multi-task)','（多任务）')).replace('(single-task)',L('(single-task)','（单任务）'))
  }
  function mount(root){
    const dataset=Number(root.dataset.paperTable)-1
    const label=$('h3',root)
    const rows=resultRows[dataset]
    root.append($('#benchmark-template').content.cloneNode(true))
    const table=$('.leaderboard',root)
    const viewport=$('.table-scroll',root)
    const previous=$('.prev-columns',root), next=$('.next-columns',root)
    const metric=$('.table-metric',root), note=$('.table-note',root)
    metric.id=root.id+'-metric'
    note.id=root.id+'-note'
    for(const el of [table,viewport])el.setAttribute('aria-labelledby',label.id+' '+metric.id)
    table.setAttribute('aria-describedby',note.id)
    let sortColumn=10, descending=true
    let data
    function metricHead(text,col,group){
      const th=document.createElement('th')
      th.scope='col'
      const button=document.createElement('button')
      button.textContent=text
      button.dataset.col=col
      const name=group?group+' · '+text:text
      button.setAttribute('aria-label',L('Sort by ','按此列排序　')+name)
      button.addEventListener('click',()=>{
        descending=sortColumn===col?!descending:true
        sortColumn=col
        renderRows()
      })
      th.append(button)
      if(!group)th.rowSpan=2
      return th
    }
    function header(groups){
      const top=document.createElement('tr')
      const sub=document.createElement('tr')
      const label=document.createElement('th')
      label.scope='col'
      label.rowSpan=2
      label.innerHTML='<span class="rank">#</span>'+L('Method','方法')
      top.append(label)
      for(const [title,start,metrics] of groups){
        if(!metrics){
          top.append(metricHead(title,start))
          continue
        }
        const th=document.createElement('th')
        th.textContent=title
        th.scope='colgroup'
        th.colSpan=metrics.length
        top.append(th)
        metrics.forEach((name,i)=>{
          const cell=metricHead(name,start+i,title)
          if(!i)cell.className='begin'
          sub.append(cell)
        })
      }
      table.tHead.replaceChildren(top,sub)
    }
    // All count denominators are fixed within a column. Compare the numerator
    // for counts and the mean for values reported with standard deviations.
    const score=val=>parseFloat(val)
    function renderRows(){
      const {groups}=data
      const positions=groups.flatMap(([name,start,cols])=>(cols||[name]).map((text,i)=>[start+i,i===0]))
      const byScore=col=>(a,b)=>score(b[col])-score(a[col])
      const order=rows.slice().sort((a,b)=>byScore(sortColumn)(a,b)||byScore(10)(a,b))
      const ranked=order.map(row=>score(row[sortColumn]))
      const distinct=rows[0].map((_,index)=>[...new Set(rows.map(r=>score(r[index])))].sort((a,b)=>b-a))
      if(!descending)order.reverse()
      for(const button of $$('thead button',table)){
        const th=button.parentNode
        if(+button.dataset.col===sortColumn)th.setAttribute('aria-sort',descending?'descending':'ascending')
        else th.removeAttribute('aria-sort')
      }
      const body=table.tBodies[0]
      body.replaceChildren()
      for(const row of order){
        const tr=body.insertRow()
        if(row[0].startsWith('γ'))tr.className='ours'
        const th=document.createElement('th')
        th.scope='row'
        const rank=document.createElement('span')
        rank.className='rank'
        rank.textContent=ranked.indexOf(score(row[sortColumn]))+1
        const name=document.createElement('span')
        name.className='method-name'
        name.textContent=method(row[0])
        th.append(rank,name)
        if(root.id==='humanoidarena' && row[0]==='RAX'){
          const tag=document.createElement('span')
          tag.className='method-type'
          tag.lang='en'
          tag.textContent='AGENT'
          th.append(' ',tag)
        }
        tr.append(th)
        for(const [index,begin] of positions){
          const cell=tr.insertCell()
          cell.dataset.metric=index
          if(begin && index!==10)cell.classList.add('begin')
          if(index===sortColumn)cell.classList.add('sorted')
          const [mean,dev]=row[index].split('±')
          const value=document.createElement('span')
          value.textContent=mean
          const place=distinct[index].indexOf(score(mean))
          if(place===0)value.className='best'
          if(place===1)value.className='second'
          cell.append(value)
          if(dev!==undefined){
            const small=document.createElement('small')
            small.textContent='±'+dev
            cell.append(small)
          }
        }
      }
    }
    function scrollState(){
      const max=viewport.scrollWidth-viewport.clientWidth
      $('.scroll-table',root).hidden=max<2
      previous.disabled=viewport.scrollLeft<2
      next.disabled=viewport.scrollLeft>=max-2
      viewport.classList.toggle('shifted',!previous.disabled)
    }
    function move(direction){
      const pinned=table.tHead.rows[0].cells[0].offsetWidth
      viewport.scrollBy({left:direction*Math.max(100,viewport.clientWidth-pinned-28),behavior:reducedMotion.matches?'instant':'smooth'})
    }
    previous.onclick=()=>move(-1)
    next.onclick=()=>move(1)
    viewport.addEventListener('scroll',scrollState,{passive:true})
    const resize=new ResizeObserver(scrollState)
    resize.observe(viewport)
    resize.observe(table)
    function show(){
      data=definition(dataset)
      const title=data.heading.replace('γ₀',gammaMark)
      const headline=dataset===1
        ? rows.find(([name])=>name==='γ0 (single-task)')
        : rows.find(([name])=>name.startsWith('γ'))
      const percentage=dataset===1?Number(headline[10]):headline[10]
      $('.result-summary',root).innerHTML='<strong>'+percentage+'<span>%</span></strong><div><h4>'+title+'</h4><p>'+data.intro+'</p></div>'
      metric.textContent=dataset===2?L('Success and progress','成功率与进度'):L('Success rate (%)','成功率（%）')
      $('.evaluation',root).textContent=data.note
      previous.setAttribute('aria-label',label.textContent+' · '+L('Previous columns','向左翻列'))
      next.setAttribute('aria-label',label.textContent+' · '+L('Next columns','向右翻列'))
      header(data.groups)
      renderRows()
      scrollState()
    }
    document.addEventListener('language-change',show)
    show()
  }
  $$('#results .benchmark').forEach(mount)
})()
