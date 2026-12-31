// ============================================================
// INVENTORY SERVICE — Multi-Location Stock (Gudang & POS), Movement, Transfer
// ============================================================
const InventoryService = {
    KEYS: {
        PRODUCTS: Storage.KEYS.PRODUCTS,
        MOVEMENTS: Storage.KEYS.MOVEMENTS
    },

    // ---- Products / Stock ----
    initProducts() {
        const existing = Storage.get(this.KEYS.PRODUCTS, null);
        if (!existing) {
            // New (real) tenants get catalog with 0 stock
            // Demo tenant gets demo stock levels
            const seed = Storage.isDemoTenant()
                ? DemoData.products
                : DemoData.products.map(p => ({ ...p, stock: 0, posStock: 0, batch: '', expiryDate: '' }));
            Storage.set(this.KEYS.PRODUCTS, seed);
        } else {
            // Ensure backwards-compatibility with older saved data without posStock
            let modified = false;
            const migrated = existing.map(p => {
                let updated = false;
                const item = { ...p };
                if (item.posStock === undefined) {
                    item.posStock = Storage.isDemoTenant() ? Math.min(10, item.stock || 0) : 0;
                    updated = true;
                }
                if (item.stock === undefined) {
                    item.stock = 0;
                    updated = true;
                }
                if (updated) modified = true;
                return item;
            });
            if (modified) {
                Storage.set(this.KEYS.PRODUCTS, migrated);
            }
        }
    },

    initMovements() {
        const existing = Storage.get(this.KEYS.MOVEMENTS, null);
        if (!existing) {
            const seed = Storage.isDemoTenant() ? (DemoData.stockMovements || []) : [];
            Storage.set(this.KEYS.MOVEMENTS, seed);
        }
    },

    getAllProducts() {
        const list = Storage.get(this.KEYS.PRODUCTS, DemoData.products);
        return list.map(p => ({
            ...p,
            stock: Number(p.stock) || 0,
            posStock: Number(p.posStock) || 0,
            totalStock: (Number(p.stock) || 0) + (Number(p.posStock) || 0)
        }));
    },

    getProduct(sku) {
        return this.getAllProducts().find(p => p.sku === sku) || null;
    },

    updateProduct(sku, data) {
        const products = this.getAllProducts();
        const idx = products.findIndex(p => p.sku === sku);
        if (idx !== -1) {
            products[idx] = { ...products[idx], ...data };
            // Ensure numeric integrity
            if (data.stock !== undefined) products[idx].stock = Math.max(0, Number(data.stock) || 0);
            if (data.posStock !== undefined) products[idx].posStock = Math.max(0, Number(data.posStock) || 0);
            Storage.set(this.KEYS.PRODUCTS, products);
            return products[idx];
        }
        return null;
    },

    addProduct(data) {
        const products = this.getAllProducts();
        const newProduct = {
            ...data,
            stock: Math.max(0, Number(data.stock) || 0),
            posStock: Math.max(0, Number(data.posStock) || 0)
        };
        products.push(newProduct);
        Storage.set(this.KEYS.PRODUCTS, products);
        return newProduct;
    },

    deleteProduct(sku) {
        const products = this.getAllProducts();
        const filtered = products.filter(p => p.sku !== sku);
        if (filtered.length !== products.length) {
            Storage.set(this.KEYS.PRODUCTS, filtered);
            return true;
        }
        return false;
    },

    // ---- Stock Transfer (Gudang ⇄ POS / Etalase) ----
    transferStock({ sku, direction, qty, notes, operator }) {
        // direction: 'GUDANG_TO_POS' or 'POS_TO_GUDANG'
        const product = this.getProduct(sku);
        if (!product) {
            return { success: false, message: `Produk dengan SKU ${sku} tidak ditemukan!` };
        }

        const transferQty = Number(qty);
        if (isNaN(transferQty) || transferQty <= 0) {
            return { success: false, message: 'Jumlah transfer harus lebih dari 0!' };
        }

        if (direction === 'GUDANG_TO_POS') {
            if (product.stock < transferQty) {
                return {
                    success: false,
                    message: `Stok Gudang tidak mencukupi! Tersedia di Gudang: ${product.stock} ${product.unit}`
                };
            }
            const newWarehouseStock = product.stock - transferQty;
            const newPosStock = product.posStock + transferQty;

            this.updateProduct(sku, {
                stock: newWarehouseStock,
                posStock: newPosStock
            });

            this.addMovement({
                sku: product.sku,
                productName: product.name,
                type: 'TRANSFER_TO_POS',
                qty: transferQty,
                unit: product.unit,
                refType: 'Mutasi Internal',
                refNumber: `TRF-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Utils.generateId().slice(0, 4).toUpperCase()}`,
                note: notes || `Transfer Stok: Gudang Utama ➔ Etalase Kasir (POS)`,
                date: new Date().toISOString(),
                operator: operator || 'Petugas Farmasi'
            }, false); // false to not double adjust

            return {
                success: true,
                message: `Berhasil transfer ${transferQty} ${product.unit} ${product.name} ke Etalase POS!`,
                product: this.getProduct(sku)
            };
        } else if (direction === 'POS_TO_GUDANG') {
            if (product.posStock < transferQty) {
                return {
                    success: false,
                    message: `Stok POS/Etalase tidak mencukupi! Tersedia di POS: ${product.posStock} ${product.unit}`
                };
            }
            const newWarehouseStock = product.stock + transferQty;
            const newPosStock = product.posStock - transferQty;

            this.updateProduct(sku, {
                stock: newWarehouseStock,
                posStock: newPosStock
            });

            this.addMovement({
                sku: product.sku,
                productName: product.name,
                type: 'TRANSFER_TO_GUDANG',
                qty: transferQty,
                unit: product.unit,
                refType: 'Mutasi Internal',
                refNumber: `TRF-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Utils.generateId().slice(0, 4).toUpperCase()}`,
                note: notes || `Retur Stok: Etalase Kasir (POS) ➔ Gudang Utama`,
                date: new Date().toISOString(),
                operator: operator || 'Petugas Farmasi'
            }, false);

            return {
                success: true,
                message: `Berhasil retur ${transferQty} ${product.unit} ${product.name} ke Gudang Utama!`,
                product: this.getProduct(sku)
            };
        }

        return { success: false, message: 'Arah transfer tidak valid!' };
    },

    // ---- Stock Movement ----
    getAllMovements() {
        return Storage.get(this.KEYS.MOVEMENTS, DemoData.stockMovements);
    },

    addMovement(movement, autoAdjustStock = true) {
        const movements = this.getAllMovements();
        movement.id = Utils.generateId();
        movement.date = movement.date || new Date().toISOString();
        movement.operator = movement.operator || 'Admin Farmasi';
        movements.unshift(movement);
        Storage.set(this.KEYS.MOVEMENTS, movements);

        if (autoAdjustStock) {
            const product = this.getProduct(movement.sku);
            if (product) {
                let newStock = product.stock;
                let newPosStock = product.posStock;

                if (movement.type === 'IN') {
                    // Masuk ke Gudang
                    newStock += movement.qty;
                } else if (movement.type === 'OUT') {
                    // Keluar dari Gudang
                    newStock = Math.max(0, newStock - movement.qty);
                } else if (movement.type === 'OUT_POS' || movement.type === 'OUT (Penjualan Kasir)') {
                    // Keluar dari POS
                    newPosStock = Math.max(0, newPosStock - movement.qty);
                } else if (movement.type === 'ADJ') {
                    // Adjustment Gudang
                    newStock = Math.max(0, newStock + movement.qty);
                }

                this.updateProduct(movement.sku, {
                    stock: newStock,
                    posStock: newPosStock
                });
            }
        }
        return movement;
    },

    // ---- Expiry Monitoring ----
    getExpiryItems(thresholdDays = 90) {
        const products = this.getAllProducts();
        const now = new Date();
        return products
            .filter(p => p.expiryDate)
            .map(p => {
                const expiry = new Date(p.expiryDate);
                const diffMs = expiry - now;
                const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
                let severity = 'safe';
                if (daysLeft <= 0) severity = 'expired';
                else if (daysLeft <= 30) severity = 'critical';
                else if (daysLeft <= thresholdDays) severity = 'warning';
                return { ...p, daysLeft, severity };
            })
            .sort((a, b) => a.daysLeft - b.daysLeft);
    },

    // ---- Stats for dashboard ----
    getStats() {
        const products = this.getAllProducts();
        const totalSKU = products.length;
        const totalStockValue = products.reduce((sum, p) => sum + (((p.stock || 0) + (p.posStock || 0)) * (p.hna || 0)), 0);
        const warehouseStockTotal = products.reduce((sum, p) => sum + (p.stock || 0), 0);
        const posStockTotal = products.reduce((sum, p) => sum + (p.posStock || 0), 0);
        const lowStock = products.filter(p => ((p.stock || 0) + (p.posStock || 0)) < (p.minStock || 0)).length;
        const outOfStock = products.filter(p => ((p.stock || 0) + (p.posStock || 0)) === 0).length;
        const lowPosStock = products.filter(p => (p.posStock || 0) <= 0).length;
        const expiryItems = this.getExpiryItems(90);
        const nearExpiry = expiryItems.filter(p => p.severity === 'warning' || p.severity === 'critical').length;
        const expired = expiryItems.filter(p => p.severity === 'expired').length;

        return {
            totalSKU,
            totalStockValue,
            warehouseStockTotal,
            posStockTotal,
            lowStock,
            outOfStock,
            lowPosStock,
            nearExpiry,
            expired,
            pendingTransfers: this.getPendingTransferRequestsCount()
        };
    },

    // ---- Transfer Requests & Approval Workflow ----
    getAllTransferRequests() {
        return Storage.get(Storage.KEYS.TRANSFER_REQUESTS, []);
    },

    createTransferRequest({ sku, direction, qty, notes, requester, requesterRole }) {
        const product = this.getProduct(sku);
        if (!product) {
            return { success: false, message: `Produk SKU ${sku} tidak ditemukan!` };
        }

        const transferQty = Number(qty);
        if (isNaN(transferQty) || transferQty <= 0) {
            return { success: false, message: 'Jumlah transfer harus lebih dari 0!' };
        }

        // Validate source stock
        if (direction === 'GUDANG_TO_POS' && product.stock < transferQty) {
            return {
                success: false,
                message: `Stok Gudang Utama tidak mencukupi! Tersedia di Gudang: ${product.stock} ${product.unit}`
            };
        }
        if (direction === 'POS_TO_GUDANG' && product.posStock < transferQty) {
            return {
                success: false,
                message: `Stok Etalase POS tidak mencukupi! Tersedia di POS: ${product.posStock} ${product.unit}`
            };
        }

        const isApprover = ['Super Admin', 'Apoteker Penanggung Jawab (APJ)', 'Apoteker Pendamping', 'Petugas Gudang', 'Admin', 'Kepala Gudang'].includes(requesterRole);

        const now = new Date();
        const pad = n => String(n).padStart(2, '0');
        const dateKey = `${now.getFullYear()}${pad(now.getMonth()+1)}${pad(now.getDate())}`;
        const reqId = `TRF-REQ-${dateKey}-${Utils.generateId().slice(0, 4).toUpperCase()}`;

        // If requester is an approver, we can directly transfer and mark as Approved
        if (isApprover) {
            const transferResult = this.transferStock({
                sku,
                direction,
                qty: transferQty,
                notes: notes || `Direct Transfer oleh ${requester}`,
                operator: requester
            });

            if (!transferResult.success) return transferResult;

            const requests = this.getAllTransferRequests();
            const newRequest = {
                id: reqId,
                requestNo: reqId,
                sku: product.sku,
                productName: product.name,
                direction,
                qty: transferQty,
                unit: product.unit,
                status: 'Approved',
                requester: requester || 'Admin/APJ',
                requesterRole: requesterRole || 'APJ',
                requestedAt: now.toISOString(),
                approvedBy: requester || 'Admin/APJ',
                approvedAt: now.toISOString(),
                notes: notes || 'Direct Transfer (Otoritas Penuh)',
                isDirect: true
            };
            requests.unshift(newRequest);
            Storage.set(Storage.KEYS.TRANSFER_REQUESTS, requests);

            return {
                success: true,
                isDirect: true,
                message: transferResult.message,
                request: newRequest
            };
        }

        // If requester is Kasir / non-approver -> create a pending request
        const requests = this.getAllTransferRequests();
        const newRequest = {
            id: reqId,
            requestNo: reqId,
            sku: product.sku,
            productName: product.name,
            direction,
            qty: transferQty,
            unit: product.unit,
            status: 'Pending Approval',
            requester: requester || 'Petugas Kasir',
            requesterRole: requesterRole || 'Petugas Kasir',
            requestedAt: now.toISOString(),
            approvedBy: null,
            approvedAt: null,
            rejectionReason: null,
            notes: notes || 'Permintaan restock etalase dari kasir'
        };
        requests.unshift(newRequest);
        Storage.set(Storage.KEYS.TRANSFER_REQUESTS, requests);

        return {
            success: true,
            isDirect: false,
            message: `Permintaan transfer ${transferQty} ${product.unit} ${product.name} berhasil diajukan! Menunggu persetujuan Gudang/APJ.`,
            request: newRequest
        };
    },

    approveTransferRequest(requestId, approverUser) {
        const requests = this.getAllTransferRequests();
        const idx = requests.findIndex(r => r.id === requestId);
        if (idx === -1) {
            return { success: false, message: 'Data permintaan transfer tidak ditemukan!' };
        }

        const req = requests[idx];
        if (req.status !== 'Pending Approval') {
            return { success: false, message: `Permintaan transfer ini sudah berstatus ${req.status}!` };
        }

        const approverName = approverUser ? approverUser.name : 'Apoteker Penanggung Jawab (APJ)';
        const approverRole = approverUser ? approverUser.role : 'APJ';

        // Check permission
        const isAuthorized = ['Super Admin', 'Apoteker Penanggung Jawab (APJ)', 'Apoteker Pendamping', 'Petugas Gudang', 'Admin', 'Kepala Gudang'].includes(approverRole);
        if (!isAuthorized) {
            return { success: false, message: 'Anda tidak memiliki hak otorisasi untuk menyetujui mutasi stok!' };
        }

        // Execute stock transfer
        const transferResult = this.transferStock({
            sku: req.sku,
            direction: req.direction,
            qty: req.qty,
            notes: `Approval Permintaan ${req.requestNo} dari ${req.requester}`,
            operator: approverName
        });

        if (!transferResult.success) {
            return transferResult;
        }

        // Update request status
        requests[idx].status = 'Approved';
        requests[idx].approvedBy = `${approverName} (${approverRole})`;
        requests[idx].approvedAt = new Date().toISOString();
        Storage.set(Storage.KEYS.TRANSFER_REQUESTS, requests);

        return {
            success: true,
            message: `Permintaan ${req.requestNo} berhasil disetujui! Stok ${req.productName} telah berpindah ke ${req.direction === 'GUDANG_TO_POS' ? 'Etalase POS' : 'Gudang Utama'}.`,
            request: requests[idx]
        };
    },

    rejectTransferRequest(requestId, approverUser, reason) {
        const requests = this.getAllTransferRequests();
        const idx = requests.findIndex(r => r.id === requestId);
        if (idx === -1) {
            return { success: false, message: 'Data permintaan transfer tidak ditemukan!' };
        }

        const req = requests[idx];
        if (req.status !== 'Pending Approval') {
            return { success: false, message: `Permintaan transfer ini sudah berstatus ${req.status}!` };
        }

        const approverName = approverUser ? approverUser.name : 'Apoteker Penanggung Jawab (APJ)';
        const approverRole = approverUser ? approverUser.role : 'APJ';

        requests[idx].status = 'Rejected';
        requests[idx].approvedBy = `${approverName} (${approverRole})`;
        requests[idx].approvedAt = new Date().toISOString();
        requests[idx].rejectionReason = reason || 'Tidak disetujui oleh petugas';
        Storage.set(Storage.KEYS.TRANSFER_REQUESTS, requests);

        return {
            success: true,
            message: `Permintaan transfer ${req.requestNo} telah ditolak.`,
            request: requests[idx]
        };
    },

    getPendingTransferRequestsCount() {
        return this.getAllTransferRequests().filter(r => r.status === 'Pending Approval').length;
    }
};
