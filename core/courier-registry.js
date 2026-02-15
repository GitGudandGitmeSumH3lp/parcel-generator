/**
 * @typedef {Object} CourierConfig
 * @property {string} id - Unique courier identifier
 * @property {string} name - Display name
 * @property {BrandingConfig} branding - Branding configuration
 * @property {DataGenerators} generators - Data generation functions
 * @property {LayoutConfig} layout - HTML template and CSS configuration
 * @property {DataDictionaries} dataDictionaries - Address and field dictionaries
 * @property {ValidationRules} validation - Field validation rules
 */

/**
 * @typedef {Object} BrandingConfig
 * @property {string} primaryColor
 * @property {string} secondaryColor
 * @property {string} logoPath
 * @property {string} tagline
 * @property {string} fontFamily
 */

/**
 * @typedef {Object} DataGenerators
 * @property {Function} trackingNumber - () => string
 * @property {Function} orderId - () => string
 * @property {Function} sortCode - (barangay, district) => string
 * @property {Function} routeCode - (barangay) => string
 * @property {Function} hubCode - () => string
 * @property {Function} deliveryCode - (district) => string
 * @property {Function} phNumber - () => string
 * @property {Function} weight - () => number
 * @property {Function} quantity - (weight) => number
 * @property {Function} [codAmount] - () => number (optional)
 */

/**
 * @typedef {Object} LayoutConfig
 * @property {Function} templateFunction - (data) => string
 * @property {string} cssClassName
 * @property {{width: number, height: number}} dimensions
 * @property {string[]} requiredFields
 */

/**
 * @typedef {Object} DataDictionaries
 * @property {string[]} barangays
 * @property {Object.<string, string[]>} districts
 * @property {string[]} streets
 * @property {string[]} cities
 * @property {string[]} provinces
 */

/**
 * @typedef {Object} ValidationRules
 * @property {number} maxWeight
 * @property {RegExp} trackingNumberPattern
 * @property {RegExp} orderIdPattern
 * @property {string[]} requiredAddressFields
 */

/**
 * @typedef {Object} ValidationResult
 * @property {boolean} valid
 * @property {string[]} errors
 * @property {string[]} warnings
 */

/**
 * @class CourierRegistry
 * @description Manages available courier configurations
 */
class CourierRegistry {
    constructor() {
        this._couriers = new Map();
    }

    /**
     * Register a new courier configuration
     * @param {CourierConfig} courierConfig - Courier configuration object
     * @throws {Error} If courier ID already exists or config is invalid
     */
    registerCourier(courierConfig) {
        if (!courierConfig || typeof courierConfig !== 'object') {
            throw new Error('Courier configuration must be an object');
        }
        const validation = this.validateCourierConfig(courierConfig);
        if (!validation.valid) {
            throw new Error(`Invalid courier configuration: ${validation.errors.join('; ')}`);
        }
        if (this._couriers.has(courierConfig.id)) {
            throw new Error(`Courier with ID '${courierConfig.id}' is already registered`);
        }
        this._couriers.set(courierConfig.id, courierConfig);
    }

    /**
     * Get courier configuration by ID
     * @param {string} courierId - Courier identifier
     * @throws {Error} If courier ID not found
     * @returns {CourierConfig} Courier configuration
     */
    getCourier(courierId) {
        if (!this._couriers.has(courierId)) {
            throw new Error(`Courier '${courierId}' is not registered`);
        }
        return this._couriers.get(courierId);
    }

    /**
     * Get all registered courier IDs
     * @returns {string[]} Array of courier IDs
     */
    getAllCourierIds() {
        return Array.from(this._couriers.keys());
    }

    /**
     * Get all registered courier configurations
     * @returns {CourierConfig[]} Array of courier configs
     */
    getAllCouriers() {
        return Array.from(this._couriers.values());
    }

    /**
     * Check if courier is registered
     * @param {string} courierId - Courier identifier
     * @returns {boolean} True if registered
     */
    hasCourier(courierId) {
        return this._couriers.has(courierId);
    }

    /**
     * Unregister a courier
     * @param {string} courierId - Courier identifier
     * @returns {boolean} True if unregistered, false if not found
     */
    unregisterCourier(courierId) {
        return this._couriers.delete(courierId);
    }

    /**
     * Validate courier configuration structure
     * @param {CourierConfig} config - Config to validate
     * @returns {ValidationResult} Validation result
     */
    validateCourierConfig(config) {
        const errors = [];
        const warnings = [];

        // Required top-level fields
        const requiredFields = ['id', 'name', 'branding', 'generators', 'layout', 'dataDictionaries', 'validation'];
        for (const field of requiredFields) {
            if (!config[field]) {
                errors.push(`Missing required field: ${field}`);
            }
        }

        if (errors.length > 0) {
            return { valid: false, errors, warnings };
        }

        // Validate branding
        if (typeof config.branding !== 'object') {
            errors.push('branding must be an object');
        } else {
            const brandingFields = ['primaryColor', 'secondaryColor', 'logoPath', 'tagline', 'fontFamily'];
            for (const field of brandingFields) {
                if (!config.branding[field]) {
                    errors.push(`Missing branding.${field}`);
                }
            }
        }

        // Validate generators (each should be a function)
        const generatorFields = ['trackingNumber', 'orderId', 'sortCode', 'hubCode', 'phNumber', 'weight', 'quantity'];
        for (const field of generatorFields) {
            if (typeof config.generators[field] !== 'function') {
                errors.push(`generators.${field} must be a function`);
            }
        }
        // routeCode and deliveryCode are optional but if present must be functions
        if (config.generators.routeCode && typeof config.generators.routeCode !== 'function') {
            errors.push('generators.routeCode must be a function if provided');
        }
        if (config.generators.deliveryCode && typeof config.generators.deliveryCode !== 'function') {
            errors.push('generators.deliveryCode must be a function if provided');
        }
        if (config.generators.codAmount && typeof config.generators.codAmount !== 'function') {
            errors.push('generators.codAmount must be a function if provided');
        }

        // Validate layout
        if (typeof config.layout !== 'object') {
            errors.push('layout must be an object');
        } else {
            if (typeof config.layout.templateFunction !== 'function') {
                errors.push('layout.templateFunction must be a function');
            }
            if (typeof config.layout.cssClassName !== 'string') {
                errors.push('layout.cssClassName must be a string');
            }
            if (!config.layout.dimensions || typeof config.layout.dimensions.width !== 'number' || typeof config.layout.dimensions.height !== 'number') {
                errors.push('layout.dimensions must be an object with width and height numbers');
            }
            if (!Array.isArray(config.layout.requiredFields)) {
                errors.push('layout.requiredFields must be an array');
            }
        }

        // Validate dataDictionaries (basic structure check)
        if (typeof config.dataDictionaries !== 'object') {
            errors.push('dataDictionaries must be an object');
        } else {
            const dictFields = ['barangays', 'districts', 'streets', 'cities', 'provinces'];
            for (const field of dictFields) {
                if (!Array.isArray(config.dataDictionaries[field]) && field !== 'districts') {
                    errors.push(`dataDictionaries.${field} must be an array`);
                }
            }
            if (typeof config.dataDictionaries.districts !== 'object') {
                errors.push('dataDictionaries.districts must be an object');
            }
        }

        // Validate validation rules
        if (typeof config.validation !== 'object') {
            errors.push('validation must be an object');
        } else {
            if (typeof config.validation.maxWeight !== 'number') {
                errors.push('validation.maxWeight must be a number');
            }
            if (!(config.validation.trackingNumberPattern instanceof RegExp)) {
                errors.push('validation.trackingNumberPattern must be a RegExp');
            }
            if (!(config.validation.orderIdPattern instanceof RegExp)) {
                errors.push('validation.orderIdPattern must be a RegExp');
            }
            if (!Array.isArray(config.validation.requiredAddressFields)) {
                errors.push('validation.requiredAddressFields must be an array');
            }
        }

        return {
            valid: errors.length === 0,
            errors,
            warnings
        };
    }
}