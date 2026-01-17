// ================== CART DATA ==================
let cart = [];
let points = Number(localStorage.getItem("userPoints") || 0);
let purchaseHistory = JSON.parse(localStorage.getItem("purchaseHistory") || "[]");

// ================== ADMIN & WEBHOOK SETTINGS ==================
const ADMIN_PASSWORD = "QBcore";
const LOG_WEBHOOK_URL = "PUT_YOUR_WEBHOOK_HERE";
const RATING_WEBHOOK_URL = "כאן_שים_את_ה-WEBHOOK_של_ערוץ_הדירוגים";

// ================== LOADING SCREEN & MUSIC ==================
function playMusic() {
    const music = document.getElementById("loading-music");
    if (music && music.paused) {
        music.volume = 0.2; 
        music.play().catch(() => console.log("המתנה לאינטראקציה ראשונה להפעלת מוזיקה"));
    }
}

window.addEventListener("load", () => {
    const loader = document.getElementById("loading-screen");
    
    // בדיקת מצב נעילת חנות בטעינה
    checkShopLock();

    // הסרת מסך הטעינה לאחר שהדף מוכן
    setTimeout(() => {
        if (loader) {
            loader.classList.add("fade-out");
        }
    }, 1500); // זמן טעינה מוגדר ליופי
});

// הפעלת מוזיקה בלחיצה ראשונה על האתר
document.addEventListener("click", () => {
    playMusic();
}, { once: true });

// ================== CATEGORY SWITCH ==================
function showCategory(id) {
    document.querySelectorAll(".category").forEach(c => {
        c.classList.remove("active");
    });

    const target = document.getElementById(id);
    if (target) {
        target.classList.add("active");
        // אם עוברים להיסטוריה, נרענן את התצוגה
        if (id === 'history') renderHistory();
    }
}

// ================== SHOP LOCK & ADMIN GEAR ==================
function checkShopLock() {
    const isOpen = localStorage.getItem("shopOpen") === "true";
    const lockEl = document.getElementById("shop-lock");
    if (lockEl) {
        lockEl.style.display = isOpen ? "none" : "flex";
    }
}

// פונקציית פתיחה ממסך הנעילה המרכזי
function unlockShop() {
    const input = document.getElementById("adminPass");
    if (input && input.value === ADMIN_PASSWORD) {
        localStorage.setItem("shopOpen", "true");
        checkShopLock();
        alert("✅ החנות נפתחה בהצלחה");
        input.value = ""; 
    } else {
        alert("❌ סיסמה שגויה");
    }
}

// פתיחת מודל הניהול (גלגל שיניים)
function openAdminModal() {
    const modal = document.getElementById("admin-control-modal");
    if (modal) modal.style.display = "flex";
}

// סגירת מודל הניהול
function closeAdminModal() {
    const modal = document.getElementById("admin-control-modal");
    if (modal) {
        modal.style.display = "none";
        const passInput = document.getElementById("adminControlPass");
        if (passInput) passInput.value = ""; 
    }
}

// שינוי מצב החנות מתוך מודל הניהול
function toggleShopStatus(shouldOpen) {
    const passInput = document.getElementById("adminControlPass").value;
    
    if (passInput === ADMIN_PASSWORD) {
        localStorage.setItem("shopOpen", shouldOpen);
        checkShopLock();
        closeAdminModal();
        alert(shouldOpen ? "✅ החנות נפתחה בהצלחה" : "🔒 החנות נסגרה בהצלחה");
    } else {
        alert("❌ סיסמה שגויה");
    }
}

// ================== GANG PRICES ==================
function updateGangPrice(select) {
    const span = select.parentElement.querySelector(".price");
    if (span) span.textContent = select.value + ".00 USD";
}

function updateGangKGPrice(select) {
    const span = select.parentElement.querySelector(".price");
    if (span) span.textContent = "USD " + Number(select.value).toFixed(2);
}

function addGangKGToCart(btn) {
    const wrap = btn.parentElement;
    const select = wrap.querySelector("select");
    const giftInput = wrap.querySelector(".gift-input");

    if (!select) return;

    const price = Number(select.value);
    const label = select.options[select.selectedIndex].text;
    const giftTo = giftInput ? giftInput.value.trim() : null;

    addToCart("Gang KG " + label, price, giftTo);
}

// ================== ADD TO CART ==================
function addToCart(name, price, giftTo = null) {
    const existing = cart.find(i => i.name === name && i.giftTo === giftTo);

    if (existing) {
        existing.qty++;
    } else {
        cart.push({
            name: name,
            price: price,
            qty: 1,
            giftTo: giftTo || null
        });
    }

    renderCart();
    playAddEffect();
}

function addToCartWithGift(btn, name, price) {
    const wrap = btn.parentElement;
    const giftInput = wrap.querySelector(".gift-input");
    const giftTo = giftInput ? giftInput.value.trim() : null;

    addToCart(name, price, giftTo);
}

function removeItem(index) {
    if (!cart[index]) return;

    cart[index].qty--;
    if (cart[index].qty <= 0) cart.splice(index, 1);

    renderCart();
}

function clearCart() {
    cart = [];
    renderCart();
}

// ================== RENDER CART ==================
function renderCart() {
    const items = document.getElementById("cart-items");
    const totalEl = document.getElementById("cart-total");
    const countEl = document.getElementById("cart-count");

    if (!items || !totalEl || !countEl) return;

    items.innerHTML = "";
    let total = 0;
    let count = 0;

    cart.forEach((item, i) => {
        total += item.price * item.qty;
        count += item.qty;

        items.innerHTML += `
            <div class="cart-item">
                <b>${item.name}</b>
                ${item.giftTo ? `<div>🎁 מתנה ל: ${item.giftTo}</div>` : ""}
                <div>${item.qty} × ${item.price} USD</div>
                <button onclick="removeItem(${i})">−</button>
            </div>
        `;
    });

    totalEl.textContent = total.toFixed(2) + " USD";
    countEl.textContent = count;
}

// ================== RATING SYSTEM ==================
async function sendRating(itemName, stars) {
    const playerName = prompt("נשמח לדעת מי מדרג (שם שחקן/דיסקורד):") || "אנונימי";
    
    playAddEffect();

    try {
        const response = await fetch(RATING_WEBHOOK_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                username: "דירוג חנות NougatIL",
                embeds: [{
                    title: "⭐ דירוג מוצר חדש",
                    color: 16766720, 
                    fields: [
                        { name: "👤 שחקן", value: playerName, inline: true },
                        { name: "📦 מוצר", value: itemName, inline: true },
                        { name: "🌟 דירוג", value: "⭐".repeat(stars) + ` (${stars}/5)`, inline: false }
                    ],
                    footer: { text: "נשלח מהאתר הרשמי" },
                    timestamp: new Date()
                }]
            })
        });

        if (response.ok) {
            alert("תודה רבה! הדירוג שלך נשלח בהצלחה.");
        } else {
            alert("הייתה שגיאה בשליחת הדירוג.");
        }
    } catch (e) {
        console.error("Rating Error:", e);
    }
}

// ================== PURCHASE HISTORY ==================
function renderHistory() {
    const historyContainer = document.getElementById("history-list");
    if (!historyContainer) return;

    if (purchaseHistory.length === 0) {
        historyContainer.innerHTML = "<p>עדיין לא בוצעו רכישות.</p>";
        return;
    }

    historyContainer.innerHTML = purchaseHistory.map(item => `
        <div class="home-box">
            <b>${item.name}</b><br>
            <span>תאריך: ${item.date}</span><br>
            <span>מחיר: ${item.price} USD</span>
            ${item.giftTo ? `<br><span>🎁 נשלח ל: ${item.giftTo}</span>` : ""}
        </div>
    `).reverse().join("");
}

// ================== CHECKOUT ==================
function goToDiscordCheckout() {
    if (!cart.length) {
        alert("❌ העגלה ריקה");
        return;
    }

    const modal = document.getElementById("payment-modal");
    if (modal) modal.style.display = "flex";
}

function closePayment() {
    const modal = document.getElementById("payment-modal");
    if (modal) modal.style.display = "none";
}

// ================== CONFIRM PAYMENT ==================
async function confirmPayment() {
    if (!cart.length) return;

    const buyer = prompt("כתוב את שם הדיסקורד שלך (לדוגמה: Eliav#1234)");
    if (!buyer) {
        alert("❌ חובה להזין שם דיסקורד");
        return;
    }

    let total = 0;
    const items = [];

    cart.forEach(item => {
        const itemTotal = item.price * item.qty;
        total += itemTotal;
        items.push(item);

        purchaseHistory.push({
            ...item,
            date: new Date().toLocaleString()
        });
    });

    points += Math.floor(total);

    localStorage.setItem("userPoints", points);
    localStorage.setItem("purchaseHistory", JSON.stringify(purchaseHistory));

    await sendPurchaseLogToDiscord({
        buyer,
        items,
        total: total.toFixed(2),
        date: new Date().toLocaleString()
    });

    cart = [];
    renderCart();
    closePayment();

    alert("✅ הרכישה נשלחה בהצלחה");
}

// ================== PAYMENTS ==================
function payPaypal() {
    window.open("https://paypal.me/Eliavonetap", "_blank");
}

function openBit() {
    const bitModal = document.getElementById("bitModal");
    if (bitModal) bitModal.style.display = "flex";
}

function closeBit() {
    const bitModal = document.getElementById("bitModal");
    if (bitModal) bitModal.style.display = "none";
}

function openTicket() {
    window.open("https://discord.gg/amYF7nDXvY", "_blank");
}

// ================== DISCORD LOG ==================
async function sendPurchaseLogToDiscord(log) {
    const itemsText = log.items.map(i =>
        `• ${i.name} x${i.qty} (${i.price}$)`
    ).join("\n");

    try {
        await fetch(LOG_WEBHOOK_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                username: "NougatIL Store",
                embeds: [{
                    title: "🧾 רכישה חדשה",
                    color: 3447003, 
                    fields: [
                        { name: "👤 קונה", value: log.buyer },
                        { name: "📦 פריטים", value: itemsText },
                        { name: "💰 סה״כ", value: log.total + " USD" },
                        { name: "🕒 תאריך", value: log.date }
                    ]
                }]
            })
        });
    } catch (e) {
        console.error("Discord Log Error:", e);
    }
}

// ================== CUSTOM BLUE CURSOR ==================
const cursor = document.querySelector(".custom-cursor");
let mouseX = 0, mouseY = 0, curX = 0, curY = 0;

document.addEventListener("mousemove", e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
});

if (cursor) {
    document.addEventListener("mousedown", () => cursor.classList.add("cursor-click"));
    document.addEventListener("mouseup", () => cursor.classList.remove("cursor-click"));

    function animateCursor() {
        curX += (mouseX - curX) * 0.35;
        curY += (mouseY - curY) * 0.35;

        cursor.style.left = curX + "px";
        cursor.style.top = curY + "px";

        requestAnimationFrame(animateCursor);
    }
    animateCursor();
}

function playAddEffect() {
    if (cursor) {
        cursor.classList.add("cursor-click");
        setTimeout(() => cursor.classList.remove("cursor-click"), 120);
    }
}