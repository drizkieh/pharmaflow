const UI = {
    toggleSidebar() {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('mobile-overlay');
        sidebar.classList.toggle('open');
        overlay.classList.toggle('hide');
    },

    showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        
        let bgColor = type === 'success' ? 'bg-success' : type === 'error' ? 'bg-danger' : 'bg-primary';
        let icon = type === 'success' ? 'check-circle' : type === 'error' ? 'alert-circle' : 'info';
        
        toast.className = `flex items-center p-4 rounded-md shadow-lg text-white ${bgColor} transform transition-all duration-300 translate-y-full opacity-0`;
        toast.innerHTML = `
            <i data-lucide="${icon}" class="w-5 h-5 mr-3"></i>
            <span class="text-sm font-medium">${Utils.sanitize(message)}</span>
        `;
        
        container.appendChild(toast);
        lucide.createIcons({ root: toast });
        
        // Animate in
        setTimeout(() => {
            toast.classList.remove('translate-y-full', 'opacity-0');
        }, 10);
        
        // Remove after 3 seconds
        setTimeout(() => {
            toast.classList.add('translate-y-full', 'opacity-0');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },

    showConfirmModal(title, message, confirmText, onConfirm, isDanger = false) {
        const container = document.getElementById('modal-container');
        const btnClass = isDanger ? 'bg-danger hover:bg-red-700' : 'bg-primary hover:bg-primaryHover';
        
        container.innerHTML = `
            <div class="bg-white rounded-xl shadow-xl w-full max-w-md transform scale-95 transition-transform duration-200" id="modal-content">
                <div class="p-6">
                    <h3 class="text-lg font-bold text-textMain mb-2">${Utils.sanitize(title)}</h3>
                    <p class="text-sm text-textMuted mb-6">${Utils.sanitize(message)}</p>
                    <div class="flex justify-end gap-3">
                        <button id="modal-cancel-btn" class="px-4 py-2 bg-slate-100 text-textMain rounded-md hover:bg-slate-200 text-sm font-medium transition-colors">
                            Cancel
                        </button>
                        <button id="modal-confirm-btn" class="px-4 py-2 ${btnClass} text-white rounded-md text-sm font-medium transition-colors">
                            ${Utils.sanitize(confirmText)}
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        container.classList.remove('opacity-0', 'pointer-events-none');
        setTimeout(() => {
            document.getElementById('modal-content').classList.remove('scale-95');
        }, 10);
        
        const closeModal = () => {
            document.getElementById('modal-content').classList.add('scale-95');
            container.classList.add('opacity-0');
            setTimeout(() => {
                container.classList.add('pointer-events-none');
                container.innerHTML = '';
            }, 200);
        };
        
        document.getElementById('modal-cancel-btn').addEventListener('click', closeModal);
        document.getElementById('modal-confirm-btn').addEventListener('click', () => {
            closeModal();
            if (onConfirm) onConfirm();
        });
    },

    showRejectModal(onConfirm) {
        const container = document.getElementById('modal-container');
        container.innerHTML = `
            <div class="bg-white rounded-xl shadow-xl w-full max-w-md transform scale-95 transition-transform duration-200" id="modal-content">
                <div class="p-6">
                    <h3 class="text-lg font-bold text-textMain mb-2">Reject Purchase Request</h3>
                    <p class="text-sm text-textMuted mb-4">Please provide a reason for rejecting this request.</p>
                    <textarea id="reject-reason" class="w-full p-3 border border-borderLight rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary mb-4" rows="3" placeholder="e.g., Quantity exceeds approved monthly budget."></textarea>
                    <div class="flex justify-end gap-3">
                        <button id="modal-cancel-btn" class="px-4 py-2 bg-slate-100 text-textMain rounded-md hover:bg-slate-200 text-sm font-medium transition-colors">
                            Cancel
                        </button>
                        <button id="modal-confirm-btn" class="px-4 py-2 bg-danger hover:bg-red-700 text-white rounded-md text-sm font-medium transition-colors">
                            Reject Request
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        container.classList.remove('opacity-0', 'pointer-events-none');
        setTimeout(() => document.getElementById('modal-content').classList.remove('scale-95'), 10);
        
        const closeModal = () => {
            document.getElementById('modal-content').classList.add('scale-95');
            container.classList.add('opacity-0');
            setTimeout(() => {
                container.classList.add('pointer-events-none');
                container.innerHTML = '';
            }, 200);
        };
        
        document.getElementById('modal-cancel-btn').addEventListener('click', closeModal);
        document.getElementById('modal-confirm-btn').addEventListener('click', () => {
            const reason = document.getElementById('reject-reason').value.trim();
            if (!reason) {
                this.showToast('Rejection reason is required', 'error');
                return;
            }
            closeModal();
            if (onConfirm) onConfirm(reason);
        });
    },

    renderNavigation(currentRoute = 'dashboard') {
        const navItems = [
            { id: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard', route: 'dashboard' },
            { type: 'header', label: 'Sales & POS', items: [
                { id: 'pos-cashier', label: 'Kasir Penjualan', icon: 'shopping-bag', route: 'pos-cashier' },
                { id: 'pos-history', label: 'Riwayat Transaksi', icon: 'receipt-text', route: 'pos-history' },
            ]},
            { type: 'header', label: 'Procurement', items: [
                { id: 'pr-list', label: 'Purchase Requests', icon: 'file-text', route: 'pr-list' },
                { id: 'po-list', label: 'Purchase Orders', icon: 'shopping-cart', route: 'po-list' },
                { id: 'gr-list', label: 'Goods Receiving', icon: 'package-check', route: 'gr-list' },
            ]},
            { type: 'header', label: 'Inventory', items: [
                { id: 'inv-stock', label: 'Stock Overview', icon: 'boxes', route: 'inv-stock' },
                { id: 'inv-move', label: 'Stock Movement', icon: 'arrow-right-left', route: 'inv-move' },
                { id: 'inv-exp', label: 'Expiry Monitoring', icon: 'calendar-off', route: 'inv-exp' },
            ]},
            { type: 'header', label: 'Master Data', items: [
                { id: 'master-supp', label: 'Supplier Master', icon: 'truck', route: 'master-supp' },
                { id: 'master-prod', label: 'Product Master', icon: 'pill', route: 'master-prod' },
            ]},
            { type: 'header', label: 'Finance & System', items: [
                { id: 'fin-inv', label: 'Invoices & Debt', icon: 'receipt', route: 'fin-inv' },
                { id: 'sys-users', label: 'Users & Roles', icon: 'users', route: 'sys-users' },
                { id: 'sys-set', label: 'Settings & Backup', icon: 'settings', route: 'sys-set' },
            ]},
        ];

        const container = document.getElementById('nav-container');
        let html = '';

        navItems.forEach(item => {
            if (item.type === 'header') {
                // Check if any sub-item is allowed
                const allowedItems = item.items.filter(sub => {
                    return typeof App !== 'undefined' && App.isRouteAllowed ? App.isRouteAllowed(sub.route) : true;
                });
                
                if (allowedItems.length > 0) {
                    html += `<div class="px-3 pt-4 pb-2 text-xs font-semibold text-textMuted uppercase tracking-wider">${item.label}</div>`;
                    allowedItems.forEach(sub => {
                        const isActive = (sub.route === currentRoute
                            || (sub.route === 'pr-list' && (currentRoute === 'pr-create' || currentRoute === 'pr-edit' || currentRoute === 'pr-detail'))
                            || (sub.route === 'po-list' && (currentRoute === 'po-create' || currentRoute === 'po-edit' || currentRoute === 'po-detail'))
                            || (sub.route === 'gr-list' && (currentRoute === 'gr-create' || currentRoute === 'gr-detail')));
                        const activeClasses = isActive ? 'bg-primary/10 text-primary font-medium' : 'text-textMuted hover:bg-slate-100 hover:text-textMain';
                        const comingSoon = sub.comingSoon ? '<span class="ml-auto text-[10px] bg-slate-200 text-slate-500 px-1.5 py-0.5 rounded-sm">Soon</span>' : '';
                        const clickHandler = sub.comingSoon ? `onclick="UI.showToast('Coming Soon', 'info')"` : `onclick="App.navigate('${sub.route}')"`;
                        
                        html += `
                            <button ${clickHandler} class="w-full flex items-center px-3 py-2 rounded-md transition-colors ${activeClasses}">
                                <i data-lucide="${sub.icon}" class="w-4 h-4 mr-3"></i>
                                <span class="text-sm">${sub.label}</span>
                                ${comingSoon}
                            </button>
                        `;
                    });
                }
            } else {
                // For direct items like Dashboard
                const allowed = typeof App !== 'undefined' && App.isRouteAllowed ? App.isRouteAllowed(item.route) : true;
                if (allowed) {
                    const isActive = item.route === currentRoute;
                    const activeClasses = isActive ? 'bg-primary/10 text-primary font-medium' : 'text-textMuted hover:bg-slate-100 hover:text-textMain';
                    const clickHandler = `onclick="App.navigate('${item.route}')"`;
                    
                    html += `
                        <button ${clickHandler} class="w-full flex items-center px-3 py-2 rounded-md transition-colors ${activeClasses}">
                            <i data-lucide="${item.icon}" class="w-4 h-4 mr-3"></i>
                            <span class="text-sm">${item.label}</span>
                        </button>
                    `;
                }
            }
        });

        container.innerHTML = html;
        lucide.createIcons({ root: container });
    }
};
