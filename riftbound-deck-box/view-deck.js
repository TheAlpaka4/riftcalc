/* The Decks tab */
function renderDeck(d){
  if(document.activeElement!==$("rename"))$("rename").value=d.name;
  const list=cards.filter(c=>c.in[d.id]).sort(byCost);
  $("total").textContent=list.reduce((s,c)=>s+c.in[d.id],0);
  $("avg").textContent=average(list,d.id);
  $("avgUnit").textContent=average(list.filter(c=>c.type==="Unit"),d.id);
  $("avgSpell").textContent=average(list.filter(c=>c.type==="Spell"),d.id);
  const spare=cards.filter(c=>free(c)>0).sort(byCost);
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
