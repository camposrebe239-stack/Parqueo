/* ==========================================================
   APP.JS - LOGIN Y REGISTRO
   Proyecto Parqueo Inteligente
   ========================================================== */

const DB_NAME = "ParqueoDB";
const STORE_NAME = "usuarios";
const DB_VERSION = 1;
let db;

/* ====== CONEXIÓN A IndexedDB ====== */
const request = indexedDB.open(DB_NAME, DB_VERSION);

request.onupgradeneeded = (e) => {
  db = e.target.result;
  if (!db.objectStoreNames.contains(STORE_NAME)) {
    db.createObjectStore(STORE_NAME, { keyPath: "id" });
  }
};

request.onsuccess = (e) => {
  db = e.target.result;
  console.log("✅ Base de datos abierta correctamente.");
};

request.onerror = (e) => {
  console.error("❌ Error al abrir la base de datos:", e.target.error);
};

/* ====== FUNCIONES AUXILIARES ====== */
function mostrarMensaje(mensaje, tipo = "info") {
  const msg = document.createElement("div");
  msg.className = `mensaje-box ${tipo}`;
  msg.textContent = mensaje;
  document.body.appendChild(msg);
  setTimeout(() => msg.remove(), 3000);
}

function capitalizarPalabra(texto) {
  if (!texto) return "";
  return texto.charAt(0).toUpperCase() + texto.slice(1).toLowerCase();
}

function validarPassword(pass) {
  const regex =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

  return regex.test(pass);
}

/* ====== VALIDACIONES EN TIEMPO REAL ====== */
document.addEventListener("DOMContentLoaded", () => {
  document
    .querySelectorAll('input[name="nombre"], input[name="apellido1"], input[name="apellido2"]')
    .forEach((input) => {
      input.addEventListener("input", (e) => {
        e.target.value = e.target.value
          .replace(/[^a-zA-ZÁÉÍÓÚáéíóúÑñ\s]/g, "")
          .toLowerCase();
        e.target.value = capitalizarPalabra(e.target.value);
      });
    });

  document.querySelector('input[name="id"]').addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/\D/g, "").slice(0, 9);
  });

  document.querySelector('input[name="cel"]').addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/\D/g, "").slice(0, 8);
  });

  document.querySelector('input[name="email"]').addEventListener("input", (e) => {
    e.target.value = e.target.value.toLowerCase();
  });
});

/* ====== FUNCIONES IndexedDB ====== */
function guardarUsuario(usuario) {
  const tx = db.transaction(STORE_NAME, "readwrite");
  const store = tx.objectStore(STORE_NAME);
  store.add(usuario);
  tx.oncomplete = () => console.log("🟢 Usuario guardado");
  tx.onerror = () => mostrarMensaje("❌ Error al guardar usuario.", "error");
}

function obtenerUsuarioPorId(id) {
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(id);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

function listarUsuarios() {
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const usuarios = [];
    store.openCursor().onsuccess = (e) => {
      const cursor = e.target.result;
      if (cursor) {
        usuarios.push(cursor.value);
        cursor.continue();
      } else resolve(usuarios);
    };
  });
}

/* ====== REGISTRAR USUARIO ====== */
async function registrar(e) {
  if (e) e.preventDefault();

  const nombre = document.querySelector('input[name="nombre"]').value.trim();
  const apellido1 = document.querySelector('input[name="apellido1"]').value.trim();
  const apellido2 = document.querySelector('input[name="apellido2"]').value.trim();
  const id = document.querySelector('input[name="id"]').value.trim();
  const cel = document.querySelector('input[name="cel"]').value.trim();
  const email = document.querySelector('input[name="email"]').value.trim();
  const password = document.querySelector('.registro input[name="password"]').value.trim();

  if (!nombre || !apellido1 || !apellido2 || !id || !cel || !email || !password) {
    mostrarMensaje("⚠️ Todos los campos son obligatorios.", "error");
    return;
  }

  if (id.length !== 9) {
    mostrarMensaje("⚠️ El ID debe tener 9 dígitos exactos.", "error");
    return;
  }

  if (cel.length !== 8) {
    mostrarMensaje("⚠️ El teléfono debe tener 8 dígitos exactos.", "error");
    return;
  }

  if (!validarPassword(password)) {
    mostrarMensaje("🔐 La contraseña debe tener al menos 10 caracteres, incluyendo mayúscula, minúscula, número y símbolo.", "error");
    return;
  }

  const usuario = (nombre.charAt(0) + apellido1 + apellido2.charAt(0)).toUpperCase();

  const existe = await obtenerUsuarioPorId(id);
  if (existe) {
    mostrarMensaje("🚫 El ID ya está registrado.", "error");
    return;
  }

  const nuevoUsuario = { id, nombre, apellido1, apellido2, cel, email, usuario, password };
  guardarUsuario(nuevoUsuario);
  mostrarMensaje(`✅ Cuenta creada. Tu usuario es: ${usuario}`, "exito");

  document.querySelector('.registro form').reset();
}

/* ====== LOGIN ====== */
async function login(e) {
  if (e) e.preventDefault();

  const usuarioInput = document.querySelector('.login input[name="usuario"]').value.trim().toUpperCase();
  const passwordInput = document.querySelector('.login input[name="password"]').value.trim();

  const usuarios = await listarUsuarios();
  const encontrado = usuarios.find(
    (u) => u.usuario === usuarioInput && u.password === passwordInput
  );

  if (encontrado) {
    mostrarMensaje(`✅ Bienvenido ${encontrado.nombre}!`, "exito");
    localStorage.setItem("parqueo_user", JSON.stringify(encontrado));
    setTimeout(() => {
      window.location.href = "parqueo.html";
    }, 1500);
  } else {
    mostrarMensaje("🚫 Usuario o contraseña incorrectos.", "error");
  }
}

/* ====== MENSAJES ESTILO ====== */
const style = document.createElement("style");
style.textContent = `
.mensaje-box {
  position: fixed;
  top: 20px;
  right: 20px;
  padding: 14px 18px;
  border-radius: 10px;
  font-weight: bold;
  color: #fff;
  z-index: 9999;
  animation: fadeIn 0.3s ease;
}
.mensaje-box.info { background: #4a00e0; }
.mensaje-box.exito { background: #22c55e; }
.mensaje-box.error { background: #ef4444; }
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}`;
document.head.appendChild(style);
