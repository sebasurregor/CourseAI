"""Ciudad en Chrome. --library-url prueba también la Biblioteca del servidor local."""
from argparse import ArgumentParser
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import expect, sync_playwright
from academy_browser import local_server
from python_05c1_browser import capture
from python_05c2a_browser import verify_cases


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--captures", type=Path)
    parser.add_argument("--library-url")
    args = parser.parse_args()
    with local_server() as url, sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome")
        page = browser.new_page(viewport={"width": 1360, "height": 900}, reduced_motion="reduce")
        page.goto(url)
        page.locator('#mainNav [data-view="roadmap"]').click()
        root = page.locator("#learnStudio")
        root.locator("#map-unit").select_option("4")
        expect(root.locator(".trail-node")).to_have_count(6)
        capture(page, args.captures, "ciudad-mapa.png")
        root.locator('[data-key="project"]').click()
        expect(root.get_by_text("0 de 6 retos", exact=False)).to_be_visible()
        expect(root.locator('[data-key="record"]')).to_have_count(0)
        capture(page, args.captures, "biblioteca-hitos.png")
        root.locator('[data-key="milestone-clase-instancia"]').click()
        lab = page.locator("#labStudio")
        lab.locator('[data-key="write"]').click()
        lab.locator("#editor").fill(page.evaluate("practiceCatalog.exercises.get('fichas-ciudad').solution"))
        lab.locator("[data-test]").click()
        expect(lab.locator(".ide-status")).to_have_text("4 de 4 casos superados.", timeout=45000)
        page.reload()
        page.locator('#mainNav [data-view="roadmap"]').click()
        root.locator("#map-unit").select_option("4")
        root.locator('[data-key="project"]').click()
        expect(root.get_by_text("1 de 6 retos", exact=False)).to_be_visible()
        root.locator('[data-key="back"]').click()
        root.locator('[data-key="propiedad-validada"]').click()
        root.locator('[data-key="next"]').click()
        root.locator('[data-key="switch"]').click()
        page.set_viewport_size({"width": 390, "height": 844})
        root.get_by_text("Ejecutar este escenario").click()
        expect(root.locator("output")).to_have_text("Salida observada: 2", timeout=45000)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        capture(page, args.captures, "estado-movil.png")
        page.reload()
        page.locator("#nextButton").click()
        expect(root.locator("progress")).to_have_attribute("value", "2")
        count = verify_cases(page, 4)
        assert count == 48, count
        if args.library_url:
            assert urlparse(args.library_url).hostname in ("localhost", "127.0.0.1")
            page.set_viewport_size({"width": 1360, "height": 900})
            page.goto(args.library_url)
            page.locator('#mainNav [data-view="recursos"]').click()
            page.locator("#myCollection summary").first.click()
            page.locator("#collectionQuery").fill("composition")
            page.locator("#collectionQuery").press("Enter")
            expect(page.locator(".collection-search .depth-hits li").first).to_be_visible()
            page.locator('#mainNav [data-view="roadmap"]').click()
            root.locator("#map-unit").select_option("4")
            root.locator('[data-key="componer-catalogo"]').click()
            for _ in range(3):
                root.locator('[data-key="next"]').click()
            root.get_by_text("Buscar más en tus libros").click()
            expect(root.locator(".depth-hits li").first).to_be_visible()
        print(f"Chrome {browser.version}: {count} casos, 12 ejemplos y predicciones, proyecto, móvil y reanudación.")
        browser.close()


if __name__ == "__main__":
    main()
