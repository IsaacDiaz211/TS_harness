# Harness para Agente de Código en TypeScript
# Conocido como Dr. Jumba Jookiba

Un harness para agente de código pequeño y modificable, desarrollado en TypeScript con Bun.js, basado en la implementación en Go de `byo-coding-agent/`. Este es un proyecto de aprendizaje que demuestra cómo funcionan internamente los agentes de código.

## Requisitos Previos

- [Bun](https://bun.sh/) v1.0.0 o superior
- [pnpm](https://pnpm.io/) v8.0.0 o superior (opcional, se puede utilizar bun directamente)
- Clave de API de OpenAI

## Instalación

```bash
# Clonar el repositorio
git clone <url-del-repositorio>
cd TS_harness

# Instalar dependencias
pnpm install

# Copiar el archivo de entorno y agregar su clave de API
cp .env.example .env
# Editar .env y configurar OPENAI_API_KEY
```

## Uso

```bash
# Iniciar el harness
bun run start

# Iniciar con el panel de depuración abierto
HARNESS_DEBUG=1 bun run start

# Ejecutar en modo desarrollo (recarga automática ante cambios)
bun run dev

# Ejecutar pruebas
bun test

# Verificación de tipos
bun run typecheck
```

## Comandos Slash

Una vez que el harness está en ejecución, puede utilizar los siguientes comandos:

- `/help` - Mostrar los comandos disponibles
- `/provider [openai]` - Mostrar o cambiar el proveedor de LLM
- `/model [gpt-4o]` - Mostrar o cambiar el modelo
- `/clear` - Limpiar el historial de conversación
- `/tools` - Listar las herramientas disponibles
- `/subagents` - Listar los subagentes
- `/tokens` - Mostrar el uso de tokens
- `/metrics` - Analizar las metricas de la sesion
- `/mcp` - Integración con MCP (próximamente)
- `/debug` - Panel de depuración (próximamente)
- `/exit` - Salir del harness

## Variables de Entorno

Crear un archivo `.env` con la siguiente configuración:

```env
# Obligatoria
OPENAI_API_KEY=sk-...

# Opcionales
# BASE_URL permite utilizar proveedores compatibles con OpenAI (Azure, OpenRouter, Together, etc.)
# Dejar vacío o eliminar para utilizar la API oficial de OpenAI
BASE_URL=
LLM_MODEL=gpt-4o
HARNESS_DEBUG=0
```

### Utilización de Diferentes Proveedores

Dado que el harness emplea el formato del SDK de OpenAI, es posible utilizar cualquier proveedor compatible con OpenAI configurando la variable `BASE_URL`:

| Proveedor | BASE_URL |
|-----------|----------|
| OpenAI (oficial) | (dejar vacío) |
| Azure OpenAI | `https://<recurso>.openai.azure.com/openai/deployments/<despliegue>/v1` |
| OpenRouter | `https://openrouter.ai/api/v1` |
| Together AI | `https://api.together.xyz/v1` |
| Ollama (local) | `http://localhost:11434/v1` |
| LM Studio (local) | `http://localhost:1234/v1` |

## Estructura del Proyecto

```
TS_agent/
├── src/
│   ├── api/              # Tipos de mensajes compartidos
│   ├── provider/         # Interfaz del proveedor LLM + adaptador OpenAI
│   ├── tool/             # Interfaz de herramientas + registro + herramientas integradas
│   ├── agent/            # Bucle del agente (conversación + ejecución de herramientas)
│   ├── subagent/         # Interfaz de subagentes + subagente de investigación
│   ├── compact/          # Estrategias de compactación
│   ├── memory/           # Sistema de memoria persistente
│   ├── mcp/              # Integración con MCP (próximamente)
│   ├── ui/               # Interfaz de terminal basada en Ink
│   ├── commands/         # Registro de comandos slash
│   ├── debug/            # Almacén de eventos de depuración
│   ├── delegate.ts       # Herramienta de delegación
│   └── main.ts           # Punto de entrada
├── tests/                # Archivos de prueba
├── package.json
├── tsconfig.json
├── AGENTS.md             # Documentación de contexto para el agente
└── README.md
```

## Herramientas Disponibles

El harness incluye las siguientes herramientas integradas:

- `bash` - Ejecutar comandos de shell
- `read_file` - Leer el contenido de archivos
- `write_file` - Escribir en archivos
- `remember` - Guardar información en la memoria persistente
- `recall` - Buscar en la memoria persistente
- `delegate_research` - Delegar tareas al subagente de investigación

## Funcionamiento

1. **Bucle del Agente**: El agente procesa la entrada del usuario y puede invocar herramientas cuando es necesario
2. **Herramientas**: Las herramientas se registran automáticamente y pueden ser invocadas por el agente
3. **Subagentes**: Agentes especializados a los que se pueden delegar tareas específicas
4. **Memoria**: Memoria persistente entre sesiones utilizando archivos markdown
5. **Compactación**: Estrategias para gestionar la extensión del historial de conversación

## Extensión del Harness

### Agregar una Nueva Herramienta

Crear un nuevo archivo en `src/tool/`:

```typescript
import { Tool, ToolResult } from './registry';
import { ToolDef } from '../api/types';
import { Default } from './registry';

export class MyTool implements Tool {
  definition(): ToolDef {
    return {
      name: 'my_tool',
      description: 'Descripción de lo que hace esta herramienta',
      inputSchema: {
        param: {
          type: 'string',
          description: 'Descripción del parámetro',
        },
      },
      required: ['param'],
    };
  }

  async execute(input: string): Promise<ToolResult> {
    const { param } = JSON.parse(input);
    // Implementación de la herramienta
    return { result: 'Éxito', isError: false };
  }
}

// Auto-registro
Default.register(new MyTool());
```

### Agregar un Nuevo Subagente

Crear un nuevo archivo en `src/subagent/`:

```typescript
import { Subagent } from './registry';
import { Provider } from '../provider/provider';

export class MySubagent implements Subagent {
  private provider: Provider;

  constructor(provider: Provider) {
    this.provider = provider;
  }

  name(): string {
    return 'my_subagent';
  }

  description(): string {
    return 'Descripción de lo que hace este subagente';
  }

  async run(task: string): Promise<string> {
    // Implementación del subagente
    return 'Resultado';
  }
}
```

## Licencia

MIT
