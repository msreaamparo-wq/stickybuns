"""The owner reviews and approves menu prices."""
import re

from playwright.sync_api import expect

from conftest import mock_reset, mock_state


def row(page, name):
    return page.locator("li", has=page.get_by_role("textbox", name=f"Name of {name}", exact=True))


def test_rename_options_save_and_approve(new_page):
    mock_reset()
    page = new_page("owner")
    page.goto("/owner/menu/review")
    r = row(page, "Flat White")
    r.get_by_role("textbox", name="Option 1 name, Flat White").fill("Hot")
    r.get_by_role("textbox", name="Option 2 name, Flat White").fill("Iced")
    page.get_by_role("button", name="Save changes").click()
    expect(page.get_by_role("status")).to_contain_text("Saved 1 item")

    r.get_by_role("checkbox", name="Select Flat White").check()
    page.get_by_role("button", name="Approve", exact=True).click()
    dialog = page.get_by_role("dialog")
    expect(dialog).to_contain_text("Approve 1 item?")
    expect(dialog).to_contain_text("Hot ₱130.00")
    dialog.get_by_role("button", name="Approve 1 item").click()
    expect(page.get_by_role("status")).to_contain_text("Approved 1 item")

    saves = [c for c in mock_state()["calls"] if c.get("rpc") == "sb_save_menu_items"]
    assert saves[-1]["args"]["p_items"] == [{"id": saves[-1]["args"]["p_items"][0]["id"], "price_approved": True}]

    # The public menu refreshes straight away: Flat White can now be ordered.
    visitor = new_page()
    visitor.goto("/menu")
    card = visitor.locator("article", has=visitor.get_by_role("heading", name="Flat White", exact=True))
    expect(card.get_by_role("button", name="Choose options")).to_be_visible()
    mock_reset()


def test_zero_price_is_blocked_before_saving(new_page):
    mock_reset()
    page = new_page("owner")
    page.goto("/owner/menu/review")
    before = len([c for c in mock_state()["calls"] if c.get("rpc") == "sb_save_menu_items"])
    price = row(page, "Banana Loaf").get_by_role("textbox", name="Price (₱)")
    price.fill("0")
    expect(row(page, "Banana Loaf")).to_contain_text("Must be more than ₱0")
    page.get_by_role("button", name="Save changes").click()
    expect(page.locator("[role=alert]", has_text="Nothing was saved")).to_be_visible()
    after = len([c for c in mock_state()["calls"] if c.get("rpc") == "sb_save_menu_items"])
    assert after == before


def test_placeholder_options_cannot_be_approved(new_page):
    mock_reset()
    page = new_page("owner")
    page.goto("/owner/menu/review")
    row(page, "Matcha Latte").get_by_role("checkbox", name="Select Matcha Latte").check()
    page.get_by_role("button", name="Approve", exact=True).click()
    dialog = page.get_by_role("dialog")
    expect(dialog).to_contain_text("Rename the placeholder options")
    expect(dialog.get_by_role("button", name=re.compile(r"^Approve \d"))).to_be_disabled()


def test_group_records_are_flagged(new_page):
    page = new_page("owner")
    page.goto("/owner/menu/review")
    expect(row(page, "Cakes")).to_contain_text("May be a group, not one item")
    expect(row(page, "Banana Loaf")).not_to_contain_text("May be a group")
