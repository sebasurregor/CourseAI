
"""Recorre los cinco mapas y comprueba los orígenes de evidencia en Chrome."""
from argparse import ArgumentParser
from pathlib import Path
from statistics import median
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

from python_05c1_browser import capture
from worlds_browser import open_view, verify_map


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--url", required=True)
    parser.add_argument("--captures", type=Path)
    args = parser.parse_args()
    assert urlparse(args.url).hostname in ("127.0.0.1", "localhost")
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome")
        page = browser.new_page(viewport={"width": 1370, "height": 970})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(args.url)
        root = page.locator("#learnStudio")
        lab = page.locator("#labStudio")

        def select_language(name):
            open_view(page, "roadmap")
            root.locator(".lang-trigger").click()
            root.locator(f'[data-key="lang-{name}"]').click()
            verify_map(page)

        def run_project(name, exercise):
            select_language(name)
            root.locator('[data-key="project"]').click()
            lab.locator('[data-key="write"]').click()
            item = page.evaluate("id=>practiceCatalog.exercises.get(id)", exercise)
            lab.locator("#editor").fill(item["solution"])
            lab.locator("[data-test]").click()
            count = len(item["cases"])
            expect(lab.locator(".ide-status")).to_have_text(f"{count} de {count} casos superados.", timeout=60000)
            lab.locator('[data-key="back"]').click()
            expect(root.locator('[data-key="project"]')).to_be_focused()
            expect(root.locator('[data-key="project"]')).to_contain_text("Casos superados")
            return count

        executed = run_project("JavaScript", "js-proyecto-reto")
        capture(page, args.captures, "costa.png")
        root.locator('[data-key="js-proyecto"]').click()
        root.locator('[data-key="next"]').click()
        root.get_by_text("Probar el formulario").click()
        title = root.get_by_label("Título de la tarea")
        title.focus()
        title.press("Enter")
        expect(root.locator("#demo-task-status")).to_have_text("Escribe entre 1 y 20 caracteres.")
        title.fill("<em>Río</em>")
        title.press("Enter")
        expect(root.get_by_role("button",name="Cerrar <em>Río</em>")).to_be_visible()
        root.get_by_role("button",name="Cerrar <em>Río</em>").press("Enter")
        expect(root.locator("#demo-task-status")).to_have_text("Tarea cerrada.")
        capture(page, args.captures, "demo-costa.png")
        executed += run_project("SQL","sql-proyecto-reto")
        capture(page, args.captures, "archipielago.png")
        for language, topic, count in [("Go","go-proyecto",14),("Rust","rust-borrow",15)]:
            select_language(language)
            expect(root.locator(".trail-node")).to_have_count(count)
            root.locator(f'[data-key="{topic}"]').click()
            for _ in range(6):
                root.locator('[data-key="next"]').click()
            root.locator('[data-key="challenge"]').click()
            lab.locator('[data-key="write"]').click()
            expect(lab.locator("[data-test]")).to_have_count(0)
            expect(lab.locator(".ide-terminal")).to_contain_text("Práctica en tu equipo")
            local_item = page.evaluate("id=>practiceCatalog.exercises.get(id+'-reto')",topic)
            lab.locator("#editor").fill(local_item["solution"])
            lab.locator('[data-key="evaluate"]').click()
            lab.get_by_text("Comparar una salida obtenida en mi equipo").click()
            # Coteja el almacenamiento manual con datos de prueba. Aquí no se ejecuta un compilador.
            lab.locator("#observed").fill(local_item["cases"][0][1])
            lab.locator('[data-key="compare"]').click()
            expect(lab.locator("#case-progress")).to_contain_text("1 de 3")
            expect(lab.locator("[data-test]")).to_have_count(0)
        select_language("Rust")
        page.set_viewport_size({"width":390,"height":844})
        page.emulate_media(reduced_motion="reduce")
        expect(page.locator("html")).to_have_attribute("data-motion","gentle")
        root.locator('[data-key="rust-propiedad"]').press("Enter")
        root.locator('[data-key="next"]').click()
        root.locator('[data-key="switch"]').press("Enter")
        expect(root.locator('[data-key="switch"]')).to_be_focused()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        capture(page, args.captures, "rust-movil.png")
        page.reload()
        expect(page.locator("#nextTitle")).to_contain_text("Ownership")
        page.locator("#nextButton").click()
        expect(root.locator("progress")).to_have_attribute("value","2")
        page.emulate_media(reduced_motion="no-preference")
        frames = page.evaluate("""async () => {
          const deltas=[]; let previous;
          return new Promise(resolve=>requestAnimationFrame(function frame(now){
            if(previous!==undefined) deltas.push(now-previous);
            previous=now;
            if(deltas.length===24) return resolve(deltas);
            if(deltas.length===2) document.querySelector('#learnStudio [data-key=next]').click();
            requestAnimationFrame(frame);
          }));
        }""")
        assert not errors,errors
        print(f"Chrome {browser.version}: {executed} casos UI de proyecto, DOM declarativo, foco, reanudación y mapas.")
        print(f"24 intervalos rAF en una transición a 390px: mediana {median(frames):.1f} ms, máximo {max(frames):.1f} ms.")
        browser.close()


if __name__ == "__main__":
    main()
