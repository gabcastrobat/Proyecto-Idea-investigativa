/**
 * Banco de preguntas tipo Saber 11 — Ciencias Naturales.
 *
 * Preguntas originales escritas al estilo de la prueba: un contexto corto, un
 * enunciado y cuatro opciones (A–D) con una sola correcta. Cada una está
 * etiquetada con la competencia y el componente que evalúa el ICFES:
 *
 *  Competencias: uso comprensivo del conocimiento científico · explicación de
 *  fenómenos · indagación.
 *  Componentes: biológico · químico · físico · ciencia, tecnología y sociedad (CTS).
 *
 * ¡Este archivo contiene las respuestas! Solo se importa desde el servidor.
 */

export type Competency = "uso" | "explicacion" | "indagacion";
export type Component = "biologico" | "quimico" | "fisico" | "cts";

export const COMPETENCIES: Record<Competency, { label: string; short: string }> = {
  uso: { label: "Uso comprensivo del conocimiento científico", short: "Uso del conocimiento" },
  explicacion: { label: "Explicación de fenómenos", short: "Explicación" },
  indagacion: { label: "Indagación", short: "Indagación" },
};

export const COMPONENTS: Record<Component, string> = {
  biologico: "Biológico",
  quimico: "Químico",
  fisico: "Físico",
  cts: "Ciencia, tecnología y sociedad",
};

export interface Question {
  id: string;
  competency: Competency;
  component: Component;
  /** 1 = básico, 2 = medio, 3 = avanzado. */
  difficulty: 1 | 2 | 3;
  context?: string;
  stem: string;
  options: [string, string, string, string];
  answer: 0 | 1 | 2 | 3;
  explanation: string;
}

export const QUESTIONS: Question[] = [
  // ───────────── Biológico ─────────────
  {
    id: "bio-01", competency: "uso", component: "biologico", difficulty: 1,
    context: "En una cadena alimenticia de un páramo nariñense, el frailejón es consumido por un insecto, el insecto por una rana y la rana por una culebra.",
    stem: "Si una plaga elimina gran parte de los frailejones, lo más probable es que a corto plazo",
    options: [
      "aumente la población de insectos porque tendrán menos competencia.",
      "disminuya la población de insectos y luego la de ranas.",
      "aumente la población de culebras porque habrá más ranas.",
      "no cambie ninguna población porque la culebra está lejos del frailejón.",
    ],
    answer: 1,
    explanation: "El frailejón es el productor. Si disminuye, los consumidores primarios (insectos) tienen menos alimento y bajan; eso, a su vez, afecta a las ranas que dependen de ellos.",
  },
  {
    id: "bio-02", competency: "explicacion", component: "biologico", difficulty: 2,
    context: "Una célula vegetal se coloca en agua con mucha sal. Después de un tiempo, su membrana se separa de la pared celular y la vacuola se reduce.",
    stem: "Este fenómeno ocurre porque",
    options: [
      "la sal entra a la célula y destruye la vacuola.",
      "el agua sale de la célula hacia el medio más concentrado por ósmosis.",
      "la pared celular absorbe el agua de la vacuola.",
      "la célula expulsa sal por transporte activo y pierde volumen.",
    ],
    answer: 1,
    explanation: "En la ósmosis el agua se mueve del medio con menos solutos al de más solutos. El agua salada es hipertónica, así que el agua sale de la célula (plasmólisis).",
  },
  {
    id: "bio-03", competency: "indagacion", component: "biologico", difficulty: 2,
    context: "Un estudiante quiere saber si la luz afecta el crecimiento de plantas de fríjol. Siembra 10 plantas: 5 junto a una ventana y 5 dentro de un armario. A las de la ventana las riega con agua de lluvia y a las del armario con agua del grifo.",
    stem: "El principal problema de este diseño experimental es que",
    options: [
      "usa muy pocas plantas para cada grupo.",
      "cambia dos variables a la vez, la luz y el tipo de agua.",
      "no mide la altura de las plantas al inicio.",
      "las plantas de fríjol no necesitan luz para crecer.",
    ],
    answer: 1,
    explanation: "Para atribuir el efecto a la luz, todo lo demás debe ser igual. Al cambiar también el tipo de agua, no se sabe cuál variable causó la diferencia.",
  },
  {
    id: "bio-04", competency: "uso", component: "biologico", difficulty: 1,
    stem: "¿Cuál de los siguientes organelos es el responsable de producir la mayor parte de la energía (ATP) en una célula animal?",
    options: ["El núcleo.", "El ribosoma.", "La mitocondria.", "El cloroplasto."],
    answer: 2,
    explanation: "La mitocondria realiza la respiración celular y produce la mayor parte del ATP. Los cloroplastos solo están en células vegetales y algas.",
  },
  {
    id: "bio-05", competency: "explicacion", component: "biologico", difficulty: 2,
    context: "En una población de polillas de un bosque, la mayoría era de color claro. Tras años de contaminación, los troncos se oscurecieron y aumentó la proporción de polillas oscuras.",
    stem: "La explicación más adecuada para este cambio es que",
    options: [
      "las polillas claras se oscurecieron al posarse en troncos oscuros.",
      "la contaminación provocó que todas las polillas mutaran a color oscuro.",
      "las polillas oscuras eran menos visibles para los depredadores y dejaron más descendencia.",
      "las polillas decidieron cambiar de color para camuflarse.",
    ],
    answer: 2,
    explanation: "Es selección natural: la variación ya existía y el ambiente favoreció a las oscuras, que sobrevivieron y se reprodujeron más.",
  },
  {
    id: "bio-06", competency: "uso", component: "biologico", difficulty: 2,
    context: "En los cobayos (cuyes), el pelo negro (N) es dominante sobre el pelo blanco (n). Se cruzan dos cuyes heterocigotos (Nn × Nn).",
    stem: "¿Qué proporción de la descendencia se espera con pelo blanco?",
    options: ["0 %", "25 %", "50 %", "75 %"],
    answer: 1,
    explanation: "El cuadro de Punnett da NN, Nn, Nn y nn. Solo nn (1 de 4, el 25 %) muestra el carácter recesivo blanco.",
  },
  {
    id: "bio-07", competency: "indagacion", component: "biologico", difficulty: 3,
    context: "Se midió el oxígeno liberado por una planta acuática a distintas distancias de una lámpara: a 10 cm, 42 burbujas/min; a 20 cm, 25; a 30 cm, 12; a 40 cm, 5.",
    stem: "¿Cuál conclusión se apoya en estos datos?",
    options: [
      "La fotosíntesis aumenta cuando la luz que recibe la planta es mayor.",
      "La planta respira más cuando está lejos de la lámpara.",
      "La temperatura del agua es la que controla la fotosíntesis.",
      "La planta deja de hacer fotosíntesis a más de 30 cm.",
    ],
    answer: 0,
    explanation: "A menor distancia llega más luz y se liberan más burbujas de oxígeno. Los datos no hablan de temperatura ni muestran que se detenga a 30 cm (a 40 cm aún hay 5).",
  },
  {
    id: "bio-08", competency: "explicacion", component: "biologico", difficulty: 1,
    stem: "Las vacunas protegen contra enfermedades porque",
    options: [
      "matan directamente a los virus que hay en la sangre.",
      "estimulan al sistema inmune a producir memoria contra un agente específico.",
      "reemplazan a los glóbulos blancos durante la infección.",
      "funcionan como antibióticos contra cualquier microorganismo.",
    ],
    answer: 1,
    explanation: "La vacuna presenta antígenos inofensivos; el sistema inmune genera anticuerpos y células de memoria que responden rápido ante una infección real.",
  },
  {
    id: "bio-09", competency: "uso", component: "biologico", difficulty: 2,
    stem: "¿Cuál de las siguientes secuencias ordena correctamente los niveles de organización de un ser vivo, del más simple al más complejo?",
    options: [
      "Célula → órgano → tejido → sistema.",
      "Tejido → célula → sistema → órgano.",
      "Célula → tejido → órgano → sistema.",
      "Órgano → célula → tejido → sistema.",
    ],
    answer: 2,
    explanation: "Células similares forman tejidos; varios tejidos forman órganos; varios órganos coordinados forman un sistema.",
  },
  {
    id: "bio-10", competency: "indagacion", component: "biologico", difficulty: 2,
    context: "Una investigadora cree que una bacteria del suelo de Yacuanquer degrada plástico. Pone trozos de plástico iguales en dos frascos con el mismo medio: en uno agrega la bacteria y en el otro no.",
    stem: "El frasco sin bacteria cumple la función de",
    options: [
      "aumentar la cantidad de datos del experimento.",
      "grupo control para comparar si el cambio se debe a la bacteria.",
      "variable dependiente del experimento.",
      "fuente de alimento adicional para la bacteria.",
    ],
    answer: 1,
    explanation: "El control es idéntico salvo por la variable que se prueba; si el plástico solo se degrada con bacteria, el efecto se le puede atribuir a ella.",
  },
  {
    id: "bio-11", competency: "explicacion", component: "biologico", difficulty: 3,
    stem: "Cuando una persona hace ejercicio intenso, su frecuencia respiratoria aumenta. La razón principal es que",
    options: [
      "los músculos necesitan más oxígeno para la respiración celular y deben eliminar más CO₂.",
      "los pulmones se hacen más grandes durante el ejercicio.",
      "el corazón deja de bombear y los pulmones lo compensan.",
      "el cuerpo necesita expulsar el exceso de agua por la boca.",
    ],
    answer: 0,
    explanation: "Más actividad muscular exige más ATP, y eso requiere más O₂ y produce más CO₂. Respirar más rápido aumenta el intercambio gaseoso.",
  },
  {
    id: "bio-12", competency: "uso", component: "biologico", difficulty: 1,
    stem: "En un ecosistema, los hongos y bacterias que descomponen la materia muerta son importantes porque",
    options: [
      "producen oxígeno mediante la fotosíntesis.",
      "devuelven nutrientes al suelo para que los usen los productores.",
      "son el alimento principal de los grandes carnívoros.",
      "evitan que las plantas absorban demasiada agua.",
    ],
    answer: 1,
    explanation: "Los descomponedores reciclan la materia: transforman restos orgánicos en nutrientes minerales que las plantas vuelven a absorber.",
  },

  // ───────────── Químico ─────────────
  {
    id: "qui-01", competency: "uso", component: "quimico", difficulty: 1,
    stem: "¿Cuál de las siguientes opciones es un cambio químico?",
    options: [
      "Disolver azúcar en agua.",
      "Derretir un cubo de hielo.",
      "Quemar un trozo de leña.",
      "Cortar papel en pedazos.",
    ],
    answer: 2,
    explanation: "En la combustión se forman sustancias nuevas (CO₂, agua, ceniza). Las demás opciones cambian el estado o la forma, pero no la sustancia.",
  },
  {
    id: "qui-02", competency: "explicacion", component: "quimico", difficulty: 2,
    context: "Al abrir una gaseosa fría salen pocas burbujas; al abrir una igual que estaba al sol, sale mucho gas y espuma.",
    stem: "Esto se explica porque",
    options: [
      "la solubilidad de los gases en líquidos disminuye al aumentar la temperatura.",
      "el calor produce más gas a partir del azúcar de la bebida.",
      "el sol cambia la composición química del agua.",
      "los gases son más solubles en líquidos calientes.",
    ],
    answer: 0,
    explanation: "A diferencia de muchos sólidos, los gases se disuelven menos en líquidos calientes; el CO₂ escapa con más facilidad de la gaseosa tibia.",
  },
  {
    id: "qui-03", competency: "uso", component: "quimico", difficulty: 2,
    context: "En la reacción 2H₂ + O₂ → 2H₂O se usan 4 g de hidrógeno (H = 1 g/mol, O = 16 g/mol).",
    stem: "¿Cuántos gramos de oxígeno se necesitan para que reaccione todo el hidrógeno?",
    options: ["8 g", "16 g", "32 g", "64 g"],
    answer: 2,
    explanation: "4 g de H₂ son 2 mol. La ecuación dice que 2 mol de H₂ reaccionan con 1 mol de O₂, que pesa 32 g.",
  },
  {
    id: "qui-04", competency: "indagacion", component: "quimico", difficulty: 2,
    context: "Se midió el pH de varias sustancias: jugo de limón 2, vinagre 3, agua pura 7, jabón 10, limpiador de hornos 13.",
    stem: "Si un estudiante quiere neutralizar una pequeña quemadura de vinagre en una mesa, lo más adecuado según la tabla es usar",
    options: ["jugo de limón.", "más vinagre.", "un poco de jabón.", "agua con limón."],
    answer: 2,
    explanation: "El vinagre es ácido (pH 3). Para neutralizarlo se necesita una base suave, como el jabón (pH 10). El limpiador de hornos es demasiado fuerte.",
  },
  {
    id: "qui-05", competency: "explicacion", component: "quimico", difficulty: 2,
    stem: "La sal de cocina (NaCl) conduce la electricidad cuando está disuelta en agua, pero no cuando está sólida. Esto ocurre porque",
    options: [
      "en el agua los iones Na⁺ y Cl⁻ quedan libres para moverse.",
      "el agua sola es un excelente conductor eléctrico.",
      "al disolverse se forman electrones nuevos.",
      "el NaCl sólido es un metal y el disuelto no.",
    ],
    answer: 0,
    explanation: "En el sólido los iones están fijos en la red cristalina. Al disolverse, se separan y pueden moverse y transportar carga.",
  },
  {
    id: "qui-06", competency: "uso", component: "quimico", difficulty: 1,
    stem: "Un átomo neutro tiene 11 protones y 12 neutrones. ¿Cuántos electrones tiene?",
    options: ["1", "11", "12", "23"],
    answer: 1,
    explanation: "En un átomo neutro, el número de electrones es igual al de protones: 11. La masa (23) es la suma de protones y neutrones.",
  },
  {
    id: "qui-07", competency: "indagacion", component: "quimico", difficulty: 3,
    context: "Se disuelven tabletas efervescentes iguales en agua a distintas temperaturas y se mide el tiempo hasta que desaparecen: 10 °C → 95 s; 25 °C → 60 s; 40 °C → 38 s; 60 °C → 21 s.",
    stem: "¿Cuál pregunta de investigación responde este experimento?",
    options: [
      "¿Cómo afecta la temperatura del agua a la velocidad de la reacción?",
      "¿Cuánto gas produce cada tableta?",
      "¿Cómo afecta el tamaño de la tableta al tiempo de disolución?",
      "¿Qué marca de tableta es mejor?",
    ],
    answer: 0,
    explanation: "Lo que se cambió (variable independiente) es la temperatura, y lo que se midió es el tiempo de reacción. No se midió gas ni se cambió el tamaño.",
  },
  {
    id: "qui-08", competency: "explicacion", component: "quimico", difficulty: 1,
    stem: "Un clavo de hierro que se deja a la intemperie se oxida más rápido en un pueblo costero que en una zona seca. La razón principal es que",
    options: [
      "el aire de la costa tiene menos oxígeno.",
      "la humedad y las sales aceleran la oxidación del hierro.",
      "el sol de la costa evapora el hierro.",
      "en la costa el hierro se vuelve más blando.",
    ],
    answer: 1,
    explanation: "La corrosión del hierro necesita oxígeno y agua; las sales disueltas facilitan la transferencia de electrones y la aceleran.",
  },
  {
    id: "qui-09", competency: "uso", component: "quimico", difficulty: 2,
    stem: "Para separar una mezcla de agua y arena, el método más adecuado es",
    options: ["la destilación.", "la filtración.", "la cromatografía.", "la imantación."],
    answer: 1,
    explanation: "La arena es un sólido que no se disuelve en agua, así que el filtro la retiene y deja pasar el líquido.",
  },
  {
    id: "qui-10", competency: "explicacion", component: "quimico", difficulty: 3,
    context: "El metano (CH₄) es un gas a temperatura ambiente, mientras que el agua (H₂O), con una masa molecular parecida, es líquida.",
    stem: "Esta diferencia se debe principalmente a que",
    options: [
      "las moléculas de agua forman puentes de hidrógeno entre sí.",
      "el metano tiene más átomos que el agua.",
      "el agua es un compuesto iónico.",
      "el metano es más pesado que el agua.",
    ],
    answer: 0,
    explanation: "Los puentes de hidrógeno son atracciones intermoleculares fuertes que mantienen unidas las moléculas de agua; el metano es apolar y sus fuerzas son débiles.",
  },
  {
    id: "qui-11", competency: "indagacion", component: "quimico", difficulty: 2,
    context: "Un grupo calienta 100 g de agua con distintas cantidades de azúcar y anota la temperatura de ebullición: 0 g → 100 °C; 50 g → 100,8 °C; 100 g → 101,5 °C.",
    stem: "Un error que podría invalidar la comparación sería",
    options: [
      "usar siempre la misma olla y la misma estufa.",
      "medir la temperatura con termómetros distintos sin calibrar.",
      "repetir la medición tres veces.",
      "usar siempre 100 g de agua.",
    ],
    answer: 1,
    explanation: "Si los instrumentos no son comparables, las diferencias pequeñas (menos de 2 °C) podrían deberse al termómetro y no al azúcar.",
  },
  {
    id: "qui-12", competency: "uso", component: "quimico", difficulty: 1,
    stem: "En la tabla periódica, los elementos de un mismo grupo (columna) se parecen porque",
    options: [
      "tienen la misma masa atómica.",
      "tienen el mismo número de electrones de valencia.",
      "tienen el mismo número de neutrones.",
      "fueron descubiertos en la misma época.",
    ],
    answer: 1,
    explanation: "Los electrones de la capa externa determinan cómo reacciona un elemento; por eso los del mismo grupo tienen propiedades químicas parecidas.",
  },

  // ───────────── Físico ─────────────
  {
    id: "fis-01", competency: "uso", component: "fisico", difficulty: 1,
    context: "Un bus sale de Pasto hacia Yacuanquer y recorre 24 km en 40 minutos.",
    stem: "Su rapidez media es",
    options: ["0,6 km/h", "16 km/h", "36 km/h", "60 km/h"],
    answer: 2,
    explanation: "40 min son 2/3 de hora. 24 km ÷ (2/3 h) = 36 km/h.",
  },
  {
    id: "fis-02", competency: "explicacion", component: "fisico", difficulty: 2,
    stem: "Cuando un bus frena de golpe, los pasajeros de pie se van hacia adelante. Esto se explica por",
    options: [
      "la inercia: el cuerpo tiende a mantener su movimiento.",
      "una fuerza que empuja a los pasajeros hacia adelante.",
      "la gravedad, que aumenta durante el frenado.",
      "la fricción del piso, que desaparece al frenar.",
    ],
    answer: 0,
    explanation: "Primera ley de Newton: sin una fuerza que los detenga, los cuerpos siguen moviéndose a la misma velocidad; el bus frena pero los pasajeros no al mismo tiempo.",
  },
  {
    id: "fis-03", competency: "uso", component: "fisico", difficulty: 2,
    stem: "Se aplica una fuerza neta de 20 N a una caja de 4 kg. Su aceleración es",
    options: ["0,2 m/s²", "5 m/s²", "16 m/s²", "80 m/s²"],
    answer: 1,
    explanation: "Segunda ley de Newton: a = F/m = 20 N ÷ 4 kg = 5 m/s².",
  },
  {
    id: "fis-04", competency: "indagacion", component: "fisico", difficulty: 2,
    context: "Se deja caer una pelota desde distintas alturas y se mide cuánto rebota: 1 m → 0,6 m; 2 m → 1,2 m; 3 m → 1,8 m.",
    stem: "Si se deja caer desde 2,5 m, se espera que rebote aproximadamente",
    options: ["0,6 m", "1,0 m", "1,5 m", "2,5 m"],
    answer: 2,
    explanation: "El rebote es siempre el 60 % de la altura inicial (relación lineal). 0,6 × 2,5 m = 1,5 m.",
  },
  {
    id: "fis-05", competency: "explicacion", component: "fisico", difficulty: 2,
    stem: "Una cuchara metálica dentro de una sopa caliente se calienta más rápido que una de madera. Esto ocurre porque",
    options: [
      "el metal es mejor conductor del calor que la madera.",
      "la madera produce frío.",
      "el metal tiene más temperatura desde el inicio.",
      "la madera refleja el calor de la sopa.",
    ],
    answer: 0,
    explanation: "Los metales tienen electrones libres que transfieren la energía térmica con rapidez (conducción); la madera es aislante.",
  },
  {
    id: "fis-06", competency: "uso", component: "fisico", difficulty: 1,
    stem: "En un circuito, un bombillo de 6 Ω se conecta a una batería de 12 V. ¿Cuál es la corriente?",
    options: ["0,5 A", "2 A", "18 A", "72 A"],
    answer: 1,
    explanation: "Ley de Ohm: I = V/R = 12 V ÷ 6 Ω = 2 A.",
  },
  {
    id: "fis-07", competency: "explicacion", component: "fisico", difficulty: 3,
    context: "En la Luna no hay aire. Un astronauta suelta al mismo tiempo, desde la misma altura, un martillo y una pluma.",
    stem: "Lo que ocurrirá es que",
    options: [
      "el martillo llega primero porque pesa más.",
      "la pluma flota porque en la Luna no hay gravedad.",
      "ambos llegan al mismo tiempo porque no hay resistencia del aire.",
      "la pluma llega primero porque es más ligera.",
    ],
    answer: 2,
    explanation: "Sin aire, la única fuerza es la gravedad lunar, que da la misma aceleración a todos los cuerpos sin importar su masa.",
  },
  {
    id: "fis-08", competency: "indagacion", component: "fisico", difficulty: 3,
    context: "Para estudiar el periodo de un péndulo, un estudiante cambia la masa colgada (50 g, 100 g, 200 g) dejando igual la longitud del hilo, y obtiene casi el mismo periodo en los tres casos.",
    stem: "Para seguir la investigación, ¿qué variable conviene cambiar ahora?",
    options: [
      "Otra vez la masa, con 400 g.",
      "La longitud del hilo, dejando fija la masa.",
      "La masa y la longitud al mismo tiempo.",
      "El color de la masa.",
    ],
    answer: 1,
    explanation: "Ya se vio que la masa casi no influye. Lo siguiente es probar otra variable, una a la vez: la longitud (que sí cambia el periodo).",
  },
  {
    id: "fis-09", competency: "uso", component: "fisico", difficulty: 2,
    stem: "Una piedra de 2 kg está en lo alto de un muro de 5 m (g = 10 m/s²). Su energía potencial gravitacional es",
    options: ["10 J", "25 J", "50 J", "100 J"],
    answer: 3,
    explanation: "Ep = m·g·h = 2 kg × 10 m/s² × 5 m = 100 J.",
  },
  {
    id: "fis-10", competency: "explicacion", component: "fisico", difficulty: 1,
    stem: "Durante una tormenta primero se ve el relámpago y unos segundos después se oye el trueno. Esto se debe a que",
    options: [
      "el sonido se produce después de la luz.",
      "la luz viaja mucho más rápido que el sonido.",
      "el oído tarda más en funcionar que el ojo.",
      "el trueno viene de otra nube más lejana.",
    ],
    answer: 1,
    explanation: "Ambos se producen casi al tiempo, pero la luz viaja a unos 300 000 km/s y el sonido a unos 340 m/s.",
  },
  {
    id: "fis-11", competency: "indagacion", component: "fisico", difficulty: 2,
    context: "Una estudiante mide cuánto se estira un resorte al colgarle masas: 100 g → 2 cm; 200 g → 4 cm; 300 g → 6 cm; 400 g → 8 cm.",
    stem: "¿Cuál gráfica representa mejor estos datos (estiramiento en función de la masa)?",
    options: [
      "Una línea recta que pasa por el origen.",
      "Una curva que sube cada vez más rápido.",
      "Una línea horizontal.",
      "Una curva que baja.",
    ],
    answer: 0,
    explanation: "El estiramiento es proporcional a la masa (cada 100 g son 2 cm), así que la gráfica es una recta que parte de cero (ley de Hooke).",
  },
  {
    id: "fis-12", competency: "uso", component: "fisico", difficulty: 3,
    stem: "Dos bombillos iguales se conectan en paralelo a una batería. Si uno se funde, el otro",
    options: [
      "se apaga también.",
      "sigue encendido porque tiene su propio camino para la corriente.",
      "brilla con el doble de intensidad siempre.",
      "se funde inmediatamente.",
    ],
    answer: 1,
    explanation: "En paralelo cada bombillo tiene su propia rama conectada a la batería; si una rama se abre, la otra sigue cerrada.",
  },

  // ───────────── Ciencia, tecnología y sociedad ─────────────
  {
    id: "cts-01", competency: "explicacion", component: "cts", difficulty: 2,
    context: "En algunas zonas rurales de Nariño se queman residuos de cosecha a cielo abierto.",
    stem: "Un efecto ambiental de esta práctica es",
    options: [
      "el aumento de dióxido de carbono y material particulado en el aire.",
      "el aumento de la capa de ozono.",
      "la disminución del efecto invernadero.",
      "la purificación del agua de los ríos cercanos.",
    ],
    answer: 0,
    explanation: "La combustión libera CO₂ (gas de efecto invernadero) y partículas que afectan la calidad del aire y la salud respiratoria.",
  },
  {
    id: "cts-02", competency: "indagacion", component: "cts", difficulty: 2,
    context: "Una comunidad quiere saber si el agua de una quebrada es apta para el consumo. Tienen kits para medir pH, turbidez y presencia de coliformes.",
    stem: "Para que los resultados sean confiables, lo más adecuado es",
    options: [
      "tomar una sola muestra cerca de la orilla.",
      "tomar varias muestras en distintos puntos y días, y compararlas con la norma.",
      "medir solo el color del agua a simple vista.",
      "preguntar a los vecinos si el agua les ha caído mal.",
    ],
    answer: 1,
    explanation: "Repetir mediciones en varios lugares y momentos reduce el efecto del azar; compararlas con la norma permite concluir si el agua es apta.",
  },
  {
    id: "cts-03", competency: "uso", component: "cts", difficulty: 1,
    stem: "¿Cuál de las siguientes fuentes de energía es renovable?",
    options: ["El carbón.", "El petróleo.", "La energía solar.", "El gas natural."],
    answer: 2,
    explanation: "La energía solar se repone continuamente; los combustibles fósiles tardan millones de años en formarse.",
  },
  {
    id: "cts-04", competency: "explicacion", component: "cts", difficulty: 3,
    context: "El uso excesivo de antibióticos en personas y en la cría de animales preocupa a la Organización Mundial de la Salud.",
    stem: "La principal razón de esta preocupación es que",
    options: [
      "los antibióticos destruyen los virus y luego dejan de funcionar.",
      "favorece la selección de bacterias resistentes que ya no responden al tratamiento.",
      "los antibióticos se convierten en bacterias dentro del cuerpo.",
      "hace que las personas se vuelvan inmunes a todas las bacterias.",
    ],
    answer: 1,
    explanation: "El antibiótico elimina a las bacterias sensibles y deja vivas a las pocas resistentes, que se multiplican: es selección natural acelerada por el uso humano.",
  },
  {
    id: "cts-05", competency: "indagacion", component: "cts", difficulty: 3,
    context: "Una empresa afirma que su nuevo fertilizante 'aumenta la cosecha de papa en un 40 %'. Solo lo probó en un lote, en un año muy lluvioso, sin comparar con lotes sin fertilizante.",
    stem: "La afirmación de la empresa no es confiable principalmente porque",
    options: [
      "la papa no necesita fertilizantes.",
      "no hubo grupo control ni repeticiones, y la lluvia pudo influir.",
      "un 40 % es un aumento demasiado pequeño.",
      "el experimento debió hacerse con maíz.",
    ],
    answer: 1,
    explanation: "Sin un lote de comparación ni repeticiones en otras condiciones, el aumento podría deberse a la lluvia y no al fertilizante.",
  },
  {
    id: "cts-06", competency: "uso", component: "cts", difficulty: 2,
    stem: "Reciclar latas de aluminio ahorra mucha energía porque",
    options: [
      "el aluminio reciclado es más pesado.",
      "fundir aluminio usado requiere mucha menos energía que obtenerlo del mineral.",
      "las latas recicladas no necesitan fundirse.",
      "el aluminio se descompone solo en la naturaleza.",
    ],
    answer: 1,
    explanation: "Extraer aluminio de la bauxita exige electrólisis con gran gasto de energía; refundir latas usa una fracción pequeña de esa energía.",
  },
  {
    id: "cts-07", competency: "explicacion", component: "cts", difficulty: 2,
    context: "En los páramos se forman y regulan nacimientos de agua que abastecen a muchos municipios.",
    stem: "Proteger el páramo es importante para el abastecimiento de agua porque",
    options: [
      "el musgo y los frailejones retienen el agua de la niebla y la lluvia y la liberan poco a poco.",
      "en el páramo nunca llueve y por eso el agua se conserva.",
      "las plantas del páramo fabrican agua a partir del suelo.",
      "el frío del páramo convierte el aire en agua de inmediato.",
    ],
    answer: 0,
    explanation: "La vegetación y los suelos del páramo funcionan como una esponja: capturan humedad y la sueltan lentamente a quebradas y ríos.",
  },
  {
    id: "cts-08", competency: "indagacion", component: "cts", difficulty: 1,
    context: "Un colegio registró el consumo de energía antes y después de cambiar sus bombillos por LED: antes 900 kWh/mes, después 520 kWh/mes, con el mismo horario de uso.",
    stem: "Con estos datos se puede concluir que",
    options: [
      "los bombillos LED redujeron el consumo en cerca de 380 kWh al mes.",
      "los bombillos LED iluminan el doble.",
      "el colegio usó menos horas la luz.",
      "los LED duran más años que los anteriores.",
    ],
    answer: 0,
    explanation: "Con el horario igual, la diferencia 900 − 520 = 380 kWh se atribuye al cambio de bombillos. Los datos no informan sobre brillo ni vida útil.",
  },
];

export const QUESTION_MAP = new Map(QUESTIONS.map((q) => [q.id, q]));

/** Lo que sí puede ver el navegador: sin respuesta ni explicación. */
export interface PublicQuestion {
  serveId: string;
  id: string;
  competency: Competency;
  competencyLabel: string;
  component: Component;
  componentLabel: string;
  difficulty: number;
  context?: string;
  stem: string;
  options: string[];
}

export const toPublicQuestion = (q: Question, serveId: string): PublicQuestion => ({
  serveId,
  id: q.id,
  competency: q.competency,
  competencyLabel: COMPETENCIES[q.competency].short,
  component: q.component,
  componentLabel: COMPONENTS[q.component],
  difficulty: q.difficulty,
  context: q.context,
  stem: q.stem,
  options: q.options,
});

export interface CompetencyStat { key: Competency; answered: number; correct: number }

/**
 * Elige la siguiente pregunta de forma adaptativa (idea de la Zona de Desarrollo Próximo):
 *  - 60 % de las veces practica la competencia con menor acierto.
 *  - La dificultad sube o baja según el acierto general.
 *  - Evita repetir preguntas recientes.
 * `rand` se inyecta para poder probarla.
 */
export function pickQuestion(stats: CompetencyStat[], recentIds: Set<string>, rand: () => number = Math.random): Question {
  const answered = stats.reduce((s, c) => s + c.answered, 0);
  const correct = stats.reduce((s, c) => s + c.correct, 0);
  const accuracy = answered ? correct / answered : 0.5;
  const targetDifficulty = answered < 5 ? 1 : accuracy > 0.75 ? 3 : accuracy > 0.45 ? 2 : 1;

  let pool = QUESTIONS.filter((q) => !recentIds.has(q.id));
  if (pool.length < 4) pool = QUESTIONS;

  if (answered >= 3 && rand() < 0.6) {
    const rate = (k: Competency) => {
      const s = stats.find((x) => x.key === k);
      return s && s.answered ? s.correct / s.answered : 0.5;
    };
    const weakest = (Object.keys(COMPETENCIES) as Competency[]).sort((a, b) => rate(a) - rate(b))[0];
    const focused = pool.filter((q) => q.competency === weakest);
    if (focused.length) pool = focused;
  }

  // Preferir la dificultad objetivo; si no hay, la más cercana.
  const byDistance = (q: Question) => Math.abs(q.difficulty - targetDifficulty);
  const best = Math.min(...pool.map(byDistance));
  const candidates = pool.filter((q) => byDistance(q) === best);
  return candidates[Math.floor(rand() * candidates.length)];
}
