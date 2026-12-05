"""What any visitor sees."""
import re

from playwright.sync_api import expect


def test_home_counter_shows_only_orderable_items(new_page):
    page = new_page()
    page.goto("/")
    expect(page.get_by_role("heading", level=1)).to_contain_text("Freshly baked")
    counter = page.locator("#signature")
    expect(counter).to_be_visible()
    # Croissants is sold out and Flat White's price isn't approved: neither belongs on the counter.
    expect(counter).not_to_contain_text("Croissants")
    expect(counter).not_to_contain_text("Matcha Latte")
    expect(page.get_by_role("link", name="Order now").first).to_be_visible()


def test_coffee_and_bakery_come_from_real_categories(new_page):
    page = new_page()
    page.goto("/")
    expect(page.get_by_role("heading", name="Coffee", exact=True)).to_be_visible()
    expect(page.get_by_role("heading", name="Bakery", exact=True)).to_be_visible()
    expect(page.get_by_role("link", name=re.compile(r"Barista Specials"))).to_have_attribute("href", re.compile(r"^/menu#cat-"))


def test_gallery_link_hidden_until_the_cafe_adds_photos(new_page):
    page = new_page()
    page.goto("/")
    expect(page.locator("footer").get_by_role("link", name="Gallery")).to_have_count(0)
    page.goto("/gallery")
    expect(page.get_by_role("heading", name="Photos coming soon")).to_be_visible()
    expect(page.locator("main img")).to_have_count(0)


def test_menu_never_shows_a_photo_of_something_else(new_page):
    page = new_page()
    page.goto("/menu")
    card = page.locator("article", has=page.get_by_role("heading", name="Cakesicles", exact=True))
    expect(card).to_have_count(1)
    expect(card.locator("img")).to_have_count(0)


def test_pending_items_cannot_be_ordered(new_page):
    page = new_page()
    page.goto("/menu")
    # Matcha Latte is never approved by any test (Flat White is, in test_owner.py).
    card = page.locator("article", has=page.get_by_role("heading", name="Matcha Latte", exact=True))
    expect(card).to_contain_text("Price to be confirmed")
    expect(card.get_by_role("button", name=re.compile("Add to cart|Choose options"))).to_have_count(0)


def test_category_link_opens_that_category(new_page):
    page = new_page()
    page.goto("/menu?category=00000000-0000-4000-8000-000000000103")
    expect(page.get_by_role("button", name=re.compile(r"^Barista Specials"))).to_have_attribute("aria-pressed", "true")


def test_not_found_has_a_title(new_page):
    page = new_page()
    page.goto("/no-such-page")
    expect(page).to_have_title(re.compile("Page not found"))


def test_header_is_tidy(new_page):
    page = new_page()
    page.goto("/about")
    header = page.locator("header")
    expect(header.get_by_role("link", name="Home", exact=True)).to_have_count(0)
    expect(header.get_by_text("Order now")).to_have_count(0)
    expect(header.get_by_role("link", name="Track order")).to_be_visible()
    expect(header.get_by_role("link", name="Sign in", exact=True)).to_be_visible()
    expect(header.get_by_role("link", name=re.compile("^Cart"))).to_be_visible()


def test_track_order_opens_the_latest_order(new_page):
    page = new_page()
    page.goto("/about")
    page.evaluate(
        """localStorage.setItem('sb-recent-orders-v1', JSON.stringify([{orderNumber:'SB-261205-ABC12',
        token:'a'.repeat(36), placedAt:new Date().toISOString(), total:130}]))"""
    )
    page.reload()
    page.locator("header").get_by_role("link", name="Track order").click()
    expect(page.get_by_role("heading", name="SB-261205-ABC12")).to_be_visible()


def test_signed_in_customer_sees_my_orders(new_page):
    page = new_page("customer")
    page.goto("/about")
    expect(page.get_by_role("link", name="My orders")).to_be_visible()
