export { };
type Product = { id: string; name: string };
type CartItem = { productId: string; quantity: number };

const products: Product[] = [
    { id: "notebook", name: "สมุดบันทึก" },
    { id: "pen", name: "ปากกาสีน้ำเงิน" },
];
const cart: CartItem[] = [];

function requiredElement(selector: string): HTMLElement {
    const element = document.querySelector(selector);
    if (!(element instanceof HTMLElement)) throw new Error("ไม่พบ element: " + selector);
    return element;
}
const catalog = requiredElement("#catalog");
const cartItems = requiredElement("#cart-items");
const cartCount = requiredElement("#cart-count");
const cartEmpty = requiredElement("#cart-empty");
const cartFeedback = requiredElement("#cart-feedback");

function renderCart() {
    cartItems.replaceChildren();
    let total = 0;

    for (const item of cart) {
        const product = products.find((entry) => entry.id === item.productId);
        if (!product) continue;

        total += item.quantity;
        const row = document.createElement("li");
        const label = document.createElement("span");
        label.textContent = product.name + " — " + item.quantity + " ชิ้น";

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.dataset.removeProduct = product.id;
        removeButton.textContent = "ลบ 1 ชิ้น";
        removeButton.setAttribute("aria-label", "ลบ " + product.name + " 1 ชิ้น");

        row.append(label, document.createTextNode(" "), removeButton);
        cartItems.append(row);
    }

    cartCount.textContent = String(total);
    cartEmpty.hidden = total > 0;
}

catalog.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const button = target.closest("button[data-add-product]");
    if (!(button instanceof HTMLButtonElement) || !catalog.contains(button)) return;

    const product = products.find((entry) => entry.id === button.dataset.addProduct);
    const card = button.closest(".product-card");
    if (!product || !card) return;

    const input = card.querySelector("input.quantity-input");
    const error = card.querySelector(".field-error");
    if (!(input instanceof HTMLInputElement) || !error) return;

    const quantity = input.valueAsNumber;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
        error.textContent = "ใส่จำนวนเต็ม 1–99 ชิ้น";
        input.setAttribute("aria-invalid", "true");
        cartFeedback.textContent = "ยังไม่ได้เพิ่มสินค้า กรุณาตรวจจำนวน";
        return;
    }

    error.textContent = "";
    input.removeAttribute("aria-invalid");
    const existing = cart.find((item) => item.productId === product.id);
    if (existing && existing.quantity + quantity > 99) {
        error.textContent = "จำนวนรวมต่อสินค้าในตะกร้าต้องไม่เกิน 99 ชิ้น";
        input.setAttribute("aria-invalid", "true");
        cartFeedback.textContent = "ยังไม่ได้เพิ่มสินค้า กรุณาตรวจจำนวน";
        return;
    }
    if (existing) {
        existing.quantity += quantity;
    } else {
        cart.push({ productId: product.id, quantity });
    }

    cartFeedback.textContent =
        "เพิ่ม " + product.name + " จำนวน " + quantity + " ชิ้น";
    renderCart();
});

cartItems.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const button = target.closest("button[data-remove-product]");
    if (!(button instanceof HTMLButtonElement) || !cartItems.contains(button)) return;

    const index = cart.findIndex(
        (item) => item.productId === button.dataset.removeProduct,
    );
    if (index === -1) return;

    if (cart[index].quantity === 1) {
        cart.splice(index, 1);
    } else {
        cart[index].quantity -= 1;
    }

    cartFeedback.textContent = "ลบสินค้า 1 ชิ้น";
    renderCart();
});

renderCart();
