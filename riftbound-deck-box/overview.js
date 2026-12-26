/* Start screen with one tile per deck */
function renderHome(){
  const tiles=decks.map(d=>{
    const tile=el("button",undefined,"tile"),legend=legendOf(d);
    tile.type="button";
    if(legend?.image){const img=el("img");img.src=legend.image;img.alt=legendLabel(legend);tile.append(img)}
    else tile.append(el("span",d.legend||"No legend","noPicture"));
    const count=cards.reduce((s,c)=>s+(c.in[d.id]||0),0);
    const runes=el("span",undefined,"tileRunes");
    for(const r of runesOf(d)){
      if(!r.color)continue;
      const dot=el("span",undefined,"dot");dot.style.setProperty("--c",C[r.color]);
      runes.append(dot,r.count+" "+r.color);
    }
    tile.append(el("strong",d.name),el("span",count+(count===1?" card":" cards")),runes);
    tile.onclick=()=>{current=d.id;tab="decks";disarm();render()};
    return tile;
  });
  $("tiles").replaceChildren(...(tiles.length?tiles:[el("p","No decks yet. Create one on the Decks tab.")]));
}

$("tabHome").onclick=()=>{tab="home";disarm();render()};
