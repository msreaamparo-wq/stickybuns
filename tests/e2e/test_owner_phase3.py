"""Owner portal phase 3: grouped sidebar, collapsible filters, empty states, touch targets."""
import re

import pytest
from playwright.sync_api import expect

from conftest import mock_reset

GROUPS = {
    "Today": ["Overview", "Orders", "Order board"],
    "Menu": ["Menu", "Categories", "Gallery"],
    "Money": ["Transactions", "Sales reports"],
    "Business": ["Staff", "Customers", "Settings", "Activity log"],
}


def test_sidebar_is_grouped_in_order(new_page):
    page = new_page("owner")
    page.goto("/owner/dashboard")
    nav = page.get_by_role("navigation", name="Owner navigation").first
    text = nav.inner_text()
    expected = [w for g, items in GROUPS.items() for w in [g.upper(), *items]]
    positions = [text.find(w) for w in expected]
    assert all(p >= 0 for p in positions), (expected, text)
    assert positions == sorted(positions)


@pytest.mark.parametrize("path,active", [
    ("/owner/orders/new", "Orders"),
    ("/owner/menu/review", "Menu"),
    ("/owner/board", "Order board"),
    ("/owner/audit-logs", "Activity log"),
])
def test_one_clear_active_link(new_page, path, active):
    page = new_page("owner")
    page.goto(path)
    current = page.get_by_role("navigation", name="Owner navigation").first.locator("a[aria-current=page]")
    expect(current).to_have_count(1)
    expect(current).to_have_text(active)


def test_mobile_menu_opens_closes_and_names_the_page(new_page):
    page = new_page("owner", 375)
    page.goto("/owner/transactions")
    bar = page.locator("div.sticky").first
    expect(bar).to_contain_text("Transactions")
    page.get_by_role("button", name="Open navigation").click()
    expect(page.get_by_text("Money", exact=True).last).to_be_visible()
    assert page.evaluate("document.body.style.overflow") == "hidden"
    page.keyboard.press("Escape")
    expect(page.get_by_role("button", name="Open navigation")).to_be_visible()
    assert page.evaluate("document.body.style.overflow") == ""
    page.get_by_role("button", name="Open navigation").click()
    page.get_by_role("link", name="Customers").last.click()
    expect(page).to_have_url(re.compile(r"/owner/customers$"))


def test_filters_collapse_show_a_count_and_keep_pages(new_page):
    page = new_page("owner")
    page.goto("/owner/orders")
    summary = page.locator("summary", has_text="Filters")
    expect(page.get_by_label("Status")).to_be_hidden()  # collapsed with nothing set
    expect(page.get_by_role("link", name="Reset")).to_have_count(0)
    summary.click()
    page.get_by_label("Status").select_option("pending")
    page.get_by_label("Payment").select_option("unpaid")
    page.get_by_role("button", name="Apply filters").click()
    expect(page).to_have_url(re.compile(r"status=pending.*payment=unpaid|payment=unpaid.*status=pending"))
    expect(summary).to_contain_text("2")
    expect(page.get_by_label("Status")).to_be_visible()  # open when filters are set
    page.get_by_role("link", name="Reset").first.click()
    expect(page).to_have_url(re.compile(r"/owner/orders$"))


def test_filtered_empty_list_offers_a_reset(new_page):
    page = new_page("owner")
    page.goto("/owner/orders?status=cancelled")  # the seeded data has no cancelled orders
    expect(page.get_by_text("No orders match these filters")).to_be_visible()
    page.get_by_role("link", name="Reset filters").click()
    expect(page).to_have_url(re.compile(r"/owner/orders$"))


def test_activity_log_has_a_helpful_empty_state(new_page):
    page = new_page("owner")
    page.goto("/owner/audit-logs?entity=sb_gallery_images")
    expect(page.get_by_text("No gallery changes recorded")).to_be_visible()
    page.get_by_role("link", name="Show everything").click()
    expect(page).to_have_url(re.compile(r"/owner/audit-logs$"))


ROUTES = ["/owner/dashboard", "/owner/orders", "/owner/board", "/owner/menu", "/owner/categories", "/owner/gallery",
          "/owner/transactions", "/owner/reports", "/owner/staff", "/owner/customers", "/owner/settings", "/owner/audit-logs"]


@pytest.mark.parametrize("width", [375, 768])
def test_touch_targets_on_phones_and_tablets(new_page, width):
    mock_reset()
    page = new_page("owner", width)
    problems = {}
    for path in ROUTES:
        page.goto(path)
        page.wait_for_load_state("networkidle")
        small = page.evaluate("""() => [...document.querySelectorAll(
            'main a, main button, main select, main input:not([type=checkbox]):not([type=radio]), main summary')]
          .filter(e => { const r = e.getBoundingClientRect();
            if (!(r.width > 0 && r.height > 0) || e.closest('.sr-only')) return false;
            if (e.tagName === 'A' && !e.classList.contains('btn') && e.closest('p, dd, td, li span')) return false;
            return r.height < 43.5; })
          .map(e => (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 30))""")
        overflow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        if small or overflow > 1:
            problems[path] = {"small": small[:5], "overflow": overflow}
    assert not problems, problems
