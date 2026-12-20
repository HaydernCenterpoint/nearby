import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
root = Path(__file__).resolve().parent.parent
out = root / ".next" / "ui-smoke"
out.mkdir(parents=True, exist_ok=True)
base = os.environ.get("NEARBY_BASE_URL", "http://localhost:3000").rstrip("/")
editions = [
    ("world", "Normal", "en", "dawn"),
    ("uk", "English (UK)", "en-GB", "dawn"),
    ("ua", "Українська", "uk-UA", "dawn"),
    ("fr", "Français", "fr-FR", "dawn"),
    ("de", "Deutsch", "de-DE", "dawn"),
    ("es", "Español", "es-ES", "dawn"),
    ("us", "English (US)", "en-US", "dawn"),
    ("vn", "Tiếng Việt", "vi-VN", "dawn"),
    ("in", "हिन्दी", "hi-IN", "dawn"),
    ("th", "ไทย", "th-TH", "dawn"),
]

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    context = browser.new_context(
        viewport={"width": 1440, "height": 1000},
        permissions=["clipboard-read", "clipboard-write"],
    )
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))

    page.goto(base, wait_until="networkidle", timeout=90000)
    if page.locator("html").get_attribute("data-edition") != "world":
        page.locator(".edition-trigger").click()
        page.locator(".edition-option").filter(has_text="Normal").click()
        page.wait_for_selector("html[data-edition=world]")
    assert "Help a local business" in page.locator("h1").inner_text()
    for slug, name, language, image in editions:
        if slug != "world":
            page.locator(".edition-trigger").click()
            page.locator(".edition-option").filter(has_text=name).click()
        page.locator(f".backdrop .country-scene[data-edition={slug}][data-scene={image}]").wait_for(timeout=30000)
        assert page.locator("html").get_attribute("data-edition") == slug
        assert page.locator("html").get_attribute("lang") == language
        assert page.locator(".passport-art").count() == len(editions)
        assert page.locator(".backdrop img.scene-plate").evaluate("el => el.complete && el.naturalWidth > 0")
        page.wait_for_timeout(1200)
        page.screenshot(path=str(out / f"hero-{slug}.png"))
    page.locator(".edition-trigger").click()
    page.locator(".edition-option").filter(has_text="Normal").click()
    page.wait_for_selector("html[data-edition=world]")
    page.locator(".passport-card[data-card=uk]").click()
    page.wait_for_selector("html[data-edition=uk]")
    page.locator(".edition-trigger").click()
    page.locator(".edition-option").filter(has_text="Normal").click()
    page.wait_for_selector("html[data-edition=world]")
    print("Editions passed: language, palette, typography, vector scenes and clickable destination cards")

    page.evaluate("window.scrollTo(0, 0)")
    current_scene = page.locator(".place-credit strong").inner_text()
    page.get_by_role("button", name="Next background scene").click()
    assert page.locator(".place-credit strong").inner_text() != current_scene
    page.get_by_role("button", name="Pause background film").click()
    page.get_by_role("button", name="Play background film").wait_for()
    page.get_by_role("button", name="Play background film").click()
    page.get_by_role("button", name="Pause background film").wait_for()
    print("Background player passed: scene selection, pause and resume")

    page.goto(f"{base}/sign-in", wait_until="networkidle", timeout=90000)
    assert "Sign in or create" in page.locator("h1").inner_text()
    assert page.get_by_role("button", name="Continue with Google").is_visible()
    page.get_by_label("Email address").fill("not-an-email")
    page.get_by_role("button", name="Email me a code").click()
    page.locator("#auth-error").wait_for()
    assert "Enter an email address" in page.locator("#auth-error").inner_text()
    page.screenshot(path=str(out / "sign-in-desktop.png"), full_page=True)
    print("Auth passed: Google option, email form and validation feedback")

    page.goto(f"{base}/this-page-does-not-exist", wait_until="networkidle", timeout=90000)
    assert "This pin doesn’t exist." in page.locator("h1").inner_text()
    assert page.locator(".atlas-action").is_visible()
    page.screenshot(path=str(out / "not-found-desktop.png"))

    page.goto(f"{base}/map", wait_until="networkidle", timeout=90000)
    page.locator(".leaflet-container").wait_for(timeout=30000)
    assert page.locator("ul li").count() == 20
    assert page.locator(".leaflet-marker-icon").count() >= 20
    page.screenshot(path=str(out / "map-desktop.png"), full_page=True)

    page.get_by_role("button", name="Website status").click()
    page.get_by_role("option", name="No site listed").click()
    assert page.locator("ul li").count() > 0
    assert page.get_by_text("Website listed", exact=True).count() == 0
    page.get_by_role("button", name="Website status").click()
    page.get_by_role("option", name="Website status").click()

    page.locator("ul li button").first.click()
    dialog = page.get_by_role("dialog")
    dialog.wait_for()
    business_name = dialog.locator("h2").first.inner_text()
    note = "The menu was difficult to read on a phone."
    idea = "Create a mobile-first menu with clear prices, opening hours and a directions button."
    dialog.get_by_label("Your observation").fill(note)
    dialog.get_by_label("Suggested improvement").fill(idea)
    message = dialog.get_by_label("Message to the owner")
    assert note in message.input_value()
    assert idea in message.input_value()

    dialog.get_by_role("button", name="Copy brief").click()
    page.get_by_text("Brief copied.", exact=True).wait_for()
    brief = page.evaluate("navigator.clipboard.readText()")
    assert note in brief and idea in brief and business_name in brief
    dialog.get_by_role("button", name="Copy message").click()
    page.get_by_text("Message copied.", exact=True).wait_for()
    copied_message = page.evaluate("navigator.clipboard.readText()")
    assert note in copied_message and idea in copied_message
    page.screenshot(path=str(out / "proposal-desktop.png"), full_page=True)

    dialog.get_by_role("button", name="Close business details").click()
    assert page.get_by_role("dialog").count() == 0
    page.locator("ul li button").first.click()
    assert dialog.get_by_label("Your observation").input_value() == note
    assert dialog.get_by_label("Suggested improvement").input_value() == idea
    dialog.get_by_role("button", name="Close business details").click()
    print("Desktop passed: map, filters, review, message, clipboard exports and draft persistence")

    mobile = browser.new_page(viewport={"width": 390, "height": 844})
    mobile_errors = []
    mobile.on("pageerror", lambda error: mobile_errors.append(str(error)))
    mobile.goto(base, wait_until="networkidle", timeout=90000)
    for slug, name, _, _ in editions:
        if slug != "world":
            mobile.locator(".edition-trigger").click()
            mobile.locator(".edition-option").filter(has_text=name).click()
        mobile.wait_for_selector(f"html[data-edition={slug}]")
        assert mobile.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    mobile.locator(".edition-trigger").click()
    mobile.locator(".edition-option").filter(has_text="Normal").click()
    mobile.wait_for_selector("html[data-edition=world]")
    mobile.wait_for_timeout(1200)
    mobile.screenshot(path=str(out / "home-mobile.png"))
    mobile.goto(f"{base}/sign-in", wait_until="networkidle", timeout=90000)
    assert mobile.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    mobile.screenshot(path=str(out / "sign-in-mobile.png"), full_page=True)

    mobile.goto(f"{base}/map", wait_until="networkidle", timeout=90000)
    mobile.locator(".leaflet-container").wait_for(state="attached", timeout=30000)
    assert mobile.locator("ul").is_visible()
    assert not mobile.locator(".leaflet-container").is_visible()
    mobile.get_by_role("button", name="Map", exact=True).click()
    assert mobile.locator(".leaflet-container").is_visible()
    mobile.wait_for_timeout(1500)
    mobile.screenshot(path=str(out / "map-mobile.png"), full_page=True)
    mobile.get_by_role("button", name="List", exact=True).click()
    assert mobile.locator("ul").is_visible()
    assert mobile.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    print("Mobile passed: all editions, auth, list/map toggle and no horizontal overflow")

    reduced = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    reduced.goto(base, wait_until="networkidle", timeout=90000)
    assert not reduced.locator(".scene-control").is_visible()
    assert reduced.locator("h1").is_visible()
    reduced.close()
    print("Accessibility passed: reduced-motion playback fallback and visible content")

    assert not errors, errors
    assert not mobile_errors, mobile_errors
    print(f"Browser errors: none. Screenshots: {out}")
    browser.close()
