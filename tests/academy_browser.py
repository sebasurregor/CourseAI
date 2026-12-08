"""Pruebas de integración con Chromium y Playwright ya disponibles en el entorno."""
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


@contextmanager
def local_server():
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(ROOT))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/"
        finally:
            server.shutdown()


def verify_runtime(page):
    def run(source, stdin=""):
        return page.evaluate("([s,i]) => pythonRuntime.run(s,i,()=>{})", [source, stdin])

    assert run("print(input().upper())", "Luz") == {"output": "LUZ\n", "stderr": ""}
    assert run('import sys; print("aviso",file=sys.stderr)') == {"output": "", "stderr": "aviso\n"}
    assert "SyntaxError" in run("print(")["error"]
    assert "ZeroDivisionError" in run("print(1 / 0)")["error"]
    assert "Tiempo agotado" in run("while True: pass")["error"]
    assert "error" in run('print("X" * 19000)')
    for field in ("localStorage", "indexedDB", "fetch", "WebSocket"):
        assert "ImportError" in run("from js import " + field)["error"], field
    assert "error" in run('from urllib.request import urlopen\nurlopen("https://runtime.invalid/prueba")')
    result = page.evaluate("""() => pythonRuntime.run('while True: pass','',
        ()=>setTimeout(()=>pythonRuntime.stop(),50))""")
    assert "detenida" in result["error"]
    assert run("print(7)") == {"output": "7\n", "stderr": ""}


def verify_course(page):
    page.click("#nextButton")
    for _ in range(3):
        page.click('#learnStudio [data-key="next"]')
    page.get_by_text("Registrar lectura", exact=True).click()
    page.click('#learnStudio [data-key="next"]')
    page.check("#lesson-option-0")
    page.click('[data-key="grade"]')
    page.click('#learnStudio [data-key="next"]')
    page.fill("#prediction", "uno\ndos")
    page.click('[data-key="predict"]')
    expect(page.locator("#learnStudio .response")).to_contain_text("Predicción comprobada")
    page.click('#learnStudio [data-key="next"]')
    page.click('[data-key="challenge"]')
    page.click('[data-key="write"]')
    expect(page.locator(".ide-output")).to_be_empty()
    expect(page.locator(".ide-empty")).to_be_visible()
    page.fill("#editor", 'nombre = input()\nprint("Taller", nombre)')
    page.click("[data-test]")
    expect(page.locator(".ide-status")).to_have_text("3 de 3 casos superados.", timeout=45000)
    expect(page.locator(".ide-output")).to_contain_text("✓ Caso 3")
    page.click('#labStudio [data-key="back"]')
    page.click('#learnStudio [data-key="next"]')
    expect(page.locator(".proof-list")).not_to_contain_text("Pendiente")
    page.click('#mainNav [data-view="inicio"]')
    expect(page.locator('.language-progress [role=progressbar][aria-label$="Python"]')).to_have_attribute("aria-valuenow","1")
    # v4 guarda el ejercicio verificado y la lectura: la lección sigue completada al recargar.
    page.reload()
    expect(page.locator('.language-progress [role=progressbar][aria-label$="Python"]')).to_have_attribute("aria-valuenow","1")
    page.click('#mainNav [data-view="ejercicios"]')
    page.click('#labStudio [data-key="insignia"]')
    page.click('[data-key="write"]')
    expect(page.locator("#editor")).to_have_value('nombre = input()\nprint("Taller", nombre)')


def main():
    with local_server() as url, sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        errors, network = [], []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.context.on("request", lambda req: network.append(req.url))
        page.goto(url)
        # Un corte transitorio en la carga del binario se recupera en la misma ejecución.
        page.route("**/pyodide.asm.wasm", lambda r: r.abort("failed"), times=1)
        verify_runtime(page)
        page.reload()
        page.route("**/pyodide.asm.wasm", lambda r: r.abort("failed"))
        failure = page.evaluate("pythonRuntime.run('print(1)','',()=>{})")
        assert failure['phase']=='carga' and 'pyodide.asm.wasm' in failure['error']
        page.unroute("**/pyodide.asm.wasm")
        verify_course(page)
        assert not [r for r in network if r.startswith(("https:", "http:")) and not r.startswith(url)]
        page.goto((ROOT / "index.html").as_uri())
        page.click('#mainNav [data-view="ejercicios"]')
        page.click('#labStudio [data-key="insignia"]')
        page.click('[data-key="write"]')
        expect(page.locator("#labStudio .ide")).to_contain_text("HTTP local")
        assert page.locator("[data-run]").count() == 0
        assert not errors, errors
        browser.close()
    print("OK · ejecución, errores, límites, aislamiento, detención, recuperación, lección y modo archivo")


if __name__ == "__main__":
    main()
