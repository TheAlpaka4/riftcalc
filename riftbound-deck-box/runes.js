/* Runes are kept on the deck itself, apart from cards and the collection */
const MAX_RUNES=12;
const runesOf=d=>d.runes||[{color:"",count:0},{color:"",count:0}];

function renderRunes(d){
  const runes=runesOf(d);
  runes.forEach((r,i)=>{
    const select=$("runeColor"+i),other=runes[1-i].color;
    const names=Object.keys(C).filter(n=>n!=="Colorless"&&n!==other);
    select.replaceChildren(new Option("Choose color",""),...names.map(n=>new Option(n)));
    select.value=r.color;
    $("runeDot"+i).style.setProperty("--c",C[r.color]||"transparent");
    $("runeCount"+i).value=r.count;
    $("runeCount"+i).disabled=!r.color;
  });
  $("runeTotal").textContent=runes[0].count+runes[1].count;
}

function setRune(i,change){
  const d=decks.find(x=>x.id===current);
  if(!d)return;
  d.runes=runesOf(d);
  const r=d.runes[i];
  Object.assign(r,change);
  // Both colors together can never go above the maximum.
  const room=MAX_RUNES-d.runes[1-i].count;
  r.count=r.color?Math.max(0,Math.min(room,Math.floor(r.count)||0)):0;
  saveDeck(d);render();
}

[0,1].forEach(i=>{
  $("runeColor"+i).onchange=e=>setRune(i,{color:e.target.value});
  $("runeCount"+i).onchange=e=>setRune(i,{count:+e.target.value});
});
