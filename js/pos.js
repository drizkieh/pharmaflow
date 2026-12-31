// ============================================================
// POS SALES SERVICE — Kasir Penjualan Pasien & Multi-Payment
// ============================================================

const POSSalesService = {
    initSales() {
        const existing = Storage.get(Storage.KEYS.SALES_LIST, null);
        if (!existing) {
            const seed = Storage.isDemoTenant() ? (DemoData.sales || []) : [];
            Storage.set(Storage.KEYS.SALES_LIST, seed);
        }
    },

    getAllSales() {
        return Storage.get(Storage.KEYS.SALES_LIST, DemoData.sales || []);
    },

    getSale(id) {
        const list = this.getAllSales();
        return list.find(s => s.id === id || s.invoiceNo === id) || null;
    },

    generateNextInvoiceNo() {
        let seq = Storage.get(Storage.KEYS.SALES_SEQ, 2);
        seq += 1;
        Storage.set(Storage.KEYS.SALES_SEQ, seq);
        const now = new Date();
        const pad = n => String(n).padStart(2, '0');
        const dateStr = `${now.getFullYear()}${pad(now.getMonth()+1)}${pad(now.getDate())}`;
        const padSeq = String(seq).padStart(4, '0');
        return `TRX-${dateStr}-${padSeq}`;
    },

    createSale(data) {
        const sales = this.getAllSales();
        const invoiceNo = this.generateNextInvoiceNo();
        const now = new Date();
        const pad = n => String(n).padStart(2, '0');
        const dateStr = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

        const newSale = {
            id: Utils.generateId(),
            invoiceNo: invoiceNo,
            type: data.type || 'Non-Resep',
            date: dateStr,
            cashier: data.cashier || 'Kasir Farmasi',
            customerName: data.customerName || 'Umum / Pasien',
            doctorName: data.doctorName || '-',
            recipeNumber: data.recipeNumber || '-',
            items: data.items || [],
            subtotal: data.subtotal || 0,
            discount: data.discount || 0,
            tuslah: data.tuslah || 0,
            grandTotal: data.grandTotal || 0,
            paymentMethod: data.paymentMethod || 'Tunai',
            paidAmount: data.paidAmount || data.grandTotal,
            changeAmount: Math.max(0, (data.paidAmount || data.grandTotal) - data.grandTotal),
            status: 'Completed',
            createdAt: new Date().toISOString()
        };

        // 1. Save sale
        sales.unshift(newSale);
        Storage.set(Storage.KEYS.SALES_LIST, sales);

        // 2. Automatically Deduct POS Stock (Etalase) & Record Movement Log
        newSale.items.forEach(item => {
            const product = InventoryService.getProduct(item.sku);
            if (product) {
                const oldPosStock = product.posStock || 0;
                const newPosStock = Math.max(0, oldPosStock - item.qty);

                // Update product posStock
                InventoryService.updateProduct(product.sku, { posStock: newPosStock });

                // Record Movement Log for POS Sale
                InventoryService.addMovement({
                    sku: product.sku,
                    productName: product.name,
                    type: 'OUT_POS',
                    qty: item.qty,
                    unit: item.unit || 'Pcs',
                    refType: 'POS',
                    refNumber: newSale.invoiceNo,
                    note: `Penjualan Kasir (${newSale.type}) - ${newSale.invoiceNo}`,
                    date: new Date().toISOString(),
                    operator: newSale.cashier
                }, false);
            }
        });

        return newSale;
    },

    getStats() {
        const sales = this.getAllSales();
        const totalSales = sales.length;
        const totalRevenue = sales.reduce((sum, s) => sum + (Number(s.grandTotal) || 0), 0);
        const otcCount = sales.filter(s => s.type === 'Non-Resep').length;
        const resepCount = sales.filter(s => s.type === 'Resep').length;

        const now = new Date();
        const pad = n => String(n).padStart(2, '0');
        const todayStr = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}`;

        const todaySales = sales.filter(s => (s.date || '').startsWith(todayStr));
        const todayRevenue = todaySales.reduce((sum, s) => sum + (Number(s.grandTotal) || 0), 0);
        const todaySalesCount = todaySales.length;

        // Payment Breakdown
        const paymentMethods = {
            'Tunai': 0,
            'QRIS': 0,
            'Transfer': 0,
            'Debit/Kredit': 0
        };
        sales.forEach(s => {
            const m = s.paymentMethod || 'Tunai';
            if (paymentMethods[m] !== undefined) {
                paymentMethods[m] += Number(s.grandTotal) || 0;
            } else {
                paymentMethods[m] = Number(s.grandTotal) || 0;
            }
        });

        // Top Selling Fast-Moving Products
        const productSalesMap = {};
        sales.forEach(s => {
            (s.items || []).forEach(item => {
                if (!productSalesMap[item.sku]) {
                    productSalesMap[item.sku] = {
                        sku: item.sku,
                        name: item.name,
                        unit: item.unit || 'Pcs',
                        qty: 0,
                        revenue: 0
                    };
                }
                productSalesMap[item.sku].qty += Number(item.qty) || 0;
                productSalesMap[item.sku].revenue += Number(item.subtotal) || 0;
            });
        });

        const topProducts = Object.values(productSalesMap)
            .sort((a, b) => b.qty - a.qty)
            .slice(0, 5);

        return {
            totalSales,
            totalRevenue,
            todaySalesCount,
            todayRevenue,
            otcCount,
            resepCount,
            paymentMethods,
            topProducts
        };
    }
};
