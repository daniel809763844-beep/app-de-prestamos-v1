// --- CONFIGURACIÓN Y ALMACENAMIENTO LOCAL ---
const NOMBRE_EMPRESA = 'Gestor de Préstamos SRL';
const CONTACTO_EMPRESA = '(809) 555-1234';

const DB = {
    get: (key) => JSON.parse(localStorage.getItem(key)) || [],
    set: (key, data) => localStorage.setItem(key, JSON.stringify(data)),
    remove: (key) => localStorage.removeItem(key)
};

let appData = {
    clientes: [],
    prestamos: [],
    carteras: [],
    movimientos: []
};

// --- FUNCIONES GLOBALES ---
function formatCurrency(amount) {
    return new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP' }).format(amount);
}

function formatDate(dateString) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('es-ES', options);
}

// --- NAVEGACIÓN ---
document.getElementById('menu-toggle').addEventListener('click', function() {
    document.getElementById('nav-lateral').classList.toggle('open');
});

document.querySelectorAll('.nav-btn').forEach(button => {
    button.addEventListener('click', () => {
        const targetView = button.dataset.target;
        
        document.querySelectorAll('.vista-modulo').forEach(view => view.classList.remove('active'));
        document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
        
        document.getElementById(targetView).classList.add('active');
        button.classList.add('active');
        
        if (window.innerWidth <= 768) {
            document.getElementById('nav-lateral').classList.remove('open');
        }

        if (targetView === 'vista-dashboard') updateDashboard();
        if (targetView === 'vista-prestamos') updatePrestamosView();
        if (targetView === 'vista-clientes') renderClientes();
        if (targetView === 'vista-carteras') renderCarteras();
        if (targetView === 'vista-documentos') updateDocumentosView();
        if (targetView === 'vista-finanzas') renderMovimientos();
    });
});

// --- MÓDULO DASHBOARD ---
function updateDashboard() {
    const totalPrestamos = appData.prestamos.length;
    const clientesIds = new Set(appData.prestamos.map(p => p.cliente_id));
    const clientesActivos = clientesIds.size;
    const enMora = appData.prestamos.filter(p => p.estado === 'atrasado').length;
    
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    const cobranzaMes = appData.movimientos
        .filter(m => m.concepto.includes('Pago Préstamo') && new Date(m.fecha).getMonth() === currentMonth && new Date(m.fecha).getFullYear() === currentYear)
        .reduce((sum, m) => sum + parseFloat(m.monto), 0);

    document.getElementById('dash-total-prestamos').textContent = totalPrestamos;
    document.getElementById('dash-clientes-activos').textContent = clientesActivos;
    document.getElementById('dash-en-mora').textContent = enMora;
    document.getElementById('dash-cobranza-mes').textContent = formatCurrency(cobranzaMes);

    const recientes = [...appData.prestamos].sort((a, b) => b.id - a.id).slice(0, 5);
    const tbody = document.getElementById('dash-prestamos-recientes');
    const tarjetasContainer = document.getElementById('dash-prestamos-recientes-tarjetas');
    
    tbody.innerHTML = '';
    tarjetasContainer.innerHTML = '';
    
    if (recientes.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="texto-centro">No hay préstamos recientes.</td></tr>';
        tarjetasContainer.innerHTML = '<p class="mensaje-vacio">No hay préstamos recientes.</p>';
    } else {
        recientes.forEach(p => {
            const cliente = appData.clientes.find(c => c.id === p.cliente_id);
            
            const row = tbody.insertRow();
            row.innerHTML = `
                <td>${cliente ? cliente.nombre : 'N/A'}</td>
                <td>${formatCurrency(p.monto)}</td>
                <td>${formatDate(p.proximo_pago)}</td>
                <td><span class="estado-${p.estado}">${p.estado.charAt(0).toUpperCase() + p.estado.slice(1)}</span></td>
            `;

            const tarjeta = document.createElement('div');
            tarjeta.className = 'tarjeta';
            tarjeta.innerHTML = `
                <div class="tarjeta-header">
                    <div class="tarjeta-titulo">${cliente ? cliente.nombre : 'N/A'}</div>
                    <div class="tarjeta-estado estado-${p.estado}">${p.estado.charAt(0).toUpperCase() + p.estado.slice(1)}</div>
                </div>
                <div class="tarjeta-contenido">
                    <div class="tarjeta-dato">
                        <span class="tarjeta-dato-label">Monto:</span>
                        <span class="tarjeta-dato-valor">${formatCurrency(p.monto)}</span>
                    </div>
                    <div class="tarjeta-dato">
                        <span class="tarjeta-dato-label">Próximo Pago:</span>
                        <span class="tarjeta-dato-valor">${formatDate(p.proximo_pago)}</span>
                    </div>
                </div>
            `;
            tarjetasContainer.appendChild(tarjeta);
        });
    }
}

// --- MÓDULO CLIENTES ---
document.getElementById('cliente-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const nuevoCliente = {
        id: Date.now(), 
        nombre: document.getElementById('cliente-nombre').value,
        dni: document.getElementById('cliente-dni').value,
        telefono: document.getElementById('cliente-telefono').value,
        email: document.getElementById('cliente-email').value,
        direccion: document.getElementById('cliente-direccion').value,
    };

    appData.clientes.push(nuevoCliente);
    DB.set('app_clientes', appData.clientes);

    alert('Cliente registrado con éxito.');
    this.reset();
    renderClientes();
});

function renderClientes() {
    const tbody = document.getElementById('tabla-clientes');
    const mensajeVacio = document.getElementById('mensaje-vacio-clientes');
    const tarjetasContainer = document.getElementById('tabla-clientes-tarjetas');
    
    tbody.innerHTML = '';
    tarjetasContainer.innerHTML = '';

    if (appData.clientes.length === 0) {
        mensajeVacio.style.display = 'block';
        tarjetasContainer.innerHTML = '<p class="mensaje-vacio">No hay clientes registrados.</p>';
        return;
    }
    mensajeVacio.style.display = 'none';
    
    appData.clientes.forEach(cliente => {
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${cliente.nombre}</td>
            <td>${cliente.dni}</td>
            <td>${cliente.telefono}</td>
            <td>${cliente.email}</td>
            <td class="acciones">
                <button class="boton boton-peligro boton-pequeno" onclick="eliminarCliente(${cliente.id})">Eliminar</button>
            </td>
        `;
    });
    
    appData.clientes.forEach(cliente => {
        const tarjeta = document.createElement('div');
        tarjeta.className = 'tarjeta';
        tarjeta.innerHTML = `
            <div class="tarjeta-header">
                <div class="tarjeta-titulo">${cliente.nombre}</div>
            </div>
            <div class="tarjeta-contenido">
                <div class="tarjeta-dato">
                    <span class="tarjeta-dato-label">DNI:</span>
                    <span class="tarjeta-dato-valor">${cliente.dni}</span>
                </div>
                <div class="tarjeta-dato">
                    <span class="tarjeta-dato-label">Teléfono:</span>
                    <span class="tarjeta-dato-valor">${cliente.telefono}</span>
                </div>
                <div class="tarjeta-dato">
                    <span class="tarjeta-dato-label">Email:</span>
                    <span class="tarjeta-dato-valor">${cliente.email}</span>
                </div>
            </div>
            <div class="tarjeta-acciones">
                <button class="boton boton-peligro boton-pequeno" onclick="eliminarCliente(${cliente.id})">
                    <i class="fas fa-trash"></i> Eliminar
                </button>
            </div>
        `;
        tarjetasContainer.appendChild(tarjeta);
    });
}

function eliminarCliente(id) {
    if (confirm('¿Estás seguro? Si el cliente tiene préstamos asociados, no se eliminará.')) {
        const prestamosAsociados = appData.prestamos.filter(p => p.cliente_id === id);
        
        if (prestamosAsociados.length > 0) {
            alert('No se puede eliminar el cliente porque tiene préstamos asociados.');
            return;
        }

        appData.clientes = appData.clientes.filter(c => c.id !== id);
        DB.set('app_clientes', appData.clientes);
        renderClientes();
    }
}

// --- MÓDULO PRÉSTAMOS ---
let prestamoSeleccionadoId = null;

function updatePrestamosView() {
    renderPrestamos();
    
    const clienteSelect = document.getElementById('prestamo-cliente');
    clienteSelect.innerHTML = '<option value="">Selecciona un cliente...</option>';
    appData.clientes.forEach(c => clienteSelect.innerHTML += `<option value="${c.id}">${c.nombre}</option>`);

    const carteraSelect = document.getElementById('prestamo-cartera');
    carteraSelect.innerHTML = '<option value="">Selecciona una cartera...</option>';
    appData.carteras.forEach(c => carteraSelect.innerHTML += `<option value="${c.id}">${c.nombre}</option>`);
    
    if (window.innerWidth <= 768) {
        document.getElementById('btn-flotante-nuevo-prestamo').style.display = 'flex';
        document.getElementById('btn-flotante-nuevo-prestamo').onclick = function() {
            document.getElementById('vista-prestamos').scrollIntoView({ behavior: 'smooth' });
            document.getElementById('prestamo-form').scrollIntoView({ behavior: 'smooth' });
        };
    } else {
        document.getElementById('btn-flotante-nuevo-prestamo').style.display = 'none';
    }
}

document.getElementById('prestamo-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const clienteId = parseInt(document.getElementById('prestamo-cliente').value);
    const carteraId = document.getElementById('prestamo-cartera').value;
    const monto = parseFloat(document.getElementById('prestamo-monto').value);
    const tasaMensual = parseFloat(document.getElementById('prestamo-tasa').value) / 100;
    const plazoMeses = parseInt(document.getElementById('prestamo-plazo').value);
    const frecuencia = document.getElementById('prestamo-frecuencia').value;
    const porcentajeMora = parseFloat(document.getElementById('prestamo-mora').value) / 100;

    const tasaDecimal = tasaMensual;
    const cuotaMensual = (monto * tasaDecimal) / (1 - Math.pow(1 + tasaDecimal, -plazoMeses));
    
    let divisor = 1;
    if (frecuencia === 'quincenal') divisor = 2;
    if (frecuencia === 'semanal') divisor = 4; 

    const cuotaFinal = cuotaMensual / divisor;

    let diasFrecuencia = 30;
    if (frecuencia === 'semanal') diasFrecuencia = 7;
    if (frecuencia === 'quincenal') diasFrecuencia = 15;

    const nuevoPrestamo = {
        id: Date.now(),
        cliente_id: clienteId,
        cartera_id: carteraId,
        monto: monto,
        tasa_mensual: tasaMensual * 100,
        plazo: plazoMeses,
        frecuencia: frecuencia,
        porcentaje_mora: porcentajeMora * 100,
        cuota: cuotaFinal,
        saldo: monto,
        fecha_inicio: new Date().toISOString(),
        proximo_pago: new Date(Date.now() + diasFrecuencia * 24 * 60 * 60 * 1000).toISOString(),
        estado: 'activo'
    };

    appData.prestamos.push(nuevoPrestamo);
    DB.set('app_prestamos', appData.prestamos);

    alert('Préstamo creado con éxito.');
    this.reset();
    renderPrestamos();
});

function renderPrestamos() {
    const tbody = document.getElementById('cuerpo-tabla-prestamos');
    const mensajeVacio = document.getElementById('mensaje-vacio-prestamos');
    const tarjetasContainer = document.getElementById('cuerpo-tabla-prestamos-tarjetas');
    
    tbody.innerHTML = '';
    tarjetasContainer.innerHTML = '';

    if (appData.prestamos.length === 0) {
        mensajeVacio.style.display = 'block';
        tarjetasContainer.innerHTML = '<p class="mensaje-vacio">No hay préstamos registrados.</p>';
        return;
    }
    mensajeVacio.style.display = 'none';

    appData.prestamos.forEach(p => {
        const cliente = appData.clientes.find(c => c.id === p.cliente_id);
        
        let factor = 1;
        if (p.frecuencia === 'quincenal') factor = 2;
        if (p.frecuencia === 'semanal') factor = 4;
        const totalCuotas = p.plazo * factor;

        let cuotasRestantes = 0;
        if (p.saldo > 0) {
            cuotasRestantes = Math.ceil(p.saldo / p.cuota);
        }

        const row = tbody.insertRow();
        row.dataset.prestamoId = p.id;
        
        row.innerHTML = `
            <td>${cliente ? cliente.nombre : 'N/A'}</td>
            <td>${formatCurrency(p.monto)}</td>
            <td>${formatCurrency(p.cuota)}</td>
            <td>${formatCurrency(p.saldo)}</td>
            <td style="text-align:center;">${totalCuotas}</td>
            <td style="text-align:center; font-weight:bold;">${cuotasRestantes}</td>
            <td>${formatDate(p.proximo_pago)}</td>
            <td><span class="estado-${p.estado}">${p.estado.charAt(0).toUpperCase() + p.estado.slice(1)}</span></td>
            <td class="acciones">
                <button class="boton boton-exito boton-pequeno" onclick="event.stopPropagation(); pagarCuota(${p.id})">Pagar Cuota</button>
                <button class="boton boton-peligro boton-pequeno" onclick="event.stopPropagation(); eliminarPrestamo(${p.id})">Eliminar</button>
            </td>
        `;
    });
    
    appData.prestamos.forEach(p => {
        const cliente = appData.clientes.find(c => c.id === p.cliente_id);
        
        let factor = 1;
        if (p.frecuencia === 'quincenal') factor = 2;
        if (p.frecuencia === 'semanal') factor = 4;
        const totalCuotas = p.plazo * factor;

        let cuotasRestantes = 0;
        if (p.saldo > 0) {
            cuotasRestantes = Math.ceil(p.saldo / p.cuota);
        }

        const tarjeta = document.createElement('div');
        tarjeta.className = 'tarjeta';
        tarjeta.dataset.prestamoId = p.id;
        tarjeta.innerHTML = `
            <div class="tarjeta-header">
                <div class="tarjeta-titulo">${cliente ? cliente.nombre : 'N/A'}</div>
                <div class="tarjeta-estado estado-${p.estado}">${p.estado.charAt(0).toUpperCase() + p.estado.slice(1)}</div>
            </div>
            <div class="tarjeta-contenido">
                <div class="tarjeta-dato">
                    <span class="tarjeta-dato-label">Monto:</span>
                    <span class="tarjeta-dato-valor">${formatCurrency(p.monto)}</span>
                </div>
                <div class="tarjeta-dato">
                    <span class="tarjeta-dato-label">Cuota:</span>
                    <span class="tarjeta-dato-valor">${formatCurrency(p.cuota)}</span>
                </div>
                <div class="tarjeta-dato">
                    <span class="tarjeta-dato-label">Saldo:</span>
                    <span class="tarjeta-dato-valor">${formatCurrency(p.saldo)}</span>
                </div>
                <div class="tarjeta-dato">
                    <span class="tarjeta-dato-label">Cant. Cuotas:</span>
                    <span class="tarjeta-dato-valor">${totalCuotas}</span>
                </div>
                <div class="tarjeta-dato" style="background-color: #f8f9fa; padding: 4px; border-radius: 4px; margin-top:5px;">
                    <span class="tarjeta-dato-label" style="color:var(--color-primario); font-weight:bold;">Restantes:</span>
                    <span class="tarjeta-dato-valor" style="font-weight:bold; color:var(--color-texto);">${cuotasRestantes}</span>
                </div>
                <div class="tarjeta-dato">
                    <span class="tarjeta-dato-label">Próximo Pago:</span>
                    <span class="tarjeta-dato-valor">${formatDate(p.proximo_pago)}</span>
                </div>
            </div>
            <div class="tarjeta-acciones">
                <button class="boton boton-exito boton-pequeno" onclick="event.stopPropagation(); pagarCuota(${p.id})">
                    <i class="fas fa-money-bill-wave"></i> Pagar Cuota
                </button>
                <button class="boton boton-peligro boton-pequeno" onclick="event.stopPropagation(); eliminarPrestamo(${p.id})">
                    <i class="fas fa-trash"></i> Eliminar
                </button>
            </div>
        `;
        
        tarjeta.addEventListener('click', function() {
            mostrarDetallesPrestamo(p.id);
        });
        
        tarjetasContainer.appendChild(tarjeta);
    });
}

document.getElementById('tabla-prestamos').addEventListener('click', function(event) {
    if (event.target.closest('.acciones')) return;
    const row = event.target.closest('tr');
    if (row && row.dataset.prestamoId) {
        const prestamoId = parseInt(row.dataset.prestamoId, 10);
        mostrarDetallesPrestamo(prestamoId);
    }
});

// --- HISTORIAL DE PAGOS ---
function mostrarDetallesPrestamo(prestamoId) {
    const prestamo = appData.prestamos.find(p => p.id === prestamoId);
    if (!prestamo) {
        alert('Error: Préstamo no encontrado.');
        return;
    }

    const cliente = appData.clientes.find(c => c.id === prestamo.cliente_id);
    if (!cliente) {
        alert('Error: Cliente no encontrado para este préstamo.');
        return;
    }
    
    prestamoSeleccionadoId = prestamoId;
    
    document.querySelectorAll('#cuerpo-tabla-prestamos tr').forEach(tr => tr.classList.remove('selected'));
    document.querySelectorAll('#cuerpo-tabla-prestamos-tarjetas .tarjeta').forEach(t => t.classList.remove('selected'));
    
    const selectedRow = document.querySelector(`#cuerpo-tabla-prestamos tr[data-prestamo-id="${prestamoId}"]`);
    if (selectedRow) selectedRow.classList.add('selected');
    
    const selectedCard = document.querySelector(`#cuerpo-tabla-prestamos-tarjetas .tarjeta[data-prestamo-id="${prestamoId}"]`);
    if (selectedCard) selectedCard.classList.add('selected');

    const seccionHistorial = document.getElementById('seccion-historial-pagos');
    seccionHistorial.style.display = 'block';
    document.getElementById('titulo-historial-pagos').textContent = `Historial de Pagos - ${cliente.nombre}`;
    
    if (window.innerWidth <= 768) {
        seccionHistorial.scrollIntoView({ behavior: 'smooth' });
    }

    const tbody = document.getElementById('tabla-historial-pagos');
    const tarjetasContainer = document.getElementById('tabla-historial-pagos-tarjetas'); // CONTENEDOR MÓVIL
    const mensajeVacio = document.getElementById('mensaje-vacio-historial');
    
    tbody.innerHTML = '';
    tarjetasContainer.innerHTML = '';

    const pagos = appData.movimientos.filter(m => m.prestamo_id === prestamoId && m.tipo === 'ingreso' && m.concepto.includes('Pago Préstamo'));
    
    if (pagos.length === 0) {
        mensajeVacio.style.display = 'block';
        tarjetasContainer.innerHTML = '<p class="mensaje-vacio">No hay pagos registrados.</p>';
        return;
    }
    
    mensajeVacio.style.display = 'none';
    
    // Ordenar pagos por fecha descendente
    pagos.sort((a,b) => new Date(b.fecha) - new Date(a.fecha)).forEach(pago => {
        // 1. Renderizar Fila de Tabla
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${new Date(pago.fecha).toLocaleString('es-DO')}</td>
            <td>${formatCurrency(pago.monto)}</td>
            <td class="acciones">
                <button class="boton boton-info boton-pequeno" onclick="reimprimirTicket(${pago.id})">Reimprimir</button>
                <button class="boton boton-peligro boton-pequeno" onclick="eliminarPago(${pago.id})">Eliminar</button>
            </td>
        `;

        // 2. Renderizar Tarjeta para Móvil
        const tarjeta = document.createElement('div');
        tarjeta.className = 'tarjeta';
        tarjeta.innerHTML = `
            <div class="tarjeta-header">
                <div class="tarjeta-titulo">Pago #${pago.id.toString().slice(-4)}</div>
                <div class="tarjeta-estado estado-activo">Pagado</div>
            </div>
            <div class="tarjeta-contenido">
                <div class="tarjeta-dato">
                    <span class="tarjeta-dato-label">Fecha:</span>
                    <span class="tarjeta-dato-valor">${new Date(pago.fecha).toLocaleString('es-DO')}</span>
                </div>
                <div class="tarjeta-dato">
                    <span class="tarjeta-dato-label">Monto:</span>
                    <span class="tarjeta-dato-valor" style="font-weight:bold; color:var(--color-exito);">${formatCurrency(pago.monto)}</span>
                </div>
            </div>
            <div class="tarjeta-acciones">
                <button class="boton boton-info boton-pequeno" onclick="reimprimirTicket(${pago.id})">
                    <i class="fas fa-print"></i> Reimprimir
                </button>
                <button class="boton boton-peligro boton-pequeno" onclick="eliminarPago(${pago.id})">
                    <i class="fas fa-trash"></i> Eliminar
                </button>
            </div>
        `;
        tarjetasContainer.appendChild(tarjeta);
    });
}

function cerrarHistorialPagos() {
    document.getElementById('seccion-historial-pagos').style.display = 'none';
    document.querySelectorAll('#cuerpo-tabla-prestamos tr').forEach(tr => tr.classList.remove('selected'));
    document.querySelectorAll('#cuerpo-tabla-prestamos-tarjetas .tarjeta').forEach(t => t.classList.remove('selected'));
    prestamoSeleccionadoId = null;
}

function reimprimirTicket(movimientoId) {
    const movimiento = appData.movimientos.find(m => m.id === movimientoId);
    if (!movimiento) return;

    let cliente = null;
    if (movimiento.prestamo_id) {
        const prestamo = appData.prestamos.find(p => p.id === movimiento.prestamo_id);
        if (prestamo) {
            cliente = appData.clientes.find(c => c.id === prestamo.cliente_id);
        }
    }
    
    if (!cliente) {
        alert('No se pudo encontrar la información del cliente para este pago.');
        return;
    }

    const ventana = window.open('', '_blank', 'width=400,height=650');
    ventana.document.write(`
        <html>
            <head>
                <title>Copia de Ticket de Pago</title>
                <style>
                    body { font-family: 'Courier New', Courier, monospace; font-size: 14px; padding: 20px; text-align: center; }
                    h1 { font-size: 18px; margin: 0; }
                    hr { border: 1px dashed #ccc; margin: 15px 0; }
                    p { margin: 5px 0; }
                    .total { font-weight: bold; font-size: 16px; }
                    .footer { font-size: 12px; margin-top: 30px; }
                    button { margin-top: 20px; padding: 10px 20px; cursor: pointer; }
                </style>
            </head>
            <body>
                <h1>${NOMBRE_EMPRESA}</h1>
                <p>Contacto: ${CONTACTO_EMPRESA}</p>
                <hr>
                <p><strong>COPIA DE TICKET DE PAGO</strong></p>
                <p>Fecha: ${new Date(movimiento.fecha).toLocaleString('es-DO')}</p>
                <hr>
                <p><strong>Cliente:</strong> ${cliente.nombre}</p>
                <p><strong>DNI:</strong> ${cliente.dni}</p>
                <hr>
                <p>Monto Pagado:</p>
                <p class="total">${formatCurrency(movimiento.monto)}</p>
                <hr>
                <div class="footer">
                    <p>Este es un documento duplicado.</p>
                </div>
                <button onclick="window.print()">Imprimir Ticket</button>
            </body>
        </html>
    `);
}

function eliminarPago(movimientoId) {
    if (!confirm('¿Estás seguro de que quieres eliminar este pago? El saldo del préstamo se ajustará y las cuotas restantes aumentarán.')) return;

    const movimientoIndex = appData.movimientos.findIndex(m => m.id === movimientoId);
    if (movimientoIndex === -1) return;
    const movimiento = appData.movimientos[movimientoIndex];

    let prestamo = null;
    if (movimiento.prestamo_id) {
        prestamo = appData.prestamos.find(p => p.id === movimiento.prestamo_id);
    }

    if (!prestamo) {
        alert('No se pudo asociar este pago a un préstamo para revertir el saldo.');
        return;
    }

    // Al eliminar el pago, devolvemos la cuota base al saldo.
    // Esto hará que la columna "Cant. Restantes" se recalcule automáticamente.
    const updatedSaldo = prestamo.saldo + prestamo.cuota;
    const updatedEstado = prestamo.estado === 'pagado' ? 'activo' : prestamo.estado;

    const prestamoIndex = appData.prestamos.findIndex(p => p.id === prestamo.id);
    if (prestamoIndex !== -1) {
        appData.prestamos[prestamoIndex].saldo = updatedSaldo;
        appData.prestamos[prestamoIndex].estado = updatedEstado;
        DB.set('app_prestamos', appData.prestamos);
    }

    appData.movimientos.splice(movimientoIndex, 1);
    DB.set('app_movimientos', appData.movimientos);
    
    alert('Pago eliminado. Saldo del préstamo y cuotas restantes actualizados.');
    renderPrestamos(); // Refresca la tabla principal (columna restantes)
    if (prestamoSeleccionadoId) {
        mostrarDetallesPrestamo(prestamoSeleccionadoId); // Refresca el historial
    }
    updateDashboard();
}

function generarTicketPago(cliente, montoPagado, saldoPendiente, proximaCuota, fechaProximoPago) {
    const ventana = window.open('', '_blank', 'width=400,height=650');
    ventana.document.write(`
        <html>
            <head>
                <title>Ticket de Pago</title>
                <style>
                    body { font-family: 'Courier New', Courier, monospace; font-size: 14px; padding: 20px; text-align: center; }
                    h1 { font-size: 18px; margin: 0; }
                    hr { border: 1px dashed #ccc; margin: 15px 0; }
                    p { margin: 5px 0; }
                    .total { font-weight: bold; font-size: 16px; }
                    .footer { font-size: 12px; margin-top: 30px; }
                    button { margin-top: 20px; padding: 10px 20px; cursor: pointer; }
                </style>
            </head>
            <body>
                <h1>${NOMBRE_EMPRESA}</h1>
                <p>Contacto: ${CONTACTO_EMPRESA}</p>
                <hr>
                <p><strong>TICKET DE PAGO</strong></p>
                <p>Fecha: ${new Date().toLocaleString('es-DO')}</p>
                <hr>
                <p><strong>Cliente:</strong> ${cliente.nombre}</p>
                <p><strong>DNI:</strong> ${cliente.dni}</p>
                <hr>
                <p>Monto Pagado:</p>
                <p class="total">${formatCurrency(montoPagado)}</p>
                <hr>
                <p>Saldo Pendiente:</p>
                <p>${formatCurrency(saldoPendiente)}</p>
                <p>Próxima Cuota:</p>
                <p>${formatCurrency(proximaCuota)}</p>
                <p>Fecha Próximo Pago:</p>
                <p>${formatDate(fechaProximoPago)}</p>
                <hr>
                <div class="footer">
                    <p>¡Gracias por su pago!</p>
                </div>
                <button onclick="window.print()">Imprimir Ticket</button>
            </body>
        </html>
    `);
}

function pagarCuota(prestamoId) {
    const prestamoIndex = appData.prestamos.findIndex(p => p.id === prestamoId);
    if (prestamoIndex === -1) return;
    const prestamo = appData.prestamos[prestamoIndex];

    if (prestamo.saldo <= 0) {
        alert('Este préstamo ya está saldado.');
        return;
    }

    let montoAPagar = prestamo.cuota; 
    
    const hoy = new Date();
    const proximoPagoDate = new Date(prestamo.proximo_pago);

    if (hoy > proximoPagoDate) {
        const diasMora = Math.ceil((hoy - proximoPagoDate) / (1000 * 60 * 60 * 24));
        const mora = prestamo.cuota * (prestamo.porcentaje_mora / 100) * diasMora;
        montoAPagar += mora;
        alert(`El pago está atrasado. Se aplica una mora de ${formatCurrency(mora)}. Total a pagar: ${formatCurrency(montoAPagar)}`);
        appData.prestamos[prestamoIndex].estado = 'atrasado';
    }

    const cliente = appData.clientes.find(c => c.id === prestamo.cliente_id);
    if (!cliente) {
        alert('Error: Cliente no encontrado.');
        return;
    }

    const nuevoMovimiento = {
        id: Date.now(),
        tipo: 'ingreso',
        cuenta: 'caja-general',
        concepto: `Pago Préstamo - ${cliente.nombre}`,
        monto: montoAPagar,
        fecha: new Date().toISOString(),
        prestamo_id: prestamoId 
    };

    appData.movimientos.push(nuevoMovimiento);
    DB.set('app_movimientos', appData.movimientos);

    let updatedSaldo = prestamo.saldo - prestamo.cuota;
    let updatedEstado = prestamo.estado;
    let updatedProximoPago = prestamo.proximo_pago;

    if (updatedSaldo <= 0) {
        updatedSaldo = 0;
        updatedEstado = 'pagado';
        alert('¡Préstamo saldado completamente!');
    } else {
        let diasFrecuencia = 30;
        if (prestamo.frecuencia === 'semanal') diasFrecuencia = 7;
        if (prestamo.frecuencia === 'quincenal') diasFrecuencia = 15;
        
        updatedProximoPago = new Date(Date.now() + diasFrecuencia * 24 * 60 * 60 * 1000).toISOString();
        if(prestamo.estado === 'atrasado') updatedEstado = 'activo';
    }

    appData.prestamos[prestamoIndex].saldo = updatedSaldo;
    appData.prestamos[prestamoIndex].estado = updatedEstado;
    appData.prestamos[prestamoIndex].proximo_pago = updatedProximoPago;
    DB.set('app_prestamos', appData.prestamos);

    generarTicketPago(
        cliente,
        montoAPagar,
        updatedSaldo,
        prestamo.cuota,
        updatedProximoPago
    );

    renderPrestamos();
    updateDashboard();
    if (prestamoSeleccionadoId) {
        mostrarDetallesPrestamo(prestamoSeleccionadoId);
    }
}

function eliminarPrestamo(id) {
    if (confirm('¿Estás seguro de que quieres eliminar este préstamo?')) {
        appData.prestamos = appData.prestamos.filter(p => p.id !== id);
        DB.set('app_prestamos', appData.prestamos);
        renderPrestamos();
        cerrarHistorialPagos();
    }
}

// --- MÓDULO CARTERAS ---
document.getElementById('cartera-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const nuevaCartera = {
        id: Date.now().toString(),
        nombre: document.getElementById('cartera-nombre').value,
        descripcion: document.getElementById('cartera-descripcion').value,
    };

    appData.carteras.push(nuevaCartera);
    DB.set('app_carteras', appData.carteras);

    alert('Cartera creada con éxito.');
    this.reset();
    renderCarteras();
});

function renderCarteras() {
    const tbody = document.getElementById('tabla-carteras');
    const mensajeVacio = document.getElementById('mensaje-vacio-carteras');
    const tarjetasContainer = document.getElementById('tabla-carteras-tarjetas');
    
    tbody.innerHTML = '';
    tarjetasContainer.innerHTML = '';

    if (appData.carteras.length === 0) {
        mensajeVacio.style.display = 'block';
        tarjetasContainer.innerHTML = '<p class="mensaje-vacio">No hay carteras registradas.</p>';
        return;
    }
    mensajeVacio.style.display = 'none';

    appData.carteras.forEach(c => {
        const numPrestamos = appData.prestamos.filter(p => p.cartera_id === c.id).length;
        const montoTotal = appData.prestamos
            .filter(p => p.cartera_id === c.id)
            .reduce((sum, p) => sum + p.monto, 0);
        
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${c.nombre}</td>
            <td>${c.descripcion}</td>
            <td>${numPrestamos}</td>
            <td>${formatCurrency(montoTotal)}</td>
            <td class="acciones">
                <button class="boton boton-peligro boton-pequeno" onclick="eliminarCartera('${c.id}')">Eliminar</button>
            </td>
        `;
    });
    
    appData.carteras.forEach(c => {
        const numPrestamos = appData.prestamos.filter(p => p.cartera_id === c.id).length;
        const montoTotal = appData.prestamos
            .filter(p => p.cartera_id === c.id)
            .reduce((sum, p) => sum + p.monto, 0);
        
        const tarjeta = document.createElement('div');
        tarjeta.className = 'tarjeta';
        tarjeta.innerHTML = `
            <div class="tarjeta-header">
                <div class="tarjeta-titulo">${c.nombre}</div>
            </div>
            <div class="tarjeta-contenido">
                <div class="tarjeta-dato">
                    <span class="tarjeta-dato-label">Descripción:</span>
                    <span class="tarjeta-dato-valor">${c.descripcion}</span>
                </div>
                <div class="tarjeta-dato">
                    <span class="tarjeta-dato-label">Nº Préstamos:</span>
                    <span class="tarjeta-dato-valor">${numPrestamos}</span>
                </div>
                <div class="tarjeta-dato">
                    <span class="tarjeta-dato-label">Monto Total:</span>
                    <span class="tarjeta-dato-valor">${formatCurrency(montoTotal)}</span>
                </div>
            </div>
            <div class="tarjeta-acciones">
                <button class="boton boton-peligro boton-pequeno" onclick="eliminarCartera('${c.id}')">
                    <i class="fas fa-trash"></i> Eliminar
                </button>
            </div>
        `;
        tarjetasContainer.appendChild(tarjeta);
    });
}

function eliminarCartera(id) {
    if (id === 'default') {
        alert('No se puede eliminar la cartera por defecto.');
        return;
    }
    if (confirm('¿Estás seguro? Los préstamos asociados se moverán a la cartera "General".')) {
        appData.prestamos.forEach(p => {
            if (p.cartera_id === id) p.cartera_id = 'default';
        });
        DB.set('app_prestamos', appData.prestamos);

        appData.carteras = appData.carteras.filter(c => c.id !== id);
        DB.set('app_carteras', appData.carteras);

        renderCarteras();
    }
}

// --- MÓDULO DOCUMENTOS ---
function updateDocumentosView() {
    const select = document.getElementById('doc-prestamo');
    select.innerHTML = '<option value="">Selecciona un préstamo...</option>';
    appData.prestamos.forEach(p => {
        const cliente = appData.clientes.find(c => c.id === p.cliente_id);
        select.innerHTML += `<option value="${p.id}">${cliente ? cliente.nombre : 'N/A'} - ${formatCurrency(p.monto)}</option>`;
    });
}

function generarContrato() {
    const prestamoId = document.getElementById('doc-prestamo').value;
    if (!prestamoId) { alert('Selecciona un préstamo.'); return; }
    
    const prestamo = appData.prestamos.find(p => p.id == prestamoId);
    const cliente = appData.clientes.find(c => c.id === prestamo.cliente_id);
    
    if (!prestamo || !cliente) {
        alert('No se pudo obtener la información del préstamo o cliente.');
        return;
    }
    
    const ventana = window.open('', '_blank');
    ventana.document.write(`
        <html>
            <head><title>Contrato de Préstamo</title><style>body{font-family:sans-serif; padding: 40px; line-height: 1.6;}</style></head>
            <body>
                <h1>Contrato de Préstamo</h1>
                <p><strong>Fecha:</strong> ${formatDate(new Date())}</p>
                <hr>
                <h2>Datos del Deudor</h2>
                <p><strong>Nombre:</strong> ${cliente.nombre}</p>
                <p><strong>DNI:</strong> ${cliente.dni}</p>
                <p><strong>Dirección:</strong> ${cliente.direccion}</p>
                <hr>
                <h2>Términos del Préstamo</h2>
                <p><strong>Monto del Préstamo:</strong> ${formatCurrency(prestamo.monto)}</p>
                <p><strong>Tasa de Interés Mensual:</strong> ${prestamo.tasa_mensual}%</p>
                <p><strong>Plazo:</strong> ${prestamo.plazo} meses</p>
                <p><strong>Cuota Mensual Base:</strong> ${formatCurrency(prestamo.cuota * (prestamo.frecuencia === 'semanal' ? 4 : prestamo.frecuencia === 'quincenal' ? 2 : 1))}</p>
                <p><strong>Frecuencia de Pago:</strong> ${prestamo.frecuencia}</p>
                <p><strong>Cuota a Pagar (${prestamo.frecuencia}):</strong> ${formatCurrency(prestamo.cuota)}</p>
                <hr>
                <p>El deudor se compromete a pagar la cantidad arriba mencionada en las fechas acordadas. En caso de mora, se aplicará un interés del ${prestamo.porcentaje_mora}% por día de retraso.</p>
                <br><br>
                <p>Firma: _________________________</p>
            </body>
        </html>
    `);
}

function generarTablaAmortizacion() {
    const prestamoId = document.getElementById('doc-prestamo').value;
    if (!prestamoId) { alert('Selecciona un préstamo.'); return; }

    const prestamo = appData.prestamos.find(p => p.id == prestamoId);
    const cliente = appData.clientes.find(c => c.id === prestamo.cliente_id);

    if (!prestamo || !cliente) {
        alert('No se pudo obtener la información del préstamo o cliente.');
        return;
    }

    let saldo = prestamo.monto;
    const tasaDecimal = prestamo.tasa_mensual / 100;
    
    let factor = 1;
    if (prestamo.frecuencia === 'quincenal') factor = 2;
    if (prestamo.frecuencia === 'semanal') factor = 4;
    
    const totalPagos = prestamo.plazo * factor;
    const diasEntrePago = (prestamo.frecuencia === 'semanal' ? 7 : prestamo.frecuencia === 'quincenal' ? 15 : 30);

    let tablaHTML = `
        <html>
            <head><title>Tabla de Pagos</title><style>body{font-family:sans-serif; padding: 20px;} table{width:100%; border-collapse: collapse;} th, td{border:1px solid #ddd; padding: 8px; text-align:right;} th{background-color:#f2f2f2; text-align:left;}</style></head>
            <body>
                <h1>Tabla de Pagos</h1>
                <p><strong>Cliente:</strong> ${cliente.nombre}</p>
                <p><strong>Monto Inicial:</strong> ${formatCurrency(prestamo.monto)}</p>
                <table>
                    <thead><tr><th>#</th><th>Fecha Pago (Est.)</th><th>Pago Total</th><th>Saldo</th></tr></thead>
                    <tbody>
    `;
    for (let i = 1; i <= totalPagos; i++) {
        saldo -= prestamo.cuota;
        if (saldo < 0) saldo = 0;
        
        tablaHTML += `<tr><td>${i}</td><td>${formatDate(new Date(Date.now() + i * diasEntrePago * 24 * 60 * 60 * 1000))}</td><td>${formatCurrency(prestamo.cuota)}</td><td>${formatCurrency(saldo)}</td></tr>`;
    }
    tablaHTML += `</tbody></table></body></html>`;
    
    const ventana = window.open('', '_blank');
    ventana.document.write(tablaHTML);
}

// --- MÓDULO FINANZAS ---
document.getElementById('movimiento-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const nuevoMovimiento = {
        id: Date.now(),
        tipo: document.getElementById('mov-tipo').value,
        cuenta: document.getElementById('mov-cuenta').value,
        monto: parseFloat(document.getElementById('mov-monto').value),
        concepto: document.getElementById('mov-concepto').value,
        fecha: new Date().toISOString()
    };

    appData.movimientos.push(nuevoMovimiento);
    DB.set('app_movimientos', appData.movimientos);

    alert('Movimiento registrado.');
    this.reset();
    renderMovimientos();
});

function renderMovimientos() {
    const tbody = document.getElementById('tabla-movimientos');
    const mensajeVacio = document.getElementById('mensaje-vacio-movimientos');
    const tarjetasContainer = document.getElementById('tabla-movimientos-tarjetas');
    
    tbody.innerHTML = '';
    tarjetasContainer.innerHTML = '';

    const movimientos = [...appData.movimientos].sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

    if (movimientos.length === 0) {
        mensajeVacio.style.display = 'block';
        tarjetasContainer.innerHTML = '<p class="mensaje-vacio">No hay movimientos registrados.</p>';
        return;
    }
    mensajeVacio.style.display = 'none';
    
    movimientos.forEach(m => {
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${formatDate(m.fecha)}</td>
            <td><span class="estado-${m.tipo === 'ingreso' ? 'activo' : 'peligro'}">${m.tipo.toUpperCase()}</span></td>
            <td>${m.cuenta.replace('-', ' ').toUpperCase()}</td>
            <td>${m.concepto}</td>
            <td>${m.tipo === 'ingreso' ? '+' : '-'} ${formatCurrency(m.monto)}</td>
        `;
    });
    
    movimientos.forEach(m => {
        const tarjeta = document.createElement('div');
        tarjeta.className = 'tarjeta';
        tarjeta.innerHTML = `
            <div class="tarjeta-header">
                <div class="tarjeta-titulo">${m.concepto}</div>
                <div class="tarjeta-estado estado-${m.tipo === 'ingreso' ? 'activo' : 'peligro'}">${m.tipo.toUpperCase()}</div>
            </div>
            <div class="tarjeta-contenido">
                <div class="tarjeta-dato">
                    <span class="tarjeta-dato-label">Fecha:</span>
                    <span class="tarjeta-dato-valor">${formatDate(m.fecha)}</span>
                </div>
                <div class="tarjeta-dato">
                    <span class="tarjeta-dato-label">Cuenta:</span>
                    <span class="tarjeta-dato-valor">${m.cuenta.replace('-', ' ').toUpperCase()}</span>
                </div>
                <div class="tarjeta-dato">
                    <span class="tarjeta-dato-label">Monto:</span>
                    <span class="tarjeta-dato-valor">${m.tipo === 'ingreso' ? '+' : '-'} ${formatCurrency(m.monto)}</span>
                </div>
            </div>
        `;
        tarjetasContainer.appendChild(tarjeta);
    });
}

// --- MÓDULO REPORTES ---
function generarReporte(tipo) {
    const ventana = window.open('', '_blank');
    let content = `<html><head><title>Reporte</title><style>body{font-family:sans-serif; padding: 20px;} table{width:100%; border-collapse: collapse;} th, td{border:1px solid #ddd; padding: 8px;} th{background-color:#f2f2f2;}</style></head><body><h1>Reporte Generado</h1>`;
    
    switch(tipo) {
        case 'prestamos-activos':
            const activos = appData.prestamos.filter(p => p.estado === 'activo');
            content += `<h2>Préstamos Activos</h2><table><thead><tr><th>Cliente</th><th>Monto</th><th>Saldo</th></tr></thead><tbody>`;
            activos.forEach(p => {
                const cliente = appData.clientes.find(c => c.id === p.cliente_id);
                content += `<tr><td>${cliente ? cliente.nombre : 'N/A'}</td><td>${formatCurrency(p.monto)}</td><td>${formatCurrency(p.saldo)}</td></tr>`;
            });
            content += `</tbody></table>`;
            break;
        case 'clientes-mora':
            const mora = appData.prestamos.filter(p => p.estado === 'atrasado');
            content += `<h2>Clientes en Mora</h2><table><thead><tr><th>Cliente</th><th>Teléfono</th><th>Préstamo Atrasado</th></tr></thead><tbody>`;
            mora.forEach(p => {
                const cliente = appData.clientes.find(c => c.id === p.cliente_id);
                content += `<tr><td>${cliente ? cliente.nombre : 'N/A'}</td><td>${cliente ? cliente.telefono : 'N/A'}</td><td>${formatCurrency(p.monto)}</td></tr>`;
            });
            content += `</tbody></table>`;
            break;
        case 'carteras':
            content += `<h2>Resumen de Carteras</h2><table><thead><tr><th>Cartera</th><th>Nº Préstamos</th><th>Monto Total</th></tr></thead><tbody>`;
            appData.carteras.forEach(c => {
                const numPrestamos = appData.prestamos.filter(p => p.cartera_id === c.id).length;
                const montoTotal = appData.prestamos.filter(p => p.cartera_id === c.id).reduce((sum, p) => sum + p.monto, 0);
                content += `<tr><td>${c.nombre}</td><td>${numPrestamos}</td><td>${formatCurrency(montoTotal)}</td></tr>`;
            });
            content += `</tbody></table>`;
            break;
        case 'movimientos':
            const movimientosReporte = [...appData.movimientos].sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
            content += `<h2>Historial de Movimientos</h2><table><thead><tr><th>Fecha</th><th>Concepto</th><th>Monto</th></tr></thead><tbody>`;
            movimientosReporte.forEach(m => {
                content += `<tr><td>${formatDate(m.fecha)}</td><td>${m.concepto}</td><td>${m.tipo === 'ingreso' ? '+' : '-'} ${formatCurrency(m.monto)}</td></tr>`;
            });
            content += `</tbody></table>`;
            break;
    }
    content += `</body></html>`;
    ventana.document.write(content);
}

// --- INICIALIZACIÓN ---
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

function initializeApp() {
    appData.clientes = DB.get('app_clientes');
    appData.prestamos = DB.get('app_prestamos');
    appData.carteras = DB.get('app_carteras');
    appData.movimientos = DB.get('app_movimientos');
    
    if (appData.carteras.length === 0) {
        appData.carteras.push({ id: 'default', nombre: 'General', descripcion: 'Cartera por defecto' });
        DB.set('app_carteras', appData.carteras);
    }
    
    console.log('Datos cargados desde LocalStorage:', appData);
    updateDashboard();
}

window.addEventListener('orientationchange', function() {
    setTimeout(function() {
        const activeView = document.querySelector('.vista-modulo.active');
        if (activeView) {
            const viewId = activeView.id;
            if (viewId === 'vista-dashboard') updateDashboard();
            if (viewId === 'vista-prestamos') renderPrestamos();
            if (viewId === 'vista-clientes') renderClientes();
            if (viewId === 'vista-carteras') renderCarteras();
            if (viewId === 'vista-finanzas') renderMovimientos();
        }
    }, 300);
});