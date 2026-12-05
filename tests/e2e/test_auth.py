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
    expect(page.get_by_role("heading", name="Waiting to be accepted")).to_be_visible()
    expect(page.get_by_role("heading", name="To do")).to_be_visible()
