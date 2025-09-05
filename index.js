const express = require("express");
const path = require("path");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

app.use("/app1", express.static(path.join(__dirname, "app1")));
app.use("/app2", express.static(path.join(__dirname, "app2")));
app.use("/app3", express.static(path.join(__dirname, "app3")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/test-credentials", (req, res) => {
  const credentials = {
    consumers: [
      { email: "juan@email.com", password: "123", name: "Juan Pérez" },
      { email: "maria@email.com", password: "123", name: "María García" }
    ],
    stores: [
      { email: "tienda@email.com", password: "123", name: "Tienda ABC", storeId: 1 },
      { email: "tienda2@email.com", password: "123", name: "Tienda XYZ", storeId: 2 }
    ],
    riders: [
      { email: "repartidor@email.com", password: "123", name: "Repartidor 1" }
    ]
  };
  res.json(credentials);
});

let users = [
  { id: 1, name: "Juan Pérez", email: "juan@email.com", password: "123", type: "consumer" },
  { id: 2, name: "María García", email: "maria@email.com", password: "123", type: "consumer" },
  { id: 3, name: "Tienda ABC", email: "tienda@email.com", password: "123", type: "store", storeId: 1 },
  { id: 4, name: "Tienda XYZ", email: "tienda2@email.com", password: "123", type: "store", storeId: 2 },
  { id: 5, name: "Repartidor 1", email: "repartidor@email.com", password: "123", type: "rider" }
];

let stores = [
  { id: 1, name: "Restaurante ABC", open: true, address: "Calle 123" },
  { id: 2, name: "Supermercado XYZ", open: false, address: "Avenida 456" }
];

let products = [
  { id: 1, storeId: 1, name: "Pizza Margarita", price: 25000, description: "Pizza con queso y tomate" },
  { id: 2, storeId: 1, name: "Hamburguesa", price: 18000, description: "Hamburguesa con papas" },
  { id: 3, storeId: 2, name: "Arroz", price: 5000, description: "Arroz blanco" },
  { id: 4, storeId: 2, name: "Leche", price: 3000, description: "Leche entera" }
];

let orders = [
  { 
    id: 1, 
    userId: 1, 
    storeId: 1, 
    riderId: null, 
    status: "pending", 
    products: [{id: 1, name: "Pizza Margarita", price: 25000, quantity: 2}], 
    total: 50000, 
    address: "Carrera 10 # 20-30", 
    paymentMethod: "credit_card",
    createdAt: new Date()
  }
];

let carts = {};

app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

app.post("/login", (req, res) => {
  const { email, password } = req.body;
  const user = users.find(u => u.email === email && u.password === password);
  
  if (user) {
    res.status(200).json({ 
      success: true, 
      user: { 
        id: user.id, 
        name: user.name, 
        email: user.email, 
        type: user.type,
        storeId: user.storeId || null
      } 
    });
  } else {
    res.status(401).json({ success: false, message: "Credenciales incorrectas" });
  }
});

app.get("/users", (req, res) => {
  res.status(200).json(users);
});

app.get("/stores", (req, res) => {
  res.status(200).json(stores);
});

app.get("/stores/:id", (req, res) => {
  const store = stores.find(s => s.id === parseInt(req.params.id));
  if (store) {
    res.status(200).json(store);
  } else {
    res.status(404).json({ message: "Tienda no encontrada" });
  }
});

app.patch("/stores/:id", (req, res) => {
  const storeId = parseInt(req.params.id);
  const { open } = req.body;
  const storeIndex = stores.findIndex(s => s.id === storeId);
  
  if (storeIndex !== -1) {
    stores[storeIndex].open = open;
    res.status(200).json(stores[storeIndex]);
  } else {
    res.status(404).json({ message: "Tienda no encontrada" });
  }
});

app.get("/products", (req, res) => {
  const storeId = req.query.storeId;
  if (storeId) {
    const storeProducts = products.filter(p => p.storeId === parseInt(storeId));
    res.status(200).json(storeProducts);
  } else {
    res.status(200).json(products);
  }
});

app.post("/products", (req, res) => {
  const { storeId, name, price, description } = req.body;
  const newProduct = {
    id: products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1,
    storeId,
    name,
    price,
    description
  };
  products.push(newProduct);
  res.status(201).json(newProduct);
});

app.get("/orders", (req, res) => {
  const { status, userId, storeId, riderId } = req.query;
  let filteredOrders = orders;
  
  if (status) {
    filteredOrders = filteredOrders.filter(o => o.status === status);
  }
  if (userId) {
    filteredOrders = filteredOrders.filter(o => o.userId === parseInt(userId));
  }
  if (storeId) {
    filteredOrders = filteredOrders.filter(o => o.storeId === parseInt(storeId));
  }
  if (riderId) {
    filteredOrders = filteredOrders.filter(o => o.riderId === parseInt(riderId));
  }
  
  res.status(200).json(filteredOrders);
});

app.get("/orders/:id", (req, res) => {
  const order = orders.find(o => o.id === parseInt(req.params.id));
  if (order) {
    res.status(200).json(order);
  } else {
    res.status(404).json({ message: "Orden no encontrada" });
  }
});

app.post("/orders", (req, res) => {
  try {
    const { userId, storeId, products: orderProducts, address, paymentMethod } = req.body;
    
    if (!userId || !storeId || !orderProducts || !address || !paymentMethod) {
      return res.status(400).json({ message: "Datos incompletos para crear la orden" });
    }
    
    if (!orderProducts.length) {
      return res.status(400).json({ message: "La orden debe tener productos" });
    }
    
    const total = orderProducts.reduce((sum, product) => sum + (product.price * product.quantity), 0);
    
    const newOrder = {
      id: orders.length > 0 ? Math.max(...orders.map(o => o.id)) + 1 : 1,
      userId,
      storeId,
      riderId: null,
      status: "pending",
      products: orderProducts,
      total,
      address,
      paymentMethod,
      createdAt: new Date()
    };
    
    orders.push(newOrder);
    res.status(201).json(newOrder);
    
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ message: "Error interno del servidor" });
  }
});

app.patch("/orders/:id", (req, res) => {
  const orderId = parseInt(req.params.id);
  const { status, riderId } = req.body;
  const orderIndex = orders.findIndex(o => o.id === orderId);
  
  if (orderIndex !== -1) {
    if (status) orders[orderIndex].status = status;
    if (riderId) orders[orderIndex].riderId = riderId;
    res.status(200).json(orders[orderIndex]);
  } else {
    res.status(404).json({ message: "Orden no encontrada" });
  }
});

app.patch("/orders/:id/reject", (req, res) => {
  const orderId = parseInt(req.params.id);
  const orderIndex = orders.findIndex(o => o.id === orderId);
  
  if (orderIndex !== -1) {

    orders[orderIndex].status = "pending";
    orders[orderIndex].riderId = null;
    res.status(200).json(orders[orderIndex]);
  } else {
    res.status(404).json({ message: "Orden no encontrada" });
  }
});

app.get("/carts/:userId", (req, res) => {
  const userId = req.params.userId;
  if (carts[userId]) {
    res.status(200).json(carts[userId]);
  } else {
    res.status(200).json({ items: [], total: 0 });
  }
});

app.post("/carts/:userId", (req, res) => {
  const userId = req.params.userId;
  const { product, quantity } = req.body;
  
  if (!carts[userId]) {
    carts[userId] = { items: [], total: 0 };
  }
  
  const existingItemIndex = carts[userId].items.findIndex(item => item.product.id === product.id);
  
  if (existingItemIndex !== -1) {
    carts[userId].items[existingItemIndex].quantity += quantity;
  } else {
    carts[userId].items.push({ product, quantity });
  }
  
  carts[userId].total = carts[userId].items.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  
  res.status(200).json(carts[userId]);
});

app.delete("/carts/:userId/:productId", (req, res) => {
  const userId = req.params.userId;
  const productId = parseInt(req.params.productId);
  
  if (carts[userId]) {
    carts[userId].items = carts[userId].items.filter(item => item.product.id !== productId);
    carts[userId].total = carts[userId].items.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    res.status(200).json(carts[userId]);
  } else {
    res.status(404).json({ message: "Carrito no encontrado" });
  }
});

app.delete("/carts/:userId", (req, res) => {
  const userId = req.params.userId;
  if (carts[userId]) {
    carts[userId] = { items: [], total: 0 };
    res.status(200).json({ message: "Carrito vaciado" });
  } else {
    res.status(404).json({ message: "Carrito no encontrado" });
  }
});

app.get("/sample-data", (req, res) => {
  res.json({
    users: users,
    stores: stores,
    products: products,
    orders: orders
  });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: "Error interno del servidor" });
});

app.use((req, res) => {
  res.status(404).json({ message: "Ruta no encontrada" });
});

const PORT = 5050;
app.listen(PORT, () => {
  console.log("Servidor ejecutándose en http://localhost:5050");
});