const Utils = {
    formatCurrency(amount) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount);
    },

    formatDate(dateStr) {
        if (!dateStr) return '-';
        const date = new Date(dateStr);
        return date.toLocaleDateString('id-ID', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    },
    
    formatDateTime(dateStr) {
        if (!dateStr) return '-';
        const date = new Date(dateStr);
        return date.toLocaleDateString('id-ID', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    },

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substring(2);
    },

    generatePRNumber(sequence) {
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const seqNum = String(sequence).padStart(5, '0');
        return `PR-${year}${month}-${seqNum}`;
    },

    generatePONumber(sequence) {
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const seqNum = String(sequence).padStart(5, '0');
        return `PO-${year}${month}-${seqNum}`;
    },

    generateGRNumber(sequence) {
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const seqNum = String(sequence).padStart(5, '0');
        return `GR-${year}${month}-${seqNum}`;
    },

    getStatusColor(status) {
        switch (status) {
            case 'Draft': return 'bg-slate-100 text-slate-700';
            case 'Pending Approval': return 'bg-warning/10 text-warning';
            case 'Approved': return 'bg-success/10 text-success';
            case 'Rejected': return 'bg-danger/10 text-danger';
            case 'Ordered': return 'bg-primary/10 text-primary';
            case 'Sent': return 'bg-blue-100 text-blue-700';
            case 'Partially Received': return 'bg-amber-100 text-amber-700';
            case 'Received': return 'bg-teal-100 text-teal-700';
            case 'Completed': return 'bg-emerald-100 text-emerald-700';
            case 'Cancelled': return 'bg-rose-100 text-rose-700';
            default: return 'bg-slate-100 text-slate-700';
        }
    },

    getInvoiceStatusColor(status) {
        switch (status) {
            case 'Paid': return 'bg-emerald-100 text-emerald-800';
            case 'Partially Paid': return 'bg-amber-100 text-amber-800';
            case 'Unpaid': return 'bg-rose-100 text-rose-800';
            case 'Overdue': return 'bg-red-100 text-red-800 font-bold';
            default: return 'bg-slate-100 text-slate-700';
        }
    },
    
    sanitize(str) {
        if (!str) return '';
        const temp = document.createElement('div');
        temp.textContent = str;
        return temp.innerHTML;
    }
};
