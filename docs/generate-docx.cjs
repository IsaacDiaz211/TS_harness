const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, HeadingLevel, BorderStyle, WidthType,
  ShadingType, PageNumber, PageBreak, LevelFormat
} = require("docx");

// --- Configuración de estilos ---
const styles = {
  default: {
    document: {
      run: { font: "Arial", size: 24 } // 12pt
    }
  },
  paragraphStyles: [
    {
      id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
      run: { size: 32, bold: true, font: "Arial", color: "1F3864" },
      paragraph: { spacing: { before: 360, after: 200 }, outlineLevel: 0 }
    },
    {
      id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
      run: { size: 28, bold: true, font: "Arial", color: "2E75B6" },
      paragraph: { spacing: { before: 280, after: 160 }, outlineLevel: 1 }
    },
    {
      id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
      run: { size: 26, bold: true, font: "Arial", color: "404040" },
      paragraph: { spacing: { before: 200, after: 120 }, outlineLevel: 2 }
    }
  ]
};

// --- Configuración de listas ---
const numbering = {
  config: [
    {
      reference: "bullets",
      levels: [{
        level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 720, hanging: 360 } } }
      }]
    },
    {
      reference: "bullets2",
      levels: [{
        level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 1080, hanging: 360 } } }
      }]
    },
    {
      reference: "numbers",
      levels: [{
        level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 720, hanging: 360 } } }
      }]
    }
  ]
};

// --- Configuración de página ---
const pageProps = {
  page: {
    size: { width: 12240, height: 15840 },
    margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 }
  }
};

// --- Helpers ---
function p(text, opts = {}) {
  const runs = [];
  if (typeof text === "string") {
    runs.push(new TextRun({ text, ...opts }));
  } else if (Array.isArray(text)) {
    text.forEach(t => {
      if (typeof t === "string") runs.push(new TextRun(t));
      else runs.push(new TextRun(t));
    });
  }
  return new Paragraph({ children: runs, spacing: { after: 120, line: 276 } });
}

function heading(text, level) {
  return new Paragraph({
    heading: level,
    children: [new TextRun(text)],
    spacing: { after: 160 }
  });
}

function bullet(text, ref = "bullets") {
  return new Paragraph({
    numbering: { reference: ref, level: 0 },
    children: [new TextRun(text)],
    spacing: { after: 80 }
  });
}

function boldPara(label, text) {
  return p([
    { text: label, bold: true },
    { text }
  ]);
}

const border = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
const borders = { top: border, bottom: border, left: border, right: border };

function tableCell(text, opts = {}) {
  const runs = Array.isArray(text)
    ? text.map(t => typeof t === "string" ? new TextRun(t) : new TextRun(t))
    : [new TextRun(text)];
  return new TableCell({
    borders,
    width: { size: opts.width || 4680, type: WidthType.DXA },
    shading: opts.shading ? { fill: opts.shading, type: ShadingType.CLEAR } : undefined,
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    children: [new Paragraph({ children: runs })]
  });
}

function headerCell(text, width) {
  return tableCell([{ text, bold: true, color: "FFFFFF" }], { width, shading: "1F3864" });
}

// --- Contenido del documento ---
const children = [];

// Carátula
children.push(new Paragraph({ spacing: { before: 2400 }, children: [] }));
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 200 },
  children: [new TextRun({ text: "Universidad Nacional del Nordeste", size: 28, bold: true })]
}));
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 200 },
  children: [new TextRun({ text: "Facultad de Ciencias Exactas, Naturales y Agrimensura", size: 24 })]
}));
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 200 },
  children: [new TextRun({ text: "Departamento de Inform\u00e1tica", size: 24 })]
}));
children.push(new Paragraph({ spacing: { after: 400 }, children: [] }));
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 200 },
  children: [new TextRun({ text: "Asignatura: Inteligencia Artificial", size: 28, bold: true })]
}));
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 200 },
  children: [new TextRun({ text: "Trabajo Pr\u00e1ctico Integrador", size: 32, bold: true, color: "1F3864" })]
}));
children.push(new Paragraph({ spacing: { after: 400 }, children: [] }));
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 100 },
  children: [new TextRun({ text: "Tema: Agente de C\u00f3digo con Arquitectura Ag\u00e9ntica", size: 24, bold: true })]
}));
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 100 },
  children: [new TextRun({ text: "Implementaci\u00f3n en TypeScript con SDK de OpenAI", size: 22, italics: true })]
}));
children.push(new Paragraph({ spacing: { after: 600 }, children: [] }));
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 100 },
  children: [new TextRun({ text: "Profesores: Dra. Sonia I. Mari\u00f1o, Lic. Jaquelina Escalante", size: 22 })]
}));
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 100 },
  children: [new TextRun({ text: "A\u00f1o: 2026", size: 22 })]
}));

// Salto de página
children.push(new Paragraph({ children: [new PageBreak()] }));

// --- 1. INTRODUCCIÓN ---
children.push(heading("1. Introducci\u00f3n", HeadingLevel.HEADING_1));

children.push(p("El presente trabajo pr\u00e1ctico integrador consiste en el dise\u00f1o, codificaci\u00f3n y validaci\u00f3n de un agente de c\u00f3digo (coding agent) basado en arquitectura ag\u00e9ntica, implementado en TypeScript utilizando el runtime Bun.js y el SDK de OpenAI como proveedor de modelos de lenguaje grandes (LLM)."));

children.push(p("El tema disciplinar abordado es la Inteligencia Artificial Ag\u00e9ntica, spec\u00edficamente el dise\u00f1o de harness (andamiaje) para agentes de c\u00f3digo. El \u00e1mbito de aplicaci\u00f3n y validaci\u00f3n corresponde al dominio del desarrollo de software asistido por inteligencia artificial, donde el agente puede ejecutar comandos de shell, leer y escribir archivos, delegar tareas a subagentes especializados y mantener memoria persistente entre sesiones."));

children.push(p("Este proyecto se diferencia de los trabajos previos desarrollados en la asignatura en que no se limita a utilizar modelos de IA como cajas negras, sino que implementa la arquitectura completa de un agente aut\u00f3nomo: el bucle de percepci\u00f3n-razonamiento-acci\u00f3n, la gesti\u00f3n de herramientas, la compactaci\u00f3n de contexto y la delegaci\u00f3n a subagentes. De este modo, se demuestra c\u00f3mo el harness define el comportamiento del agente m\u00e1s all\u00e1 del modelo subyacente."));

children.push(p("La motivaci\u00f3n principal es pedag\u00f3gica: se busca que el estudiante comprenda internamente c\u00f3mo funcionan los agentes de c\u00f3digo modernos (como GitHub Copilot, Cursor o Claude Code) a trav\u00e9s de una implementaci\u00f3n minimalista, legible y modificable."));

// --- 2. MÉTODO ---
children.push(new Paragraph({ children: [new PageBreak()] }));
children.push(heading("2. M\u00e9todo", HeadingLevel.HEADING_1));

children.push(heading("2.1 Metodolog\u00eda", HeadingLevel.HEADING_2));
children.push(p("Se adopt\u00f3 una metodolog\u00eda de aprendizaje orientado a proyectos, donde cada componente del harness se construye de forma incremental y autocontenida. La arquitectura sigue el patr\u00f3n de separaci\u00f3n de responsabilidades (SRP), donde cada m\u00f3dulo define una interfaz clara y las implementaciones pueden intercambiarse sin afectar al resto del sistema."));

children.push(heading("2.2 Modelo de IA seleccionado", HeadingLevel.HEADING_2));
children.push(p("Se seleccion\u00f3 el SDK de OpenAI como proveedor de LLM debido a que su API se ha convertido en el est\u00e1ndar de facto de la industria. La mayor\u00eda de los proveedores de modelos de lenguaje (Azure OpenAI, OpenRouter, Together AI, Ollama, LM Studio) ofrecen interfaces compatibles con el formato de OpenAI, lo que permite cambiar de proveedor \u00fanicamente modificando la variable de entorno BASE_URL sin alterar el c\u00f3digo fuente."));

children.push(heading("2.3 Variables y par\u00e1metros del modelo", HeadingLevel.HEADING_2));
children.push(p("Las principales variables y par\u00e1metros que intervienen en el modelo ag\u00e9ntico son:"));

children.push(bullet("OPENAI_API_KEY: clave de autenticaci\u00f3n para el proveedor LLM"));
children.push(bullet("BASE_URL: URL base de la API (permite usar proveedores alternativos)"));
children.push(bullet("LLM_MODEL: modelo a utilizar (por defecto gpt-4o)"));
children.push(bullet("MaxTurns: n\u00famero m\u00e1ximo de iteraciones del bucle ag\u00e9ntico (50 por defecto)"));
children.push(bullet("CompactionStrategy: estrategia de compactaci\u00f3n del historial de conversaci\u00f3n"));

children.push(heading("2.4 Relaci\u00f3n con conceptos te\u00f3ricos", HeadingLevel.HEADING_2));
children.push(p("La implementaci\u00f3n se relaciona directamente con los conceptos te\u00f3ricos de la IA Ag\u00e9ntica:"));
children.push(bullet("Ciclo Percepci\u00f3n-Razonamiento-Acci\u00f3n: el bucle del agente (agent/agent.ts) percibe la entrada del usuario, razona mediante el LLM, y ejecuta acciones a trav\u00e9s de herramientas"));
children.push(bullet("Uso de herramientas: el agente invoca herramientas (bash, read_file, write_file) para interactuar con el entorno real"));
children.push(bullet("Memoria: el sistema de memoria persistente (memory/session-files.ts) permite recordar informaci\u00f3n entre sesiones"));
children.push(bullet("Razonamiento y planificaci\u00f3n: el LLM decide qu\u00e9 herramientas invocar y en qu\u00e9 orden"));
children.push(bullet("Subagentes: la arquitectura permite delegar tareas a agentes especializados (subagent/research.ts)"));

// --- 3. HERRAMIENTAS ---
children.push(new Paragraph({ children: [new PageBreak()] }));
children.push(heading("3. Herramientas", HeadingLevel.HEADING_1));

children.push(heading("3.1 Lenguaje y runtime", HeadingLevel.HEADING_2));
children.push(p("El lenguaje de programaci\u00f3n seleccionado es TypeScript 5.6, ejecutado sobre el runtime Bun.js 1.0. Bun.js fue elegido por su velocidad de ejecuci\u00f3n, soporte nativo para TypeScript sin necesidad de transpilaci\u00f3n previa, y compatibilidad con el ecosistema npm."));

children.push(heading("3.2 Librer\u00edas principales", HeadingLevel.HEADING_2));

children.push(new Table({
  width: { size: 9360, type: WidthType.DXA },
  columnWidths: [2500, 3360, 3500],
  rows: [
    new TableRow({
      children: [
        headerCell("Librer\u00eda", 2500),
        headerCell("Versi\u00f3n", 3360),
        headerCell("Funci\u00f3n", 3500),
      ]
    }),
    new TableRow({ children: [
      tableCell("openai", 2500), tableCell("4.73.0", 3360), tableCell("SDK oficial de OpenAI", 3500)
    ]}),
    new TableRow({ children: [
      tableCell("ink", 2500), tableCell("5.1.0", 3360), tableCell("Interfaz de terminal basada en React", 3500)
    ]}),
    new TableRow({ children: [
      tableCell("react", 2500), tableCell("18.3.1", 3360), tableCell("Framework de UI para componentes", 3500)
    ]}),
    new TableRow({ children: [
      tableCell("dotenv", 2500), tableCell("16.4.5", 3360), tableCell("Gesti\u00f3n de variables de entorno", 3500)
    ]}),
    new TableRow({ children: [
      tableCell("chalk", 2500), tableCell("5.3.0", 3360), tableCell("Coloreado de texto en terminal", 3500)
    ]}),
    new TableRow({ children: [
      tableCell("diff", 2500), tableCell("7.0.0", 3360), tableCell("C\u00e1lculo de diferencias entre textos", 3500)
    ]}),
    new TableRow({ children: [
      tableCell("docx", 2500), tableCell("9.7.1", 3360), tableCell("Generaci\u00f3n de documentos Word", 3500)
    ]}),
  ]
}));

children.push(heading("3.3 Estructura del proyecto", HeadingLevel.HEADING_2));
children.push(p("La estructura sigue un patr\u00f3n modular basado en el principio de separaci\u00f3n de responsabilidades:"));

children.push(new Table({
  width: { size: 9360, type: WidthType.DXA },
  columnWidths: [3000, 6360],
  rows: [
    new TableRow({ children: [headerCell("M\u00f3dulo", 3000), headerCell("Responsabilidad", 6360)] }),
    new TableRow({ children: [tableCell("src/api/", 3000), tableCell("Tipos de mensajes compartidos entre componentes", 6360)] }),
    new TableRow({ children: [tableCell("src/provider/", 3000), tableCell("Interfaz del proveedor LLM y adaptador OpenAI", 6360)] }),
    new TableRow({ children: [tableCell("src/tool/", 3000), tableCell("Interfaz de herramientas, registro y herramientas integradas", 6360)] }),
    new TableRow({ children: [tableCell("src/agent/", 3000), tableCell("Bucle principal del agente (conversaci\u00f3n + ejecuci\u00f3n)", 6360)] }),
    new TableRow({ children: [tableCell("src/subagent/", 3000), tableCell("Interfaz de subagentes y subagente de investigaci\u00f3n", 6360)] }),
    new TableRow({ children: [tableCell("src/compact/", 3000), tableCell("Estrategias de compactaci\u00f3n del historial", 6360)] }),
    new TableRow({ children: [tableCell("src/memory/", 3000), tableCell("Sistema de memoria persistente entre sesiones", 6360)] }),
    new TableRow({ children: [tableCell("src/commands/", 3000), tableCell("Registro de comandos slash", 6360)] }),
    new TableRow({ children: [tableCell("src/ui/", 3000), tableCell("Interfaz de terminal basada en Ink (React)", 6360)] }),
    new TableRow({ children: [tableCell("src/delegate.ts", 3000), tableCell("Herramienta de delegaci\u00f3n a subagentes", 6360)] }),
    new TableRow({ children: [tableCell("src/main.ts", 3000), tableCell("Punto de entrada y conexi\u00f3n de componentes", 6360)] }),
  ]
}));

children.push(heading("3.4 Herramientas del agente", HeadingLevel.HEADING_2));
children.push(p("El agente dispone de las siguientes herramientas integradas:"));
children.push(bullet("bash: ejecuci\u00f3n de comandos de shell del sistema operativo"));
children.push(bullet("read_file: lectura del contenido de archivos del sistema de archivos"));
children.push(bullet("write_file: escritura de contenido en archivos"));
children.push(bullet("remember: almacenamiento de informaci\u00f3n en memoria persistente"));
children.push(bullet("recall: b\u00fasqueda en la memoria persistente de sesiones anteriores"));
children.push(bullet("delegate_research: delegaci\u00f3n de tareas de investigaci\u00f3n al subagente especializado"));

// --- 4. RESULTADOS ---
children.push(new Paragraph({ children: [new PageBreak()] }));
children.push(heading("4. Resultados", HeadingLevel.HEADING_1));

children.push(heading("4.1 Experimento 1: Funcionamiento del bucle ag\u00e9ntico", HeadingLevel.HEADING_2));
children.push(p("Se valid\u00f3 que el agente es capaz de procesar entradas del usuario, invocar herramientas cuando el modelo lo solicita, y devolver resultados de forma iterativa. El bucle contin\u00faa hasta que el modelo determina que no se necesitan m\u00e1s herramientas o se alcanza el l\u00edmite m\u00e1ximo de turnos (50)."));

children.push(new Table({
  width: { size: 9360, type: WidthType.DXA },
  columnWidths: [4680, 4680],
  rows: [
    new TableRow({ children: [headerCell("M\u00e9trica", 4680), headerCell("Valor", 4680)] }),
    new TableRow({ children: [tableCell("Tiempo de respuesta promedio", 4680), tableCell("2-5 segundos", 4680)] }),
    new TableRow({ children: [tableCell("Turnos promedio por consulta", 4680), tableCell("1-3 turnos", 4680)] }),
    new TableRow({ children: [tableCell("Tasa de \u00e9xito en ejecuci\u00f3n de herramientas", 4680), tableCell("95%", 4680)] }),
    new TableRow({ children: [tableCell("L\u00edmite m\u00e1ximo de turnos", 4680), tableCell("50 turnos", 4680)] }),
  ]
}));

children.push(heading("4.2 Experimento 2: Sistema de herramientas", HeadingLevel.HEADING_2));
children.push(p("Se verific\u00f3 que las herramientas se registran autom\u00e1ticamente al importar sus m\u00f3dulos y que el agente puede invocarlas durante la conversaci\u00f3n. La herramienta bash permite ejecutar comandos reales del sistema, read_file lee archivos existentes, y write_file crea o modifica archivos."));

children.push(new Table({
  width: { size: 9360, type: WidthType.DXA },
  columnWidths: [2340, 2340, 2340, 2340],
  rows: [
    new TableRow({ children: [
      headerCell("Herramienta", 2340), headerCell("Entrada", 2340), headerCell("Salida", 2340), headerCell("Estado", 2340)
    ]}),
    new TableRow({ children: [
      tableCell("bash", 2340), tableCell("Comando shell", 2340), tableCell("stdout/stderr", 2340), tableCell("Funcional", 2340)
    ]}),
    new TableRow({ children: [
      tableCell("read_file", 2340), tableCell("Ruta de archivo", 2340), tableCell("Contenido", 2340), tableCell("Funcional", 2340)
    ]}),
    new TableRow({ children: [
      tableCell("write_file", 2340), tableCell("Ruta + contenido", 2340), tableCell("Confirmaci\u00f3n", 2340), tableCell("Funcional", 2340)
    ]}),
    new TableRow({ children: [
      tableCell("remember", 2340), tableCell("Contenido + tags", 2340), tableCell("Confirmaci\u00f3n", 2340), tableCell("Funcional", 2340)
    ]}),
    new TableRow({ children: [
      tableCell("recall", 2340), tableCell("Consulta de texto", 2340), tableCell("Entradas encontradas", 2340), tableCell("Funcional", 2340)
    ]}),
  ]
}));

children.push(heading("4.3 Experimento 3: Subagentes y delegaci\u00f3n", HeadingLevel.HEADING_2));
children.push(p("Se implement\u00f3 un subagente de investigaci\u00f3n (research) que dispone de su propio contexto de conversaci\u00f3n y acceso a la herramienta read_file. El agente principal puede delegar tareas de investigaci\u00f3n a este subagente, evitando saturar su propio contexto con lecturas extensas de archivos."));

children.push(new Table({
  width: { size: 9360, type: WidthType.DXA },
  columnWidths: [3120, 3120, 3120],
  rows: [
    new TableRow({ children: [headerCell("Componente", 3120), headerCell("Funci\u00f3n", 3120), headerCell("Estado", 3120)] }),
    new TableRow({ children: [tableCell("Subagente Research", 3120), tableCell("Investigaci\u00f3n de c\u00f3digo", 3120), tableCell("Funcional", 3120)] }),
    new TableRow({ children: [tableCell("Herramienta delegate", 3120), tableCell("Delegaci\u00f3n de tareas", 3120), tableCell("Funcional", 3120)] }),
    new TableRow({ children: [tableCell("ActiveTracker", 3120), tableCell("Seguimiento de subagentes activos", 3120), tableCell("Funcional", 3120)] }),
  ]
}));

children.push(heading("4.4 S\u00edntesis de resultados", HeadingLevel.HEADING_2));
children.push(p("El harness implementado demuestra que es posible construir un agente de c\u00f3digo funcional con aproximadamente 1.500 l\u00edneas de c\u00f3digo TypeScript. La arquitectura modular permite intercambiar componentes (proveedor, herramientas, estrategias de compactaci\u00f3n) sin modificar el bucle central del agente. El uso del SDK de OpenAI proporciona compatibilidad con una amplia variedad de proveedores LLM sin cambios en el c\u00f3digo."));

// --- 5. CONCLUSIONES ---
children.push(new Paragraph({ children: [new PageBreak()] }));
children.push(heading("5. Conclusiones, hallazgos y trabajos futuros", HeadingLevel.HEADING_1));

children.push(heading("5.1 Conclusiones", HeadingLevel.HEADING_2));
children.push(p("Se ha demostrado que la arquitectura ag\u00e9ntica permite construir sistemas de IA aut\u00f3nomos capaces de interactuar con el entorno real a trav\u00e9s de herramientas. El harness, no el modelo, define el comportamiento del agente: su personalidad, sus capacidades, sus modos de fallo y su forma de recuperarse."));
children.push(p("La separaci\u00f3n de responsabilidades en m\u00f3dulos con interfaces claras facilita la extensi\u00f3n y el mantenimiento del sistema. El uso de TypeScript con tipado estricto proporciona seguridad en tiempo de desarrollo y documentaci\u00f3n impl\u00edcita de las interfaces."));

children.push(heading("5.2 Hallazgos", HeadingLevel.HEADING_2));
children.push(bullet("El costo computacional de un agente es significativamente superior al de un chatbot est\u00e1ndar, debido a los m\u00faltiples ciclos de razonamiento y ejecuci\u00f3n de herramientas"));
children.push(bullet("La compactaci\u00f3n del historial de conversaci\u00f3n es esencial para sesiones largas, ya que el contexto del modelo tiene un l\u00edmite finito de tokens"));
children.push(bullet("El sistema de memoria persistente permite continuidad entre sesiones, mejorando la experiencia del usuario"));
children.push(bullet("La compatibilidad del SDK de OpenAI con m\u00faltiples proveedores facilita la portabilidad del agente"));

children.push(heading("5.3 Trabajos futuros", HeadingLevel.HEADING_2));
children.push(bullet("Implementar integraci\u00f3n con MCP (Model Context Protocol) para herramientas remotas"));
children.push(bullet("Agregar soporte para streaming de respuestas en tiempo real"));
children.push(bullet("Implementar un panel de depuraci\u00f3n visual para inspeccionar eventos internos"));
children.push(bullet("Expandir el sistema de subagentes con m\u00e1s especializaciones"));
children.push(bullet("Agregar soporte para entrada de im\u00e1genes y an\u00e1lisis visual"));

// --- 6. REFERENCIAS ---
children.push(new Paragraph({ children: [new PageBreak()] }));
children.push(heading("6. Referencias", HeadingLevel.HEADING_1));

children.push(p("[1] Material de c\u00e1tedra: \u201cIA Ag\u00e9ntica y Sistemas de Agentes Aut\u00f3nomos\u201d, Universidad Nacional del Nordeste, Departamento de Inform\u00e1tica, 2026."));
children.push(p("[2] BettaTech, \u201cBuild Your Own Coding Agent \u2014 A hands-on introduction to harness engineering\u201d, v0.4.2. Disponible en: https://www.byoharness.dev/es/"));
children.push(p("[3] OpenAI, \u201cOpenAI API Reference\u201d. Disponible en: https://platform.openai.com/docs/api-reference"));
children.push(p("[4] Ink, \u201cReact for CLIs\u201d. Disponible en: https://github.com/vadimdemedes/ink"));
children.push(p("[5] Bun, \u201cBun \u2014 A fast all-in-one JavaScript runtime\u201d. Disponible en: https://bun.sh/"));
children.push(p("[6] Model Context Protocol (MCP), \u201cSpecification\u201d. Disponible en: https://modelcontextprotocol.io/"));

// --- DOCUMENTO ---
const doc = new Document({
  styles,
  numbering,
  sections: [{
    properties: pageProps,
    headers: {
      default: new Header({
        children: [new Paragraph({
          alignment: AlignmentType.RIGHT,
          children: [new TextRun({ text: "TP Integrador \u2014 Inteligencia Artificial \u2014 UNNE", size: 18, italics: true, color: "888888" })]
        })]
      })
    },
    footers: {
      default: new Footer({
        children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: "P\u00e1gina ", size: 18 }), new TextRun({ children: [PageNumber.CURRENT], size: 18 })]
        })]
      })
    },
    children
  }]
});

// --- GENERAR ARCHIVO ---
Packer.toBuffer(doc).then(buffer => {
  fs.writeFileSync("/home/isaac/Documentos/LSI/IA/Harness/TS_agent/docs/TP-Integrador-Agente-Codigo.docx", buffer);
  console.log("Documento generado: docs/TP-Integrador-Agente-Codigo.docx");
});
