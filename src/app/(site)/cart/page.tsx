import { redirect } from "next/navigation";

/** The order lives in the "Your order" panel on the menu page; old cart links go there. */
export default function CartPage() {
  redirect("/menu#order");
}
