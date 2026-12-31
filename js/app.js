const App = {
    state: {
        currentRoute: 'dashboard',
        currentPRId: null,
        currentPOId: null,
        currentGRId: null,
        prItems: [],
        poItems: [],
        grItems: [],
        filters: { search: '', status: '', category: '' },
        poFilters: { search: '', status: '', category: '' },
        grFilters: { search: '', supplier: '' },
        invFilters: { search: '', category: '', stockStatus: '' },
        moveFilters: { search: '', type: '' },
        suppFilters: { search: '', status: '' },
        prodFilters: { search: '', category: '' },
        invDebtFilters: { search: '', status: '' },
        userFilters: { search: '', role: '' },
        currentUser: null,
        dashboardTab: 'all',
        stockSubTab: 'catalog',
        posCart: {
            type: 'Non-Resep',
            customerName: 'Umum / Pasien Tunai',
            doctorName: '',
            recipeNumber: '',
            tuslahFee: 0,
            discountValue: 0,
            discountType: 'fixed',
            items: [],
            searchQuery: '',
            categoryFilter: '',
            selectedPaymentMethod: 'Tunai'
        },
        posHistoryFilters: { search: '', paymentMethod: '', type: '' }
    },

    hasPermission(action) {
        if (!this.state.currentUser) return false;
        const role = this.state.currentUser.role;
        
        if (role === 'Super Admin' || role === 'Apoteker Penanggung Jawab (APJ)') return true;
        
        switch (action) {
            case 'PR_CREATE':
            case 'PO_CREATE':
                return ['Apoteker Pendamping', 'Staff Procurement'].includes(role);
            case 'GR_RECEIVE':
            case 'STOCK_ADJUST':
            case 'STOCK_TRANSFER':
                return ['Apoteker Pendamping', 'Petugas Gudang', 'Admin', 'Kepala Gudang'].includes(role);
            case 'FINANCE':
                return ['Finance & Accounting'].includes(role);
            default:
                return false;
        }
    },

    init() {
        PRService.initPRs();
        InventoryService.initProducts();
        InventoryService.initMovements();
        POService.initPOs();
        GRService.initGRs();
        SupplierService.initSuppliers();
        InvoiceService.initInvoices();
        UserService.initUsers();
        SettingsService.initSettings();
        POSSalesService.initSales();
        
        this.checkAuth();
        
        const filterSearch = document.getElementById('filter-search');
        if (filterSearch) {
            filterSearch.addEventListener('keyup', (e) => {
                if (e.key === 'Enter') this.applyFilters();
            });
        }
    },

    checkAuth() {
        const loggedUser = Storage.get('current_user', null);
        if (!loggedUser) {
            this.showLoginScreen();
        } else {
            this.state.currentUser = loggedUser;
            const loginScreen = document.getElementById('login-screen');
            if (loginScreen) loginScreen.classList.add('hide');
            this.updateUserSidebar();
            this.navigate(this.state.currentRoute || 'dashboard');
        }
    },

    showLoginScreen() {
        const loginScreen = document.getElementById('login-screen');
        if (!loginScreen) return;
        loginScreen.classList.remove('hide');

        const tenants = Storage.getTenants();
        const activeTenant = Storage.getActiveTenant();
        const users = UserService.getAllUsers();
        
        loginScreen.innerHTML = `
            <div class="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 transform transition-all duration-300 border border-slate-100">
                <div class="text-center mb-8">
                    <div class="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 text-primary mb-3">
                        <i data-lucide="cross" class="w-8 h-8"></i>
                    </div>
                    <h2 class="text-2xl font-bold tracking-tight text-textMain">PharmaFlow POS</h2>
                    <p class="text-sm text-textMuted mt-1">Sistem SaaS POS & Pengadaan Medikal Apotek</p>
                </div>

                <form id="login-form" class="space-y-5" onsubmit="event.preventDefault(); App.handleLogin();">
                    <div>
                        <label class="block text-xs font-semibold text-textMuted uppercase tracking-wider mb-2 flex justify-between items-center">
                            <span>Pilih Client Apotek (SaaS Tenant)</span>
                            <a href="#" onclick="App.openCreateTenantModal(); return false;" class="text-primary text-[11px] font-bold hover:underline">+ Buat Client Baru</a>
                        </label>
                        <select id="login-tenant-select" onchange="App.handleTenantChange(this.value)" class="w-full px-3 py-2 border border-borderLight rounded-lg text-sm bg-white text-textMain font-semibold mb-3">
                            ${tenants.map(t => `<option value="${t.id}" ${t.id === activeTenant.id ? 'selected' : ''}>${t.name}</option>`).join('')}
                        </select>
                    </div>

                    <div>
                        <label class="block text-xs font-semibold text-textMuted uppercase tracking-wider mb-2">Pilih Akun Demo / Pengguna</label>
                        <select id="login-user-select" onchange="App.fillLoginUsername(this.value)" class="w-full px-3 py-2.5 border border-borderLight rounded-lg text-sm bg-white focus:ring-1 focus:ring-primary focus:border-primary text-textMain font-medium">
                            <option value="">-- Pilih Pengguna --</option>
                            ${users.map(u => `<option value="${u.username}">${u.name} (${u.role})</option>`).join('')}
                        </select>
                    </div>

                    <div>
                        <label class="block text-xs font-semibold text-textMuted uppercase tracking-wider mb-1.5">Username</label>
                        <div class="relative">
                            <i data-lucide="user" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-textMuted"></i>
                            <input type="text" id="login-username" placeholder="Masukkan username" class="w-full pl-10 pr-3 py-2.5 border border-borderLight rounded-lg text-sm focus:ring-1 focus:ring-primary focus:border-primary text-textMain" required>
                        </div>
                    </div>

                    <div>
                        <label class="block text-xs font-semibold text-textMuted uppercase tracking-wider mb-1.5">Password</label>
                        <div class="relative">
                            <i data-lucide="lock" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-textMuted"></i>
                            <input type="password" id="login-password" value="admin123" placeholder="Masukkan password" class="w-full pl-10 pr-3 py-2.5 border border-borderLight rounded-lg text-sm focus:ring-1 focus:ring-primary focus:border-primary text-textMain" required>
                        </div>
                    </div>

                    <button type="submit" class="w-full py-3 bg-primary hover:bg-primaryHover text-white rounded-lg font-semibold text-sm transition-colors shadow-md flex items-center justify-center gap-2">
                        <i data-lucide="log-in" class="w-4 h-4"></i> Masuk ke Aplikasi
                    </button>
                </form>

                <div class="mt-6 pt-6 border-t border-slate-100 flex items-center justify-center text-xs text-textMuted gap-2">
                    <div class="w-2 h-2 rounded-full bg-success"></div>
                    SaaS Cloud Database Terisolasi Aktif
                </div>
            </div>
        `;
        
        lucide.createIcons({ root: loginScreen });
        // Set default selection to the first user
        if (users.length > 0) {
            document.getElementById('login-user-select').value = users[0].username;
            this.fillLoginUsername(users[0].username);
        }
    },

    fillLoginUsername(username) {
        const input = document.getElementById('login-username');
        if (input && username) {
            input.value = username;
        }
    },

    handleLogin() {
        const username = document.getElementById('login-username').value.trim();
        const users = UserService.getAllUsers();
        const user = users.find(u => u.username === username);

        if (user) {
            if (user.status !== 'Active') {
                UI.showToast('Akun Anda sedang tidak aktif', 'error');
                return;
            }
            
            Storage.set('current_user', user);
            
            // Update last login metadata
            user.lastLogin = new Date().toISOString().slice(0, 16).replace('T', ' ');
            UserService.updateUser(user.id, { lastLogin: user.lastLogin });

            UI.showToast(`Selamat datang, ${user.name}!`, 'success');
            this.checkAuth();
        } else {
            UI.showToast('Username tidak terdaftar!', 'error');
        }
    },

    handleLogout() {
        UI.showConfirmModal('Keluar Akun', 'Apakah Anda yakin ingin keluar dari PharmaFlow?', 'Keluar', () => {
            Storage.remove('current_user');
            this.state.currentUser = null;
            this.showLoginScreen();
            UI.showToast('Anda telah keluar dari aplikasi', 'success');
        });
    },

    updateUserSidebar() {
        const container = document.getElementById('sidebar-user-container');
        if (!container || !this.state.currentUser) return;

        const u = this.state.currentUser;
        const initials = u.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
        const activeTenant = Storage.getActiveTenant();

        container.innerHTML = `
            <div class="flex items-center justify-between gap-3">
                <div class="flex items-center gap-2.5 min-w-0">
                    <div class="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
                        ${initials}
                    </div>
                    <div class="min-w-0">
                        <p class="text-sm font-semibold truncate text-textMain" title="${Utils.sanitize(u.name)}">${u.name}</p>
                        <p class="text-[10px] text-textMuted truncate" title="${Utils.sanitize(u.role)}">${u.role}</p>
                    </div>
                </div>
                <button onclick="App.handleLogout()" class="p-1.5 text-textMuted hover:text-danger hover:bg-red-50 rounded-md transition-colors shrink-0" title="Keluar">
                    <i data-lucide="log-out" class="w-4 h-4"></i>
                </button>
            </div>
            <div class="mt-4 flex flex-col gap-1 text-[10px] text-textMuted border-t border-borderLight pt-3">
                <div class="flex items-center truncate" title="${Utils.sanitize(activeTenant.name)}">
                    <i data-lucide="building" class="w-3.5 h-3.5 mr-1.5 text-primary shrink-0"></i>
                    <span class="font-semibold text-textMain truncate">${activeTenant.name}</span>
                </div>
                <div class="flex items-center mt-1">
                    <div class="w-1.5 h-1.5 rounded-full bg-success mr-2 animate-pulse"></div>
                    Sesi: ${u.role.split(' ')[0]}
                </div>
            </div>
        `;
        lucide.createIcons({ root: container });
    },

    isRouteAllowed(route) {
        if (!this.state.currentUser) return false;
        const role = this.state.currentUser.role;
        
        if (role === 'Super Admin' || role === 'Apoteker Penanggung Jawab (APJ)') return true;
        
        // Normalize sub-routes
        let baseRoute = route;
        if (route.startsWith('pr-')) baseRoute = 'pr-list';
        if (route.startsWith('po-')) baseRoute = 'po-list';
        if (route.startsWith('gr-')) baseRoute = 'gr-list';
        
        switch (role) {
            case 'Apoteker Pendamping':
                return !['fin-inv', 'sys-users', 'sys-set'].includes(baseRoute);
                
            case 'Staff Procurement':
                if (route === 'gr-create') return false;
                if (route === 'inv-move') return false;
                return !['fin-inv', 'sys-users', 'sys-set'].includes(baseRoute);
                
            case 'Petugas Gudang':
                return ['dashboard', 'gr-list', 'inv-stock', 'inv-move', 'inv-exp', 'master-prod', 'pos-cashier', 'pos-history'].includes(baseRoute);
                
            case 'Finance & Accounting':
                if (route === 'po-create' || route === 'po-edit' || route === 'gr-create' || route === 'inv-move') return false;
                return ['dashboard', 'po-list', 'gr-list', 'inv-stock', 'fin-inv', 'pos-history'].includes(baseRoute);

            case 'Petugas Kasir':
                return ['dashboard', 'pos-cashier', 'pos-history', 'inv-stock'].includes(baseRoute);
                
            default:
                return false;
        }
    },

    navigate(route, id = null) {
        if (!this.isRouteAllowed(route)) {
            UI.showToast("Akses Ditolak: Halaman ini tidak sesuai dengan wewenang peran Anda!", "error");
            if (this.state.currentRoute && this.isRouteAllowed(this.state.currentRoute)) {
                route = this.state.currentRoute;
            } else {
                route = 'dashboard';
            }
        }
        
        this.state.currentRoute = route;
        if (route.startsWith('pr-')) this.state.currentPRId = id;
        if (route.startsWith('po-')) this.state.currentPOId = id;
        if (route.startsWith('gr-')) this.state.currentGRId = id;
        
        document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
        
        if (route === 'dashboard') {
            document.getElementById('view-dashboard').classList.add('active');
            document.getElementById('topbar-title').textContent = 'Dashboard';
            this.renderDashboard();
        } 
        else if (route === 'pr-list') {
            document.getElementById('view-pr-list').classList.add('active');
            document.getElementById('topbar-title').textContent = 'Purchase Requests';
            this.renderPRList();
        }
        else if (route === 'pr-create' || route === 'pr-edit') {
            document.getElementById('view-pr-form').classList.add('active');
            document.getElementById('topbar-title').textContent = route === 'pr-create' ? 'Create Purchase Request' : 'Edit Purchase Request';
            this.renderPRForm(id);
        }
        else if (route === 'pr-detail') {
            document.getElementById('view-pr-detail').classList.add('active');
            document.getElementById('topbar-title').textContent = 'Purchase Request Detail';
            this.renderPRDetail(id);
        }
        else if (route === 'po-list') {
            document.getElementById('view-po-list').classList.add('active');
            document.getElementById('topbar-title').textContent = 'Purchase Orders';
            this.renderPOList();
        }
        else if (route === 'po-create' || route === 'po-edit') {
            document.getElementById('view-po-form').classList.add('active');
            document.getElementById('topbar-title').textContent = route === 'po-create' ? 'Create Purchase Order' : 'Edit Purchase Order';
            this.renderPOForm(id);
        }
        else if (route === 'po-detail') {
            document.getElementById('view-po-detail').classList.add('active');
            document.getElementById('topbar-title').textContent = 'Purchase Order Detail';
            this.renderPODetail(id);
        }
        else if (route === 'gr-list') {
            document.getElementById('view-gr-list').classList.add('active');
            document.getElementById('topbar-title').textContent = 'Goods Receiving (Penerimaan Barang)';
            this.renderGRList();
        }
        else if (route === 'gr-create') {
            document.getElementById('view-gr-form').classList.add('active');
            document.getElementById('topbar-title').textContent = 'Receive Goods (Buat LPB)';
            this.renderGRForm(id);
        }
        else if (route === 'gr-detail') {
            document.getElementById('view-gr-detail').classList.add('active');
            document.getElementById('topbar-title').textContent = 'Goods Receiving Detail';
            this.renderGRDetail(id);
        }
        else if (route === 'inv-stock') {
            document.getElementById('view-inv-stock').classList.add('active');
            document.getElementById('topbar-title').textContent = 'Stock Overview';
            this.renderStockOverview();
        }
        else if (route === 'inv-move') {
            document.getElementById('view-inv-move').classList.add('active');
            document.getElementById('topbar-title').textContent = 'Stock Movement';
            this.renderStockMovement();
        }
        else if (route === 'inv-exp') {
            document.getElementById('view-inv-exp').classList.add('active');
            document.getElementById('topbar-title').textContent = 'Expiry Monitoring';
            this.renderExpiryMonitoring();
        }
        else if (route === 'master-supp') {
            document.getElementById('view-master-supp').classList.add('active');
            document.getElementById('topbar-title').textContent = 'Supplier Master (PBF)';
            this.renderSupplierMaster();
        }
        else if (route === 'master-prod') {
            document.getElementById('view-master-prod').classList.add('active');
            document.getElementById('topbar-title').textContent = 'Product Master (Katalog Obat)';
            this.renderProductMaster();
        }
        else if (route === 'fin-inv') {
            document.getElementById('view-fin-inv').classList.add('active');
            document.getElementById('topbar-title').textContent = 'Invoices & Accounts Payable (Hutang PBF)';
            this.renderInvoices();
        }
        else if (route === 'sys-users') {
            document.getElementById('view-sys-users').classList.add('active');
            document.getElementById('topbar-title').textContent = 'Users & Role Access';
            this.renderUsers();
        }
        else if (route === 'sys-set') {
            document.getElementById('view-sys-set').classList.add('active');
            document.getElementById('topbar-title').textContent = 'Settings & Data Backup';
            this.renderSettings();
        }
        else if (route === 'pos-cashier') {
            document.getElementById('view-pos-cashier').classList.add('active');
            document.getElementById('topbar-title').textContent = 'Kasir Penjualan Pasien (POS)';
            this.renderPOSCashier();
        }
        else if (route === 'pos-history') {
            document.getElementById('view-pos-history').classList.add('active');
            document.getElementById('topbar-title').textContent = 'Riwayat Penjualan & Shift Kasir';
            this.renderPOSHistory();
        }

        UI.renderNavigation(route);
        
        if (window.innerWidth < 1024) {
            const sb = document.getElementById('sidebar');
            const mo = document.getElementById('mobile-overlay');
            if (sb) sb.classList.remove('open');
            if (mo) mo.classList.add('hide');
        }
    },

    setDashboardTab(tab) {
        this.state.dashboardTab = tab;
        this.renderDashboard();
    },

    renderDashboard() {
        const container = document.getElementById('view-dashboard');
        if (!container) return;

        const role = this.state.currentUser ? this.state.currentUser.role : 'Guest';
        const isKasir = role === 'Petugas Kasir';

        // Gather all subsystem stats
        const posStats = POSSalesService.getStats();
        const stockStats = InventoryService.getStats();
        const prs = PRService.getAllPRs();
        const poStats = POService.getStats();
        const invStats = InvoiceService.getStats();
        const products = InventoryService.getAllProducts();
        const expiryItems = InventoryService.getExpiryItems(90);
        const criticalExpiry = expiryItems.filter(p => p.severity === 'critical' || p.severity === 'expired');
        const lowStockProducts = products.filter(p => (p.totalStock !== undefined ? p.totalStock : (p.stock + p.posStock)) < p.minStock || (p.posStock || 0) <= 0);
        const unpaidInvoices = InvoiceService.getAllInvoices().filter(i => i.status !== 'Paid');
        const pendingPRs = prs.filter(p => p.status === 'Pending Approval');
        const activeTab = this.state.dashboardTab || 'all';

        // ============================================================
        // 1. DASHBOARD PETUGAS KASIR (FRONT-OFFICE VIEW)
        // ============================================================
        if (isKasir) {
            container.innerHTML = `
                <!-- Cashier Welcome Banner -->
                <div class="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-2xl p-6 text-white shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div>
                        <div class="inline-flex items-center gap-2 px-3 py-1 bg-white/20 rounded-full text-xs font-semibold backdrop-blur-sm mb-2">
                            <span class="w-2 h-2 bg-emerald-300 rounded-full animate-ping"></span>
                            Sesi Kasir Aktif
                        </div>
                        <h2 class="text-2xl font-extrabold tracking-tight">Selamat Bertugas, ${this.state.currentUser?.name}!</h2>
                        <p class="text-emerald-100 text-xs mt-1">Layanan kasir penjualan bebas (OTC) & peracikan resep dokter.</p>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        <button onclick="App.navigate('pos-cashier')" class="px-5 py-2.5 bg-white text-emerald-800 hover:bg-emerald-50 rounded-xl font-bold text-sm shadow-md flex items-center gap-2 transition-all">
                            <i data-lucide="shopping-bag" class="w-4 h-4"></i> BUKA KASIR (POS)
                        </button>
                        <button onclick="App.navigate('pos-history')" class="px-4 py-2.5 bg-emerald-800/60 hover:bg-emerald-800 text-white rounded-xl font-semibold text-xs flex items-center gap-2 transition-all">
                            <i data-lucide="receipt-text" class="w-4 h-4"></i> Riwayat Transaksi
                        </button>
                    </div>
                </div>

                <!-- Cashier Shift KPI Cards -->
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div class="bg-bgCard p-5 rounded-2xl border border-borderLight shadow-sm flex items-center">
                        <div class="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mr-4 shrink-0"><i data-lucide="coins"></i></div>
                        <div>
                            <p class="text-xs text-textMuted font-medium uppercase tracking-wider mb-0.5">Omset Hari Ini</p>
                            <p class="text-2xl font-extrabold text-emerald-700">${Utils.formatCurrency(posStats.todayRevenue)}</p>
                            <p class="text-[11px] text-textMuted mt-0.5">${posStats.todaySalesCount} Pasien Terlayani</p>
                        </div>
                    </div>
                    <div class="bg-bgCard p-5 rounded-2xl border border-borderLight shadow-sm flex items-center">
                        <div class="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mr-4 shrink-0"><i data-lucide="file-text"></i></div>
                        <div>
                            <p class="text-xs text-textMuted font-medium uppercase tracking-wider mb-0.5">Penjualan Resep</p>
                            <p class="text-2xl font-extrabold text-blue-700">${posStats.resepCount} <span class="text-xs font-normal text-textMuted">TRX</span></p>
                            <p class="text-[11px] text-textMuted mt-0.5">OTC Bebas: ${posStats.otcCount} TRX</p>
                        </div>
                    </div>
                    <div class="bg-bgCard p-5 rounded-2xl border border-borderLight shadow-sm flex items-center">
                        <div class="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mr-4 shrink-0"><i data-lucide="qr-code"></i></div>
                        <div>
                            <p class="text-xs text-textMuted font-medium uppercase tracking-wider mb-0.5">Non-Tunai / QRIS</p>
                            <p class="text-2xl font-extrabold text-purple-700">${Utils.formatCurrency((posStats.paymentMethods['QRIS'] || 0) + (posStats.paymentMethods['Transfer'] || 0) + (posStats.paymentMethods['Debit/Kredit'] || 0))}</p>
                            <p class="text-[11px] text-textMuted mt-0.5">Tunai: ${Utils.formatCurrency(posStats.paymentMethods['Tunai'] || 0)}</p>
                        </div>
                    </div>
                    <div class="bg-bgCard p-5 rounded-2xl border border-borderLight shadow-sm flex items-center">
                        <div class="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mr-4 shrink-0"><i data-lucide="alert-triangle"></i></div>
                        <div>
                            <p class="text-xs text-textMuted font-medium uppercase tracking-wider mb-0.5">Stok Etalase Habis</p>
                            <p class="text-2xl font-extrabold text-amber-700">${products.filter(p => (p.posStock || 0) <= 0).length} <span class="text-xs font-normal text-textMuted">SKU</span></p>
                            <p class="text-[11px] text-textMuted mt-0.5">Perlu minta transfer gudang</p>
                        </div>
                    </div>
                </div>

                <!-- Cashier Main Panels -->
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <!-- Fast Moving in POS -->
                    <div class="lg:col-span-7 bg-bgCard border border-borderLight rounded-2xl p-5 shadow-sm space-y-4">
                        <div class="flex justify-between items-center border-b border-borderLight pb-3">
                            <div>
                                <h3 class="font-bold text-sm text-textMain flex items-center gap-2">
                                    <i data-lucide="flame" class="w-4 h-4 text-orange-500"></i> Obat Paling Laris di Kasir (Fast-Moving)
                                </h3>
                                <p class="text-xs text-textMuted mt-0.5">Monitor stok etalase untuk obat dengan frekuensi jual tertinggi.</p>
                            </div>
                            <button onclick="App.navigate('pos-cashier')" class="text-xs text-primary hover:underline font-semibold">Kasir POS ➔</button>
                        </div>
                        <div class="space-y-3">
                            ${posStats.topProducts.length > 0 ? posStats.topProducts.map(tp => {
                                const prod = products.find(p => p.sku === tp.sku) || {};
                                const posStock = prod.posStock || 0;
                                return `
                                <div class="flex items-center justify-between p-3 bg-slate-50 border border-slate-200/70 rounded-xl">
                                    <div class="flex items-center gap-3">
                                        <div class="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center shrink-0">
                                            ${tp.qty}x
                                        </div>
                                        <div>
                                            <h4 class="font-semibold text-xs text-textMain">${tp.name}</h4>
                                            <span class="text-[10px] text-textMuted font-mono">${tp.sku}</span>
                                        </div>
                                    </div>
                                    <div class="text-right">
                                        <div class="text-xs font-bold ${posStock <= 0 ? 'text-danger' : posStock <= 5 ? 'text-warning' : 'text-emerald-700'}">
                                            Sisa Etalase: ${posStock} ${tp.unit}
                                        </div>
                                        <div class="text-[10px] text-textMuted">(Gudang: ${prod.stock || 0})</div>
                                    </div>
                                </div>
                                `;
                            }).join('') : `
                                <div class="p-6 text-center text-textMuted text-xs">Belum ada data penjualan kasir tercatat.</div>
                            `}
                        </div>
                    </div>

                    <!-- Quick Transfer & Shift Status -->
                    <div class="lg:col-span-5 space-y-4">
                        <div class="bg-bgCard border border-borderLight rounded-2xl p-5 shadow-sm space-y-3">
                            <h3 class="font-bold text-sm text-textMain flex items-center gap-2">
                                <i data-lucide="arrow-left-right" class="w-4 h-4 text-primary"></i> Permintaan Restock Etalase
                            </h3>
                            <p class="text-xs text-textMuted">Jika stok di etalase kasir menipis atau kosong, lakukan transfer stok dari Gudang Utama.</p>
                            <button onclick="App.openTransferStockModal()" class="w-full py-2.5 bg-primary text-white hover:bg-primary/90 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all">
                                <i data-lucide="arrow-left-right" class="w-4 h-4"></i> Buka Modal Transfer Stok
                            </button>
                        </div>

                        <div class="bg-bgCard border border-borderLight rounded-2xl p-5 shadow-sm space-y-3">
                            <h3 class="font-bold text-sm text-textMain flex items-center gap-2">
                                <i data-lucide="credit-card" class="w-4 h-4 text-emerald-600"></i> Rincian Pembayaran Masuk
                            </h3>
                            <div class="space-y-2 text-xs">
                                <div class="flex justify-between items-center p-2 bg-slate-50 rounded-lg">
                                    <span class="text-textMuted">Tunai (Cash):</span>
                                    <span class="font-bold text-textMain">${Utils.formatCurrency(posStats.paymentMethods['Tunai'] || 0)}</span>
                                </div>
                                <div class="flex justify-between items-center p-2 bg-slate-50 rounded-lg">
                                    <span class="text-textMuted">QRIS / E-Wallet:</span>
                                    <span class="font-bold text-emerald-700">${Utils.formatCurrency(posStats.paymentMethods['QRIS'] || 0)}</span>
                                </div>
                                <div class="flex justify-between items-center p-2 bg-slate-50 rounded-lg">
                                    <span class="text-textMuted">Transfer Bank:</span>
                                    <span class="font-bold text-blue-700">${Utils.formatCurrency(posStats.paymentMethods['Transfer'] || 0)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            lucide.createIcons();
            return;
        }

        // ============================================================
        // 2. UNIFIED EXECUTIVE & OPERATIONAL DASHBOARD (360° VIEW)
        // (Untuk Super Admin, APJ, Apoteker, Gudang, Finance, Pemilik)
        // ============================================================
        const totalPRCount = prs.length;
        const pendingPRCount = pendingPRs.length;
        const activePOCount = poStats.sentPO + poStats.partiallyReceivedPO;

        container.innerHTML = `
            <!-- Top Header & Quick Actions -->
            <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                    <div class="flex items-center gap-2">
                        <h2 class="text-2xl font-extrabold text-textMain tracking-tight">Dashboard Eksekutif Apotek</h2>
                        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-primary/10 text-primary uppercase tracking-wider">360° Overview</span>
                    </div>
                    <p class="text-textMuted text-xs mt-1">Ringkasan terpadu penjualan kasir (POS), rantai pasok pengadaan (PR/PO), aset inventori multi-depo, dan hutang PBF.</p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <button onclick="App.navigate('pos-cashier')" class="px-3.5 py-2 bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all">
                        <i data-lucide="shopping-bag" class="w-4 h-4"></i> Buka Kasir POS
                    </button>
                    <button onclick="App.openTransferStockModal()" class="px-3.5 py-2 bg-indigo-600 text-white hover:bg-indigo-700 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all">
                        <i data-lucide="arrow-left-right" class="w-4 h-4"></i> Transfer Stok
                    </button>
                    <button onclick="App.navigate('pr-create')" class="px-3.5 py-2 bg-primary text-white hover:bg-primaryHover rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all">
                        <i data-lucide="plus" class="w-4 h-4"></i> Buat PR Baru
                    </button>
                </div>
            </div>

            <!-- Top 4 High-Impact Executive KPI Cards -->
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <!-- Card 1: POS Sales -->
                <div class="bg-bgCard p-5 rounded-2xl border border-borderLight shadow-sm hover:border-emerald-500/50 transition-all">
                    <div class="flex justify-between items-start mb-2">
                        <p class="text-xs text-textMuted font-bold uppercase tracking-wider">Penjualan Kasir (POS)</p>
                        <div class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center"><i data-lucide="shopping-bag" class="w-4 h-4"></i></div>
                    </div>
                    <div class="text-2xl font-black text-emerald-700">${Utils.formatCurrency(posStats.totalRevenue)}</div>
                    <div class="flex items-center justify-between text-[11px] text-textMuted mt-2 pt-2 border-t border-borderLight">
                        <span>Hari Ini: <strong>${Utils.formatCurrency(posStats.todayRevenue)}</strong></span>
                        <span class="font-semibold text-emerald-800">${posStats.totalSales} Transaksi</span>
                    </div>
                </div>

                <!-- Card 2: Inventory Valuation -->
                <div class="bg-bgCard p-5 rounded-2xl border border-borderLight shadow-sm hover:border-blue-500/50 transition-all">
                    <div class="flex justify-between items-start mb-2">
                        <p class="text-xs text-textMuted font-bold uppercase tracking-wider">Total Aset Inventori</p>
                        <div class="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center"><i data-lucide="boxes" class="w-4 h-4"></i></div>
                    </div>
                    <div class="text-2xl font-black text-blue-800">${Utils.formatCurrency(stockStats.totalStockValue)}</div>
                    <div class="flex items-center justify-between text-[11px] text-textMuted mt-2 pt-2 border-t border-borderLight">
                        <span>Gudang: <strong>${stockStats.warehouseStockTotal}</strong> unit</span>
                        <span class="text-emerald-700 font-semibold">POS: <strong>${stockStats.posStockTotal}</strong> unit</span>
                    </div>
                </div>

                <!-- Card 3: Active Procurement -->
                <div class="bg-bgCard p-5 rounded-2xl border border-borderLight shadow-sm hover:border-purple-500/50 transition-all">
                    <div class="flex justify-between items-start mb-2">
                        <p class="text-xs text-textMuted font-bold uppercase tracking-wider">Pengadaan Aktif</p>
                        <div class="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center"><i data-lucide="shopping-cart" class="w-4 h-4"></i></div>
                    </div>
                    <div class="text-2xl font-black text-purple-800">${activePOCount} <span class="text-sm font-normal text-textMuted">PO Aktif</span></div>
                    <div class="flex items-center justify-between text-[11px] text-textMuted mt-2 pt-2 border-t border-borderLight">
                        <span>Pending Approval: <strong class="text-warning">${pendingPRCount} PR</strong></span>
                        <span>Total PR: <strong>${totalPRCount}</strong></span>
                    </div>
                </div>

                <!-- Card 4: PBF Debt (Hutang Faktur) -->
                <div class="bg-bgCard p-5 rounded-2xl border border-borderLight shadow-sm hover:border-amber-500/50 transition-all">
                    <div class="flex justify-between items-start mb-2">
                        <p class="text-xs text-textMuted font-bold uppercase tracking-wider">Hutang Faktur PBF</p>
                        <div class="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center"><i data-lucide="receipt" class="w-4 h-4"></i></div>
                    </div>
                    <div class="text-2xl font-black text-amber-700">${Utils.formatCurrency(invStats.totalOutstanding)}</div>
                    <div class="flex items-center justify-between text-[11px] text-textMuted mt-2 pt-2 border-t border-borderLight">
                        <span class="text-danger font-semibold">${unpaidInvoices.length} Faktur Belum Lunas</span>
                        <span class="text-primary cursor-pointer hover:underline" onclick="App.navigate('fin-inv')">Kelola ➔</span>
                    </div>
                </div>
            </div>

            <!-- Tab Switcher Navigation -->
            <div class="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-borderLight text-xs font-bold whitespace-nowrap">
                <button onclick="App.setDashboardTab('all')" class="px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 ${activeTab === 'all' ? 'bg-primary text-white shadow-sm' : 'bg-slate-100 text-textMuted hover:bg-slate-200'}">
                    <i data-lucide="layout-grid" class="w-4 h-4"></i> Ringkasan 360° (Executive)
                </button>
                <button onclick="App.setDashboardTab('pos')" class="px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 ${activeTab === 'pos' ? 'bg-primary text-white shadow-sm' : 'bg-slate-100 text-textMuted hover:bg-slate-200'}">
                    <i data-lucide="shopping-bag" class="w-4 h-4"></i> Kasir & Penjualan POS
                </button>
                <button onclick="App.setDashboardTab('procurement')" class="px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 ${activeTab === 'procurement' ? 'bg-primary text-white shadow-sm' : 'bg-slate-100 text-textMuted hover:bg-slate-200'}">
                    <i data-lucide="truck" class="w-4 h-4"></i> Pengadaan & Supplier PBF
                </button>
                <button onclick="App.setDashboardTab('inventory')" class="px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 ${activeTab === 'inventory' ? 'bg-primary text-white shadow-sm' : 'bg-slate-100 text-textMuted hover:bg-slate-200'}">
                    <i data-lucide="warehouse" class="w-4 h-4"></i> Inventori Multi-Depo
                </button>
                <button onclick="App.setDashboardTab('finance')" class="px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 ${activeTab === 'finance' ? 'bg-primary text-white shadow-sm' : 'bg-slate-100 text-textMuted hover:bg-slate-200'}">
                    <i data-lucide="wallet" class="w-4 h-4"></i> Keuangan & Hutang
                </button>
            </div>

            <!-- Dynamic Tab Content -->
            <div id="dashboard-tab-content">
                ${this.renderDashboardTabContent(activeTab, { posStats, stockStats, prs, poStats, invStats, products, expiryItems, criticalExpiry, lowStockProducts, unpaidInvoices })}
            </div>
        `;
        lucide.createIcons();
    },

    renderDashboardTabContent(tab, data) {
        const { posStats, stockStats, prs, poStats, invStats, products, criticalExpiry, lowStockProducts, unpaidInvoices } = data;

        // -------------------------------------------------------------
        // TAB 1: ALL / RINGKASAN 360°
        // -------------------------------------------------------------
        if (tab === 'all') {
            return `
                <div class="space-y-6">
                    <!-- Live Critical Action Center (Alerts) -->
                    <div class="grid grid-cols-1 ${stockStats.pendingTransfers > 0 ? 'md:grid-cols-4' : 'md:grid-cols-3'} gap-4">
                        ${stockStats.pendingTransfers > 0 ? `
                        <div class="bg-purple-50/90 border border-purple-200 rounded-2xl p-4 flex items-start gap-3">
                            <div class="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 mt-0.5"><i data-lucide="arrow-left-right" class="w-5 h-5"></i></div>
                            <div class="flex-1">
                                <h4 class="text-xs font-bold text-purple-900 uppercase tracking-wide">Persetujuan Transfer</h4>
                                <p class="text-xs text-purple-800 mt-0.5"><b>${stockStats.pendingTransfers}</b> permintaan mutasi kasir menunggu persetujuan.</p>
                                <button onclick="App.navigate('inv-stock'); App.setStockSubTab('requests');" class="mt-2 text-[11px] font-bold text-purple-900 bg-white border border-purple-300 hover:bg-purple-100 px-2.5 py-1 rounded-lg">Review & Approve ➔</button>
                            </div>
                        </div>
                        ` : ''}
                        <div class="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
                            <div class="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 mt-0.5"><i data-lucide="alert-triangle" class="w-5 h-5"></i></div>
                            <div class="flex-1">
                                <h4 class="text-xs font-bold text-amber-900 uppercase tracking-wide">Buffer & Stok POS Menipis</h4>
                                <p class="text-xs text-amber-800 mt-0.5">Terdapat <b>${lowStockProducts.length}</b> obat perlu restock/transfer stok.</p>
                                <button onclick="App.openTransferStockModal()" class="mt-2 text-[11px] font-bold text-amber-900 bg-white border border-amber-300 hover:bg-amber-100 px-2.5 py-1 rounded-lg">Transfer Stok ➔</button>
                            </div>
                        </div>
                        <div class="bg-rose-50/80 border border-rose-200 rounded-2xl p-4 flex items-start gap-3">
                            <div class="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 mt-0.5"><i data-lucide="clock" class="w-5 h-5"></i></div>
                            <div class="flex-1">
                                <h4 class="text-xs font-bold text-rose-900 uppercase tracking-wide">Mendekati Kedaluwarsa (ED)</h4>
                                <p class="text-xs text-rose-800 mt-0.5">Terdapat <b>${criticalExpiry.length}</b> batch obat kedaluwarsa &lt; 30 hari.</p>
                                <button onclick="App.navigate('inv-exp')" class="mt-2 text-[11px] font-bold text-rose-900 bg-white border border-rose-300 hover:bg-rose-100 px-2.5 py-1 rounded-lg">Cek FEFO / ED ➔</button>
                            </div>
                        </div>
                        <div class="bg-blue-50/80 border border-blue-200 rounded-2xl p-4 flex items-start gap-3">
                            <div class="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 mt-0.5"><i data-lucide="receipt" class="w-5 h-5"></i></div>
                            <div class="flex-1">
                                <h4 class="text-xs font-bold text-blue-900 uppercase tracking-wide">Faktur Hutang PBF</h4>
                                <p class="text-xs text-blue-800 mt-0.5"><b>${unpaidInvoices.length}</b> faktur menunggu pelunasan transfer.</p>
                                <button onclick="App.navigate('fin-inv')" class="mt-2 text-[11px] font-bold text-blue-900 bg-white border border-blue-300 hover:bg-blue-100 px-2.5 py-1 rounded-lg">Pelunasan Faktur ➔</button>
                            </div>
                        </div>
                    </div>

                    <!-- 2 Main Grid Columns: POS Front-Office vs Back-Office Procurement -->
                    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        <!-- Left: POS Sales Highlights -->
                        <div class="lg:col-span-6 bg-bgCard border border-borderLight rounded-2xl p-5 shadow-sm space-y-4">
                            <div class="flex justify-between items-center border-b border-borderLight pb-3">
                                <div>
                                    <h3 class="font-bold text-sm text-textMain flex items-center gap-2">
                                        <i data-lucide="shopping-bag" class="w-4 h-4 text-emerald-600"></i> Kinerja Penjualan Kasir (POS)
                                    </h3>
                                    <p class="text-xs text-textMuted mt-0.5">Metode pembayaran & produk paling laris terjual.</p>
                                </div>
                                <button onclick="App.navigate('pos-history')" class="text-xs text-primary hover:underline font-semibold">Semua Transaksi ➔</button>
                            </div>

                            <!-- Payment Channels Breakdown -->
                            <div class="grid grid-cols-3 gap-2 text-center text-xs">
                                <div class="bg-slate-50 p-2.5 rounded-xl border border-borderLight">
                                    <div class="text-[10px] text-textMuted font-bold uppercase">Tunai</div>
                                    <div class="font-bold text-slate-800 mt-0.5">${Utils.formatCurrency(posStats.paymentMethods['Tunai'] || 0)}</div>
                                </div>
                                <div class="bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                                    <div class="text-[10px] text-emerald-700 font-bold uppercase">QRIS</div>
                                    <div class="font-bold text-emerald-900 mt-0.5">${Utils.formatCurrency(posStats.paymentMethods['QRIS'] || 0)}</div>
                                </div>
                                <div class="bg-blue-50 p-2.5 rounded-xl border border-blue-200">
                                    <div class="text-[10px] text-blue-700 font-bold uppercase">Transfer/Debit</div>
                                    <div class="font-bold text-blue-900 mt-0.5">${Utils.formatCurrency((posStats.paymentMethods['Transfer'] || 0) + (posStats.paymentMethods['Debit/Kredit'] || 0))}</div>
                                </div>
                            </div>

                            <!-- Fast-Moving Medicines Table -->
                            <div class="space-y-2 pt-1">
                                <span class="text-xs font-bold text-textMain flex items-center gap-1">
                                    <i data-lucide="flame" class="w-3.5 h-3.5 text-orange-500"></i> Top 5 Fast-Moving Drugs (Terlaris)
                                </span>
                                <div class="space-y-2">
                                    ${posStats.topProducts.map(tp => {
                                        const p = products.find(prod => prod.sku === tp.sku) || {};
                                        return `
                                        <div class="flex items-center justify-between p-2.5 bg-slate-50/70 border border-borderLight rounded-xl text-xs">
                                            <div>
                                                <div class="font-semibold text-textMain">${tp.name}</div>
                                                <div class="text-[10px] text-textMuted">${tp.qty} terjual · Stok POS: <strong class="${(p.posStock||0)<=0?'text-danger':'text-emerald-700'}">${p.posStock||0}</strong></div>
                                            </div>
                                            <div class="font-bold text-primary">${Utils.formatCurrency(tp.revenue)}</div>
                                        </div>
                                        `;
                                    }).join('')}
                                </div>
                            </div>
                        </div>

                        <!-- Right: Recent Procurement Activity -->
                        <div class="lg:col-span-6 bg-bgCard border border-borderLight rounded-2xl p-5 shadow-sm space-y-4">
                            <div class="flex justify-between items-center border-b border-borderLight pb-3">
                                <div>
                                    <h3 class="font-bold text-sm text-textMain flex items-center gap-2">
                                        <i data-lucide="truck" class="w-4 h-4 text-primary"></i> Pengadaan & Pembelian Terkini (PR)
                                    </h3>
                                    <p class="text-xs text-textMuted mt-0.5">Status persetujuan pesanan obat ke distributor PBF.</p>
                                </div>
                                <button onclick="App.navigate('pr-list')" class="text-xs text-primary hover:underline font-semibold">Lihat Semua PR ➔</button>
                            </div>

                            <!-- PR Tracker Table -->
                            <div class="overflow-x-auto">
                                <table class="w-full text-left text-xs whitespace-nowrap">
                                    <thead class="text-textMuted uppercase text-[10px] bg-slate-50 border-b border-borderLight">
                                        <tr>
                                            <th class="px-3 py-2 font-medium">No. PR</th>
                                            <th class="px-3 py-2 font-medium">Distributor</th>
                                            <th class="px-3 py-2 font-medium text-right">Nilai</th>
                                            <th class="px-3 py-2 font-medium text-center">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody class="divide-y border-borderLight">
                                        ${prs.slice(0, 5).map(pr => `
                                        <tr class="hover:bg-slate-50 transition-colors">
                                            <td class="px-3 py-2.5 font-medium text-primary cursor-pointer hover:underline" onclick="App.navigate('pr-detail', '${pr.id}')">${pr.prNumber}</td>
                                            <td class="px-3 py-2.5 text-textMuted max-w-[140px] truncate" title="${pr.supplier}">${pr.supplier}</td>
                                            <td class="px-3 py-2.5 text-right font-semibold">${Utils.formatCurrency(pr.grandTotal)}</td>
                                            <td class="px-3 py-2.5 text-center">
                                                <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold ${Utils.getStatusColor(pr.status)}">${pr.status}</span>
                                            </td>
                                        </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        // -------------------------------------------------------------
        // TAB 2: POS / KASIR PENJUALAN
        // -------------------------------------------------------------
        if (tab === 'pos') {
            return `
                <div class="space-y-6">
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div class="bg-bgCard p-5 rounded-2xl border border-borderLight shadow-sm">
                            <p class="text-xs text-textMuted font-bold uppercase">Total Omset Kasir</p>
                            <p class="text-2xl font-extrabold text-emerald-700 mt-1">${Utils.formatCurrency(posStats.totalRevenue)}</p>
                            <p class="text-xs text-textMuted mt-1">${posStats.totalSales} Total Transaksi</p>
                        </div>
                        <div class="bg-bgCard p-5 rounded-2xl border border-borderLight shadow-sm">
                            <p class="text-xs text-textMuted font-bold uppercase">Komposisi Transaksi</p>
                            <div class="flex justify-between items-center text-xs mt-2">
                                <span>Resep Dokter: <b>${posStats.resepCount} TRX</b></span>
                                <span>Bebas (OTC): <b>${posStats.otcCount} TRX</b></span>
                            </div>
                        </div>
                        <div class="bg-bgCard p-5 rounded-2xl border border-borderLight shadow-sm">
                            <p class="text-xs text-textMuted font-bold uppercase">Aksi Cepat POS</p>
                            <div class="flex gap-2 mt-2">
                                <button onclick="App.navigate('pos-cashier')" class="flex-1 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700">Buka Kasir</button>
                                <button onclick="App.navigate('pos-history')" class="flex-1 py-1.5 bg-slate-100 text-textMain rounded-lg text-xs font-semibold hover:bg-slate-200">Riwayat</button>
                            </div>
                        </div>
                    </div>

                    <!-- Top Products Detailed Grid -->
                    <div class="bg-bgCard border border-borderLight rounded-2xl p-5 shadow-sm space-y-3">
                        <h3 class="font-bold text-sm text-textMain">Performa Produk Terjual (Fast-Moving Sales)</h3>
                        <div class="overflow-x-auto">
                            <table class="w-full text-left text-xs whitespace-nowrap">
                                <thead class="bg-slate-50 uppercase text-[10px] text-textMuted border-b border-borderLight">
                                    <tr>
                                        <th class="px-4 py-3 font-medium">SKU</th>
                                        <th class="px-4 py-3 font-medium">Nama Obat</th>
                                        <th class="px-4 py-3 font-medium text-right">Jumlah Terjual</th>
                                        <th class="px-4 py-3 font-medium text-right">Total Pendapatan</th>
                                        <th class="px-4 py-3 font-medium text-right">Sisa Stok Etalase</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y border-borderLight">
                                    ${posStats.topProducts.map(tp => {
                                        const prod = products.find(p => p.sku === tp.sku) || {};
                                        return `
                                        <tr>
                                            <td class="px-4 py-3 font-mono font-medium text-primary">${tp.sku}</td>
                                            <td class="px-4 py-3 font-semibold">${tp.name}</td>
                                            <td class="px-4 py-3 text-right font-bold text-emerald-700">${tp.qty} ${tp.unit}</td>
                                            <td class="px-4 py-3 text-right font-bold">${Utils.formatCurrency(tp.revenue)}</td>
                                            <td class="px-4 py-3 text-right font-bold ${(prod.posStock||0)<=0?'text-danger':'text-textMain'}">${prod.posStock || 0} ${tp.unit}</td>
                                        </tr>
                                        `;
                                    }).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            `;
        }

        // -------------------------------------------------------------
        // TAB 3: PROCUREMENT / PENGADAAN
        // -------------------------------------------------------------
        if (tab === 'procurement') {
            return `
                <div class="space-y-6">
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div class="bg-bgCard p-5 rounded-2xl border border-borderLight shadow-sm">
                            <p class="text-xs text-textMuted font-bold uppercase">PR Status</p>
                            <p class="text-2xl font-extrabold text-primary mt-1">${prs.length} <span class="text-xs font-normal text-textMuted">Total PR</span></p>
                            <p class="text-xs text-warning font-semibold mt-1">${prs.filter(p=>p.status==='Pending Approval').length} Menunggu Persetujuan APJ</p>
                        </div>
                        <div class="bg-bgCard p-5 rounded-2xl border border-borderLight shadow-sm">
                            <p class="text-xs text-textMuted font-bold uppercase">Purchase Orders (PO)</p>
                            <p class="text-2xl font-extrabold text-purple-700 mt-1">${poStats.sentPO + poStats.partiallyReceivedPO} <span class="text-xs font-normal text-textMuted">Aktif</span></p>
                            <p class="text-xs text-success font-semibold mt-1">${poStats.completedPO} PO Selesai Diterima</p>
                        </div>
                        <div class="bg-bgCard p-5 rounded-2xl border border-borderLight shadow-sm">
                            <p class="text-xs text-textMuted font-bold uppercase">Penerimaan Barang (GR)</p>
                            <button onclick="App.navigate('gr-list')" class="w-full mt-3 py-2 bg-primary text-white rounded-xl text-xs font-bold hover:bg-primaryHover">Lihat Surat Jalan & GR</button>
                        </div>
                    </div>

                    <!-- Recent PR Table -->
                    <div class="bg-bgCard border border-borderLight rounded-2xl p-5 shadow-sm space-y-3">
                        <div class="flex justify-between items-center">
                            <h3 class="font-bold text-sm text-textMain">Daftar Purchase Request Terkini</h3>
                            <button onclick="App.navigate('pr-create')" class="px-3 py-1.5 bg-primary text-white rounded-lg text-xs font-bold">+ Buat PR</button>
                        </div>
                        <div class="overflow-x-auto">
                            <table class="w-full text-left text-xs whitespace-nowrap">
                                <thead class="bg-slate-50 uppercase text-[10px] text-textMuted border-b border-borderLight">
                                    <tr>
                                        <th class="px-4 py-3 font-medium">No. PR</th>
                                        <th class="px-4 py-3 font-medium">Tanggal</th>
                                        <th class="px-4 py-3 font-medium">Distributor / PBF</th>
                                        <th class="px-4 py-3 font-medium text-right">Total Estimasi</th>
                                        <th class="px-4 py-3 font-medium text-center">Status</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y border-borderLight">
                                    ${prs.map(pr => `
                                    <tr class="hover:bg-slate-50 cursor-pointer" onclick="App.navigate('pr-detail', '${pr.id}')">
                                        <td class="px-4 py-3 font-medium text-primary">${pr.prNumber}</td>
                                        <td class="px-4 py-3 text-textMuted">${Utils.formatDate(pr.date)}</td>
                                        <td class="px-4 py-3 font-medium">${pr.supplier}</td>
                                        <td class="px-4 py-3 text-right font-bold">${Utils.formatCurrency(pr.grandTotal)}</td>
                                        <td class="px-4 py-3 text-center"><span class="px-2.5 py-1 rounded-full text-[10px] font-semibold ${Utils.getStatusColor(pr.status)}">${pr.status}</span></td>
                                    </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            `;
        }

        // -------------------------------------------------------------
        // TAB 4: INVENTORY & MULTI-DEPO
        // -------------------------------------------------------------
        if (tab === 'inventory') {
            return `
                <div class="space-y-6">
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div class="bg-bgCard p-5 rounded-2xl border border-borderLight shadow-sm">
                            <p class="text-xs text-textMuted font-bold uppercase">Stok Gudang Utama</p>
                            <p class="text-2xl font-extrabold text-blue-800 mt-1">${stockStats.warehouseStockTotal} <span class="text-xs font-normal text-textMuted">unit</span></p>
                        </div>
                        <div class="bg-bgCard p-5 rounded-2xl border border-borderLight shadow-sm">
                            <p class="text-xs text-textMuted font-bold uppercase">Stok Etalase Kasir (POS)</p>
                            <p class="text-2xl font-extrabold text-emerald-700 mt-1">${stockStats.posStockTotal} <span class="text-xs font-normal text-textMuted">unit</span></p>
                        </div>
                        <div class="bg-bgCard p-5 rounded-2xl border border-borderLight shadow-sm flex flex-col justify-between">
                            <p class="text-xs text-textMuted font-bold uppercase">Mutasi Antar Depo</p>
                            <button onclick="App.openTransferStockModal()" class="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5">
                                <i data-lucide="arrow-left-right" class="w-3.5 h-3.5"></i> Eksekusi Transfer Stok
                            </button>
                        </div>
                    </div>

                    <!-- Low Stock Alert List -->
                    <div class="bg-bgCard border border-borderLight rounded-2xl p-5 shadow-sm space-y-3">
                        <h3 class="font-bold text-sm text-textMain">Perhatian: Obat di Bawah Buffer Minimum atau Kosong di Etalase</h3>
                        <div class="overflow-x-auto">
                            <table class="w-full text-left text-xs whitespace-nowrap">
                                <thead class="bg-slate-50 uppercase text-[10px] text-textMuted border-b border-borderLight">
                                    <tr>
                                        <th class="px-4 py-3 font-medium">SKU</th>
                                        <th class="px-4 py-3 font-medium">Nama Obat</th>
                                        <th class="px-4 py-3 font-medium text-right">Stok Gudang</th>
                                        <th class="px-4 py-3 font-medium text-right">Stok POS</th>
                                        <th class="px-4 py-3 font-medium text-right">Min. Buffer</th>
                                        <th class="px-4 py-3 font-medium text-center">Aksi Mutasi</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y border-borderLight">
                                    ${lowStockProducts.map(p => `
                                    <tr>
                                        <td class="px-4 py-3 font-mono font-medium text-primary">${p.sku}</td>
                                        <td class="px-4 py-3 font-semibold">${p.name}</td>
                                        <td class="px-4 py-3 text-right font-bold text-blue-800">${p.stock}</td>
                                        <td class="px-4 py-3 text-right font-bold ${(p.posStock||0)<=0?'text-danger':'text-emerald-700'}">${p.posStock || 0}</td>
                                        <td class="px-4 py-3 text-right text-textMuted">${p.minStock}</td>
                                        <td class="px-4 py-3 text-center">
                                            <button onclick="App.openTransferStockModal('${p.sku}')" class="px-2.5 py-1 bg-primary/10 hover:bg-primary text-primary hover:text-white rounded-lg text-xs font-semibold">Transfer</button>
                                        </td>
                                    </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            `;
        }

        // -------------------------------------------------------------
        // TAB 5: FINANCE & DEBT
        // -------------------------------------------------------------
        if (tab === 'finance') {
            return `
                <div class="space-y-6">
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div class="bg-bgCard p-5 rounded-2xl border border-borderLight shadow-sm">
                            <p class="text-xs text-textMuted font-bold uppercase">Total Tagihan Hutang PBF</p>
                            <p class="text-2xl font-extrabold text-amber-700 mt-1">${Utils.formatCurrency(invStats.totalOutstanding)}</p>
                            <p class="text-xs text-danger font-semibold mt-1">${unpaidInvoices.length} Faktur Menunggu Pelunasan</p>
                        </div>
                        <div class="bg-bgCard p-5 rounded-2xl border border-borderLight shadow-sm">
                            <p class="text-xs text-textMuted font-bold uppercase">Kas Masuk Penjualan (Inflow)</p>
                            <p class="text-2xl font-extrabold text-emerald-700 mt-1">${Utils.formatCurrency(posStats.totalRevenue)}</p>
                            <p class="text-xs text-textMuted mt-1">Total revenue dari kasir POS</p>
                        </div>
                        <div class="bg-bgCard p-5 rounded-2xl border border-borderLight shadow-sm flex flex-col justify-between">
                            <p class="text-xs text-textMuted font-bold uppercase">Kelola Faktur</p>
                            <button onclick="App.navigate('fin-inv')" class="w-full py-2 bg-primary text-white rounded-xl text-xs font-bold hover:bg-primaryHover">Buka Modul Keuangan</button>
                        </div>
                    </div>

                    <!-- Unpaid Invoices Table -->
                    <div class="bg-bgCard border border-borderLight rounded-2xl p-5 shadow-sm space-y-3">
                        <h3 class="font-bold text-sm text-textMain">Daftar Faktur Hutang PBF yang Belum Lunas</h3>
                        <div class="overflow-x-auto">
                            <table class="w-full text-left text-xs whitespace-nowrap">
                                <thead class="bg-slate-50 uppercase text-[10px] text-textMuted border-b border-borderLight">
                                    <tr>
                                        <th class="px-4 py-3 font-medium">No. Invoice</th>
                                        <th class="px-4 py-3 font-medium">Supplier / PBF</th>
                                        <th class="px-4 py-3 font-medium">Jatuh Tempo</th>
                                        <th class="px-4 py-3 font-medium text-right">Total Tagihan</th>
                                        <th class="px-4 py-3 font-medium text-right">Sisa Hutang</th>
                                        <th class="px-4 py-3 font-medium text-center">Status</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y border-borderLight">
                                    ${unpaidInvoices.map(inv => {
                                        const remaining = inv.grandTotal - (inv.paidAmount || 0);
                                        return `
                                        <tr>
                                            <td class="px-4 py-3 font-mono font-medium text-primary">${inv.invoiceNo}</td>
                                            <td class="px-4 py-3 font-semibold">${inv.supplier}</td>
                                            <td class="px-4 py-3 text-danger font-semibold">${Utils.formatDate(inv.dueDate)}</td>
                                            <td class="px-4 py-3 text-right">${Utils.formatCurrency(inv.grandTotal)}</td>
                                            <td class="px-4 py-3 text-right font-bold text-amber-700">${Utils.formatCurrency(remaining)}</td>
                                            <td class="px-4 py-3 text-center"><span class="px-2.5 py-1 rounded-full text-[10px] font-semibold ${Utils.getInvoiceStatusColor(inv.status)}">${inv.status}</span></td>
                                        </tr>
                                        `;
                                    }).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            `;
        }

        return '';
    },

    // ============================================================
    // PURCHASE REQUESTS (PR)
    // ============================================================
    applyFilters() {
        this.state.filters.search = document.getElementById('filter-search').value.toLowerCase();
        this.state.filters.status = document.getElementById('filter-status').value;
        this.state.filters.category = document.getElementById('filter-category').value;
        this.renderPRList();
    },
    
    clearFilters() {
        document.getElementById('filter-search').value = '';
        document.getElementById('filter-status').value = '';
        document.getElementById('filter-category').value = '';
        this.applyFilters();
    },

    renderPRList() {
        let prs = PRService.getAllPRs();
        
        const f = this.state.filters;
        if (f.search) {
            prs = prs.filter(p => p.prNumber.toLowerCase().includes(f.search) || p.supplier.toLowerCase().includes(f.search) || p.requester.toLowerCase().includes(f.search));
        }
        if (f.status) prs = prs.filter(p => p.status === f.status);
        if (f.category) prs = prs.filter(p => p.category === f.category);
        
        prs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        
        const tbody = document.getElementById('pr-table-body');
        const emptyState = document.getElementById('pr-list-empty');
        const tableContainer = document.querySelector('#view-pr-list .table-container');
        
        if (prs.length === 0) {
            tableContainer.classList.add('hide');
            emptyState.classList.remove('hide');
        } else {
            tableContainer.classList.remove('hide');
            emptyState.classList.add('hide');
            tbody.innerHTML = prs.map(pr => `
                <tr class="hover:bg-slate-50 transition-colors">
                    <td class="px-6 py-4 font-medium text-primary"><a href="#" onclick="App.navigate('pr-detail', '${pr.id}')">${pr.prNumber}</a></td>
                    <td class="px-6 py-4">${Utils.formatDate(pr.date)}</td>
                    <td class="px-6 py-4">${pr.requester}</td>
                    <td class="px-6 py-4">${pr.supplier}</td>
                    <td class="px-6 py-4 text-sm">${pr.category}</td>
                    <td class="px-6 py-4 text-right">${pr.totalItems}</td>
                    <td class="px-6 py-4 text-right font-medium">${Utils.formatCurrency(pr.grandTotal)}</td>
                    <td class="px-6 py-4 text-center">
                        <span class="px-2.5 py-1 rounded-full text-xs font-medium inline-block ${Utils.getStatusColor(pr.status)}">${pr.status}</span>
                    </td>
                    <td class="px-6 py-4 text-center">
                        <div class="flex items-center justify-center gap-2">
                            <button onclick="App.navigate('pr-detail', '${pr.id}')" class="p-1.5 text-textMuted hover:text-primary transition-colors rounded hover:bg-primary/10" title="View"><i data-lucide="eye" class="w-4 h-4"></i></button>
                            ${(pr.status === 'Draft' || pr.status === 'Rejected') ? `<button onclick="App.navigate('pr-edit', '${pr.id}')" class="p-1.5 text-textMuted hover:text-primary transition-colors rounded hover:bg-primary/10" title="Edit"><i data-lucide="edit" class="w-4 h-4"></i></button>` : ''}
                            ${(pr.status === 'Draft' || pr.status === 'Rejected') ? `<button onclick="App.deletePR('${pr.id}')" class="p-1.5 text-textMuted hover:text-danger transition-colors rounded hover:bg-danger/10" title="Delete"><i data-lucide="trash-2" class="w-4 h-4"></i></button>` : ''}
                            ${pr.status === 'Approved' ? `<button onclick="App.createPOFromPR('${pr.id}')" class="p-1.5 text-primary hover:text-primaryHover transition-colors rounded hover:bg-primary/10" title="Generate PO"><i data-lucide="shopping-cart" class="w-4 h-4"></i></button>` : ''}
                            <button onclick="App.duplicatePR('${pr.id}')" class="p-1.5 text-textMuted hover:text-secondary transition-colors rounded hover:bg-secondary/10" title="Duplicate"><i data-lucide="copy" class="w-4 h-4"></i></button>
                        </div>
                    </td>
                </tr>
            `).join('');
        }
        lucide.createIcons();
    },

    deletePR(id) {
        UI.showConfirmModal(
            'Delete Purchase Request',
            'Are you sure you want to delete this purchase request? This action cannot be undone.',
            'Delete',
            () => {
                if (PRService.deletePR(id)) {
                    UI.showToast('Purchase request deleted successfully', 'success');
                    if (this.state.currentRoute === 'pr-detail') {
                        this.navigate('pr-list');
                    } else {
                        this.renderPRList();
                    }
                }
            },
            true
        );
    },

    duplicatePR(id) {
        const pr = PRService.getPR(id);
        if (pr) {
            const prCopy = { ...pr, id: undefined, prNumber: undefined, status: 'Draft' };
            const newPR = PRService.createPR(prCopy, 'Draft');
            UI.showToast('Purchase request duplicated as Draft', 'success');
            this.navigate('pr-edit', newPR.id);
        }
    },

    renderPRForm(id = null) {
        const container = document.getElementById('view-pr-form');
        let pr = {
            prNumber: 'Auto Generated',
            date: new Date().toISOString().split('T')[0],
            requester: 'Apt. Budi Santoso, S.Farm',
            sipaNumber: '19880512/SIPA_32.73/2021/2044',
            supplier: '',
            category: 'Obat Reguler',
            priority: 'Normal',
            notes: '',
            items: []
        };
        
        this.state.prItems = [];
        
        if (id) {
            const existing = PRService.getPR(id);
            if (existing) {
                pr = { ...existing };
                this.state.prItems = [...existing.items];
            } else {
                this.navigate('pr-list');
                return;
            }
        }
        
        const suppliersList = SupplierService.getAllSuppliers().map(s => s.name);
        const suppOptions = suppliersList.length > 0
            ? suppliersList.map(s => `<option value="${s}" ${s === pr.supplier ? 'selected' : ''}>${s}</option>`).join('')
            : '<option value="">-- Belum Ada Supplier (Tambah di Master Supplier) --</option>';
        const catOptions = DemoData.categories.map(c => `<option value="${c}" ${c === pr.category ? 'selected' : ''}>${c}</option>`).join('');

        container.innerHTML = `
            <div class="mb-4">
                <nav class="flex text-sm text-textMuted mb-2">
                    <ol class="flex items-center space-x-2">
                        <li><a href="#" onclick="App.navigate('dashboard')" class="hover:text-primary">Dashboard</a></li>
                        <li><span class="mx-2">/</span></li>
                        <li><a href="#" onclick="App.navigate('pr-list')" class="hover:text-primary">Purchase Requests</a></li>
                        <li><span class="mx-2">/</span></li>
                        <li class="font-medium text-textMain">${id ? 'Edit PR' : 'Create PR'}</li>
                    </ol>
                </nav>
            </div>
            
            <form id="pr-form" class="space-y-6" onsubmit="event.preventDefault();">
                <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                    <div class="p-4 border-b border-borderLight bg-slate-50">
                        <h3 class="font-semibold text-lg">PR Information</h3>
                    </div>
                    <div class="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <div>
                            <label class="block text-sm font-medium text-textMain mb-1">PR Number</label>
                            <input type="text" value="${pr.prNumber}" disabled class="w-full px-3 py-2 border border-borderLight rounded-md bg-slate-100 text-textMuted text-sm">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-textMain mb-1">Date</label>
                            <input type="date" id="form-date" value="${pr.date}" class="w-full px-3 py-2 border border-borderLight rounded-md focus:ring-1 focus:ring-primary focus:border-primary text-sm" required>
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-textMain mb-1">Requester Name <span class="text-danger">*</span></label>
                            <input type="text" id="form-requester" value="${pr.requester}" placeholder="e.g. Budi Santoso" class="w-full px-3 py-2 border border-borderLight rounded-md focus:ring-1 focus:ring-primary focus:border-primary text-sm" required>
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-textMain mb-1">SIPA Number <span class="text-danger">*</span></label>
                            <input type="text" id="form-sipa" value="${pr.sipaNumber}" placeholder="e.g. 198203..." class="w-full px-3 py-2 border border-borderLight rounded-md focus:ring-1 focus:ring-primary focus:border-primary text-sm" required>
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-textMain mb-1">Target PBF / Supplier <span class="text-danger">*</span></label>
                            <select id="form-supplier" class="w-full px-3 py-2 border border-borderLight rounded-md focus:ring-1 focus:ring-primary focus:border-primary text-sm bg-white" required>
                                <option value="" disabled ${!pr.supplier ? 'selected' : ''}>Select Supplier</option>
                                ${suppOptions}
                            </select>
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-textMain mb-1">Order Category <span class="text-danger">*</span></label>
                            <select id="form-category" class="w-full px-3 py-2 border border-borderLight rounded-md focus:ring-1 focus:ring-primary focus:border-primary text-sm bg-white" required>
                                <option value="" disabled ${!pr.category ? 'selected' : ''}>Select Category</option>
                                ${catOptions}
                            </select>
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-textMain mb-1">Priority</label>
                            <div class="flex gap-4 mt-2">
                                <label class="inline-flex items-center">
                                    <input type="radio" name="priority" value="Normal" class="text-primary focus:ring-primary" ${pr.priority === 'Normal' ? 'checked' : ''}>
                                    <span class="ml-2 text-sm">Normal</span>
                                </label>
                                <label class="inline-flex items-center">
                                    <input type="radio" name="priority" value="Urgent" class="text-danger focus:ring-danger" ${pr.priority === 'Urgent' ? 'checked' : ''}>
                                    <span class="ml-2 text-sm">Urgent</span>
                                </label>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                    <div class="p-4 border-b border-borderLight bg-slate-50 flex justify-between items-center">
                        <h3 class="font-semibold text-lg">Order Items</h3>
                        <button type="button" onclick="App.addFormItem()" class="px-3 py-1.5 bg-primary/10 text-primary hover:bg-primary/20 rounded-md text-sm font-medium flex items-center transition-colors">
                            <i data-lucide="plus" class="w-4 h-4 mr-1"></i> Add Item
                        </button>
                    </div>
                    <div class="overflow-x-auto">
                        <table class="w-full text-left text-sm whitespace-nowrap min-w-[950px]">
                            <thead class="text-textMuted bg-slate-50 uppercase text-xs border-b border-borderLight">
                                <tr>
                                    <th class="px-4 py-3 w-12 text-center">No</th>
                                    <th class="px-4 py-3 w-40">SKU / Code</th>
                                    <th class="px-4 py-3 w-56">Item Name</th>
                                    <th class="px-4 py-3 w-28 text-center">Stock (Min)</th>
                                    <th class="px-4 py-3 w-20">Qty</th>
                                    <th class="px-4 py-3 w-24">Unit</th>
                                    <th class="px-4 py-3 w-28 text-right">HNA (Rp)</th>
                                    <th class="px-4 py-3 w-24 text-right">Disc (%)</th>
                                    <th class="px-4 py-3 w-32">No. Batch (Opt)</th>
                                    <th class="px-4 py-3 w-32 text-right">Subtotal</th>
                                    <th class="px-4 py-3 w-16 text-center">Act</th>
                                </tr>
                            </thead>
                            <tbody id="form-items-body" class="divide-y border-borderLight"></tbody>
                        </table>
                        <div id="form-items-empty" class="p-8 text-center text-textMuted text-sm ${this.state.prItems.length > 0 ? 'hide' : ''}">
                            No items added yet. Click "Add Item" to begin.
                        </div>
                    </div>
                </div>
                
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm p-4 h-full">
                        <label class="block text-sm font-medium text-textMain mb-2">Additional Notes</label>
                        <textarea id="form-notes" class="w-full p-3 border border-borderLight rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary h-32 resize-none" placeholder="Add any special instructions or notes here...">${pr.notes}</textarea>
                    </div>
                    
                    <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm p-6 flex flex-col justify-center">
                        <div class="space-y-3">
                            <div class="flex justify-between text-sm text-textMuted">
                                <span>Total Items:</span>
                                <span id="summary-items" class="font-medium text-textMain">0</span>
                            </div>
                            <div class="flex justify-between text-sm text-textMuted">
                                <span>Total Quantity:</span>
                                <span id="summary-qty" class="font-medium text-textMain">0</span>
                            </div>
                            <div class="pt-3 border-t border-borderLight mt-3 flex justify-between items-center">
                                <span class="font-bold text-lg text-textMain">Grand Total:</span>
                                <span id="summary-total" class="font-bold text-2xl text-primary">Rp 0</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="fixed bottom-0 left-0 right-0 lg:left-64 p-4 bg-white border-t border-borderLight flex justify-end gap-3 z-20 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                    <button type="button" onclick="App.navigate('pr-list')" class="px-6 py-2 bg-slate-100 text-textMain rounded-md hover:bg-slate-200 text-sm font-medium transition-colors">
                        Cancel
                    </button>
                    ${(this.hasPermission('PR_CREATE') || this.state.currentUser?.role === 'Apoteker Penanggung Jawab (APJ)' || this.state.currentUser?.role === 'Super Admin') ? `
                    <button type="button" onclick="App.savePR(false)" class="px-6 py-2 bg-white border border-primary text-primary rounded-md hover:bg-slate-50 text-sm font-medium transition-colors">
                        Save Draft
                    </button>
                    <button type="button" onclick="App.savePR(true)" class="px-6 py-2 bg-primary text-white rounded-md hover:bg-primaryHover text-sm font-medium transition-colors">
                        Submit PR
                    </button>
                    ` : `
                    <button type="button" disabled class="px-6 py-2 bg-white border border-primary text-primary rounded-md opacity-50 cursor-not-allowed text-sm font-medium" title="Akses Ditolak">
                        Save Draft
                    </button>
                    <button type="button" disabled class="px-6 py-2 bg-primary text-white rounded-md opacity-50 cursor-not-allowed text-sm font-medium" title="Akses Ditolak">
                        Submit PR
                    </button>
                    `}
                </div>
            </form>
        `;
        
        lucide.createIcons();
        this.renderFormItems();
    },

    addFormItem() {
        const newItem = {
            id: Utils.generateId(),
            sku: '',
            name: '',
            stock: 0,
            minStock: 0,
            qty: 1,
            unit: 'Box',
            hna: 0,
            discountPct: 0,
            batch: '',
            subtotal: 0
        };
        this.state.prItems.push(newItem);
        this.renderFormItems();
    },

    removeFormItem(id) {
        UI.showConfirmModal('Remove Item', 'Are you sure you want to remove this item?', 'Remove', () => {
            this.state.prItems = this.state.prItems.filter(item => item.id !== id);
            this.renderFormItems();
        }, true);
    },

    handleSkuChange(id, value) {
        const itemIndex = this.state.prItems.findIndex(i => i.id === id);
        if (itemIndex > -1) {
            const product = InventoryService.getProduct(value);
            if (product) {
                this.state.prItems[itemIndex] = {
                    ...this.state.prItems[itemIndex],
                    sku: product.sku,
                    name: product.name,
                    stock: product.stock,
                    minStock: product.minStock,
                    unit: product.unit,
                    hna: product.hna,
                    batch: product.batch || ''
                };
            } else {
                this.state.prItems[itemIndex].sku = value;
            }
            this.calculateItemTotal(id);
            this.renderFormItems();
        }
    },

    updateItem(id, field, value) {
        const item = this.state.prItems.find(i => i.id === id);
        if (item) {
            if (field === 'qty' || field === 'hna' || field === 'discountPct') {
                const parsed = parseFloat(String(value).replace(',', '.')) || 0;
                item[field] = parsed;
                this.calculateItemTotal(id);
            } else {
                item[field] = value;
            }
        }
    },

    calculateItemTotal(id) {
        const item = this.state.prItems.find(i => i.id === id);
        if (item) {
            const gross = (item.qty || 0) * (item.hna || 0);
            const discPct = item.discountPct || 0;
            const discountAmt = (gross * discPct) / 100;
            item.subtotal = gross - discountAmt;
            this.updateSummary();
        }
    },

    updateSummary() {
        const totalItems = this.state.prItems.length;
        const totalQty = this.state.prItems.reduce((sum, item) => sum + (item.qty || 0), 0);
        const grandTotal = this.state.prItems.reduce((sum, item) => sum + (item.subtotal || 0), 0);

        const elItems = document.getElementById('summary-items');
        const elQty = document.getElementById('summary-qty');
        const elTotal = document.getElementById('summary-total');

        if(elItems) elItems.textContent = totalItems;
        if(elQty) elQty.textContent = totalQty;
        if(elTotal) elTotal.textContent = Utils.formatCurrency(grandTotal);
    },

    renderFormItems() {
        const tbody = document.getElementById('form-items-body');
        const empty = document.getElementById('form-items-empty');
        if(!tbody) return;

        if (this.state.prItems.length === 0) {
            empty.classList.remove('hide');
            tbody.innerHTML = '';
        } else {
            empty.classList.add('hide');
            
            const unitOptions = DemoData.units.map(u => `<option value="${u}">${u}</option>`).join('');
            const allProducts = InventoryService.getAllProducts();
            const skuDatalist = `<datalist id="skus">${allProducts.map(p => `<option value="${p.sku}">${p.name}</option>`).join('')}</datalist>`;
            
            tbody.innerHTML = skuDatalist + this.state.prItems.map((item, index) => {
                let stockIndicator = '';
                if (item.stock !== undefined && item.minStock !== undefined) {
                    if (item.stock < item.minStock) {
                        stockIndicator = `<span class="text-[10px] text-warning block leading-tight mt-0.5"><i data-lucide="alert-triangle" class="w-3 h-3 inline"></i> Low</span>`;
                    }
                    if (item.qty > item.stock) {
                        stockIndicator = `<span class="text-[10px] text-primary block leading-tight mt-0.5"><i data-lucide="info" class="w-3 h-3 inline"></i> Replenish</span>`;
                    }
                }

                return `
                <tr>
                    <td class="px-4 py-2 text-center text-textMuted">${index + 1}</td>
                    <td class="px-4 py-2">
                        <input type="text" list="skus" value="${item.sku}" onchange="App.handleSkuChange('${item.id}', this.value)" placeholder="Search SKU..." class="w-full px-2 py-1.5 border border-borderLight rounded text-sm focus:ring-1 focus:ring-primary focus:border-primary">
                    </td>
                    <td class="px-4 py-2">
                        <input type="text" value="${item.name}" onchange="App.updateItem('${item.id}', 'name', this.value)" placeholder="Item Name" class="w-full px-2 py-1.5 border border-borderLight rounded text-sm focus:ring-1 focus:ring-primary focus:border-primary">
                    </td>
                    <td class="px-4 py-2 text-center">
                        <div class="text-sm">${item.stock !== undefined ? `${item.stock} (${item.minStock})` : '-'}</div>
                        ${stockIndicator}
                    </td>
                    <td class="px-4 py-2">
                        <input type="number" min="1" value="${item.qty}" onchange="App.updateItem('${item.id}', 'qty', this.value); App.renderFormItems();" class="w-full px-2 py-1.5 border border-borderLight rounded text-sm focus:ring-1 focus:ring-primary focus:border-primary text-right">
                    </td>
                    <td class="px-4 py-2">
                        <select onchange="App.updateItem('${item.id}', 'unit', this.value)" class="w-full px-2 py-1.5 border border-borderLight rounded text-sm focus:ring-1 focus:ring-primary focus:border-primary bg-white">
                            ${unitOptions.replace(`value="${item.unit}"`, `value="${item.unit}" selected`)}
                        </select>
                    </td>
                    <td class="px-4 py-2">
                        <input type="number" min="0" value="${item.hna}" onchange="App.updateItem('${item.id}', 'hna', this.value); App.renderFormItems();" class="w-full px-2 py-1.5 border border-borderLight rounded text-sm focus:ring-1 focus:ring-primary focus:border-primary text-right">
                    </td>
                    <td class="px-4 py-2">
                        <input type="number" step="any" min="0" max="100" value="${item.discountPct || 0}" onchange="App.updateItem('${item.id}', 'discountPct', this.value); App.renderFormItems();" class="w-full px-2 py-1.5 border border-borderLight rounded text-sm focus:ring-1 focus:ring-primary focus:border-primary text-right font-medium" placeholder="0">
                    </td>
                    <td class="px-4 py-2">
                        <input type="text" value="${item.batch || ''}" onchange="App.updateItem('${item.id}', 'batch', this.value)" placeholder="Opsional" class="w-full px-2 py-1.5 border border-borderLight rounded text-sm focus:ring-1 focus:ring-primary focus:border-primary font-mono text-xs">
                    </td>
                    <td class="px-4 py-2 text-right font-medium text-textMain">
                        ${Utils.formatCurrency(item.subtotal)}
                    </td>
                    <td class="px-4 py-2 text-center">
                        <button type="button" onclick="App.removeFormItem('${item.id}')" class="p-1.5 text-textMuted hover:text-danger rounded hover:bg-danger/10 transition-colors">
                            <i data-lucide="trash-2" class="w-4 h-4"></i>
                        </button>
                    </td>
                </tr>
            `}).join('');
            lucide.createIcons();
        }
        this.updateSummary();
    },

    savePR(isSubmit) {
        const allowed = ['Apoteker Penanggung Jawab (APJ)', 'Apoteker Pendamping', 'Staff Procurement', 'Super Admin'];
        if (!this.state.currentUser || !allowed.includes(this.state.currentUser.role)) {
            UI.showToast("Akses Ditolak: Anda tidak memiliki wewenang untuk membuat/menyimpan PR!", "error");
            return;
        }
        const form = document.getElementById('pr-form');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        if (this.state.prItems.length === 0) {
            UI.showToast("Please add at least one item", "error");
            return;
        }

        const invalidItem = this.state.prItems.find(i => !i.name || i.qty <= 0 || i.hna < 0);
        if (invalidItem) {
            UI.showToast("Please ensure all items have valid names, quantities (>0), and valid HNA", "error");
            return;
        }

        const data = {
            date: document.getElementById('form-date').value,
            requester: document.getElementById('form-requester').value,
            sipaNumber: document.getElementById('form-sipa').value,
            supplier: document.getElementById('form-supplier').value,
            category: document.getElementById('form-category').value,
            priority: document.querySelector('input[name="priority"]:checked').value,
            notes: document.getElementById('form-notes').value,
            items: this.state.prItems,
            totalItems: this.state.prItems.length,
            totalQuantity: this.state.prItems.reduce((s, i) => s + (i.qty || 0), 0),
            grandTotal: this.state.prItems.reduce((s, i) => s + (i.subtotal || 0), 0)
        };

        const processSave = () => {
            const status = isSubmit ? 'Pending Approval' : 'Draft';
            if (this.state.currentPRId) {
                PRService.updatePR(this.state.currentPRId, data, status);
            } else {
                PRService.createPR(data, status);
            }
            
            UI.showToast(isSubmit ? "Purchase Request submitted" : "Draft saved", "success");
            this.navigate('pr-list');
        };

        if (isSubmit) {
            UI.showConfirmModal(
                'Submit Purchase Request?',
                'After submission, the request will enter the approval process and cannot be edited directly.',
                'Submit PR',
                processSave
            );
        } else {
            processSave();
        }
    },

    renderPRDetail(id) {
        const pr = PRService.getPR(id);
        if (!pr) {
            this.navigate('pr-list');
            return;
        }

        const container = document.getElementById('view-pr-detail');
        
        let actionsHtml = '';
        const canApprove = this.hasPermission('PR_APPROVE') || this.state.currentUser?.role === 'Apoteker Penanggung Jawab (APJ)' || this.state.currentUser?.role === 'Super Admin';
        const canCreate = this.hasPermission('PR_CREATE') || this.state.currentUser?.role === 'Apoteker Penanggung Jawab (APJ)' || this.state.currentUser?.role === 'Super Admin';

        if (pr.status === 'Draft' || pr.status === 'Rejected') {
            actionsHtml = `
                <button onclick="App.navigate('pr-edit', '${pr.id}')" class="px-3 py-1.5 bg-white border border-borderLight text-textMain rounded-md hover:bg-slate-50 text-sm font-medium flex items-center shadow-sm ${!canCreate ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}" ${!canCreate ? 'disabled' : ''}>
                    <i data-lucide="edit" class="w-4 h-4 mr-2"></i> Edit
                </button>
                <button onclick="App.submitFromDetail('${pr.id}')" class="px-3 py-1.5 bg-primary text-white rounded-md hover:bg-primaryHover text-sm font-medium flex items-center shadow-sm ${!canCreate ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}" ${!canCreate ? 'disabled' : ''}>
                    <i data-lucide="send" class="w-4 h-4 mr-2"></i> Submit
                </button>
            `;
        } else if (pr.status === 'Pending Approval') {
            actionsHtml = `
                <button onclick="App.rejectPR('${pr.id}')" class="px-3 py-1.5 bg-white border border-danger text-danger rounded-md hover:bg-red-50 text-sm font-medium flex items-center shadow-sm ${!canApprove ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}" ${!canApprove ? 'disabled title="Akses Ditolak: Khusus APJ"' : ''}>
                    <i data-lucide="x" class="w-4 h-4 mr-2"></i> Reject
                </button>
                <button onclick="App.approvePR('${pr.id}')" class="px-3 py-1.5 bg-success text-white rounded-md hover:bg-green-700 text-sm font-medium flex items-center shadow-sm ${!canApprove ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}" ${!canApprove ? 'disabled title="Akses Ditolak: Khusus APJ"' : ''}>
                    <i data-lucide="check" class="w-4 h-4 mr-2"></i> Approve
                </button>
            `;
        } else if (pr.status === 'Approved') {
            actionsHtml = `
                <button onclick="App.createPOFromPR('${pr.id}')" class="px-3 py-1.5 bg-primary text-white rounded-md hover:bg-primaryHover text-sm font-medium flex items-center shadow-sm ${!canCreate ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}" ${!canCreate ? 'disabled title="Akses Ditolak"' : ''}>
                    <i data-lucide="shopping-cart" class="w-4 h-4 mr-2"></i> Generate Purchase Order
                </button>
            `;
        } else if (pr.status === 'Ordered') {
            actionsHtml = `
                <span class="px-3 py-1.5 bg-primary/10 text-primary rounded-md text-xs font-semibold flex items-center">
                    <i data-lucide="check-check" class="w-4 h-4 mr-1.5"></i> PO Generated
                </span>
            `;
        }

        const rejectionHtml = pr.rejectionReason ? `
            <div class="bg-red-50 border border-red-200 text-red-800 p-4 rounded-lg mb-6 flex items-start">
                <i data-lucide="alert-circle" class="w-5 h-5 mr-3 mt-0.5 flex-shrink-0 text-red-500"></i>
                <div>
                    <h4 class="text-sm font-bold mb-1">Rejection Reason:</h4>
                    <p class="text-sm">${Utils.sanitize(pr.rejectionReason)}</p>
                </div>
            </div>
        ` : '';

        container.innerHTML = `
            <div class="mb-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <nav class="flex text-sm text-textMuted">
                    <ol class="flex items-center space-x-2">
                        <li><a href="#" onclick="App.navigate('dashboard')" class="hover:text-primary">Dashboard</a></li>
                        <li><span class="mx-2">/</span></li>
                        <li><a href="#" onclick="App.navigate('pr-list')" class="hover:text-primary">Purchase Requests</a></li>
                        <li><span class="mx-2">/</span></li>
                        <li class="font-medium text-textMain">${pr.prNumber}</li>
                    </ol>
                </nav>
                <div class="flex gap-2">
                    ${actionsHtml}
                    <button onclick="App.duplicatePR('${pr.id}')" class="px-3 py-1.5 bg-white border border-borderLight text-textMain rounded-md hover:bg-slate-50 text-sm font-medium flex items-center shadow-sm" title="Duplicate">
                        <i data-lucide="copy" class="w-4 h-4"></i>
                    </button>
                </div>
            </div>
            
            ${rejectionHtml}

            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div class="lg:col-span-2 space-y-6">
                    <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                        <div class="p-4 border-b border-borderLight bg-slate-50 flex justify-between items-center">
                            <h3 class="font-semibold text-lg flex items-center"><i data-lucide="file-text" class="w-5 h-5 mr-2 text-primary"></i> Document Detail</h3>
                            <span class="px-3 py-1 rounded-full text-xs font-medium ${Utils.getStatusColor(pr.status)}">${pr.status}</span>
                        </div>
                        <div class="p-6 grid grid-cols-2 md:grid-cols-3 gap-y-6 gap-x-4">
                            <div>
                                <p class="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">PR Number</p>
                                <p class="font-medium">${pr.prNumber}</p>
                            </div>
                            <div>
                                <p class="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">Date</p>
                                <p class="font-medium">${Utils.formatDate(pr.date)}</p>
                            </div>
                            <div>
                                <p class="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">Priority</p>
                                <p class="font-medium ${pr.priority === 'Urgent' ? 'text-danger' : ''}">${pr.priority}</p>
                            </div>
                            <div>
                                <p class="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">Requester</p>
                                <p class="font-medium">${pr.requester}</p>
                            </div>
                            <div>
                                <p class="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">SIPA Number</p>
                                <p class="font-medium">${pr.sipaNumber}</p>
                            </div>
                            <div>
                                <p class="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">Category</p>
                                <p class="font-medium">${pr.category}</p>
                            </div>
                            <div class="col-span-2 md:col-span-3 pt-4 border-t border-borderLight">
                                <p class="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">Target Supplier / PBF</p>
                                <p class="font-bold text-lg">${pr.supplier}</p>
                            </div>
                        </div>
                    </div>

                    <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                        <div class="p-4 border-b border-borderLight bg-slate-50">
                            <h3 class="font-semibold text-lg flex items-center"><i data-lucide="package" class="w-5 h-5 mr-2 text-primary"></i> Order Items</h3>
                        </div>
                        <div class="overflow-x-auto">
                            <table class="w-full text-left text-sm whitespace-nowrap">
                                <thead class="text-textMuted bg-slate-50 uppercase text-xs border-b border-borderLight">
                                    <tr>
                                        <th class="px-4 py-3 text-center">No</th>
                                        <th class="px-4 py-3">Code / SKU</th>
                                        <th class="px-4 py-3">Item Name</th>
                                        <th class="px-4 py-3 text-right">Qty</th>
                                        <th class="px-4 py-3">Unit</th>
                                        <th class="px-4 py-3 text-right">Price (Rp)</th>
                                        <th class="px-4 py-3 text-right">Disc (%)</th>
                                        <th class="px-4 py-3">Batch No</th>
                                        <th class="px-4 py-3 text-right">Subtotal</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y border-borderLight">
                                    ${pr.items.map((item, idx) => `
                                        <tr>
                                            <td class="px-4 py-3 text-center text-textMuted">${idx + 1}</td>
                                            <td class="px-4 py-3 font-medium">${item.sku || '-'}</td>
                                            <td class="px-4 py-3">${item.name}</td>
                                            <td class="px-4 py-3 text-right font-medium">${item.qty}</td>
                                            <td class="px-4 py-3 text-textMuted">${item.unit}</td>
                                            <td class="px-4 py-3 text-right">${Utils.formatCurrency(item.hna)}</td>
                                            <td class="px-4 py-3 text-right text-textMuted">${item.discountPct ? item.discountPct + '%' : '-'}</td>
                                            <td class="px-4 py-3 font-mono text-xs text-textMuted">${item.batch || '-'}</td>
                                            <td class="px-4 py-3 text-right font-medium">${Utils.formatCurrency(item.subtotal)}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    
                    ${pr.notes ? `
                    <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden p-6">
                        <h3 class="font-semibold text-sm mb-2 text-textMuted uppercase tracking-wider">Additional Notes</h3>
                        <p class="text-sm whitespace-pre-wrap">${Utils.sanitize(pr.notes)}</p>
                    </div>
                    ` : ''}
                </div>

                <div class="space-y-6">
                    <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm p-6">
                        <h3 class="font-semibold text-lg flex items-center mb-4"><i data-lucide="calculator" class="w-5 h-5 mr-2 text-primary"></i> Summary</h3>
                        <div class="space-y-3">
                            <div class="flex justify-between text-sm">
                                <span class="text-textMuted">Total Items:</span>
                                <span class="font-medium">${pr.totalItems}</span>
                            </div>
                            <div class="flex justify-between text-sm">
                                <span class="text-textMuted">Total Quantity:</span>
                                <span class="font-medium">${pr.totalQuantity}</span>
                            </div>
                            <div class="pt-3 border-t border-borderLight mt-3">
                                <div class="text-xs text-textMuted mb-1 uppercase tracking-wider font-semibold">Grand Total</div>
                                <div class="font-bold text-2xl text-primary">${Utils.formatCurrency(pr.grandTotal)}</div>
                            </div>
                        </div>
                    </div>

                    <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm p-6">
                        <h3 class="font-semibold text-lg flex items-center mb-6"><i data-lucide="activity" class="w-5 h-5 mr-2 text-primary"></i> Timeline & Audit Log</h3>
                        <div class="relative border-l-2 border-slate-200 ml-3 space-y-6">
                            <div class="relative pl-6">
                                <div class="absolute -left-[7px] top-1 w-3 h-3 bg-white border-2 border-primary rounded-full"></div>
                                <p class="text-sm font-semibold text-textMain">Dibuat (Created)</p>
                                <p class="text-xs text-textMuted">${Utils.formatDateTime(pr.createdAt)}</p>
                                <p class="text-xs text-textMuted mt-0.5">Oleh: <span class="font-medium text-textMain">${pr.requester}</span></p>
                            </div>
                            
                            ${pr.status === 'Draft' ? `
                                <div class="relative pl-6">
                                    <div class="absolute -left-[7px] top-1 w-3 h-3 bg-white border-2 border-slate-300 rounded-full"></div>
                                    <p class="text-sm font-medium">Status: Draft</p>
                                    <p class="text-xs text-textMuted">${Utils.formatDateTime(pr.updatedAt)}</p>
                                </div>
                            ` : ''}

                            ${pr.status !== 'Draft' ? `
                                <div class="relative pl-6">
                                    <div class="absolute -left-[7px] top-1 w-3 h-3 bg-white border-2 ${pr.status === 'Pending Approval' ? 'border-amber-500' : 'border-primary'} rounded-full"></div>
                                    <p class="text-sm font-semibold ${pr.status === 'Pending Approval' ? 'text-amber-700' : 'text-textMain'}">Diajukan (Submitted)</p>
                                    <p class="text-xs text-textMuted">Menunggu persetujuan APJ</p>
                                </div>
                            ` : ''}
                            
                            ${pr.status === 'Approved' || pr.status === 'Ordered' ? `
                                <div class="relative pl-6">
                                    <div class="absolute -left-[7px] top-1 w-3 h-3 bg-white border-2 border-success rounded-full"></div>
                                    <p class="text-sm font-bold text-success">Disetujui (Approved)</p>
                                    <p class="text-xs text-textMuted">${pr.approvedAt ? Utils.formatDateTime(pr.approvedAt) : Utils.formatDateTime(pr.updatedAt)}</p>
                                    <p class="text-xs text-success font-semibold mt-0.5">Oleh: ${pr.approvedBy || 'Apoteker Penanggung Jawab (APJ)'}</p>
                                </div>
                            ` : ''}

                            ${pr.status === 'Ordered' ? `
                                <div class="relative pl-6">
                                    <div class="absolute -left-[7px] top-1 w-3 h-3 bg-white border-2 border-primary rounded-full"></div>
                                    <p class="text-sm font-bold text-primary">PO Generated</p>
                                    <p class="text-xs text-textMuted">Pesanan diteruskan ke PBF</p>
                                </div>
                            ` : ''}

                            ${pr.status === 'Rejected' ? `
                                <div class="relative pl-6">
                                    <div class="absolute -left-[7px] top-1 w-3 h-3 bg-white border-2 border-danger rounded-full"></div>
                                    <p class="text-sm font-bold text-danger">Ditolak (Rejected)</p>
                                    <p class="text-xs text-textMuted">${pr.rejectedAt ? Utils.formatDateTime(pr.rejectedAt) : Utils.formatDateTime(pr.updatedAt)}</p>
                                    <p class="text-xs text-danger font-semibold mt-0.5">Oleh: ${pr.rejectedBy || 'Apoteker Penanggung Jawab (APJ)'}</p>
                                    ${pr.rejectionReason ? `<div class="mt-2 p-2.5 bg-red-50 border border-red-200 rounded-md text-xs text-red-800 font-medium">Alasan Ditolak: "${Utils.sanitize(pr.rejectionReason)}"</div>` : ''}
                                </div>
                            ` : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;
        lucide.createIcons();
    },

    submitFromDetail(id) {
        UI.showConfirmModal(
            'Submit Purchase Request?',
            'After submission, the request will enter the approval process.',
            'Submit PR',
            () => {
                if (PRService.submitPR(id, this.state.currentUser)) {
                    UI.showToast("Purchase Request submitted", "success");
                    this.renderPRDetail(id);
                }
            }
        );
    },

    approvePR(id) {
        if (!this.state.currentUser || (this.state.currentUser.role !== 'Apoteker Penanggung Jawab (APJ)' && this.state.currentUser.role !== 'Super Admin')) {
            UI.showToast("Akses Ditolak: Hanya Apoteker Penanggung Jawab (APJ) yang dapat menyetujui PR!", "error");
            return;
        }
        UI.showConfirmModal(
            'Approve Purchase Request?',
            'Apakah Anda yakin ingin menyetujui (Approve) Surat Pesanan / PR ini?',
            'Approve',
            () => {
                if (PRService.approvePR(id, this.state.currentUser)) {
                    UI.showToast("Purchase Request approved", "success");
                    this.renderPRDetail(id);
                }
            }
        );
    },

    rejectPR(id) {
        if (!this.state.currentUser || (this.state.currentUser.role !== 'Apoteker Penanggung Jawab (APJ)' && this.state.currentUser.role !== 'Super Admin')) {
            UI.showToast("Akses Ditolak: Hanya Apoteker Penanggung Jawab (APJ) yang dapat menolak PR!", "error");
            return;
        }
        UI.showRejectModal((reason) => {
            if (PRService.rejectPR(id, reason, this.state.currentUser)) {
                UI.showToast("Purchase Request rejected", "error");
                this.renderPRDetail(id);
            }
        });
    },

    // ============================================================
    // PURCHASE ORDERS (PO)
    // ============================================================
    createPOFromPR(prId) {
        const newPO = POService.createPOFromPR(prId);
        if (newPO) {
            UI.showToast(`Purchase Order ${newPO.poNumber} created from PR`, 'success');
            this.navigate('po-edit', newPO.id);
        }
    },

    applyPOFilters() {
        const searchEl = document.getElementById('po-filter-search');
        const statusEl = document.getElementById('po-filter-status');
        const catEl = document.getElementById('po-filter-category');
        if (searchEl) this.state.poFilters.search = searchEl.value.toLowerCase();
        if (statusEl) this.state.poFilters.status = statusEl.value;
        if (catEl) this.state.poFilters.category = catEl.value;
        this.renderPOList();
    },

    clearPOFilters() {
        const searchEl = document.getElementById('po-filter-search');
        const statusEl = document.getElementById('po-filter-status');
        const catEl = document.getElementById('po-filter-category');
        if (searchEl) searchEl.value = '';
        if (statusEl) statusEl.value = '';
        if (catEl) catEl.value = '';
        this.state.poFilters = { search: '', status: '', category: '' };
        this.renderPOList();
    },

    renderPOList() {
        const container = document.getElementById('view-po-list');
        let pos = POService.getAllPOs();

        const f = this.state.poFilters;
        if (f.search) {
            pos = pos.filter(p => p.poNumber.toLowerCase().includes(f.search) || p.supplier.toLowerCase().includes(f.search) || (p.prNumber || '').toLowerCase().includes(f.search));
        }
        if (f.status) pos = pos.filter(p => p.status === f.status);
        if (f.category) pos = pos.filter(p => p.category === f.category);

        pos.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        container.innerHTML = `
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 class="text-2xl font-bold">Purchase Orders (PO)</h2>
                    <p class="text-textMuted text-sm mt-1">Manage purchase orders issued to suppliers / PBF.</p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <button onclick="ExportService.exportPOsToExcel()" class="px-4 py-2 bg-white border border-borderLight text-textMain rounded-md hover:bg-slate-50 flex items-center gap-2 text-sm font-medium shadow-sm transition-colors">
                        <i data-lucide="download" class="w-4 h-4"></i> Export
                    </button>
                    <button onclick="App.navigate('po-create')" class="px-4 py-2 bg-primary text-white rounded-md hover:bg-primaryHover flex items-center gap-2 text-sm font-medium shadow-sm transition-colors">
                        <i data-lucide="plus" class="w-4 h-4"></i> Create New PO
                    </button>
                </div>
            </div>

            <div class="bg-bgCard border border-borderLight rounded-xl p-4 shadow-sm">
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                        <label class="block text-xs font-medium text-textMuted mb-1">Search</label>
                        <div class="relative">
                            <i data-lucide="search" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-textMuted"></i>
                            <input type="text" id="po-filter-search" value="${f.search}" placeholder="PO Number, Supplier, PR..." class="w-full pl-9 pr-3 py-2 border border-borderLight rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary" onkeyup="if(event.key==='Enter')App.applyPOFilters()">
                        </div>
                    </div>
                    <div>
                        <label class="block text-xs font-medium text-textMuted mb-1">Status</label>
                        <select id="po-filter-status" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary bg-white">
                            <option value="">All Status</option>
                            <option value="Draft" ${f.status === 'Draft' ? 'selected' : ''}>Draft</option>
                            <option value="Sent" ${f.status === 'Sent' ? 'selected' : ''}>Sent to Supplier</option>
                            <option value="Partially Received" ${f.status === 'Partially Received' ? 'selected' : ''}>Partially Received</option>
                            <option value="Completed" ${f.status === 'Completed' ? 'selected' : ''}>Completed</option>
                            <option value="Cancelled" ${f.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-medium text-textMuted mb-1">Category</label>
                        <select id="po-filter-category" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary bg-white">
                            <option value="">All Categories</option>
                            ${DemoData.categories.map(c => `<option value="${c}" ${f.category === c ? 'selected' : ''}>${c}</option>`).join('')}
                        </select>
                    </div>
                    <div class="flex items-end gap-2">
                        <button onclick="App.applyPOFilters()" class="flex-1 px-4 py-2 bg-slate-100 border border-borderLight text-textMain rounded-md hover:bg-slate-200 text-sm font-medium transition-colors">Filter</button>
                        <button onclick="App.clearPOFilters()" class="px-3 py-2 text-textMuted hover:text-textMain text-sm transition-colors" title="Clear Filters"><i data-lucide="x" class="w-4 h-4"></i></button>
                    </div>
                </div>
            </div>

            <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                <div class="overflow-x-auto table-container">
                    <table class="w-full text-left text-sm whitespace-nowrap">
                        <thead class="text-textMuted bg-slate-50 uppercase text-xs">
                            <tr>
                                <th class="px-6 py-4 font-medium">PO Number</th>
                                <th class="px-6 py-4 font-medium">Date</th>
                                <th class="px-6 py-4 font-medium">PR Ref</th>
                                <th class="px-6 py-4 font-medium">Supplier / PBF</th>
                                <th class="px-6 py-4 font-medium">Category</th>
                                <th class="px-6 py-4 font-medium text-right">Items</th>
                                <th class="px-6 py-4 font-medium text-right">Grand Total (incl. PPN)</th>
                                <th class="px-6 py-4 font-medium text-center">Status</th>
                                <th class="px-6 py-4 font-medium text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y border-borderLight">
                            ${pos.length === 0 ? `
                                <tr><td colspan="9" class="px-6 py-12 text-center text-textMuted">
                                    <div class="inline-flex items-center justify-center w-14 h-14 rounded-full bg-slate-100 text-slate-400 mb-3"><i data-lucide="shopping-cart" class="w-7 h-7"></i></div>
                                    <p class="font-medium text-textMain mb-1">No Purchase Orders found</p>
                                    <p class="text-sm">Try adjusting your filters or create a new PO.</p>
                                </td></tr>
                            ` : pos.map(p => `
                                <tr class="hover:bg-slate-50 transition-colors">
                                    <td class="px-6 py-4 font-medium text-primary"><a href="#" onclick="App.navigate('po-detail', '${p.id}')">${p.poNumber}</a></td>
                                    <td class="px-6 py-4">${Utils.formatDate(p.date)}</td>
                                    <td class="px-6 py-4 text-xs font-mono text-textMuted">${p.prNumber || '-'}</td>
                                    <td class="px-6 py-4">${p.supplier}</td>
                                    <td class="px-6 py-4 text-sm">${p.category}</td>
                                    <td class="px-6 py-4 text-right">${p.items ? p.items.length : 0}</td>
                                    <td class="px-6 py-4 text-right font-medium">${Utils.formatCurrency(p.grandTotal)}</td>
                                    <td class="px-6 py-4 text-center">
                                        <span class="px-2.5 py-1 rounded-full text-xs font-medium inline-block ${Utils.getStatusColor(p.status)}">${p.status}</span>
                                    </td>
                                    <td class="px-6 py-4 text-center">
                                        <div class="flex items-center justify-center gap-1.5">
                                            <button onclick="App.navigate('po-detail', '${p.id}')" class="p-1.5 text-textMuted hover:text-primary transition-colors rounded hover:bg-primary/10" title="View"><i data-lucide="eye" class="w-4 h-4"></i></button>
                                            ${p.status === 'Draft' ? `<button onclick="App.navigate('po-edit', '${p.id}')" class="p-1.5 text-textMuted hover:text-primary transition-colors rounded hover:bg-primary/10" title="Edit"><i data-lucide="edit" class="w-4 h-4"></i></button>` : ''}
                                            ${(p.status === 'Sent' || p.status === 'Partially Received') ? `<button onclick="App.navigate('gr-create', '${p.id}')" class="p-1.5 text-primary hover:text-primaryHover transition-colors rounded hover:bg-primary/10" title="Receive Goods"><i data-lucide="package-plus" class="w-4 h-4"></i></button>` : ''}
                                            ${p.status === 'Draft' ? `<button onclick="App.deletePO('${p.id}')" class="p-1.5 text-textMuted hover:text-danger transition-colors rounded hover:bg-danger/10" title="Delete"><i data-lucide="trash-2" class="w-4 h-4"></i></button>` : ''}
                                        </div>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        lucide.createIcons();
    },

    deletePO(id) {
        UI.showConfirmModal('Delete Purchase Order', 'Are you sure you want to delete this Purchase Order?', 'Delete', () => {
            if (POService.deletePO(id)) {
                UI.showToast('Purchase Order deleted', 'success');
                if (this.state.currentRoute === 'po-detail') this.navigate('po-list');
                else this.renderPOList();
            }
        }, true);
    },

    sendPO(id) {
        UI.showConfirmModal('Issue & Send PO to Supplier?', 'This will mark the PO as "Sent" and make it available for goods receiving.', 'Send PO', () => {
            if (POService.sendPO(id)) {
                UI.showToast('Purchase Order issued to supplier', 'success');
                this.renderPODetail(id);
            }
        });
    },

    cancelPO(id) {
        UI.showConfirmModal('Cancel Purchase Order?', 'Are you sure you want to cancel this PO?', 'Cancel PO', () => {
            if (POService.cancelPO(id)) {
                UI.showToast('Purchase Order cancelled', 'error');
                this.renderPODetail(id);
            }
        }, true);
    },

    duplicatePO(id) {
        const po = POService.getPO(id);
        if (po) {
            const copy = { ...po, id: undefined, poNumber: undefined, prNumber: null, prId: null, status: 'Draft' };
            const newPO = POService.createPO(copy, 'Draft');
            UI.showToast('Purchase Order duplicated as Draft', 'success');
            this.navigate('po-edit', newPO.id);
        }
    },

    renderPOForm(id = null) {
        const container = document.getElementById('view-po-form');
        let po = {
            poNumber: 'Auto Generated',
            prNumber: '',
            date: new Date().toISOString().split('T')[0],
            expectedDate: '',
            supplier: '',
            category: 'Obat Reguler',
            paymentTerms: 'Net 30 Days',
            taxPct: 11,
            notes: '',
            items: []
        };

        this.state.poItems = [];

        if (id) {
            const existing = POService.getPO(id);
            if (existing) {
                po = { ...existing };
                this.state.poItems = (existing.items || []).map(i => ({
                    id: Utils.generateId(),
                    sku: i.sku,
                    name: i.name,
                    qty: i.qty,
                    receivedQty: i.receivedQty || 0,
                    unit: i.unit,
                    hna: i.hna,
                    discountPct: i.discountPct || 0,
                    subtotal: i.subtotal || (i.qty * i.hna)
                }));
            } else {
                this.navigate('po-list');
                return;
            }
        }

        const suppliersList = SupplierService.getAllSuppliers().map(s => s.name);
        const suppOptions = suppliersList.length > 0
            ? suppliersList.map(s => `<option value="${s}" ${s === po.supplier ? 'selected' : ''}>${s}</option>`).join('')
            : '<option value="">-- Belum Ada Supplier (Tambah di Master Supplier) --</option>';
        const catOptions = DemoData.categories.map(c => `<option value="${c}" ${c === po.category ? 'selected' : ''}>${c}</option>`).join('');
        const termsOptions = DemoData.paymentTerms.map(t => `<option value="${t}" ${t === po.paymentTerms ? 'selected' : ''}>${t}</option>`).join('');

        container.innerHTML = `
            <div class="mb-4">
                <nav class="flex text-sm text-textMuted mb-2">
                    <ol class="flex items-center space-x-2">
                        <li><a href="#" onclick="App.navigate('dashboard')" class="hover:text-primary">Dashboard</a></li>
                        <li><span class="mx-2">/</span></li>
                        <li><a href="#" onclick="App.navigate('po-list')" class="hover:text-primary">Purchase Orders</a></li>
                        <li><span class="mx-2">/</span></li>
                        <li class="font-medium text-textMain">${id ? 'Edit PO' : 'Create PO'}</li>
                    </ol>
                </nav>
            </div>

            <form id="po-form" class="space-y-6" onsubmit="event.preventDefault();">
                <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                    <div class="p-4 border-b border-borderLight bg-slate-50">
                        <h3 class="font-semibold text-lg">PO Information</h3>
                    </div>
                    <div class="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <div>
                            <label class="block text-sm font-medium text-textMain mb-1">PO Number</label>
                            <input type="text" value="${po.poNumber}" disabled class="w-full px-3 py-2 border border-borderLight rounded-md bg-slate-100 text-textMuted text-sm">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-textMain mb-1">PR Reference</label>
                            <input type="text" id="po-pr-number" value="${po.prNumber || ''}" placeholder="Optional PR reference" class="w-full px-3 py-2 border border-borderLight rounded-md focus:ring-1 focus:ring-primary focus:border-primary text-sm">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-textMain mb-1">PO Date <span class="text-danger">*</span></label>
                            <input type="date" id="po-date" value="${po.date}" class="w-full px-3 py-2 border border-borderLight rounded-md focus:ring-1 focus:ring-primary focus:border-primary text-sm" required>
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-textMain mb-1">Target Supplier / PBF <span class="text-danger">*</span></label>
                            <select id="po-supplier" class="w-full px-3 py-2 border border-borderLight rounded-md focus:ring-1 focus:ring-primary focus:border-primary text-sm bg-white" required>
                                <option value="" disabled ${!po.supplier ? 'selected' : ''}>Select Supplier</option>
                                ${suppOptions}
                            </select>
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-textMain mb-1">Category <span class="text-danger">*</span></label>
                            <select id="po-category" class="w-full px-3 py-2 border border-borderLight rounded-md focus:ring-1 focus:ring-primary focus:border-primary text-sm bg-white" required>
                                ${catOptions}
                            </select>
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-textMain mb-1">Expected Delivery Date</label>
                            <input type="date" id="po-expected-date" value="${po.expectedDate || ''}" class="w-full px-3 py-2 border border-borderLight rounded-md focus:ring-1 focus:ring-primary focus:border-primary text-sm">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-textMain mb-1">Payment Terms (TOP)</label>
                            <select id="po-payment-terms" onchange="const customBox = document.getElementById('po-custom-terms-container'); if(this.value==='Lainnya') { customBox.classList.remove('hidden'); } else { customBox.classList.add('hidden'); }" class="w-full px-3 py-2 border border-borderLight rounded-md focus:ring-1 focus:ring-primary focus:border-primary text-sm bg-white">
                                ${termsOptions}
                                <option value="Lainnya" ${(!DemoData.paymentTerms.includes(po.paymentTerms) && po.paymentTerms) ? 'selected' : ''}>Lainnya (Input Custom TOP)</option>
                            </select>
                            <div id="po-custom-terms-container" class="${(!DemoData.paymentTerms.includes(po.paymentTerms) && po.paymentTerms) ? '' : 'hidden'} mt-2">
                                <input type="text" id="po-custom-terms" value="${!DemoData.paymentTerms.includes(po.paymentTerms) ? (po.paymentTerms || '') : ''}" placeholder="e.g. TOP 45 Hari / COD / Cash" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm focus:ring-1 focus:ring-primary focus:border-primary">
                            </div>
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-textMain mb-1">PPN (%)</label>
                            <input type="number" id="po-tax-pct" value="${po.taxPct !== undefined ? po.taxPct : 11}" onchange="App.calculatePOTotals()" class="w-full px-3 py-2 border border-borderLight rounded-md focus:ring-1 focus:ring-primary focus:border-primary text-sm">
                        </div>
                    </div>
                </div>

                <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                    <div class="p-4 border-b border-borderLight bg-slate-50 flex justify-between items-center">
                        <h3 class="font-semibold text-lg">Order Items</h3>
                        <button type="button" onclick="App.addPOFormItem()" class="px-3 py-1.5 bg-primary/10 text-primary hover:bg-primary/20 rounded-md text-sm font-medium flex items-center transition-colors">
                            <i data-lucide="plus" class="w-4 h-4 mr-1"></i> Add Item
                        </button>
                    </div>
                    <div class="overflow-x-auto">
                        <table class="w-full text-left text-sm whitespace-nowrap min-w-[800px]">
                            <thead class="text-textMuted bg-slate-50 uppercase text-xs border-b border-borderLight">
                                <tr>
                                    <th class="px-4 py-3 w-12 text-center">No</th>
                                    <th class="px-4 py-3 w-48">SKU / Code</th>
                                    <th class="px-4 py-3 w-64">Item Name</th>
                                    <th class="px-4 py-3 w-24 text-right">Order Qty</th>
                                    <th class="px-4 py-3 w-24">Unit</th>
                                    <th class="px-4 py-3 w-32 text-right">HNA (Rp)</th>
                                    <th class="px-4 py-3 w-24 text-right">Disc (%)</th>
                                    <th class="px-4 py-3 w-36 text-right">Subtotal</th>
                                    <th class="px-4 py-3 w-16 text-center">Act</th>
                                </tr>
                            </thead>
                            <tbody id="po-form-items-body" class="divide-y border-borderLight"></tbody>
                        </table>
                        <div id="po-form-items-empty" class="p-8 text-center text-textMuted text-sm ${this.state.poItems.length > 0 ? 'hide' : ''}">
                            No items added yet. Click "Add Item" to begin.
                        </div>
                    </div>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm p-4 h-full">
                        <label class="block text-sm font-medium text-textMain mb-2">PO Notes / Delivery Instructions</label>
                        <textarea id="po-notes" class="w-full p-3 border border-borderLight rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary h-36 resize-none" placeholder="e.g., Harap cantumkan CoA, kirim sebelum tanggal 25...">${po.notes || ''}</textarea>
                    </div>

                    <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm p-6 flex flex-col justify-center">
                        <div class="space-y-3">
                            <div class="flex justify-between text-sm text-textMuted">
                                <span>Subtotal (Net):</span>
                                <span id="po-summary-subtotal" class="font-medium text-textMain">Rp 0</span>
                            </div>
                            <div class="flex justify-between text-sm text-textMuted">
                                <span>PPN (11%):</span>
                                <span id="po-summary-tax" class="font-medium text-textMain">Rp 0</span>
                            </div>
                            <div class="pt-3 border-t border-borderLight mt-3 flex justify-between items-center">
                                <span class="font-bold text-lg text-textMain">Grand Total:</span>
                                <span id="po-summary-total" class="font-bold text-2xl text-primary">Rp 0</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="fixed bottom-0 left-0 right-0 lg:left-64 p-4 bg-white border-t border-borderLight flex justify-end gap-3 z-20 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                    <button type="button" onclick="App.navigate('po-list')" class="px-6 py-2 bg-slate-100 text-textMain rounded-md hover:bg-slate-200 text-sm font-medium transition-colors">Cancel</button>
                    ${(this.hasPermission('PO_CREATE') || this.state.currentUser?.role === 'Apoteker Penanggung Jawab (APJ)' || this.state.currentUser?.role === 'Super Admin') ? `
                    <button type="button" onclick="App.savePO(false)" class="px-6 py-2 bg-white border border-primary text-primary rounded-md hover:bg-slate-50 text-sm font-medium transition-colors">Save Draft</button>
                    <button type="button" onclick="App.savePO(true)" class="px-6 py-2 bg-primary text-white rounded-md hover:bg-primaryHover text-sm font-medium transition-colors">Issue & Send PO</button>
                    ` : `
                    <button type="button" disabled class="px-6 py-2 bg-white border border-primary text-primary rounded-md opacity-50 cursor-not-allowed text-sm font-medium" title="Akses Ditolak">Save Draft</button>
                    <button type="button" disabled class="px-6 py-2 bg-primary text-white rounded-md opacity-50 cursor-not-allowed text-sm font-medium" title="Akses Ditolak">Issue & Send PO</button>
                    `}
                </div>
            </form>
        `;
        lucide.createIcons();
        this.renderPOFormItems();
    },

    addPOFormItem() {
        this.state.poItems.push({
            id: Utils.generateId(),
            sku: '',
            name: '',
            qty: 1,
            unit: 'Box',
            hna: 0,
            discountPct: 0,
            subtotal: 0
        });
        this.renderPOFormItems();
    },

    removePOFormItem(id) {
        UI.showConfirmModal('Remove Item', 'Remove this item from PO?', 'Remove', () => {
            this.state.poItems = this.state.poItems.filter(i => i.id !== id);
            this.renderPOFormItems();
        }, true);
    },

    handlePOSkuChange(id, value) {
        const item = this.state.poItems.find(i => i.id === id);
        if (item) {
            const product = InventoryService.getProduct(value);
            if (product) {
                item.sku = product.sku;
                item.name = product.name;
                item.unit = product.unit;
                item.hna = product.hna;
            } else {
                item.sku = value;
            }
            this.calculatePOItemSubtotal(item);
            this.renderPOFormItems();
        }
    },

    updatePOItem(id, field, value) {
        const item = this.state.poItems.find(i => i.id === id);
        if (item) {
            if (field === 'qty' || field === 'hna' || field === 'discountPct') {
                const parsed = parseFloat(String(value).replace(',', '.')) || 0;
                item[field] = parsed;
                this.calculatePOItemSubtotal(item);
            } else {
                item[field] = value;
            }
        }
    },

    calculatePOItemSubtotal(item) {
        const gross = item.qty * item.hna;
        const disc = (gross * (item.discountPct || 0)) / 100;
        item.subtotal = gross - disc;
        this.calculatePOTotals();
    },

    calculatePOTotals() {
        const subtotal = this.state.poItems.reduce((sum, item) => sum + (item.subtotal || 0), 0);
        const taxPctEl = document.getElementById('po-tax-pct');
        const taxPct = taxPctEl ? (Number(taxPctEl.value) || 0) : 11;
        const tax = (subtotal * taxPct) / 100;
        const grandTotal = subtotal + tax;

        const subEl = document.getElementById('po-summary-subtotal');
        const taxEl = document.getElementById('po-summary-tax');
        const totEl = document.getElementById('po-summary-total');

        if (subEl) subEl.textContent = Utils.formatCurrency(subtotal);
        if (taxEl) taxEl.textContent = Utils.formatCurrency(tax);
        if (totEl) totEl.textContent = Utils.formatCurrency(grandTotal);
    },

    renderPOFormItems() {
        const tbody = document.getElementById('po-form-items-body');
        const empty = document.getElementById('po-form-items-empty');
        if (!tbody) return;

        if (this.state.poItems.length === 0) {
            if (empty) empty.classList.remove('hide');
            tbody.innerHTML = '';
        } else {
            if (empty) empty.classList.add('hide');
            const unitOptions = DemoData.units.map(u => `<option value="${u}">${u}</option>`).join('');
            const allProducts = InventoryService.getAllProducts();
            const skuDatalist = `<datalist id="po-skus">${allProducts.map(p => `<option value="${p.sku}">${p.name}</option>`).join('')}</datalist>`;

            tbody.innerHTML = skuDatalist + this.state.poItems.map((item, idx) => `
                <tr>
                    <td class="px-4 py-2 text-center text-textMuted">${idx + 1}</td>
                    <td class="px-4 py-2">
                        <input type="text" list="po-skus" value="${item.sku}" onchange="App.handlePOSkuChange('${item.id}', this.value)" placeholder="Search SKU..." class="w-full px-2 py-1.5 border border-borderLight rounded text-sm focus:ring-1 focus:ring-primary focus:border-primary">
                    </td>
                    <td class="px-4 py-2">
                        <input type="text" value="${item.name}" onchange="App.updatePOItem('${item.id}', 'name', this.value)" placeholder="Item Name" class="w-full px-2 py-1.5 border border-borderLight rounded text-sm focus:ring-1 focus:ring-primary focus:border-primary">
                    </td>
                    <td class="px-4 py-2">
                        <input type="number" min="1" value="${item.qty}" onchange="App.updatePOItem('${item.id}', 'qty', this.value); App.renderPOFormItems();" class="w-full px-2 py-1.5 border border-borderLight rounded text-sm focus:ring-1 focus:ring-primary focus:border-primary text-right">
                    </td>
                    <td class="px-4 py-2">
                        <select onchange="App.updatePOItem('${item.id}', 'unit', this.value)" class="w-full px-2 py-1.5 border border-borderLight rounded text-sm focus:ring-1 focus:ring-primary focus:border-primary bg-white">
                            ${unitOptions.replace(`value="${item.unit}"`, `value="${item.unit}" selected`)}
                        </select>
                    </td>
                    <td class="px-4 py-2">
                        <input type="number" min="0" value="${item.hna}" onchange="App.updatePOItem('${item.id}', 'hna', this.value); App.renderPOFormItems();" class="w-full px-2 py-1.5 border border-borderLight rounded text-sm focus:ring-1 focus:ring-primary focus:border-primary text-right">
                    </td>
                    <td class="px-4 py-2">
                        <input type="number" step="any" min="0" max="100" value="${item.discountPct || 0}" onchange="App.updatePOItem('${item.id}', 'discountPct', this.value); App.renderPOFormItems();" class="w-full px-2 py-1.5 border border-borderLight rounded text-sm focus:ring-1 focus:ring-primary focus:border-primary text-right" placeholder="0">
                    </td>
                    <td class="px-4 py-2 text-right font-medium text-textMain">${Utils.formatCurrency(item.subtotal || 0)}</td>
                    <td class="px-4 py-2 text-center">
                        <button type="button" onclick="App.removePOFormItem('${item.id}')" class="p-1.5 text-textMuted hover:text-danger rounded hover:bg-danger/10 transition-colors">
                            <i data-lucide="trash-2" class="w-4 h-4"></i>
                        </button>
                    </td>
                </tr>
            `).join('');
            lucide.createIcons();
        }
        this.calculatePOTotals();
    },

    savePO(isSend) {
        const allowed = ['Apoteker Penanggung Jawab (APJ)', 'Apoteker Pendamping', 'Staff Procurement', 'Super Admin'];
        if (!this.state.currentUser || !allowed.includes(this.state.currentUser.role)) {
            UI.showToast("Akses Ditolak: Anda tidak memiliki wewenang untuk membuat/menyimpan PO!", "error");
            return;
        }
        const form = document.getElementById('po-form');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        if (this.state.poItems.length === 0) {
            UI.showToast('Please add at least one item', 'error');
            return;
        }

        let terms = document.getElementById('po-payment-terms').value;
        if (terms === 'Lainnya') {
            terms = document.getElementById('po-custom-terms').value.trim() || 'Lainnya';
        }

        const data = {
            prNumber: document.getElementById('po-pr-number').value.trim() || null,
            date: document.getElementById('po-date').value,
            expectedDate: document.getElementById('po-expected-date').value,
            supplier: document.getElementById('po-supplier').value,
            category: document.getElementById('po-category').value,
            paymentTerms: terms,
            taxPct: Number(document.getElementById('po-tax-pct').value) || 0,
            notes: document.getElementById('po-notes').value,
            items: this.state.poItems
        };

        const status = isSend ? 'Sent' : 'Draft';
        if (this.state.currentPOId) {
            POService.updatePO(this.state.currentPOId, data, status);
        } else {
            POService.createPO(data, status);
        }

        UI.showToast(isSend ? 'Purchase Order issued & sent' : 'PO saved as Draft', 'success');
        this.navigate('po-list');
    },

    renderPODetail(id) {
        const po = POService.getPO(id);
        if (!po) {
            this.navigate('po-list');
            return;
        }

        const container = document.getElementById('view-po-detail');

        let actionsHtml = '';
        if (po.status === 'Draft') {
            actionsHtml = `
                <button onclick="App.navigate('po-edit', '${po.id}')" class="px-3 py-1.5 bg-white border border-borderLight text-textMain rounded-md hover:bg-slate-50 text-sm font-medium flex items-center shadow-sm">
                    <i data-lucide="edit" class="w-4 h-4 mr-2"></i> Edit
                </button>
                <button onclick="App.sendPO('${po.id}')" class="px-3 py-1.5 bg-primary text-white rounded-md hover:bg-primaryHover text-sm font-medium flex items-center shadow-sm">
                    <i data-lucide="send" class="w-4 h-4 mr-2"></i> Send to Supplier
                </button>
            `;
        } else if (po.status === 'Sent' || po.status === 'Partially Received' || po.status === 'Completed') {
            actionsHtml = `
                <button onclick="App.printPO('${po.id}')" class="px-3 py-1.5 bg-white border border-slate-300 text-textMain rounded-md hover:bg-slate-50 text-sm font-medium flex items-center shadow-sm">
                    <i data-lucide="printer" class="w-4 h-4 mr-2 text-primary"></i> Cetak SP Resmi
                </button>
                <button onclick="App.createInvoiceFromPO('${po.id}')" class="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-md text-sm font-medium flex items-center shadow-sm">
                    <i data-lucide="receipt" class="w-4 h-4 mr-2"></i> Buat Faktur Tagihan
                </button>
                ${po.status !== 'Completed' ? `
                    <button onclick="App.navigate('gr-create', '${po.id}')" class="px-3.5 py-1.5 bg-primary text-white rounded-md hover:bg-primaryHover text-sm font-medium flex items-center shadow-sm">
                        <i data-lucide="package-plus" class="w-4 h-4 mr-2"></i> Receive Goods (Buat LPB)
                    </button>
                    <button onclick="App.cancelPO('${po.id}')" class="px-3 py-1.5 bg-white border border-danger text-danger rounded-md hover:bg-red-50 text-sm font-medium flex items-center shadow-sm">
                        <i data-lucide="x" class="w-4 h-4 mr-1.5"></i> Cancel PO
                    </button>
                ` : ''}
            `;
        }

        container.innerHTML = `
            <div class="mb-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <nav class="flex text-sm text-textMuted">
                    <ol class="flex items-center space-x-2">
                        <li><a href="#" onclick="App.navigate('dashboard')" class="hover:text-primary">Dashboard</a></li>
                        <li><span class="mx-2">/</span></li>
                        <li><a href="#" onclick="App.navigate('po-list')" class="hover:text-primary">Purchase Orders</a></li>
                        <li><span class="mx-2">/</span></li>
                        <li class="font-medium text-textMain">${po.poNumber}</li>
                    </ol>
                </nav>
                <div class="flex flex-wrap gap-2">
                    ${actionsHtml}
                    <button onclick="App.duplicatePO('${po.id}')" class="px-3 py-1.5 bg-white border border-borderLight text-textMain rounded-md hover:bg-slate-50 text-sm font-medium flex items-center shadow-sm" title="Duplicate">
                        <i data-lucide="copy" class="w-4 h-4"></i>
                    </button>
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div class="lg:col-span-2 space-y-6">
                    <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                        <div class="p-4 border-b border-borderLight bg-slate-50 flex justify-between items-center">
                            <h3 class="font-semibold text-lg flex items-center"><i data-lucide="shopping-bag" class="w-5 h-5 mr-2 text-primary"></i> PO Header</h3>
                            <span class="px-3 py-1 rounded-full text-xs font-medium ${Utils.getStatusColor(po.status)}">${po.status}</span>
                        </div>
                        <div class="p-6 grid grid-cols-2 md:grid-cols-3 gap-y-6 gap-x-4">
                            <div>
                                <p class="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">PO Number</p>
                                <p class="font-medium">${po.poNumber}</p>
                            </div>
                            <div>
                                <p class="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">PO Date</p>
                                <p class="font-medium">${Utils.formatDate(po.date)}</p>
                            </div>
                            <div>
                                <p class="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">PR Reference</p>
                                <p class="font-medium font-mono text-sm">${po.prNumber || '-'}</p>
                            </div>
                            <div>
                                <p class="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">Expected Delivery</p>
                                <p class="font-medium">${Utils.formatDate(po.expectedDate)}</p>
                            </div>
                            <div>
                                <p class="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">Payment Terms</p>
                                <p class="font-medium">${po.paymentTerms || '-'}</p>
                            </div>
                            <div>
                                <p class="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">Category</p>
                                <p class="font-medium">${po.category}</p>
                            </div>
                            <div class="col-span-2 md:col-span-3 pt-4 border-t border-borderLight">
                                <p class="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">Supplier / PBF</p>
                                <p class="font-bold text-lg text-primary">${po.supplier}</p>
                            </div>
                        </div>
                    </div>

                    <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                        <div class="p-4 border-b border-borderLight bg-slate-50 flex justify-between items-center">
                            <h3 class="font-semibold text-lg flex items-center"><i data-lucide="package" class="w-5 h-5 mr-2 text-primary"></i> Order Items & Fulfillment</h3>
                        </div>
                        <div class="overflow-x-auto">
                            <table class="w-full text-left text-sm whitespace-nowrap">
                                <thead class="text-textMuted bg-slate-50 uppercase text-xs border-b border-borderLight">
                                    <tr>
                                        <th class="px-4 py-3 text-center">No</th>
                                        <th class="px-4 py-3">Code / SKU</th>
                                        <th class="px-4 py-3">Item Name</th>
                                        <th class="px-4 py-3 text-right">Ordered</th>
                                        <th class="px-4 py-3 text-right">Received</th>
                                        <th class="px-4 py-3 text-right">HNA</th>
                                        <th class="px-4 py-3 text-right">Disc</th>
                                        <th class="px-4 py-3 text-right">Subtotal</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y border-borderLight">
                                    ${(po.items || []).map((item, idx) => {
                                        const rcv = item.receivedQty || 0;
                                        const isFulfilled = rcv >= item.qty;
                                        return `
                                            <tr>
                                                <td class="px-4 py-3 text-center text-textMuted">${idx + 1}</td>
                                                <td class="px-4 py-3 font-medium">${item.sku || '-'}</td>
                                                <td class="px-4 py-3">${item.name}</td>
                                                <td class="px-4 py-3 text-right font-medium">${item.qty} ${item.unit}</td>
                                                <td class="px-4 py-3 text-right">
                                                    <span class="font-semibold ${isFulfilled ? 'text-success' : rcv > 0 ? 'text-warning' : 'text-textMuted'}">${rcv} / ${item.qty}</span>
                                                </td>
                                                <td class="px-4 py-3 text-right">${Utils.formatCurrency(item.hna)}</td>
                                                <td class="px-4 py-3 text-right text-textMuted">${item.discountPct || 0}%</td>
                                                <td class="px-4 py-3 text-right font-medium">${Utils.formatCurrency(item.subtotal)}</td>
                                            </tr>
                                        `;
                                    }).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    ${po.notes ? `
                    <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm p-6">
                        <h3 class="font-semibold text-sm mb-2 text-textMuted uppercase tracking-wider">PO Notes</h3>
                        <p class="text-sm whitespace-pre-wrap">${Utils.sanitize(po.notes)}</p>
                    </div>
                    ` : ''}
                </div>

                <div class="space-y-6">
                    <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm p-6">
                        <h3 class="font-semibold text-lg flex items-center mb-4"><i data-lucide="calculator" class="w-5 h-5 mr-2 text-primary"></i> Financial Summary</h3>
                        <div class="space-y-3">
                            <div class="flex justify-between text-sm">
                                <span class="text-textMuted">Subtotal:</span>
                                <span class="font-medium">${Utils.formatCurrency(po.subtotal || 0)}</span>
                            </div>
                            <div class="flex justify-between text-sm">
                                <span class="text-textMuted">PPN (${po.taxPct || 11}%):</span>
                                <span class="font-medium">${Utils.formatCurrency(po.taxAmount || 0)}</span>
                            </div>
                            <div class="pt-3 border-t border-borderLight mt-3">
                                <div class="text-xs text-textMuted mb-1 uppercase tracking-wider font-semibold">Grand Total</div>
                                <div class="font-bold text-2xl text-primary">${Utils.formatCurrency(po.grandTotal || 0)}</div>
                            </div>
                        </div>
                    </div>

                    <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm p-6">
                        <h3 class="font-semibold text-lg flex items-center mb-6"><i data-lucide="activity" class="w-5 h-5 mr-2 text-primary"></i> Timeline</h3>
                        <div class="relative border-l border-borderLight ml-3 space-y-6">
                            <div class="relative pl-6">
                                <div class="absolute -left-1.5 top-1 w-3 h-3 bg-white border-2 border-primary rounded-full"></div>
                                <p class="text-sm font-medium">PO Created</p>
                                <p class="text-xs text-textMuted">${Utils.formatDateTime(po.createdAt)}</p>
                            </div>
                            ${po.status !== 'Draft' ? `
                                <div class="relative pl-6">
                                    <div class="absolute -left-1.5 top-1 w-3 h-3 bg-white border-2 border-blue-500 rounded-full"></div>
                                    <p class="text-sm font-medium text-blue-600">Issued to Supplier</p>
                                    <p class="text-xs text-textMuted">${Utils.formatDate(po.date)}</p>
                                </div>
                            ` : ''}
                            ${po.status === 'Partially Received' ? `
                                <div class="relative pl-6">
                                    <div class="absolute -left-1.5 top-1 w-3 h-3 bg-white border-2 border-amber-500 rounded-full"></div>
                                    <p class="text-sm font-medium text-amber-600">Partially Received</p>
                                    <p class="text-xs text-textMuted">Awaiting remaining items</p>
                                </div>
                            ` : ''}
                            ${po.status === 'Completed' ? `
                                <div class="relative pl-6">
                                    <div class="absolute -left-1.5 top-1 w-3 h-3 bg-white border-2 border-success rounded-full"></div>
                                    <p class="text-sm font-medium text-success">Fulfilled & Completed</p>
                                    <p class="text-xs text-textMuted">${Utils.formatDateTime(po.updatedAt)}</p>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;
        lucide.createIcons();
    },

    printPO(id) {
        const po = POService.getPO(id);
        const settings = SettingsService.getSettings();
        if (!po) return;

        const container = document.getElementById('modal-container');
        container.innerHTML = `
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-3xl transform scale-95 transition-transform duration-200 max-h-[90vh] overflow-y-auto" id="modal-content">
                <div class="p-8 space-y-6 print:p-0" id="printable-po">
                    <!-- Pharmacy Header -->
                    <div class="border-b-2 border-slate-800 pb-4 flex justify-between items-start">
                        <div>
                            <h2 class="text-2xl font-bold tracking-tight text-slate-900">${settings.pharmacyName}</h2>
                            <p class="text-xs text-slate-600 mt-1">${settings.address}</p>
                            <p class="text-xs text-slate-600">Telp: ${settings.phone} | Email: ${settings.email}</p>
                            <p class="text-xs font-semibold text-primary mt-1">No. SIA: ${settings.siaNumber} | SIPA APJ: ${settings.sipaNumber}</p>
                        </div>
                        <div class="text-right">
                            <span class="px-3 py-1 bg-slate-900 text-white font-bold text-sm tracking-wider uppercase rounded">SURAT PESANAN (SP)</span>
                            <p class="font-mono font-bold text-lg text-primary mt-2">${po.poNumber}</p>
                            <p class="text-xs text-slate-500">Tanggal: ${Utils.formatDate(po.date)}</p>
                        </div>
                    </div>

                    <!-- Target Supplier Info -->
                    <div class="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-lg text-xs">
                        <div>
                            <span class="font-bold text-slate-700 block uppercase mb-1">Kepada Yth. (Distributor / PBF):</span>
                            <p class="font-bold text-sm text-slate-900">${po.supplier}</p>
                            <p class="text-slate-600 mt-0.5">Golongan: <span class="font-semibold">${po.category}</span></p>
                        </div>
                        <div>
                            <p><span class="font-semibold">Termin Pembayaran:</span> ${po.paymentTerms}</p>
                            <p><span class="font-semibold">Estimasi Pengiriman:</span> ${Utils.formatDate(po.expectedDate)}</p>
                            <p><span class="font-semibold">Ref. Pengajuan (PR):</span> ${po.prNumber || '-'}</p>
                        </div>
                    </div>

                    <!-- Items Table -->
                    <div>
                        <table class="w-full text-left text-xs border border-slate-300">
                            <thead class="bg-slate-100 text-slate-700 uppercase font-semibold">
                                <tr class="border-b border-slate-300">
                                    <th class="p-2.5 text-center w-10 border-r border-slate-300">No</th>
                                    <th class="p-2.5 w-24 border-r border-slate-300">SKU</th>
                                    <th class="p-2.5 border-r border-slate-300">Nama Sediaan / Obat</th>
                                    <th class="p-2.5 text-right w-20 border-r border-slate-300">Jumlah</th>
                                    <th class="p-2.5 w-16 border-r border-slate-300">Satuan</th>
                                    <th class="p-2.5 text-right w-24 border-r border-slate-300">HNA (Rp)</th>
                                    <th class="p-2.5 text-right w-28">Subtotal</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-200">
                                ${(po.items || []).map((item, idx) => `
                                    <tr>
                                        <td class="p-2 text-center border-r border-slate-300">${idx + 1}</td>
                                        <td class="p-2 font-mono border-r border-slate-300">${item.sku || '-'}</td>
                                        <td class="p-2 font-medium border-r border-slate-300">${item.name}</td>
                                        <td class="p-2 text-right font-bold border-r border-slate-300">${item.qty}</td>
                                        <td class="p-2 border-r border-slate-300">${item.unit}</td>
                                        <td class="p-2 text-right border-r border-slate-300">${Utils.formatCurrency(item.hna)}</td>
                                        <td class="p-2 text-right font-semibold">${Utils.formatCurrency(item.subtotal)}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                            <tfoot class="border-t-2 border-slate-400 font-semibold bg-slate-50">
                                <tr>
                                    <td colspan="6" class="p-2 text-right border-r border-slate-300">Subtotal:</td>
                                    <td class="p-2 text-right">${Utils.formatCurrency(po.subtotal || 0)}</td>
                                </tr>
                                <tr>
                                    <td colspan="6" class="p-2 text-right border-r border-slate-300">PPN (${po.taxPct || 11}%):</td>
                                    <td class="p-2 text-right">${Utils.formatCurrency(po.taxAmount || 0)}</td>
                                </tr>
                                <tr class="text-sm font-bold bg-slate-100">
                                    <td colspan="6" class="p-2.5 text-right border-r border-slate-300 text-slate-900">GRAND TOTAL:</td>
                                    <td class="p-2.5 text-right text-primary">${Utils.formatCurrency(po.grandTotal || 0)}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>

                    <!-- Notes -->
                    ${po.notes ? `<p class="text-xs text-slate-600 bg-slate-50 p-3 rounded"><b>Catatan Pemesanan:</b> ${Utils.sanitize(po.notes)}</p>` : ''}

                    <!-- Signature Blocks -->
                    <div class="grid grid-cols-2 gap-12 pt-6 text-center text-xs">
                        <div>
                            <p class="font-medium text-slate-600 mb-16">Penerima Pesanan (Distributor / PBF)</p>
                            <p class="font-bold border-t border-slate-400 pt-1 w-48 mx-auto">${po.supplier}</p>
                        </div>
                        <div>
                            <p class="font-medium text-slate-600 mb-16">Apoteker Penanggung Jawab (APJ)</p>
                            <p class="font-bold border-t border-slate-400 pt-1 w-48 mx-auto">${settings.apjName}</p>
                            <p class="text-[10px] text-slate-500">SIPA: ${settings.sipaNumber}</p>
                        </div>
                    </div>

                    <!-- Modal Actions -->
                    <div class="flex justify-end gap-3 pt-6 border-t border-slate-200 no-print">
                        <button type="button" onclick="document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none')" class="px-4 py-2 bg-slate-100 text-slate-700 rounded-md text-sm font-medium hover:bg-slate-200">Tutup</button>
                        <button type="button" onclick="window.print()" class="px-5 py-2 bg-primary hover:bg-primaryHover text-white rounded-md text-sm font-medium flex items-center gap-2 shadow-sm">
                            <i data-lucide="printer" class="w-4 h-4"></i> Cetak / Print SP
                        </button>
                    </div>
                </div>
            </div>
        `;
        lucide.createIcons();
        container.classList.remove('opacity-0', 'pointer-events-none');
        setTimeout(() => document.getElementById('modal-content').classList.remove('scale-95'), 10);
    },

    createInvoiceFromPO(poId) {
        const po = POService.getPO(poId);
        if (!po) return;
        this.openInvoiceModal();
        setTimeout(() => {
            const poSelect = document.getElementById('inv-modal-po');
            if (poSelect) {
                poSelect.value = po.id;
                this.handleInvoicePOSelect(po.id);
            }
        }, 50);
    },

    // ============================================================
    // GOODS RECEIVING (GR / LPB)
    // ============================================================
    applyGRFilters() {
        const searchEl = document.getElementById('gr-filter-search');
        if (searchEl) this.state.grFilters.search = searchEl.value.toLowerCase();
        this.renderGRList();
    },

    clearGRFilters() {
        const searchEl = document.getElementById('gr-filter-search');
        if (searchEl) searchEl.value = '';
        this.state.grFilters = { search: '', supplier: '' };
        this.renderGRList();
    },

    renderGRList() {
        const container = document.getElementById('view-gr-list');
        let grs = GRService.getAllGRs();

        const f = this.state.grFilters;
        if (f.search) {
            grs = grs.filter(g => g.grNumber.toLowerCase().includes(f.search) || (g.poNumber || '').toLowerCase().includes(f.search) || (g.deliveryOrderNo || '').toLowerCase().includes(f.search) || g.supplier.toLowerCase().includes(f.search));
        }

        grs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        container.innerHTML = `
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 class="text-2xl font-bold">Goods Receiving (LPB)</h2>
                    <p class="text-textMuted text-sm mt-1">Laporan Penerimaan Barang dari PBF/Distributor ke Apotek/Gudang.</p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <button onclick="ExportService.exportGRsToExcel()" class="px-4 py-2 bg-white border border-borderLight text-textMain rounded-md hover:bg-slate-50 flex items-center gap-2 text-sm font-medium shadow-sm transition-colors">
                        <i data-lucide="download" class="w-4 h-4"></i> Export
                    </button>
                    <button onclick="App.navigate('gr-create')" class="px-4 py-2 bg-primary text-white rounded-md hover:bg-primaryHover flex items-center gap-2 text-sm font-medium shadow-sm transition-colors">
                        <i data-lucide="package-plus" class="w-4 h-4"></i> Receive Goods (Buat LPB)
                    </button>
                </div>
            </div>

            <div class="bg-bgCard border border-borderLight rounded-xl p-4 shadow-sm">
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div class="md:col-span-2">
                        <label class="block text-xs font-medium text-textMuted mb-1">Search</label>
                        <div class="relative">
                            <i data-lucide="search" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-textMuted"></i>
                            <input type="text" id="gr-filter-search" value="${f.search}" placeholder="GR Number, PO Ref, Surat Jalan, Supplier..." class="w-full pl-9 pr-3 py-2 border border-borderLight rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary" onkeyup="if(event.key==='Enter')App.applyGRFilters()">
                        </div>
                    </div>
                    <div class="flex items-end gap-2">
                        <button onclick="App.applyGRFilters()" class="flex-1 px-4 py-2 bg-slate-100 border border-borderLight text-textMain rounded-md hover:bg-slate-200 text-sm font-medium transition-colors">Filter</button>
                        <button onclick="App.clearGRFilters()" class="px-3 py-2 text-textMuted hover:text-textMain text-sm transition-colors" title="Clear Filters"><i data-lucide="x" class="w-4 h-4"></i></button>
                    </div>
                </div>
            </div>

            <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                <div class="overflow-x-auto table-container">
                    <table class="w-full text-left text-sm whitespace-nowrap">
                        <thead class="text-textMuted bg-slate-50 uppercase text-xs">
                            <tr>
                                <th class="px-6 py-4 font-medium">GR Number</th>
                                <th class="px-6 py-4 font-medium">Date Received</th>
                                <th class="px-6 py-4 font-medium">PO Ref</th>
                                <th class="px-6 py-4 font-medium">Surat Jalan (DO)</th>
                                <th class="px-6 py-4 font-medium">Supplier / PBF</th>
                                <th class="px-6 py-4 font-medium text-right">Items</th>
                                <th class="px-6 py-4 font-medium text-right">Total Qty Received</th>
                                <th class="px-6 py-4 font-medium">Receiver</th>
                                <th class="px-6 py-4 font-medium text-center">Action</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y border-borderLight">
                            ${grs.length === 0 ? `
                                <tr><td colspan="9" class="px-6 py-12 text-center text-textMuted">
                                    <div class="inline-flex items-center justify-center w-14 h-14 rounded-full bg-slate-100 text-slate-400 mb-3"><i data-lucide="package-check" class="w-7 h-7"></i></div>
                                    <p class="font-medium text-textMain mb-1">No Goods Receiving records found</p>
                                    <p class="text-sm">Create a new receiving report or select from active POs.</p>
                                </td></tr>
                            ` : grs.map(g => `
                                <tr class="hover:bg-slate-50 transition-colors">
                                    <td class="px-6 py-4 font-medium text-primary"><a href="#" onclick="App.navigate('gr-detail', '${g.id}')">${g.grNumber}</a></td>
                                    <td class="px-6 py-4">${Utils.formatDate(g.date)}</td>
                                    <td class="px-6 py-4 font-mono text-xs text-textMuted">${g.poNumber || '-'}</td>
                                    <td class="px-6 py-4 font-medium">${g.deliveryOrderNo || '-'}</td>
                                    <td class="px-6 py-4">${g.supplier}</td>
                                    <td class="px-6 py-4 text-right">${g.totalItems}</td>
                                    <td class="px-6 py-4 text-right font-semibold text-success">+${g.totalQuantity}</td>
                                    <td class="px-6 py-4 text-sm text-textMuted">${g.receiverName}</td>
                                    <td class="px-6 py-4 text-center">
                                        <button onclick="App.navigate('gr-detail', '${g.id}')" class="p-1.5 text-textMuted hover:text-primary transition-colors rounded hover:bg-primary/10" title="View Detail"><i data-lucide="eye" class="w-4 h-4"></i></button>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        lucide.createIcons();
    },

    renderGRForm(selectedPoId = null) {
        const container = document.getElementById('view-gr-form');
        const pos = POService.getAllPOs().filter(p => p.status === 'Sent' || p.status === 'Partially Received' || p.id === selectedPoId);

        let activePO = selectedPoId ? POService.getPO(selectedPoId) : (pos.length > 0 ? pos[0] : null);

        this.state.grItems = [];
        if (activePO && activePO.items) {
            this.state.grItems = activePO.items.map(item => {
                const remaining = Math.max(0, item.qty - (item.receivedQty || 0));
                return {
                    sku: item.sku,
                    name: item.name,
                    orderedQty: item.qty,
                    previouslyReceivedQty: item.receivedQty || 0,
                    receivedQty: remaining,
                    unit: item.unit,
                    hna: item.hna,
                    batch: `BT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
                    expiryDate: '2027-12-31',
                    location: 'Rak A-01',
                    condition: 'Baik'
                };
            });
        }

        const poOptions = pos.map(p => `
            <option value="${p.id}" ${activePO && p.id === activePO.id ? 'selected' : ''}>
                ${p.poNumber} — ${p.supplier} (${p.status})
            </option>
        `).join('');

        container.innerHTML = `
            <div class="mb-4">
                <nav class="flex text-sm text-textMuted mb-2">
                    <ol class="flex items-center space-x-2">
                        <li><a href="#" onclick="App.navigate('dashboard')" class="hover:text-primary">Dashboard</a></li>
                        <li><span class="mx-2">/</span></li>
                        <li><a href="#" onclick="App.navigate('gr-list')" class="hover:text-primary">Goods Receiving</a></li>
                        <li><span class="mx-2">/</span></li>
                        <li class="font-medium text-textMain">Create Receiving Report (LPB)</li>
                    </ol>
                </nav>
            </div>

            <form id="gr-form" class="space-y-6" onsubmit="event.preventDefault();">
                <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                    <div class="p-4 border-b border-borderLight bg-slate-50">
                        <h3 class="font-semibold text-lg">Penerimaan Barang (LPB Information)</h3>
                    </div>
                    <div class="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <div>
                            <label class="block text-sm font-medium text-textMain mb-1">GR / LPB Number</label>
                            <input type="text" value="Auto Generated" disabled class="w-full px-3 py-2 border border-borderLight rounded-md bg-slate-100 text-textMuted text-sm">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-textMain mb-1">Select Purchase Order <span class="text-danger">*</span></label>
                            <select id="gr-po-select" onchange="App.handleGRPOChange(this.value)" class="w-full px-3 py-2 border border-borderLight rounded-md focus:ring-1 focus:ring-primary focus:border-primary text-sm bg-white" required>
                                ${poOptions || '<option value="">No Active POs available</option>'}
                            </select>
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-textMain mb-1">Receiving Date <span class="text-danger">*</span></label>
                            <input type="date" id="gr-date" value="${new Date().toISOString().split('T')[0]}" class="w-full px-3 py-2 border border-borderLight rounded-md focus:ring-1 focus:ring-primary focus:border-primary text-sm" required>
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-textMain mb-1">No. Surat Jalan PBF (Delivery Order) <span class="text-danger">*</span></label>
                            <input type="text" id="gr-sj-number" placeholder="e.g. SJ-KF-2026-992" class="w-full px-3 py-2 border border-borderLight rounded-md focus:ring-1 focus:ring-primary focus:border-primary text-sm" required>
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-textMain mb-1">Petugas Penerima (Apoteker / Staff) <span class="text-danger">*</span></label>
                            <input type="text" id="gr-receiver" value="Apt. Sarah Rahmawati, S.Farm" class="w-full px-3 py-2 border border-borderLight rounded-md focus:ring-1 focus:ring-primary focus:border-primary text-sm" required>
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-textMain mb-1">Supplier / PBF</label>
                            <input type="text" id="gr-supplier-display" value="${activePO ? activePO.supplier : '-'}" disabled class="w-full px-3 py-2 border border-borderLight rounded-md bg-slate-100 text-textMuted text-sm font-medium">
                        </div>
                    </div>
                </div>

                <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                    <div class="p-4 border-b border-borderLight bg-slate-50 flex justify-between items-center">
                        <div>
                            <h3 class="font-semibold text-lg">Physical Inspection & Batch Check</h3>
                            <p class="text-xs text-textMuted">Wajib input Nomor Batch dan Tanggal Kedaluwarsa untuk setiap barang yang diterima.</p>
                        </div>
                    </div>
                    <div class="overflow-x-auto">
                        <table class="w-full text-left text-sm whitespace-nowrap min-w-[950px]">
                            <thead class="text-textMuted bg-slate-50 uppercase text-xs border-b border-borderLight">
                                <tr>
                                    <th class="px-4 py-3 w-12 text-center">No</th>
                                    <th class="px-4 py-3">SKU & Item Name</th>
                                    <th class="px-4 py-3 text-right">PO Qty</th>
                                    <th class="px-4 py-3 text-right">Prev Received</th>
                                    <th class="px-4 py-3 text-right w-24">Qty Received</th>
                                    <th class="px-4 py-3 w-36">Batch No <span class="text-danger">*</span></th>
                                    <th class="px-4 py-3 w-36">Expiry Date <span class="text-danger">*</span></th>
                                    <th class="px-4 py-3 w-32">Location</th>
                                    <th class="px-4 py-3 w-28 text-center">Condition</th>
                                </tr>
                            </thead>
                            <tbody id="gr-items-body" class="divide-y border-borderLight"></tbody>
                        </table>
                    </div>
                </div>

                <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm p-4">
                    <label class="block text-sm font-medium text-textMain mb-2">Inspection Notes / Remarks</label>
                    <textarea id="gr-notes" class="w-full p-3 border border-borderLight rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary h-24 resize-none" placeholder="Catatan kondisi kemasan, suhu pengiriman cold chain, kelengkapan CoA..."></textarea>
                </div>

                <div class="fixed bottom-0 left-0 right-0 lg:left-64 p-4 bg-white border-t border-borderLight flex justify-end gap-3 z-20 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                    <button type="button" onclick="App.navigate('gr-list')" class="px-6 py-2 bg-slate-100 text-textMain rounded-md hover:bg-slate-200 text-sm font-medium transition-colors">Cancel</button>
                    ${(this.hasPermission('GR_RECEIVE') || this.state.currentUser?.role === 'Apoteker Penanggung Jawab (APJ)' || this.state.currentUser?.role === 'Super Admin') ? `
                    <button type="button" onclick="App.saveGR()" class="px-6 py-2 bg-primary text-white rounded-md hover:bg-primaryHover text-sm font-medium transition-colors flex items-center gap-2">
                        <i data-lucide="check-circle" class="w-4 h-4"></i> Post Receiving & Update Stock
                    </button>
                    ` : `
                    <button type="button" disabled class="px-6 py-2 bg-primary text-white rounded-md opacity-50 cursor-not-allowed text-sm font-medium flex items-center gap-2" title="Akses Ditolak">
                        <i data-lucide="check-circle" class="w-4 h-4"></i> Post Receiving & Update Stock
                    </button>
                    `}
                </div>
            </form>
        `;
        lucide.createIcons();
        this.renderGRItems();
    },

    handleGRPOChange(poId) {
        const po = POService.getPO(poId);
        if (po) {
            const suppDisplay = document.getElementById('gr-supplier-display');
            if (suppDisplay) suppDisplay.value = po.supplier;

            this.state.grItems = (po.items || []).map(item => {
                const remaining = Math.max(0, item.qty - (item.receivedQty || 0));
                return {
                    sku: item.sku,
                    name: item.name,
                    orderedQty: item.qty,
                    previouslyReceivedQty: item.receivedQty || 0,
                    receivedQty: remaining,
                    unit: item.unit,
                    hna: item.hna,
                    batch: `BT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
                    expiryDate: '2027-12-31',
                    location: 'Rak A-01',
                    condition: 'Baik'
                };
            });
            this.renderGRItems();
        }
    },

    renderGRItems() {
        const tbody = document.getElementById('gr-items-body');
        if (!tbody) return;

        const locOptions = DemoData.locations.map(l => `<option value="${l}">${l}</option>`).join('');

        tbody.innerHTML = this.state.grItems.map((item, idx) => `
            <tr>
                <td class="px-4 py-3 text-center text-textMuted">${idx + 1}</td>
                <td class="px-4 py-3">
                    <div class="font-medium">${item.name}</div>
                    <div class="text-xs text-textMuted font-mono">${item.sku} · ${item.unit}</div>
                </td>
                <td class="px-4 py-3 text-right font-medium text-textMuted">${item.orderedQty}</td>
                <td class="px-4 py-3 text-right text-textMuted">${item.previouslyReceivedQty}</td>
                <td class="px-4 py-3">
                    <input type="number" min="0" max="${item.orderedQty - item.previouslyReceivedQty}" value="${item.receivedQty}" onchange="App.state.grItems[${idx}].receivedQty = Number(this.value) || 0" class="w-20 px-2 py-1 border border-borderLight rounded text-sm focus:ring-1 focus:ring-primary focus:border-primary text-right font-semibold">
                </td>
                <td class="px-4 py-3">
                    <input type="text" value="${item.batch}" onchange="App.state.grItems[${idx}].batch = this.value" placeholder="Batch No" class="w-full px-2 py-1 border border-borderLight rounded text-sm focus:ring-1 focus:ring-primary focus:border-primary font-mono text-xs">
                </td>
                <td class="px-4 py-3">
                    <input type="date" value="${item.expiryDate}" onchange="App.state.grItems[${idx}].expiryDate = this.value" class="w-full px-2 py-1 border border-borderLight rounded text-sm focus:ring-1 focus:ring-primary focus:border-primary text-xs">
                </td>
                <td class="px-4 py-3">
                    <select onchange="App.state.grItems[${idx}].location = this.value" class="w-full px-2 py-1 border border-borderLight rounded text-sm focus:ring-1 focus:ring-primary focus:border-primary bg-white text-xs">
                        ${locOptions.replace(`value="${item.location}"`, `value="${item.location}" selected`)}
                    </select>
                </td>
                <td class="px-4 py-3 text-center">
                    <select onchange="App.state.grItems[${idx}].condition = this.value" class="w-full px-2 py-1 border border-borderLight rounded text-xs focus:ring-1 focus:ring-primary focus:border-primary bg-white">
                        <option value="Baik" selected>Baik</option>
                        <option value="Rusak">Rusak</option>
                        <option value="Kurang">Kurang</option>
                    </select>
                </td>
            </tr>
        `).join('');
    },

    saveGR() {
        const allowed = ['Apoteker Penanggung Jawab (APJ)', 'Apoteker Pendamping', 'Petugas Gudang', 'Super Admin'];
        if (!this.state.currentUser || !allowed.includes(this.state.currentUser.role)) {
            UI.showToast("Akses Ditolak: Anda tidak memiliki wewenang untuk menerima barang (LPB)!", "error");
            return;
        }
        const form = document.getElementById('gr-form');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const poId = document.getElementById('gr-po-select').value;
        const po = POService.getPO(poId);
        if (!po) {
            UI.showToast('Please select a valid Purchase Order', 'error');
            return;
        }

        const receivingItems = this.state.grItems.filter(i => i.receivedQty > 0);
        if (receivingItems.length === 0) {
            UI.showToast('At least one item must have received quantity > 0', 'error');
            return;
        }

        const invalidBatch = receivingItems.find(i => !i.batch || !i.expiryDate);
        if (invalidBatch) {
            UI.showToast('Batch Number and Expiry Date are mandatory for all received products', 'error');
            return;
        }

        const data = {
            poId: po.id,
            poNumber: po.poNumber,
            supplier: po.supplier,
            category: po.category,
            date: document.getElementById('gr-date').value,
            deliveryOrderNo: document.getElementById('gr-sj-number').value.trim(),
            receiverName: document.getElementById('gr-receiver').value.trim(),
            notes: document.getElementById('gr-notes').value.trim(),
            items: receivingItems
        };

        UI.showConfirmModal(
            'Post Goods Receiving (LPB)?',
            'This will update stock levels in the Inventory catalog and record stock in movement.',
            'Confirm & Post',
            () => {
                const newGR = GRService.createGR(data);
                UI.showToast(`Goods Receiving ${newGR.grNumber} posted & inventory updated!`, 'success');
                this.navigate('gr-detail', newGR.id);
            }
        );
    },

    renderGRDetail(id) {
        const gr = GRService.getGR(id);
        if (!gr) {
            this.navigate('gr-list');
            return;
        }

        const container = document.getElementById('view-gr-detail');

        container.innerHTML = `
            <div class="mb-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <nav class="flex text-sm text-textMuted">
                    <ol class="flex items-center space-x-2">
                        <li><a href="#" onclick="App.navigate('dashboard')" class="hover:text-primary">Dashboard</a></li>
                        <li><span class="mx-2">/</span></li>
                        <li><a href="#" onclick="App.navigate('gr-list')" class="hover:text-primary">Goods Receiving</a></li>
                        <li><span class="mx-2">/</span></li>
                        <li class="font-medium text-textMain">${gr.grNumber}</li>
                    </ol>
                </nav>
                <div class="flex gap-2">
                    ${gr.poId ? `
                        <button onclick="App.navigate('po-detail', '${gr.poId}')" class="px-3 py-1.5 bg-white border border-borderLight text-textMain rounded-md hover:bg-slate-50 text-sm font-medium flex items-center shadow-sm">
                            <i data-lucide="shopping-cart" class="w-4 h-4 mr-2 text-primary"></i> View PO (${gr.poNumber})
                        </button>
                        <button onclick="App.createInvoiceFromPO('${gr.poId}')" class="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-md text-sm font-medium flex items-center shadow-sm">
                            <i data-lucide="receipt" class="w-4 h-4 mr-2"></i> Buat Faktur Tagihan
                        </button>
                    ` : ''}
                </div>
            </div>

            <div class="space-y-6">
                <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                    <div class="p-4 border-b border-borderLight bg-slate-50 flex justify-between items-center">
                        <h3 class="font-semibold text-lg flex items-center"><i data-lucide="package-check" class="w-5 h-5 mr-2 text-primary"></i> Receiving Report (LPB)</h3>
                        <span class="px-3 py-1 rounded-full text-xs font-medium bg-success/10 text-success">Received & Stocked</span>
                    </div>
                    <div class="p-6 grid grid-cols-2 md:grid-cols-4 gap-y-6 gap-x-4">
                        <div>
                            <p class="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">LPB / GR Number</p>
                            <p class="font-medium font-mono">${gr.grNumber}</p>
                        </div>
                        <div>
                            <p class="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">Date Received</p>
                            <p class="font-medium">${Utils.formatDate(gr.date)}</p>
                        </div>
                        <div>
                            <p class="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">No. Surat Jalan PBF</p>
                            <p class="font-bold text-textMain">${gr.deliveryOrderNo || '-'}</p>
                        </div>
                        <div>
                            <p class="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">PO Reference</p>
                            <p class="font-medium font-mono">${gr.poNumber || '-'}</p>
                        </div>
                        <div>
                            <p class="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">Supplier / PBF</p>
                            <p class="font-medium">${gr.supplier}</p>
                        </div>
                        <div>
                            <p class="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">Petugas Penerima</p>
                            <p class="font-medium">${gr.receiverName}</p>
                        </div>
                        <div>
                            <p class="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">Total Items</p>
                            <p class="font-medium">${gr.totalItems} items</p>
                        </div>
                        <div>
                            <p class="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">Total Qty Received</p>
                            <p class="font-bold text-success text-lg">+${gr.totalQuantity}</p>
                        </div>
                    </div>
                </div>

                <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                    <div class="p-4 border-b border-borderLight bg-slate-50">
                        <h3 class="font-semibold text-lg flex items-center"><i data-lucide="boxes" class="w-5 h-5 mr-2 text-primary"></i> Received Items & Storage Allocation</h3>
                    </div>
                    <div class="overflow-x-auto">
                        <table class="w-full text-left text-sm whitespace-nowrap">
                            <thead class="text-textMuted bg-slate-50 uppercase text-xs border-b border-borderLight">
                                <tr>
                                    <th class="px-4 py-3 text-center">No</th>
                                    <th class="px-4 py-3">Code / SKU</th>
                                    <th class="px-4 py-3">Item Name</th>
                                    <th class="px-4 py-3 text-right">Qty Received</th>
                                    <th class="px-4 py-3">Unit</th>
                                    <th class="px-4 py-3">Batch Number</th>
                                    <th class="px-4 py-3">Expiry Date</th>
                                    <th class="px-4 py-3">Storage Location</th>
                                    <th class="px-4 py-3 text-center">Condition</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y border-borderLight">
                                ${(gr.items || []).map((item, idx) => `
                                    <tr>
                                        <td class="px-4 py-3 text-center text-textMuted">${idx + 1}</td>
                                        <td class="px-4 py-3 font-mono font-medium">${item.sku || '-'}</td>
                                        <td class="px-4 py-3 font-medium">${item.name}</td>
                                        <td class="px-4 py-3 text-right font-bold text-success">+${item.receivedQty}</td>
                                        <td class="px-4 py-3 text-textMuted">${item.unit}</td>
                                        <td class="px-4 py-3 font-mono text-xs">${item.batch || '-'}</td>
                                        <td class="px-4 py-3 font-medium">${Utils.formatDate(item.expiryDate)}</td>
                                        <td class="px-4 py-3">${item.location || '-'}</td>
                                        <td class="px-4 py-3 text-center">
                                            <span class="px-2 py-0.5 rounded-full text-xs font-medium bg-success/10 text-success">${item.condition || 'Baik'}</span>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>

                ${gr.notes ? `
                <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm p-6">
                    <h3 class="font-semibold text-sm mb-2 text-textMuted uppercase tracking-wider">Inspection & Receiving Remarks</h3>
                    <p class="text-sm whitespace-pre-wrap">${Utils.sanitize(gr.notes)}</p>
                </div>
                ` : ''}
            </div>
        `;
        lucide.createIcons();
    },

    // ============================================================
    // INVENTORY
    // ============================================================
    applyInvFilters() {
        const searchEl = document.getElementById('inv-filter-search');
        const catEl = document.getElementById('inv-filter-category');
        const statusEl = document.getElementById('inv-filter-stock-status');
        if (searchEl) this.state.invFilters.search = searchEl.value.toLowerCase();
        if (catEl) this.state.invFilters.category = catEl.value;
        if (statusEl) this.state.invFilters.stockStatus = statusEl.value;
        this.renderStockOverview();
    },
    clearInvFilters() {
        const searchEl = document.getElementById('inv-filter-search');
        const catEl = document.getElementById('inv-filter-category');
        const statusEl = document.getElementById('inv-filter-stock-status');
        if (searchEl) searchEl.value = '';
        if (catEl) catEl.value = '';
        if (statusEl) statusEl.value = '';
        this.state.invFilters = { search: '', category: '', stockStatus: '' };
        this.renderStockOverview();
    },

    setStockSubTab(tab) {
        this.state.stockSubTab = tab;
        this.renderStockOverview();
    },

    renderStockOverview() {
        const container = document.getElementById('view-inv-stock');
        const stats = InventoryService.getStats();
        let products = InventoryService.getAllProducts();
        const transferRequests = InventoryService.getAllTransferRequests();
        const pendingCount = transferRequests.filter(r => r.status === 'Pending Approval').length;
        const currentSubTab = this.state.stockSubTab || 'catalog';

        const f = this.state.invFilters;
        if (f.search) {
            products = products.filter(p => p.sku.toLowerCase().includes(f.search) || p.name.toLowerCase().includes(f.search));
        }
        if (f.category) {
            products = products.filter(p => p.category === f.category);
        }
        if (f.stockStatus === 'low') {
            products = products.filter(p => (p.totalStock || (p.stock + p.posStock)) > 0 && (p.totalStock || (p.stock + p.posStock)) < p.minStock);
        } else if (f.stockStatus === 'out') {
            products = products.filter(p => (p.totalStock || (p.stock + p.posStock)) === 0);
        } else if (f.stockStatus === 'ok') {
            products = products.filter(p => (p.totalStock || (p.stock + p.posStock)) >= p.minStock);
        }

        const getStockBadge = (p) => {
            const total = p.totalStock !== undefined ? p.totalStock : ((p.stock || 0) + (p.posStock || 0));
            if (total === 0) return `<span class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-danger/10 text-danger">Out of Stock</span>`;
            if (total < p.minStock) return `<span class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-warning/10 text-warning">Low Stock</span>`;
            return `<span class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-success/10 text-success">In Stock</span>`;
        };

        const stockBar = (p) => {
            const total = p.totalStock !== undefined ? p.totalStock : ((p.stock || 0) + (p.posStock || 0));
            const pct = Math.min((total / Math.max(p.minStock, 1)) * 100, 100);
            const barColor = total === 0 ? 'bg-danger' : total < p.minStock ? 'bg-warning' : 'bg-success';
            return `<div class="w-20 h-1.5 bg-slate-200 rounded-full overflow-hidden"><div class="${barColor} h-full rounded-full" style="width:${pct}%"></div></div>`;
        };

        const isApprover = ['Super Admin', 'Apoteker Penanggung Jawab (APJ)', 'Apoteker Pendamping', 'Petugas Gudang', 'Admin', 'Kepala Gudang'].includes(this.state.currentUser?.role);

        container.innerHTML = `
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 class="text-2xl font-bold">Stock Overview (Multi-Depo)</h2>
                    <p class="text-textMuted text-sm mt-1">Kelola & monitor pemisahan Stok Gudang Utama vs Stok Etalase Kasir (POS) serta alur Approval Transfer.</p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <button onclick="App.openTransferStockModal()" class="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 flex items-center gap-2 text-sm font-medium shadow-sm transition-colors">
                        <i data-lucide="arrow-left-right" class="w-4 h-4"></i> ${isApprover ? 'Transfer Stok (Gudang ⇄ POS)' : 'Minta Transfer Stok'}
                    </button>
                    <button onclick="App.openAdjustmentModal()" class="px-4 py-2 bg-amber-500 text-white rounded-md hover:bg-amber-600 flex items-center gap-2 text-sm font-medium shadow-sm transition-colors">
                        <i data-lucide="sliders-horizontal" class="w-4 h-4"></i> Stock Opname / Penyesuaian
                    </button>
                    <button onclick="ExportService.exportInventoryToExcel()" class="px-4 py-2 bg-white border border-borderLight text-textMain rounded-md hover:bg-slate-50 flex items-center gap-2 text-sm font-medium shadow-sm transition-colors">
                        <i data-lucide="download" class="w-4 h-4"></i> Export
                    </button>
                </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div class="bg-bgCard p-5 rounded-xl border border-borderLight shadow-sm flex items-center">
                    <div class="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mr-4"><i data-lucide="boxes"></i></div>
                    <div>
                        <p class="text-xs text-textMuted font-medium uppercase tracking-wider mb-1">Total SKU</p>
                        <p class="text-2xl font-bold text-textMain">${stats.totalSKU}</p>
                    </div>
                </div>
                <div class="bg-bgCard p-5 rounded-xl border border-borderLight shadow-sm flex items-center">
                    <div class="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mr-4"><i data-lucide="coins"></i></div>
                    <div>
                        <p class="text-xs text-textMuted font-medium uppercase tracking-wider mb-1">Nilai Aset Total</p>
                        <p class="text-2xl font-bold text-textMain">${Utils.formatCurrency(stats.totalStockValue)}</p>
                    </div>
                </div>
                <div class="bg-bgCard p-5 rounded-xl border border-borderLight shadow-sm flex items-center">
                    <div class="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mr-4"><i data-lucide="warehouse"></i></div>
                    <div>
                        <p class="text-xs text-textMuted font-medium uppercase tracking-wider mb-1">Stok Gudang Utama</p>
                        <p class="text-2xl font-bold text-indigo-700">${stats.warehouseStockTotal || 0} <span class="text-xs font-normal text-textMuted">unit</span></p>
                    </div>
                </div>
                <div class="bg-bgCard p-5 rounded-xl border border-borderLight shadow-sm flex items-center">
                    <div class="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mr-4"><i data-lucide="shopping-bag"></i></div>
                    <div>
                        <p class="text-xs text-textMuted font-medium uppercase tracking-wider mb-1">Stok Etalase Kasir (POS)</p>
                        <p class="text-2xl font-bold text-emerald-700">${stats.posStockTotal || 0} <span class="text-xs font-normal text-textMuted">unit</span></p>
                    </div>
                </div>
            </div>

            <!-- Sub-Tabs Navigation: Catalog vs Approval Requests -->
            <div class="flex items-center gap-2 border-b border-borderLight pb-1">
                <button onclick="App.setStockSubTab('catalog')" class="px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${currentSubTab === 'catalog' ? 'bg-primary text-white shadow-sm' : 'bg-slate-100 text-textMuted hover:bg-slate-200'}">
                    <i data-lucide="boxes" class="w-4 h-4"></i> Katalog Stok Obat & Multi-Depo
                </button>
                <button onclick="App.setStockSubTab('requests')" class="px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${currentSubTab === 'requests' ? 'bg-primary text-white shadow-sm' : 'bg-slate-100 text-textMuted hover:bg-slate-200'}">
                    <i data-lucide="arrow-left-right" class="w-4 h-4"></i> Antrean Permintaan Transfer
                    ${pendingCount > 0 ? `<span class="px-2 py-0.5 bg-amber-500 text-white rounded-full text-[10px] animate-pulse">${pendingCount} Pending</span>` : `<span class="px-1.5 py-0.2 bg-slate-200 text-slate-700 rounded-full text-[10px]">${transferRequests.length}</span>`}
                </button>
            </div>

            ${currentSubTab === 'catalog' ? `
            <!-- SUBTAB 1: PRODUCT STOCK CATALOG -->
            <div class="bg-bgCard border border-borderLight rounded-xl p-4 shadow-sm">
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                        <label class="block text-xs font-medium text-textMuted mb-1">Search</label>
                        <div class="relative">
                            <i data-lucide="search" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-textMuted"></i>
                            <input type="text" id="inv-filter-search" value="${f.search}" placeholder="SKU, Product name..." class="w-full pl-9 pr-3 py-2 border border-borderLight rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary" onkeyup="if(event.key==='Enter')App.applyInvFilters()">
                        </div>
                    </div>
                    <div>
                        <label class="block text-xs font-medium text-textMuted mb-1">Category</label>
                        <select id="inv-filter-category" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary bg-white">
                            <option value="">All Categories</option>
                            ${DemoData.categories.map(c => `<option value="${c}" ${f.category === c ? 'selected' : ''}>${c}</option>`).join('')}
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-medium text-textMuted mb-1">Stock Status</label>
                        <select id="inv-filter-stock-status" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary bg-white">
                            <option value="">All</option>
                            <option value="ok" ${f.stockStatus === 'ok' ? 'selected' : ''}>In Stock</option>
                            <option value="low" ${f.stockStatus === 'low' ? 'selected' : ''}>Low Stock</option>
                            <option value="out" ${f.stockStatus === 'out' ? 'selected' : ''}>Out of Stock</option>
                        </select>
                    </div>
                    <div class="flex items-end gap-2">
                        <button onclick="App.applyInvFilters()" class="flex-1 px-4 py-2 bg-slate-100 border border-borderLight text-textMain rounded-md hover:bg-slate-200 text-sm font-medium transition-colors">Filter</button>
                        <button onclick="App.clearInvFilters()" class="px-3 py-2 text-textMuted hover:text-textMain text-sm transition-colors" title="Clear Filters"><i data-lucide="x" class="w-4 h-4"></i></button>
                    </div>
                </div>
            </div>

            <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                <div class="overflow-x-auto table-container">
                    <table class="w-full text-left text-sm whitespace-nowrap">
                        <thead class="text-textMuted bg-slate-50 uppercase text-xs">
                            <tr>
                                <th class="px-5 py-4 font-medium">SKU</th>
                                <th class="px-5 py-4 font-medium">Product Name</th>
                                <th class="px-5 py-4 font-medium">Category</th>
                                <th class="px-5 py-4 font-medium">Lokasi Rak</th>
                                <th class="px-4 py-4 font-semibold text-right bg-blue-50/50 text-blue-900">Stok Gudang</th>
                                <th class="px-4 py-4 font-semibold text-right bg-emerald-50/50 text-emerald-900">Stok POS</th>
                                <th class="px-4 py-4 font-bold text-right text-textMain">Total Stok</th>
                                <th class="px-5 py-4 font-medium text-right">Min Stock</th>
                                <th class="px-5 py-4 font-medium">Level</th>
                                <th class="px-5 py-4 font-medium text-center">Status</th>
                                <th class="px-5 py-4 font-medium text-right">HNA</th>
                                <th class="px-5 py-4 font-medium text-right">Total Nilai</th>
                                <th class="px-5 py-4 font-medium">Batch</th>
                                <th class="px-5 py-4 font-medium">Expiry</th>
                                <th class="px-4 py-4 font-medium text-center">Aksi Mutasi</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y border-borderLight">
                            ${products.length === 0 ? `
                                <tr><td colspan="15" class="px-6 py-12 text-center text-textMuted">
                                    <div class="inline-flex items-center justify-center w-14 h-14 rounded-full bg-slate-100 text-slate-400 mb-3"><i data-lucide="boxes" class="w-7 h-7"></i></div>
                                    <p class="font-medium text-textMain mb-1">No products found</p>
                                    <p class="text-sm">Try adjusting your filters.</p>
                                </td></tr>
                            ` : products.map(p => {
                                const total = p.totalStock !== undefined ? p.totalStock : ((p.stock || 0) + (p.posStock || 0));
                                return `
                                <tr class="hover:bg-slate-50 transition-colors">
                                    <td class="px-5 py-3 font-medium text-primary">${p.sku}</td>
                                    <td class="px-5 py-3">
                                        <div class="font-medium">${p.name}</div>
                                        <div class="text-xs text-textMuted">${p.formulation} · ${p.unit}</div>
                                    </td>
                                    <td class="px-5 py-3 text-sm">${p.category || '-'}</td>
                                    <td class="px-5 py-3 text-sm text-textMuted">${p.location || '-'}</td>
                                    <td class="px-4 py-3 text-right font-bold text-blue-900 bg-blue-50/20">${p.stock}</td>
                                    <td class="px-4 py-3 text-right font-bold text-emerald-800 bg-emerald-50/20">${p.posStock}</td>
                                    <td class="px-4 py-3 text-right font-extrabold text-primary">${total}</td>
                                    <td class="px-5 py-3 text-right text-textMuted">${p.minStock}</td>
                                    <td class="px-5 py-3">${stockBar(p)}</td>
                                    <td class="px-5 py-3 text-center">${getStockBadge(p)}</td>
                                    <td class="px-5 py-3 text-right">${Utils.formatCurrency(p.hna)}</td>
                                    <td class="px-5 py-3 text-right font-medium">${Utils.formatCurrency(total * p.hna)}</td>
                                    <td class="px-5 py-3 text-sm text-textMuted">${p.batch || '-'}</td>
                                    <td class="px-5 py-3 text-sm">${Utils.formatDate(p.expiryDate)}</td>
                                    <td class="px-4 py-3 text-center">
                                        <button onclick="App.openTransferStockModal('${p.sku}')" class="px-2.5 py-1.5 bg-primary/10 hover:bg-primary text-primary hover:text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors mx-auto" title="Transfer / Minta Stok">
                                            <i data-lucide="arrow-left-right" class="w-3.5 h-3.5"></i> Transfer
                                        </button>
                                    </td>
                                </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
                <div class="px-5 py-3 border-t border-borderLight bg-slate-50 text-sm text-textMuted">
                    Showing ${products.length} of ${InventoryService.getAllProducts().length} products
                </div>
            </div>
            ` : `
            <!-- SUBTAB 2: TRANSFER REQUESTS & APPROVAL QUEUE -->
            <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden space-y-3">
                <div class="p-4 border-b border-borderLight bg-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                        <h3 class="font-bold text-sm text-textMain flex items-center gap-2">
                            <i data-lucide="arrow-left-right" class="w-4 h-4 text-primary"></i> Daftar Permintaan & Otorisasi Transfer Stok
                        </h3>
                        <p class="text-xs text-textMuted mt-0.5">Semua permintaan restock dari meja kasir memerlukan verifikasi & persetujuan Petugas Gudang / APJ.</p>
                    </div>
                    <button onclick="App.openTransferStockModal()" class="px-3.5 py-1.5 bg-primary text-white rounded-lg text-xs font-bold hover:bg-primary/90">
                        + Buat Permintaan Baru
                    </button>
                </div>

                <div class="overflow-x-auto table-container">
                    <table class="w-full text-left text-sm whitespace-nowrap">
                        <thead class="text-textMuted bg-slate-50 uppercase text-xs border-b border-borderLight">
                            <tr>
                                <th class="px-5 py-3 font-medium">No. Request</th>
                                <th class="px-5 py-3 font-medium">Waktu Pengajuan</th>
                                <th class="px-5 py-3 font-medium">Obat & Sediaan</th>
                                <th class="px-5 py-3 font-medium text-center">Arah Mutasi</th>
                                <th class="px-5 py-3 font-medium text-right">Jumlah (Qty)</th>
                                <th class="px-5 py-3 font-medium">Pemohon</th>
                                <th class="px-5 py-3 font-medium text-center">Status</th>
                                <th class="px-5 py-3 font-medium">Penyetuju / Catatan</th>
                                <th class="px-5 py-3 font-medium text-center">Aksi Otorisasi</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y border-borderLight">
                            ${transferRequests.length === 0 ? `
                                <tr><td colspan="9" class="px-6 py-12 text-center text-textMuted text-xs">
                                    Belum ada riwayat permintaan transfer stok.
                                </td></tr>
                            ` : transferRequests.map(req => {
                                const isPending = req.status === 'Pending Approval';
                                const isApproved = req.status === 'Approved';
                                const isRejected = req.status === 'Rejected';
                                const statusBadge = isPending 
                                    ? `<span class="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 animate-pulse">Menunggu Approval</span>`
                                    : isApproved 
                                    ? `<span class="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">Disetujui (Selesai)</span>`
                                    : `<span class="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">Ditolak</span>`;

                                return `
                                <tr class="hover:bg-slate-50 transition-colors">
                                    <td class="px-5 py-3 font-mono font-bold text-primary">${req.requestNo}</td>
                                    <td class="px-5 py-3 text-xs text-textMuted">${Utils.formatDateTime(req.requestedAt)}</td>
                                    <td class="px-5 py-3">
                                        <div class="font-bold text-textMain">${req.productName}</div>
                                        <span class="text-[10px] font-mono text-textMuted">${req.sku}</span>
                                    </td>
                                    <td class="px-5 py-3 text-center">
                                        <span class="px-2 py-0.5 rounded text-[11px] font-bold ${req.direction === 'GUDANG_TO_POS' ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-purple-50 text-purple-700 border border-purple-200'}">
                                            ${req.direction === 'GUDANG_TO_POS' ? 'Gudang ➔ POS' : 'POS ➔ Gudang'}
                                        </span>
                                    </td>
                                    <td class="px-5 py-3 text-right font-extrabold text-textMain">${req.qty} ${req.unit}</td>
                                    <td class="px-5 py-3 text-xs">
                                        <div class="font-medium">${req.requester}</div>
                                        <span class="text-[10px] text-textMuted">${req.requesterRole}</span>
                                    </td>
                                    <td class="px-5 py-3 text-center">${statusBadge}</td>
                                    <td class="px-5 py-3 text-xs max-w-[200px] truncate" title="${req.rejectionReason || req.notes || req.approvedBy || '-'}">
                                        ${isApproved ? `<div class="text-emerald-800 font-medium">✓ ${req.approvedBy}</div>` : ''}
                                        ${isRejected ? `<div class="text-danger font-medium">✕ Alasan: ${req.rejectionReason}</div>` : ''}
                                        <div class="text-[10px] text-textMuted">${req.notes || '-'}</div>
                                    </td>
                                    <td class="px-5 py-3 text-center">
                                        ${isPending ? (isApprover ? `
                                            <div class="flex items-center justify-center gap-1.5">
                                                <button onclick="App.approveTransferRequest('${req.id}')" class="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all flex items-center gap-1" title="Setujui & Serahkan Barang">
                                                    <i data-lucide="check" class="w-3.5 h-3.5"></i> Setujui
                                                </button>
                                                <button onclick="App.openRejectTransferModal('${req.id}')" class="px-2 py-1 bg-rose-100 hover:bg-rose-200 text-rose-800 rounded-lg text-xs font-bold transition-all" title="Tolak Permintaan">
                                                    <i data-lucide="x" class="w-3.5 h-3.5"></i> Tolak
                                                </button>
                                            </div>
                                        ` : `
                                            <span class="text-xs text-amber-700 font-medium italic">Menunggu Petugas Gudang</span>
                                        `) : `
                                            <span class="text-xs text-textMuted font-mono">Selesai</span>
                                        `}
                                    </td>
                                </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
            `}
        `;
        lucide.createIcons();
    },

    // ---- Transfer Stok Gudang ⇄ POS Modal & Handlers ----
    openTransferStockModal(prefillSku = null) {
        const products = InventoryService.getAllProducts();
        if (products.length === 0) {
            UI.showToast("Belum ada data produk di katalog!", "warning");
            return;
        }
        const initialSku = prefillSku || products[0].sku;
        const selectedProd = products.find(p => p.sku === initialSku) || products[0];

        const isApprover = ['Super Admin', 'Apoteker Penanggung Jawab (APJ)', 'Apoteker Pendamping', 'Petugas Gudang', 'Admin', 'Kepala Gudang'].includes(this.state.currentUser?.role);

        const container = document.getElementById('modal-container');
        container.innerHTML = `
            <div class="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden transform scale-95 transition-transform duration-200" id="modal-content">
                <div class="p-5 bg-gradient-to-r from-primary to-blue-700 text-white flex justify-between items-center">
                    <div>
                        <h3 class="text-base font-bold flex items-center gap-2">
                            <i data-lucide="arrow-left-right" class="w-5 h-5"></i> ${isApprover ? 'Transfer Stok (Gudang ⇄ Etalase POS)' : 'Ajukan Permintaan Restock Etalase Kasir'}
                        </h3>
                        <p class="text-xs text-blue-100 mt-0.5">
                            ${isApprover ? 'Direct Transfer stok seketika antar Gudang Utama dan Depo Kasir' : 'Permintaan akan dikirimkan ke Petugas Gudang / APJ untuk diverifikasi & diserahkan'}
                        </p>
                    </div>
                    <button type="button" onclick="document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none')" class="text-white/80 hover:text-white">
                        <i data-lucide="x" class="w-5 h-5"></i>
                    </button>
                </div>

                <form id="transfer-stock-form" class="p-6 space-y-4" onsubmit="event.preventDefault(); App.submitTransferStock();">
                    <!-- Arah Transfer -->
                    <div>
                        <label class="block text-xs font-bold text-textMain uppercase tracking-wider mb-2">Arah Mutasi / Transfer <span class="text-danger">*</span></label>
                        <div class="grid grid-cols-2 gap-3">
                            <label class="relative flex flex-col p-3 border-2 border-primary bg-primary/5 rounded-xl cursor-pointer hover:bg-primary/10 transition-all text-xs" id="label-dir-g2p">
                                <div class="flex items-center justify-between mb-1">
                                    <span class="font-bold text-primary flex items-center gap-1.5">
                                        <i data-lucide="arrow-right-circle" class="w-4 h-4"></i> Gudang ➔ POS
                                    </span>
                                    <input type="radio" name="transfer_direction" value="GUDANG_TO_POS" checked onchange="App.handleTransferDirectionChange(this.value)" class="text-primary focus:ring-primary">
                                </div>
                                <span class="text-[11px] text-textMuted">Restock etalase kasir untuk penjualan</span>
                            </label>
                            <label class="relative flex flex-col p-3 border-2 border-borderLight rounded-xl cursor-pointer hover:bg-slate-50 transition-all text-xs" id="label-dir-p2g">
                                <div class="flex items-center justify-between mb-1">
                                    <span class="font-bold text-textMain flex items-center gap-1.5">
                                        <i data-lucide="arrow-left-circle" class="w-4 h-4"></i> POS ➔ Gudang
                                    </span>
                                    <input type="radio" name="transfer_direction" value="POS_TO_GUDANG" onchange="App.handleTransferDirectionChange(this.value)" class="text-primary focus:ring-primary">
                                </div>
                                <span class="text-[11px] text-textMuted">Retur sisa stok etalase kembali ke gudang</span>
                            </label>
                        </div>
                    </div>

                    <!-- Product Selection -->
                    <div>
                        <label class="block text-xs font-bold text-textMain uppercase tracking-wider mb-1.5">Pilih Obat / Produk <span class="text-danger">*</span></label>
                        <select id="transfer-sku" onchange="App.handleTransferProductChange(this.value)" class="w-full px-3 py-2.5 border border-borderLight rounded-xl text-sm bg-white font-medium focus:ring-1 focus:ring-primary focus:border-primary" required>
                            ${products.map(p => `
                                <option value="${p.sku}" ${p.sku === selectedProd.sku ? 'selected' : ''}>
                                    ${p.sku} - ${p.name} [Gudang: ${p.stock} | POS: ${p.posStock} ${p.unit}]
                                </option>
                            `).join('')}
                        </select>
                    </div>

                    <!-- Realtime Stock Display Box -->
                    <div id="transfer-stock-status-box" class="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
                        <div class="text-xs font-semibold text-textMuted flex items-center justify-between">
                            <span>Status Stok Produk: <strong class="text-textMain" id="transfer-prod-name">${selectedProd.name}</strong></span>
                            <span class="text-[11px] font-mono bg-white px-2 py-0.5 rounded border border-borderLight" id="transfer-prod-sku">${selectedProd.sku}</span>
                        </div>
                        <div class="grid grid-cols-2 gap-3 pt-1">
                            <div class="bg-blue-50 border border-blue-200 rounded-lg p-2.5 text-center">
                                <div class="text-[10px] uppercase font-bold text-blue-700 tracking-wider">Stok Gudang Utama</div>
                                <div class="text-xl font-extrabold text-blue-900 mt-0.5" id="transfer-wh-stock">${selectedProd.stock} <span class="text-xs font-normal">${selectedProd.unit}</span></div>
                            </div>
                            <div class="bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 text-center">
                                <div class="text-[10px] uppercase font-bold text-emerald-700 tracking-wider">Stok Etalase Kasir (POS)</div>
                                <div class="text-xl font-extrabold text-emerald-900 mt-0.5" id="transfer-pos-stock">${selectedProd.posStock} <span class="text-xs font-normal">${selectedProd.unit}</span></div>
                            </div>
                        </div>
                    </div>

                    <!-- Transfer Qty & Notes -->
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block text-xs font-bold text-textMain uppercase tracking-wider mb-1">Jumlah Qty <span class="text-danger">*</span></label>
                            <div class="relative">
                                <input type="number" min="1" id="transfer-qty" value="1" class="w-full px-3 py-2 border-2 border-primary rounded-xl text-sm font-bold text-textMain focus:outline-none" required>
                                <span class="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-textMuted" id="transfer-unit-label">${selectedProd.unit}</span>
                            </div>
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-textMain uppercase tracking-wider mb-1">Pemohon / Petugas</label>
                            <input type="text" value="${this.state.currentUser ? this.state.currentUser.name + ' (' + this.state.currentUser.role + ')' : 'Petugas'}" disabled class="w-full px-3 py-2 border border-borderLight rounded-xl text-xs bg-slate-100 text-textMuted font-medium">
                        </div>
                    </div>

                    <div>
                        <label class="block text-xs font-bold text-textMain uppercase tracking-wider mb-1">Catatan / Keterangan Kebutuhan</label>
                        <input type="text" id="transfer-notes" placeholder="e.g. Stok etalase habis untuk resep pasien siang" class="w-full px-3 py-2 border border-borderLight rounded-xl text-sm bg-white focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary">
                    </div>

                    <div class="flex justify-end gap-3 pt-3 border-t border-borderLight">
                        <button type="button" onclick="document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none')" class="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-textMain rounded-xl text-xs font-semibold">Batal</button>
                        <button type="submit" class="px-5 py-2.5 bg-primary hover:bg-primary/90 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md">
                            <i data-lucide="${isApprover ? 'check-circle' : 'send'}" class="w-4 h-4"></i> ${isApprover ? 'Eksekusi Direct Transfer' : 'Kirim Permintaan Transfer'}
                        </button>
                    </div>
                </form>
            </div>
        `;
        container.classList.remove('opacity-0', 'pointer-events-none');
        setTimeout(() => {
            document.getElementById('modal-content').classList.remove('scale-95');
            lucide.createIcons();
        }, 10);
    },

    handleTransferProductChange(sku) {
        const p = InventoryService.getProduct(sku);
        if (!p) return;
        const nameEl = document.getElementById('transfer-prod-name');
        const skuEl = document.getElementById('transfer-prod-sku');
        const whStockEl = document.getElementById('transfer-wh-stock');
        const posStockEl = document.getElementById('transfer-pos-stock');
        const unitEl = document.getElementById('transfer-unit-label');
        if (nameEl) nameEl.textContent = p.name;
        if (skuEl) skuEl.textContent = p.sku;
        if (whStockEl) whStockEl.innerHTML = `${p.stock} <span class="text-xs font-normal">${p.unit}</span>`;
        if (posStockEl) posStockEl.innerHTML = `${p.posStock} <span class="text-xs font-normal">${p.unit}</span>`;
        if (unitEl) unitEl.textContent = p.unit;
    },

    handleTransferDirectionChange(direction) {
        const labelG2P = document.getElementById('label-dir-g2p');
        const labelP2G = document.getElementById('label-dir-p2g');
        if (direction === 'GUDANG_TO_POS') {
            if (labelG2P) labelG2P.className = 'relative flex flex-col p-3 border-2 border-primary bg-primary/5 rounded-xl cursor-pointer hover:bg-primary/10 transition-all text-xs';
            if (labelP2G) labelP2G.className = 'relative flex flex-col p-3 border-2 border-borderLight rounded-xl cursor-pointer hover:bg-slate-50 transition-all text-xs';
        } else {
            if (labelG2P) labelG2P.className = 'relative flex flex-col p-3 border-2 border-borderLight rounded-xl cursor-pointer hover:bg-slate-50 transition-all text-xs';
            if (labelP2G) labelP2G.className = 'relative flex flex-col p-3 border-2 border-primary bg-primary/5 rounded-xl cursor-pointer hover:bg-primary/10 transition-all text-xs';
        }
    },

    submitTransferStock() {
        const sku = document.getElementById('transfer-sku')?.value;
        const dirRadio = document.querySelector('input[name="transfer_direction"]:checked');
        const direction = dirRadio ? dirRadio.value : 'GUDANG_TO_POS';
        const qty = Number(document.getElementById('transfer-qty')?.value) || 0;
        const notes = document.getElementById('transfer-notes')?.value.trim();
        const requester = this.state.currentUser ? this.state.currentUser.name : 'Kasir Farmasi';
        const requesterRole = this.state.currentUser ? this.state.currentUser.role : 'Petugas Kasir';

        const result = InventoryService.createTransferRequest({
            sku,
            direction,
            qty,
            notes,
            requester,
            requesterRole
        });

        if (!result.success) {
            UI.showToast(result.message, 'error');
            return;
        }

        UI.showToast(result.message, 'success');
        document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none');

        // Refresh views
        if (document.getElementById('view-inv-stock')?.classList.contains('active')) {
            this.renderStockOverview();
        }
        if (document.getElementById('view-pos-cashier')?.classList.contains('active')) {
            this.renderPOSCashier();
        }
        if (document.getElementById('view-inv-move')?.classList.contains('active')) {
            this.renderStockMovement();
        }
        if (document.getElementById('view-dashboard')?.classList.contains('active')) {
            this.renderDashboard();
        }
    },

    approveTransferRequest(id) {
        const result = InventoryService.approveTransferRequest(id, this.state.currentUser);
        if (result.success) {
            UI.showToast(result.message, 'success');
            if (document.getElementById('view-inv-stock')?.classList.contains('active')) {
                this.renderStockOverview();
            }
            if (document.getElementById('view-dashboard')?.classList.contains('active')) {
                this.renderDashboard();
            }
        } else {
            UI.showToast(result.message, 'error');
        }
    },

    openRejectTransferModal(id) {
        const container = document.getElementById('modal-container');
        container.innerHTML = `
            <div class="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden transform scale-95 transition-transform duration-200" id="modal-content">
                <div class="p-5 bg-rose-600 text-white flex justify-between items-center">
                    <h3 class="text-base font-bold flex items-center gap-2">
                        <i data-lucide="alert-triangle" class="w-5 h-5"></i> Tolak Permintaan Transfer Stok
                    </h3>
                    <button type="button" onclick="document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none')" class="text-white/80 hover:text-white">
                        <i data-lucide="x" class="w-5 h-5"></i>
                    </button>
                </div>
                <form class="p-6 space-y-4" onsubmit="event.preventDefault(); App.submitRejectTransfer('${id}');">
                    <p class="text-xs text-textMuted">Tuliskan alasan penolakan permintaan mutasi stok ini agar pemohon (kasir) mengetahui penyebabnya:</p>
                    <div>
                        <label class="block text-xs font-bold text-textMain uppercase mb-1">Alasan Penolakan <span class="text-danger">*</span></label>
                        <textarea id="reject-transfer-reason" required rows="3" class="w-full p-3 border border-borderLight rounded-xl text-xs focus:ring-1 focus:ring-rose-500 focus:outline-none" placeholder="e.g. Stok fisik gudang sedang dalam karantina / fisik belum cukup"></textarea>
                    </div>
                    <div class="flex justify-end gap-2 pt-2">
                        <button type="button" onclick="document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none')" class="px-4 py-2 bg-slate-100 text-textMain rounded-xl text-xs font-semibold">Batal</button>
                        <button type="submit" class="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold">Konfirmasi Tolak</button>
                    </div>
                </form>
            </div>
        `;
        container.classList.remove('opacity-0', 'pointer-events-none');
        setTimeout(() => {
            document.getElementById('modal-content').classList.remove('scale-95');
            lucide.createIcons();
        }, 10);
    },

    submitRejectTransfer(id) {
        const reason = document.getElementById('reject-transfer-reason')?.value.trim();
        if (!reason) {
            UI.showToast('Alasan penolakan wajib diisi!', 'warning');
            return;
        }

        const result = InventoryService.rejectTransferRequest(id, this.state.currentUser, reason);
        if (result.success) {
            UI.showToast(result.message, 'success');
            document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none');
            if (document.getElementById('view-inv-stock')?.classList.contains('active')) {
                this.renderStockOverview();
            }
            if (document.getElementById('view-dashboard')?.classList.contains('active')) {
                this.renderDashboard();
            }
        } else {
            UI.showToast(result.message, 'error');
        }
    },

    openAdjustmentModal() {
        const products = InventoryService.getAllProducts();
        const container = document.getElementById('modal-container');

        container.innerHTML = `
            <div class="bg-white rounded-xl shadow-xl w-full max-w-md transform scale-95 transition-transform duration-200" id="modal-content">
                <div class="p-6">
                    <h3 class="text-lg font-bold text-textMain mb-2">Penyesuaian Stok (Stock Adjustment)</h3>
                    <p class="text-xs text-textMuted mb-4">Catat selisih stock opname, barang rusak/pecah, atau retur obat.</p>
                    <form id="adj-form" class="space-y-4" onsubmit="event.preventDefault(); App.saveStockAdjustment();">
                        <div>
                            <label class="block text-xs font-medium text-textMuted mb-1">Pilih Produk / Obat <span class="text-danger">*</span></label>
                            <select id="adj-sku" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm bg-white" required>
                                ${products.map(p => `<option value="${p.sku}">${p.sku} - ${p.name} (Gudang: ${p.stock} | POS: ${p.posStock} ${p.unit})</option>`).join('')}
                            </select>
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">Jenis Penyesuaian</label>
                                <select id="adj-type" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm bg-white">
                                    <option value="plus">Penambahan (+)</option>
                                    <option value="minus">Pengurangan (-)</option>
                                </select>
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">Jumlah Perubahan <span class="text-danger">*</span></label>
                                <input type="number" min="1" id="adj-qty" value="1" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm font-bold" required>
                            </div>
                        </div>
                        <div>
                            <label class="block text-xs font-medium text-textMuted mb-1">Alasan Penyesuaian <span class="text-danger">*</span></label>
                            <select id="adj-reason-select" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm bg-white mb-2" onchange="if(this.value!=='Lainnya') document.getElementById('adj-note').value=this.value;">
                                <option value="Hasil Stock Opname Bulanan">Hasil Stock Opname Bulanan</option>
                                <option value="Barang Rusak / Pecah di Gudang">Barang Rusak / Pecah di Gudang</option>
                                <option value="Retur ke Distributor / PBF">Retur ke Distributor / PBF</option>
                                <option value="Bonus / Ekstra Barang dari PBF">Bonus / Ekstra Barang dari PBF</option>
                                <option value="Lainnya">Lainnya (Ketik Manual)</option>
                            </select>
                            <input type="text" id="adj-note" value="Hasil Stock Opname Bulanan" placeholder="Catatan detail alasan..." class="w-full px-3 py-2 border border-borderLight rounded-md text-sm">
                        </div>
                        <div class="flex justify-end gap-3 pt-2">
                            <button type="button" onclick="document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none')" class="px-4 py-2 bg-slate-100 text-textMain rounded-md text-sm font-medium">Cancel</button>
                            ${(this.hasPermission('STOCK_ADJUST') || this.state.currentUser?.role === 'Apoteker Penanggung Jawab (APJ)' || this.state.currentUser?.role === 'Super Admin') ? `
                            <button type="submit" class="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-md text-sm font-medium">Simpan Mutasi ADJ</button>
                            ` : `
                            <button type="button" disabled class="px-4 py-2 bg-amber-500 text-white rounded-md opacity-50 cursor-not-allowed text-sm font-medium" title="Akses Ditolak">Simpan Mutasi ADJ</button>
                            `}
                        </div>
                    </form>
                </div>
            </div>
        `;
        container.classList.remove('opacity-0', 'pointer-events-none');
        setTimeout(() => document.getElementById('modal-content').classList.remove('scale-95'), 10);
    },

    saveStockAdjustment() {
        const allowed = ['Apoteker Penanggung Jawab (APJ)', 'Apoteker Pendamping', 'Petugas Gudang', 'Super Admin', 'Admin'];
        if (!this.state.currentUser || !allowed.includes(this.state.currentUser.role)) {
            UI.showToast("Akses Ditolak: Anda tidak memiliki wewenang untuk melakukan stock opname / penyesuaian!", "error");
            return;
        }
        const sku = document.getElementById('adj-sku').value;
        const product = InventoryService.getProduct(sku);
        if (!product) return;

        const type = document.getElementById('adj-type').value;
        const rawQty = Number(document.getElementById('adj-qty').value) || 0;
        const deltaQty = type === 'minus' ? -rawQty : rawQty;
        const note = document.getElementById('adj-note').value.trim() || 'Penyesuaian Stok Manual';

        InventoryService.addMovement({
            sku: product.sku,
            productName: product.name,
            type: 'ADJ',
            qty: deltaQty,
            unit: product.unit || 'Box',
            refType: 'Adjustment',
            refNumber: `ADJ-${new Date().getFullYear()}${String(new Date().getMonth()+1).padStart(2,'0')}-${Math.floor(100 + Math.random()*900)}`,
            note: note,
            date: new Date().toISOString(),
            operator: this.state.currentUser ? this.state.currentUser.name : 'Admin Apotek'
        });

        UI.showToast(`Penyesuaian stok ${product.name} berhasil disimpan!`, 'success');
        document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none');
        this.renderStockOverview();
    },

    applyMoveFilters() {
        const searchEl = document.getElementById('move-filter-search');
        const typeEl = document.getElementById('move-filter-type');
        if (searchEl) this.state.moveFilters.search = searchEl.value.toLowerCase();
        if (typeEl) this.state.moveFilters.type = typeEl.value;
        this.renderStockMovement();
    },
    clearMoveFilters() {
        const searchEl = document.getElementById('move-filter-search');
        const typeEl = document.getElementById('move-filter-type');
        if (searchEl) searchEl.value = '';
        if (typeEl) typeEl.value = '';
        this.state.moveFilters = { search: '', type: '' };
        this.renderStockMovement();
    },

    renderStockMovement() {
        const container = document.getElementById('view-inv-move');
        let movements = InventoryService.getAllMovements();

        const f = this.state.moveFilters;
        if (f.search) {
            movements = movements.filter(m => m.productName.toLowerCase().includes(f.search) || m.sku.toLowerCase().includes(f.search) || (m.refNumber || '').toLowerCase().includes(f.search));
        }
        if (f.type) {
            movements = movements.filter(m => m.type === f.type);
        }

        movements.sort((a, b) => new Date(b.date) - new Date(a.date));

        const getTypeBadge = (type) => {
            switch(type) {
                case 'IN': return `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-success/10 text-success">Stock In (Gudang)</span>`;
                case 'OUT': return `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-danger/10 text-danger">Stock Out (Gudang)</span>`;
                case 'OUT_POS':
                case 'OUT (Penjualan Kasir)': return `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-100 text-purple-700">Penjualan POS</span>`;
                case 'TRANSFER_TO_POS': return `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 text-blue-700">Gudang ➔ POS</span>`;
                case 'TRANSFER_TO_GUDANG': return `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">POS ➔ Gudang</span>`;
                case 'ADJ': return `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-warning/10 text-warning">Adjustment</span>`;
                default: return `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">${type}</span>`;
            }
        };

        const allMovements = InventoryService.getAllMovements();
        const totalIn = allMovements.filter(m => m.type === 'IN').reduce((s, m) => s + (m.qty || 0), 0);
        const totalOutGudang = allMovements.filter(m => m.type === 'OUT').reduce((s, m) => s + (m.qty || 0), 0);
        const totalPosSold = allMovements.filter(m => m.type === 'OUT_POS' || m.type === 'OUT (Penjualan Kasir)').reduce((s, m) => s + (m.qty || 0), 0);
        const totalTransfers = allMovements.filter(m => m.type === 'TRANSFER_TO_POS' || m.type === 'TRANSFER_TO_GUDANG').length;

        container.innerHTML = `
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 class="text-2xl font-bold">Stock Movement & Mutasi</h2>
                    <p class="text-textMuted text-sm mt-1">Lacak seluruh riwayat penerimaan, pengeluaran, mutasi antar-depo, dan penjualan kasir.</p>
                </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div class="bg-bgCard p-5 rounded-xl border border-borderLight shadow-sm flex items-center">
                    <div class="w-12 h-12 rounded-full bg-success/10 text-success flex items-center justify-center mr-4"><i data-lucide="arrow-down-to-line"></i></div>
                    <div>
                        <p class="text-xs text-textMuted font-medium uppercase tracking-wider mb-1">Total Stock In</p>
                        <p class="text-2xl font-bold text-textMain">${totalIn} units</p>
                    </div>
                </div>
                <div class="bg-bgCard p-5 rounded-xl border border-borderLight shadow-sm flex items-center">
                    <div class="w-12 h-12 rounded-full bg-danger/10 text-danger flex items-center justify-center mr-4"><i data-lucide="arrow-up-from-line"></i></div>
                    <div>
                        <p class="text-xs text-textMuted font-medium uppercase tracking-wider mb-1">Out (Gudang)</p>
                        <p class="text-2xl font-bold text-textMain">${totalOutGudang} units</p>
                    </div>
                </div>
                <div class="bg-bgCard p-5 rounded-xl border border-borderLight shadow-sm flex items-center">
                    <div class="w-12 h-12 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center mr-4"><i data-lucide="shopping-bag"></i></div>
                    <div>
                        <p class="text-xs text-textMuted font-medium uppercase tracking-wider mb-1">Terjual di POS</p>
                        <p class="text-2xl font-bold text-purple-700">${totalPosSold} units</p>
                    </div>
                </div>
                <div class="bg-bgCard p-5 rounded-xl border border-borderLight shadow-sm flex items-center">
                    <div class="w-12 h-12 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center mr-4"><i data-lucide="arrow-left-right"></i></div>
                    <div>
                        <p class="text-xs text-textMuted font-medium uppercase tracking-wider mb-1">Total Mutasi Depo</p>
                        <p class="text-2xl font-bold text-blue-700">${totalTransfers} kali</p>
                    </div>
                </div>
            </div>

            <div class="bg-bgCard border border-borderLight rounded-xl p-4 shadow-sm">
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label class="block text-xs font-medium text-textMuted mb-1">Search</label>
                        <div class="relative">
                            <i data-lucide="search" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-textMuted"></i>
                            <input type="text" id="move-filter-search" value="${f.search}" placeholder="Product, SKU, Reference..." class="w-full pl-9 pr-3 py-2 border border-borderLight rounded-md text-sm focus:outline-none focus:ring-primary focus:border-primary" onkeyup="if(event.key==='Enter')App.applyMoveFilters()">
                        </div>
                    </div>
                    <div>
                        <label class="block text-xs font-medium text-textMuted mb-1">Jenis Pergerakan</label>
                        <select id="move-filter-type" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm focus:outline-none focus:ring-primary focus:border-primary bg-white">
                            <option value="">Semua Jenis</option>
                            <option value="IN" ${f.type === 'IN' ? 'selected' : ''}>Stock In (Penerimaan)</option>
                            <option value="OUT" ${f.type === 'OUT' ? 'selected' : ''}>Stock Out (Gudang)</option>
                            <option value="OUT_POS" ${f.type === 'OUT_POS' ? 'selected' : ''}>Penjualan POS (Kasir)</option>
                            <option value="TRANSFER_TO_POS" ${f.type === 'TRANSFER_TO_POS' ? 'selected' : ''}>Transfer: Gudang ➔ POS</option>
                            <option value="TRANSFER_TO_GUDANG" ${f.type === 'TRANSFER_TO_GUDANG' ? 'selected' : ''}>Retur: POS ➔ Gudang</option>
                            <option value="ADJ" ${f.type === 'ADJ' ? 'selected' : ''}>Adjustment (Opname)</option>
                        </select>
                    </div>
                    <div class="flex items-end gap-2">
                        <button onclick="App.applyMoveFilters()" class="flex-1 px-4 py-2 bg-slate-100 border border-borderLight text-textMain rounded-md hover:bg-slate-200 text-sm font-medium transition-colors">Filter</button>
                        <button onclick="App.clearMoveFilters()" class="px-3 py-2 text-textMuted hover:text-textMain text-sm transition-colors" title="Clear"><i data-lucide="x" class="w-4 h-4"></i></button>
                    </div>
                </div>
            </div>

            <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                <div class="overflow-x-auto table-container">
                    <table class="w-full text-left text-sm whitespace-nowrap">
                        <thead class="text-textMuted bg-slate-50 uppercase text-xs">
                            <tr>
                                <th class="px-5 py-4 font-medium">Date</th>
                                <th class="px-5 py-4 font-medium text-center">Type</th>
                                <th class="px-5 py-4 font-medium">SKU</th>
                                <th class="px-5 py-4 font-medium">Product</th>
                                <th class="px-5 py-4 font-medium text-right">Qty</th>
                                <th class="px-5 py-4 font-medium">Unit</th>
                                <th class="px-5 py-4 font-medium">Reference</th>
                                <th class="px-5 py-4 font-medium">Note</th>
                                <th class="px-5 py-4 font-medium">Operator</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y border-borderLight">
                            ${movements.length === 0 ? `
                                <tr><td colspan="9" class="px-6 py-12 text-center text-textMuted">
                                    <div class="inline-flex items-center justify-center w-14 h-14 rounded-full bg-slate-100 text-slate-400 mb-3"><i data-lucide="arrow-right-left" class="w-7 h-7"></i></div>
                                    <p class="font-medium text-textMain mb-1">No movement records found</p>
                                    <p class="text-sm">Try adjusting your filters.</p>
                                </td></tr>
                            ` : movements.map(m => {
                                let qtyColor = 'text-slate-700';
                                let sign = '';
                                if (m.type === 'IN') { qtyColor = 'text-success font-bold'; sign = '+'; }
                                else if (m.type === 'OUT' || m.type === 'OUT_POS' || m.type === 'OUT (Penjualan Kasir)') { qtyColor = 'text-danger font-bold'; sign = '-'; }
                                else if (m.type === 'TRANSFER_TO_POS') { qtyColor = 'text-blue-700 font-bold'; sign = '➔ POS '; }
                                else if (m.type === 'TRANSFER_TO_GUDANG') { qtyColor = 'text-amber-700 font-bold'; sign = '➔ GUDANG '; }
                                else if (m.type === 'ADJ') { qtyColor = 'text-warning font-bold'; sign = m.qty >= 0 ? '+' : ''; }

                                return `
                                <tr class="hover:bg-slate-50 transition-colors">
                                    <td class="px-5 py-3 text-sm">${Utils.formatDateTime(m.date)}</td>
                                    <td class="px-5 py-3 text-center">${getTypeBadge(m.type)}</td>
                                    <td class="px-5 py-3 font-medium text-primary">${m.sku}</td>
                                    <td class="px-5 py-3 font-medium">${m.productName}</td>
                                    <td class="px-5 py-3 text-right ${qtyColor}">${sign}${Math.abs(m.qty)}</td>
                                    <td class="px-5 py-3 text-textMuted">${m.unit || 'Pcs'}</td>
                                    <td class="px-5 py-3">
                                        <div class="text-xs text-textMuted">${m.refType || '-'}</div>
                                        <div class="font-medium text-sm">${m.refNumber || '-'}</div>
                                    </td>
                                    <td class="px-5 py-3 text-sm text-textMuted max-w-[220px] truncate" title="${Utils.sanitize(m.note)}">${m.note || '-'}</td>
                                    <td class="px-5 py-3 text-sm text-textMuted">${m.operator}</td>
                                </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        lucide.createIcons();
    },

    renderExpiryMonitoring() {
        const container = document.getElementById('view-inv-exp');
        const allItems = InventoryService.getExpiryItems(180);
        const expired = allItems.filter(i => i.severity === 'expired');
        const critical = allItems.filter(i => i.severity === 'critical');
        const warning = allItems.filter(i => i.severity === 'warning');
        const safe = allItems.filter(i => i.severity === 'safe');

        const getSeverityBadge = (severity, daysLeft) => {
            switch(severity) {
                case 'expired': return `<span class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-danger/10 text-danger">Expired</span>`;
                case 'critical': return `<span class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-danger/10 text-danger">${daysLeft}d left</span>`;
                case 'warning': return `<span class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-warning/10 text-warning">${daysLeft}d left</span>`;
                default: return `<span class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-success/10 text-success">${daysLeft}d left</span>`;
            }
        };

        const renderExpiryRow = (item) => {
            const rowBg = item.severity === 'expired' ? 'bg-red-50/50' : item.severity === 'critical' ? 'bg-red-50/30' : '';
            return `
                <tr class="${rowBg} hover:bg-slate-50 transition-colors">
                    <td class="px-5 py-3 font-medium text-primary">${item.sku}</td>
                    <td class="px-5 py-3">
                        <div class="font-medium">${item.name}</div>
                        <div class="text-xs text-textMuted">${item.formulation} · ${item.unit}</div>
                    </td>
                    <td class="px-5 py-3 text-sm text-textMuted">${item.batch || '-'}</td>
                    <td class="px-5 py-3 text-sm font-medium">${Utils.formatDate(item.expiryDate)}</td>
                    <td class="px-5 py-3 text-center">${getSeverityBadge(item.severity, item.daysLeft)}</td>
                    <td class="px-5 py-3 text-right font-medium">${item.stock}</td>
                    <td class="px-5 py-3 text-right">${Utils.formatCurrency(item.stock * item.hna)}</td>
                    <td class="px-5 py-3 text-sm text-textMuted">${item.location || '-'}</td>
                </tr>
            `;
        };

        container.innerHTML = `
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 class="text-2xl font-bold">Expiry Monitoring</h2>
                    <p class="text-textMuted text-sm mt-1">Track product expiration dates and take action before products expire.</p>
                </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div class="bg-bgCard p-5 rounded-xl border ${expired.length > 0 ? 'border-danger/30 bg-red-50/30' : 'border-borderLight'} shadow-sm flex items-center">
                    <div class="w-12 h-12 rounded-full bg-danger/10 text-danger flex items-center justify-center mr-4"><i data-lucide="alert-octagon"></i></div>
                    <div>
                        <p class="text-xs text-textMuted font-medium uppercase tracking-wider mb-1">Expired</p>
                        <p class="text-2xl font-bold ${expired.length > 0 ? 'text-danger' : 'text-textMain'}">${expired.length}</p>
                    </div>
                </div>
                <div class="bg-bgCard p-5 rounded-xl border ${critical.length > 0 ? 'border-danger/20' : 'border-borderLight'} shadow-sm flex items-center">
                    <div class="w-12 h-12 rounded-full bg-danger/10 text-danger flex items-center justify-center mr-4"><i data-lucide="timer"></i></div>
                    <div>
                        <p class="text-xs text-textMuted font-medium uppercase tracking-wider mb-1">Critical (&le;30d)</p>
                        <p class="text-2xl font-bold text-textMain">${critical.length}</p>
                    </div>
                </div>
                <div class="bg-bgCard p-5 rounded-xl border border-borderLight shadow-sm flex items-center">
                    <div class="w-12 h-12 rounded-full bg-warning/10 text-warning flex items-center justify-center mr-4"><i data-lucide="clock"></i></div>
                    <div>
                        <p class="text-xs text-textMuted font-medium uppercase tracking-wider mb-1">Warning (&le;6mo)</p>
                        <p class="text-2xl font-bold text-textMain">${warning.length}</p>
                    </div>
                </div>
                <div class="bg-bgCard p-5 rounded-xl border border-borderLight shadow-sm flex items-center">
                    <div class="w-12 h-12 rounded-full bg-success/10 text-success flex items-center justify-center mr-4"><i data-lucide="shield-check"></i></div>
                    <div>
                        <p class="text-xs text-textMuted font-medium uppercase tracking-wider mb-1">Safe</p>
                        <p class="text-2xl font-bold text-textMain">${safe.length}</p>
                    </div>
                </div>
            </div>

            ${(expired.length > 0 || critical.length > 0) ? `
            <div class="bg-red-50 border border-red-200 text-red-800 p-4 rounded-lg flex items-start">
                <i data-lucide="alert-triangle" class="w-5 h-5 mr-3 mt-0.5 flex-shrink-0 text-red-500"></i>
                <div>
                    <h4 class="text-sm font-bold mb-1">Action Required</h4>
                    <p class="text-sm">${expired.length} product(s) have expired and ${critical.length} product(s) will expire within 30 days. Please take immediate action.</p>
                </div>
            </div>
            ` : ''}

            <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                <div class="p-4 border-b border-borderLight bg-slate-50 flex justify-between items-center">
                    <h3 class="font-semibold text-lg flex items-center"><i data-lucide="calendar-off" class="w-5 h-5 mr-2 text-primary"></i> All Products by Expiry Date</h3>
                    <span class="text-sm text-textMuted">${allItems.length} products tracked</span>
                </div>
                <div class="overflow-x-auto table-container">
                    <table class="w-full text-left text-sm whitespace-nowrap">
                        <thead class="text-textMuted bg-slate-50 uppercase text-xs">
                            <tr>
                                <th class="px-5 py-4 font-medium">SKU</th>
                                <th class="px-5 py-4 font-medium">Product Name</th>
                                <th class="px-5 py-4 font-medium">Batch</th>
                                <th class="px-5 py-4 font-medium">Expiry Date</th>
                                <th class="px-5 py-4 font-medium text-center">Status</th>
                                <th class="px-5 py-4 font-medium text-right">Stock</th>
                                <th class="px-5 py-4 font-medium text-right">At-Risk Value</th>
                                <th class="px-5 py-4 font-medium">Location</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y border-borderLight">
                            ${allItems.map(renderExpiryRow).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        lucide.createIcons();
    },

    // ============================================================
    // MASTER DATA — SUPPLIERS (PBF)
    // ============================================================
    renderSupplierMaster() {
        const container = document.getElementById('view-master-supp');
        let suppliers = SupplierService.getAllSuppliers();

        const f = this.state.suppFilters;
        if (f.search) {
            suppliers = suppliers.filter(s => s.name.toLowerCase().includes(f.search) || s.code.toLowerCase().includes(f.search) || s.pic.toLowerCase().includes(f.search));
        }

        container.innerHTML = `
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 class="text-2xl font-bold">Supplier Master (PBF)</h2>
                    <p class="text-textMuted text-sm mt-1">Kelola data Pedagang Besar Farmasi, izin SIPA/CDOB, dan kontak supplier.</p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <button onclick="ExportService.exportSuppliersToExcel()" class="px-4 py-2 bg-white border border-borderLight text-textMain rounded-md hover:bg-slate-50 flex items-center gap-2 text-sm font-medium shadow-sm transition-colors">
                        <i data-lucide="download" class="w-4 h-4"></i> Export
                    </button>
                    <button onclick="App.openSupplierModal()" class="px-4 py-2 bg-primary text-white rounded-md hover:bg-primaryHover flex items-center gap-2 text-sm font-medium shadow-sm transition-colors">
                        <i data-lucide="plus" class="w-4 h-4"></i> Add New Supplier
                    </button>
                </div>
            </div>

            <div class="bg-bgCard border border-borderLight rounded-xl p-4 shadow-sm">
                <div class="flex gap-3">
                    <div class="relative flex-1">
                        <i data-lucide="search" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-textMuted"></i>
                        <input type="text" id="supp-search" value="${f.search}" placeholder="Cari Kode PBF, Nama Supplier, PIC..." class="w-full pl-9 pr-3 py-2 border border-borderLight rounded-md text-sm focus:ring-1 focus:ring-primary focus:border-primary" onkeyup="App.state.suppFilters.search = this.value.toLowerCase(); if(event.key==='Enter')App.renderSupplierMaster();">
                    </div>
                    <button onclick="App.renderSupplierMaster()" class="px-4 py-2 bg-slate-100 border border-borderLight text-textMain rounded-md hover:bg-slate-200 text-sm font-medium">Search</button>
                </div>
            </div>

            <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                <div class="overflow-x-auto table-container">
                    <table class="w-full text-left text-sm whitespace-nowrap">
                        <thead class="text-textMuted bg-slate-50 uppercase text-xs">
                            <tr>
                                <th class="px-6 py-4 font-medium">Kode PBF</th>
                                <th class="px-6 py-4 font-medium">Nama Supplier / PBF</th>
                                <th class="px-6 py-4 font-medium">No. Izin PBF</th>
                                <th class="px-6 py-4 font-medium">PIC & Kontak</th>
                                <th class="px-6 py-4 font-medium">Termin Pembayaran</th>
                                <th class="px-6 py-4 font-medium text-center">Status</th>
                                <th class="px-6 py-4 font-medium text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y border-borderLight">
                            ${suppliers.map(s => `
                                <tr class="hover:bg-slate-50 transition-colors">
                                    <td class="px-6 py-4 font-mono font-medium text-primary">${s.code}</td>
                                    <td class="px-6 py-4">
                                        <div class="font-bold text-textMain">${s.name}</div>
                                        <div class="text-xs text-textMuted">${s.address || '-'}</div>
                                    </td>
                                    <td class="px-6 py-4 text-xs font-mono text-textMuted">${s.licenseNo || '-'}</td>
                                    <td class="px-6 py-4">
                                        <div class="font-medium">${s.pic || '-'}</div>
                                        <div class="text-xs text-textMuted">${s.phone} · ${s.email}</div>
                                    </td>
                                    <td class="px-6 py-4">${s.paymentTerms}</td>
                                    <td class="px-6 py-4 text-center">
                                        <span class="px-2.5 py-1 rounded-full text-xs font-medium ${s.status === 'Active' ? 'bg-success/10 text-success' : 'bg-slate-100 text-slate-600'}">${s.status}</span>
                                    </td>
                                    <td class="px-6 py-4 text-center">
                                        <div class="flex items-center justify-center gap-1.5">
                                            <button onclick="App.openSupplierModal('${s.id}')" class="p-1.5 text-textMuted hover:text-primary rounded hover:bg-primary/10 transition-colors" title="Edit"><i data-lucide="edit" class="w-4 h-4"></i></button>
                                            <button onclick="App.deleteSupplier('${s.id}')" class="p-1.5 text-textMuted hover:text-danger rounded hover:bg-danger/10 transition-colors" title="Delete"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                                        </div>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        lucide.createIcons();
    },

    openSupplierModal(id = null) {
        const supp = id ? SupplierService.getSupplier(id) : { name: '', code: '', licenseNo: '', pic: '', phone: '', email: '', address: '', paymentTerms: 'Net 30 Days', status: 'Active' };
        const container = document.getElementById('modal-container');
        
        container.innerHTML = `
            <div class="bg-white rounded-xl shadow-xl w-full max-w-lg transform scale-95 transition-transform duration-200" id="modal-content">
                <div class="p-6">
                    <h3 class="text-lg font-bold text-textMain mb-4">${id ? 'Edit Supplier' : 'Add New Supplier / PBF'}</h3>
                    <form id="supplier-form" class="space-y-4" onsubmit="event.preventDefault(); App.saveSupplier('${id || ''}');">
                        <div>
                            <label class="block text-xs font-medium text-textMuted mb-1">Nama PBF / Distributor <span class="text-danger">*</span></label>
                            <input type="text" id="supp-modal-name" value="${supp.name}" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm focus:ring-1 focus:ring-primary" required>
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">Kode PBF</label>
                                <input type="text" id="supp-modal-code" value="${supp.code}" placeholder="e.g. PBF-KFTD" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm focus:ring-1 focus:ring-primary">
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">No. Izin PBF / SIPA</label>
                                <input type="text" id="supp-modal-license" value="${supp.licenseNo}" placeholder="HK.02.01/..." class="w-full px-3 py-2 border border-borderLight rounded-md text-sm focus:ring-1 focus:ring-primary">
                            </div>
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">Nama PIC</label>
                                <input type="text" id="supp-modal-pic" value="${supp.pic}" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm focus:ring-1 focus:ring-primary">
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">No. Telp / WhatsApp</label>
                                <input type="text" id="supp-modal-phone" value="${supp.phone}" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm focus:ring-1 focus:ring-primary">
                            </div>
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">Email</label>
                                <input type="email" id="supp-modal-email" value="${supp.email}" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm focus:ring-1 focus:ring-primary">
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">Termin Pembayaran</label>
                                <select id="supp-modal-terms" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm bg-white">
                                    ${DemoData.paymentTerms.map(t => `<option value="${t}" ${t === supp.paymentTerms ? 'selected' : ''}>${t}</option>`).join('')}
                                </select>
                            </div>
                        </div>
                        <div>
                            <label class="block text-xs font-medium text-textMuted mb-1">Alamat Kantor / Gudang PBF</label>
                            <textarea id="supp-modal-address" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm focus:ring-1 focus:ring-primary h-20 resize-none">${supp.address}</textarea>
                        </div>
                        <div class="flex justify-end gap-3 pt-2">
                            <button type="button" onclick="document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none')" class="px-4 py-2 bg-slate-100 text-textMain rounded-md text-sm font-medium">Cancel</button>
                            <button type="submit" class="px-4 py-2 bg-primary text-white rounded-md text-sm font-medium">Save Supplier</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        container.classList.remove('opacity-0', 'pointer-events-none');
        setTimeout(() => document.getElementById('modal-content').classList.remove('scale-95'), 10);
    },

    saveSupplier(id) {
        const name = document.getElementById('supp-modal-name').value.trim();
        if (!name) return;

        const data = {
            name: name,
            code: document.getElementById('supp-modal-code').value.trim() || `PBF-${Date.now().toString().slice(-4)}`,
            licenseNo: document.getElementById('supp-modal-license').value.trim(),
            pic: document.getElementById('supp-modal-pic').value.trim(),
            phone: document.getElementById('supp-modal-phone').value.trim(),
            email: document.getElementById('supp-modal-email').value.trim(),
            paymentTerms: document.getElementById('supp-modal-terms').value,
            address: document.getElementById('supp-modal-address').value.trim(),
            status: 'Active'
        };

        if (id) {
            SupplierService.updateSupplier(id, data);
            UI.showToast('Supplier updated', 'success');
        } else {
            SupplierService.addSupplier(data);
            UI.showToast('Supplier added', 'success');
        }

        document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none');
        this.renderSupplierMaster();
    },

    deleteSupplier(id) {
        UI.showConfirmModal('Delete Supplier', 'Are you sure you want to delete this supplier?', 'Delete', () => {
            if (SupplierService.deleteSupplier(id)) {
                UI.showToast('Supplier deleted', 'success');
                this.renderSupplierMaster();
            }
        }, true);
    },

    // ============================================================
    // MASTER DATA — PRODUCT MASTER (Katalog Obat)
    // ============================================================
    renderProductMaster() {
        const container = document.getElementById('view-master-prod');
        let products = InventoryService.getAllProducts();

        const f = this.state.prodFilters;
        if (f.search) {
            products = products.filter(p => p.sku.toLowerCase().includes(f.search) || p.name.toLowerCase().includes(f.search));
        }
        if (f.category) {
            products = products.filter(p => p.category === f.category);
        }

        container.innerHTML = `
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 class="text-2xl font-bold">Product Master (Katalog Obat)</h2>
                    <p class="text-textMuted text-sm mt-1">Master data obat, formulasi, golongan, dan HNA standar farmasi.</p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <button onclick="ExportService.exportInventoryToExcel()" class="px-4 py-2 bg-white border border-borderLight text-textMain rounded-md hover:bg-slate-50 flex items-center gap-2 text-sm font-medium shadow-sm transition-colors">
                        <i data-lucide="download" class="w-4 h-4"></i> Export
                    </button>
                    <button onclick="App.openProductModal()" class="px-4 py-2 bg-primary text-white rounded-md hover:bg-primaryHover flex items-center gap-2 text-sm font-medium shadow-sm transition-colors">
                        <i data-lucide="plus" class="w-4 h-4"></i> Add New Product
                    </button>
                </div>
            </div>

            <div class="bg-bgCard border border-borderLight rounded-xl p-4 shadow-sm">
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div class="md:col-span-2">
                        <label class="block text-xs font-medium text-textMuted mb-1">Search</label>
                        <div class="relative">
                            <i data-lucide="search" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-textMuted"></i>
                            <input type="text" value="${f.search}" placeholder="Cari SKU, Nama Obat..." class="w-full pl-9 pr-3 py-2 border border-borderLight rounded-md text-sm focus:ring-1 focus:ring-primary" onkeyup="App.state.prodFilters.search = this.value.toLowerCase(); if(event.key==='Enter')App.renderProductMaster();">
                        </div>
                    </div>
                    <div>
                        <label class="block text-xs font-medium text-textMuted mb-1">Golongan / Kategori</label>
                        <select onchange="App.state.prodFilters.category = this.value; App.renderProductMaster();" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm bg-white">
                            <option value="">Semua Golongan</option>
                            ${DemoData.categories.map(c => `<option value="${c}" ${c === f.category ? 'selected' : ''}>${c}</option>`).join('')}
                        </select>
                    </div>
                </div>
            </div>

            <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                <div class="overflow-x-auto table-container">
                    <table class="w-full text-left text-sm whitespace-nowrap">
                        <thead class="text-textMuted bg-slate-50 uppercase text-xs">
                            <tr>
                                <th class="px-5 py-4 font-medium">SKU</th>
                                <th class="px-5 py-4 font-medium">Nama Produk / Obat</th>
                                <th class="px-5 py-4 font-medium">Formulasi</th>
                                <th class="px-5 py-4 font-medium">Golongan Obat</th>
                                <th class="px-5 py-4 font-medium">Satuan</th>
                                <th class="px-5 py-4 font-medium text-right">Min Stock</th>
                                <th class="px-5 py-4 font-medium text-right">HNA (Rp)</th>
                                <th class="px-5 py-4 font-medium">Lokasi Rak</th>
                                <th class="px-5 py-4 font-medium text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y border-borderLight">
                            ${products.map(p => `
                                <tr class="hover:bg-slate-50 transition-colors">
                                    <td class="px-5 py-3 font-mono font-medium text-primary">${p.sku}</td>
                                    <td class="px-5 py-3 font-bold text-textMain">${p.name}</td>
                                    <td class="px-5 py-3 text-textMuted">${p.formulation}</td>
                                    <td class="px-5 py-3">
                                        <span class="px-2 py-0.5 rounded-full text-xs font-medium ${p.category === 'Narkotika' ? 'bg-red-100 text-red-700' : p.category === 'OOT / Obat Keras' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'}">${p.category}</span>
                                    </td>
                                    <td class="px-5 py-3 text-textMuted">${p.unit}</td>
                                    <td class="px-5 py-3 text-right font-medium">${p.minStock}</td>
                                    <td class="px-5 py-3 text-right font-semibold">${Utils.formatCurrency(p.hna)}</td>
                                    <td class="px-5 py-3 text-sm text-textMuted">${p.location || '-'}</td>
                                    <td class="px-5 py-3 text-center">
                                        <div class="flex items-center justify-center gap-1.5">
                                            <button onclick="App.openProductModal('${p.sku}')" class="p-1.5 text-textMuted hover:text-primary rounded hover:bg-primary/10 transition-colors" title="Edit"><i data-lucide="edit" class="w-4 h-4"></i></button>
                                            <button onclick="App.deleteProductMaster('${p.sku}')" class="p-1.5 text-textMuted hover:text-danger rounded hover:bg-danger/10 transition-colors" title="Delete"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                                        </div>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        lucide.createIcons();
    },

    openProductModal(sku = null) {
        const prod = sku ? InventoryService.getProduct(sku) : { sku: `PRD-${String(InventoryService.getAllProducts().length + 1).padStart(3, '0')}`, name: '', formulation: 'Tablet', category: 'Obat Reguler', unit: 'Box', minStock: 20, hna: 0, location: 'Rak A-01' };
        const container = document.getElementById('modal-container');

        container.innerHTML = `
            <div class="bg-white rounded-xl shadow-xl w-full max-w-lg transform scale-95 transition-transform duration-200" id="modal-content">
                <div class="p-6">
                    <h3 class="text-lg font-bold text-textMain mb-4">${sku ? 'Edit Product' : 'Add New Product (Katalog)'}</h3>
                    <form id="product-form" class="space-y-4" onsubmit="event.preventDefault(); App.saveProductMaster('${sku || ''}');">
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">SKU / Kode <span class="text-danger">*</span></label>
                                <input type="text" id="prod-modal-sku" value="${prod.sku}" ${sku ? 'readonly' : ''} class="w-full px-3 py-2 border border-borderLight rounded-md text-sm font-mono focus:ring-1 focus:ring-primary" required>
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">Golongan Obat <span class="text-danger">*</span></label>
                                <select id="prod-modal-category" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm bg-white">
                                    ${DemoData.categories.map(c => `<option value="${c}" ${c === prod.category ? 'selected' : ''}>${c}</option>`).join('')}
                                </select>
                            </div>
                        </div>
                        <div>
                            <label class="block text-xs font-medium text-textMuted mb-1">Nama Produk / Obat <span class="text-danger">*</span></label>
                            <input type="text" id="prod-modal-name" value="${prod.name}" placeholder="e.g. Paracetamol 500mg" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm focus:ring-1 focus:ring-primary" required>
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">Formulasi Sediaan</label>
                                <input type="text" id="prod-modal-formulation" value="${prod.formulation || 'Tablet'}" placeholder="e.g. Tablet, Kapsul, Sirup" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm focus:ring-1 focus:ring-primary">
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">Satuan Kemasan</label>
                                <select id="prod-modal-unit" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm bg-white">
                                    ${DemoData.units.map(u => `<option value="${u}" ${u === prod.unit ? 'selected' : ''}>${u}</option>`).join('')}
                                </select>
                            </div>
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">HNA (Harga Netto Apotek) Rp <span class="text-danger">*</span></label>
                                <input type="number" min="0" id="prod-modal-hna" value="${prod.hna}" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm focus:ring-1 focus:ring-primary" required>
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">Minimum Buffer Stock</label>
                                <input type="number" min="1" id="prod-modal-minstock" value="${prod.minStock}" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm focus:ring-1 focus:ring-primary" required>
                            </div>
                        </div>
                        <div>
                            <label class="block text-xs font-medium text-textMuted mb-1">Lokasi Penyimpanan Standar (Rak)</label>
                            <select id="prod-modal-location" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm bg-white">
                                ${DemoData.locations.map(l => `<option value="${l}" ${l === prod.location ? 'selected' : ''}>${l}</option>`).join('')}
                            </select>
                        </div>
                        <div class="flex justify-end gap-3 pt-2">
                            <button type="button" onclick="document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none')" class="px-4 py-2 bg-slate-100 text-textMain rounded-md text-sm font-medium">Cancel</button>
                            <button type="submit" class="px-4 py-2 bg-primary text-white rounded-md text-sm font-medium">Save Product</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        container.classList.remove('opacity-0', 'pointer-events-none');
        setTimeout(() => document.getElementById('modal-content').classList.remove('scale-95'), 10);
    },

    saveProductMaster(isEditSku) {
        const sku = document.getElementById('prod-modal-sku').value.trim();
        const name = document.getElementById('prod-modal-name').value.trim();
        if (!sku || !name) return;

        const data = {
            sku: sku,
            name: name,
            category: document.getElementById('prod-modal-category').value,
            formulation: document.getElementById('prod-modal-formulation').value.trim(),
            unit: document.getElementById('prod-modal-unit').value,
            hna: Number(document.getElementById('prod-modal-hna').value) || 0,
            minStock: Number(document.getElementById('prod-modal-minstock').value) || 20,
            location: document.getElementById('prod-modal-location').value
        };

        if (isEditSku) {
            InventoryService.updateProduct(isEditSku, data);
            UI.showToast('Product updated', 'success');
        } else {
            InventoryService.addProduct({ ...data, stock: 0 });
            UI.showToast('Product added to catalog', 'success');
        }

        document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none');
        this.renderProductMaster();
    },

    deleteProductMaster(sku) {
        UI.showConfirmModal('Delete Product', `Are you sure you want to delete ${sku} from catalog?`, 'Delete', () => {
            if (InventoryService.deleteProduct(sku)) {
                UI.showToast('Product deleted', 'success');
                this.renderProductMaster();
            }
        }, true);
    },

    // ============================================================
    // FINANCE — INVOICES & DEBT (Faktur Hutang PBF)
    // ============================================================
    renderInvoices() {
        const container = document.getElementById('view-fin-inv');
        let invoices = InvoiceService.getAllInvoices();
        const stats = InvoiceService.getStats();

        const f = this.state.invDebtFilters;
        if (f.search) {
            invoices = invoices.filter(i => i.invoiceNo.toLowerCase().includes(f.search) || (i.poNumber || '').toLowerCase().includes(f.search) || i.supplier.toLowerCase().includes(f.search));
        }
        if (f.status) {
            invoices = invoices.filter(i => i.status === f.status);
        }

        container.innerHTML = `
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 class="text-2xl font-bold">Invoices & Accounts Payable</h2>
                    <p class="text-textMuted text-sm mt-1">Kelola faktur pembelian obat, jatuh tempo pembayaran, dan pelunasan ke PBF.</p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <button onclick="ExportService.exportInvoicesToExcel()" class="px-4 py-2 bg-white border border-borderLight text-textMain rounded-md hover:bg-slate-50 flex items-center gap-2 text-sm font-medium shadow-sm transition-colors">
                        <i data-lucide="download" class="w-4 h-4"></i> Export
                    </button>
                    <button onclick="App.openInvoiceModal()" class="px-4 py-2 bg-primary text-white rounded-md hover:bg-primaryHover flex items-center gap-2 text-sm font-medium shadow-sm transition-colors">
                        <i data-lucide="plus" class="w-4 h-4"></i> Record New Invoice
                    </button>
                </div>
            </div>

            <!-- Summary Cards -->
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div class="bg-bgCard p-5 rounded-xl border border-borderLight shadow-sm flex items-center">
                    <div class="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mr-4"><i data-lucide="receipt"></i></div>
                    <div>
                        <p class="text-xs text-textMuted font-medium uppercase tracking-wider mb-1">Total Tagihan</p>
                        <p class="text-2xl font-bold text-textMain">${Utils.formatCurrency(stats.totalAmount)}</p>
                    </div>
                </div>
                <div class="bg-bgCard p-5 rounded-xl border border-borderLight shadow-sm flex items-center">
                    <div class="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mr-4"><i data-lucide="clock"></i></div>
                    <div>
                        <p class="text-xs text-textMuted font-medium uppercase tracking-wider mb-1">Sisa Hutang</p>
                        <p class="text-2xl font-bold text-amber-600">${Utils.formatCurrency(stats.totalOutstanding)}</p>
                    </div>
                </div>
                <div class="bg-bgCard p-5 rounded-xl border border-borderLight shadow-sm flex items-center">
                    <div class="w-12 h-12 rounded-full bg-success/10 text-success flex items-center justify-center mr-4"><i data-lucide="check-circle-2"></i></div>
                    <div>
                        <p class="text-xs text-textMuted font-medium uppercase tracking-wider mb-1">Total Dibayar</p>
                        <p class="text-2xl font-bold text-success">${Utils.formatCurrency(stats.totalPaid)}</p>
                    </div>
                </div>
                <div class="bg-bgCard p-5 rounded-xl border border-borderLight shadow-sm flex items-center">
                    <div class="w-12 h-12 rounded-full bg-danger/10 text-danger flex items-center justify-center mr-4"><i data-lucide="alert-circle"></i></div>
                    <div>
                        <p class="text-xs text-textMuted font-medium uppercase tracking-wider mb-1">Faktur Belum Lunas</p>
                        <p class="text-2xl font-bold text-textMain">${stats.unpaidCount}</p>
                    </div>
                </div>
            </div>

            <!-- Filters -->
            <div class="bg-bgCard border border-borderLight rounded-xl p-4 shadow-sm">
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div class="md:col-span-2">
                        <label class="block text-xs font-medium text-textMuted mb-1">Search</label>
                        <div class="relative">
                            <i data-lucide="search" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-textMuted"></i>
                            <input type="text" value="${f.search}" placeholder="No. Faktur, No. PO, Supplier..." class="w-full pl-9 pr-3 py-2 border border-borderLight rounded-md text-sm focus:ring-1 focus:ring-primary" onkeyup="App.state.invDebtFilters.search = this.value.toLowerCase(); if(event.key==='Enter')App.renderInvoices();">
                        </div>
                    </div>
                    <div>
                        <label class="block text-xs font-medium text-textMuted mb-1">Status Pembayaran</label>
                        <select onchange="App.state.invDebtFilters.status = this.value; App.renderInvoices();" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm bg-white">
                            <option value="">Semua Status</option>
                            <option value="Unpaid" ${f.status === 'Unpaid' ? 'selected' : ''}>Unpaid (Belum Bayar)</option>
                            <option value="Partially Paid" ${f.status === 'Partially Paid' ? 'selected' : ''}>Partially Paid</option>
                            <option value="Paid" ${f.status === 'Paid' ? 'selected' : ''}>Paid (Lunas)</option>
                        </select>
                    </div>
                </div>
            </div>

            <!-- Table -->
            <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                <div class="overflow-x-auto table-container">
                    <table class="w-full text-left text-sm whitespace-nowrap">
                        <thead class="text-textMuted bg-slate-50 uppercase text-xs">
                            <tr>
                                <th class="px-6 py-4 font-medium">No. Faktur</th>
                                <th class="px-6 py-4 font-medium">PO Ref</th>
                                <th class="px-6 py-4 font-medium">Supplier / PBF</th>
                                <th class="px-6 py-4 font-medium">Tanggal</th>
                                <th class="px-6 py-4 font-medium">Jatuh Tempo</th>
                                <th class="px-6 py-4 font-medium text-right">Grand Total</th>
                                <th class="px-6 py-4 font-medium text-right">Terbayar</th>
                                <th class="px-6 py-4 font-medium text-right">Sisa Hutang</th>
                                <th class="px-6 py-4 font-medium text-center">Status</th>
                                <th class="px-6 py-4 font-medium text-center">Action</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y border-borderLight">
                            ${invoices.map(inv => {
                                const remaining = Math.max(0, inv.grandTotal - inv.paidAmount);
                                return `
                                    <tr class="hover:bg-slate-50 transition-colors">
                                        <td class="px-6 py-4 font-mono font-bold text-textMain">${inv.invoiceNo}</td>
                                        <td class="px-6 py-4 font-mono text-xs text-textMuted">${inv.poNumber || '-'}</td>
                                        <td class="px-6 py-4 font-medium">${inv.supplier}</td>
                                        <td class="px-6 py-4 text-textMuted">${Utils.formatDate(inv.date)}</td>
                                        <td class="px-6 py-4 font-medium text-amber-700">${Utils.formatDate(inv.dueDate)}</td>
                                        <td class="px-6 py-4 text-right font-semibold">${Utils.formatCurrency(inv.grandTotal)}</td>
                                        <td class="px-6 py-4 text-right text-success font-medium">${Utils.formatCurrency(inv.paidAmount)}</td>
                                        <td class="px-6 py-4 text-right font-bold ${remaining > 0 ? 'text-danger' : 'text-slate-400'}">${Utils.formatCurrency(remaining)}</td>
                                        <td class="px-6 py-4 text-center">
                                            <span class="px-2.5 py-1 rounded-full text-xs font-medium ${inv.status === 'Paid' ? 'bg-success/10 text-success' : inv.status === 'Partially Paid' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}">${inv.status}</span>
                                        </td>
                                        <td class="px-6 py-4 text-center">
                                            <div class="flex items-center justify-center gap-1.5">
                                                ${inv.status !== 'Paid' ? ((App.hasPermission('FINANCE') || App.state.currentUser?.role === 'Apoteker Penanggung Jawab (APJ)' || App.state.currentUser?.role === 'Super Admin') ? `<button onclick="App.openPaymentModal('${inv.id}')" class="px-2.5 py-1 bg-primary text-white text-xs font-medium rounded hover:bg-primaryHover" title="Bayar"><i data-lucide="credit-card" class="w-3.5 h-3.5 inline mr-1"></i> Bayar</button>` : `<button disabled class="px-2.5 py-1 bg-primary text-white text-xs font-medium rounded opacity-50 cursor-not-allowed" title="Akses Ditolak"><i data-lucide="credit-card" class="w-3.5 h-3.5 inline mr-1"></i> Bayar</button>`) : ''}
                                                <button onclick="App.deleteInvoice('${inv.id}')" class="p-1.5 text-textMuted hover:text-danger rounded hover:bg-danger/10 ${(App.hasPermission('FINANCE') || App.state.currentUser?.role === 'Apoteker Penanggung Jawab (APJ)' || App.state.currentUser?.role === 'Super Admin') ? '' : 'opacity-50 cursor-not-allowed pointer-events-none'}" title="${(App.hasPermission('FINANCE') || App.state.currentUser?.role === 'Apoteker Penanggung Jawab (APJ)' || App.state.currentUser?.role === 'Super Admin') ? 'Delete' : 'Akses Ditolak'}"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                                            </div>
                                        </td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        lucide.createIcons();
    },

    openInvoiceModal() {
        const pos = POService.getAllPOs().filter(p => p.status === 'Sent' || p.status === 'Partially Received' || p.status === 'Completed');
        const container = document.getElementById('modal-container');

        container.innerHTML = `
            <div class="bg-white rounded-xl shadow-xl w-full max-w-lg transform scale-95 transition-transform duration-200" id="modal-content">
                <div class="p-6">
                    <h3 class="text-lg font-bold text-textMain mb-4">Record New Supplier Invoice</h3>
                    <form id="inv-form" class="space-y-4" onsubmit="event.preventDefault(); App.saveInvoice();">
                        <div>
                            <label class="block text-xs font-medium text-textMuted mb-1">Nomor Faktur PBF <span class="text-danger">*</span></label>
                            <input type="text" id="inv-modal-no" placeholder="e.g. INV-KFTD-2026-9901" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm focus:ring-1 focus:ring-primary font-mono" required>
                        </div>
                        <div>
                            <label class="block text-xs font-medium text-textMuted mb-1">Pilih PO Referensi</label>
                            <select id="inv-modal-po" onchange="App.handleInvoicePOSelect(this.value)" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm bg-white">
                                <option value="">Tanpa PO / Manual</option>
                                ${pos.map(p => `<option value="${p.id}">${p.poNumber} — ${p.supplier} (${Utils.formatCurrency(p.grandTotal)})</option>`).join('')}
                            </select>
                        </div>
                        <div>
                            <label class="block text-xs font-medium text-textMuted mb-1">Nama Supplier / PBF <span class="text-danger">*</span></label>
                            <input type="text" id="inv-modal-supplier" placeholder="Nama PBF" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm" required>
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">Tanggal Faktur</label>
                                <input type="date" id="inv-modal-date" value="${new Date().toISOString().split('T')[0]}" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm">
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">Jatuh Tempo (Due Date) <span class="text-danger">*</span></label>
                                <input type="date" id="inv-modal-duedate" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm" required>
                            </div>
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">Subtotal (Rp)</label>
                                <input type="number" min="0" id="inv-modal-subtotal" value="0" onchange="document.getElementById('inv-modal-total').value = Math.round(Number(this.value)*1.11)" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm" required>
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">Grand Total (incl. PPN) Rp <span class="text-danger">*</span></label>
                                <input type="number" min="0" id="inv-modal-total" value="0" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm font-bold text-primary" required>
                            </div>
                        </div>
                        <div>
                            <label class="block text-xs font-medium text-textMuted mb-1">Catatan Faktur</label>
                            <textarea id="inv-modal-notes" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm h-16 resize-none" placeholder="Instruksi rekening pembayaran PBF..."></textarea>
                        </div>
                        <div class="flex justify-end gap-3 pt-2">
                            <button type="button" onclick="document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none')" class="px-4 py-2 bg-slate-100 text-textMain rounded-md text-sm font-medium">Cancel</button>
                            ${(this.hasPermission('FINANCE') || this.state.currentUser?.role === 'Apoteker Penanggung Jawab (APJ)' || this.state.currentUser?.role === 'Super Admin') ? `
                            <button type="submit" class="px-4 py-2 bg-primary text-white rounded-md text-sm font-medium">Save Invoice</button>
                            ` : `
                            <button type="button" disabled class="px-4 py-2 bg-primary text-white rounded-md opacity-50 cursor-not-allowed text-sm font-medium" title="Akses Ditolak">Save Invoice</button>
                            `}
                        </div>
                    </form>
                </div>
            </div>
        `;
        container.classList.remove('opacity-0', 'pointer-events-none');
        setTimeout(() => document.getElementById('modal-content').classList.remove('scale-95'), 10);
    },

    handleInvoicePOSelect(poId) {
        if (!poId) return;
        const po = POService.getPO(poId);
        if (po) {
            document.getElementById('inv-modal-supplier').value = po.supplier;
            document.getElementById('inv-modal-subtotal').value = po.subtotal;
            document.getElementById('inv-modal-total').value = po.grandTotal;
            if (po.expectedDate) {
                document.getElementById('inv-modal-duedate').value = po.expectedDate;
            }
        }
    },

    saveInvoice() {
        const allowed = ['Apoteker Penanggung Jawab (APJ)', 'Finance & Accounting', 'Super Admin'];
        if (!this.state.currentUser || !allowed.includes(this.state.currentUser.role)) {
            UI.showToast("Akses Ditolak: Hanya Bagian Finance atau APJ yang berhak mencatat faktur!", "error");
            return;
        }
        const no = document.getElementById('inv-modal-no').value.trim();
        const supp = document.getElementById('inv-modal-supplier').value.trim();
        const total = Number(document.getElementById('inv-modal-total').value) || 0;
        const poId = document.getElementById('inv-modal-po').value;
        const po = poId ? POService.getPO(poId) : null;

        if (!no || !supp || total <= 0) return;

        InvoiceService.createInvoice({
            invoiceNo: no,
            poId: po ? po.id : null,
            poNumber: po ? po.poNumber : null,
            supplier: supp,
            date: document.getElementById('inv-modal-date').value,
            dueDate: document.getElementById('inv-modal-duedate').value,
            subtotal: Number(document.getElementById('inv-modal-subtotal').value) || (total / 1.11),
            taxAmount: total - (Number(document.getElementById('inv-modal-subtotal').value) || (total / 1.11)),
            grandTotal: total,
            paidAmount: 0,
            status: 'Unpaid',
            notes: document.getElementById('inv-modal-notes').value.trim()
        });

        UI.showToast('Invoice saved successfully', 'success');
        document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none');
        this.renderInvoices();
    },

    openPaymentModal(id) {
        const inv = InvoiceService.getInvoice(id);
        if (!inv) return;
        const remaining = Math.max(0, inv.grandTotal - inv.paidAmount);
        const container = document.getElementById('modal-container');

        container.innerHTML = `
            <div class="bg-white rounded-xl shadow-xl w-full max-w-md transform scale-95 transition-transform duration-200" id="modal-content">
                <div class="p-6">
                    <h3 class="text-lg font-bold text-textMain mb-2">Record Payment</h3>
                    <p class="text-xs text-textMuted mb-4">No. Faktur: <span class="font-mono font-bold text-textMain">${inv.invoiceNo}</span> (${inv.supplier})</p>
                    <form class="space-y-4" onsubmit="event.preventDefault(); App.recordInvoicePayment('${inv.id}');">
                        <div>
                            <label class="block text-xs font-medium text-textMuted mb-1">Sisa Tagihan</label>
                            <input type="text" value="${Utils.formatCurrency(remaining)}" disabled class="w-full px-3 py-2 border border-borderLight rounded-md bg-slate-100 text-sm font-bold text-danger">
                        </div>
                        <div>
                            <label class="block text-xs font-medium text-textMuted mb-1">Jumlah Pembayaran (Rp) <span class="text-danger">*</span></label>
                            <input type="number" min="1" max="${remaining}" id="pay-modal-amount" value="${remaining}" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm font-bold focus:ring-1 focus:ring-primary" required>
                        </div>
                        <div>
                            <label class="block text-xs font-medium text-textMuted mb-1">Metode & Catatan Pembayaran</label>
                            <input type="text" id="pay-modal-note" placeholder="e.g. Transfer BCA / VA Ref #9928" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm focus:ring-1 focus:ring-primary">
                        </div>
                        <div class="flex justify-end gap-3 pt-2">
                            <button type="button" onclick="document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none')" class="px-4 py-2 bg-slate-100 text-textMain rounded-md text-sm font-medium">Cancel</button>
                            ${(this.hasPermission('FINANCE') || this.state.currentUser?.role === 'Apoteker Penanggung Jawab (APJ)' || this.state.currentUser?.role === 'Super Admin') ? `
                            <button type="submit" class="px-4 py-2 bg-success text-white rounded-md text-sm font-medium">Confirm Payment</button>
                            ` : `
                            <button type="button" disabled class="px-4 py-2 bg-success text-white rounded-md opacity-50 cursor-not-allowed text-sm font-medium" title="Akses Ditolak">Confirm Payment</button>
                            `}
                        </div>
                    </form>
                </div>
            </div>
        `;
        container.classList.remove('opacity-0', 'pointer-events-none');
        setTimeout(() => document.getElementById('modal-content').classList.remove('scale-95'), 10);
    },

    recordInvoicePayment(id) {
        const allowed = ['Apoteker Penanggung Jawab (APJ)', 'Finance & Accounting', 'Super Admin'];
        if (!this.state.currentUser || !allowed.includes(this.state.currentUser.role)) {
            UI.showToast("Akses Ditolak: Hanya Bagian Finance atau APJ yang berhak mencatat pelunasan!", "error");
            return;
        }
        const amount = Number(document.getElementById('pay-modal-amount').value) || 0;
        const note = document.getElementById('pay-modal-note').value.trim();
        if (amount <= 0) return;

        InvoiceService.recordPayment(id, amount, note);
        UI.showToast(`Payment of ${Utils.formatCurrency(amount)} recorded!`, 'success');
        document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none');
        this.renderInvoices();
    },

    deleteInvoice(id) {
        UI.showConfirmModal('Delete Invoice', 'Are you sure you want to delete this invoice record?', 'Delete', () => {
            if (InvoiceService.deleteInvoice(id)) {
                UI.showToast('Invoice deleted', 'success');
                this.renderInvoices();
            }
        }, true);
    },

    // ============================================================
    // SYSTEM — USERS & ROLES
    // ============================================================
    renderUsers() {
        const container = document.getElementById('view-sys-users');
        let users = UserService.getAllUsers();

        container.innerHTML = `
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 class="text-2xl font-bold">Users & Role Access</h2>
                    <p class="text-textMuted text-sm mt-1">Manajemen pengguna sistem apotek, nomor SIPA apoteker, dan hak akses.</p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <button onclick="App.openUserModal()" class="px-4 py-2 bg-primary text-white rounded-md hover:bg-primaryHover flex items-center gap-2 text-sm font-medium shadow-sm transition-colors">
                        <i data-lucide="user-plus" class="w-4 h-4"></i> Add New User
                    </button>
                </div>
            </div>

            <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                <div class="overflow-x-auto table-container">
                    <table class="w-full text-left text-sm whitespace-nowrap">
                        <thead class="text-textMuted bg-slate-50 uppercase text-xs">
                            <tr>
                                <th class="px-6 py-4 font-medium">Nama Lengkap</th>
                                <th class="px-6 py-4 font-medium">Username</th>
                                <th class="px-6 py-4 font-medium">Role Access</th>
                                <th class="px-6 py-4 font-medium">No. SIPA / STRA</th>
                                <th class="px-6 py-4 font-medium">Email</th>
                                <th class="px-6 py-4 font-medium text-center">Status</th>
                                <th class="px-6 py-4 font-medium text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y border-borderLight">
                            ${users.map(u => `
                                <tr class="hover:bg-slate-50 transition-colors">
                                    <td class="px-6 py-4 font-bold text-textMain">${u.name}</td>
                                    <td class="px-6 py-4 font-mono text-textMuted">${u.username}</td>
                                    <td class="px-6 py-4">
                                        <span class="px-2.5 py-1 rounded-full text-xs font-semibold ${u.role.includes('Apoteker') ? 'bg-teal-100 text-teal-800' : u.role.includes('Finance') ? 'bg-purple-100 text-purple-800' : 'bg-slate-100 text-slate-700'}">${u.role}</span>
                                    </td>
                                    <td class="px-6 py-4 text-xs font-mono">${u.sipa || '-'}</td>
                                    <td class="px-6 py-4 text-textMuted">${u.email}</td>
                                    <td class="px-6 py-4 text-center">
                                        <span class="px-2 py-0.5 rounded-full text-xs font-medium bg-success/10 text-success">${u.status}</span>
                                    </td>
                                    <td class="px-6 py-4 text-center">
                                        <div class="flex items-center justify-center gap-1.5">
                                            <button onclick="App.openUserModal('${u.id}')" class="p-1.5 text-textMuted hover:text-primary rounded hover:bg-primary/10" title="Edit"><i data-lucide="edit" class="w-4 h-4"></i></button>
                                            <button onclick="App.deleteUser('${u.id}')" class="p-1.5 text-textMuted hover:text-danger rounded hover:bg-danger/10" title="Delete"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                                        </div>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        lucide.createIcons();
    },

    openUserModal(id = null) {
        const u = id ? UserService.getUser(id) : { name: '', username: '', role: 'Apoteker Pendamping', email: '', sipa: '', status: 'Active' };
        const container = document.getElementById('modal-container');

        const roles = [
            "Apoteker Penanggung Jawab (APJ)",
            "Apoteker Pendamping",
            "Petugas Kasir",
            "Staff Procurement",
            "Petugas Gudang",
            "Finance & Accounting",
            "Super Admin"
        ];

        container.innerHTML = `
            <div class="bg-white rounded-xl shadow-xl w-full max-w-md transform scale-95 transition-transform duration-200" id="modal-content">
                <div class="p-6">
                    <h3 class="text-lg font-bold text-textMain mb-4">${id ? 'Edit User' : 'Add New User'}</h3>
                    <form id="user-form" class="space-y-4" onsubmit="event.preventDefault(); App.saveUser('${id || ''}');">
                        <div>
                            <label class="block text-xs font-medium text-textMuted mb-1">Nama Lengkap & Gelar <span class="text-danger">*</span></label>
                            <input type="text" id="usr-modal-name" value="${u.name}" placeholder="e.g. Apt. Budi Santoso, S.Farm" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm" required>
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">Username <span class="text-danger">*</span></label>
                                <input type="text" id="usr-modal-username" value="${u.username}" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm" required>
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">Role Access <span class="text-danger">*</span></label>
                                <select id="usr-modal-role" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm bg-white">
                                    ${roles.map(r => `<option value="${r}" ${r === u.role ? 'selected' : ''}>${r}</option>`).join('')}
                                </select>
                            </div>
                        </div>
                        <div>
                            <label class="block text-xs font-medium text-textMuted mb-1">No. SIPA / STRA (khusus Tenaga Kefarmasian)</label>
                            <input type="text" id="usr-modal-sipa" value="${u.sipa || ''}" placeholder="19880512/SIPA..." class="w-full px-3 py-2 border border-borderLight rounded-md text-sm">
                        </div>
                        <div>
                            <label class="block text-xs font-medium text-textMuted mb-1">Email</label>
                            <input type="email" id="usr-modal-email" value="${u.email}" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm">
                        </div>
                        <div class="flex justify-end gap-3 pt-2">
                            <button type="button" onclick="document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none')" class="px-4 py-2 bg-slate-100 text-textMain rounded-md text-sm font-medium">Cancel</button>
                            <button type="submit" class="px-4 py-2 bg-primary text-white rounded-md text-sm font-medium">Save User</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        container.classList.remove('opacity-0', 'pointer-events-none');
        setTimeout(() => document.getElementById('modal-content').classList.remove('scale-95'), 10);
    },

    saveUser(id) {
        const name = document.getElementById('usr-modal-name').value.trim();
        const username = document.getElementById('usr-modal-username').value.trim();
        if (!name || !username) return;

        const data = {
            name: name,
            username: username,
            role: document.getElementById('usr-modal-role').value,
            sipa: document.getElementById('usr-modal-sipa').value.trim() || '-',
            email: document.getElementById('usr-modal-email').value.trim() || '-',
            status: 'Active'
        };

        if (id) {
            UserService.updateUser(id, data);
            UI.showToast('User updated', 'success');
        } else {
            UserService.addUser(data);
            UI.showToast('User added', 'success');
        }

        document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none');
        this.renderUsers();
    },

    deleteUser(id) {
        UI.showConfirmModal('Delete User', 'Are you sure you want to delete this user?', 'Delete', () => {
            if (UserService.deleteUser(id)) {
                UI.showToast('User deleted', 'success');
                this.renderUsers();
            }
        }, true);
    },

    // ============================================================
    // SYSTEM — SETTINGS & BACKUP
    // ============================================================
    renderSettings() {
        const container = document.getElementById('view-sys-set');
        const s = SettingsService.getSettings();

        container.innerHTML = `
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 class="text-2xl font-bold">Settings & System Backup</h2>
                    <p class="text-textMuted text-sm mt-1">Konfigurasi data apotek, format penomoran, backup dan restore data lokal.</p>
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <!-- Pharmacy Profile Form -->
                <div class="lg:col-span-2 space-y-6">
                    <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                        <div class="p-4 border-b border-borderLight bg-slate-50">
                            <h3 class="font-semibold text-lg flex items-center"><i data-lucide="building" class="w-5 h-5 mr-2 text-primary"></i> Identitas & Izin Apotek</h3>
                        </div>
                        <form class="p-6 space-y-4" onsubmit="event.preventDefault(); App.saveSettings();">
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">Nama Fasilitas Pelayanan Kefarmasian / Apotek</label>
                                <input type="text" id="set-name" value="${s.pharmacyName}" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm font-semibold" required>
                            </div>
                            <div class="grid grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-xs font-medium text-textMuted mb-1">Nomor SIA (Surat Izin Apotek)</label>
                                    <input type="text" id="set-sia" value="${s.siaNumber}" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm">
                                </div>
                                <div>
                                    <label class="block text-xs font-medium text-textMuted mb-1">Nomor SIPA APJ</label>
                                    <input type="text" id="set-sipa" value="${s.sipaNumber}" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm">
                                </div>
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">Apoteker Penanggung Jawab (APJ)</label>
                                <input type="text" id="set-apj" value="${s.apjName}" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm font-medium">
                            </div>
                            <div class="grid grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-xs font-medium text-textMuted mb-1">Nomor Telepon / WhatsApp</label>
                                    <input type="text" id="set-phone" value="${s.phone}" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm">
                                </div>
                                <div>
                                    <label class="block text-xs font-medium text-textMuted mb-1">Email Resmi</label>
                                    <input type="email" id="set-email" value="${s.email}" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm">
                                </div>
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-textMuted mb-1">Alamat Lengkap Apotek</label>
                                <textarea id="set-address" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm h-20 resize-none">${s.address}</textarea>
                            </div>
                            <div class="pt-2 flex justify-end">
                                <button type="submit" class="px-6 py-2 bg-primary text-white rounded-md text-sm font-medium hover:bg-primaryHover transition-colors flex items-center gap-2">
                                    <i data-lucide="save" class="w-4 h-4"></i> Simpan Pengaturan
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                <!-- Backup & Reset Panel -->
                <div class="space-y-6">
                    <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm p-6 space-y-4">
                        <h3 class="font-semibold text-lg flex items-center"><i data-lucide="database" class="w-5 h-5 mr-2 text-primary"></i> Data Backup & Restore</h3>
                        <p class="text-xs text-textMuted">Ekspor seluruh data transaksi lokal (PR, PO, LPB, Stok, Faktur, Master) ke file JSON sebagai cadangan offline.</p>
                        
                        <div class="space-y-2 pt-2">
                            <button onclick="SettingsService.exportBackup()" class="w-full px-4 py-2.5 bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 rounded-md text-sm font-medium flex items-center justify-center gap-2 transition-colors">
                                <i data-lucide="download" class="w-4 h-4"></i> Download JSON Backup
                            </button>
                            
                            <label class="w-full px-4 py-2.5 bg-slate-100 text-textMain border border-borderLight hover:bg-slate-200 rounded-md text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors">
                                <i data-lucide="upload" class="w-4 h-4"></i> Restore Data from JSON
                                <input type="file" id="backup-file-input" accept=".json" class="hidden" onchange="App.handleImportFile(event)">
                            </label>
                        </div>
                    </div>

                    <div class="bg-red-50 border border-red-200 rounded-xl p-6 space-y-3">
                        <h3 class="font-semibold text-red-800 flex items-center"><i data-lucide="alert-octagon" class="w-5 h-5 mr-2 text-red-600"></i> Reset Demo Data</h3>
                        <p class="text-xs text-red-700">Menghapus seluruh modifikasi lokal dan mengembalikan data bawaan demo awal.</p>
                        <button onclick="App.confirmResetData()" class="px-4 py-2 bg-red-600 text-white hover:bg-red-700 rounded-md text-sm font-medium transition-colors">
                            Reset ke Data Demo Awal
                        </button>
                    </div>
                </div>
            </div>
        `;
        lucide.createIcons();
    },

    saveSettings() {
        const data = {
            pharmacyName: document.getElementById('set-name').value.trim(),
            siaNumber: document.getElementById('set-sia').value.trim(),
            sipaNumber: document.getElementById('set-sipa').value.trim(),
            apjName: document.getElementById('set-apj').value.trim(),
            phone: document.getElementById('set-phone').value.trim(),
            email: document.getElementById('set-email').value.trim(),
            address: document.getElementById('set-address').value.trim()
        };
        SettingsService.updateSettings(data);
        UI.showToast('Pengaturan apotek berhasil disimpan', 'success');
    },

    handleImportFile(event) {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            if (SettingsService.importBackup(e.target.result)) {
                UI.showToast('Data berhasil di-restore!', 'success');
                setTimeout(() => window.location.reload(), 1000);
            } else {
                UI.showToast('Format backup JSON tidak valid', 'error');
            }
        };
        reader.readAsText(file);
    },

    confirmResetData() {
        UI.showConfirmModal('Reset Semua Data?', 'Data lokal akan di-reset ke data bawaan demo.', 'Reset Sekarang', () => {
            SettingsService.resetAllData();
            UI.showToast('Data berhasil di-reset!', 'success');
            setTimeout(() => window.location.reload(), 1000);
        }, true);
    },

    // ============================================================
    // MODUL KASIR PENJUALAN PASIEN (POS FRONT-OFFICE)
    // ============================================================
    getProductExpiryStatus(expiryDateStr) {
        if (!expiryDateStr) {
            return {
                isExpired: false,
                isNearExpiry: false,
                daysLeft: null,
                severity: 'none',
                label: 'Tanpa ED',
                badgeClass: 'bg-slate-100 text-textMuted border border-slate-200'
            };
        }

        const exp = new Date(expiryDateStr);
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const expDay = new Date(exp.getFullYear(), exp.getMonth(), exp.getDate(), 23, 59, 59);

        const diffMs = expDay.getTime() - today.getTime();
        const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

        if (daysLeft <= 0) {
            return {
                isExpired: true,
                isNearExpiry: false,
                daysLeft,
                severity: 'expired',
                label: '⛔ KADALUARSA (Expired)',
                badgeClass: 'bg-rose-100 text-rose-800 border border-rose-300 font-bold'
            };
        } else if (daysLeft <= 30) {
            return {
                isExpired: false,
                isNearExpiry: true,
                daysLeft,
                severity: 'critical',
                label: `⚠️ ED Kritis (${daysLeft} hr)`,
                badgeClass: 'bg-rose-50 text-rose-700 border border-rose-200 font-semibold'
            };
        } else if (daysLeft <= 90) {
            return {
                isExpired: false,
                isNearExpiry: true,
                daysLeft,
                severity: 'warning',
                label: `⚠️ Dekat ED (${daysLeft} hr)`,
                badgeClass: 'bg-amber-50 text-amber-700 border border-amber-200 font-medium'
            };
        } else {
            return {
                isExpired: false,
                isNearExpiry: false,
                daysLeft,
                severity: 'safe',
                label: `ED: ${Utils.formatDate(expiryDateStr)}`,
                badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium'
            };
        }
    },

    renderPOSCashier(preserveSearchFocus = false) {
        const container = document.getElementById('view-pos-cashier');
        const cart = this.state.posCart;
        let products = InventoryService.getAllProducts();

        // Filters
        if (cart.searchQuery) {
            const q = cart.searchQuery.toLowerCase();
            products = products.filter(p => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || (p.category && p.category.toLowerCase().includes(q)) || (p.batch && p.batch.toLowerCase().includes(q)));
        }
        if (cart.categoryFilter) {
            products = products.filter(p => p.category === cart.categoryFilter);
        }

        // Cart calculations
        const cartSubtotal = cart.items.reduce((sum, item) => sum + (item.subtotal || 0), 0);
        const tuslah = cart.type === 'Resep' ? (Number(cart.tuslahFee) || 0) : 0;
        let discountAmt = 0;
        if (cart.discountType === 'percent') {
            discountAmt = (cartSubtotal * (Number(cart.discountValue) || 0)) / 100;
        } else {
            discountAmt = Number(cart.discountValue) || 0;
        }
        const cartGrandTotal = Math.max(0, cartSubtotal + tuslah - discountAmt);

        const stats = POSSalesService.getStats();
        const pendingTransfers = InventoryService.getPendingTransferRequestsCount();
        const isApprover = ['Super Admin', 'Apoteker Penanggung Jawab (APJ)', 'Apoteker Pendamping', 'Petugas Gudang', 'Admin', 'Kepala Gudang'].includes(this.state.currentUser?.role);

        container.innerHTML = `
            <div class="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-bgCard border border-borderLight rounded-xl p-4 shadow-sm">
                <div>
                    <h2 class="text-xl font-bold flex items-center gap-2 text-textMain">
                        <i data-lucide="shopping-bag" class="w-6 h-6 text-primary"></i> Kasir Penjualan Pasien (POS)
                    </h2>
                    <p class="text-xs text-textMuted mt-0.5">Penjualan Bebas (OTC) & Resep Dokter dengan proteksi Hard-Stop Expired Guard dan pemotongan stok otomatis.</p>
                </div>
                <div class="flex flex-wrap items-center gap-3">
                    <button onclick="App.openTransferStockModal()" class="px-3 py-1.5 bg-primary text-white hover:bg-primary/90 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all">
                        <i data-lucide="arrow-left-right" class="w-4 h-4"></i> ${isApprover ? 'Transfer Stok dari Gudang' : 'Minta Transfer Stok'}
                    </button>
                    <div class="px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 font-medium flex items-center gap-2">
                        <span class="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                        Shift: <strong>${this.state.currentUser ? this.state.currentUser.name : 'Kasir'}</strong>
                    </div>
                    <div class="px-3 py-1.5 bg-slate-100 rounded-lg text-xs font-semibold text-textMain">
                        Omset Hari Ini: <span class="text-primary font-bold">${Utils.formatCurrency(stats.totalRevenue)}</span> (${stats.totalSales} TRX)
                    </div>
                    <button onclick="App.navigate('pos-history')" class="px-3 py-1.5 bg-white border border-borderLight text-textMain hover:bg-slate-50 rounded-lg text-xs font-medium flex items-center gap-1.5 shadow-sm">
                        <i data-lucide="receipt-text" class="w-4 h-4 text-primary"></i> Riwayat Transaksi
                    </button>
                </div>
            </div>

            ${pendingTransfers > 0 ? `
            <div class="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-center justify-between gap-3 text-xs text-amber-900">
                <div class="flex items-center gap-2.5">
                    <span class="w-2.5 h-2.5 bg-amber-500 rounded-full animate-ping shrink-0"></span>
                    <div>
                        <strong>Permintaan Mutasi:</strong> Terdapat <b>${pendingTransfers}</b> permintaan transfer stok sedang menunggu persetujuan Petugas Gudang / APJ.
                    </div>
                </div>
                <button onclick="App.navigate('inv-stock'); App.setStockSubTab('requests');" class="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg text-[11px] shrink-0">
                    Lihat Antrean ➔
                </button>
            </div>
            ` : ''}

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <!-- LEFT PANE: KATALOG OBAT & STOK (COL 7) -->
                <div class="lg:col-span-7 space-y-4">
                    <!-- Search & Categories Bar -->
                    <div class="bg-bgCard border border-borderLight rounded-xl p-4 shadow-sm space-y-3">
                        <div class="relative">
                            <i data-lucide="search" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-textMuted"></i>
                            <input type="text" id="pos-search-input" value="${cart.searchQuery}" onkeyup="App.state.posCart.searchQuery = this.value; App.renderPOSCashier(true);" placeholder="Ketik Kode SKU / Nama Obat / Batch / Kategori..." class="w-full pl-9 pr-3 py-2 border border-borderLight rounded-lg text-sm focus:ring-1 focus:ring-primary focus:border-primary">
                        </div>
                        <div class="flex items-center gap-2 overflow-x-auto pb-1 text-xs whitespace-nowrap">
                            <button onclick="App.state.posCart.categoryFilter = ''; App.renderPOSCashier();" class="px-3 py-1.5 rounded-md font-medium transition-colors ${!cart.categoryFilter ? 'bg-primary text-white' : 'bg-slate-100 text-textMuted hover:bg-slate-200'}">Semua</button>
                            ${DemoData.categories.map(c => `
                                <button onclick="App.state.posCart.categoryFilter = '${c}'; App.renderPOSCashier();" class="px-3 py-1.5 rounded-md font-medium transition-colors ${cart.categoryFilter === c ? 'bg-primary text-white' : 'bg-slate-100 text-textMuted hover:bg-slate-200'}">${c}</button>
                            `).join('')}
                        </div>
                    </div>

                    <!-- Products Grid -->
                    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[560px] overflow-y-auto pr-1">
                        ${products.length > 0 ? products.map(p => {
                            const posStock = p.posStock || 0;
                            const isOut = posStock <= 0;
                            const isLowStock = posStock > 0 && posStock <= 5;
                            const expInfo = this.getProductExpiryStatus(p.expiryDate);
                            const isExpired = expInfo.isExpired;

                            return `
                            <div class="bg-bgCard border ${isExpired ? 'border-rose-300 bg-rose-50/30 ring-1 ring-rose-200' : 'border-borderLight'} rounded-xl p-3.5 shadow-sm flex flex-col justify-between hover:border-primary/50 transition-all ${isOut && !isExpired ? 'opacity-70 bg-slate-50' : ''}">
                                <div>
                                    <div class="flex justify-between items-start mb-1 gap-1">
                                        <span class="text-[10px] uppercase tracking-wider font-semibold text-textMuted px-1.5 py-0.5 bg-slate-100 rounded">${p.category || 'Obat'}</span>
                                        <span class="font-mono text-[10px] text-textMuted">${p.sku}</span>
                                    </div>
                                    <h4 class="font-semibold text-sm text-textMain line-clamp-2 leading-tight mb-1" title="${p.name}">${p.name}</h4>
                                    <div class="text-xs text-textMuted mb-2">
                                        Formulasi: <span class="font-medium text-textMain">${p.formulation || '-'}</span>
                                    </div>

                                    <!-- Batch & Expiry Guard Indicator -->
                                    <div class="bg-slate-50 border ${isExpired ? 'border-rose-200 bg-rose-50/60' : 'border-slate-200/80'} rounded-lg p-1.5 mb-2 text-[10px] space-y-0.5">
                                        <div class="flex items-center justify-between">
                                            <span class="text-textMuted">Batch: <b class="text-textMain font-mono">${p.batch || '-'}</b></span>
                                            <span class="px-1.5 py-0.5 rounded text-[9px] ${expInfo.badgeClass}">${expInfo.label}</span>
                                        </div>
                                    </div>
                                </div>
                                <div class="pt-2 border-t border-borderLight flex items-center justify-between mt-2">
                                    <div>
                                        <div class="font-bold text-sm text-primary">${Utils.formatCurrency(p.hna)}</div>
                                        <div class="text-[11px] ${isOut ? 'text-danger font-bold' : (isLowStock ? 'text-warning font-semibold' : 'text-emerald-700 font-semibold')}">
                                            Stok POS: ${posStock} ${p.unit}
                                        </div>
                                        <div class="text-[10px] text-textMuted">
                                            (Gudang: ${p.stock || 0} ${p.unit})
                                        </div>
                                    </div>
                                    ${isExpired ? `
                                    <button disabled title="⛔ Hard-Stop: Obat sudah kadaluarsa dan diblokir untuk transaksi kasir" class="px-2.5 py-1.5 bg-rose-100 border border-rose-300 text-rose-700 rounded-lg text-xs font-bold flex items-center gap-1 cursor-not-allowed opacity-80">
                                        <i data-lucide="shield-alert" class="w-3.5 h-3.5 text-rose-600"></i> Expired
                                    </button>
                                    ` : `
                                    <button onclick="App.addPOSToCart('${p.sku}')" ${isOut ? 'disabled title="Stok Etalase Habis"' : ''} class="px-2.5 py-1.5 bg-primary/10 hover:bg-primary text-primary hover:text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${isOut ? 'opacity-40 cursor-not-allowed pointer-events-none' : ''}">
                                        <i data-lucide="plus" class="w-3.5 h-3.5"></i> Add
                                    </button>
                                    `}
                                </div>
                            </div>
                            `;
                        }).join('') : `
                            <div class="col-span-full p-8 text-center bg-bgCard border border-borderLight rounded-xl text-textMuted text-sm">
                                Tidak ada obat ditemukan untuk kata kunci ini.
                            </div>
                        `}
                    </div>
                </div>

                <!-- RIGHT PANE: KERANJANG KASIR / ACTIVE CART (COL 5) -->
                <div class="lg:col-span-5 space-y-4">
                    <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden flex flex-col h-full">
                        <!-- Mode Selector Tab -->
                        <div class="p-3 border-b border-borderLight bg-slate-50 flex items-center gap-2">
                            <button onclick="App.state.posCart.type = 'Non-Resep'; App.renderPOSCashier();" class="flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${cart.type === 'Non-Resep' ? 'bg-primary text-white shadow-sm' : 'bg-white border border-borderLight text-textMuted hover:bg-slate-100'}">
                                <i data-lucide="shopping-bag" class="w-3.5 h-3.5"></i> Penjualan Bebas (OTC)
                            </button>
                            <button onclick="App.state.posCart.type = 'Resep'; App.renderPOSCashier();" class="flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${cart.type === 'Resep' ? 'bg-primary text-white shadow-sm' : 'bg-white border border-borderLight text-textMuted hover:bg-slate-100'}">
                                <i data-lucide="file-text" class="w-3.5 h-3.5"></i> Penjualan Resep / Racik
                            </button>
                        </div>

                        <div class="p-4 space-y-3 flex-1 overflow-y-auto">
                            <!-- Customer & Resep Info -->
                            ${cart.type === 'Resep' ? `
                            <div class="bg-blue-50/60 border border-blue-200 rounded-xl p-3 space-y-2 text-xs">
                                <div class="font-bold text-blue-900 flex items-center gap-1.5">
                                    <i data-lucide="file-text" class="w-3.5 h-3.5 text-blue-600"></i> Informasi Resep Dokter
                                </div>
                                <div class="grid grid-cols-2 gap-2">
                                    <div>
                                        <label class="block text-[10px] font-semibold text-textMuted uppercase mb-0.5">Dokter Peresep</label>
                                        <input type="text" value="${cart.doctorName}" onchange="App.state.posCart.doctorName = this.value;" placeholder="dr. Ahmad, Sp.PD" class="w-full px-2 py-1 border border-borderLight rounded text-xs bg-white">
                                    </div>
                                    <div>
                                        <label class="block text-[10px] font-semibold text-textMuted uppercase mb-0.5">Nama Pasien</label>
                                        <input type="text" value="${cart.customerName}" onchange="App.state.posCart.customerName = this.value;" placeholder="Nama Pasien" class="w-full px-2 py-1 border border-borderLight rounded text-xs bg-white">
                                    </div>
                                    <div>
                                        <label class="block text-[10px] font-semibold text-textMuted uppercase mb-0.5">No. Resep</label>
                                        <input type="text" value="${cart.recipeNumber}" onchange="App.state.posCart.recipeNumber = this.value;" placeholder="RSP-001" class="w-full px-2 py-1 border border-borderLight rounded text-xs bg-white font-mono">
                                    </div>
                                    <div>
                                        <label class="block text-[10px] font-semibold text-textMuted uppercase mb-0.5">Tuslah / Jasa Racik (Rp)</label>
                                        <input type="number" min="0" value="${cart.tuslahFee}" onchange="App.state.posCart.tuslahFee = Number(this.value)||0; App.renderPOSCashier();" placeholder="5000" class="w-full px-2 py-1 border border-borderLight rounded text-xs bg-white text-right font-medium">
                                    </div>
                                </div>
                            </div>
                            ` : `
                            <div class="flex items-center justify-between text-xs bg-slate-50 p-2.5 rounded-lg border border-borderLight">
                                <span class="text-textMuted font-medium">Pelanggan / Pasien:</span>
                                <input type="text" value="${cart.customerName}" onchange="App.state.posCart.customerName = this.value;" class="px-2 py-1 border border-borderLight rounded bg-white text-xs text-right font-medium" placeholder="Umum">
                            </div>
                            `}

                            <!-- Cart Items Table -->
                            <div class="border border-borderLight rounded-lg overflow-hidden">
                                <table class="w-full text-left text-xs">
                                    <thead class="bg-slate-50 uppercase text-[10px] text-textMuted border-b border-borderLight">
                                        <tr>
                                            <th class="px-3 py-2 font-medium">Obat</th>
                                            <th class="px-2 py-2 font-medium text-center">Qty</th>
                                            <th class="px-3 py-2 font-medium text-right">Subtotal</th>
                                            <th class="px-2 py-2 text-center"></th>
                                        </tr>
                                    </thead>
                                    <tbody class="divide-y border-borderLight">
                                        ${cart.items.length > 0 ? cart.items.map((item, idx) => {
                                            const itemExp = this.getProductExpiryStatus(item.expiryDate);
                                            return `
                                        <tr class="${itemExp.isExpired ? 'bg-rose-50/50' : ''}">
                                            <td class="px-3 py-2">
                                                <div class="font-semibold text-textMain line-clamp-1">${item.name}</div>
                                                <div class="flex flex-wrap items-center gap-1.5 text-[10px] text-textMuted mt-0.5">
                                                    <span>Batch: <b class="font-mono text-slate-700">${item.batch || '-'}</b></span>
                                                    <span>•</span>
                                                    <span class="${itemExp.isExpired ? 'text-danger font-bold' : (itemExp.isNearExpiry ? 'text-amber-700 font-semibold' : 'text-slate-600')}">ED: ${item.expiryDate ? Utils.formatDate(item.expiryDate) : '-'}</span>
                                                    ${itemExp.isExpired ? '<span class="px-1 py-0.2 bg-rose-100 text-rose-700 rounded text-[9px] font-bold">EXPIRED</span>' : ''}
                                                </div>
                                                <div class="text-[10px] text-textMuted mt-0.5">${Utils.formatCurrency(item.hna)} / ${item.unit}</div>
                                            </td>
                                            <td class="px-2 py-2 text-center">
                                                <div class="flex items-center justify-center gap-1">
                                                    <button onclick="App.updatePOSCartQty(${idx}, ${item.qty - 1})" class="w-5 h-5 bg-slate-100 hover:bg-slate-200 rounded flex items-center justify-center font-bold text-xs">-</button>
                                                    <span class="w-6 text-center font-bold">${item.qty}</span>
                                                    <button onclick="App.updatePOSCartQty(${idx}, ${item.qty + 1})" class="w-5 h-5 bg-slate-100 hover:bg-slate-200 rounded flex items-center justify-center font-bold text-xs">+</button>
                                                </div>
                                            </td>
                                            <td class="px-3 py-2 text-right font-bold text-textMain">
                                                ${Utils.formatCurrency(item.subtotal)}
                                            </td>
                                            <td class="px-2 py-2 text-center">
                                                <button onclick="App.removePOSCartItem(${idx})" class="p-1 text-textMuted hover:text-danger rounded" title="Hapus Item">
                                                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                                                </button>
                                            </td>
                                        </tr>
                                            `;
                                        }).join('') : `
                                        <tr>
                                            <td colspan="4" class="p-6 text-center text-textMuted text-xs">
                                                Keranjang belanja masih kosong.<br>Klik obat di sebelah kiri untuk menambah.
                                            </td>
                                        </tr>
                                        `}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <!-- Summary & Checkout Footer -->
                        <div class="p-4 border-t border-borderLight bg-slate-50 space-y-3">
                            <div class="space-y-1 text-xs">
                                <div class="flex justify-between text-textMuted">
                                    <span>Subtotal Barang:</span>
                                    <span class="font-medium text-textMain">${Utils.formatCurrency(cartSubtotal)}</span>
                                </div>
                                ${cart.type === 'Resep' ? `
                                <div class="flex justify-between text-textMuted">
                                    <span>Tuslah / Embalase:</span>
                                    <span class="font-medium text-textMain">${Utils.formatCurrency(tuslah)}</span>
                                </div>
                                ` : ''}
                                <div class="flex justify-between items-center text-textMuted pt-1">
                                    <span>Diskon Pasien (Rp):</span>
                                    <input type="number" min="0" value="${cart.discountValue}" onchange="App.state.posCart.discountValue = Number(this.value)||0; App.renderPOSCashier();" class="w-24 px-2 py-0.5 border border-borderLight rounded text-xs text-right font-medium bg-white">
                                </div>
                                <div class="flex justify-between items-center text-sm font-bold text-textMain pt-2 border-t border-borderLight">
                                    <span>GRAND TOTAL:</span>
                                    <span class="text-xl text-emerald-600 font-extrabold">${Utils.formatCurrency(cartGrandTotal)}</span>
                                </div>
                            </div>

                            <div class="flex gap-2 pt-1">
                                <button onclick="App.clearPOSCart()" ${cart.items.length === 0 ? 'disabled' : ''} class="px-3 py-2.5 bg-slate-200 text-textMain hover:bg-slate-300 rounded-xl text-xs font-semibold transition-colors ${cart.items.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}">
                                    Reset
                                </button>
                                <button onclick="App.openPOSPaymentModal(${cartGrandTotal})" ${cart.items.length === 0 ? 'disabled' : ''} class="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 shadow-md transition-colors ${cart.items.length === 0 ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}">
                                    <i data-lucide="credit-card" class="w-4 h-4"></i> BAYAR & CETAK STRUK
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        lucide.createIcons();

        if (preserveSearchFocus) {
            const searchInput = document.getElementById('pos-search-input');
            if (searchInput) {
                searchInput.focus();
                const val = searchInput.value;
                searchInput.value = '';
                searchInput.value = val;
            }
        }
    },

    addPOSToCart(sku) {
        const product = InventoryService.getProduct(sku);
        if (!product) return;

        // 1. Hard-Stop Expired Guard
        const expInfo = this.getProductExpiryStatus(product.expiryDate);
        if (expInfo.isExpired) {
            UI.showToast(`⛔ HARD-STOP KASIR: Obat "${product.name}" (Batch: ${product.batch || '-'}) sudah KADALUARSA (${Utils.formatDate(product.expiryDate)})! Transaksi ditolak demi keselamatan pasien.`, 'error');
            return;
        }

        // 2. POS Stock Check
        const posStock = product.posStock || 0;
        if (posStock <= 0) {
            UI.showToast(`Stok ${product.name} habis di Etalase/POS! (Tersedia ${product.stock} ${product.unit} di Gudang Utama - silakan lakukan Transfer Stok).`, 'error');
            return;
        }

        // 3. Near-Expiry Warning Notification
        if (expInfo.isNearExpiry) {
            UI.showToast(`⚠️ Peringatan: "${product.name}" mendekati masa kadaluarsa (${expInfo.daysLeft} hari lagi - ED: ${Utils.formatDate(product.expiryDate)}).`, 'warning');
        }

        const items = this.state.posCart.items;
        const existingIndex = items.findIndex(i => i.sku === sku);

        if (existingIndex > -1) {
            if (items[existingIndex].qty + 1 > posStock) {
                UI.showToast(`Jumlah melebihi stok etalase POS (${posStock} ${product.unit}). Tersedia ${product.stock} di Gudang.`, 'warning');
                return;
            }
            items[existingIndex].qty += 1;
            items[existingIndex].subtotal = items[existingIndex].qty * items[existingIndex].hna;
        } else {
            items.push({
                sku: product.sku,
                name: product.name,
                unit: product.unit,
                hna: product.hna,
                qty: 1,
                batch: product.batch || '',
                expiryDate: product.expiryDate || '',
                subtotal: product.hna
            });
        }
        UI.showToast(`Ditambahkan: ${product.name}`, 'success');
        this.renderPOSCashier();
    },

    updatePOSCartQty(index, newQty) {
        const items = this.state.posCart.items;
        if (index >= 0 && index < items.length) {
            if (newQty <= 0) {
                items.splice(index, 1);
            } else {
                const product = InventoryService.getProduct(items[index].sku);
                if (product) {
                    const expInfo = this.getProductExpiryStatus(product.expiryDate);
                    if (expInfo.isExpired) {
                        UI.showToast(`⛔ Obat "${product.name}" berstatus kadaluarsa dan tidak dapat ditambah!`, 'error');
                        return;
                    }
                    const posStock = product.posStock || 0;
                    if (newQty > posStock) {
                        UI.showToast(`Stok etalase POS tidak mencukupi (Tersedia: ${posStock} ${product.unit})`, 'warning');
                        return;
                    }
                }
                items[index].qty = newQty;
                items[index].subtotal = items[index].qty * items[index].hna;
            }
            this.renderPOSCashier();
        }
    },

    removePOSCartItem(index) {
        this.state.posCart.items.splice(index, 1);
        this.renderPOSCashier();
    },

    clearPOSCart() {
        this.state.posCart.items = [];
        this.state.posCart.doctorName = '';
        this.state.posCart.recipeNumber = '';
        this.state.posCart.tuslahFee = 0;
        this.state.posCart.discountValue = 0;
        this.renderPOSCashier();
    },

    openPOSPaymentModal(grandTotal) {
        if (grandTotal <= 0 || this.state.posCart.items.length === 0) return;

        const activeTenant = Storage.getActiveTenant();
        const container = document.getElementById('modal-container');
        
        container.innerHTML = `
            <div class="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden transform scale-95 transition-transform duration-200" id="modal-content">
                <div class="p-4 bg-emerald-600 text-white flex justify-between items-center">
                    <h3 class="font-bold text-lg flex items-center gap-2">
                        <i data-lucide="wallet" class="w-5 h-5"></i> Pembayaran Kasir
                    </h3>
                    <button onclick="document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none')" class="text-white/80 hover:text-white">
                        <i data-lucide="x" class="w-5 h-5"></i>
                    </button>
                </div>

                <div class="p-6 space-y-5">
                    <div class="bg-slate-50 border border-borderLight rounded-xl p-4 text-center">
                        <span class="text-xs font-semibold text-textMuted uppercase tracking-wider block mb-1">Total Tagihan Transaksi</span>
                        <div class="text-3xl font-extrabold text-emerald-600">${Utils.formatCurrency(grandTotal)}</div>
                    </div>

                    <!-- Payment Method Tabs -->
                    <div>
                        <label class="block text-xs font-bold text-textMain mb-2 uppercase tracking-wider">Metode Pembayaran</label>
                        <div class="grid grid-cols-4 gap-2 text-xs font-bold">
                            <button type="button" id="pay-btn-tunai" onclick="App.selectPOSPayMethod('Tunai', ${grandTotal})" class="py-2.5 border-2 rounded-xl transition-all border-emerald-600 bg-emerald-50 text-emerald-800">
                                Tunai
                            </button>
                            <button type="button" id="pay-btn-qris" onclick="App.selectPOSPayMethod('QRIS', ${grandTotal})" class="py-2.5 border-2 border-borderLight rounded-xl transition-all text-textMuted hover:bg-slate-50">
                                QRIS
                            </button>
                            <button type="button" id="pay-btn-transfer" onclick="App.selectPOSPayMethod('Transfer', ${grandTotal})" class="py-2.5 border-2 border-borderLight rounded-xl transition-all text-textMuted hover:bg-slate-50">
                                Bank Transfer
                            </button>
                            <button type="button" id="pay-btn-debit" onclick="App.selectPOSPayMethod('Debit/Kredit', ${grandTotal})" class="py-2.5 border-2 border-borderLight rounded-xl transition-all text-textMuted hover:bg-slate-50">
                                EDC / Debit
                            </button>
                        </div>
                    </div>

                    <!-- Dynamic Payment Content -->
                    <div id="pos-payment-details-container">
                        <!-- Default Tunai View -->
                        <div class="space-y-3">
                            <div>
                                <label class="block text-xs font-semibold text-textMuted mb-1">Uang Diterima (Rp)</label>
                                <input type="number" id="pos-pay-paid-input" value="${grandTotal}" onkeyup="App.calculatePOSChange(${grandTotal})" onfocus="this.select()" class="w-full px-4 py-3 border-2 border-primary rounded-xl font-bold text-xl text-right text-textMain focus:outline-none">
                            </div>
                            <div class="flex flex-wrap gap-1.5 text-xs">
                                <button type="button" onclick="document.getElementById('pos-pay-paid-input').value = ${grandTotal}; App.calculatePOSChange(${grandTotal});" class="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg font-semibold">Uang Pas</button>
                                <button type="button" onclick="document.getElementById('pos-pay-paid-input').value = 20000; App.calculatePOSChange(${grandTotal});" class="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg font-semibold">Rp 20.000</button>
                                <button type="button" onclick="document.getElementById('pos-pay-paid-input').value = 50000; App.calculatePOSChange(${grandTotal});" class="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg font-semibold">Rp 50.000</button>
                                <button type="button" onclick="document.getElementById('pos-pay-paid-input').value = 100000; App.calculatePOSChange(${grandTotal});" class="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg font-semibold">Rp 100.000</button>
                                <button type="button" onclick="document.getElementById('pos-pay-paid-input').value = 200000; App.calculatePOSChange(${grandTotal});" class="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg font-semibold">Rp 200.000</button>
                            </div>
                            <div class="pt-3 border-t border-borderLight flex justify-between items-center">
                                <span class="text-sm font-bold text-textMain">Kembalian:</span>
                                <span id="pos-pay-change-display" class="text-2xl font-bold text-emerald-600">Rp 0</span>
                            </div>
                        </div>
                    </div>

                    <div class="flex justify-end gap-3 pt-4 border-t border-borderLight">
                        <button type="button" onclick="document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none')" class="px-5 py-2.5 bg-slate-100 text-textMain rounded-xl font-medium text-sm">Batal</button>
                        <button type="button" onclick="App.processPOSPayment(${grandTotal})" class="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm flex items-center gap-2 shadow-md">
                            <i data-lucide="check-circle" class="w-4 h-4"></i> SIMPAN & CETAK STRUK
                        </button>
                    </div>
                </div>
            </div>
        `;

        this.state.posCart.selectedPaymentMethod = 'Tunai';
        container.classList.remove('opacity-0', 'pointer-events-none');
        setTimeout(() => {
            document.getElementById('modal-content').classList.remove('scale-95');
            lucide.createIcons();
            this.calculatePOSChange(grandTotal);
        }, 10);
    },

    selectPOSPayMethod(method, grandTotal) {
        this.state.posCart.selectedPaymentMethod = method;
        ['Tunai', 'QRIS', 'Transfer', 'Debit/Kredit'].forEach(m => {
            const btn = document.getElementById(`pay-btn-${m.toLowerCase().replace('/', '')}`);
            if (btn) {
                if (m === method) {
                    btn.className = 'py-2.5 border-2 rounded-xl transition-all border-emerald-600 bg-emerald-50 text-emerald-800 font-bold';
                } else {
                    btn.className = 'py-2.5 border-2 border-borderLight rounded-xl transition-all text-textMuted hover:bg-slate-50 font-medium';
                }
            }
        });

        const detailContainer = document.getElementById('pos-payment-details-container');
        if (!detailContainer) return;

        if (method === 'Tunai') {
            detailContainer.innerHTML = `
                <div class="space-y-3">
                    <div>
                        <label class="block text-xs font-semibold text-textMuted mb-1">Uang Diterima (Rp)</label>
                        <input type="number" id="pos-pay-paid-input" value="${grandTotal}" onkeyup="App.calculatePOSChange(${grandTotal})" onfocus="this.select()" class="w-full px-4 py-3 border-2 border-primary rounded-xl font-bold text-xl text-right text-textMain focus:outline-none">
                    </div>
                    <div class="flex flex-wrap gap-1.5 text-xs">
                        <button type="button" onclick="document.getElementById('pos-pay-paid-input').value = ${grandTotal}; App.calculatePOSChange(${grandTotal});" class="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg font-semibold">Uang Pas</button>
                        <button type="button" onclick="document.getElementById('pos-pay-paid-input').value = 20000; App.calculatePOSChange(${grandTotal});" class="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg font-semibold">Rp 20.000</button>
                        <button type="button" onclick="document.getElementById('pos-pay-paid-input').value = 50000; App.calculatePOSChange(${grandTotal});" class="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg font-semibold">Rp 50.000</button>
                        <button type="button" onclick="document.getElementById('pos-pay-paid-input').value = 100000; App.calculatePOSChange(${grandTotal});" class="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg font-semibold">Rp 100.000</button>
                        <button type="button" onclick="document.getElementById('pos-pay-paid-input').value = 200000; App.calculatePOSChange(${grandTotal});" class="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg font-semibold">Rp 200.000</button>
                    </div>
                    <div class="pt-3 border-t border-borderLight flex justify-between items-center">
                        <span class="text-sm font-bold text-textMain">Kembalian:</span>
                        <span id="pos-pay-change-display" class="text-2xl font-bold text-emerald-600">Rp 0</span>
                    </div>
                </div>
            `;
            this.calculatePOSChange(grandTotal);
        } else if (method === 'QRIS') {
            detailContainer.innerHTML = `
                <div class="bg-slate-50 border border-borderLight rounded-xl p-4 text-center space-y-2">
                    <p class="text-xs font-semibold text-textMuted">Scan Kode QRIS Statis / Dinamis Apotek</p>
                    <div class="w-36 h-36 mx-auto bg-white p-2 border border-slate-300 rounded-xl flex items-center justify-center shadow-inner">
                        <div class="text-center">
                            <i data-lucide="qr-code" class="w-24 h-24 text-slate-800 mx-auto"></i>
                            <span class="text-[9px] font-mono font-bold block text-slate-600 mt-1">NMID: ID10202688401</span>
                        </div>
                    </div>
                    <p class="text-[11px] text-emerald-700 font-bold">Status: Siap Menerima Pembayaran QRIS (${Utils.formatCurrency(grandTotal)})</p>
                </div>
            `;
            lucide.createIcons();
        } else {
            detailContainer.innerHTML = `
                <div class="bg-slate-50 border border-borderLight rounded-xl p-4 space-y-2 text-xs">
                    <p class="font-bold text-textMain">Detail Non-Tunai (${method})</p>
                    <div class="space-y-1">
                        <div class="flex justify-between"><span>Bank:</span><span class="font-semibold">BCA / Mandiri / BRI</span></div>
                        <div class="flex justify-between"><span>No. Rekening:</span><span class="font-mono font-bold">123-456-7890</span></div>
                        <div class="flex justify-between"><span>Atas Nama:</span><span class="font-semibold">${Storage.getActiveTenant().name}</span></div>
                    </div>
                </div>
            `;
        }
    },

    calculatePOSChange(grandTotal) {
        const paidEl = document.getElementById('pos-pay-paid-input');
        const changeEl = document.getElementById('pos-pay-change-display');
        if (!paidEl || !changeEl) return;

        const paid = Number(paidEl.value) || 0;
        const change = Math.max(0, paid - grandTotal);
        changeEl.textContent = Utils.formatCurrency(change);
        if (paid < grandTotal) {
            changeEl.className = 'text-2xl font-bold text-danger';
            changeEl.textContent = 'Uang Kurang';
        } else {
            changeEl.className = 'text-2xl font-bold text-emerald-600';
        }
    },

    processPOSPayment(grandTotal) {
        const cart = this.state.posCart;

        // Hard-Stop Secondary Guard: Cek apakah ada item expired di keranjang
        const expiredItem = cart.items.find(item => {
            const expInfo = this.getProductExpiryStatus(item.expiryDate);
            return expInfo.isExpired;
        });
        if (expiredItem) {
            UI.showToast(`⛔ PEMBAYARAN DITOLAK: Keranjang belanja memuat obat kadaluarsa: "${expiredItem.name}" (Batch: ${expiredItem.batch || '-'}). Harap hapus item tersebut terlebih dahulu!`, 'error');
            return;
        }

        let paidAmount = grandTotal;
        
        if (cart.selectedPaymentMethod === 'Tunai') {
            const paidEl = document.getElementById('pos-pay-paid-input');
            paidAmount = paidEl ? (Number(paidEl.value) || 0) : grandTotal;
            if (paidAmount < grandTotal) {
                UI.showToast("Uang yang diterima kurang dari total tagihan!", "error");
                return;
            }
        }

        const saleData = {
            type: cart.type,
            cashier: this.state.currentUser ? this.state.currentUser.name : 'Kasir Farmasi',
            customerName: cart.customerName || 'Umum / Pasien',
            doctorName: cart.doctorName || '-',
            recipeNumber: cart.recipeNumber || '-',
            items: cart.items,
            subtotal: cart.items.reduce((s, i) => s + i.subtotal, 0),
            discount: Number(cart.discountValue) || 0,
            tuslah: cart.type === 'Resep' ? (Number(cart.tuslahFee) || 0) : 0,
            grandTotal: grandTotal,
            paymentMethod: cart.selectedPaymentMethod || 'Tunai',
            paidAmount: paidAmount
        };

        const newSale = POSSalesService.createSale(saleData);

        document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none');
        UI.showToast(`✅ Transaksi ${newSale.invoiceNo} berhasil disimpan & stok diperbarui!`, 'success');

        this.clearPOSCart();
        this.printPOSReceipt(newSale.id);
    },

    printPOSReceipt(saleId) {
        const sale = POSSalesService.getSale(saleId);
        if (!sale) return;

        const settings = SettingsService.getSettings();
        const container = document.getElementById('modal-container');

        container.innerHTML = `
            <div class="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden transform scale-95 transition-transform duration-200 text-slate-800" id="modal-content">
                <div class="p-4 bg-slate-900 text-white flex justify-between items-center no-print">
                    <h3 class="font-bold text-sm flex items-center gap-2">
                        <i data-lucide="printer" class="w-4 h-4"></i> Struk Transaksi Kasir
                    </h3>
                    <button onclick="document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none')" class="text-white/80 hover:text-white">
                        <i data-lucide="x" class="w-4 h-4"></i>
                    </button>
                </div>

                <!-- Printable Receipt Thermal Box 58mm/80mm -->
                <div class="p-6 font-mono text-xs space-y-3 bg-white" id="printable-pos-receipt">
                    <div class="text-center border-b border-dashed border-slate-300 pb-3">
                        <h2 class="font-bold text-sm text-black uppercase">${settings.pharmacyName || Storage.getActiveTenant().name}</h2>
                        <p class="text-[10px] text-slate-600">${settings.address || 'Jl. Raya Apotek No. 1'}</p>
                        <p class="text-[10px] text-slate-600">${settings.phone || '-'}</p>
                        <p class="text-[9px] text-slate-500 mt-1">SIA: ${settings.siaNumber || '-'} | SIPA: ${settings.sipaNumber || '-'}</p>
                    </div>

                    <div class="space-y-0.5 text-[11px] border-b border-dashed border-slate-300 pb-2">
                        <div class="flex justify-between"><span>No. Nota:</span><span class="font-bold">${sale.invoiceNo}</span></div>
                        <div class="flex justify-between"><span>Tgl:</span><span>${sale.date}</span></div>
                        <div class="flex justify-between"><span>Kasir:</span><span>${sale.cashier.split(' ')[0]}</span></div>
                        <div class="flex justify-between"><span>Jenis:</span><span class="font-bold">${sale.type}</span></div>
                        ${sale.type === 'Resep' ? `
                        <div class="flex justify-between"><span>Dokter:</span><span>${sale.doctorName}</span></div>
                        <div class="flex justify-between"><span>Pasien:</span><span>${sale.customerName}</span></div>
                        ` : ''}
                    </div>

                    <!-- Items Table -->
                    <div class="border-b border-dashed border-slate-300 pb-2 space-y-1.5">
                        ${sale.items.map(item => `
                            <div>
                                <div class="font-bold text-[11px]">${item.name}</div>
                                <div class="text-[9px] text-slate-500 pl-2">Batch: ${item.batch || '-'} | ED: ${item.expiryDate ? Utils.formatDate(item.expiryDate) : '-'}</div>
                                <div class="flex justify-between text-[10px] text-slate-600 pl-2">
                                    <span>${item.qty} x ${Utils.formatCurrency(item.hna)}</span>
                                    <span class="font-bold text-slate-900">${Utils.formatCurrency(item.subtotal)}</span>
                                </div>
                            </div>
                        `).join('')}
                    </div>

                    <!-- Totals -->
                    <div class="space-y-1 text-[11px] border-b border-dashed border-slate-300 pb-2">
                        <div class="flex justify-between"><span>Subtotal:</span><span>${Utils.formatCurrency(sale.subtotal)}</span></div>
                        ${sale.tuslah > 0 ? `<div class="flex justify-between"><span>Tuslah/Jasa:</span><span>${Utils.formatCurrency(sale.tuslah)}</span></div>` : ''}
                        ${sale.discount > 0 ? `<div class="flex justify-between"><span>Diskon:</span><span>-${Utils.formatCurrency(sale.discount)}</span></div>` : ''}
                        <div class="flex justify-between font-bold text-sm pt-1 border-t border-slate-200">
                            <span>TOTAL:</span>
                            <span>${Utils.formatCurrency(sale.grandTotal)}</span>
                        </div>
                        <div class="flex justify-between"><span>Bayar (${sale.paymentMethod}):</span><span>${Utils.formatCurrency(sale.paidAmount)}</span></div>
                        <div class="flex justify-between"><span>Kembali:</span><span>${Utils.formatCurrency(sale.changeAmount)}</span></div>
                    </div>

                    <div class="text-center text-[10px] text-slate-600 pt-1 space-y-1">
                        <p class="italic font-medium">-- Terima Kasih & Semoga Lekas Sembuh --</p>
                        <p class="text-[8px] text-slate-400 font-mono">PharmaFlow POS Medikal v1.2</p>
                    </div>
                </div>

                <div class="p-4 bg-slate-50 border-t border-borderLight flex justify-end gap-2 no-print">
                    <button onclick="document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none')" class="px-4 py-2 bg-slate-200 text-textMain rounded-xl text-xs font-semibold">Tutup</button>
                    <button onclick="window.print()" class="px-4 py-2 bg-primary text-white rounded-xl text-xs font-bold flex items-center gap-1.5">
                        <i data-lucide="printer" class="w-3.5 h-3.5"></i> CETAK STRUK
                    </button>
                </div>
            </div>
        `;

        container.classList.remove('opacity-0', 'pointer-events-none');
        setTimeout(() => {
            document.getElementById('modal-content').classList.remove('scale-95');
            lucide.createIcons();
        }, 10);
    },

    renderPOSHistory() {
        const container = document.getElementById('view-pos-history');
        const sales = POSSalesService.getAllSales();
        const stats = POSSalesService.getStats();

        container.innerHTML = `
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 class="text-2xl font-bold">Riwayat Penjualan & Shift Kasir</h2>
                    <p class="text-textMuted text-sm mt-1">Daftar seluruh transaksi kasir pasien (Non-Resep & Resep).</p>
                </div>
                <button onclick="App.navigate('pos-cashier')" class="px-4 py-2 bg-primary text-white rounded-md hover:bg-primaryHover flex items-center gap-2 text-sm font-medium shadow-sm transition-colors">
                    <i data-lucide="shopping-bag" class="w-4 h-4"></i> Buka Kasir Penjualan
                </button>
            </div>

            <!-- Stats Summary Cards -->
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div class="bg-bgCard border border-borderLight rounded-xl p-4 shadow-sm">
                    <span class="text-xs text-textMuted font-semibold uppercase">Total Penjualan</span>
                    <div class="text-2xl font-bold text-primary mt-1">${Utils.formatCurrency(stats.totalRevenue)}</div>
                </div>
                <div class="bg-bgCard border border-borderLight rounded-xl p-4 shadow-sm">
                    <span class="text-xs text-textMuted font-semibold uppercase">Jumlah Transaksi</span>
                    <div class="text-2xl font-bold text-textMain mt-1">${stats.totalSales} Transaksi</div>
                </div>
                <div class="bg-bgCard border border-borderLight rounded-xl p-4 shadow-sm">
                    <span class="text-xs text-textMuted font-semibold uppercase">Penjualan Bebas (OTC)</span>
                    <div class="text-2xl font-bold text-emerald-600 mt-1">${stats.otcCount} Transaksi</div>
                </div>
                <div class="bg-bgCard border border-borderLight rounded-xl p-4 shadow-sm">
                    <span class="text-xs text-textMuted font-semibold uppercase">Penjualan Resep Dokter</span>
                    <div class="text-2xl font-bold text-blue-600 mt-1">${stats.resepCount} Transaksi</div>
                </div>
            </div>

            <!-- Transactions Table -->
            <div class="bg-bgCard border border-borderLight rounded-xl shadow-sm overflow-hidden">
                <div class="overflow-x-auto table-container">
                    <table class="w-full text-left text-sm whitespace-nowrap">
                        <thead class="text-textMuted bg-slate-50 uppercase text-xs">
                            <tr>
                                <th class="px-5 py-4 font-medium">No. Nota</th>
                                <th class="px-5 py-4 font-medium">Tanggal / Waktu</th>
                                <th class="px-5 py-4 font-medium">Jenis</th>
                                <th class="px-5 py-4 font-medium">Pelanggan / Dokter</th>
                                <th class="px-5 py-4 font-medium">Metode</th>
                                <th class="px-5 py-4 font-medium text-right">Total Transaksi</th>
                                <th class="px-5 py-4 font-medium text-center">Struk</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y border-borderLight">
                            ${sales.length > 0 ? sales.map(s => `
                                <tr class="hover:bg-slate-50">
                                    <td class="px-5 py-4 font-bold text-primary">${s.invoiceNo}</td>
                                    <td class="px-5 py-4 text-textMuted">${s.date}</td>
                                    <td class="px-5 py-4">
                                        <span class="px-2.5 py-1 rounded-full text-xs font-semibold ${s.type === 'Resep' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'}">${s.type}</span>
                                    </td>
                                    <td class="px-5 py-4">
                                        <div class="font-medium text-textMain">${s.customerName}</div>
                                        <div class="text-xs text-textMuted">${s.doctorName !== '-' ? `Dokter: ${s.doctorName}` : 'Umum'}</div>
                                    </td>
                                    <td class="px-5 py-4 font-medium">${s.paymentMethod}</td>
                                    <td class="px-5 py-4 text-right font-bold text-textMain">${Utils.formatCurrency(s.grandTotal)}</td>
                                    <td class="px-5 py-4 text-center">
                                        <button onclick="App.printPOSReceipt('${s.id}')" class="p-1.5 bg-slate-100 hover:bg-slate-200 text-textMain rounded-lg text-xs font-medium inline-flex items-center gap-1">
                                            <i data-lucide="printer" class="w-3.5 h-3.5"></i> Struk
                                        </button>
                                    </td>
                                </tr>
                            `).join('') : `
                                <tr>
                                    <td colspan="7" class="p-8 text-center text-textMuted">Belum ada riwayat transaksi penjualan kasir.</td>
                                </tr>
                            `}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        lucide.createIcons();
    },

    openCreateTenantModal() {
        const container = document.getElementById('modal-container');
        container.innerHTML = `
            <div class="bg-white rounded-xl shadow-xl w-full max-w-sm transform scale-95 transition-transform duration-200" id="modal-content">
                <div class="p-6">
                    <h3 class="text-lg font-bold text-textMain mb-2">Tambah Client Apotek (SaaS Room)</h3>
                    <p class="text-xs text-textMuted mb-4">Buat ruang terisolasi baru untuk client apotek baru Anda. Client baru akan memiliki database terpisah.</p>
                    <form id="tenant-form" class="space-y-4" onsubmit="event.preventDefault(); App.createTenant();">
                        <div>
                            <label class="block text-xs font-medium text-textMuted mb-1">Nama Apotek / Client <span class="text-danger">*</span></label>
                            <input type="text" id="tenant-modal-name" placeholder="e.g. Apotek Medika Farma B" class="w-full px-3 py-2 border border-borderLight rounded-md text-sm focus:ring-1 focus:ring-primary" required>
                        </div>
                        <div class="flex justify-end gap-3 pt-2">
                            <button type="button" onclick="document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none')" class="px-4 py-2 bg-slate-100 text-textMain rounded-md text-sm font-medium">Batal</button>
                            <button type="submit" class="px-4 py-2 bg-primary text-white rounded-md text-sm font-medium">Buat Ruang Client</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        container.classList.remove('opacity-0', 'pointer-events-none');
        setTimeout(() => document.getElementById('modal-content').classList.remove('scale-95'), 10);
    },

    createTenant() {
        const name = document.getElementById('tenant-modal-name').value.trim();
        if (!name) return;
        
        const id = 'client_' + Date.now();
        const newTenant = { id, name, isDemo: false };  // isDemo: false → clean database
        const tenants = Storage.getTenants();
        tenants.push(newTenant);
        Storage.saveTenants(tenants);
        
        Storage.setActiveTenant(newTenant);
        this.init();
        
        UI.showToast(`✅ Ruang client baru berhasil dibuat: ${name}!`, 'success');
        document.getElementById('modal-container').classList.add('opacity-0', 'pointer-events-none');
        this.showLoginScreen();
    },

    handleTenantChange(tenantId) {
        const tenants = Storage.getTenants();
        const selected = tenants.find(t => t.id === tenantId);
        if (selected) {
            Storage.setActiveTenant(selected);
            this.init();
            UI.showToast(`Berpindah ke client: ${selected.name}`, 'info');
            this.showLoginScreen();
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
