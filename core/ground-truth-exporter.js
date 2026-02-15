/**
 * @typedef {Object} GroundTruthData
 * @property {string} labelId
 * @property {string} courierId
 * @property {Object} fields
 * @property {Object} metadata
 */

/**
 * @typedef {Object} BatchManifest
 * @property {string} batchId
 * @property {Date} generatedAt
 * @property {number} totalLabels
 * @property {Object.<string, number>} courierCounts
 * @property {string[]} labelIds
 * @property {string} generatorVersion
 */

/**
 * @class GroundTruthExporter
 * @description Handles ground truth JSON generation and batch ZIP export
 */
class GroundTruthExporter {
    /**
     * @param {LabelRenderer} labelRenderer - Label renderer instance
     */
    constructor(labelRenderer) {
        if (!(labelRenderer instanceof LabelRenderer)) {
            throw new TypeError('labelRenderer must be an instance of LabelRenderer');
        }
        this._renderer = labelRenderer;
    }

    /**
     * Generate ground truth JSON for a single label
     * @param {LabelData} labelData - Label data
     * @param {Object} [options] - Export options
     * @param {boolean} [options.includeMetadata=true] - Include generation metadata
     * @returns {GroundTruthData} Ground truth JSON structure
     */
    generateGroundTruth(labelData, options = {}) {
        const { includeMetadata = true } = options;

        const fields = {
            trackingNumber: { value: labelData.trackingNumber },
            orderId: { value: labelData.orderId },
            sortCode: { value: labelData.sortCode },
            routeCode: { value: labelData.routeCode || '' },
            hubCode: { value: labelData.hubCode },
            buyerName: { value: labelData.buyerName },
            buyerStreet: { value: labelData.buyerAddress.street },
            buyerBarangay: { value: labelData.buyerAddress.barangay },
            buyerDistrict: { value: labelData.buyerAddress.district },
            buyerCity: { value: labelData.buyerAddress.city },
            buyerProvince: { value: labelData.buyerAddress.province },
            buyerZipCode: { value: labelData.buyerAddress.zipCode },
            sellerName: { value: labelData.sellerName },
            sellerAddress: { value: labelData.sellerAddress.full },
            weight: { value: `${labelData.weight}g` },
            quantity: { value: labelData.quantity.toString() },
            codAmount: { value: labelData.codAmount ? `₱${labelData.codAmount.toFixed(2)}` : '' }
        };

        const groundTruth = {
            labelId: `label-${labelData.orderId}-${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}`,
            courierId: labelData.courierId,
            imageFilename: `label-${labelData.orderId}.png`,
            generatedAt: labelData.metadata.generatedAt.toISOString(),
            generatorVersion: labelData.metadata.generatorVersion,
            fields,
            metadata: {}
        };

        if (includeMetadata) {
            groundTruth.metadata = {
                labelDimensions: { width: 400, height: 600 },
                imageScale: 3,
                compressionFormat: 'png'
            };
        }

        return groundTruth;
    }

    /**
     * Export ground truth as JSON file
     * @param {GroundTruthData} groundTruth - Ground truth data
     * @param {string} [filename] - Custom filename
     * @returns {Promise<void>}
     */
    async exportAsJSON(groundTruth, filename = null) {
        const jsonString = JSON.stringify(groundTruth, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename || `${groundTruth.labelId}.json`;
        link.click();
        URL.revokeObjectURL(url);
    }

    /**
     * Bundle multiple labels with ground truth into ZIP
     * @param {LabelData[]} labelDataArray - Array of label data
     * @param {Object} [options] - Bundle options
     * @param {string} [options.imageFormat='png'] - Image format for labels
     * @param {boolean} [options.includeManifest=true] - Include manifest.json
     * @param {string} [options.zipFilename] - Custom ZIP filename
     * @returns {Promise<void>} Promise resolving when download starts
     */
    async bundleAndDownload(labelDataArray, options = {}) {
        const { imageFormat = 'png', includeManifest = true, zipFilename = null } = options;

        if (typeof JSZip === 'undefined') {
            throw new Error('JSZip library is not loaded');
        }

        const zip = new JSZip();
        const folder = zip.folder('labels');

        for (let i = 0; i < labelDataArray.length; i++) {
            const labelData = labelDataArray[i];
            const elementId = this._renderer.getElementIdByOrderId(labelData.orderId);
            if (!elementId) {
                console.warn(`No rendered element found for order ID ${labelData.orderId}, skipping image capture`);
                continue;
            }

            const imageBlob = await this._renderer.captureAsImage(elementId, { format: imageFormat });
            const imageFilename = `label-${labelData.orderId}.${imageFormat}`;
            folder.file(imageFilename, imageBlob);

            const groundTruth = this.generateGroundTruth(labelData);
            groundTruth.imageFilename = imageFilename;
            try {
                const courier = this._renderer._renderedLabels.get(elementId)?.courierId;
                if (courier && window.courierRegistry) {
                    const config = window.courierRegistry.getCourier(courier);
                    if (config.layout.dimensions) {
                        groundTruth.metadata.labelDimensions = config.layout.dimensions;
                    }
                }
            } catch (e) {
                // ignore
            }

            const jsonFilename = `label-${labelData.orderId}.json`;
            folder.file(jsonFilename, JSON.stringify(groundTruth, null, 2));
        }

        if (includeManifest) {
            const manifest = this.generateManifest(labelDataArray);
            folder.file('manifest.json', JSON.stringify(manifest, null, 2));
        }

        const content = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(content);
        const link = document.createElement('a');
        link.href = url;
        link.download = zipFilename || `labels-${new Date().toISOString().slice(0, 10)}.zip`;
        link.click();
        URL.revokeObjectURL(url);
    }

    /**
     * Generate a batch manifest file
     * @param {LabelData[]} labelDataArray - Array of label data
     * @returns {BatchManifest} Manifest data structure
     */
    generateManifest(labelDataArray) {
        const courierCounts = {};
        labelDataArray.forEach(label => {
            courierCounts[label.courierId] = (courierCounts[label.courierId] || 0) + 1;
        });

        const totalWeight = labelDataArray.reduce((sum, label) => sum + label.weight, 0);
        const codParcels = labelDataArray.filter(label => label.codAmount > 0).length;
        const totalCodAmount = labelDataArray.reduce((sum, label) => sum + label.codAmount, 0);
        const uniqueBarangays = new Set(labelDataArray.map(l => l.buyerAddress.barangay)).size;
        const uniqueDistricts = new Set(labelDataArray.map(l => l.buyerAddress.district)).size;

        return {
            batchId: `batch-${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}`,
            generatedAt: new Date().toISOString(),
            generatorVersion: labelDataArray[0]?.metadata.generatorVersion || '1.0.0',
            totalLabels: labelDataArray.length,
            courierBreakdown: courierCounts,
            labelIds: labelDataArray.map(l => `label-${l.orderId}`),
            statistics: {
                totalWeight,
                averageWeight: Math.round(totalWeight / labelDataArray.length) || 0,
                codParcels,
                totalCodAmount,
                uniqueBarangays,
                uniqueDistricts
            }
        };
    }
}