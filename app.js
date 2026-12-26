const WHATSAPP_NUMBER = "50586429493";
const FALLBACK_PRODUCTS = [
  {id:"fresa-banano",name:"Fresa con banano",category:"Batidos",price:105,emoji:"🍓"},
  {id:"pina",name:"Piña natural",category:"Batidos",price:105,emoji:"🍍"},
  {id:"verde",name:"Batido verde",category:"Batidos",price:110,emoji:"🥝"},
  {id:"banana-power",name:"Banana Power",category:"Batidos",price:120,emoji:"🍌"},
  {id:"americano",name:"Café americano",category:"Cafés",price:null,emoji:"☕"},
  {id:"capuchino",name:"Capuchino",category:"Cafés",price:null,emoji:"☕"},
  {id:"limonada",name:"Limonada Frozen",category:"Limonadas",price:60,emoji:"🍋"},
  {id:"oreo",name:"Frappé Oreo",category:"Frappés",price:100,emoji:"🧋"},
  {id:"sandwich",name:"Sándwich",category:"Aperitivos",price:80,emoji:"🥪"},
  {id:"panqueque",name:"Panqueque clásico",category:"Aperitivos",price:90,emoji:"🥞"}
];
let products = [...FALLBACK_PRODUCTS];
const CATALOG_API_URL = "https://script.google.com/macros/s/AKfycbypR9IZwYhhH8bm2RVAqS-sA2PsTYc5OsmYpVfaod9EZpI1ngXARenfwvbCr2GksXql/exec";
const cart = {};
const money = n => `C$${Number(n).toFixed(2)}`;
const grid = document.querySelector("#productGrid");
const cartDialog = document.querySelector("#cartDialog");
let activeCategory = "Batidos";


function loadCatalogFromBackend(){
  if(!CATALOG_API_URL || CATALOG_API_URL.includes("https://script.google.com/macros/s/AKfycbypR9IZwYhhH8bm2RVAqS-sA2PsTYc5OsmYpVfaod9EZpI1ngXARenfwvbCr2GksXql/exec")) return;
  const callbackName = "matibatidosCatalogCallback";
  window[callbackName] = payload => {
    try {
      if(payload && payload.ok && Array.isArray(payload.products) && payload.products.length){
        products = payload.products.map(p => ({
          id:String(p.id), name:String(p.nombre), category:String(p.categoria),
          price:p.precio === "" || p.precio === null ? null : Number(p.precio),
          emoji:String(p.emoji || "🥤"), image:String(p.imagen || "")
        }));
        renderProducts(); renderCart();
      }
    } finally {
      delete window[callbackName];
      script.remove();
    }
  };
  const script = document.createElement("script");
  script.src = `${CATALOG_API_URL}?action=catalog&callback=${callbackName}&_=${Date.now()}`;
  script.onerror = () => { delete window[callbackName]; script.remove(); };
  document.head.appendChild(script);
}

function renderProducts(){
  document.querySelector("#productsTitle").textContent = activeCategory;
  grid.innerHTML = products.filter(p=>p.category===activeCategory).map(p=>`
    <article class="product-card">
      <button class="heart" aria-label="Favorito">♡</button>
      <div class="product-art" aria-hidden="true">${p.emoji}</div>
      <div class="product-info"><h3>${p.name}</h3><div class="price">${p.price===null?"Consultar":money(p.price)}</div>
        <div class="product-controls"><button class="qty-btn" data-action="minus" data-id="${p.id}" aria-label="Quitar ${p.name}">−</button><span class="qty">${cart[p.id]||0}</span><button class="qty-btn" data-action="plus" data-id="${p.id}" aria-label="Agregar ${p.name}">+</button></div>
      </div>
    </article>`).join("");
}
function totals(){let count=0,total=0;products.forEach(p=>{const q=cart[p.id]||0;count+=q;if(p.price!==null)total+=q*p.price});return {count,total};}
function renderCart(){
  const {count,total}=totals();
  document.querySelector("#topCount").textContent=count;
  document.querySelector("#cartBarCount").textContent=`${count} ${count===1?"producto":"productos"}`;
  document.querySelector("#cartBarTotal").textContent=money(total);
  document.querySelector("#dialogTotal").textContent=money(total);
  document.querySelector("#cartBar").hidden=count===0;
  document.querySelector("#cartItems").innerHTML=products.filter(p=>cart[p.id]).map(p=>`<div class="cart-line"><span>${cart[p.id]} × ${p.name}</span><strong>${p.price===null?"Consultar":money(p.price*cart[p.id])}</strong><button data-remove="${p.id}">Quitar</button></div>`).join("")||"<p>Tu carrito está vacío.</p>";
  renderProducts();
}
grid.addEventListener("click",e=>{
  const b=e.target.closest("[data-action]"); if(!b)return;
  const id=b.dataset.id;cart[id]=Math.max(0,(cart[id]||0)+(b.dataset.action==="plus"?1:-1));
  if(!cart[id])delete cart[id];renderCart();
});
document.querySelector("#cartItems").addEventListener("click",e=>{const id=e.target.dataset.remove;if(id){delete cart[id];renderCart()}});
document.querySelectorAll(".category-card").forEach(b=>b.addEventListener("click",()=>{activeCategory=b.dataset.category;document.querySelectorAll(".category-card").forEach(x=>x.classList.toggle("active",x===b));renderProducts();document.querySelector("#productos").scrollIntoView({behavior:"smooth"})}));
function openCart(){cartDialog.showModal();renderCart()}
document.querySelector("#openCart").addEventListener("click",openCart);
document.querySelector("#viewCart").addEventListener("click",openCart);
document.querySelector("#closeCart").addEventListener("click",()=>cartDialog.close());
document.querySelector("#menuToggle").addEventListener("click",()=>document.querySelector("#mobileMenu").classList.toggle("open"));
document.querySelector("#mobileMenu").addEventListener("click",e=>{if(e.target.tagName==="A")document.querySelector("#mobileMenu").classList.remove("open")});
document.querySelector("#checkoutForm").addEventListener("submit",e=>{
  e.preventDefault();const {count,total}=totals();if(!count){alert("Agrega al menos un producto.");return}
  const data=Object.fromEntries(new FormData(e.currentTarget).entries());
  const lines=products.filter(p=>cart[p.id]).map(p=>`• ${cart[p.id]} x ${p.name} — ${p.price===null?"Precio por confirmar":money(p.price*cart[p.id])}`);
  const message=[
    "¡Hola, Matibatidos! Quiero realizar este pedido:",
    "",...lines,"",`Total estimado: ${money(total)}`,
    `Nombre: ${data.name}`,`Celular: ${data.phone}`,
    `Entrega: ${data.delivery}`,`Pago: ${data.payment}`,
    data.birthday?`Cumpleaños: ${data.birthday}`:"",
    "Por favor, confirmen disponibilidad y total final. ¡Gracias!"
  ].filter(Boolean).join("\n");
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`,"_blank","noopener");
});
renderProducts();renderCart();loadCatalogFromBackend();