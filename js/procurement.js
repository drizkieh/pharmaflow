// ============================================================
// PROCUREMENT SERVICE — Purchase Orders (PO) & Goods Receiving (GR)
// ============================================================

const POService = {
    initPOs() {
        const existing = Storage.get(Storage.KEYS.PO_LIST, null);
        if (!existing) {
            const seed = Storage.isDemoTenant() ? DemoData.purchaseOrders : [];
            Storage.set(Storage.KEYS.PO_LIST, seed);
        }
    },

    getAllPOs() {
        return Storage.get(Storage.KEYS.PO_LIST, DemoData.purchaseOrders);
    },

    getPO(id) {
        const pos = this.getAllPOs();
        return pos.find(p => p.id === id) || null;
    },

    generateNextPONumber() {
        let seq = Storage.get(Storage.KEYS.PO_SEQ, 3);
        seq += 1;
        Storage.set(Storage.KEYS.PO_SEQ, seq);
        return Utils.generatePONumber(seq);
    },

    createPO(data, status = 'Draft') {
        const pos = this.getAllPOs();
        const items = (data.items || []).map(item => ({
            sku: item.sku || '',
            name: item.name || '',
            qty: Number(item.qty) || 1,
            receivedQty: Number(item.receivedQty) || 0,
            unit: item.unit || 'Box',
            hna: Number(item.hna) || 0,
            discountPct: Number(item.discountPct) || 0,
            subtotal: (Number(item.qty) || 1) * (Number(item.hna) || 0) * (1 - (Number(item.discountPct) || 0) / 100)
        }));

        const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
        const taxPct = Number(data.taxPct) !== undefined ? Number(data.taxPct) : 11;
        const taxAmount = (subtotal * taxPct) / 100;
        const grandTotal = subtotal + taxAmount;

        const newPO = {
            id: Utils.generateId(),
            poNumber: this.generateNextPONumber(),
            prNumber: data.prNumber || null,
            prId: data.prId || null,
            date: data.date || new Date().toISOString().split('T')[0],
            expectedDate: data.expectedDate || '',
            supplier: data.supplier,
            category: data.category || 'Obat Reguler',
            paymentTerms: data.paymentTerms || 'Net 30 Days',
            notes: data.notes || '',
            items: items,
            subtotal: subtotal,
            taxPct: taxPct,
            taxAmount: taxAmount,
            grandTotal: grandTotal,
            status: status,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        pos.push(newPO);
        Storage.set(Storage.KEYS.PO_LIST, pos);

        // If created from PR, update PR status to 'Ordered'
        if (data.prId) {
            PRService.updatePR(data.prId, {}, 'Ordered');
        }

        return newPO;
    },

    updatePO(id, data, status) {
        const pos = this.getAllPOs();
        const index = pos.findIndex(p => p.id === id);
        if (index !== -1) {
            let items = data.items ? data.items.map(item => ({
                sku: item.sku || '',
                name: item.name || '',
                qty: Number(item.qty) || 1,
                receivedQty: Number(item.receivedQty) || 0,
                unit: item.unit || 'Box',
                hna: Number(item.hna) || 0,
                discountPct: Number(item.discountPct) || 0,
                subtotal: (Number(item.qty) || 1) * (Number(item.hna) || 0) * (1 - (Number(item.discountPct) || 0) / 100)
            })) : pos[index].items;

            const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
            const taxPct = data.taxPct !== undefined ? Number(data.taxPct) : pos[index].taxPct;
            const taxAmount = (subtotal * taxPct) / 100;
            const grandTotal = subtotal + taxAmount;

            pos[index] = {
                ...pos[index],
                ...data,
                items: items,
                subtotal: subtotal,
                taxPct: taxPct,
                taxAmount: taxAmount,
                grandTotal: grandTotal,
                status: status || pos[index].status,
                updatedAt: new Date().toISOString()
            };
            Storage.set(Storage.KEYS.PO_LIST, pos);
            return pos[index];
        }
        return null;
    },

    deletePO(id) {
        const pos = this.getAllPOs();
        const filtered = pos.filter(p => p.id !== id);
        if (filtered.length !== pos.length) {
            Storage.set(Storage.KEYS.PO_LIST, filtered);
            return true;
        }
        return false;
    },

    sendPO(id) {
        return this.updatePO(id, {}, 'Sent');
    },

    cancelPO(id) {
        return this.updatePO(id, {}, 'Cancelled');
    },

    createPOFromPR(prId) {
        const pr = PRService.getPR(prId);
        if (!pr) return null;

        const date = new Date();
        const expDate = new Date();
        expDate.setDate(date.getDate() + 3);

        const poData = {
            prNumber: pr.prNumber,
            prId: pr.id,
            date: date.toISOString().split('T')[0],
            expectedDate: expDate.toISOString().split('T')[0],
            supplier: pr.supplier,
            category: pr.category,
            paymentTerms: 'Net 30 Days',
            notes: `Dibuat otomatis dari ${pr.prNumber}. Catatan: ${pr.notes || '-'}`,
            items: pr.items.map(i => {
                const gross = (i.qty || 0) * (i.hna || 0);
                const discPct = i.discountPct || 0;
                const subtotal = gross - (gross * discPct / 100);
                return {
                    sku: i.sku,
                    name: i.name,
                    qty: i.qty,
                    receivedQty: 0,
                    unit: i.unit,
                    hna: i.hna,
                    discountPct: discPct,
                    batch: i.batch || '',
                    subtotal: subtotal
                };
            }),
            taxPct: 11
        };

        return this.createPO(poData, 'Draft');
    },

    getStats() {
        const pos = this.getAllPOs();
        const totalPO = pos.length;
        const sentPO = pos.filter(p => p.status === 'Sent').length;
        const partiallyReceivedPO = pos.filter(p => p.status === 'Partially Received').length;
        const completedPO = pos.filter(p => p.status === 'Completed').length;
        const totalValue = pos.reduce((sum, p) => sum + (p.grandTotal || 0), 0);
        return { totalPO, sentPO, partiallyReceivedPO, completedPO, totalValue };
    }
};

const GRService = {
    initGRs() {
        const existing = Storage.get(Storage.KEYS.GR_LIST, null);
        if (!existing) {
            const seed = Storage.isDemoTenant() ? (DemoData.goodsReceivings || []) : [];
            Storage.set(Storage.KEYS.GR_LIST, seed);
        }
    },

    getAllGRs() {
        return Storage.get(Storage.KEYS.GR_LIST, DemoData.goodsReceivings);
    },

    getGR(id) {
        const grs = this.getAllGRs();
        return grs.find(g => g.id === id) || null;
    },

    generateNextGRNumber() {
        let seq = Storage.get(Storage.KEYS.GR_SEQ, 2);
        seq += 1;
        Storage.set(Storage.KEYS.GR_SEQ, seq);
        return Utils.generateGRNumber(seq);
    },

    createGR(data) {
        const grs = this.getAllGRs();
        const items = data.items || [];

        const totalItems = items.length;
        const totalQuantity = items.reduce((sum, item) => sum + (Number(item.receivedQty) || 0), 0);

        const newGR = {
            id: Utils.generateId(),
            grNumber: this.generateNextGRNumber(),
            poId: data.poId || null,
            poNumber: data.poNumber || null,
            supplier: data.supplier,
            date: data.date || new Date().toISOString().split('T')[0],
            deliveryOrderNo: data.deliveryOrderNo || '',
            receiverName: data.receiverName || 'Admin PBF',
            notes: data.notes || '',
            items: items,
            totalItems: totalItems,
            totalQuantity: totalQuantity,
            createdAt: new Date().toISOString()
        };

        grs.push(newGR);
        Storage.set(Storage.KEYS.GR_LIST, grs);

        // 1. Update Linked PO received items & status
        if (data.poId) {
            const po = POService.getPO(data.poId);
            if (po) {
                let allCompleted = true;
                const updatedPOItems = po.items.map(poItem => {
                    const receivedMatch = items.find(i => i.sku === poItem.sku);
                    const newlyReceived = receivedMatch ? (Number(receivedMatch.receivedQty) || 0) : 0;
                    const totalRcv = (poItem.receivedQty || 0) + newlyReceived;
                    if (totalRcv < poItem.qty) {
                        allCompleted = false;
                    }
                    return {
                        ...poItem,
                        receivedQty: totalRcv
                    };
                });

                const newPOStatus = allCompleted ? 'Completed' : 'Partially Received';
                POService.updatePO(po.id, { items: updatedPOItems }, newPOStatus);
            }
        }

        // 2. Update Inventory Stock metadata + Log Movement
        items.forEach(item => {
            if (Number(item.receivedQty) > 0) {
                const product = InventoryService.getProduct(item.sku);
                const rcvQty = Number(item.receivedQty);

                if (product) {
                    // Update metadata (batch, expiry, location)
                    const updatedData = {};
                    if (item.batch) updatedData.batch = item.batch;
                    if (item.expiryDate) updatedData.expiryDate = item.expiryDate;
                    if (item.location) updatedData.location = item.location;
                    if (Object.keys(updatedData).length > 0) {
                        InventoryService.updateProduct(item.sku, updatedData);
                    }
                } else if (item.sku && item.name) {
                    // If product didn't exist in catalog yet, add it with 0 stock (addMovement will add the stock)
                    InventoryService.addProduct({
                        sku: item.sku,
                        name: item.name,
                        formulation: '-',
                        stock: 0,
                        minStock: 20,
                        unit: item.unit || 'Box',
                        hna: item.hna || 0,
                        category: data.category || 'Obat Reguler',
                        batch: item.batch || '',
                        expiryDate: item.expiryDate || '',
                        location: item.location || 'Rak A-01'
                    });
                }

                // 3. Log Stock Movement (IN) — this will accurately increment product.stock by rcvQty
                InventoryService.addMovement({
                    sku: item.sku,
                    productName: item.name,
                    type: 'IN',
                    qty: rcvQty,
                    unit: item.unit || 'Box',
                    refType: 'GR',
                    refNumber: newGR.grNumber,
                    note: `Penerimaan ${newGR.grNumber} (Surat Jalan: ${newGR.deliveryOrderNo || '-'}, PO: ${newGR.poNumber || '-'})`,
                    date: new Date().toISOString(),
                    operator: newGR.receiverName
                });
            }
        });

        return newGR;
    },

    getStats() {
        const grs = this.getAllGRs();
        const totalGR = grs.length;
        const totalItemsReceived = grs.reduce((sum, g) => sum + (g.totalQuantity || 0), 0);
        return { totalGR, totalItemsReceived };
    }
};
