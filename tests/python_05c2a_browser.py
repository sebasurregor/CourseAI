"""Cañón en Chrome con Pyodide local, almacenamiento y archivos desechables."""
from argparse import ArgumentParser
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from academy_browser import local_server
from python_05c1_browser import capture


def verify_cases(page, phase=3):
    return page.evaluate("""async phase => {
      const ids = academy.units.find(u => u.phase === phase).topics;
      const run = (code, input = '') => pythonRuntime.run(code, input, () => {});
      async function check(code, input, expected, label) {
        const result = await run(code, input);
        if (result.error || result.output.trimEnd() !== expected) throw Error(label + JSON.stringify(result));
      }
      await check('from pathlib import Path\\nprint(Path("aislado.txt").write_text("a"))', '', '1', 'escritura');
      await check('from pathlib import Path\\nprint(Path("aislado.txt").exists())', '', 'False', 'aislamiento');
      let count = 0;
      for (const id of ids) {
        const topic = curriculum.topics.find(t => t.id === id);
        await check(topic.code, '', topic.output, id);
        await check(topic.practiceCode, '', topic.expected, id);
        for (const p of practiceCatalog.original.filter(p => p.topic === id)) {
          let incomplete = false;
          for (const [input, expected] of p.cases) {
            await check(practiceCatalog.consoleProgram(p, p.solution), input, expected, p.id);
            if (!incomplete) {
              const initial = await run(practiceCatalog.starterFor(p, 'python'), input);
              incomplete = Boolean(initial.error || initial.output.trimEnd() !== expected);
            }
            count++;
          }
          if (!incomplete) throw Error('El código inicial ya resuelve ' + p.id);
        }
      }
      return count;
    }""", phase)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--captures", type=Path)
    args = parser.parse_args()
    with local_server() as url, sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome")
        page = browser.new_page(viewport={"width": 1360, "height": 900}, reduced_motion="reduce")
        errors, remote = [], []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("request", lambda req: remote.append(req.url) if req.url.startswith(("http:", "https:"))
                and not req.url.startswith(url) else None)
        page.goto(url)
        page.locator('#mainNav [data-view="roadmap"]').click()
        root = page.locator("#learnStudio")
        root.locator("#map-unit").select_option("3")
        expect(root.locator(".trail-node")).to_have_count(5)
        capture(page, args.captures, "canon-mapa.png")
        node = root.locator('[data-key="json-csv"]')
        node.focus()
        node.press("Enter")
        root.locator('[data-key="next"]').click()
        root.locator('[data-key="switch"]').click()
        page.set_viewport_size({"width": 390, "height": 844})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        capture(page, args.captures, "json-csv-movil.png")
        page.set_viewport_size({"width": 1360, "height": 900})
        page.reload()
        page.locator("#nextButton").click()
        expect(root.locator("progress")).to_have_attribute("value", "2")
        for _ in range(5):
            root.locator('[data-key="next"]').click()
        root.locator('[data-key="challenge"]').click()
        lab = page.locator("#labStudio")
        lab.locator('[data-key="write"]').click()
        solution = page.evaluate("practiceCatalog.exercises.get('gastos-csv').solution")
        lab.locator("#editor").fill(solution)
        lab.locator("[data-test]").click()
        expect(lab.locator(".ide-status")).to_have_text("4 de 4 casos superados.", timeout=45000)
        capture(page, args.captures, "gastos-csv-taller.png")
        cases = verify_cases(page)
        assert cases == 37, cases
        assert not errors and not remote, (errors, remote)
        print(f"Chrome {browser.version} · {cases} casos · 10 ejemplos y predicciones · archivos aislados")
        browser.close()


if __name__ == "__main__":
    main()
