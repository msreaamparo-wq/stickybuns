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


def test_overview_shows_week_chart_and_comparisons(new_page):
    mock_reset()
    page = new_page("owner")
    page.goto("/owner/dashboard")
    expect(page.get_by_role("heading", name="Sales, last 7 days")).to_be_visible()
    expect(page.get_by_role("img", name="Paid sales per day, this week and the week before")).to_be_visible()
    expect(page.get_by_text("Sales today (paid)")).to_be_visible()
    expect(page.get_by_text("Up 12%")).to_be_visible()  # 1,460 against 1,300
    expect(page.get_by_role("heading", name="Busiest hour today")).to_be_visible()
    expect(page.get_by_text("2–3 PM")).to_be_visible()


def test_reports_show_busy_times_and_splits(new_page):
    mock_reset()
    page = new_page("owner")
    page.goto("/owner/reports")
    expect(page.get_by_role("heading", name="Busy hours")).to_be_visible()
    expect(page.get_by_role("img", name="Orders per hour of the day")).to_be_visible()
    expect(page.get_by_role("heading", name="Busy days")).to_be_visible()
    order = page.locator("section", has=page.get_by_role("heading", name="How customers order"))
    expect(order).to_contain_text("Pickup")
    expect(order).to_contain_text("43% · 3 orders")
    pay = page.locator("section", has=page.get_by_role("heading", name="How they pay"))
    expect(pay).to_contain_text("GCash")
    expect(page.get_by_text("Cancel rate")).to_be_visible()
    expect(page.get_by_text("14.3%")).to_be_visible()  # 1 of 7


def test_transactions_show_money_in_and_splits(new_page):
    mock_reset()
    page = new_page("owner")
    page.goto("/owner/transactions")
    expect(page.get_by_role("heading", name="Money in per day")).to_be_visible()
    expect(page.get_by_role("img", name="Payments received per day, this period and the period before")).to_be_visible()
    method = page.locator("section", has=page.get_by_role("heading", name="Cash and GCash"))
    expect(method).to_contain_text("Cash")
    expect(method).to_contain_text("GCash")
    who = page.locator("section", has=page.get_by_role("heading", name="Recorded by"))
    expect(who).to_contain_text("Staff Test")
    expect(page.get_by_role("heading", name="How long unpaid orders have waited")).to_be_visible()
