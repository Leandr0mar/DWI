-- Ejecutar después de V20261119__independizar_historial_de_pedidos_y_stock.sql,
-- que elimina columnas antiguas de pedido/detalle que el modelo actual ya no escribe.
-- Los pedidos del checkout los crea el cliente y no tienen un administrador asociado.
ALTER TABLE historial_stock ALTER COLUMN id_admin DROP NOT NULL;
