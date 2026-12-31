// ============================================================
// FINANCE & SYSTEM SERVICE — Invoices, Users & Settings
// ============================================================

const InvoiceService = {
    initInvoices() {
        const existing = Storage.get(Storage.KEYS.INVOICES, null);
        if (!existing) {
            const seed = Storage.isDemoTenant() ? (DemoData.invoices || []) : [];
            Storage.set(Storage.KEYS.INVOICES, seed);
        }
    },

    getAllInvoices() {
        return Storage.get(Storage.KEYS.INVOICES, DemoData.invoices);
    },

    getInvoice(id) {
        const list = this.getAllInvoices();
        return list.find(inv => inv.id === id) || null;
    },

    createInvoice(data) {
        const list = this.getAllInvoices();
        const subtotal = Number(data.subtotal) || 0;
        const taxAmount = Number(data.taxAmount) || (subtotal * 0.11);
        const grandTotal = subtotal + taxAmount;

        const newInv = {
            id: Utils.generateId(),
            invoiceNo: data.invoiceNo || `INV-${Date.now().toString().slice(-6)}`,
            poId: data.poId || null,
            poNumber: data.poNumber || null,
            supplier: data.supplier,
            date: data.date || new Date().toISOString().split('T')[0],
            dueDate: data.dueDate || '',
            subtotal: subtotal,
            taxAmount: taxAmount,
            grandTotal: grandTotal,
            paidAmount: Number(data.paidAmount) || 0,
            status: data.status || 'Unpaid',
            notes: data.notes || '',
            createdAt: new Date().toISOString()
        };

        list.push(newInv);
        Storage.set(Storage.KEYS.INVOICES, list);
        return newInv;
    },

    recordPayment(id, amount, note) {
        const list = this.getAllInvoices();
        const inv = list.find(i => i.id === id);
        if (inv) {
            const pay = Number(amount) || 0;
            inv.paidAmount = (Number(inv.paidAmount) || 0) + pay;
            if (inv.paidAmount >= inv.grandTotal) {
                inv.status = 'Paid';
            } else if (inv.paidAmount > 0) {
                inv.status = 'Partially Paid';
            }
            if (note) {
                inv.notes = (inv.notes ? inv.notes + '\n' : '') + `[${new Date().toLocaleDateString('id-ID')}] Pembayaran Rp ${Utils.formatCurrency(pay)}: ${note}`;
            }
            Storage.set(Storage.KEYS.INVOICES, list);
            return inv;
        }
        return null;
    },

    deleteInvoice(id) {
        const list = this.getAllInvoices();
        const filtered = list.filter(i => i.id !== id);
        if (filtered.length !== list.length) {
            Storage.set(Storage.KEYS.INVOICES, filtered);
            return true;
        }
        return false;
    },

    getStats() {
        const list = this.getAllInvoices();
        const totalInvoices = list.length;
        const totalAmount = list.reduce((s, i) => s + (i.grandTotal || 0), 0);
        const totalPaid = list.reduce((s, i) => s + (i.paidAmount || 0), 0);
        const totalOutstanding = Math.max(0, totalAmount - totalPaid);
        const unpaidCount = list.filter(i => i.status === 'Unpaid' || i.status === 'Partially Paid').length;
        return { totalInvoices, totalAmount, totalPaid, totalOutstanding, unpaidCount };
    }
};

const UserService = {
    initUsers() {
        const existing = Storage.get(Storage.KEYS.USERS, null);
        if (!existing) {
            // Demo tenant: all 5 demo users. New tenant: only 1 default APJ to start
            const seed = Storage.isDemoTenant() ? DemoData.users : [{
                id: Utils.generateId(),
                name: 'Administrator',
                username: 'admin',
                role: 'Super Admin',
                email: 'admin@apotek.com',
                sipa: '-',
                status: 'Active',
                lastLogin: 'Never'
            }];
            Storage.set(Storage.KEYS.USERS, seed);
        }
    },

    getAllUsers() {
        return Storage.get(Storage.KEYS.USERS, DemoData.users);
    },

    getUser(id) {
        const list = this.getAllUsers();
        return list.find(u => u.id === id) || null;
    },

    addUser(data) {
        const list = this.getAllUsers();
        const newUser = {
            id: Utils.generateId(),
            name: data.name,
            username: data.username,
            role: data.role || 'Staff Procurement',
            email: data.email || '-',
            sipa: data.sipa || '-',
            status: data.status || 'Active',
            lastLogin: 'Never'
        };
        list.push(newUser);
        Storage.set(Storage.KEYS.USERS, list);
        return newUser;
    },

    updateUser(id, data) {
        const list = this.getAllUsers();
        const idx = list.findIndex(u => u.id === id);
        if (idx !== -1) {
            list[idx] = { ...list[idx], ...data };
            Storage.set(Storage.KEYS.USERS, list);
            return list[idx];
        }
        return null;
    },

    deleteUser(id) {
        const list = this.getAllUsers();
        const filtered = list.filter(u => u.id !== id);
        if (filtered.length !== list.length) {
            Storage.set(Storage.KEYS.USERS, filtered);
            return true;
        }
        return false;
    }
};

const SettingsService = {
    initSettings() {
        const existing = Storage.get(Storage.KEYS.SETTINGS, null);
        if (!existing) {
            const activeTenant = Storage.getActiveTenant();
            const seed = Storage.isDemoTenant()
                ? DemoData.settings
                : {
                    pharmacyName: activeTenant.name,
                    siaNumber: '',
                    sipaNumber: '',
                    apjName: '',
                    phone: '',
                    email: '',
                    address: ''
                  };
            Storage.set(Storage.KEYS.SETTINGS, seed);
        }
    },

    getSettings() {
        return Storage.get(Storage.KEYS.SETTINGS, DemoData.settings);
    },

    updateSettings(data) {
        const current = this.getSettings();
        const updated = { ...current, ...data };
        Storage.set(Storage.KEYS.SETTINGS, updated);
        return updated;
    },

    exportBackup() {
        const allData = {
            pharmaflow_prs: Storage.get(Storage.KEYS.PR_LIST, []),
            pharmaflow_pos: Storage.get(Storage.KEYS.PO_LIST, []),
            pharmaflow_grs: Storage.get(Storage.KEYS.GR_LIST, []),
            pharmaflow_products: Storage.get(Storage.KEYS.PRODUCTS, []),
            pharmaflow_movements: Storage.get(Storage.KEYS.MOVEMENTS, []),
            pharmaflow_suppliers: Storage.get(Storage.KEYS.SUPPLIERS, []),
            pharmaflow_invoices: Storage.get(Storage.KEYS.INVOICES, []),
            pharmaflow_users: Storage.get(Storage.KEYS.USERS, []),
            pharmaflow_settings: Storage.get(Storage.KEYS.SETTINGS, {}),
            backupDate: new Date().toISOString()
        };
        const blob = new Blob([JSON.stringify(allData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `PharmaFlow_Backup_${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
    },

    importBackup(jsonString) {
        try {
            const data = JSON.parse(jsonString);
            if (data.pharmaflow_prs) Storage.set(Storage.KEYS.PR_LIST, data.pharmaflow_prs);
            if (data.pharmaflow_pos) Storage.set(Storage.KEYS.PO_LIST, data.pharmaflow_pos);
            if (data.pharmaflow_grs) Storage.set(Storage.KEYS.GR_LIST, data.pharmaflow_grs);
            if (data.pharmaflow_products) Storage.set(Storage.KEYS.PRODUCTS, data.pharmaflow_products);
            if (data.pharmaflow_movements) Storage.set(Storage.KEYS.MOVEMENTS, data.pharmaflow_movements);
            if (data.pharmaflow_suppliers) Storage.set(Storage.KEYS.SUPPLIERS, data.pharmaflow_suppliers);
            if (data.pharmaflow_invoices) Storage.set(Storage.KEYS.INVOICES, data.pharmaflow_invoices);
            if (data.pharmaflow_users) Storage.set(Storage.KEYS.USERS, data.pharmaflow_users);
            if (data.pharmaflow_settings) Storage.set(Storage.KEYS.SETTINGS, data.pharmaflow_settings);
            return true;
        } catch (e) {
            console.error('Import error', e);
            return false;
        }
    },

    resetAllData() {
        localStorage.clear();
        PRService.initPRs();
        InventoryService.initProducts();
        InventoryService.initMovements();
        POService.initPOs();
        GRService.initGRs();
        SupplierService.initSuppliers();
        InvoiceService.initInvoices();
        UserService.initUsers();
        SettingsService.initSettings();
    }
};
