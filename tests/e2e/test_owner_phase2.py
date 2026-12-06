"""Owner portal phase 2: customers from orders, counter orders, sectioned settings, categories."""
import re

from playwright.sync_api import expect

from conftest import mock_reset, mock_state


def _calls(kind, name):
    return [c for c in mock_state()["calls"] if c.get(kind) == name]


def test_customers_are_listed_from_orders_and_searchable(new_page):
    mock_reset()
    page = new_page("owner")
    page.goto("/owner/customers")
    rows = page.get_by_role("list", name="Customers").get_by_role("listitem")
    expect(rows).to_have_count(6)
    expect(rows.filter(has_text="Leo Garcia")).to_contain_text("0917 555 6666")
    page.get_by_label("Find a customer").fill("+63 918")
    page.get_by_role("button", name="Search").click()
    expect(rows).to_have_count(1)
    expect(rows.first).to_contain_text("Jun Reyes")
    page.get_by_label("Find a customer").fill("nobody here")
    page.get_by_role("button", name="Search").click()
    expect(page.get_by_text("No customer matches")).to_be_visible()
    page.get_by_role("link", name="Show everyone").click()
    expect(rows).to_have_count(6)


def test_staff_cannot_open_customers_or_new_order(new_page):
    page = new_page("staff")
    for path in ["/owner/customers", "/owner/orders/new"]:
        page.goto(path)
        expect(page).to_have_url(re.compile(r"/owner/login\?denied=1"))


def test_walk_in_order_is_placed_through_the_normal_order_flow(new_page):
    mock_reset()
    page = new_page("owner")
    page.goto("/owner/orders")
    page.get_by_role("link", name="New order").click()
    expect(page).to_have_url(re.compile(r"/owner/orders/new$"))
    save = page.get_by_role("button", name=re.compile("^Save order"))
    expect(save).to_be_disabled()
    page.get_by_label("Name").fill("Walk In Test")
    page.get_by_label("Contact number").fill("0917 000 3001")
    page.get_by_role("button", name=re.compile(r"^Add Cappuccino")).click()
    page.get_by_role("button", name=re.compile(r"^Add Cappuccino")).click()
    expect(page.get_by_role("list", name="Items in this order")).to_contain_text("Cappuccino")
    expect(save).to_have_text(re.compile(r"₱260\.00"))
    page.get_by_label("Cash received").fill("200")
    expect(page.get_by_text("₱60.00 short")).to_be_visible()
    page.get_by_label("Cash received").fill("500")
    expect(page.get_by_text("Change: ₱240.00")).to_be_visible()
    page.get_by_label("Note for the kitchen").fill("less ice")
    save.click()
    expect(page.get_by_text("Order saved")).to_be_visible()
    expect(page.get_by_text("SB-261205-ABC12")).to_be_visible()

    placed = _calls("rpc", "sb_place_order")[-1]["args"]
    assert placed["p_customer_name"] == "Walk In Test"
    assert placed["p_order_type"] == "pickup"
    assert placed["p_instructions"] == "Walk-in order. less ice"
    assert [(i["quantity"], i["variant_id"]) for i in placed["p_items"]] == [(2, None)]
    assert "p_total" not in placed and "price" not in placed["p_items"][0]  # the database prices it
    pay = _calls("rpc", "sb_record_payment")[-1]["args"]
    assert pay["p_method"] == "cash" and pay["p_amount_received"] == 500
    assert _calls("rpc", "sb_update_order_status")[-1]["args"]["p_new_status"] == "confirmed"
    page.get_by_role("button", name="Take another order").click()
    expect(page.get_by_label("Name")).to_have_value("")


def test_pay_later_phone_order_records_no_payment(new_page):
    mock_reset()
    page = new_page("owner", 375)
    page.goto("/owner/orders/new")
    page.get_by_role("radio", name="Phone call").click()
    page.get_by_label("Name").fill("Phone Test")
    page.get_by_label("Contact number").fill("09170003002")
    page.get_by_role("button", name=re.compile(r"^Add Cappuccino")).click()
    page.get_by_role("radio", name="Pay later").click()
    page.get_by_label(re.compile("Accept it now")).uncheck()
    page.get_by_role("button", name=re.compile("^Save order")).click()
    expect(page.get_by_text("Order saved")).to_be_visible()
    assert _calls("rpc", "sb_place_order")[-1]["args"]["p_instructions"] == "Phone order"
    assert not _calls("rpc", "sb_record_payment")
    assert not _calls("rpc", "sb_update_order_status")
    assert page.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 1


def test_settings_sections_save_only_their_own_changes(new_page):
    mock_reset()
    page = new_page("owner")
    page.goto("/owner/settings")
    business = page.locator("#settings-business")
    website = page.locator("#settings-website")
    expect(business.get_by_role("button", name="Save business information")).to_be_disabled()
    business.get_by_label("Business name").fill("Stickybuns Test Cafe")
    website.get_by_label("Homepage introduction").fill("Unsaved homepage words")
    expect(business.get_by_text("Unsaved changes")).to_be_visible()
    expect(website.get_by_text("Unsaved changes")).to_be_visible()
    business.get_by_role("button", name="Save business information").click()
    expect(business.get_by_role("status")).to_contain_text("Saved")
    expect(business.get_by_text("Unsaved changes")).to_be_hidden()
    expect(website.get_by_text("Unsaved changes")).to_be_visible()
    patch = [c for c in _calls("table", "sb_business_settings") if "patch" in c][-1]["patch"]
    assert patch["business_name"] == "Stickybuns Test Cafe"
    assert patch["intro_text"] != "Unsaved homepage words"  # the other section stayed as saved
    website.get_by_role("button", name="Discard changes").click()
    expect(website.get_by_text("Unsaved changes")).to_be_hidden()


def test_settings_warns_before_leaving_with_unsaved_changes(new_page):
    mock_reset()
    page = new_page("owner")
    page.goto("/owner/settings")
    page.locator("#settings-business").get_by_label("Address").fill("Somewhere new")
    messages = []
    page.on("dialog", lambda d: (messages.append(d.message), d.dismiss()))
    page.get_by_role("link", name="Overview").first.click()
    expect(page).to_have_url(re.compile(r"/owner/settings"))
    assert messages and "unsaved" in messages[0].lower()


def test_categories_reorder_toggle_and_edit(new_page):
    mock_reset()
    page = new_page("owner")
    page.goto("/owner/categories")
    items = page.get_by_role("list", name="Categories in menu order").get_by_role("listitem")
    expect(items.first).to_contain_text("Coffee")
    # Keyboard: focus the grip and press the arrow key.
    page.get_by_role("button", name=re.compile(r"^Reorder Frappes")).press("ArrowUp")
    expect(items.first).to_contain_text("Frappes")
    expect(page.get_by_text("Frappes moved to position 1 of 5.")).to_be_attached()
    expect(page.get_by_role("button", name=re.compile(r"^Reorder Coffee, position 2"))).to_be_enabled()  # saving finished
    orders = {c["filter"].get("id"): c["patch"]["display_order"] for c in _calls("table", "sb_categories") if "display_order" in c.get("patch", {})}
    assert sorted(orders.values()) == [1, 2, 3, 4, 5]
    # Mouse or finger: drag the grip of Cakes above Pastries.
    grip = page.get_by_role("button", name=re.compile(r"^Reorder Cakes")).bounding_box()
    target = items.filter(has_text="Pastries").bounding_box()
    page.mouse.move(grip["x"] + grip["width"] / 2, grip["y"] + grip["height"] / 2)
    page.mouse.down()
    page.mouse.move(grip["x"] + 20, target["y"] + 5, steps=8)
    page.mouse.up()
    expect(items.nth(3)).to_contain_text("Cakes")
    expect(page.get_by_role("button", name=re.compile(r"^Reorder Cakes, position 4"))).to_be_enabled()
    items.filter(has_text="Cakes").get_by_text("Shown", exact=True).click()
    expect(page.get_by_role("switch", name="Show Cakes on the website")).not_to_be_checked()
    page.get_by_role("button", name="Edit Pastries").click()
    page.get_by_label("Description").fill("Baked every morning.")
    page.get_by_role("button", name="Save", exact=True).click()
    expect(page.get_by_text("Baked every morning.")).to_be_visible()
    mock_reset()
