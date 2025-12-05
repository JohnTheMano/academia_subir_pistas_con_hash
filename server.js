const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const app = express();


// Carpeta de uploads
const uploadFolder = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadFolder)) fs.mkdirSync(uploadFolder);

// Configuración de multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadFolder),
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + "-" + file.originalname;
    cb(null, uniqueName);
  }
});
const upload = multer({ storage });

// Para leer y escribir registros
const registrosFile = path.join(__dirname, "registros.json");
function leerRegistros() {
  if (!fs.existsSync(registrosFile)) return [];
  return JSON.parse(fs.readFileSync(registrosFile));
}
function guardarRegistros(registros) {
  fs.writeFileSync(registrosFile, JSON.stringify(registros, null, 2));
}

// Servir archivos estáticos (index.html, CSS, JS)
app.use(express.static(__dirname));
app.use("/uploads", express.static(uploadFolder));

// Subida de archivos
app.post("/subir", upload.single("archivo"), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Archivo no recibido" });

    const registros = leerRegistros();
    const alumno = req.body.alumno || "Sin nombre";

    // Evitar duplicados exactos (mismo nombre de archivo)
    const yaExiste = registros.find(r => r.archivo_guardado === req.file.filename);
    if (yaExiste) {
      return res.status(400).json({ mensaje: "Otro alumno ya envió esta misma pista" });
    }

    const nuevoRegistro = {
      alumno,
      fecha: new Date(),
      archivo_guardado: req.file.filename
    };
    registros.push(nuevoRegistro);
    guardarRegistros(registros);

    res.json({ mensaje: "Archivo subido y registrado correctamente", archivo: req.file.originalname });
  } catch (err) {
    console.error("Error en /subir:", err);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});

// Listar registros
app.get("/registros", (req, res) => {
  try {
    const registros = leerRegistros();
    res.json(registros);
  } catch (err) {
    console.error("Error en /registros:", err);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});

// Eliminar archivo y registro
app.delete("/eliminar/:archivo", (req, res) => {
  try {
    const archivo = req.params.archivo;
    let registros = leerRegistros();
    registros = registros.filter(r => r.archivo_guardado !== archivo);
    guardarRegistros(registros);

    // Borrar archivo físico
    const filePath = path.join(uploadFolder, archivo);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    res.json({ mensaje: "Archivo eliminado correctamente" });
  } catch (err) {
    console.error("Error en /eliminar:", err);
    res.status(500).json({ error: "No se pudo eliminar el archivo" });
  }
});

const PORT = process.env.PORT || 3000; // Render asigna el puerto con process.env.PORT
app.listen(PORT, () => {
    console.log(`Servidor iniciado en http://localhost:${PORT}`);
});