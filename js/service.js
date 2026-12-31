const PRService = {
    initPRs() {
        const existing = Storage.get(Storage.KEYS.PR_LIST, null);
        if (!existing) {
            const seed = Storage.isDemoTenant() ? (DemoData.purchaseRequests || []) : [];
            Storage.set(Storage.KEYS.PR_LIST, seed);
        }
    },

    getAllPRs() {
        return Storage.get(Storage.KEYS.PR_LIST, DemoData.purchaseRequests || []);
    },

    getPR(id) {
        const prs = this.getAllPRs();
        return prs.find(pr => pr.id === id) || null;
    },

    generateNextPRNumber() {
        let seq = Storage.get(Storage.KEYS.PR_SEQ, 0);
        seq += 1;
        Storage.set(Storage.KEYS.PR_SEQ, seq);
        return Utils.generatePRNumber(seq);
    },

    createPR(data, status = 'Draft') {
        const prs = this.getAllPRs();
        const newPR = {
            id: Utils.generateId(),
            prNumber: this.generateNextPRNumber(),
            date: data.date || new Date().toISOString().split('T')[0],
            requester: data.requester,
            sipaNumber: data.sipaNumber,
            supplier: data.supplier,
            category: data.category,
            priority: data.priority || 'Normal',
            items: data.items || [],
            notes: data.notes || '',
            totalItems: data.totalItems || 0,
            totalQuantity: data.totalQuantity || 0,
            grandTotal: data.grandTotal || 0,
            status: status,
            rejectionReason: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        prs.push(newPR);
        Storage.set(Storage.KEYS.PR_LIST, prs);
        return newPR;
    },

    updatePR(id, data, status) {
        const prs = this.getAllPRs();
        const index = prs.findIndex(pr => pr.id === id);
        
        if (index !== -1) {
            prs[index] = {
                ...prs[index],
                ...data,
                status: status || prs[index].status,
                updatedAt: new Date().toISOString()
            };
            Storage.set(Storage.KEYS.PR_LIST, prs);
            return prs[index];
        }
        return null;
    },

    deletePR(id) {
        const prs = this.getAllPRs();
        const filtered = prs.filter(pr => pr.id !== id);
        if (filtered.length !== prs.length) {
            Storage.set(Storage.KEYS.PR_LIST, filtered);
            return true;
        }
        return false;
    },

    submitPR(id, user = null) {
        const pr = this.getPR(id);
        const logs = (pr && pr.auditLogs) ? [...pr.auditLogs] : [];
        logs.push({
            action: 'Submitted',
            by: user ? `${user.name} (${user.role})` : (pr?.requester || 'User'),
            date: new Date().toISOString(),
            note: 'PR diajukan untuk proses approval APJ'
        });
        return this.updatePR(id, { auditLogs: logs }, 'Pending Approval');
    },

    approvePR(id, user = null) {
        const pr = this.getPR(id);
        const logs = (pr && pr.auditLogs) ? [...pr.auditLogs] : [];
        const byText = user ? `${user.name} (${user.role})` : 'Apoteker Penanggung Jawab (APJ)';
        logs.push({
            action: 'Approved',
            by: byText,
            date: new Date().toISOString(),
            note: 'PR telah disetujui resmi oleh APJ'
        });
        return this.updatePR(id, { auditLogs: logs, approvedBy: byText, approvedAt: new Date().toISOString() }, 'Approved');
    },

    rejectPR(id, reason, user = null) {
        const pr = this.getPR(id);
        const logs = (pr && pr.auditLogs) ? [...pr.auditLogs] : [];
        const byText = user ? `${user.name} (${user.role})` : 'Apoteker Penanggung Jawab (APJ)';
        logs.push({
            action: 'Rejected',
            by: byText,
            date: new Date().toISOString(),
            note: reason || 'Pesanan ditolak'
        });
        return this.updatePR(id, { auditLogs: logs, rejectionReason: reason, rejectedBy: byText, rejectedAt: new Date().toISOString() }, 'Rejected');
    }
};

const ExportService = {
    exportToExcel() {
        const prs = PRService.getAllPRs();
        if (prs.length === 0) {
            UI.showToast("No data to export", "error");
            return;
        }
        
        const data = prs.map(pr => ({
            "PR Number": pr.prNumber,
            "Date": Utils.formatDate(pr.date),
            "Requester": pr.requester,
            "SIPA": pr.sipaNumber,
            "Supplier": pr.supplier,
            "Category": pr.category,
            "Status": pr.status,
            "Item Count": pr.totalItems,
            "Grand Total": pr.grandTotal,
            "Created At": Utils.formatDateTime(pr.createdAt)
        }));

        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Purchase Requests");
        
        const dateStr = new Date().toISOString().split('T')[0];
        XLSX.writeFile(wb, `Purchase_Requests_${dateStr}.xlsx`);
        UI.showToast("Export successful", "success");
    },

    exportInventoryToExcel() {
        const products = InventoryService.getAllProducts();
        if (products.length === 0) {
            UI.showToast("No data to export", "error");
            return;
        }
        
        const data = products.map(p => ({
            "SKU": p.sku,
            "Product Name": p.name,
            "Formulation": p.formulation,
            "Category": p.category || '',
            "Stock": p.stock,
            "Min Stock": p.minStock,
            "Unit": p.unit,
            "HNA": p.hna,
            "Stock Value": p.stock * p.hna,
            "Batch": p.batch || '',
            "Expiry Date": Utils.formatDate(p.expiryDate),
            "Location": p.location || ''
        }));

        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Stock Overview");
        
        const dateStr = new Date().toISOString().split('T')[0];
        XLSX.writeFile(wb, `Stock_Overview_${dateStr}.xlsx`);
        UI.showToast("Inventory export successful", "success");
    },

    exportPOsToExcel() {
        const pos = POService.getAllPOs();
        if (pos.length === 0) {
            UI.showToast("No PO data to export", "error");
            return;
        }

        const data = pos.map(po => ({
            "PO Number": po.poNumber,
            "PR Ref": po.prNumber || '-',
            "Date": Utils.formatDate(po.date),
            "Expected Date": Utils.formatDate(po.expectedDate),
            "Supplier": po.supplier,
            "Category": po.category,
            "Payment Terms": po.paymentTerms,
            "Subtotal": po.subtotal,
            "PPN (11%)": po.taxAmount,
            "Grand Total": po.grandTotal,
            "Status": po.status,
            "Created At": Utils.formatDateTime(po.createdAt)
        }));

        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Purchase Orders");
        
        const dateStr = new Date().toISOString().split('T')[0];
        XLSX.writeFile(wb, `Purchase_Orders_${dateStr}.xlsx`);
        UI.showToast("PO export successful", "success");
    },

    exportGRsToExcel() {
        const grs = GRService.getAllGRs();
        if (grs.length === 0) {
            UI.showToast("No GR data to export", "error");
            return;
        }

        const data = grs.map(gr => ({
            "GR Number": gr.grNumber,
            "PO Ref": gr.poNumber || '-',
            "Surat Jalan": gr.deliveryOrderNo || '-',
            "Supplier": gr.supplier,
            "Date": Utils.formatDate(gr.date),
            "Total Items": gr.totalItems,
            "Total Qty Received": gr.totalQuantity,
            "Receiver": gr.receiverName,
            "Created At": Utils.formatDateTime(gr.createdAt)
        }));

        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Goods Receiving");
        
        const dateStr = new Date().toISOString().split('T')[0];
        XLSX.writeFile(wb, `Goods_Receiving_${dateStr}.xlsx`);
        UI.showToast("GR export successful", "success");
    },

    exportSuppliersToExcel() {
        const list = SupplierService.getAllSuppliers();
        if (list.length === 0) {
            UI.showToast("No supplier data to export", "error");
            return;
        }

        const data = list.map(s => ({
            "Kode PBF": s.code,
            "Nama Supplier": s.name,
            "No. Izin PBF": s.licenseNo,
            "PIC": s.pic,
            "Telepon": s.phone,
            "Email": s.email,
            "Alamat": s.address,
            "Termin": s.paymentTerms,
            "Status": s.status
        }));

        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Suppliers");
        
        const dateStr = new Date().toISOString().split('T')[0];
        XLSX.writeFile(wb, `Supplier_Master_${dateStr}.xlsx`);
        UI.showToast("Supplier export successful", "success");
    },

    exportInvoicesToExcel() {
        const list = InvoiceService.getAllInvoices();
        if (list.length === 0) {
            UI.showToast("No invoice data to export", "error");
            return;
        }

        const data = list.map(i => ({
            "No. Invoice": i.invoiceNo,
            "PO Ref": i.poNumber || '-',
            "Supplier": i.supplier,
            "Tanggal": Utils.formatDate(i.date),
            "Jatuh Tempo": Utils.formatDate(i.dueDate),
            "Subtotal": i.subtotal,
            "PPN": i.taxAmount,
            "Grand Total": i.grandTotal,
            "Dibayar": i.paidAmount,
            "Sisa": Math.max(0, i.grandTotal - i.paidAmount),
            "Status": i.status
        }));

        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Invoices");
        
        const dateStr = new Date().toISOString().split('T')[0];
        XLSX.writeFile(wb, `Invoices_${dateStr}.xlsx`);
        UI.showToast("Invoice export successful", "success");
    }
};
