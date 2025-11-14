Tienda Jarquin Miranda - Paquete completo
========================================

Contenido:
- index.html, style.css, script.js
- manifest.json, service-worker.js
- icons/
- apps_script/server.gs (Apps Script que maneja Sheets y subida a Drive)
- README (este archivo)

IMPORTANTE:
1) Abre apps_script/server.gs y reemplaza:
   - SHEET_ID por el ID de tu Google Sheet
   - FOLDER_ID por el ID de la carpeta de Google Drive donde quieres guardar imágenes
   - SHEET_NAME si tu hoja tiene otro nombre

2) En Google Sheets crea una hoja con encabezados en la fila 1:
   ID | Título | Autor/Categoría | Precio | Imagen | Fecha

3) En Apps Script: Pega server.gs, guarda y desplegar como "Aplicación web":
   - Ejecutar la app como: TU CUENTA
   - Acceso: Cualquiera, incluso anónimo
   - Copia la URL y reemplaza API_URL en index.html (ya contiene el valor que proporcionaste)

4) Subir el ZIP a GitHub y activar GitHub Pages (rama main, carpeta root)

5) Uso del admin:
   - Contraseña por defecto: admin1983
   - Login usa SHA-256 en el navegador (no se envia la contraseña al servidor)
   - Puedes subir imágenes desde el admin: se enviarán al Apps Script y se guardarán en Drive, la URL se guardará en la hoja

Notas de seguridad:
- La contraseña y el hash viven en el frontend; para mayor seguridad usa OAuth o un sistema de autenticación en servidor.
- Si necesitas, puedo ayudarte a configurar OAuth o una capa de autenticación más robusta.

