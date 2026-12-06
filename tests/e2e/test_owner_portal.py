"""Owner portal v2: owner board stays in the owner area, deletes ask first, menu rows work on a phone."""
import re

from playwright.sync_api import expect

from conftest import mock_reset, mock_state


def test_owner_has_an_order_board_in_the_owner_area(new_page):
    page = new_page("owner")
    page.goto("/owner/board")
    expect(page.get_by_role("heading", name="Order board", level=1)).to_be_visible()
    nav = page.get_by_role("navigation").filter(has=page.get_by_role("link", name="Order board"))
    expect(nav.first.get_by_role("link", name="Order board")).to_have_attribute("aria-current", "page")
    page.get_by_role("link", name="Kitchen view").click()
    expect(page).to_have_url(re.compile(r"/owner/kitchen$"))


def test_owner_opening_staff_pages_is_sent_to_the_owner_pages(new_page):
    page = new_page("owner")
    for staff, owner in [
        ("/staff/orders", "/owner/board"),
        ("/staff/kitchen", "/owner/kitchen"),
        ("/staff/dashboard", "/owner/dashboard"),
        ("/staff/order-history", "/owner/orders"),
    ]:
        page.goto(staff)
        expect(page).to_have_url(re.compile(re.escape(owner) + "$"))


def test_staff_still_get_their_own_board_and_not_the_owner_one(new_page):
    page = new_page("staff")
    page.goto("/staff/orders")
    expect(page).to_have_url(re.compile(r"/staff/orders$"))
    page.goto("/owner/board")
    expect(page).to_have_url(re.compile(r"/owner/login\?denied=1"))


def test_category_delete_asks_first_and_names_the_category(new_page):
    mock_reset()
    page = new_page("owner")
    page.goto("/owner/categories")
    page.get_by_role("button", name="Delete Frappes").click()
    dialog = page.get_by_role("dialog", name="Delete the Frappes category?")
    expect(dialog).to_be_visible()
    expect(dialog.get_by_role("button", name="Cancel")).to_be_focused()
    dialog.get_by_role("button", name="Cancel").click()
    expect(dialog).to_be_hidden()
    # Frappes still has items, so confirming is refused with a clear reason and nothing is deleted.
    page.get_by_role("button", name="Delete Frappes").click()
    dialog.get_by_role("button", name="Delete category").click()
    expect(dialog.get_by_role("alert")).to_contain_text("Move or archive the items")
    assert not [c for c in mock_state()["calls"] if c.get("table") == "sb_categories"]


def test_menu_rows_have_a_sold_out_switch_and_a_separate_hide(new_page):
    mock_reset()
    page = new_page("owner", 375)
    page.goto("/owner/menu")
    switch = page.get_by_role("switch").first
    expect(switch).to_have_attribute("aria-checked", "true")
    name = switch.get_attribute("aria-label").split(":")[0]
    switch.click()
    expect(switch).to_have_attribute("aria-checked", "false")
    expect(switch).to_contain_text("Sold out")
    page.get_by_role("button", name=f"More actions for {name}").click()
    expect(page.get_by_role("menuitem", name=re.compile("Hide from menu"))).to_be_visible()
    expect(page.get_by_role("menuitem", name="Edit item")).to_be_visible()
    patches = [c["patch"] for c in mock_state()["calls"] if c.get("table") == "sb_products" and "patch" in c]
    assert {"is_available": False} in patches
    assert not any("is_published" in p for p in patches)
    overflow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
    assert overflow <= 1
    mock_reset()  # leave the menu as other tests expect it
