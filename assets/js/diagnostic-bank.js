const diagnosticBank = [
    {id:'lectura', topic:'variables', type:'Interpretación de código', title:'¿Qué mostrará la última línea?',
      code:'cajas = 3\nreserva = cajas\ncajas = 8\nprint(reserva)', options:['3','8','11'], answer:0, why:'reserva recibió el valor 3 antes de que cajas se reasignara.'},
    {id:'repartir', topic:'operadores', type:'Razonamiento', title:'Hay 23 piezas y caben 4 por bandeja. ¿Cuántas bandejas completas y piezas sueltas hay?',
      options:['6 completas y 1 suelta','5 completas y 3 sueltas','4 completas y 5 sueltas'],answer:1,why:'Cinco bandejas contienen 20 piezas. Las tres restantes no llenan otra.'},
    {id:'limite', topic:'condicionales', type:'Comprensión conceptual', title:'Un aviso se activa desde 30 grados, incluido 30. ¿Qué par de enteros prueba el cambio de rama más cercano al límite?',
      options:['10 y 20','30 y 31','29 y 30'],answer:2,why:'29 debe quedar fuera y 30 debe entrar. Así detectas si se usó > en lugar de >=.'}
  ];
if (typeof module !== 'undefined' && module.exports) module.exports = diagnosticBank;
