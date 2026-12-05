"""Staff accept and progress orders on the live board."""
import re

from playwright.sync_api import expect

from conftest import mock_reset, mock_state


def card(page, number):
    return page.get_by_role("article", name=f"Order {number}")


def test_accept_a_waiting_order(new_page):
    mock_reset()
    page = new_page("staff")
    page.goto("/staff/orders")
    expect(page.get_by_role("heading", name=re.compile("^Waiting"))).to_be_visible()
    order = card(page, "SB-261205-7F3A1")
    expect(order).to_contain_text("Pickup")
    order.get_by_role("button", name="Accept", exact=True).click()
    page.wait_for_timeout(500)
    calls = [c for c in mock_state()["calls"] if c.get("rpc") == "sb_update_order_status"]
    assert calls and calls[-1]["args"]["p_new_status"] == "confirmed"
    mock_reset()


def test_ready_pickup_order_offers_a_free_text_message(new_page):
    page = new_page("staff")
    page.goto("/staff/orders")
    card(page, "SB-261205-9C2D3").get_by_role("button", name="Open order SB-261205-9C2D3").click()
    link = page.get_by_role("dialog").get_by_role("link", name="Text customer")
    expect(link).to_have_attribute("href", re.compile(r"^sms:09170001111\?&body="))


def test_board_shows_status_columns(new_page):
    page = new_page("staff")
    page.goto("/staff/orders")
    for name in ["Waiting", "Confirmed", "Preparing", "Ready"]:
        expect(page.get_by_role("heading", name=re.compile(f"^{name}"))).to_be_visible()


def test_board_tabs_on_phone(new_page):
    page = new_page("staff", width=390)
    page.goto("/staff/orders")
    page.get_by_role("tab", name=re.compile("^Preparing")).click()
    panel = page.get_by_role("tabpanel")
    expect(panel.get_by_role("article", name="Order SB-261205-4A7B8")).to_be_visible()
    expect(panel.get_by_role("article", name="Order SB-261205-7F3A1")).to_have_count(0)


def test_kitchen_uses_columns_in_brand_colours(new_page):
    page = new_page("staff")
    page.goto("/staff/kitchen")
    area = page.locator("[data-kitchen]")
    for name in ["To make", "Preparing", "Ready"]:
        expect(area.get_by_role("heading", name=re.compile(f"^{name}"))).to_be_visible()
    # Only Stickybuns colours: no purple or blue strips.
    strips = page.evaluate(
        "[...document.querySelectorAll('[data-kitchen] article > span[aria-hidden]')].map(e => getComputedStyle(e).backgroundColor)"
    )
    assert strips and all(c in ("rgb(154, 91, 34)", "rgb(58, 36, 25)", "rgb(63, 107, 69)") for c in strips), strips
    expect(page.get_by_role("article", name="Order SB-261205-4A7B8").get_by_role("button", name="Mark ready")).to_be_visible()


def test_sidebar_profile_card(new_page):
    page = new_page("staff")
    page.goto("/staff/dashboard")
    nav = page.locator("aside").first
    expect(nav.get_by_role("link", name="Website")).to_have_count(0)
    expect(nav.get_by_role("button", name="Sign out")).to_be_visible()


def test_board_boxes_are_the_same_size_and_open_details(new_page):
    page = new_page("staff")
    page.goto("/staff/orders")
    page.get_by_role("article", name="Order SB-261205-7F3A1").wait_for()
    heights = page.evaluate(
        "[...document.querySelectorAll('article[aria-label^=\"Order \"]')].filter(e => e.offsetParent).map(e => Math.round(e.getBoundingClientRect().height))"
    )
    assert len(heights) >= 4 and len(set(heights)) == 1, heights
    box = card(page, "SB-261205-7F3A1")
    expect(box).to_contain_text("Spanish Latte")
    box.get_by_role("button", name="Open order SB-261205-7F3A1").click()
    panel = page.get_by_role("dialog", name=re.compile("SB-261205-7F3A1"))
    expect(panel).to_contain_text("Less sugar")
    expect(panel.get_by_role("button", name="Accept order")).to_be_visible()
    page.keyboard.press("Escape")
    expect(page.get_by_role("dialog")).to_have_count(0)
