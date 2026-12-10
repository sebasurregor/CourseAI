"""Cima en Pyodide, sin API, .env ni colección personal."""
from argparse import ArgumentParser
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from academy_browser import local_server
from python_05c1_browser import capture
from python_05c2a_browser import verify_cases


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--captures", type=Path)
    args = parser.parse_args()
    with local_server() as url, sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome")
        page = browser.new_page(viewport={"width": 1360, "height": 900}, reduced_motion="reduce")
        page.goto(url)
        root, lab = page.locator("#learnStudio"), page.locator("#labStudio")

        def open_map():
            page.locator('#mainNav [data-view="roadmap"]').click()
            root.locator("#map-unit").select_option("5")

        def project():
            open_map()
            root.locator('[data-key="project"]').click()

        def editor(key):
            root.locator(f'[data-key="{key}"]').click()
            lab.locator('[data-key="write"]').click()

        def verify_editor(exercise, source=None):
            item = page.evaluate("id => practiceCatalog.exercises.get(id)", exercise)
            lab.locator("#editor").fill(source or item["solution"])
            lab.locator("[data-test]").click()
            n = len(item["cases"])
            if source is None:
                expect(lab.locator(".ide-status")).to_have_text(f"{n} de {n} casos superados.", timeout=60000)
            return item

        open_map()
        expect(root.locator(".trail-node")).to_have_count(6)
        capture(page, args.captures, "cima-mapa.png")
        node = root.locator('[data-key="pruebas-integradas"]')
        node.focus()
        node.press("Enter")
        root.locator('[data-key="next"]').click()
        root.locator('[data-key="switch"]').click()
        page.set_viewport_size({"width": 390, "height": 844})
        root.get_by_text("Ejecutar este escenario").click()
        expect(root.locator("output")).to_have_text("Salida observada: 0", timeout=45000)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        capture(page, args.captures, "integracion-movil.png")
        page.reload()
        page.locator("#nextButton").click()
        expect(root.locator("progress")).to_have_attribute("value", "2")
        page.set_viewport_size({"width": 1360, "height": 900})
        project()
        milestones = page.evaluate("academy.units.find(u=>u.phase===7).topics.map(id=>curriculum.topics.find(t=>t.id===id))")
        for lesson in milestones:
            editor("milestone-" + lesson["id"])
            verify_editor(lesson["challenge"])
            lab.locator('[data-key="back"]').click()
            expect(root.locator(f'[data-key="milestone-{lesson["id"]}"]')).to_be_focused()
        expect(root.get_by_text("6 de 6 retos", exact=False)).to_be_visible()
        expect(root.locator('[data-key="record"]')).to_have_count(0)
        editor("capstone")
        reference = page.evaluate("practiceCatalog.exercises.get('gestor-cima').solution")
        broken = reference.replace('ruta.write_text(json.dumps(tareas, ensure_ascii=False), encoding="utf-8")', 'pass')
        assert broken != reference
        verify_editor("gestor-cima", broken)
        expect(lab.locator(".ide-status")).to_contain_text("Error de ejecución", timeout=60000)
        verify_editor("gestor-cima")
        capture(page, args.captures, "gestor-aceptacion.png")
        lab.locator("[data-stdin]").click()
        lab.locator("#stdin").fill("3\nALTA Leer\nCIERRA Leer\nLISTA")
        lab.locator("[data-run]").click()
        expect(lab.locator(".ide-status")).to_have_text("Ejecución finalizada.", timeout=45000)
        expect(lab.locator(".ide-output")).to_contain_text("creada\ncerrada\nx Leer")
        project()
        root.locator('[data-key="record"]').click()
        page.reload()
        project()
        expect(root.get_by_text("El borrador actual superó", exact=False)).to_be_visible()
        capture(page, args.captures, "proyecto-cima.png")
        editor("capstone")
        expect(lab.locator("#editor")).to_have_value(reference)
        lab.locator("#editor").fill(broken)
        project()
        expect(root.locator('[data-key="record"]')).to_have_count(0)
        assert verify_cases(page, 7) == 50
        print(f"Chrome {browser.version}: 50 casos, consola virtual, seis hitos, recuperación y borrador modificado")
        browser.close()


if __name__ == "__main__":
    main()
