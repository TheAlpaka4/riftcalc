/* The legend of each deck, taken from the deck name or chosen by hand */
let legends=[];

// "Lee Sin Blind Monk" matches the legend "Blind Monk" or "Lee Sin - Blind Monk".
function legendFor(deckName){
  const wanted=nameKey(deckName);
  let best=null,length=3;
  for(const l of legends){
    let title=nameKey(l.name);
    for(const tag of l.tags||[]){
      const champion=nameKey(tag);
      if(title.startsWith(champion)&&title.length>champion.length)title=title.slice(champion.length);
    }
    if(title.length>length&&wanted.includes(title)){best=l;length=title.length}
  }
  return best;
}

const legendOf=d=>legends.find(x=>x.name===d.legend);
const legendColors=l=>(l?.domains||[]).filter(n=>C[n]&&n!=="Colorless");

// Sets the rune colors once per legend, so later changes by hand are kept.
function applyRuneColors(d){
  const colors=legendColors(legendOf(d));
  if(colors.length!==2||d.runeLegend===d.legend)return false;
  const old=runesOf(d);
  // A color that stays keeps its count; a new one takes over the other count.
  const kept=colors.map(color=>old.findIndex(r=>r.color===color));
  d.runes=colors.map((color,i)=>{
    let from=kept[i];
    if(from<0)from=kept[1-i]<0?i:1-kept[1-i];
    return {color,count:old[from].count};
  });
  d.runeLegend=d.legend;
  return true;
}

// Warns about cards that use a color the legend doesn't have.
function renderColorWarning(d){
  const colors=legendColors(legendOf(d));
  const wrong=colors.length?cards.filter(c=>c.in[d.id]&&c.colors.some(x=>x!=="Colorless"&&!colors.includes(x))):[];
  $("colorWarning").hidden=!wrong.length;
  $("colorWarning").textContent="⚠ Not in your legend’s colors ("+colors.join(" and ")+"): "+wrong.map(c=>c.name).join(", ");
}

// Updates every deck whose legend wasn't chosen by hand.
function autoLegends(){
  for(const d of decks){
    let changed=false;
    if(!d.legendManual){
      const name=legendFor(d.name)?.name||"";
      if((d.legend||"")!==name){d.legend=name;changed=true}
    }
    if(applyRuneColors(d)||changed)saveDeck(d);
  }
}

function legendLabel(l){
  const champion=(l.tags||[])[0];
  return champion&&!nameKey(l.name).includes(nameKey(champion))?champion+", "+l.name:l.name;
}

function renderLegend(d){
  const select=$("legend");
  const sorted=[...legends].sort((a,b)=>legendLabel(a).localeCompare(legendLabel(b)));
  select.replaceChildren(new Option("Legend: from deck name","auto"),new Option("No legend",""),
    ...sorted.map(l=>new Option(legendLabel(l),l.name)));
  select.value=d.legendManual?d.legend||"":"auto";
  select.disabled=!legends.length;
  const l=legends.find(x=>x.name===d.legend);
  $("legendName").textContent=l?legendLabel(l):d.legend||"No legend found";
  $("legendPicture").replaceChildren(...(l?[thumbnail({name:l.name,image:l.image,description:l.text})]:[]));
}

$("legend").onchange=e=>{
  const d=decks.find(x=>x.id===current);
  if(!d)return;
  d.legendManual=e.target.value!=="auto";
  d.legend=d.legendManual?e.target.value:legendFor(d.name)?.name||"";
  applyRuneColors(d);
  saveDeck(d);render();
};
