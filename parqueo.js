
// Mostrar usuario y fecha en el header
const user = JSON.parse(localStorage.getItem("parqueo_user"));
if (user) {
  document.getElementById("user").textContent =
    `${user.nombre} ${user.apellido1}`;
}
document.getElementById("fecha").textContent =
  new Date().toLocaleDateString("es-CR");

/* -----------------------------------------------------
   1. Clase EspacioParqueo
   ----------------------------------------------------- */
class EspacioParqueo {
  constructor(codigo) {
    this.codigo = codigo;
    this.ocupado = false;
    this.placa = "";
    this.entrada = "";
    this.mensual = false;
  }
}

/* -----------------------------------------------------
   2. Clase Tarifas
   ----------------------------------------------------- */
class Tarifas {
  static calcular(horasTotales, mensual) {
    if (mensual) {
      const total = 20000;
      return Tarifas.desglosar(total);
    }

    let total = 0;

    if (horasTotales <= 1) total = 1000;
    else if (horasTotales > 1 && horasTotales < 3) total = 1000 * Math.ceil(horasTotales);
    else if (horasTotales >= 3 && horasTotales < 4) total = 2500;
    else if (horasTotales >= 4 && horasTotales < 24) total = 3500;
    else total = 3500;

    return Tarifas.desglosar(total);
  }

  static desglosar(total) {
    const subtotal = (total / 1.13).toFixed(2);
    const iva = (total - subtotal).toFixed(2);
    return { subtotal, iva, total: total.toFixed(2) };
  }
}

/* -----------------------------------------------------
   3. Clase TicketParqueo
   ----------------------------------------------------- */
class TicketParqueo {
  constructor(espacio, placa, entrada, salida, datosTarifa) {
    this.espacio = espacio;
    this.placa = placa;
    this.entrada = entrada;
    this.salida = salida;
    this.subtotal = datosTarifa.subtotal;
    this.iva = datosTarifa.iva;
    this.total = datosTarifa.total;
    this.fecha = new Date().toLocaleDateString();
  }

  imprimir() {
    const win = window.open("", "_blank", "width=400,height=600");

    win.document.write(`
      <html>
      <head>
        <title>Tiquete de Parqueo</title>
        <style>
          body { font-family: Arial; padding: 20px; background: #f5f5f5; }
          .box { background:#fff; padding:20px; border-radius:12px;
                 box-shadow:0 4px 12px rgba(0,0,0,.15); }
          h2 { text-align:center; }
          p { margin:6px 0; font-size:1rem; }
          .total { margin-top:12px; font-size:1.3rem; font-weight:bold; }
        </style>
      </head>
      <body>
        <div class="box">
          <h2>Parqueo RBk</h2>
          <p><strong>Fecha:</strong> ${this.fecha}</p>
          <p><strong>Espacio:</strong> ${this.espacio}</p>
          <p><strong>Placa:</strong> ${this.placa}</p>
          <p><strong>Entrada:</strong> ${this.entrada}</p>
          <p><strong>Salida:</strong> ${this.salida}</p>

          <hr>
          <p><strong>Subtotal:</strong> ₡${this.subtotal}</p>
          <p><strong>IVA:</strong> ₡${this.iva}</p>
          <p class="total">TOTAL: ₡${this.total}</p>

          <p style="text-align:center;margin-top:10px;">
            ¡Gracias por su visita! 😊
          </p>
        </div>

        <script>window.onload = () => window.print();</script>
      </body>
      </html>
    `);

    win.document.close();
  }
}

/* -----------------------------------------------------
   4. Clase Parqueo
   ----------------------------------------------------- */
class Parqueo {
  constructor() {
    this.espacios = {};
    this.crearEspacios();
  }

  crearEspacios() {
    const sectores = { i: 6, c: 8, d: 6, f: 4 };

    for (let s in sectores) {
      for (let n = 1; n <= sectores[s]; n++) {
        const codigo = `${s}-${String(n).padStart(2, "0")}`;
        this.espacios[codigo] = new EspacioParqueo(codigo);
      }
    }
  }

  ocupar(codigo, placa, mensual) {
    const esp = this.espacios[codigo];
    esp.ocupado = true;
    esp.placa = placa;
    esp.mensual = mensual;
    esp.entrada = new Date().toLocaleTimeString();
  }

  liberar(codigo) {
    const esp = this.espacios[codigo];

    const entrada = convertirHora(esp.entrada);
    const salida = new Date();
    const minutos = (salida - entrada) / 60000;
    const horas = minutos / 60;

    const tarifa = Tarifas.calcular(horas, esp.mensual);

    const ticket = new TicketParqueo(
      esp.codigo,
      esp.placa,
      esp.entrada,
      salida.toLocaleTimeString(),
      tarifa
    );

    ticket.imprimir();

    esp.ocupado = false;
    esp.placa = "";
    esp.entrada = "";
    esp.mensual = false;
  }
}

/* -----------------------------------------------------
   5. Inicializar
   ----------------------------------------------------- */
const sistema = new Parqueo();

/* -----------------------------------------------------
   6. Render DOM
   ----------------------------------------------------- */
function render() {
  document.querySelectorAll(".espacio").forEach(div => {
    const cod = div.dataset.code;
    const esp = sistema.espacios[cod];

    div.classList.toggle("ocupado", esp.ocupado);
    div.innerHTML = esp.ocupado ? `${cod}<br>🚗 Ocupado` : `${cod}<br>Libre`;

    div.onclick = () => abrirModal(cod);
  });

  const ocupados = Object.values(sistema.espacios).filter(e => e.ocupado).length;
  document.getElementById("ocupados").textContent = ocupados;
  document.getElementById("disponibles").textContent =
    Object.keys(sistema.espacios).length - ocupados;
}

render();

/* -----------------------------------------------------
   7. Modal
   ----------------------------------------------------- */
const modalDOM = document.getElementById("modal");
let actual = "";

function abrirModal(codigo) {
  actual = codigo;
  const esp = sistema.espacios[codigo];

  document.getElementById("modal-title").textContent =
    esp.ocupado ? `Registrar salida de ${codigo}` : `Registrar entrada en ${codigo}`;

  document.getElementById("form-entrada").classList.toggle("oculto", esp.ocupado);
  document.getElementById("form-salida").classList.toggle("oculto", !esp.ocupado);

  if (esp.ocupado) {
    document.getElementById("detalle-salida").textContent =
      `Placa: ${esp.placa}\nEntrada: ${esp.entrada}`;
  }

  modalDOM.classList.remove("oculto");
}

document.getElementById("btn-guardar").onclick = () => {
  const placa = document.getElementById("placa").value.toUpperCase();
  const mensual = document.getElementById("mensual").checked;

  if (!placa) return alert("Ingrese placa");

  sistema.ocupar(actual, placa, mensual);
  cerrarModal();
  render();
};

document.getElementById("btn-salir").onclick = () => {
  sistema.liberar(actual);
  cerrarModal();
  render();
};

function cerrarModal() {
  modalDOM.classList.add("oculto");
  document.getElementById("placa").value = "";
  document.getElementById("mensual").checked = false;
}

/* -----------------------------------------------------
   8. Conversión de hora
   ----------------------------------------------------- */
function convertirHora(horaString) {
  const fecha = new Date();
  fecha.setHours(...horaString.match(/\d+/g));
  return fecha;
}

/* -----------------------------------------------------
   9. Logout
   ----------------------------------------------------- */
document.getElementById("logout").onclick = () => {
  localStorage.removeItem("parqueo_user");
  window.location.href = "index.html";
};
