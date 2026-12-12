[English](README.md) | [日本語](README.ja.md) | [简体中文](README.zh.md) | [한국어](README.ko.md) | **Español** | [Português (Brasil)](README.pt-BR.md)

# UI Sounds

Efectos de sonido para las acciones principales de Obsidian, así como Mac y Windows reproducen un sonido en los eventos del sistema.
El plugin trae sus propios sonidos. No usa los sonidos del sistema de tu computadora.

| Acción | Activada de forma predeterminada | Cuándo suena |
| --- | --- | --- |
| Crear | Sí | Al crear una nota o carpeta |
| Eliminar | Sí | Al mover una nota o carpeta a la papelera |
| Mover o renombrar | Sí | Al arrastrar un archivo a otra carpeta o renombrarlo |
| Completar | Sí | Al marcar una casilla |
| Portapapeles | Sí | Al copiar texto, un enlace o una referencia de bloque |
| Inicio | Sí | Al abrir la bóveda |
| Cambiar de vista | No | Al abrir una nota o cambiar de pestaña |

Cuando ocurren varias acciones a la vez (al crear una nota, también se abre), solo suena la más importante.
Prioridad: eliminar, crear, mover o renombrar, completar, portapapeles, cambiar de vista.

## Panel de sonidos

Haz clic en el ícono de nota musical abajo a la derecha (en la barra de estado) para silenciar, cambiar el volumen, cambiar el tema o el sonido de cada acción sin abrir la configuración. Mientras está silenciado, el ícono se atenúa y aparece tachado.
Haz clic derecho en el ícono, o usa el botón de engranaje del panel, para ir directo a la configuración.
En el celular, que no tiene barra de estado, usa el comando **Abrir el panel de sonidos**. También hay un comando para silenciar o activar el sonido.

## Configuración

- Silenciar todo, volumen general y tema.
- Para cada acción: activar o desactivar, sonido, escuchar, volumen y un botón para volver al sonido del tema.
  Los sonidos que elijas para una acción se mantienen al cambiar de tema.
- Importa tus propios audios: MP3, WAV, M4A/AAC, FLAC o WebM. Se convierten a MP3, se recortan a 3 segundos y se guardan en una carpeta de la bóveda (`UI Sounds` de forma predeterminada), así se sincronizan con tus otros dispositivos.
  No se pueden importar archivos AIFF ni CAF, incluidos los sonidos del sistema de macOS en `/System/Library/Sounds`. Conviértelos primero a WAV, por ejemplo:
  `afconvert -f WAVE -d LEI16 /System/Library/Sounds/Glass.aiff Glass.wav`
  Eres responsable de tener los derechos de los sonidos que importes.

## Temas

- Standard

## Idiomas

La configuración, el panel y los comandos siguen el idioma de Obsidian: inglés, japonés, chino simplificado, chino tradicional, coreano, francés, alemán, español, portugués (Brasil), italiano, indonesio, turco, ucraniano, vietnamita y ruso. Los demás idiomas se muestran en inglés.
Las traducciones, salvo inglés y japonés, son borradores hechos con IA. Las sugerencias son bienvenidas.

## Licencias

- El código está bajo la licencia MIT. **No se aplica a los sonidos incluidos.**
- Los sonidos incluidos son de [Pixabay](https://pixabay.com/) y se usan conforme a la [Pixabay Content License](https://pixabay.com/service/license-summary/). Consulta [sounds/CREDITS.md](sounds/CREDITS.md) para ver la fuente, el autor y la fecha de descarga de cada sonido.

## Desarrollo

```sh
npm install
npm run sounds -- "<carpeta con las descargas originales>"   # convierte los originales en sounds/ (macOS: usa afconvert)
npm run build
npm test
npm run lint
```

Las descargas originales no se guardan en este repositorio; solo los archivos convertidos de `sounds/`.
