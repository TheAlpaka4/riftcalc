/* Moving copies, card rows and averages */
// Champions are ticked in the form or have a part in brackets, like "Master Yi (Honed)".
const isChampion=c=>c.champion||/\(.+\)/.test(c.name);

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
  const heading=el("div",title);
  if(isChampion(c)){
    const icon=el("span","♛","champion");
    icon.title="Champion";
    icon.setAttribute("role","img");
    icon.setAttribute("aria-label","Champion");
    heading.append(icon);
  }
  info.append(heading,sm);
  if(note)info.append(el("small",note));
  li.append(el("span",c.cost,"cost"),info);
  return li;
}
function average(list,id){
  const n=list.reduce((s,c)=>s+c.in[id],0);
  return n?(list.reduce((s,c)=>s+c.cost*c.in[id],0)/n).toFixed(2):"–";
}
