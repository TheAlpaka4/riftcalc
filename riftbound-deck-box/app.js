const C={Fury:"#d9423a",Calm:"#2f9e62",Mind:"#2f7fd0",Body:"#e8812b",Chaos:"#8b52c7",Order:"#d8b21f",Colorless:"#8a93a5"};
// Decks are stored in this browser (localStorage).
const $=id=>document.getElementById(id);
let decks=[],current="",armed=false;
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

function save(){
  try{
    localStorage.setItem("riftdecks",JSON.stringify(decks));
    $("status").textContent="Saved in this browser.";
  }catch(e){$("status").textContent="Couldn’t save in this browser."}
}

function render(){
  decks.sort((a,b)=>a.created-b.created);
  if(!decks.some(d=>d.id===current))current=decks[0]?.id||"";
  $("decks").replaceChildren(...decks.map(d=>new Option(d.name,d.id)));
  $("decks").value=current;
  $("pick").hidden=!decks.length;
  const d=decks.find(x=>x.id===current);
  $("deck").hidden=!d;
  if(!d)return;
  if(document.activeElement!==$("rename"))$("rename").value=d.name;
  const n=d.cards.reduce((s,c)=>s+c.qty,0);
  $("total").textContent=n;
  const average=cards=>{
    const count=cards.reduce((s,c)=>s+c.qty,0);
    return count?(cards.reduce((s,c)=>s+c.cost*c.qty,0)/count).toFixed(2):"–";
  };
  $("avg").textContent=average(d.cards);
  $("avgUnit").textContent=average(d.cards.filter(c=>c.type==="Unit"));
  $("avgSpell").textContent=average(d.cards.filter(c=>c.type==="Spell"));
  const rows=[...d.cards].sort((a,b)=>a.cost-b.cost||a.name.localeCompare(b.name)).map(c=>{
    const li=el("li"),info=el("div",undefined,"info"),sm=el("small");
    for(const color of c.colors){const s=el("span",undefined,"dot");s.style.setProperty("--c",C[color]||C.Colorless);sm.append(s,color)}
    sm.append(", rune cost "+c.rune);
    info.append(el("div",c.qty+" × "+c.name),sm);
    const btn=(t,label,fn)=>{const b=el("button",t);b.type="button";b.setAttribute("aria-label",label+" "+c.name);b.onclick=()=>{fn();save();render()};return b};
    const type=el("select");
    type.setAttribute("aria-label","Type of "+c.name);
    type.append(...["Unit","Spell","Gear","Other"].map(t=>new Option(t)));
    type.value=c.type||"Other";
    type.onchange=()=>{c.type=type.value;save();render()};
    li.append(el("span",c.cost,"cost"),info,type,
      btn("−","Remove one copy of",()=>{if(--c.qty<1)d.cards=d.cards.filter(x=>x!==c)}),
      btn("+","Add one copy of",()=>c.qty++),
      btn("Remove","Remove all copies of",()=>d.cards=d.cards.filter(x=>x!==c)));
    return li;
  });
  $("list").replaceChildren(...(rows.length?rows:[el("li","No cards yet. Add your first one above.")]));
}

function disarm(){armed=false;$("del").textContent="Delete deck"}
$("decks").onchange=e=>{current=e.target.value;disarm();render()};
$("newDeck").onsubmit=e=>{
  e.preventDefault();
  const name=$("newName").value.trim();if(!name)return;
  current=uid();decks.push({id:current,name,created:Date.now(),cards:[]});
  $("newName").value="";disarm();save();render();
};
$("rename").onchange=e=>{
  const d=decks.find(x=>x.id===current),v=e.target.value.trim();
  if(d&&v){d.name=v;save()}
  e.target.value=d.name;render();
};
$("del").onclick=()=>{
  if(!armed){armed=true;$("del").textContent="Tap again to delete";return}
  const id=current;decks=decks.filter(d=>d.id!==id);disarm();save();render();
};
$("add").onsubmit=e=>{
  e.preventDefault();
  const d=decks.find(x=>x.id===current),name=$("name").value.trim();
  if(!d||!name)return;
  const colors=[...$("colors").querySelectorAll(":checked")].map(i=>i.value);
  if(!colors.length)colors.push("Colorless");
  d.cards.push({id:uid(),name,type:$("type").value,cost:+$("cost").value,rune:+$("rune").value,qty:+$("qty").value,colors});
  e.target.reset();save();render();$("name").focus();
};

try{
  decks=JSON.parse(localStorage.getItem("riftdecks"))||[];
  $("status").textContent="Decks are saved in this browser.";
}catch(e){$("status").textContent="Couldn’t read your saved decks."}
$("app").hidden=false;
render();
