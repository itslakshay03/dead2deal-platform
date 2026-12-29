ALTER TABLE "InventoryItem" DROP CONSTRAINT "InventoryItem_quantity_positive";
ALTER TABLE "InventoryItem" ADD CONSTRAINT "InventoryItem_quantity_positive" CHECK ("quantity" >= 0);
