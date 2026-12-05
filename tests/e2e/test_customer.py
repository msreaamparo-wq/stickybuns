"""A customer orders from the menu without an account."""
import re

from playwright.sync_api import expect

from conftest import mock_state


def test_order_for_pickup(new_page):
    page = new_page()
    page.goto("/menu")
    # Americano is also a best seller, so it appears twice; either card works.
    card = page.locator("article", has=page.get_by_role("heading", name="Americano", exact=True)).first
    card.get_by_role("button", name="Choose options").click()
    dialog = page.get_by_role("dialog")
    dialog.get_by_role("button", name=re.compile("^Add to cart")).click()
    # "Cart" in the header, from another page, lands on the order panel of the menu.
    page.goto("/about")
    page.locator("header").get_by_role("link", name=re.compile("^Cart")).click()
    page.wait_for_url(re.compile(r"/menu"))
    panel = page.locator("aside#order")
    expect(panel).to_contain_text("Americano")
    panel.get_by_label("Full name").fill("Test Customer")
    panel.get_by_label("Phone number").fill("0917 123 4567")
    panel.get_by_role("button", name="Place order").click()
    page.wait_for_url(re.compile(r"/order-tracking"))
    expect(page.get_by_text("SB-261205-ABC12").first).to_be_visible()
    order = mock_state()["lastOrder"]
    assert order["p_customer_name"] == "Test Customer"
    assert order["p_payment_method"] == "cash"


def test_old_cart_page_goes_to_the_order_panel(new_page):
    page = new_page(width=390)
    page.goto("/menu")
    page.get_by_role("button", name="Add to cart").first.click()
    page.goto("/cart")
    page.wait_for_url(re.compile(r"/menu"))
    expect(page.get_by_role("dialog", name="Your order")).to_be_visible()


def test_order_from_the_menu_panel(new_page):
    page = new_page()
    page.goto("/menu")
    card = page.locator("article", has=page.get_by_role("heading", name="Cappuccino", exact=True)).first
    card.get_by_role("button", name="Add to cart").click()
    panel = page.locator("aside", has=page.get_by_role("heading", name="Your order"))
    expect(panel).to_contain_text("₱130.00 each")
    panel.get_by_role("button", name="Place order").click()
    expect(panel.get_by_role("alert")).to_contain_text("your name, a valid phone number")
    panel.get_by_label("Full name").fill("Panel Customer")
    panel.get_by_label("Phone number").fill("0917 765 4321")
    panel.get_by_role("button", name="Place order").click()
    page.wait_for_url(re.compile(r"/order-tracking"))
    order = mock_state()["lastOrder"]
    assert order["p_customer_name"] == "Panel Customer"
    assert order["p_order_type"] == "pickup"


def test_order_stays_findable_after_leaving_and_refreshing(new_page):
    page = new_page()
    page.goto("/menu")
    card = page.locator("article", has=page.get_by_role("heading", name="Cappuccino", exact=True)).first
    card.get_by_role("button", name="Add to cart").click()
    panel = page.locator("aside", has=page.get_by_role("heading", name="Your order"))
    panel.get_by_label("Full name").fill("Return Customer")
    panel.get_by_label("Phone number").fill("0917 765 4321")
    panel.get_by_role("button", name="Place order").click()
    page.wait_for_url(re.compile(r"/order-tracking"))
    number = mock_state()["lastOrder"] and "SB-261205-ABC12"
    page.reload()
    expect(page.get_by_role("heading", name=number)).to_be_visible()
    # Back on the menu after a refresh, a bar leads to the order.
    page.goto("/menu")
    page.reload()
    page.get_by_role("link", name="Track your order").click()
    expect(page.get_by_role("heading", name=number)).to_be_visible()
    # The tracking page with no order in the link opens the latest order by itself.
    page.goto("/order-tracking")
    expect(page.get_by_role("heading", name=number)).to_be_visible()


def test_dine_in_needs_no_table_number(new_page):
    page = new_page()
    page.goto("/menu")
    card = page.locator("article", has=page.get_by_role("heading", name="Cappuccino", exact=True)).first
    card.get_by_role("button", name="Add to cart").click()
    panel = page.locator("aside", has=page.get_by_role("heading", name="Your order"))
    panel.get_by_role("button", name=re.compile("Dine-in")).click()
    expect(panel.get_by_label("Table number")).to_have_count(0)
    panel.get_by_label("Full name").fill("Dine In Guest")
    panel.get_by_label("Phone number").fill("0917 765 4321")
    panel.get_by_role("button", name="Place order").click()
    page.wait_for_url(re.compile(r"/order-tracking"))
    order = mock_state()["lastOrder"]
    assert order["p_order_type"] == "dine_in"
    assert not order.get("p_table_number")
