/* Shared data, colors and small helpers */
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

// Card helpers
const used=c=>Object.values(c.in).reduce((s,n)=>s+n,0);
const free=c=>c.qty-used(c);
const findName=n=>cards.find(c=>c.name.toLowerCase()===n.toLowerCase());
const colorKey=c=>c.colors.map(x=>Object.keys(C).indexOf(x)).join();
const byCost=(a,b)=>a.cost-b.cost||a.name.localeCompare(b.name);
