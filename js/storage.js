const Storage = {
    KEYS: {
        PR_LIST: 'prs',
        PR_SEQ: 'pr_sequence',
        PO_LIST: 'pos',
        PO_SEQ: 'po_sequence',
        GR_LIST: 'grs',
        GR_SEQ: 'gr_sequence',
        PRODUCTS: 'products',
        MOVEMENTS: 'movements',
        SUPPLIERS: 'suppliers',
        INVOICES: 'invoices',
        USERS: 'users',
        SETTINGS: 'settings',
        SALES_LIST: 'sales',
        SALES_SEQ: 'sales_sequence',
        TRANSFER_REQUESTS: 'transfer_requests'
    },

    getActiveTenant() {
        try {
            const active = localStorage.getItem('pharmaflow_active_tenant');
            return active ? JSON.parse(active) : { id: 'demo', name: 'Apotek Utama (Demo)' };
        } catch (e) {
            return { id: 'demo', name: 'Apotek Utama (Demo)' };
        }
    },

    setActiveTenant(tenant) {
        localStorage.setItem('pharmaflow_active_tenant', JSON.stringify(tenant));
    },

    getTenants() {
        try {
            const list = localStorage.getItem('pharmaflow_tenants');
            if (list) return JSON.parse(list);
            // Only one default tenant: the demo one
            const defaultTenants = [{ id: 'demo', name: 'Apotek Utama (Demo)', isDemo: true }];
            localStorage.setItem('pharmaflow_tenants', JSON.stringify(defaultTenants));
            return defaultTenants;
        } catch (e) {
            return [{ id: 'demo', name: 'Apotek Utama (Demo)', isDemo: true }];
        }
    },

    saveTenants(tenants) {
        localStorage.setItem('pharmaflow_tenants', JSON.stringify(tenants));
    },

    isDemoTenant() {
        const tenant = this.getActiveTenant();
        return tenant.isDemo === true || tenant.id === 'demo';
    },

    getPrefix() {
        const tenant = this.getActiveTenant();
        return `tenant_${tenant.id}_`;
    },

    get(key, defaultValue = null) {
        try {
            const prefixedKey = this.getPrefix() + key;
            const item = localStorage.getItem(prefixedKey);
            return item ? JSON.parse(item) : defaultValue;
        } catch (error) {
            console.error('Error reading from localStorage', error);
            return defaultValue;
        }
    },

    set(key, value) {
        try {
            const prefixedKey = this.getPrefix() + key;
            localStorage.setItem(prefixedKey, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error('Error writing to localStorage', error);
            return false;
        }
    },

    remove(key) {
        try {
            const prefixedKey = this.getPrefix() + key;
            localStorage.removeItem(prefixedKey);
            return true;
        } catch (error) {
            return false;
        }
    }
};
