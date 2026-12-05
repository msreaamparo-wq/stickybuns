"""Protected areas need the right account; the database checks again (see supabase/tests)."""
import re

import pytest
from playwright.sync_api import expect


@pytest.mark.parametrize(
    "path,login",
    [
        ("/owner/dashboard", "/owner/login"),
        ("/owner/menu/review", "/owner/login"),
        ("/staff/orders", "/staff/login"),
        ("/customer/dashboard", "/customer/login"),
    ],
)
def test_signed_out_visitors_go_to_sign_in(new_page, path, login):
    page = new_page()
    page.goto(path)
    expect(page).to_have_url(re.compile(re.escape(login)))


@pytest.mark.parametrize(
    "role,path,login",
    [
        ("staff", "/owner/dashboard", "/owner/login?denied=1"),
        ("staff", "/owner/menu/review", "/owner/login?denied=1"),
        ("customer", "/staff/orders", "/staff/login?denied=1"),
        ("customer", "/owner/dashboard", "/owner/login?denied=1"),
    ],
)
def test_wrong_role_is_turned_away(new_page, role, path, login):
    page = new_page(role)
    page.goto(path)
    expect(page).to_have_url(re.compile(re.escape(login)))


def test_owner_reaches_the_overview(new_page):
    page = new_page("owner")
    page.goto("/owner")
    expect(page).to_have_url(re.compile(r"/owner/dashboard"))
    expect(page.get_by_text("Waiting to be accepted")).to_be_visible()
    expect(page.get_by_role("link", name="Open the order board")).to_be_visible()
    expect(page.get_by_role("heading", name="To do")).to_be_visible()


def _sign_in(page, path, email, password):
    page.goto(path)
    page.get_by_label("Email").fill(email)
    page.get_by_label("Password").fill(password)
    page.get_by_role("button", name=re.compile("sign in", re.I)).click()


def test_staff_signing_in_on_the_owner_page_reaches_the_staff_area(new_page):
    page = new_page()
    _sign_in(page, "/owner/login", "staff@example.test", "right-password-1")
    expect(page).to_have_url(re.compile(r"/staff/dashboard"))


def test_staff_sign_in_works(new_page):
    page = new_page()
    _sign_in(page, "/staff/login", "staff@example.test", "right-password-1")
    expect(page).to_have_url(re.compile(r"/staff/dashboard"))


def test_wrong_password_is_refused(new_page):
    page = new_page()
    _sign_in(page, "/staff/login", "staff@example.test", "not-it")
    expect(page.get_by_text("Email or password is incorrect")).to_be_visible()


def test_staff_on_the_customer_sign_in_reaches_the_staff_area(new_page):
    page = new_page()
    _sign_in(page, "/customer/login", "staff@example.test", "right-password-1")
    expect(page).to_have_url(re.compile(r"/staff/dashboard"))


def test_customer_sign_in_works(new_page):
    page = new_page()
    _sign_in(page, "/customer/login", "customer@example.test", "right-password-1")
    expect(page).to_have_url(re.compile(r"/customer/dashboard"))


def test_customer_on_the_staff_sign_in_is_pointed_to_the_customer_sign_in(new_page):
    page = new_page()
    _sign_in(page, "/staff/login", "customer@example.test", "right-password-1")
    expect(page.get_by_text("Customers, use the customer sign-in")).to_be_visible()
