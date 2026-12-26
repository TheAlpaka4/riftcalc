/* The Decks tab */
// One bar per cost, counting every copy in the deck.
function renderChart(list,id){
  const counts=[];
  for(const c of list)counts[c.cost]=(counts[c.cost]||0)+c.in[id];
  const most=Math.max(1,...counts.filter(Boolean));
  $("chart").replaceChildren(...Array.from(counts,(n=0,cost)=>{
    const column=el("div"),bar=el("i");
    column.setAttribute("role","listitem");
    column.setAttribute("aria-label",n+" cards with cost "+cost);
    bar.style.height=(n/most*5)+"rem";
    column.append(el("span",n),bar,el("b",cost));
    return column;
  }));
}

// Card count and average cost per color. Dual-color cards count for both.
function renderColorStats(list,id){
  const boxes=[];
  for(const [name,value] of Object.entries(C)){
    const cards=list.filter(c=>c.colors.includes(name));
    if(!cards.length)continue;
    const box=el("div",undefined,"colorStat"),dot=el("span",undefined,"dot"),title=el("strong");
    box.style.setProperty("--c",value);
    title.append(dot,name);
    const n=cards.reduce((s,c)=>s+c.in[id],0);
    box.append(title,el("span",n+(n===1?" card":" cards")),el("span","average cost "+average(cards,id)));
    boxes.push(box);
  }
  $("colorStats").replaceChildren(...boxes);
}

function renderDeck(d){
  if(document.activeElement!==$("rename"))$("rename").value=d.name;
  const list=cards.filter(c=>c.in[d.id]).sort(byCost);
  $("typeCounts").replaceChildren(...["Unit","Spell","Gear","Other"].map(type=>{
    const n=list.filter(c=>c.type===type).reduce((s,c)=>s+c.in[d.id],0);
    const label={Unit:"Units",Spell:"Spells",Gear:"Gear",Other:"Other"}[type];
    return el("span",label+": "+n);
  }));
  renderColorStats(list,d.id);
  renderChart(list,d.id);
  renderRunes(d);
  renderLegend(d);
  renderColorWarning(d);
  $("total").textContent=list.reduce((s,c)=>s+c.in[d.id],0);
  $("avg").textContent=average(list,d.id);
  $("avgUnit").textContent=average(list.filter(c=>c.type==="Unit"),d.id);
  $("avgSpell").textContent=average(list.filter(c=>c.type==="Spell"),d.id);
  const spare=cards.filter(c=>!isField(c)&&free(c)>0).sort(byCost);
  $("from").replaceChildren(new Option(spare.length?"Add a card from your collection…":"No free cards in your collection",""),
    ...spare.map(c=>new Option(`${c.name} (cost ${c.cost}, ${free(c)} free)`,c.id)));
  const rows=list.map(c=>{
    const n=c.in[d.id],li=row(c,n+" × "+c.name);
    li.append(button("−","Remove one "+c.name,()=>move(c,d.id,-1)),
      button("+","Add one "+c.name,()=>move(c,d.id,1),free(c)<1),
      button("Remove","Remove "+c.name+" from deck",()=>move(c,d.id,-n)));
    return li;
  });
  $("list").replaceChildren(...(rows.length?rows:[el("li","No cards in this deck yet.")]));
}
