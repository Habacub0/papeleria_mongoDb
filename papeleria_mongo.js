// AHD1 (RA2) · Base de datos de la Papelería El Estudiante
// Ejecutar con mongosh sobre una base papeleria nueva.

// 1. Seleccionar la base de datos
db = db.getSiblingDB('papeleria');

// 2. Crear las colecciones y validar los campos de productos
db.createCollection('categorias');
db.createCollection('productos', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['codigo', 'nombre', 'precio', 'stock', 'categoria_id'],
      properties: {
        codigo: { bsonType: 'string' },
        nombre: { bsonType: 'string' },
        precio: { bsonType: ['double', 'int'], minimum: 0 },
        stock: { bsonType: 'int', minimum: 0 },
        categoria_id: { bsonType: 'objectId' }
      }
    }
  }
});
db.createCollection('clientes');
db.createCollection('ventas');
printjson(db.getCollectionNames());

// 3. Evitar códigos de producto y nombres de categoría duplicados
db.productos.createIndex({ codigo: 1 }, { unique: true });
db.categorias.createIndex({ nombre: 1 }, { unique: true });

// 4. Insertar categorías y conservar sus identificadores
const cat = db.categorias.insertMany([
  { nombre: 'Cuadernos', descripcion: 'Cuadernos y libretas' },
  { nombre: 'Escritura', descripcion: 'Lápices, lapiceros y marcadores' },
  { nombre: 'Arte', descripcion: 'Colores, crayones y pinturas' }
]).insertedIds;

// Insertar los cinco productos de la guía
db.productos.insertMany([
  { codigo: 'CUA-001', nombre: 'Cuaderno espiral 100 hojas', precio: 18.50, stock: NumberInt(40), categoria_id: cat[0] },
  { codigo: 'CUA-002', nombre: 'Libreta de bolsillo', precio: 7.00, stock: NumberInt(25), categoria_id: cat[0] },
  { codigo: 'ESC-001', nombre: 'Lápiz HB', precio: 1.50, stock: NumberInt(200), categoria_id: cat[1] },
  { codigo: 'ESC-002', nombre: 'Lapicero azul', precio: 2.25, stock: NumberInt(150), categoria_id: cat[1] },
  {
    codigo: 'ART-001',
    nombre: 'Caja de crayones 12',
    precio: 12.00,
    stock: NumberInt(8),
    categoria_id: cat[2],
    etiquetas: ['infantil', 'colores']
  }
]);

// Completar el catálogo con cinco productos adicionales
db.productos.insertMany([
  { codigo: 'CUA-003', nombre: 'Cuaderno cuadriculado 80 hojas', precio: 14.50, stock: NumberInt(30), categoria_id: cat[0] },
  { codigo: 'CUA-004', nombre: 'Cuaderno de composición 100 hojas', precio: 16.00, stock: NumberInt(18), categoria_id: cat[0] },
  { codigo: 'ESC-003', nombre: 'Marcador permanente negro', precio: 6.75, stock: NumberInt(24), categoria_id: cat[1] },
  { codigo: 'ESC-004', nombre: 'Resaltador amarillo', precio: 5.50, stock: NumberInt(9), categoria_id: cat[1] },
  { codigo: 'ART-002', nombre: 'Caja de lápices de colores 12', precio: 22.50, stock: NumberInt(15), categoria_id: cat[2] }
]);

// Insertar clientes con la dirección embebida cuando esté disponible
db.clientes.insertMany([
  { nombre: 'Consumidor Final', nit: 'CF' },
  {
    nombre: 'Ana López',
    nit: '1234567-8',
    telefono: '5555-1234',
    direccion: { zona: 1, ciudad: 'Quetzaltenango' }
  },
  {
    nombre: 'Cliente de prueba 1',
    nit: 'PRUEBA-001',
    direccion: { zona: 2, ciudad: 'Sololá' }
  },
  {
    nombre: 'Cliente de prueba 2',
    nit: 'PRUEBA-002',
    direccion: { zona: 1, ciudad: 'Panajachel' }
  }
]);

// Preparar tres ventas con un cliente referenciado y el detalle embebido
const ventasPrueba = [
  {
    nit: '1234567-8',
    detalle: [
      { codigo: 'ART-002', cantidad: 1 },
      { codigo: 'ESC-004', cantidad: 2 }
    ]
  },
  {
    nit: 'PRUEBA-001',
    detalle: [
      { codigo: 'CUA-003', cantidad: 3 },
      { codigo: 'ESC-003', cantidad: 2 }
    ]
  },
  {
    nit: 'PRUEBA-002',
    detalle: [
      { codigo: 'CUA-004', cantidad: 2 },
      { codigo: 'ESC-002', cantidad: 3 }
    ]
  }
];

const documentosVentas = ventasPrueba.map(({ nit, detalle }) => {
  const cliente = db.clientes.findOne({ nit });
  const items = detalle.map(({ codigo, cantidad }) => {
    const producto = db.productos.findOne({ codigo });

    // Conservar el nombre y el precio del producto al registrar la venta
    return {
      producto_id: producto._id,
      nombre: producto.nombre,
      cantidad,
      precio: producto.precio,
      subtotal: cantidad * producto.precio
    };
  });

  return {
    cliente_id: cliente._id,
    fecha: new Date(),
    items,
    total: items.reduce((suma, item) => suma + item.subtotal, 0)
  };
});

db.ventas.insertMany(documentosVentas);

// 5. Buscar productos con filtros, proyección, orden y límite
printjson(db.productos.find().toArray());
printjson(db.productos.findOne({ codigo: 'ESC-002' }));
printjson(db.productos.find({ precio: { $lt: 10 } }).toArray());
printjson(db.productos.find(
  { stock: { $lte: 10 } },
  { nombre: 1, stock: 1, _id: 0 }
).toArray());
printjson(db.productos.find({ nombre: { $regex: 'cuaderno', $options: 'i' } }).toArray());
printjson(db.productos.find({ codigo: { $in: ['CUA-001', 'ART-001'] } }).toArray());
printjson(db.productos.find().sort({ precio: -1 }).limit(3).toArray());
printjson(db.productos.countDocuments({ categoria_id: cat[1] }));

// 6. Modificar precio, stock, proveedor y dirección
printjson(db.productos.updateOne({ codigo: 'ESC-002' }, { $set: { precio: 2.50 } }));
db.productos.updateOne({ codigo: 'ART-001' }, { $inc: { stock: NumberInt(20) } });
db.productos.updateMany(
  { categoria_id: cat[0] },
  { $set: { proveedor: 'Distribuidora Escolar' } }
);
db.clientes.updateOne(
  { nit: '1234567-8' },
  { $set: { 'direccion.zona': 3 } }
);

// 7. Insertar y eliminar un producto temporal
db.productos.insertOne({
  codigo: 'TMP-001',
  nombre: 'Producto de prueba',
  precio: 1,
  stock: NumberInt(1),
  categoria_id: cat[0]
});
printjson(db.productos.deleteOne({ codigo: 'TMP-001' }));

// 8. Consultar las ventas con el nombre del cliente
printjson(db.ventas.aggregate([
  {
    $lookup: {
      from: 'clientes',
      localField: 'cliente_id',
      foreignField: '_id',
      as: 'cliente'
    }
  },
  { $unwind: '$cliente' },
  {
    $project: {
      _id: 0,
      fecha: 1,
      total: 1,
      'cliente.nombre': 1,
      productos: { $size: '$items' }
    }
  }
]).toArray());

// Sumar unidades y subtotales por producto
printjson(db.ventas.aggregate([
  { $unwind: '$items' },
  {
    $group: {
      _id: '$items.nombre',
      unidades: { $sum: '$items.cantidad' },
      total: { $sum: '$items.subtotal' }
    }
  },
  { $sort: { total: -1 } }
]).toArray());

// 9. Probar la validación con un producto al que le falta el precio
try {
  db.productos.insertOne({
    codigo: 'MAL-001',
    nombre: 'Sin precio',
    stock: NumberInt(1),
    categoria_id: cat[0]
  });
  throw new Error('El esquema aceptó un producto sin precio.');
} catch (e) {
  if (e.code !== 121) {
    throw e;
  }
  print('Validación funcionando: ' + e.message);
}
