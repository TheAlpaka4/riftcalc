/* The Collection tab and screen refresh */
$("fColor").append(...Object.keys(C).map(name=>new Option(name)));

function matchesFilters(c){
  const text=$("search").value.trim().toLowerCase(),color=$("fColor").value,type=$("fType").value;
  return c.name.toLowerCase().includes(text)
    &&(!color||c.colors.includes(color))
    &&(!type||c.type===type)
    &&(!$("fFree").checked||free(c)>0)
    &&(!$("fChamp").checked||isChampion(c));
}

function renderCollection(){
  let group="";
  const out=[];
  for(const c of cards.filter(matchesFilters).sort((a,b)=>colorKey(a).localeCompare(colorKey(b))||byCost(a,b))){
    const g=c.colors.join(" and ");
    if(g!==group){group=g;out.push(el("li",g,"group"))}
    const where=decks.filter(d=>c.in[d.id]).map(d=>d.name+" ×"+c.in[d.id]).join(", ");
    const li=row(c,c.qty+" × "+c.name,(where?"In: "+where+". ":"Not in a deck. ")+free(c)+" free.");
    const type=el("select");
    type.setAttribute("aria-label","Type of "+c.name);
    type.append(...["Unit","Spell","Gear","Other"].map(t=>new Option(t)));
    type.value=c.type;
    type.onchange=()=>{c.type=type.value;saveCard(c);render()};
    const to=el("select");
    to.setAttribute("aria-label","Add "+c.name+" to a deck");
    to.append(new Option("Add to deck…",""),...decks.map(d=>new Option(d.name,d.id)));
    to.disabled=free(c)<1||!decks.length;
    to.onchange=()=>{if(to.value)move(c,to.value,1)};
    li.append(type,to,
      button("−","Own one less "+c.name,()=>{c.qty--;saveCard(c);render()},free(c)<1||c.qty<2),
      button("+","Own one more "+c.name,()=>{c.qty++;saveCard(c);render()}),
      button("Delete","Delete "+c.name,e=>{
        const b=e.target;
        if(b.textContent!=="Tap again"){b.textContent="Tap again";return}
        cards=cards.filter(x=>x!==c);save(c.id,null);render();
      }));
    out.push(li);
  }
  $("coll").replaceChildren(...(out.length?out:[el("li",cards.length?"No cards match these filters.":"Your collection is empty. Add a card above.")]));
}

function render(){
  decks.sort((a,b)=>a.created-b.created);
  if(!decks.some(d=>d.id===current))current=decks[0]?.id||"";
  $("decks").replaceChildren(...decks.map(d=>new Option(d.name,d.id)));
  $("decks").value=current;
  $("pick").hidden=!decks.length;
  const d=decks.find(x=>x.id===current),inDecks=tab==="decks";
  $("tabDecks").setAttribute("aria-pressed",inDecks);
  $("tabColl").setAttribute("aria-pressed",!inDecks);
  $("decksView").hidden=!inDecks;
  $("collView").hidden=inDecks;
  $("deck").hidden=!d;
  $("addBox").hidden=inDecks&&!d;
  $("addTitle").textContent=inDecks?"Add new copies to this deck":"Add to your collection";
  if(d)renderDeck(d);
  renderCollection();
}
