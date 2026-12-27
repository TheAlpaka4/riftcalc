/* Turns a deck into a text list that riftboundsim can import */

// The simulator writes champion names as "Lee Sin, Blind Monk".
const simName=n=>n.replace(/\s*\((alternate art|overnumbered|signature)\)/i,"")
  .replace(/^(.*?)\s*\((.+)\)$/,"$1, $2").replace(" - ",", ");

// Uses the database's spelling where the card is found.
const officialName=c=>simName(allCards.find(x=>nameKey(x.name)===nameKey(c.name))?.name||c.name);

function deckText(d){
  const lines=[],legend=legendOf(d);
  if(legend||d.legend)lines.push("Legend: "+simName(legend?legendLabel(legend):d.legend),"");
  for(const c of cards.filter(c=>c.in[d.id]).sort(byCost))lines.push(c.in[d.id]+" "+officialName(c));
  for(const r of runesOf(d))if(r.color&&r.count)lines.push(r.count+" "+r.color+" Rune");
  for(const c of cards.filter(c=>(d.fields||[]).includes(c.id)))lines.push("1 "+officialName(c));
  return lines.join("\n");
}

// What the simulator's deck check is likely to complain about.
function missingParts(d){
  const count=cards.reduce((s,c)=>s+(c.in[d.id]||0),0);
  const runes=runesOf(d).reduce((s,r)=>s+r.count,0);
  const fields=cards.filter(c=>(d.fields||[]).includes(c.id)).length;
  return [!d.legend&&"a legend",count<40&&(40-count)+" cards",
    runes<12&&(12-runes)+" runes",fields<3&&(3-fields)+" battlefields"].filter(Boolean);
}

function renderExport(){
  const d=decks.find(x=>x.id===current);
  const fields=cards.filter(isField).sort((a,b)=>a.name.localeCompare(b.name));
  const chosen=fields.filter(c=>(d.fields||[]).includes(c.id)).map(c=>c.id);
  $("exportFields").replaceChildren(...(fields.length?fields.map(c=>{
    const label=el("label",undefined,"chip"),box=el("input");
    box.type="checkbox";box.checked=chosen.includes(c.id);
    box.disabled=!box.checked&&chosen.length>=3;
    box.onchange=()=>{
      d.fields=box.checked?[...chosen,c.id]:chosen.filter(id=>id!==c.id);
      saveDeck(d);renderExport();
    };
    label.append(box,c.name);
    return label;
  }):[el("span","No battlefields in your collection yet.")]));
  $("exportText").value=deckText(d);
  const missing=missingParts(d);
  $("exportNote").textContent=missing.length?"Still missing: "+missing.join(", ")+".":"";
}

$("exportBtn").onclick=()=>{renderExport();$("copyDeck").textContent="Copy list";$("exportBox").showModal()};
$("copyDeck").onclick=async()=>{
  try{await navigator.clipboard.writeText($("exportText").value)}
  catch(e){$("exportText").select();document.execCommand("copy")}
  $("copyDeck").textContent="Copied";
};
$("exportClose").onclick=()=>$("exportBox").close();
$("exportBox").onclick=e=>{
  if(e.target!==$("exportBox"))return;
  const r=$("exportBox").getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$("exportBox").close();
};
