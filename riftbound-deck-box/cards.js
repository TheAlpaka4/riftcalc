/* Moving copies, card rows and averages */
// Champions are ticked in the form or have a part in brackets, like "Master Yi (Honed)".
const isChampion=c=>!isField(c)&&(c.champion||/\(.+\)/.test(c.name));

// Battlefields live in the collection only and never go into a deck.
const isField=c=>c.type==="Battlefield";

function move(c,deckId,n){
  if(n>0&&free(c)<n)return;
  c.in[deckId]=(c.in[deckId]||0)+n;
  if(c.in[deckId]<=0)delete c.in[deckId];
  saveCard(c);render();
}

function button(text,label,fn,off){
  const b=el("button",text);b.type="button";b.setAttribute("aria-label",label);b.disabled=!!off;b.onclick=fn;return b;
}
// The cost circle, with one dot on its rim per rune cost.
function costCircle(c){
  const circle=el("span",c.cost,"cost");
  const step=Math.min(40,360/c.rune); // degrees between dots, centered at the top
  for(let i=0;i<c.rune;i++){
    const dot=el("i");
    const color=c.colors[i%c.colors.length]; // dual-color cards alternate
    dot.style.setProperty("--c",C[color]||C.Colorless);
    dot.style.setProperty("--angle",(i-(c.rune-1)/2)*step+"deg");
    circle.append(dot);
  }
  return circle;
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
  if(c.description)info.append(el("p",c.description,"description short"));
  li.append(costCircle(c));
  if(c.image){li.className="pictured";li.append(el("span",title,"caption"),thumbnail(c))}
  li.append(info);
  return li;
}
function average(list,id){
  const n=list.reduce((s,c)=>s+c.in[id],0);
  return n?(list.reduce((s,c)=>s+c.cost*c.in[id],0)/n).toFixed(2):"–";
}
