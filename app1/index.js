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
        
        if (data.success) {
            currentUser = data.user;
            document.getElementById('user-name').textContent = currentUser.name;
            document.getElementById('login-page').classList.add('hidden');
            document.getElementById('main-page').classList.remove('hidden');
            loadStores();
            loadCart();
            loadOrders();
        } else {
            document.getElementById('login-message').textContent = data.message;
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

async function loadStores() {
    try {
        const response = await fetch('http://localhost:5050/stores');
        const stores = await response.json();
        
        const storesList = document.getElementById('stores-list');
        storesList.innerHTML = '';
        
        stores.forEach(store => {
            const storeCard = document.createElement('div');
            storeCard.className = 'store-card';
            storeCard.innerHTML = `
                <h3>${store.name}</h3>
                <p>Estado: ${store.open ? 'Abierta' : 'Cerrada'}</p>
                <p>Dirección: ${store.address}</p>
                ${store.open ? `<button onclick="viewStore(${store.id}, '${store.name}')">Ver Productos</button>` : ''}
            `;
            storesList.appendChild(storeCard);
        });
    } catch (error) {
        console.error('Error:', error);
    }
}

async function viewStore(storeId, storeName) {
    currentStore = { id: storeId, name: storeName };
    
    try {
        const response = await fetch(`http://localhost:5050/products?storeId=${storeId}`);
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
                    <button onclick="addToCart(${product.id}, '${product.name}', ${product.price})">Agregar al Carrito</button>
                `;
                productsList.appendChild(productCard);
            });
        } else {
            productsList.innerHTML = '<p>No hay productos disponibles</p>';
        }
        
        document.getElementById('store-name').textContent = storeName;
        showSection('store-details');
    } catch (error) {
        console.error('Error:', error);
    }
}

async function addToCart(productId, productName, productPrice) {
    const product = {
        id: productId,
        name: productName,
        price: productPrice
    };
    
    try {
        await fetch(`http://localhost:5050/carts/${currentUser.id}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ product, quantity: 1 })
        });
        
        loadCart();
        alert('Producto agregado al carrito');
    } catch (error) {
        console.error('Error:', error);
    }
}

async function loadCart() {
    try {
        const response = await fetch(`http://localhost:5050/carts/${currentUser.id}`);
        const cart = await response.json();
        
        const cartItems = document.getElementById('cart-items');
        const cartTotal = document.getElementById('cart-total');
        
        cartItems.innerHTML = '';
        cartTotal.textContent = cart.total || 0;
        
        if (cart.items && cart.items.length > 0) {
            cart.items.forEach(item => {
                const cartItem = document.createElement('div');
                cartItem.className = 'cart-item';
                cartItem.innerHTML = `
                    <h4>${item.product.name}</h4>
                    <p>Cantidad: ${item.quantity}</p>
                    <p>Precio: $${item.product.price * item.quantity}</p>
                    <button onclick="removeFromCart(${item.product.id})">Eliminar</button>
                `;
                cartItems.appendChild(cartItem);
            });
            
            document.getElementById('checkout-btn').disabled = false;
        } else {
            cartItems.innerHTML = '<p>El carrito está vacío</p>';
            document.getElementById('checkout-btn').disabled = true;
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

async function removeFromCart(productId) {
    try {
        await fetch(`http://localhost:5050/carts/${currentUser.id}/${productId}`, {
            method: 'DELETE'
        });
        
        loadCart();
    } catch (error) {
        console.error('Error:', error);
    }
}

async function placeOrder() {
    try {

        if (!currentStore || !currentStore.id) {
            alert('Error: No hay una tienda seleccionada. Por favor, ve a una tienda primero.');
            return;
        }

        const cartResponse = await fetch(`http://localhost:5050/carts/${currentUser.id}`);
        const cart = await cartResponse.json();
        
        if (!cart.items || cart.items.length === 0) {
            alert('El carrito está vacío');
            return;
        }

        const orderData = {
            userId: currentUser.id,
            storeId: currentStore.id,
            products: cart.items.map(item => ({
                id: item.product.id,
                name: item.product.name,
                price: item.product.price,
                quantity: item.quantity
            })),
            address: "Carrera 10 # 20-30",
            paymentMethod: "credit_card"
        };
        
        const orderResponse = await fetch('http://localhost:5050/orders', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(orderData)
        });
        
        if (orderResponse.ok) {
            await fetch(`http://localhost:5050/carts/${currentUser.id}`, {
                method: 'DELETE'
            });
            
            alert('¡Pedido realizado con éxito!');
            showSection('stores');
            loadCart();
            loadOrders();
        } else {
            const errorData = await orderResponse.json();
            alert('Error al realizar el pedido: ' + (errorData.message || 'Error desconocido'));
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error de conexión al realizar el pedido');
    }
}

async function loadOrders() {
    try {
        const response = await fetch(`http://localhost:5050/orders?userId=${currentUser.id}`);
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
                `;
                ordersList.appendChild(orderCard);
            });
        } else {
            ordersList.innerHTML = '<p>No tienes órdenes realizadas</p>';
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

function setCredentials(email, password) {
    document.getElementById('email').value = email;
    document.getElementById('password').value = password;
}

function checkCurrentState() {
    console.log('Current User:', currentUser);
    console.log('Current Store:', currentStore);
    console.log('Current Store ID:', currentStore ? currentStore.id : 'null');
    
    fetch(`http://localhost:5050/carts/${currentUser.id}`)
        .then(response => response.json())
        .then(cart => console.log('Carrito:', cart))
        .catch(error => console.error('Error carrito:', error));
}