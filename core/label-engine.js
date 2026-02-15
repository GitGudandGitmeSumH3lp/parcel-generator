/**
 * @typedef {Object} AddressData
 * @property {string} street - Street address with number
 * @property {string} barangay - Barangay name
 * @property {string} district - District/subdivision name
 * @property {string} city - City name
 * @property {string} province - Province name
 * @property {string} zipCode - Postal code
 * @property {string} full - Complete formatted address
 * @property {string} code - Area/district code (for sorting)
 */

/**
 * @typedef {Object} LabelData
 * @property {string} courierId - Courier identifier
 * @property {string} trackingNumber
 * @property {string} orderId
 * @property {string} sortCode
 * @property {string} routeCode
 * @property {string} hubCode
 * @property {AddressData} buyerAddress
 * @property {AddressData} sellerAddress
 * @property {string} buyerName
 * @property {string} sellerName
 * @property {number} weight
 * @property {number} quantity
 * @property {number} codAmount
 * @property {string} phNumber
 * @property {Object} metadata
 * @property {Date} metadata.generatedAt
 * @property {string} metadata.generatorVersion
 */

/**
 * @class LabelEngine
 * @description Core engine for managing label generation across multiple couriers
 */
class LabelEngine {
    /**
     * @param {CourierRegistry} courierRegistry - Registry of available couriers
     */
    constructor(courierRegistry) {
        if (!(courierRegistry instanceof CourierRegistry)) {
            throw new TypeError('courierRegistry must be an instance of CourierRegistry');
        }
        this._registry = courierRegistry;
        this._activeCourierId = null;
        this._generatedLabels = [];
        this._generatorVersion = '1.0.0';
    }

    /**
     * Set the active courier for subsequent label generation
     * @param {string} courierId - Courier identifier
     * @throws {Error} If courier ID is not registered
     */
    setActiveCourier(courierId) {
        if (!this._registry.hasCourier(courierId)) {
            throw new Error(`Courier '${courierId}' is not registered. Available: ${this._registry.getAllCourierIds().join(', ')}`);
        }
        this._activeCourierId = courierId;
    }

    /**
     * Get the current active courier configuration
     * @returns {CourierConfig} Active courier configuration
     * @throws {Error} If no active courier set
     */
    getActiveCourier() {
        if (!this._activeCourierId) {
            throw new Error('No active courier set. Call setActiveCourier() first.');
        }
        return this._registry.getCourier(this._activeCourierId);
    }

    /**
     * Generate a single label with the active courier
     * @param {Object} [overrides] - Optional field overrides
     * @param {string} [overrides.barangay] - Specific barangay selection
     * @param {string} [overrides.district] - Specific district selection
     * @param {string} [overrides.buyerName] - Custom buyer name
     * @returns {LabelData} Generated label data with ground truth
     */
    generateSingleLabel(overrides = {}) {
        const courier = this.getActiveCourier();
        const generators = courier.generators;
        const dictionaries = courier.dataDictionaries;

        // Select random barangay and district if not overridden
        let barangay, districtObj;
        if (overrides.barangay) {
            barangay = dictionaries.barangays.find(b => b === overrides.barangay);
            if (!barangay) {
                throw new Error(`Barangay '${overrides.barangay}' not found in courier's dictionary`);
            }
            const districts = dictionaries.districts[barangay] || [];
            if (overrides.district) {
                districtObj = districts.find(d => d.name === overrides.district);
                if (!districtObj) {
                    throw new Error(`District '${overrides.district}' not found for barangay '${barangay}'`);
                }
            } else {
                districtObj = districts[Math.floor(Math.random() * districts.length)] || { name: 'Default', code: 'DEF' };
            }
        } else {
            barangay = dictionaries.barangays[Math.floor(Math.random() * dictionaries.barangays.length)];
            const districts = dictionaries.districts[barangay] || [{ name: 'Default', code: 'DEF' }];
            districtObj = districts[Math.floor(Math.random() * districts.length)];
        }

        const streetNumber = Math.floor(Math.random() * 500) + 1;
        const street = dictionaries.streets[Math.floor(Math.random() * dictionaries.streets.length)];
        const city = dictionaries.cities[Math.floor(Math.random() * dictionaries.cities.length)];
        const province = dictionaries.provinces[Math.floor(Math.random() * dictionaries.provinces.length)];
        const zipCode = Math.floor(Math.random() * 9000 + 1000).toString(); // placeholder

        const buyerName = overrides.buyerName || this._generateRandomName();
        const sellerName = courier.name; // default seller name

        const weight = generators.weight();
        const quantity = generators.quantity(weight);
        const trackingNumber = generators.trackingNumber();
        const orderId = generators.orderId();
        const sortCode = generators.sortCode(barangay, districtObj.name);
        const routeCode = generators.routeCode ? generators.routeCode(barangay) : '';
        const hubCode = generators.hubCode();
        const phNumber = generators.phNumber();
        const codAmount = generators.codAmount ? generators.codAmount() : 0;

        const buyerAddress = {
            street: `${streetNumber} ${street}`,
            barangay,
            district: districtObj.name,
            city,
            province,
            zipCode,
            code: districtObj.code || '',
            full: `${streetNumber} ${street}, Brgy. ${barangay} ${districtObj.name}, ${city}, ${province} ${zipCode}`
        };

        const sellerAddress = {
            street: courier.branding.logoPath ? 'Gaya-Gaya Warehouse' : '', // placeholder
            barangay: '',
            district: '',
            city: 'San Jose del Monte',
            province: 'Bulacan',
            zipCode: '3023',
            code: '',
            full: courier.sellerAddress || 'Gaya-Gaya Warehouse, SJDM, Bulacan 3023'
        };

        const labelData = {
            courierId: courier.id,
            trackingNumber,
            orderId,
            sortCode,
            routeCode,
            hubCode,
            buyerAddress,
            sellerAddress,
            buyerName,
            sellerName,
            weight,
            quantity,
            codAmount,
            phNumber,
            metadata: {
                generatedAt: new Date(),
                generatorVersion: this._generatorVersion
            }
        };

        // Validate before returning
        const validation = this.validateLabel(labelData);
        if (!validation.valid) {
            throw new Error(`Generated label failed validation: ${validation.errors.join('; ')}`);
        }

        this._generatedLabels.push(labelData);
        return labelData;
    }

    /**
     * Generate multiple labels in batch
     * @param {number} count - Number of labels to generate
     * @param {Object} [options] - Batch generation options
     * @param {boolean} [options.randomCourier=false] - Use random courier per label
     * @param {string[]} [options.courierPool] - Specific couriers to use (if randomCourier=true)
     * @param {Object} [options.overrides] - Common overrides for all labels
     * @returns {LabelData[]} Array of generated label data
     */
    generateBatch(count, options = {}) {
        if (typeof count !== 'number' || count <= 0) {
            throw new Error('Count must be a positive number');
        }
        const { randomCourier = false, courierPool = null, overrides = {} } = options;

        const labels = [];
        const previousActive = this._activeCourierId;

        for (let i = 0; i < count; i++) {
            if (randomCourier) {
                const pool = courierPool || this._registry.getAllCourierIds();
                if (pool.length === 0) {
                    throw new Error('No couriers available for random selection');
                }
                const randomId = pool[Math.floor(Math.random() * pool.length)];
                this.setActiveCourier(randomId);
            }
            labels.push(this.generateSingleLabel(overrides));
        }

        // Restore previous active courier if we changed it
        if (randomCourier && previousActive) {
            this.setActiveCourier(previousActive);
        }

        return labels;
    }

    /**
     * Validate label data against courier rules
     * @param {LabelData} labelData - Label data to validate
     * @returns {ValidationResult} Validation result with errors if any
     */
    validateLabel(labelData) {
        if (!labelData || typeof labelData !== 'object') {
            return { valid: false, errors: ['Label data must be an object'], warnings: [] };
        }

        const courierId = labelData.courierId;
        if (!courierId) {
            return { valid: false, errors: ['Label missing courierId'], warnings: [] };
        }

        let courier;
        try {
            courier = this._registry.getCourier(courierId);
        } catch (e) {
            return { valid: false, errors: [`Courier '${courierId}' not found in registry`], warnings: [] };
        }

        const errors = [];
        const warnings = [];

        // Check required fields from layout
        for (const field of courier.layout.requiredFields) {
            if (labelData[field] === undefined || labelData[field] === null) {
                errors.push(`Missing required field: ${field}`);
            }
        }

        // Validate address fields
        const requiredAddress = courier.validation.requiredAddressFields;
        for (const addrField of requiredAddress) {
            if (!labelData.buyerAddress || labelData.buyerAddress[addrField] === undefined) {
                errors.push(`Missing buyer address field: ${addrField}`);
            }
            if (!labelData.sellerAddress || labelData.sellerAddress[addrField] === undefined) {
                errors.push(`Missing seller address field: ${addrField}`);
            }
        }

        // Validate tracking number format
        if (!courier.validation.trackingNumberPattern.test(labelData.trackingNumber)) {
            errors.push(`Invalid tracking number format: ${labelData.trackingNumber}`);
        }

        // Validate order ID format
        if (!courier.validation.orderIdPattern.test(labelData.orderId)) {
            errors.push(`Invalid order ID format: ${labelData.orderId}`);
        }

        // Validate weight
        if (labelData.weight > courier.validation.maxWeight) {
            errors.push(`Weight exceeds maximum (${courier.validation.maxWeight}g): ${labelData.weight}g`);
        }

        return {
            valid: errors.length === 0,
            errors,
            warnings
        };
    }

    /**
     * Get all generated labels history
     * @returns {LabelData[]} Array of label data
     */
    getGeneratedLabels() {
        return this._generatedLabels.slice(); // return copy
    }

    /**
     * Clear generated labels history
     */
    clearHistory() {
        this._generatedLabels = [];
    }

    /**
     * Generate a random name (placeholder, should be replaced with more realistic)
     * @returns {string}
     * @private
     */
    _generateRandomName() {
        const firstNames = ['John', 'Jane', 'Michael', 'Sarah', 'David', 'Emma', 'Chris', 'Lisa', 'James', 'Maria'];
        const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez'];
        return `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`;
    }
}
