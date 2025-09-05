let currentUser = null;
let selectedOrder = null;

async function login() {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    try {
        const response = await fetch('http://localhost:5050/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (data.success && data.user.type === 'rider') {
            currentUser = data.user;
            document.getElementById('user-name').textContent = currentUser.name;
            document.getElementById('login-page').classList.add('hidden');
            document.getElementById('main-page').classList.remove('hidden');
            loadAvailableOrders();
            loadAcceptedOrders();
        } else {
            document.getElementById('login-message').textContent = 'Credenciales incorrectas o no tiene acceso de repartidor';
        }
    } catch (error) {
        console.error('Error:', error);
        document.getElementById('login-message').textContent = 'Error de conexión';
    }
}

function logout() {
    currentUser = null;
    selectedOrder = null;
    document.getElementById('main-page').classList.add('hidden');
    document.getElementById('login-page').classList.remove('hidden');
}

function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(section => {
        section.classList.add('hidden');
    });
    document.getElementById(`${sectionId}-section`).classList.remove('hidden');
}

async function loadAvailableOrders() {
    try {
        const response = await fetch('http://localhost:5050/orders?status=pending');
        const orders = await response.json();
        
        const ordersList = document.getElementById('available-orders-list');
        ordersList.innerHTML = '';
        
        if (orders.length > 0) {
            orders.forEach(order => {
                const orderCard = document.createElement('div');
                orderCard.className = 'order-card';
                orderCard.innerHTML = `
                    <h3>Orden #${order.id}</h3>
                    <p>Total: $${order.total}</p>
                    <p>Dirección: ${order.address}</p>
                    <button onclick="viewOrderDetails(${order.id})">Ver Detalles</button>
                `;
                ordersList.appendChild(orderCard);
            });
        } else {
            ordersList.innerHTML = '<p>No hay órdenes disponibles</p>';
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

async function viewOrderDetails(orderId) {
    try {
        const response = await fetch(`http://localhost:5050/orders/${orderId}`);
        const order = await response.json();
        selectedOrder = order;
        
        const orderDetails = document.getElementById('order-details');
        orderDetails.innerHTML = `
            <div class="order-details-content">
                <h3>Orden #${order.id}</h3>
                <p>Total: $${order.total}</p>
                <p>Dirección: ${order.address}</p>
                <p>Método de pago: ${order.paymentMethod}</p>
                <h4>Productos:</h4>
                <ul>
                    ${order.products.map(product => `
                        <li>${product.name} - Cantidad: ${product.quantity} - $${product.price * product.quantity}</li>
                    `).join('')}
                </ul>
            </div>
        `;
        
        showSection('order-details');
    } catch (error) {
        console.error('Error:', error);
    }
}

async function acceptOrder() {
    if (!selectedOrder) return;
    
    try {
        const response = await fetch(`http://localhost:5050/orders/${selectedOrder.id}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                status: 'accepted',
                riderId: currentUser.id
            })
        });
        
        if (response.ok) {
            alert('Orden aceptada con éxito');
            showSection('available-orders');
            loadAvailableOrders();
            loadAcceptedOrders();
        } else {
            alert('Error al aceptar la orden');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error de conexión');
    }
}

async function rejectOrder(orderId) {
    if (!confirm('¿Estás seguro de que quieres rechazar esta orden?')) {
        return;
    }
    
    try {
        const response = await fetch(`http://localhost:5050/orders/${orderId}/reject`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            alert('Orden rechazada correctamente');
            loadAcceptedOrders();
            loadAvailableOrders();
        } else {
            alert('Error al rechazar la orden');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error de conexión');
    }
}

async function loadAcceptedOrders() {
    try {
        const response = await fetch(`http://localhost:5050/orders?riderId=${currentUser.id}`);
        const orders = await response.json();
        
        const ordersList = document.getElementById('accepted-orders-list');
        ordersList.innerHTML = '';
        
        if (orders.length > 0) {
            orders.forEach(order => {
                const orderCard = document.createElement('div');
                orderCard.className = 'accepted-order';
                orderCard.innerHTML = `
                    <h3>Orden #${order.id}</h3>
                    <p>Estado: <span class="status">${order.status}</span></p>
                    <p>Total: $${order.total}</p>
                    <p>Dirección: ${order.address}</p>
                    <p>Fecha: ${new Date(order.createdAt).toLocaleDateString()}</p>
                    <div class="order-actions">
                        <button onclick="rejectOrder(${order.id})" class="reject-btn">
                            Rechazar Orden
                        </button>
                    </div>
                `;
                ordersList.appendChild(orderCard);
            });
        } else {
            ordersList.innerHTML = '<p>No has aceptado ninguna orden</p>';
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

function setCredentials(email, password) {
    document.getElementById('email').value = email;
    document.getElementById('password').value = password;
}