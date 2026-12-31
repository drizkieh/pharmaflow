// ============================================================
// MASTER DATA SERVICE — Supplier & Product Catalog
// ============================================================

const SupplierService = {
    initSuppliers() {
        const existing = Storage.get(Storage.KEYS.SUPPLIERS, null);
        if (!existing) {
            const seed = Storage.isDemoTenant() ? (DemoData.supplierDetails || []) : [];
            Storage.set(Storage.KEYS.SUPPLIERS, seed);
        }
    },

    getAllSuppliers() {
        return Storage.get(Storage.KEYS.SUPPLIERS, DemoData.supplierDetails);
    },

    getSupplier(id) {
        const list = this.getAllSuppliers();
        return list.find(s => s.id === id) || null;
    },

    addSupplier(data) {
        const list = this.getAllSuppliers();
        const newSupplier = {
            id: Utils.generateId(),
            code: data.code || `PBF-${Date.now().toString().slice(-4)}`,
            name: data.name,
            licenseNo: data.licenseNo || '-',
            pic: data.pic || '-',
            phone: data.phone || '-',
            email: data.email || '-',
            address: data.address || '-',
            paymentTerms: data.paymentTerms || 'Net 30 Days',
            status: data.status || 'Active',
            createdAt: new Date().toISOString()
        };
        list.push(newSupplier);
        Storage.set(Storage.KEYS.SUPPLIERS, list);
        return newSupplier;
    },

    updateSupplier(id, data) {
        const list = this.getAllSuppliers();
        const idx = list.findIndex(s => s.id === id);
        if (idx !== -1) {
            list[idx] = {
                ...list[idx],
                ...data,
                updatedAt: new Date().toISOString()
            };
            Storage.set(Storage.KEYS.SUPPLIERS, list);
            return list[idx];
        }
        return null;
    },

    deleteSupplier(id) {
        const list = this.getAllSuppliers();
        const filtered = list.filter(s => s.id !== id);
        if (filtered.length !== list.length) {
            Storage.set(Storage.KEYS.SUPPLIERS, filtered);
            return true;
        }
        return false;
    }
};

const ProductMasterService = {
    getAllProducts() {
        return InventoryService.getAllProducts();
    },

    getProduct(sku) {
        return InventoryService.getProduct(sku);
    },

    addProduct(data) {
        return InventoryService.addProduct(data);
    },

    updateProduct(sku, data) {
        return InventoryService.updateProduct(sku, data);
    },

    deleteProduct(sku) {
        return InventoryService.deleteProduct(sku);
    }
};
