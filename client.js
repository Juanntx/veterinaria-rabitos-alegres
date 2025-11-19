// client.js

// Variables globales
let clientesDB = JSON.parse(localStorage.getItem('clientesDB')) || [];
let pagosDB = JSON.parse(localStorage.getItem('pagosDB')) || [];
let registrosClientes = JSON.parse(localStorage.getItem('clientesRegistrados')) || [];

// ===== Fecha y hora =====
function obtenerFechaHora() {
    const ahora = new Date();
    const fecha = ahora.toLocaleDateString();
    const hora = ahora.toLocaleTimeString();
    const dias = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
    const dia = dias[ahora.getDay()];
    return {fecha, hora, dia};
}

// ===== Registro de cliente =====
function registrarCliente(nombre, correo, password){
    if(!nombre || !correo || !password) return false;

    const existente = registrosClientes.find(c => c.correo === correo);
    if(existente) {
        alert("Este correo ya está registrado.");
        return false;
    }

    registrosClientes.push({nombre, correo, password});
    localStorage.setItem('clientesRegistrados', JSON.stringify(registrosClientes));
    alert("✅ Registro exitoso!");
    return true;
}

// ===== Login de cliente =====
function loginCliente(correo, password){
    const cliente = registrosClientes.find(c => c.correo === correo && c.password === password);
    if(cliente){
        sessionStorage.setItem('clienteActivo', JSON.stringify(cliente));
        alert(`Bienvenido ${cliente.nombre}`);
        return true;
    } else {
        alert("❌ Correo o contraseña incorrecta.");
        return false;
    }
}

// ===== Registrar acciones del cliente =====
function registrarAccionCliente(accion){
    const cliente = JSON.parse(sessionStorage.getItem('clienteActivo'));
    if(!cliente) return;

    const {fecha,hora,dia} = obtenerFechaHora();
    clientesDB.push({
        nombre: cliente.nombre,
        accion,
        fecha,
        hora,
        dia
    });
    localStorage.setItem('clientesDB', JSON.stringify(clientesDB));
}

// ===== Registrar pagos QR =====
function registrarPago(nombre, monto){
    const {fecha,hora,dia} = obtenerFechaHora();
    pagosDB.push({
        nombre,
        monto,
        fecha,
        hora,
        dia
    });
    localStorage.setItem('pagosDB', JSON.stringify(pagosDB));
    alert("✅ Pago registrado correctamente!");
}

// ===== Función de ejemplo para preguntas IA =====
function registrarPregunta(pregunta, respuesta){
    const accion = `Pregunta IA: "${pregunta}" / Respuesta: "${respuesta}"`;
    registrarAccionCliente(accion);
}

// ===== Mostrar info del cliente activo =====
function mostrarClienteActivo(){
    const cliente = JSON.parse(sessionStorage.getItem('clienteActivo'));
    if(cliente){
        const nombreSpan = document.getElementById('nombreCliente');
        if(nombreSpan) nombreSpan.textContent = cliente.nombre;
    }
}

// ===== Salir =====
function logoutCliente(){
    sessionStorage.removeItem('clienteActivo');
    window.location.reload();
}

// ===== Inicialización =====
document.addEventListener('DOMContentLoaded', () => {
    mostrarClienteActivo();
});
