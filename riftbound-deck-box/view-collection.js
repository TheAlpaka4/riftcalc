/* The Collection tab and screen refresh */
for(const [name,value] of Object.entries(C)){
  const label=el("label",undefined,"chip"),box=el("input");
  box.type="checkbox";box.value=name;label.style.setProperty("--c",value);
  label.append(box,el("span",undefined,"dot"),name);$("fColors").append(label);
}

function matchesFilters(c){
  const text=$("search").value.trim().toLowerCase(),colors=[...$("fColors").querySelectorAll(":checked")].map(box=>box.value),type=$("fType").value;
  return (c.name+" "+(c.description||"")).toLowerCase().includes(text)
    &&(!colors.length||c.colors.some(x=>colors.includes(x)))
    &&(!type||c.type===type)
    &&(!$("fFree").checked||free(c)>0)
    &&(!$("fChamp").checked||isChampion(c));
}

// Buttons to change how many copies you own, or delete the card.
function ownButtons(c){
  return [
    button("−","Own one less "+c.name,()=>{c.qty--;saveCard(c);render()},free(c)<1||c.qty<2),
    button("+","Own one more "+c.name,()=>{c.qty++;saveCard(c);render()}),
    button("Edit","Edit "+c.name,()=>editCard(c)),
    button("Delete","Delete "+c.name,e=>{
      const b=e.target;
      if(b.textContent!=="Tap again"){b.textContent="Tap again";return}
      cards=cards.filter(x=>x!==c);save(c.id,null);render();
    })];
}

function battlefieldRow(c){
  const li=el("li"),info=el("div",undefined,"info");
  info.append(el("div",c.qty+" × "+c.name),el("p",c.description||"No description.","description"));
  if(c.image){li.className="pictured";li.append(el("span",c.qty+" × "+c.name,"caption"),thumbnail(c))}
  li.append(info,...ownButtons(c));
  return li;
}

// The add form asks battlefields for a description instead of costs and colors.
function toggleFields(){
  const inDecks=tab==="decks",option=[...$("type").options].find(o=>o.value==="Battlefield");
  option.disabled=option.hidden=inDecks;
  if(inDecks&&$("type").value==="Battlefield")$("type").value="Unit";
  const field=$("type").value==="Battlefield";
  $("descBox").hidden=!field;
  for(const e of [$("cost").parentElement,$("rune").parentElement,$("colors"),$("champ").closest("p")])e.hidden=field;
}

const SORTS={
  color:(a,b)=>colorKey(a).localeCompare(colorKey(b))||byCost(a,b),
  name:(a,b)=>a.name.localeCompare(b.name),
  cost:byCost,
  copies:(a,b)=>b.qty-a.qty||a.name.localeCompare(b.name)
};

function renderCollection(){
  let group="";
  const out=[];
  for(const c of cards.filter(c=>!isField(c)&&matchesFilters(c)).sort(SORTS[$("sort").value]||SORTS.color)){
    const g=(SORTS[$("sort").value]||SORTS.color)===SORTS.color?c.colors.join(" and "):"";
    if(g&&g!==group){group=g;out.push(el("li",g,"group"))}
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
      ...ownButtons(c));
    out.push(li);
  }
  const fields=cards.filter(c=>isField(c)&&matchesFilters(c)).sort((a,b)=>a.name.localeCompare(b.name));
  if(fields.length)out.push(el("li","Battlefields","group"),...fields.map(battlefieldRow));
  // These count the whole collection, whatever the filters show.
  $("collTotal").textContent=cards.reduce((s,c)=>s+c.qty,0);
  $("collFree").textContent=cards.filter(c=>!isField(c)).reduce((s,c)=>s+free(c),0);
  $("collUnique").textContent=cards.length;
  $("collFields").textContent=cards.filter(isField).reduce((s,c)=>s+c.qty,0);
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
  $("tabColl").setAttribute("aria-pressed",tab==="coll");
  $("tabHome").setAttribute("aria-pressed",tab==="home");
  $("homeView").hidden=tab!=="home";
  $("decksView").hidden=!inDecks;
  $("collView").hidden=tab!=="coll";
  $("deck").hidden=!d;
  $("browseView").hidden=tab!=="browse";
  $("tabBrowse").setAttribute("aria-pressed",tab==="browse");
  $("addBox").hidden=tab==="home"||tab==="browse"||(inDecks&&!d);
  $("addTitle").textContent=inDecks?"Add new copies to this deck":"Add to your collection";
  if(d)renderDeck(d);
  renderCollection();
  toggleFields();
  renderHome();
  renderBrowse();
}
