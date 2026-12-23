const C={Fury:"#d9423a",Calm:"#2f9e62",Mind:"#2f7fd0",Body:"#e8812b",Chaos:"#8b52c7",Order:"#d8b21f",Colorless:"#8a93a5"};
// Cards: {id,name,type,cost,rune,colors,qty (owned),in:{deckId:copies}}
const $=id=>document.getElementById(id);
let decks=[],cards=[],current="",armed=false,tab="decks",col=null,queue=Promise.resolve(),pending=0;
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};

for(const [n,c] of Object.entries(C)){
  const l=el("label",undefined,"chip"),i=el("input");
  i.type="checkbox";i.value=n;l.style.setProperty("--c",c);
  l.append(i,el("span",undefined,"dot"),n);$("colors").append(l);
}
$("colors").onchange=e=>{
  const on=[...$("colors").querySelectorAll(":checked")];
  if(e.target.value==="Colorless"&&e.target.checked) on.forEach(i=>i.checked=i===e.target);
  else{
    on.forEach(i=>{if(i.value==="Colorless")i.checked=false});
    if(on.filter(i=>i.value!=="Colorless").length>2)e.target.checked=false;
  }
};

const copy=o=>JSON.parse(JSON.stringify(o));
const used=c=>Object.values(c.in).reduce((s,n)=>s+n,0);
const free=c=>c.qty-used(c);
const findName=n=>cards.find(c=>c.name.toLowerCase()===n.toLowerCase());
const colorKey=c=>c.colors.map(x=>Object.keys(C).indexOf(x)).join();
const byCost=(a,b)=>a.cost-b.cost||a.name.localeCompare(b.name);

// Saves one deck or card, or deletes it when item is null.
function save(id,item,kind){
  if(!col){
    try{localStorage.setItem("riftbox",JSON.stringify({decks,cards}));$("status").textContent="Saved in this browser."}
    catch(e){$("status").textContent="Couldn’t save in this browser."}
    return;
  }
  const data=item&&{...copy(item),kind};
  pending++;
  queue=queue.then(()=>data?col.doc(id).set(data):col.doc(id).delete())
    .then(()=>{$("status").textContent="Saved to your account."})
    .catch(()=>{$("status").textContent="That change wasn’t saved. Check your connection and try again."})
    .finally(()=>pending--);
}
const saveCard=c=>save(c.id,c,"card"), saveDeck=d=>save(d.id,d,"deck");

// Moves cards stored inside decks (older version) into the collection.
function migrate(){
  const old=decks.filter(d=>d.cards);
  const changed=new Set();
  for(const d of old){
    const counts={};
    for(const o of d.cards){
      let c=findName(o.name);
      if(!c){c={id:uid(),name:o.name,type:o.type||"Other",cost:o.cost,rune:o.rune,colors:o.colors,qty:0,in:{}};cards.push(c)}
      counts[c.id]=(counts[c.id]||0)+o.qty;
      c.in[d.id]=counts[c.id];
      c.qty=Math.max(c.qty,used(c));
      changed.add(c);
    }
  }
  if(!old.length)return;
  old.forEach(d=>delete d.cards);
  if(!col){save();return}
  // Cards are written first; if one fails, the old decks stay untouched.
  const writes=[...[...changed].map(c=>[c,"card"]),...old.map(d=>[d,"deck"])];
  pending++;
  queue=queue.then(async()=>{for(const [item,kind] of writes)await col.doc(item.id).set({...copy(item),kind})})
    .catch(()=>{$("status").textContent="Couldn’t move your old decks. Reopen the page to try again."})
    .finally(()=>pending--);
}

function move(c,deckId,n){
  if(n>0&&free(c)<n)return;
  c.in[deckId]=(c.in[deckId]||0)+n;
  if(c.in[deckId]<=0)delete c.in[deckId];
  saveCard(c);render();
}

function button(text,label,fn,off){
  const b=el("button",text);b.type="button";b.setAttribute("aria-label",label);b.disabled=!!off;b.onclick=fn;return b;
}
function row(c,title,note){
  const li=el("li"),info=el("div",undefined,"info"),sm=el("small");
  for(const color of c.colors){const s=el("span",undefined,"dot");s.style.setProperty("--c",C[color]||C.Colorless);sm.append(s,color)}
  sm.append(", "+c.type+", rune cost "+c.rune);
  info.append(el("div",title),sm);
  if(note)info.append(el("small",note));
  li.append(el("span",c.cost,"cost"),info);
  return li;
}
function average(list,id){
  const n=list.reduce((s,c)=>s+c.in[id],0);
  return n?(list.reduce((s,c)=>s+c.cost*c.in[id],0)/n).toFixed(2):"–";
}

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

function renderCollection(){
  let group="";
  const out=[];
  for(const c of [...cards].sort((a,b)=>colorKey(a).localeCompare(colorKey(b))||byCost(a,b))){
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
  $("coll").replaceChildren(...(out.length?out:[el("li","Your collection is empty. Add a card above.")]));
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

function disarm(){armed=false;$("del").textContent="Delete deck"}
$("tabDecks").onclick=()=>{tab="decks";render()};
$("tabColl").onclick=()=>{tab="coll";disarm();render()};
$("decks").onchange=e=>{current=e.target.value;disarm();render()};
$("from").onchange=e=>{const c=cards.find(x=>x.id===e.target.value);if(c)move(c,current,1)};
$("newDeck").onsubmit=e=>{
  e.preventDefault();
  const name=$("newName").value.trim();if(!name)return;
  const d={id:uid(),name,created:Date.now()};
  decks.push(d);current=d.id;$("newName").value="";disarm();saveDeck(d);render();
};
$("rename").onchange=e=>{
  const d=decks.find(x=>x.id===current),v=e.target.value.trim();
  if(d&&v){d.name=v;saveDeck(d)}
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
  let c=findName(name);
  if(!c){
    const colors=[...$("colors").querySelectorAll(":checked")].map(i=>i.value);
    c={id:uid(),name,type:$("type").value,cost:+$("cost").value,rune:+$("rune").value,colors:colors.length?colors:["Colorless"],qty:0,in:{}};
    cards.push(c);
  }
  c.qty+=n;
  if(tab==="decks")c.in[current]=(c.in[current]||0)+n;
  e.target.reset();saveCard(c);render();$("name").focus();
};

function ready(msg){$("status").textContent=msg;$("app").hidden=false;render()}
function local(){
  try{
    const saved=JSON.parse(localStorage.getItem("riftbox"));
    if(saved){decks=saved.decks;cards=saved.cards}
    else{decks=JSON.parse(localStorage.getItem("riftdecks"))||[];migrate()}
    ready("Decks are saved in this browser.");
  }catch(e){$("status").textContent="Couldn’t read your saved decks."}
}
(async()=>{
  if(!window.claude?.use)return local();
  const fail=()=>{$("status").textContent="Couldn’t load your decks. Reopen the page to try again."};
  try{
    const db=await claude.use("db"),user=await claude.use("user");
    if(!db||!user)return local();
    col=db.collection("data/users/"+await user.id());
    col.onSnapshot(s=>{
      if(pending)return;
      const all=s.docs.map(x=>({...copy(x.data()),id:x.id}));
      decks=all.filter(x=>x.kind!=="card");
      cards=all.filter(x=>x.kind==="card");
      if(!s.metadata.fromCache)migrate();
      ready("Saved to your account.");
    },fail);
  }catch(e){fail()}
})();
