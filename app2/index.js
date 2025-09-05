let currentUser = null;
let currentStore = null;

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
        
        if (data.success && data.user.type === 'store') {
            currentUser = data.user;
            document.getElementById('user-name').textContent = currentUser.name;
            document.getElementById('login-page').classList.add('hidden');
            document.getElementById('main-page').classList.remove('hidden');
            loadStoreInfo();
            loadProducts();
            loadOrders();
        } else {
            document.getElementById('login-message').textContent = 'Credenciales incorrectas o no tiene acceso de tienda';
        }
    } catch (error) {
        console.error('Error:', error);
        document.getElementById('login-message').textContent = 'Error de conexión';
    }
}

function logout() {
    currentUser = null;
    currentStore = null;
    document.getElementById('main-page').classList.add('hidden');
    document.getElementById('login-page').classList.remove('hidden');
}

function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(section => {
        section.classList.add('hidden');
    });
    document.getElementById(`${sectionId}-section`).classList.remove('hidden');
}

async function loadStoreInfo() {
    try {
        const response = await fetch(`http://localhost:5050/stores/${currentUser.storeId}`);
        const store = await response.json();
        currentStore = store;
        
        const storeInfo = document.getElementById('store-info');
        storeInfo.innerHTML = `
            <div class="store-info">
                <h3>${store.name}</h3>
                <p>Dirección: ${store.address}</p>
                <p>Estado: <span class="status ${store.open ? 'open' : 'closed'}">${store.open ? 'Abierta' : 'Cerrada'}</span></p>
            </div>
        `;
        
        document.getElementById('store-status').value = store.open;
    } catch (error) {
        console.error('Error:', error);
    }
}

async function updateStoreStatus() {
    const open = document.getElementById('store-status').value === 'true';
    
    try {
        const response = await fetch(`http://localhost:5050/stores/${currentStore.id}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ open })
        });
        
        if (response.ok) {
            alert('Estado de la tienda actualizado');
            loadStoreInfo();
        } else {
            alert('Error al actualizar el estado');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error de conexión');
    }
}

async function loadProducts() {
    try {
        const response = await fetch(`http://localhost:5050/products?storeId=${currentUser.storeId}`);
        const products = await response.json();
        
        const productsList = document.getElementById('products-list');
        productsList.innerHTML = '';
        
        if (products.length > 0) {
            products.forEach(product => {
                const productCard = document.createElement('div');
                productCard.className = 'product-card';
                productCard.innerHTML = `
                    <h3>${product.name}</h3>
                    <p>${product.description}</p>
                    <p>Precio: $${product.price}</p>
                `;
                productsList.appendChild(productCard);
            });
        } else {
            productsList.innerHTML = '<p>No hay productos registrados</p>';
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

async function addProduct() {
    const name = document.getElementById('product-name').value;
    const price = parseFloat(document.getElementById('product-price').value);
    const description = document.getElementById('product-description').value;
    
    if (!name || !price || !description) {
        alert('Por favor completa todos los campos');
        return;
    }
    
    try {
        const response = await fetch('http://localhost:5050/products', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                storeId: currentUser.storeId,
                name,
                price,
                description
            })
        });
        
        if (response.ok) {
            alert('Producto agregado con éxito');
            document.getElementById('product-name').value = '';
            document.getElementById('product-price').value = '';
            document.getElementById('product-description').value = '';
            loadProducts();
        } else {
            alert('Error al agregar el producto');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error de conexión');
    }
}

async function loadOrders() {
    try {
        const response = await fetch(`http://localhost:5050/orders?storeId=${currentUser.storeId}`);
        const orders = await response.json();
        
        const ordersList = document.getElementById('orders-list');
        ordersList.innerHTML = '';
        
        if (orders.length > 0) {
            orders.forEach(order => {
                const orderCard = document.createElement('div');
                orderCard.className = 'order-card';
                orderCard.innerHTML = `
                    <h3>Orden #${order.id}</h3>
                    <p>Estado: ${order.status}</p>
                    <p>Total: $${order.total}</p>
                    <p>Dirección: ${order.address}</p>
                    <p>Fecha: ${new Date(order.createdAt).toLocaleDateString()}</p>
                    <h4>Productos:</h4>
                    <ul>
                        ${order.products.map(product => `
                            <li>${product.name} - Cantidad: ${product.quantity} - $${product.price * product.quantity}</li>
                        `).join('')}
                    </ul>
                `;
                ordersList.appendChild(orderCard);
            });
        } else {
            ordersList.innerHTML = '<p>No hay órdenes recibidas</p>';
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

function setCredentials(email, password) {
    document.getElementById('email').value = email;
    document.getElementById('password').value = password;
}