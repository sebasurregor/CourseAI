
const sqlAcademy = (() => {
  const {lesson, scenario, workshop} = typeof module !== 'undefined' && module.exports ? require('./academy-content.js') : academyContent;
  function fixture(names, loans) {
    return "CREATE TABLE socios(id INTEGER PRIMARY KEY,nombre TEXT NOT NULL UNIQUE);\n" +
      "CREATE TABLE prestamos(id INTEGER PRIMARY KEY,socio INTEGER NOT NULL REFERENCES socios(id), dias INTEGER CHECK(dias >= 0));\n" +
      names.map((name,i)=>"INSERT INTO socios VALUES ("+(i+1)+",'"+name+"');").join("\n")+'\n'+
      loans.map(([owner,days],i)=>'INSERT INTO prestamos VALUES ('+(i+1)+','+owner+','+days+');').join('\n');
  }
  const fixtures = [fixture(['Sol','Mar','Río'],[[1,2],[1,8],[2,null]]),
    fixture(['Luz','Nube'],[[2,0],[2,0]]), fixture([],[])];
  const labels = ['Base inicial','Ceros y empates','Base sin filas'];
  const starter = '-- Escribe la consulta debajo de esta línea.\n';
  const readings = {
    keys:['Database Design for Mere Mortals','Michael J. Hernandez','3.ª ed. (2013)','80c97aeeff5f',103,'«Terminology»'],
    nulls:['Database Design for Mere Mortals','Michael J. Hernandez','3.ª ed. (2013)','80c97aeeff5f',90,'«Null»'],
    groups:['SQL Cookbook','Anthony Molinaro y Robert de Graaf','2.ª ed. (2021)','d00f37196ebb',198,'«Counting Rows in a Table»'],
    joins:['MySQL Cookbook','Paul DuBois','3.ª ed. (2014)','6070a5dcf832',513,'«Finding Mismatches Between Tables»']
  };
  function topic(id, name, concept, doc, question, options, answer, guided, independent, flows, deductions, ref, reading) {
    const build = ([task, solution, expected],i) => workshop(id+(i?'-reto':'-guiado'),i?'Intermedio':'Inicial',
      name + (i?' · Reto':' · Práctica'),task,'SQLite. Cada ejecución empieza con los datos sintéticos del caso. Respeta los alias y el orden indicados.',
      i ? starter : starter+'-- Revisa socios(id,nombre) y prestamos(id,socio,dias).\n',
      solution,fixtures.map((setup,n)=>[setup,expected[n]]),deductions,concept);
    const passages = readings[ref];
    const references = passages ? [{
      title: passages[0], author: passages[1], edition: passages[2], id:'sha256:'+passages[3], page:passages[4],
      unit:'página', where:passages[5], focus:'Compara el tratamiento en la lectura con las filas obtenidas en SQLite.'
    }] : [];
    const out = guided[2];
    const scenarios = fixtures.slice(0,2).map((fixture,i)=>scenario(
      [labels[i],flows[0],flows[i+1]], deductions[i],
      fixture+'\n'+guided[1], out[i]
    ));
    scenarios.push(scenario([], 'El conjunto de entrada está vacío. Comprueba si la sentencia agrega filas o calcula una fila de resumen.',
      fixtures[2]+'\n'+guided[1],out[2]));
    return lesson('SQL',id,name,concept,'https://www.sqlite.org/'+doc,question,options,answer,scenarios,
      [build(guided,0),build(independent,1)],{publisher:'SQLite', references, reading, objective:independent[0], why:deductions[1]});
  }
  return [
    topic('sql-relaciones','Modelo relacional y claves','Una clave primaria identifica una fila. Una clave foránea apunta a otra tabla y ayuda a impedir que queden préstamos sin socio.',
      'foreignkeys.html','¿Qué debe referenciar prestamos.socio?',['socios.nombre','socios.id','prestamos.dias'],1,
      ['Muestra id y nombre de los socios ordenados por id.','SELECT id, nombre FROM socios ORDER BY id;', ['id | nombre\n1 | Sol\n2 | Mar\n3 | Río','id | nombre\n1 | Luz\n2 | Nube','id | nombre']],
      ['Muestra id y socio de los préstamos por id de préstamo.','SELECT id, socio FROM prestamos ORDER BY id;', ['id | socio\n1 | 1\n2 | 1\n3 | 2','id | socio\n1 | 2\n2 | 2','id | socio']],
      ['clave primaria','3 socios','2 socios'],['Cada nombre tiene un id en esta tabla.','Una clave foránea conserva el id de la fila referenciada.'],'keys'),
    topic('sql-null','NULL y lógica de tres valores','SQL distingue cero de desconocido. WHERE conserva únicamente filas con una condición verdadera. Usa IS NULL para encontrar un dato ausente.',
      'lang_expr.html','¿Qué predicado encuentra un dato desconocido?',['dias = 0','dias = NULL','dias IS NULL'],2,
      ['Muestra id de préstamos con dias desconocido, por id.','SELECT id FROM prestamos WHERE dias IS NULL ORDER BY id;', ['id\n3','id','id']],
      ['Muestra id y la duración en días, con -1 si se desconoce. Usa el alias duracion y ordena por id.','SELECT id, COALESCE(dias,-1) AS duracion FROM prestamos ORDER BY id;', ['id | duracion\n1 | 2\n2 | 8\n3 | -1','id | duracion\n1 | 0\n2 | 0','id | duracion']],
      ['IS NULL','1 fila','0 filas'],['Un préstamo carece de duración.','Los dos ceros siguen siendo datos conocidos.'],'nulls'),
    topic('sql-agregar','Agregados, GROUP BY y HAVING','WHERE filtra filas antes de agrupar. HAVING filtra el resultado de cada grupo. COUNT(campo) omite NULL, mientras COUNT(*) cuenta filas.',
      'lang_aggfunc.html','¿Qué cuenta COUNT(dias) cuando hay un NULL?',['Todas las filas','Las duraciones conocidas','Solo los ceros'],1,
      ['Cuenta las duraciones conocidas como conocidos.','SELECT COUNT(dias) AS conocidos FROM prestamos;', ['conocidos\n2','conocidos\n2','conocidos\n0']],
      ['Muestra socio y COUNT(*) con alias total para socios con dos o más préstamos, por socio.','SELECT socio, COUNT(*) AS total FROM prestamos GROUP BY socio HAVING COUNT(*) >= 2 ORDER BY socio;', ['socio | total\n1 | 2','socio | total\n2 | 2','socio | total']],
      ['COUNT(dias)','2 conocidos','2 conocidos'],['COUNT(dias) ignora la fila con NULL.','HAVING usa el tamaño del grupo después de contarlo.'],'groups'),
    topic('sql-join-ausencias','INNER, LEFT y filas ausentes','INNER JOIN conserva coincidencias. LEFT JOIN conserva además la fila izquierda sin pareja. Usa el id del lado derecho para distinguir ausencia de un dato NULL.',
      'lang_select.html','¿Qué tipo de unión conserva socios sin préstamos?',['LEFT JOIN desde socios','INNER JOIN','CROSS JOIN'],0,
      ['Cuenta coincidencias de préstamo con INNER JOIN. Usa alias total.','SELECT COUNT(*) AS total FROM socios s JOIN prestamos p ON p.socio=s.id;', ['total\n3','total\n2','total\n0']],
      ['Muestra nombre de cada socio sin préstamos, por id.','SELECT s.nombre FROM socios s LEFT JOIN prestamos p ON p.socio=s.id WHERE p.id IS NULL ORDER BY s.id;', ['nombre\nRío','nombre\nLuz','nombre']],
      ['INNER JOIN','3 préstamos','2 préstamos'],['Cada pareja válida aporta una fila.','Para conservar una fila sin pareja, empieza por LEFT JOIN.'],'keys'),
    topic('sql-subconsulta','Subconsultas y EXISTS','EXISTS responde si la consulta interna encuentra al menos una fila. La correlación usa el id del socio de la fila exterior.',
      'lang_expr.html','¿Qué efecto tienen dos coincidencias dentro de EXISTS?',['La fila exterior se duplica','Sigue siendo verdadero una sola vez','La condición se vuelve falsa'],1,
      ['Devuelve el mayor id de préstamo como ultimo mediante una subconsulta.','SELECT (SELECT MAX(id) FROM prestamos) AS ultimo;', ['ultimo\n3','ultimo\n2','ultimo\nNULL']],
      ['Muestra nombre de los socios que tienen préstamo, en orden de id.','SELECT s.nombre FROM socios s WHERE EXISTS (SELECT 1 FROM prestamos p WHERE p.socio=s.id) ORDER BY s.id;', ['nombre\nSol\nMar','nombre\nNube','nombre']],
      ['MAX(id)','3','2'],['Una subconsulta escalar entrega una celda.','EXISTS conserva una fila por socio aunque tenga dos préstamos.']),
    topic('sql-cte','CTE y pasos de una consulta','WITH asigna un nombre a un resultado intermedio. El SELECT final lo usa como fuente dentro de la misma sentencia.',
      'lang_with.html','¿Cuánto dura una CTE ordinaria?',['La conexión completa','Una sentencia','Después de reiniciar el servidor'],1,
      ['Define una CTE con duraciones conocidas y muestra id en orden.','WITH validos AS (SELECT * FROM prestamos WHERE dias IS NOT NULL) SELECT id FROM validos ORDER BY id;', ['id\n1\n2','id\n1\n2','id']],
      ['Con una CTE filtra duraciones conocidas, agrupa por socio y suma dias como dias_total. Ordena por socio.','WITH validos AS (SELECT * FROM prestamos WHERE dias IS NOT NULL) SELECT socio, SUM(dias) AS dias_total FROM validos GROUP BY socio ORDER BY socio;', ['socio | dias_total\n1 | 10','socio | dias_total\n2 | 0','socio | dias_total']],
      ['WITH validos','2 filas','2 ceros'],['La CTE excluye duraciones desconocidas.','El resultado con cero sigue siendo una suma válida.']),
    topic('sql-ventanas','Ventanas y posición por grupo','ROW_NUMBER asigna posiciones sin fusionar filas. PARTITION BY reinicia el conteo por grupo. Agrega un desempate para obtener un orden reproducible.',
      'windowfunctions.html','¿Qué conserva una ventana que GROUP BY puede fusionar?',['Cada fila original','El archivo de la base','Las tablas vacías'],0,
      ['Muestra id y ROW_NUMBER por id ascendente con alias posicion.','SELECT id, ROW_NUMBER() OVER (ORDER BY id) AS posicion FROM prestamos ORDER BY id;', ['id | posicion\n1 | 1\n2 | 2\n3 | 3','id | posicion\n1 | 1\n2 | 2','id | posicion']],
      ['Muestra id y posicion reiniciada por socio. Dentro de cada socio ordena por id descendente. Presenta la salida por id ascendente.','SELECT id, ROW_NUMBER() OVER (PARTITION BY socio ORDER BY id DESC) AS posicion FROM prestamos ORDER BY id;', ['id | posicion\n1 | 2\n2 | 1\n3 | 1','id | posicion\n1 | 2\n2 | 1','id | posicion']],
      ['ROW_NUMBER','3 posiciones','2 posiciones'],['Se asigna una posición para cada id.','El orden de salida y el orden dentro de la ventana tienen propósitos distintos.']),
    topic('sql-escrituras','INSERT, UPDATE y DELETE','Escribe sobre una copia efímera y comprueba los resultados con SELECT. Un WHERE acota el cambio al registro deseado.',
      'lang_update.html','¿Qué efecto tiene UPDATE sin WHERE?',['Solo actualiza la primera fila','Intenta actualizar todas las filas','No cambia filas'],1,
      ['Agrega el socio id 9 con nombre Alba y muestra socios como total.','INSERT INTO socios VALUES (9,\'Alba\'); SELECT COUNT(*) AS total FROM socios;', ['total\n4','total\n3','total\n1']],
      ['Suma una unidad a días conocidos. Borra únicamente los préstamos con duración desconocida y muestra id y dias por id.','UPDATE prestamos SET dias=dias+1 WHERE dias IS NOT NULL; DELETE FROM prestamos WHERE dias IS NULL; SELECT id,dias FROM prestamos ORDER BY id;', ['id | dias\n1 | 3\n2 | 9','id | dias\n1 | 1\n2 | 1','id | dias']],
      ['INSERT','4 socios','3 socios'],['La alta crea una fila completa.','Distingue el predicado de actualización del predicado de eliminación.']),
    topic('sql-integridad','Restricciones e integridad','PRIMARY KEY, UNIQUE, NOT NULL, CHECK y REFERENCES fijan invariantes en la base. En este entorno las claves foráneas están activas.',
      'lang_createtable.html','¿Cuál protege contra un préstamo con un socio inexistente?',['CHECK(dias >= 0)','REFERENCES socios(id)','ORDER BY'],1,
      ['Crea una tabla de reserva con id entero como clave y cupo no negativo. Inserta (1,0) y muestra cupo.','CREATE TABLE reserva(id INTEGER PRIMARY KEY,cupo INTEGER NOT NULL CHECK(cupo>=0)); INSERT INTO reserva VALUES (1,0); SELECT cupo FROM reserva;', ['cupo\n0','cupo\n0','cupo\n0']],
      ['Intenta dar de alta un socio con id 1 y nombre Invitado usando ON CONFLICT(id) DO NOTHING. Muestra id y nombre por id.','INSERT INTO socios VALUES (1,\'Invitado\') ON CONFLICT(id) DO NOTHING; SELECT id,nombre FROM socios ORDER BY id;', ['id | nombre\n1 | Sol\n2 | Mar\n3 | Río','id | nombre\n1 | Luz\n2 | Nube','id | nombre\n1 | Invitado']],
      ['CHECK','0 permitido','0 permitido'],['La condición admite el límite cero.','Solo se omite el conflicto especificado. En PostgreSQL también existe ON CONFLICT.'],'keys',
      'Cambia 0 por -1 en el ejemplo para observar el error real. SQLite usa afinidad de tipos, mientras PostgreSQL exige el tipo de la columna.'),
    topic('sql-normalizar','Normalización y dependencias','Si un nombre depende de socio.id, guárdalo en socios. Un JOIN lo recupera para cada préstamo y permite corregir el nombre en un solo lugar.',
      'foreignkeys.html','¿Qué previene separar socios de préstamos?',['Duplicar el nombre al corregirlo','La existencia de claves','La necesidad de consultas'],0,
      ['Muestra id del préstamo como prestamo y nombre del socio, por id del préstamo.','SELECT p.id AS prestamo,s.nombre FROM prestamos p JOIN socios s ON p.socio=s.id ORDER BY p.id;', ['prestamo | nombre\n1 | Sol\n2 | Sol\n3 | Mar','prestamo | nombre\n1 | Nube\n2 | Nube','prestamo | nombre']],
      ['Renombra a Renovado el socio id 2 y muestra nombre para cada préstamo asociado a ese socio, ordenando por id de préstamo.','UPDATE socios SET nombre=\'Renovado\' WHERE id=2; SELECT s.nombre FROM socios s JOIN prestamos p ON p.socio=s.id WHERE s.id=2 ORDER BY p.id;', ['nombre\nRenovado','nombre\nRenovado\nRenovado','nombre']],
      ['JOIN por id','3 relaciones','2 relaciones'],['El nombre es una propiedad del socio.','Una sola modificación se refleja en ambos préstamos cuando comparten socio.'],'keys'),
    topic('sql-transacciones','Transacciones y reversión','BEGIN inicia una unidad de trabajo. COMMIT conserva sus efectos y ROLLBACK revierte los cambios de esa transacción.',
      'lang_transaction.html','¿Qué comando revierte un lote abierto?',['COMMIT','ROLLBACK','SELECT'],1,
      ['Agrega socio id 9 dentro de una transacción y revierte. Cuenta socios como total.','BEGIN; INSERT INTO socios VALUES (9,\'Alba\'); ROLLBACK; SELECT COUNT(*) AS total FROM socios;', ['total\n3','total\n2','total\n0']],
      ['Confirma el alta del socio Alba con id 9. En otra transacción cambia su nombre a Dana y revierte. Muestra el nombre del id 9.','BEGIN; INSERT INTO socios VALUES (9,\'Alba\'); COMMIT; BEGIN; UPDATE socios SET nombre=\'Dana\' WHERE id=9; ROLLBACK; SELECT nombre FROM socios WHERE id=9;', ['nombre\nAlba','nombre\nAlba','nombre\nAlba']],
      ['ROLLBACK','3 socios','2 socios'],['La primera transacción deja la cantidad intacta.','La reversión posterior preserva el alta confirmada.']),
    topic('sql-indices','Índices y planes de consulta','Un índice puede reducir el recorrido para búsquedas y agregaciones por clave. Tiene coste de escritura. Compara el plan con EXPLAIN QUERY PLAN en SQLite y EXPLAIN en PostgreSQL.',
      'eqp.html','¿Qué permite saber si el motor eligió el índice?',['El nombre de la tabla','El plan de consulta','La cantidad de letras del SQL'],1,
      ['Crea idx_socio en prestamos(socio). Devuelve su nombre como name desde sqlite_schema.','CREATE INDEX idx_socio ON prestamos(socio); SELECT name FROM sqlite_schema WHERE type=\'index\' AND name=\'idx_socio\';', ['name\nidx_socio','name\nidx_socio','name\nidx_socio']],
      ['Crea idx_socio. Muestra total de préstamos del socio 2 en una columna total.','CREATE INDEX idx_socio ON prestamos(socio); SELECT COUNT(*) AS total FROM prestamos INDEXED BY idx_socio WHERE socio=2;', ['total\n1','total\n2','total\n0']],
      ['CREATE INDEX','idx_socio','idx_socio'],['La existencia del índice se comprueba en el catálogo.','Observa el plan sin forzarlo para estudiar la elección del optimizador.'],null,
      'Prueba EXPLAIN QUERY PLAN SELECT id FROM prestamos WHERE socio=2 antes y después del índice. INDEXED BY es específico de SQLite.'),
    topic('sql-parametros','Parámetros y entradas como datos','Mantén fija la consulta y enlaza los parámetros en el controlador. SQLite admite marcadores como ?. PostgreSQL usa marcadores como $1. El Laboratorio ejecuta SQL textual, así que el ejercicio verifica el criterio con datos de una tabla.',
      'c3ref/bind_blob.html','¿Dónde queda el dato introducido por una persona?',['Concatenado al SQL','En un parámetro enlazado por el controlador','En el nombre de la tabla'],1,
      ['Compara nombre con el valor de una fila de entrada de ejemplo. Muestra id en orden.','WITH entrada(nombre) AS (VALUES (\'Sol\')) SELECT s.id FROM socios s JOIN entrada e ON s.nombre=e.nombre ORDER BY s.id;', ['id\n1','id','id']],
      ['Busca por nombre Luz mediante un valor separado en CTE. Muestra nombre e id, en ese orden.','WITH entrada(valor) AS (VALUES (\'Luz\')) SELECT s.nombre,s.id FROM socios s JOIN entrada e ON s.nombre=e.valor ORDER BY s.id;', ['nombre | id','nombre | id\nLuz | 1','nombre | id']],
      ['valor de entrada','una coincidencia','sin filas'],['La expresión de búsqueda recibe un valor separado.','El enlace de parámetros se practica en un controlador real.'],null,
      'En un script Node con node:sqlite usa db.prepare("SELECT id FROM socios WHERE nombre=?").all(nombre). La CTE es una analogía educativa, no un enlace del controlador.'),
    topic('sql-proyecto','Proyecto · Control de préstamos','El informe integra socios, préstamos, ausencias y comprobaciones de integridad. COUNT(p.id) conserva cero para un socio sin pareja y COALESCE permite representar una suma vacía.',
      'lang_select.html','¿Qué agregado produce cero préstamos en un LEFT JOIN sin pareja?',['COUNT(*)','COUNT(p.id)','MIN(p.id)'],1,
      ['Detecta referencias huérfanas. Devuelve su cantidad como huerfanos.','SELECT COUNT(*) AS huerfanos FROM prestamos p LEFT JOIN socios s ON p.socio=s.id WHERE s.id IS NULL;', ['huerfanos\n0','huerfanos\n0','huerfanos\n0']],
      ['Presenta nombre, cantidad de préstamos como total y suma de días conocidos como dias, con cero cuando falten. Incluye todos los socios, por id.','SELECT s.nombre,COUNT(p.id) AS total,COALESCE(SUM(p.dias),0) AS dias FROM socios s LEFT JOIN prestamos p ON p.socio=s.id GROUP BY s.id,s.nombre ORDER BY s.id;', ['nombre | total | dias\nSol | 2 | 10\nMar | 1 | 0\nRío | 0 | 0','nombre | total | dias\nLuz | 0 | 0\nNube | 2 | 0','nombre | total | dias']],
      ['auditar relaciones','0 huérfanos','0 huérfanos'],['La auditoría comprueba referencias definidas en el modelo.','Contar el id derecho distingue una fila de relleno de un préstamo.'],'keys')
  ];
})();
if (typeof module !== 'undefined' && module.exports) module.exports = sqlAcademy;
