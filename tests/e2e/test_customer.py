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
    page.goto("/cart")
    expect(page.get_by_text("Americano").first).to_be_visible()
    page.get_by_role("link", name="Continue to checkout").click()
    page.wait_for_url(re.compile(r"/checkout"))
    page.get_by_label("Name").fill("Test Customer")
    page.get_by_label("Contact number").fill("0917 123 4567")
    page.get_by_role("button", name="Place order").click()
    page.wait_for_url(re.compile(r"/order-tracking"))
    expect(page.get_by_text("SB-261205-ABC12").first).to_be_visible()
    order = mock_state()["lastOrder"]
    assert order["p_customer_name"] == "Test Customer"
    assert order["p_payment_method"] == "cash"
