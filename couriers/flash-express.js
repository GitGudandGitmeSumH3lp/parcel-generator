/**
 * Flash Express courier configuration
 * Restored original template from existing index.html
 */

const FLASH_EXPRESS_CONFIG = {
    id: 'flash-express',
    name: 'Flash Express',
    branding: {
        primaryColor: '#F7EA1F', //'#ff6b35'
        secondaryColor: '#F7EA1F',
        logoPath: 'assets/logos/flash-express.svg',
        tagline: 'FASTEST DELIVERY IN THE PHILIPPINES',
        fontFamily: 'Arial, sans-serif'
    },
    generators: {
        trackingNumber: () => {
            const prefix = 'FE';
            const middle = Math.floor(Math.random() * 9000000000 + 1000000000);
            return `${prefix}${middle}`;
        },
        orderId: () => {
            const timestamp = Date.now().toString().substr(-6);
            const random = Math.random().toString(36).substr(2, 6).toUpperCase();
            return `FE${timestamp}${random}`;
        },
        sortCode: (barangay, district) => {
            // Original RTS code logic from app.js
            const rtsMap = {
                Muzon: {
                    North: "FEX-BUL-SJDM-MZN1-GY01",
                    South: "FEX-BUL-SJDM-MZN2-GY02",
                    Central: "FEX-BUL-SJDM-MZN3-GY03",
                    Proper: "FEX-BUL-SJDM-MZN4-GY04"
                },
                Graceville: {
                    Subdivision: "FEX-BUL-SJDM-GRC1-GY05",
                    Main: "FEX-BUL-SJDM-GRC2-GY06",
                    Commercial: "FEX-BUL-SJDM-GRC3-GY07"
                },
                "Poblacion I": {
                    "Central District": "FEX-BUL-SJDM-POB1-GY08",
                    Downtown: "FEX-BUL-SJDM-POB2-GY09",
                    Main: "FEX-BUL-SJDM-POB3-GY10"
                },
                "Loma de Gato": {
                    "Marilao Border": "FEX-BUL-SJDM-LDG1-GY11",
                    Residential: "FEX-BUL-SJDM-LDG2-GY12",
                    Main: "FEX-BUL-SJDM-LDG3-GY13"
                },
                "Bagong Silang (Brgy 176)": {
                    "Caloocan Border": "FEX-BUL-SJDM-BS01-GY14",
                    "Metro Manila Border": "FEX-BUL-SJDM-BS02-GY15",
                    Main: "FEX-BUL-SJDM-BS03-GY16"
                },
                "Gaya-Gaya": {
                    "Warehouse District": "FEX-BUL-SJDM-GYG1-HUB",
                    Main: "FEX-BUL-SJDM-GYG2-GY17",
                    Central: "FEX-BUL-SJDM-GYG3-GY18"
                },
                "Sapang Palay": {
                    West: "FEX-BUL-SJDM-SPY1-GY19",
                    East: "FEX-BUL-SJDM-SPY2-GY20",
                    Central: "FEX-BUL-SJDM-SPY3-GY21"
                },
                Tungko: {
                    Main: "FEX-BUL-SJDM-TKO1-GY22",
                    Subdivision: "FEX-BUL-SJDM-TKO2-GY23"
                }
            };
            return rtsMap[barangay]?.[district] || "FEX-UNKNOWN";
        },
        hubCode: () => {
            const codes = ["[GY]", "[HUB]", "[FEX]"];
            return codes[Math.floor(Math.random() * codes.length)];
        },
        phNumber: () => {
            return 'FE ' + Math.floor(Math.random() * 900000000000 + 100000000000);
        },
        weight: () => Math.floor(Math.random() * 7000) + 100,
        quantity: (weight) => Math.max(1, Math.floor(weight / 500))
    },
    layout: {
        templateFunction: (data) => {
            // Scaled down Flash Express HTML for 400px width
            return `
                <div class="header" style="padding: 6px;">
                    <div class="flash-logo" style="font-size: 12px; padding: 3px 6px;">FLASH<br><small style="font-size: 7px;">EXPRESS</small></div>
                    <div class="tracking-number" style="font-size: 18px;">${data.trackingNumber}</div>
                    <div class="hub-code" style="padding: 2px 4px;">${data.hubCode}</div>
                </div>

                <div class="rts-info" style="padding: 3px 6px; font-size: 9px;">
                    <div>FEX-GAYA-GAYA-HUB-SJDM</div>
                    <div>RTS Sort Code:</div>
                    <div>${data.sortCode}</div>
                    <div>Rider: ${data.riderCode || ''}</div>
                </div>

                <div class="order-section" style="padding: 3px 6px;">
                    <div class="order-id" style="font-size: 10px;">Order ID: <span>${data.orderId}</span></div>
                </div>

                <div class="barcode-section" style="padding: 8px;">
                    <div class="barcode-container" style="height: 40px;">
                        <svg class="barcode" id="barcode-${data.orderId}"></svg>
                    </div>
                    <div class="ph-number" style="font-size: 11px;">${data.phNumber}</div>
                </div>

                <div class="address-section">
                    <div class="buyer-section" style="padding: 6px;">
                        <svg class="section-label" width="16" height="50" viewBox="0 0 16 50">
                            <rect width="16" height="50" fill="#000" />
                            <text x="8" y="25" transform="rotate(-90 8 25)" dominant-baseline="middle" text-anchor="middle" font-size="8" fill="white">BUYER</text>
                        </svg>
                        <div class="address-content" style="margin-left: 20px; font-size: 9px;">
                            <div class="name" style="font-size: 10px;">${data.buyerName}</div>
                            <div>${data.buyerAddress.full}</div>
                            <br>
                            <div style="display: flex; justify-content: space-between; font-size: 7px;">
                                <div>District<br>Street</div>
                                <div>City<br>Province</div>
                                <div>Zip Code</div>
                            </div>
                        </div>
                        <div style="position: absolute; right: 6px; top: 6px; font-weight: bold; font-size: 10px;">PDG</div>
                    </div>
                </div>

                <div class="address-section">
                    <div class="seller-section" style="padding: 6px;">
                        <svg class="section-label" width="16" height="50" viewBox="0 0 16 50">
                            <rect width="16" height="50" fill="#000" />
                            <text x="8" y="25" transform="rotate(-90 8 25)" dominant-baseline="middle" text-anchor="middle" font-size="8" fill="white">SELLER</text>
                        </svg>
                        <div class="address-content" style="margin-left: 20px; font-size: 9px;">
                            <div class="name" style="font-size: 10px;">${data.sellerName}</div>
                            <div>${data.sellerAddress.full}</div>
                            <br>
                            <div style="display: flex; justify-content: space-between; font-size: 7px;">
                                <div>District<br>Street</div>
                                <div>City<br>Province</div>
                                <div>Zip Code</div>
                            </div>
                        </div>
                        <div style="position: absolute; right: 6px; top: 6px; font-weight: bold; font-size: 10px;">COD</div>
                    </div>
                </div>

                <div class="cod-section">
                    <div class="product-info" style="padding: 6px; font-size: 9px;">
                        <div>Product Quantity: <span>${data.quantity}</span></div>
                        <div>Weight: <span>${data.weight}g</span></div>
                    </div>
                    
                    <div class="qr-section" style="width: 70px; padding: 6px;">
                        <div class="qr-code" id="qr-${data.orderId}" style="width: 50px; height: 50px;"></div>
                    </div>
                    
                    <div class="delivery-attempts" style="width: 70px; padding: 6px;">
                        <div style="font-size: 7px;">Delivery Attempt</div>
                        <div class="attempt-boxes" style="gap: 3px;">
                            <div class="attempt-box" style="width: 16px; height: 16px;">1</div>
                            <div class="attempt-box" style="width: 16px; height: 16px;">2</div>
                            <div class="attempt-box" style="width: 16px; height: 16px;">3</div>
                        </div>
                    </div>
                    
                    <div class="delivery-attempts" style="width: 70px; padding: 6px;">
                        <div style="font-size: 7px;">Return Attempt</div>
                        <div class="attempt-boxes" style="gap: 3px;">
                            <div class="attempt-box" style="width: 16px; height: 16px;">1</div>
                            <div class="attempt-box" style="width: 16px; height: 16px;">2</div>
                            <div class="attempt-box" style="width: 16px; height: 16px;">3</div>
                        </div>
                    </div>
                </div>

                <div class="footer" style="padding: 6px; font-size: 10px;">
                    FASTEST DELIVERY IN THE PHILIPPINES
                    <div class="guarantee-text" style="font-size: 7px;">WITH ON-TIME DELIVERY GUARANTEE</div>
                </div>
            `;
        },

        cssClassName: 'flash-express-label',
        dimensions: { width: 800, height: 600 }, // Original width 800px
        requiredFields: [
            'trackingNumber', 'orderId', 'sortCode', 'hubCode',
            'buyerName', 'buyerAddress', 'sellerName', 'sellerAddress',
            'weight', 'quantity', 'phNumber'
        ]
    },
    dataDictionaries: {
        barangays: [
            "Muzon", "Graceville", "Poblacion I", "Loma de Gato",
            "Bagong Silang (Brgy 176)", "Gaya-Gaya", "Sapang Palay", "Tungko"
        ],
        districts: {
            "Muzon": [
                { name: "North", code: "MZN1" },
                { name: "South", code: "MZN2" },
                { name: "Central", code: "MZN3" },
                { name: "Proper", code: "MZN4" }
            ],
            "Graceville": [
                { name: "Subdivision", code: "GRC1" },
                { name: "Main", code: "GRC2" },
                { name: "Commercial", code: "GRC3" }
            ],
            "Poblacion I": [
                { name: "Central District", code: "POB1" },
                { name: "Downtown", code: "POB2" },
                { name: "Main", code: "POB3" }
            ],
            "Loma de Gato": [
                { name: "Marilao Border", code: "LDG1" },
                { name: "Residential", code: "LDG2" },
                { name: "Main", code: "LDG3" }
            ],
            "Bagong Silang (Brgy 176)": [
                { name: "Caloocan Border", code: "BS01" },
                { name: "Metro Manila Border", code: "BS02" },
                { name: "Main", code: "BS03" }
            ],
            "Gaya-Gaya": [
                { name: "Warehouse District", code: "GYG1" },
                { name: "Main", code: "GYG2" },
                { name: "Central", code: "GYG3" }
            ],
            "Sapang Palay": [
                { name: "West", code: "SPY1" },
                { name: "East", code: "SPY2" },
                { name: "Central", code: "SPY3" }
            ],
            "Tungko": [
                { name: "Main", code: "TKO1" },
                { name: "Subdivision", code: "TKO2" }
            ]
        },
        streets: [
            "Mabini St", "Rizal Ave", "Bonifacio St", "Mabuhay St", "Del Pilar St",
            "Kalayaan Ave", "Maginhawa St", "Kamuning Rd", "Tandang Sora Ave", "Sto. Domingo St",
            "Sta. Mesa St", "España Blvd", "Lacson Ave", "Vicente Cruz St", "Carriedo St",
            "NLEX Service Rd", "Del Monte Ave", "Bulacan Highway", "Main Street"
        ],
        cities: ["San Jose del Monte"],
        provinces: ["Bulacan"]
    },
    validation: {
        maxWeight: 7000,
        trackingNumberPattern: /^FE\d{10}$/,
        orderIdPattern: /^FE\d{6}[A-Z0-9]{6}$/,
        requiredAddressFields: ['street', 'barangay', 'district', 'city', 'province', 'zipCode']
    }
};

// For backward compatibility
if (typeof window !== 'undefined') {
    window.flashExpressBarangays = FLASH_EXPRESS_CONFIG.dataDictionaries.barangays;
    window.flashExpressDistricts = FLASH_EXPRESS_CONFIG.dataDictionaries.districts;
}