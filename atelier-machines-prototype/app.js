
const q = document.querySelector("[data-search]");
if(q){
  const cards=[...document.querySelectorAll("[data-machine]")];
  const empty=document.querySelector(".empty");
  q.addEventListener("input",()=>{
    const term=q.value.trim().toLowerCase();
    let shown=0;
    cards.forEach(card=>{
      const ok=card.textContent.toLowerCase().includes(term);
      card.style.display=ok?"":"none";
      if(ok) shown++;
    });
    empty.style.display=shown?"none":"block";
  });
}
