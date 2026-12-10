"""Regresiones de geometría, navegación y preferencias en Chromium aislado."""
from academy_browser import local_server
from playwright.sync_api import sync_playwright, expect


def open_view(page, name):
    link = page.locator(f'#mainNav [data-view="{name}"]')
    if not link.is_visible():
        page.click(".mobile-toggle")
    link.click()


def verify_map(page):
    result = page.locator("station-trail").evaluate("""trail => {
      const path = trail.querySelector('path');
      const endpoints = path.getAttribute('d').split(/M|C/).slice(1).map(part => part.trim().split(/ +/).slice(-2).map(Number));
      const matrix = path.getScreenCTM();
      const frame = trail.closest('section').getBoundingClientRect();
      return [...trail.querySelectorAll('button')].every((button,i) => {
        const p = new DOMPoint(...endpoints[i]).matrixTransform(matrix);
        const mark = button.querySelector('b').getBoundingClientRect();
        const label = button.querySelector('span').getBoundingClientRect();
        return Math.hypot(mark.x+mark.width/2-p.x,mark.y+mark.height/2-p.y)<1
          && label.left >= frame.left+4 && label.right <= frame.right-4 && label.bottom <= frame.bottom-4;
      });
    }""")
    assert result
    buttons = page.locator("station-trail button")
    buttons.first.focus()
    for i in range(1, buttons.count()):
        page.keyboard.press("Tab")
        expect(buttons.nth(i)).to_be_focused()


def main():
    with local_server() as url, sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 1360, "height": 900})
        page.clock.install()
        page.goto(url)
        cta = page.locator("#nextButton").inner_text()
        page.clock.fast_forward(5600)
        expect(page.locator('.focus-art[src$="bosque.svg"]')).to_have_css("opacity","1")
        assert page.locator("#nextButton").inner_text() == cta
        assert not page.locator("#world-motion").count()
        open_view(page, "perfil")
        choice = lambda value: page.locator(f'#motionChoice input[value="{value}"]')
        choice("off").check()
        expect(page.locator("html")).to_have_attribute("data-motion", "off")
        page.reload()
        page.clock.fast_forward(12000)
        assert page.locator('.focus-art[src$="bosque.svg"]').count()==0
        open_view(page, "perfil")
        expect(choice("off")).to_be_checked()
        choice("auto").check()
        page.emulate_media(reduced_motion="reduce")
        expect(page.locator("#motionHint")).to_contain_text("reducir el movimiento")
        expect(page.locator("html")).to_have_attribute("data-motion", "gentle")
        choice("full").check()
        expect(page.locator("html")).to_have_attribute("data-motion", "full")
        choice("auto").check()
        expect(page.locator("html")).to_have_attribute("data-motion", "gentle")
        open_view(page, "roadmap")
        for width in (320,390,620,800,1024,1360):
            page.set_viewport_size({"width":width,"height":900})
            page.wait_for_timeout(160)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
            verify_map(page)
        for lang in ("Go","Rust"):
            page.click(".lang-trigger")
            page.click(f'[data-key="lang-{lang}"]')
            expect(page.locator(".world-caption")).to_contain_text("Ritmo flexible")
            expect(page.locator(".trail-node").first).to_be_visible()
            verify_map(page)
            page.click(f'[data-key="ref-{lang}"]')
            expect(page.locator("#libraryStudio")).to_contain_text(lang)
            open_view(page,"roadmap")
        browser.close()
    print("OK · rotación, persistencia visual, movimiento reducido, geometría en seis anchos y teclado")


if __name__ == "__main__":
    main()
