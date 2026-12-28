/* What buttons and forms do */
$("type").onchange=toggleFields;
["sort","search","fColors","fType","fFree","fChamp"].forEach(id=>$(id).oninput=renderCollection);

function disarm(){armed=false;$("del").textContent="Delete deck"}
$("tabDecks").onclick=()=>{tab="decks";render()};
$("tabColl").onclick=()=>{tab="coll";disarm();render()};
$("decks").onchange=e=>{current=e.target.value;disarm();render()};
$("from").onchange=e=>{const c=cards.find(x=>x.id===e.target.value);if(c)move(c,current,1)};
$("newDeck").onsubmit=e=>{
  e.preventDefault();
  const name=$("newName").value.trim();if(!name)return;
  const d={id:uid(),name,created:Date.now()},meta=$("newMeta").checked;
  $("newMeta").checked=false;
  decks.push(d);current=d.id;$("newName").value="";disarm();saveDeck(d);render();
  fillFromDatabase().then(()=>{if(meta)openMeta()});
};
$("rename").onchange=e=>{
  const d=decks.find(x=>x.id===current),v=e.target.value.trim();
  if(d&&v){d.name=v;saveDeck(d);fillFromDatabase()}
  e.target.value=d.name;render();
};
$("del").onclick=()=>{
  if(!armed){armed=true;$("del").textContent="Tap again to delete";return}
  const id=current;decks=decks.filter(d=>d.id!==id);disarm();save(id,null);
  cards.filter(c=>c.in[id]).forEach(c=>{delete c.in[id];saveCard(c)});
  render();
};
$("add").onsubmit=e=>{
  e.preventDefault();
  const name=$("name").value.trim(),n=+$("qty").value;
  if(!name)return;
  const field=$("type").value==="Battlefield";
  let c=cards.find(x=>isField(x)===field&&nameKey(x.name)===nameKey(name));
  if(!c){
    const colors=[...$("colors").querySelectorAll(":checked")].map(i=>i.value);
    c={id:uid(),name,type:$("type").value,cost:+$("cost").value,rune:+$("rune").value,colors:colors.length?colors:["Colorless"],qty:0,in:{}};
    if(field)Object.assign(c,{cost:0,rune:0,colors:[]});
    cards.push(c);
  }
  if(field)c.description=$("desc").value.trim()||c.description||"";
  else if($("champ").checked)c.champion=true;
  c.qty+=n;
  if(tab==="decks"&&!field)c.in[current]=(c.in[current]||0)+n;
  e.target.reset();saveCard(c);render();$("name").focus();
  fillFromDatabase();
};
