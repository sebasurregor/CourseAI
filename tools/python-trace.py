"""Traza de ejecución de un ejemplo de lección (solo para generar y comprobar visualizaciones).

Lee de la entrada estándar un JSON {"code": "...", "stdin": "..."} con código propio del currículo
(nunca código del estudiante ni de terceros) y escribe un JSON con un paso por cada línea que está a
punto de ejecutarse: número de línea, variables visibles en ese marco, salida acumulada y pila de
llamadas. Lo usan tests/lessons-python.test.mjs para comprobar que los pasos de cada visualización
coinciden con la ejecución real y los autores para generar pasos nuevos.

Uso: python -I -X utf8 tools/python-trace.py < ejemplo.json
"""
import io
import json
import sys

MAX_STEPS = 80


def shown(scope):
    names = {}
    for name, value in scope.items():
        if name.startswith('__') or callable(value) or type(value).__name__ == 'module':
            continue
        names[name] = repr(value)
    return names


def main():
    sys.stdin.reconfigure(encoding='utf-8')
    sys.stdout.reconfigure(encoding='utf-8')
    request = json.load(sys.stdin)
    code = compile(request['code'], '<leccion>', 'exec')
    out = io.StringIO()
    steps = []
    pending = iter(str(request.get('stdin', '')).splitlines())

    def fake_input(prompt=''):
        out.write(str(prompt))
        return next(pending)

    def stack(frame):
        names = []
        while frame is not None and frame.f_code.co_filename == '<leccion>':
            names.append('programa' if frame.f_code.co_name == '<module>' else frame.f_code.co_name)
            frame = frame.f_back
        return list(reversed(names))

    def tracer(frame, event, arg):
        if frame.f_code.co_filename != '<leccion>':
            return None
        if event == 'line':
            if len(steps) >= MAX_STEPS:
                raise RuntimeError('La traza supera ' + str(MAX_STEPS) + ' pasos.')
            steps.append(step(frame.f_lineno, frame.f_locals, stack(frame)))
        elif event == 'return' and frame.f_code.co_name != '<module>':
            returned = step(frame.f_lineno, frame.f_locals, stack(frame))
            returned['returns'] = repr(arg)
            steps.append(returned)
        return tracer

    def step(line, scope, frames):
        lists = {name: [repr(item) for item in value] for name, value in scope.items()
                 if isinstance(value, list) and not name.startswith('__')}
        return {'line': line, 'vars': shown(scope), 'lists': lists, 'out': out.getvalue(), 'stack': frames}

    scope = {'__name__': '__leccion__', '__builtins__': __builtins__, 'input': fake_input}
    real = sys.stdout
    sys.stdout = out
    try:
        sys.settrace(tracer)
        exec(code, scope)
    finally:
        sys.settrace(None)
        sys.stdout = real
    steps.append(step(0, scope, []))
    json.dump({'python': sys.version.split()[0], 'steps': steps}, sys.stdout, ensure_ascii=False)


if __name__ == '__main__':
    main()
