/* Loads saved data when the page opens (load this last) */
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
