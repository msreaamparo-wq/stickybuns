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
    expect(page.get_by_role("heading", name=re.compile("Waiting to be accepted"))).to_be_visible()
    order = card(page, "SB-261205-7F3A1")
    expect(order).to_contain_text("Pickup")
    order.get_by_role("button", name="Accept order").click()
    page.wait_for_timeout(500)
    calls = [c for c in mock_state()["calls"] if c.get("rpc") == "sb_update_order_status"]
    assert calls and calls[-1]["args"]["p_new_status"] == "confirmed"
    mock_reset()


def test_ready_pickup_order_offers_a_free_text_message(new_page):
    page = new_page("staff")
    page.goto("/staff/orders")
    link = card(page, "SB-261205-9C2D3").get_by_role("link", name="Text customer")
    expect(link).to_have_attribute("href", re.compile(r"^sms:09170001111\?&body="))
