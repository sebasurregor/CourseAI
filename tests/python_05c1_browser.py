"""Comprueba las lecciones 05C.1 en Chrome con un servidor y un perfil de prueba."""
from argparse import ArgumentParser
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from academy_browser import local_server


UNITS = {
    0: ["terminal-rutas", "git-historial"],
    2: ["cadenas", "tuplas", "diccionarios", "conjuntos", "pilas-colas", "busqueda", "ordenamiento"],
}


def capture(page, directory, name):
    if directory is not None:
        directory.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=directory / name, animations="disabled", full_page=True)


def verify_lessons(page, captures):
    page.locator('#mainNav [data-view="roadmap"]').click()
    root = page.locator("#learnStudio")
    for unit, ids in UNITS.items():
        root.locator("#map-unit").select_option(str(unit))
        expect(root.locator(".trail-node")).to_have_count(len(ids) + 1)
        expect(root.locator(".map-work")).to_contain_text(f"0 de {len(ids) + 1} lecciones completadas")
        if unit == 2:
            capture(page, captures, "rios-mapa.png")
        for lesson in ids:
            root.locator(f'[data-key="{lesson}"]').click()
            expect(root.locator("progress")).to_have_attribute("value", "1")
            root.get_by_text("Qué conviene saber antes", exact=True).click()
            expect(root.locator(".lesson-sheet details")).to_have_attribute("open", "")
            root.locator('[data-key="next"]').click()
            if lesson in ("cadenas", "diccionarios", "busqueda"):
                next_trace = root.locator('[data-key="trace-next"]')
                next_trace.focus()
                next_trace.press("Enter")
                expect(root.locator(".trace-count")).to_contain_text("Paso 2 de")
                expect(next_trace).to_be_focused()
            else:
                assert root.locator(".diagram svg").evaluate("""svg => [...svg.querySelectorAll('text')].every((label,i) => {
                    const box = label.getBBox();
                    const frame = svg.querySelectorAll('rect')[i].getBBox();
                    return box.x >= frame.x && box.x + box.width <= frame.x + frame.width;
                })"""), lesson
                root.locator('[data-key="switch"]').click()
                expect(root.locator('[data-key="switch"]')).to_have_text("Ver primer ejemplo")
            root.locator('[data-key="next"]').click()
            root.get_by_text("Ver salida explicada", exact=True).click()
            expect(root.locator(".lesson-sheet details")).to_have_attribute("open", "")
            root.locator('[data-key="next"]').click()
            expect(root.locator(".depth-sources li")).to_have_count(2)
            root.locator('[data-key="exit"]').click()
            expect(root.locator(f'[data-key="{lesson}"]')).to_be_focused()

    for unit in (3, 4, 5):
        root.locator("#map-unit").select_option(str(unit))
        expect(root.locator(".trail-node")).to_have_count(0)
        expect(root.locator(".map-work")).to_contain_text("Lecciones interactivas pendientes")


def verify_workshop(page, captures):
    page.locator('#mainNav [data-view="inicio"]').click()
    expect(page.locator("#nextButton")).to_contain_text("Continuar lección")
    expect(page.locator("#nextTitle")).to_contain_text("Ordenamiento")
    expect(page.locator("#focusPhase")).to_contain_text("Ríos y puentes")
    page.reload()
    page.locator("#nextButton").click()
    lesson = page.locator("#learnStudio")
    expect(lesson.locator("progress")).to_have_attribute("value", "4")
    lesson.get_by_text("Registrar lectura", exact=True).click()
    lesson.locator('[data-key="next"]').click()
    lesson.locator("#lesson-option-2").check()
    lesson.locator('[data-key="grade"]').click()
    expect(lesson.locator(".response")).to_contain_text("Comprensión comprobada")
    lesson.locator('[data-key="next"]').click()
    lesson.locator("#prediction").fill("té mar pez")
    lesson.locator('[data-key="predict"]').click()
    expect(lesson.locator(".response")).to_contain_text("Predicción comprobada")
    lesson.get_by_text("Ejercicios de este tema", exact=True).click()
    expect(lesson.locator('[data-key="practice-lista-de-alturas"]')).to_be_visible()
    expect(lesson.locator('[data-key="external-lc-022"]')).to_be_visible()
    lesson.locator('[data-key="all-external"]').click()
    lab = page.locator("#labStudio")
    expect(lab.locator(".problem-row")).to_have_count(1)
    expect(lab.locator('[data-key="lc-022"]')).to_be_visible()
    page.locator('#mainNav [data-view="inicio"]').click()
    page.locator("#nextButton").click()
    expect(lesson.locator("progress")).to_have_attribute("value", "6")
    lesson.locator('[data-key="next"]').click()
    lesson.locator('[data-key="challenge"]').click()
    lab.locator('[data-key="write"]').click()
    lab.locator("[data-test]").click()
    status = lab.locator(".ide-status")
    expect(status).to_have_text("0 de 4 casos superados.", timeout=45000)
    solution = page.evaluate("practiceCatalog.exercises.get('orden-de-reparacion').solution")
    lab.locator("#editor").fill(solution)
    lab.locator("[data-test]").click()
    expect(status).to_have_text("4 de 4 casos superados.", timeout=45000)
    capture(page, captures, "ordenamiento-taller.png")
    lab.locator('[data-key="back"]').click()
    lesson.locator('[data-key="next"]').click()
    expect(lesson.locator(".proof-list")).not_to_contain_text("Pendiente")
    page.reload()
    expect(page.locator('[aria-label="Lecciones completadas de Python"]')).to_have_attribute("aria-valuenow", "1")


def verify_mobile(browser, url, captures):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce", device_scale_factor=1)
    page.goto(url)
    page.get_by_role("button", name="Menú de navegación").click()
    page.locator('#mainNav [data-view="roadmap"]').click()
    root = page.locator("#learnStudio")
    root.locator("#map-unit").select_option("2")
    expect(root.locator(".trail-node")).to_have_count(8)
    root.locator('[data-key="busqueda"]').click()
    root.locator('[data-key="next"]').click()
    for _ in range(8):
        root.locator('[data-key="trace-next"]').click()
    expect(root.locator(".trace-count")).to_have_text("Paso 9 de 14")
    expect(root.locator(".trace-note")).to_contain_text("posiciones 3 y 4")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.locator(".reader-head").scroll_into_view_if_needed()
    capture(page, captures, "busqueda-movil.png")
    page.close()


def verify_references_in_pyodide(page):
    result = page.evaluate("""async ids => {
      const items = practiceCatalog.original.filter(p => ids.includes(p.topic));
      let cases = 0;
      for (const p of items) {
        for (const [input, expected] of p.cases) {
          const run = await pythonRuntime.run(p.solution, input, () => {});
          if (run.error || run.output.trimEnd() !== expected) throw Error(p.id + ': ' + JSON.stringify(run));
          cases++;
        }
      }
      return {workshops: items.length, cases};
    }""", [lesson for ids in UNITS.values() for lesson in ids])
    assert result["workshops"] == 18
    return result["cases"]


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--captures", type=Path, help="Carpeta de capturas opcionales")
    options = parser.parse_args()
    with local_server() as url, sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome")
        page = browser.new_page(viewport={"width": 1360, "height": 900}, reduced_motion="reduce")
        errors, requests = [], []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("request", lambda request: requests.append(request.url))
        page.goto(url)
        verify_lessons(page, options.captures)
        verify_workshop(page, options.captures)
        verify_mobile(browser, url, options.captures)
        cases = verify_references_in_pyodide(page)
        assert not errors, errors
        assert not [req for req in requests if req.startswith(("https://", "http://")) and not req.startswith(url)]
        print(f"OK · Chrome {browser.version} · nueve lecciones, progreso, filtros, móvil y {cases} casos de Pyodide")
        browser.close()


if __name__ == "__main__":
    main()
