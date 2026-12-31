const DemoData = {
    suppliers: [
        "PT Anugerah Pharmindo Lestari",
        "PT Kimia Farma Trading & Distribution",
        "PT Enseval Putera Megatrading",
        "PT Global Medika",
        "PT Indofarma Global Medika"
    ],
    products: [
        { sku: "PRD-001", name: "Paracetamol 500mg", formulation: "Tablet", stock: 15, posStock: 10, minStock: 20, unit: "Box", hna: 25000, category: "Obat Reguler", batch: "BT-2026-0451", expiryDate: "2027-03-15", location: "Rak A-01" },
        { sku: "PRD-002", name: "Amoxicillin 500mg", formulation: "Kapsul", stock: 50, posStock: 15, minStock: 30, unit: "Box", hna: 45000, category: "OOT / Obat Keras", batch: "BT-2026-0312", expiryDate: "2027-06-20", location: "Rak A-02" },
        { sku: "PRD-003", name: "Cetirizine 10mg", formulation: "Tablet", stock: 8, posStock: 5, minStock: 15, unit: "Strip", hna: 8000, category: "Obat Reguler", batch: "BT-2025-1188", expiryDate: "2026-11-30", location: "Rak B-01" },
        { sku: "PRD-004", name: "Omeprazole 20mg", formulation: "Kapsul", stock: 120, posStock: 25, minStock: 50, unit: "Box", hna: 35000, category: "Obat Reguler", batch: "BT-2026-0289", expiryDate: "2028-01-10", location: "Rak A-03" },
        { sku: "PRD-005", name: "Amlodipine 10mg", formulation: "Tablet", stock: 5, posStock: 5, minStock: 20, unit: "Box", hna: 30000, category: "OOT / Obat Keras", batch: "BT-2026-0100", expiryDate: "2026-09-25", location: "Rak B-02" },
        { sku: "PRD-006", name: "Vitamin C 500mg", formulation: "Tablet Hisap", stock: 200, posStock: 40, minStock: 100, unit: "Bottle", hna: 20000, category: "Obat Reguler", batch: "BT-2026-0670", expiryDate: "2028-08-05", location: "Rak C-01" },
        { sku: "PRD-007", name: "Metformin 500mg", formulation: "Tablet", stock: 35, posStock: 10, minStock: 25, unit: "Box", hna: 28000, category: "OOT / Obat Keras", batch: "BT-2026-0402", expiryDate: "2027-12-01", location: "Rak A-04" },
        { sku: "PRD-008", name: "Codein 10mg", formulation: "Tablet", stock: 10, posStock: 2, minStock: 5, unit: "Strip", hna: 55000, category: "Narkotika", batch: "BT-2026-0088", expiryDate: "2027-04-18", location: "Lemari Narkotika" },
        { sku: "PRD-009", name: "Sarung Tangan Latex M", formulation: "-", stock: 45, posStock: 10, minStock: 30, unit: "Box", hna: 65000, category: "Alkes", batch: "BT-2026-0555", expiryDate: "2029-01-01", location: "Rak D-01" },
        { sku: "PRD-010", name: "Infus NaCl 0.9% 500ml", formulation: "Cairan Infus", stock: 60, posStock: 12, minStock: 40, unit: "Bottle", hna: 18000, category: "Alkes", batch: "BT-2026-0330", expiryDate: "2027-09-10", location: "Rak D-02" }
    ],
    categories: [
        "Obat Reguler",
        "OOT / Obat Keras",
        "Narkotika",
        "Alkes"
    ],
    units: [
        "Box", "Strip", "Vial", "Tube", "Pcs", "Bottle", "Pack", "Sachet"
    ],
    locations: [
        "Rak A-01", "Rak A-02", "Rak A-03", "Rak A-04",
        "Rak B-01", "Rak B-02",
        "Rak C-01",
        "Rak D-01", "Rak D-02",
        "Lemari Narkotika", "Cold Storage"
    ],
    paymentTerms: [
        "Cash on Delivery (COD)",
        "Net 14 Days",
        "Net 30 Days",
        "Net 45 Days",
        "Net 60 Days"
    ],
    purchaseRequests: [
        {
            id: "pr-demo-001",
            prNumber: "PR-202608-00001",
            date: "2026-08-14",
            requester: "Apt. Budi Santoso, S.Farm",
            sipaNumber: "19880512/SIPA_32.73/2021/2044",
            supplier: "PT Kimia Farma Trading & Distribution",
            category: "Obat Reguler",
            priority: "Normal",
            items: [
                { id: "pri-01", sku: "PRD-001", name: "Paracetamol 500mg", stock: 15, minStock: 20, qty: 50, unit: "Box", hna: 25000, subtotal: 1250000 },
                { id: "pri-02", sku: "PRD-004", name: "Omeprazole 20mg", stock: 120, minStock: 50, qty: 30, unit: "Box", hna: 35000, subtotal: 1050000 }
            ],
            notes: "Kebutuhan stok reguler minggu ke-3 Agustus.",
            totalItems: 2,
            totalQuantity: 80,
            grandTotal: 2300000,
            status: "Ordered",
            rejectionReason: null,
            createdAt: "2026-08-14T09:00:00",
            updatedAt: "2026-08-15T08:30:00"
        },
        {
            id: "pr-demo-002",
            prNumber: "PR-202608-00002",
            date: "2026-08-16",
            requester: "Apt. Sarah Rahmawati, S.Farm",
            sipaNumber: "19910824/SIPA_32.73/2022/1089",
            supplier: "PT Enseval Putera Megatrading",
            category: "OOT / Obat Keras",
            priority: "Urgent",
            items: [
                { id: "pri-03", sku: "PRD-002", name: "Amoxicillin 500mg", stock: 50, minStock: 30, qty: 40, unit: "Box", hna: 45000, subtotal: 1800000 },
                { id: "pri-04", sku: "PRD-007", name: "Metformin 500mg", stock: 35, minStock: 25, qty: 25, unit: "Box", hna: 28000, subtotal: 700000 }
            ],
            notes: "Stok antibiotik menipis, segera proses.",
            totalItems: 2,
            totalQuantity: 65,
            grandTotal: 2500000,
            status: "Ordered",
            rejectionReason: null,
            createdAt: "2026-08-16T10:15:00",
            updatedAt: "2026-08-17T09:15:00"
        },
        {
            id: "pr-demo-003",
            prNumber: "PR-202608-00003",
            date: "2026-08-20",
            requester: "Apt. Budi Santoso, S.Farm",
            sipaNumber: "19880512/SIPA_32.73/2021/2044",
            supplier: "PT Global Medika",
            category: "Obat Reguler",
            priority: "Normal",
            items: [
                { id: "pri-05", sku: "PRD-003", name: "Cetirizine 10mg", stock: 8, minStock: 15, qty: 30, unit: "Strip", hna: 8000, subtotal: 240000 },
                { id: "pri-06", sku: "PRD-005", name: "Amlodipine 10mg", stock: 5, minStock: 20, qty: 25, unit: "Box", hna: 30000, subtotal: 750000 }
            ],
            notes: "Pengadaan rutin bulanan.",
            totalItems: 2,
            totalQuantity: 55,
            grandTotal: 990000,
            status: "Approved",
            rejectionReason: null,
            createdAt: "2026-08-20T11:00:00",
            updatedAt: "2026-08-20T14:30:00"
        },
        {
            id: "pr-demo-004",
            prNumber: "PR-202608-00004",
            date: "2026-08-21",
            requester: "Apt. Sarah Rahmawati, S.Farm",
            sipaNumber: "19910824/SIPA_32.73/2022/1089",
            supplier: "PT Indofarma Global Medika",
            category: "Obat Reguler",
            priority: "Normal",
            items: [
                { id: "pri-07", sku: "PRD-006", name: "Vitamin C 500mg", stock: 200, minStock: 100, qty: 50, unit: "Bottle", hna: 20000, subtotal: 1000000 }
            ],
            notes: "Tambahan stok vitamin musim hujan.",
            totalItems: 1,
            totalQuantity: 50,
            grandTotal: 1000000,
            status: "Pending Approval",
            rejectionReason: null,
            createdAt: "2026-08-21T08:30:00",
            updatedAt: "2026-08-21T08:30:00"
        }
    ],
    purchaseOrders: [
        {
            id: "po-demo-001",
            poNumber: "PO-202608-00001",
            prNumber: "PR-202608-00001",
            prId: "pr-demo-001",
            date: "2026-08-15",
            expectedDate: "2026-08-18",
            supplier: "PT Kimia Farma Trading & Distribution",
            category: "Obat Reguler",
            paymentTerms: "Net 30 Days",
            notes: "Kirim ke Gudang Utama Farmasi. Harap sertakan Certificate of Analysis (CoA).",
            items: [
                { sku: "PRD-001", name: "Paracetamol 500mg", qty: 50, receivedQty: 50, unit: "Box", hna: 25000, discountPct: 0, subtotal: 1250000 },
                { sku: "PRD-004", name: "Omeprazole 20mg", qty: 30, receivedQty: 30, unit: "Box", hna: 35000, discountPct: 5, subtotal: 997500 }
            ],
            subtotal: 2247500,
            taxPct: 11,
            taxAmount: 247225,
            grandTotal: 2494725,
            status: "Completed",
            createdAt: "2026-08-15T08:30:00",
            updatedAt: "2026-08-18T10:00:00"
        },
        {
            id: "po-demo-002",
            poNumber: "PO-202608-00002",
            prNumber: "PR-202608-00002",
            prId: "pr-demo-002",
            date: "2026-08-17",
            expectedDate: "2026-08-20",
            supplier: "PT Enseval Putera Megatrading",
            category: "OOT / Obat Keras",
            paymentTerms: "Net 30 Days",
            notes: "Prioritas pengiriman untuk stok kritis.",
            items: [
                { sku: "PRD-002", name: "Amoxicillin 500mg", qty: 40, receivedQty: 30, unit: "Box", hna: 45000, discountPct: 0, subtotal: 1800000 },
                { sku: "PRD-007", name: "Metformin 500mg", qty: 25, receivedQty: 0, unit: "Box", hna: 28000, discountPct: 0, subtotal: 700000 }
            ],
            subtotal: 2500000,
            taxPct: 11,
            taxAmount: 275000,
            grandTotal: 2775000,
            status: "Partially Received",
            createdAt: "2026-08-17T09:15:00",
            updatedAt: "2026-08-19T14:30:00"
        },
        {
            id: "po-demo-003",
            poNumber: "PO-202608-00003",
            prNumber: null,
            prId: null,
            date: "2026-08-21",
            expectedDate: "2026-08-25",
            supplier: "PT Global Medika",
            category: "Obat Reguler",
            paymentTerms: "Net 14 Days",
            notes: "Pengiriman via kurir berpendingin jika ada item khusus.",
            items: [
                { sku: "PRD-003", name: "Cetirizine 10mg", qty: 30, receivedQty: 0, unit: "Strip", hna: 8000, discountPct: 0, subtotal: 240000 },
                { sku: "PRD-005", name: "Amlodipine 10mg", qty: 25, receivedQty: 0, unit: "Box", hna: 30000, discountPct: 0, subtotal: 750000 }
            ],
            subtotal: 990000,
            taxPct: 11,
            taxAmount: 108900,
            grandTotal: 1098900,
            status: "Sent",
            createdAt: "2026-08-21T11:00:00",
            updatedAt: "2026-08-21T11:00:00"
        }
    ],
    goodsReceivings: [
        {
            id: "gr-demo-001",
            grNumber: "GR-202608-00001",
            poId: "po-demo-001",
            poNumber: "PO-202608-00001",
            supplier: "PT Kimia Farma Trading & Distribution",
            date: "2026-08-18",
            deliveryOrderNo: "SJ-KF-20260818-881",
            receiverName: "Apt. Sarah Rahmawati, S.Farm",
            notes: "Kondisi fisik kemasan baik, segel utuh, suhu penyimpanan sesuai.",
            items: [
                { sku: "PRD-001", name: "Paracetamol 500mg", orderedQty: 50, receivedQty: 50, unit: "Box", batch: "BT-2026-0451", expiryDate: "2027-03-15", location: "Rak A-01", condition: "Baik" },
                { sku: "PRD-004", name: "Omeprazole 20mg", orderedQty: 30, receivedQty: 30, unit: "Box", batch: "BT-2026-0289", expiryDate: "2028-01-10", location: "Rak A-03", condition: "Baik" }
            ],
            totalItems: 2,
            totalQuantity: 80,
            createdAt: "2026-08-18T09:30:00"
        },
        {
            id: "gr-demo-002",
            grNumber: "GR-202608-00002",
            poId: "po-demo-002",
            poNumber: "PO-202608-00002",
            supplier: "PT Enseval Putera Megatrading",
            date: "2026-08-19",
            deliveryOrderNo: "SJ-ENS-992144",
            receiverName: "Apt. Sarah Rahmawati, S.Farm",
            notes: "Penerimaan parsial (Metformin masih pending dari distributor).",
            items: [
                { sku: "PRD-002", name: "Amoxicillin 500mg", orderedQty: 40, receivedQty: 30, unit: "Box", batch: "BT-2026-0312", expiryDate: "2027-06-20", location: "Rak A-02", condition: "Baik" }
            ],
            totalItems: 1,
            totalQuantity: 30,
            createdAt: "2026-08-19T14:15:00"
        }
    ],
    stockMovements: [
        { id: "mv-001", sku: "PRD-001", productName: "Paracetamol 500mg", type: "IN", qty: 50, unit: "Box", refType: "PO", refNumber: "PO-202608-00001", note: "Penerimaan dari PT Kimia Farma", date: "2026-08-18T09:30:00", operator: "Admin PBF" },
        { id: "mv-002", sku: "PRD-001", productName: "Paracetamol 500mg", type: "OUT", qty: 35, unit: "Box", refType: "Sales", refNumber: "INV-20260819-001", note: "Penjualan ke Apotek Sehat", date: "2026-08-19T14:15:00", operator: "Admin PBF" },
        { id: "mv-003", sku: "PRD-002", productName: "Amoxicillin 500mg", type: "IN", qty: 30, unit: "Box", refType: "PO", refNumber: "PO-202608-00002", note: "Penerimaan dari PT Enseval", date: "2026-08-17T10:00:00", operator: "Admin PBF" },
        { id: "mv-004", sku: "PRD-005", productName: "Amlodipine 10mg", type: "OUT", qty: 15, unit: "Box", refType: "Sales", refNumber: "INV-20260820-003", note: "Penjualan ke RS Bunda", date: "2026-08-20T11:45:00", operator: "Admin PBF" },
        { id: "mv-005", sku: "PRD-003", productName: "Cetirizine 10mg", type: "IN", qty: 20, unit: "Strip", refType: "PO", refNumber: "PO-202608-00003", note: "Penerimaan dari PT Global Medika", date: "2026-08-15T08:20:00", operator: "Admin PBF" },
        { id: "mv-006", sku: "PRD-003", productName: "Cetirizine 10mg", type: "OUT", qty: 12, unit: "Strip", refType: "Sales", refNumber: "INV-20260816-005", note: "Penjualan ke Apotek Maju", date: "2026-08-16T16:30:00", operator: "Admin PBF" },
        { id: "mv-007", sku: "PRD-006", productName: "Vitamin C 500mg", type: "IN", qty: 100, unit: "Bottle", refType: "PO", refNumber: "PO-202608-00004", note: "Penerimaan dari PT Indofarma", date: "2026-08-12T09:00:00", operator: "Admin PBF" },
        { id: "mv-008", sku: "PRD-004", productName: "Omeprazole 20mg", type: "ADJ", qty: -5, unit: "Box", refType: "Adjustment", refNumber: "ADJ-20260821-001", note: "Adjustment: barang rusak", date: "2026-08-21T13:00:00", operator: "Admin PBF" },
        { id: "mv-009", sku: "PRD-009", productName: "Sarung Tangan Latex M", type: "IN", qty: 25, unit: "Box", refType: "PO", refNumber: "PO-202608-00005", note: "Penerimaan dari PT Anugerah Pharmindo", date: "2026-08-20T10:30:00", operator: "Admin PBF" },
        { id: "mv-010", sku: "PRD-010", productName: "Infus NaCl 0.9% 500ml", type: "OUT", qty: 20, unit: "Bottle", refType: "Sales", refNumber: "INV-20260822-002", note: "Pengiriman ke Klinik Pratama", date: "2026-08-22T08:45:00", operator: "Admin PBF" }
    ],
    supplierDetails: [
        { id: "supp-001", code: "PBF-APL", name: "PT Anugerah Pharmindo Lestari", licenseNo: "HK.02.01/PBF/012/2020", pic: "Hendra Wijaya", phone: "021-5582910", email: "order@apl.co.id", address: "Jl. Rawa Gelam IV No. 3, Kawasan Industri Pulogadung, Jakarta", paymentTerms: "Net 30 Days", status: "Active" },
        { id: "supp-002", code: "PBF-KFTD", name: "PT Kimia Farma Trading & Distribution", licenseNo: "HK.02.01/PBF/004/2019", pic: "Ratna Sari", phone: "021-3847721", email: "sales@kftd.biz.id", address: "Jl. Budi Utomo No. 1, Jakarta Pusat", paymentTerms: "Net 30 Days", status: "Active" },
        { id: "supp-003", code: "PBF-ENS", name: "PT Enseval Putera Megatrading", licenseNo: "HK.02.01/PBF/088/2021", pic: "Agus Pratama", phone: "021-4609042", email: "custservice@enseval.com", address: "Jl. Pulo Lentut No. 10, Kawasan Industri Pulogadung, Jakarta", paymentTerms: "Net 30 Days", status: "Active" },
        { id: "supp-004", code: "PBF-GLM", name: "PT Global Medika", licenseNo: "HK.02.01/PBF/155/2022", pic: "Dewi Lestari", phone: "022-7319980", email: "marketing@globalmedika.id", address: "Jl. Soekarno Hatta No. 450, Bandung", paymentTerms: "Net 14 Days", status: "Active" },
        { id: "supp-005", code: "PBF-IGM", name: "PT Indofarma Global Medika", licenseNo: "HK.02.01/PBF/041/2020", pic: "Bambang Susilo", phone: "021-88323971", email: "distribusi@indofarma.co.id", address: "Jl. Indofarma No. 1, Cikarang Barat, Bekasi", paymentTerms: "Net 45 Days", status: "Active" }
    ],
    invoices: [
        {
            id: "inv-demo-001",
            invoiceNo: "INV-KF-20260818-091",
            poId: "po-demo-001",
            poNumber: "PO-202608-00001",
            supplier: "PT Kimia Farma Trading & Distribution",
            date: "2026-08-18",
            dueDate: "2026-09-17",
            subtotal: 2247500,
            taxAmount: 247225,
            grandTotal: 2494725,
            paidAmount: 2494725,
            status: "Paid",
            notes: "Lunas via Transfer BCA Virtual Account."
        },
        {
            id: "inv-demo-002",
            invoiceNo: "INV-ENS-20260819-441",
            poId: "po-demo-002",
            poNumber: "PO-202608-00002",
            supplier: "PT Enseval Putera Megatrading",
            date: "2026-08-19",
            dueDate: "2026-09-18",
            subtotal: 2500000,
            taxAmount: 275000,
            grandTotal: 2775000,
            paidAmount: 1000000,
            status: "Partially Paid",
            notes: "DP 1 jt dibayar tgl 20/08, sisa Rp 1.775.000 jatuh tempo 18/09."
        },
        {
            id: "inv-demo-003",
            invoiceNo: "INV-GLM-20260821-112",
            poId: "po-demo-003",
            poNumber: "PO-202608-00003",
            supplier: "PT Global Medika",
            date: "2026-08-21",
            dueDate: "2026-09-04",
            subtotal: 990000,
            taxAmount: 108900,
            grandTotal: 1098900,
            paidAmount: 0,
            status: "Unpaid",
            notes: "Faktur pembelian stok Cetirizine & Amlodipine."
        }
    ],
    users: [
        { id: "usr-001", name: "Apt. Budi Santoso, S.Farm", username: "budi.apt", role: "Apoteker Penanggung Jawab (APJ)", email: "budi.santoso@pharmaflow.id", sipa: "19880512/SIPA_32.73/2021/2044", status: "Active", lastLogin: "2026-08-22 13:10" },
        { id: "usr-002", name: "Apt. Sarah Rahmawati, S.Farm", username: "sarah.apt", role: "Apoteker Pendamping", email: "sarah.rahmawati@pharmaflow.id", sipa: "19910824/SIPA_32.73/2022/1089", status: "Active", lastLogin: "2026-08-22 11:45" },
        { id: "usr-003", name: "Admin Purchasing", username: "admin.purchasing", role: "Staff Procurement", email: "purchasing@pharmaflow.id", sipa: "-", status: "Active", lastLogin: "2026-08-22 13:20" },
        { id: "usr-004", name: "Doni Pratama", username: "doni.gudang", role: "Petugas Gudang", email: "gudang@pharmaflow.id", sipa: "-", status: "Active", lastLogin: "2026-08-22 09:30" },
        { id: "usr-005", name: "Rina Kusuma, SE", username: "rina.finance", role: "Finance & Accounting", email: "finance@pharmaflow.id", sipa: "-", status: "Active", lastLogin: "2026-08-21 16:00" },
        { id: "usr-006", name: "Siti Nurhaliza", username: "siti.kasir", role: "Petugas Kasir", email: "kasir@pharmaflow.id", sipa: "-", status: "Active", lastLogin: "2026-08-22 14:00" }
    ],
    settings: {
        pharmacyName: "Apotek PharmaFlow Farma",
        siaNumber: "503/0012/SIA/DPMPTSP/2023",
        sipaNumber: "19880512/SIPA_32.73/2021/2044",
        apjName: "Apt. Budi Santoso, S.Farm",
        phone: "(022) 7234-8891 / WA: 0812-3456-7890",
        email: "contact@pharmaflowfarma.com",
        address: "Jl. Riau No. 120, Kota Bandung, Jawa Barat 40115",
        taxPct: 11,
        paymentDueDays: 30,
        prPrefix: "PR",
        poPrefix: "PO",
        grPrefix: "GR",
        invPrefix: "INV"
    },
    sales: [
        {
            id: "trx-001",
            invoiceNo: "TRX-20260822-0001",
            type: "Non-Resep",
            date: "2026-08-22 14:15",
            cashier: "Apt. Sarah Rahmawati, S.Farm",
            customerName: "Umum / Pasien Tunai",
            doctorName: "-",
            recipeNumber: "-",
            items: [
                { sku: "PRD-001", name: "Paracetamol 500mg", qty: 2, unit: "Box", hna: 25000, discountPct: 0, batch: "BT-2026-0451", subtotal: 50000 },
                { sku: "PRD-006", name: "Vitamin C 500mg", qty: 1, unit: "Bottle", hna: 20000, discountPct: 0, batch: "BT-2026-0670", subtotal: 20000 }
            ],
            subtotal: 70000,
            discount: 0,
            tuslah: 0,
            grandTotal: 70000,
            paymentMethod: "Tunai",
            paidAmount: 100000,
            changeAmount: 30000,
            status: "Completed"
        },
        {
            id: "trx-002",
            invoiceNo: "TRX-20260822-0002",
            type: "Resep",
            date: "2026-08-22 15:30",
            cashier: "Apt. Budi Santoso, S.Farm",
            customerName: "Bpk. Hendra Gunawan",
            doctorName: "dr. Ahmad Ridwan, Sp.PD",
            recipeNumber: "RSP-2026-0892",
            items: [
                { sku: "PRD-002", name: "Amoxicillin 500mg", qty: 1, unit: "Box", hna: 45000, discountPct: 0, batch: "BT-2026-0312", subtotal: 45000 },
                { sku: "PRD-004", name: "Omeprazole 20mg", qty: 1, unit: "Box", hna: 35000, discountPct: 0, batch: "BT-2026-0289", subtotal: 35000 }
            ],
            subtotal: 80000,
            discount: 0,
            tuslah: 5000,
            grandTotal: 85000,
            paymentMethod: "QRIS",
            paidAmount: 85000,
            changeAmount: 0,
            status: "Completed"
        }
    ]
};
