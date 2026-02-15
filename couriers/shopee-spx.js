/**
 * Shopee SPX courier configuration
 * Based on Shopee SPX Air Waybill specifications
 */

const SHOPEE_SPX_CONFIG = {
    id: 'shopee-spx',
    name: 'Shopee SPX',
    branding: {
        primaryColor: '#ee4d2d', // Shopee orange
        secondaryColor: '#ff6b35',
        logoPath: 'assets/logos/shopee-spx.svg',
        tagline: 'Ang Dali-Dali sa Shopee with On-Time Delivery Guarantee',
        fontFamily: 'Arial, Helvetica, sans-serif'
    },
    generators: {
        trackingNumber: () => {
            const prefix = 'SPX';
            const digits = Math.floor(Math.random() * 900000000 + 100000000); // 9 digits
            return `${prefix}${digits}`;
        },
        orderId: () => {
            const prefix = 'SH';
            const alphanumeric = Array.from({ length: 10 }, () => 
                '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 36)]
            ).join('');
            return `${prefix}${alphanumeric}`;
        },
        sortCode: (barangay, district) => {
            // Format: [HUB]-[AREA]-[SUB]-[SEQ]
            const hub = Math.floor(Math.random() * 20) + 10; // 10-29
            const area = String(Math.floor(Math.random() * 1000)).padStart(4, '0');
            const sub = String.fromCharCode(65 + Math.floor(Math.random() * 26)) + 
                        String.fromCharCode(65 + Math.floor(Math.random() * 26));
            const seq = String(Math.floor(Math.random() * 100)).padStart(2, '0');
            return `${hub}-${area}-${sub}-${seq}`;
        },
        routeCode: (barangay) => {
            const hubs = ['PAT', 'MNL', 'QC', 'CLN', 'MKT'];
            const suffix = String.fromCharCode(65 + Math.floor(Math.random() * 26));
            return `${hubs[Math.floor(Math.random() * hubs.length)]}-${suffix}`;
        },
        hubCode: () => {
            // Not used explicitly in Shopee SPX, but we keep for interface compatibility
            return 'SPX-HUB';
        },
        deliveryCode: (district) => {
            return `D${Math.floor(Math.random() * 100) + 1}`;
        },
        phNumber: () => {
            // SPX barcode format (13 digits)
            return 'SPX' + Math.floor(Math.random() * 900000000000 + 100000000000);
        },
        weight: () => Math.floor(Math.random() * 5000) + 100, // Max 5kg
        quantity: (weight) => Math.max(1, Math.floor(weight / 400)),
        codAmount: () => {
            // 70% of parcels are COD
            if (Math.random() < 0.7) {
                return Math.floor(Math.random() * 5000) + 100; // ₱100-₱5100
            }
            return 0;
        }
    },
    layout: {
        templateFunction: (data) => {
            const codHtml = data.codAmount > 0 
                ? `<div class="detail-item cod-highlight">
                        <span class="label">COD Amount:</span>
                        <span class="value">₱${data.codAmount.toFixed(2)}</span>
                   </div>`
                : '';
            return `
                <div class="spx-header">
                    <img src="assets/logos/shopee-spx.svg" alt="Shopee SPX" class="spx-logo" />
                    <div class="delivery-sort-code">
                        <div class="label-small">Delivery Sort Code</div>
                        <div class="sort-code-value">${data.sortCode}</div>
                    </div>
                </div>

                <div class="spx-order-section">
                    <div class="order-row">
                        <span class="label">Order ID/SN:</span>
                        <span class="value">${data.orderId}</span>
                    </div>
                    <div class="barcode-container">
                        <svg class="barcode" id="barcode-${data.orderId}"></svg>
                    </div>
                </div>

                <div class="spx-tracking-section">
                    <div class="tracking-row">
                        <span class="label">Tracking Number:</span>
                        <span class="value-large">${data.trackingNumber}</span>
                    </div>
                    <div class="barcode-container">
                        <svg class="barcode" id="barcode-tracking-${data.orderId}"></svg>
                    </div>
                    <div class="route-code">Route: ${data.routeCode}</div>
                </div>

                <div class="spx-address-section buyer">
                    <div class="section-header">BUYER / CONSIGNEE</div>
                    <div class="address-content">
                        <div class="name-large">${data.buyerName}</div>
                        <div class="address-text">${data.buyerAddress.full}</div>
                    </div>
                </div>

                <div class="spx-address-section seller">
                    <div class="section-header">SELLER / SHIPPER</div>
                    <div class="address-content">
                        <div class="name-large">${data.sellerName}</div>
                        <div class="address-text">${data.sellerAddress.full}</div>
                    </div>
                </div>

                <div class="spx-product-section">
                    <div class="product-row">
                        <span class="label">Product Description:</span>
                        <span class="value">General Merchandise</span>
                    </div>
                    <div class="product-details">
                        <div class="detail-item">
                            <span class="label">Weight:</span>
                            <span class="value">${data.weight}g</span>
                        </div>
                        <div class="detail-item">
                            <span class="label">Quantity:</span>
                            <span class="value">${data.quantity}</span>
                        </div>
                        ${codHtml}
                    </div>
                </div>

                <div class="spx-qr-section">
                    <div id="qr-${data.orderId}" class="qr-code"></div>
                </div>

                <div class="spx-footer">
                    ${data.tagline || 'Ang Dali-Dali sa Shopee with On-Time Delivery Guarantee'}
                </div>
            `;
        },
        cssClassName: 'shopee-spx-label',
        dimensions: { width: 400, height: 650 },
        requiredFields: [
            'trackingNumber', 'orderId', 'sortCode', 'routeCode',
            'buyerName', 'buyerAddress', 'sellerName', 'sellerAddress',
            'weight', 'quantity', 'codAmount'
        ]
    },
    dataDictionaries: {
        barangays: [
            'Muzon', 'Tungko', 'Sapang Palay', 'Gaya-Gaya',
            'Bagong Silang', 'Santa Cruz', 'Cubao', 'Makati',
            'Taguig', 'Paranaque', 'Pasay', 'Manila', 'Quezon City',
            'Pasig', 'Mandaluyong', 'Caloocan', 'Las Piñas', 'Malabon'
        ],
        districts: {
            'Muzon': [
                { name: 'North', code: 'MZN' },
                { name: 'South', code: 'MZS' },
                { name: 'Central', code: 'MZC' }
            ],
            'Tungko': [
                { name: 'Main', code: 'TKM' },
                { name: 'Subdivision', code: 'TKS' }
            ],
            'Sapang Palay': [
                { name: 'West', code: 'SPW' },
                { name: 'East', code: 'SPE' },
                { name: 'Central', code: 'SPC' }
            ],
            'Gaya-Gaya': [
                { name: 'Warehouse', code: 'GYW' },
                { name: 'Residential', code: 'GYR' }
            ],
            'Bagong Silang': [
                { name: 'Phase 1', code: 'BS1' },
                { name: 'Phase 2', code: 'BS2' },
                { name: 'Phase 3', code: 'BS3' }
            ],
            'Cubao': [
                { name: 'Araneta Center', code: 'CAC' },
                { name: 'Gateway', code: 'CGW' },
                { name: 'Aurora', code: 'CAU' }
            ],
            'Makati': [
                { name: 'Poblacion', code: 'MPO' },
                { name: 'Salcedo', code: 'MSA' },
                { name: 'Legazpi', code: 'MLE' }
            ],
            'Taguig': [
                { name: 'BGC', code: 'TBG' },
                { name: 'Signal', code: 'TSG' }
            ],
            'Paranaque': [
                { name: 'BF Homes', code: 'PBF' },
                { name: 'Don Bosco', code: 'PDB' }
            ],
            'Pasay': [
                { name: 'Bay Area', code: 'PBA' },
                { name: 'Malibay', code: 'PMA' }
            ],
            'Manila': [
                { name: 'Ermita', code: 'MER' },
                { name: 'Malate', code: 'MMA' },
                { name: 'Binondo', code: 'MBI' }
            ],
            'Quezon City': [
                { name: 'Diliman', code: 'QCD' },
                { name: 'Commonwealth', code: 'QCC' },
                { name: 'Project 6', code: 'QCP' }
            ]
        },
        streets: [
            'Aurora Blvd', 'EDSA', 'C5 Road', 'Ortigas Ave',
            'Ayala Ave', 'Buendia Ave', 'Taft Ave', 'España Blvd',
            'Commonwealth Ave', 'Quezon Ave', 'Shaw Blvd',
            'Macapagal Blvd', 'Roxas Blvd', 'Marcos Highway',
            'Alabang–Zapote Road', 'Sucat Road', 'Nagtahan Street'
        ],
        cities: [
            'San Jose del Monte', 'Manila', 'Quezon City', 'Makati',
            'Taguig', 'Pasig', 'Mandaluyong', 'Caloocan', 'Paranaque',
            'Pasay', 'Las Piñas', 'Malabon', 'Valenzuela', 'Marikina'
        ],
        provinces: ['Bulacan', 'Metro Manila']
    },
    validation: {
        maxWeight: 5000,
        trackingNumberPattern: /^SPX\d{9}$/,
        orderIdPattern: /^SH[0-9A-Z]{10}$/,
        requiredAddressFields: ['street', 'barangay', 'city', 'province', 'zipCode']
    }
};