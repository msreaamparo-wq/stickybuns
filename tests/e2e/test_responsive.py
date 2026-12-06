"""No page scrolls sideways on a phone or tablet."""
import pytest

PAGES = [
    (None, "/"), (None, "/menu"), (None, "/about"), (None, "/visit-us"), (None, "/contact"),
    ("owner", "/owner/dashboard"), ("owner", "/owner/orders"), ("owner", "/owner/menu/review"), ("owner", "/owner/board"), ("owner", "/owner/menu"),
    ("staff", "/staff/orders"), ("staff", "/staff/dashboard"),
]


@pytest.mark.parametrize("width", [375, 768])
@pytest.mark.parametrize("role,path", PAGES)
def test_no_horizontal_scroll(new_page, role, path, width):
    page = new_page(role, width)
    page.goto(path)
    page.wait_for_load_state("networkidle")
    overflow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
    assert overflow <= 1, f"{path} is {overflow}px wider than a {width}px screen"
