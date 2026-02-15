/**
 * @class LabelRenderer
 * @description Manages label rendering to DOM and image/PDF export
 */
class LabelRenderer {
    /**
     * @param {HTMLElement} containerElement - Target DOM container for labels
     */
    constructor(containerElement) {
        if (!(containerElement instanceof HTMLElement)) {
            throw new TypeError('containerElement must be an HTMLElement');
        }
        this._container = containerElement;
        this._renderedLabels = new Map(); // elementId -> { element, labelData, courierId }
    }

    /**
     * Render a label to the DOM
     * @param {LabelData} labelData - Label data to render
     * @param {CourierConfig} courierConfig - Courier configuration for template
     * @returns {Promise<string>} Promise resolving to label DOM element ID
     */
    async renderLabel(labelData, courierConfig) {
        if (!labelData || !courierConfig) {
            throw new Error('labelData and courierConfig are required');
        }

        const wrapper = document.createElement('div');
        wrapper.className = 'label-wrapper';

        const elementId = `label-${labelData.orderId}-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;

        const html = courierConfig.layout.templateFunction(labelData);
        wrapper.innerHTML = `
            <div class="shipping-label ${courierConfig.layout.cssClassName}" id="${elementId}">
                ${html}
            </div>
            <div class="label-actions">
                <button class="action-btn" onclick="window.downloadLabelAsImage('${elementId}')">PNG</button>
                <button class="action-btn" onclick="window.downloadLabelAsPDF('${elementId}')">PDF</button>
                <button class="action-btn" onclick="window.removeLabel('${elementId}')">✕</button>
            </div>
        `;

        this._container.appendChild(wrapper);
        this._renderedLabels.set(elementId, {
            element: document.getElementById(elementId),
            labelData,
            courierId: courierConfig.id
        });

        await new Promise(resolve => setTimeout(resolve, 100));
        this._postProcessLabel(elementId, labelData, courierConfig);
        return elementId;
    }

    /**
     * Render multiple labels in batch
     * @param {LabelData[]} labelDataArray - Array of label data
     * @param {CourierRegistry} courierRegistry - Registry for courier configs
     * @returns {Promise<string[]>} Promise resolving to array of label element IDs
     */
    async renderBatch(labelDataArray, courierRegistry) {
        const ids = [];
        for (const labelData of labelDataArray) {
            const courier = courierRegistry.getCourier(labelData.courierId);
            const id = await this.renderLabel(labelData, courier);
            ids.push(id);
        }
        return ids;
    }

    /**
     * Post-process a label to generate barcodes and QR codes
     * @param {string} elementId - Label element ID
     * @param {LabelData} labelData - Label data
     * @param {CourierConfig} courierConfig - Courier config
     * @private
     */
    _postProcessLabel(elementId, labelData, courierConfig) {
        const barcodeId = `barcode-${labelData.orderId}`;
        const barcodeElem = document.getElementById(barcodeId);
        if (barcodeElem && typeof JsBarcode !== 'undefined') {
            try {
                JsBarcode(barcodeElem, labelData.phNumber, {
                    format: "CODE128",
                    displayValue: false,
                    width: 2,
                    height: 40,
                    margin: 0
                });
            } catch (e) {
                console.warn('Barcode generation failed:', e);
            }
        }

        const qrId = `qr-${labelData.orderId}`;
        const qrElem = document.getElementById(qrId);
        if (qrElem && typeof QRCode !== 'undefined') {
            try {
                qrElem.innerHTML = '';
                new QRCode(qrElem, {
                    text: `https://track.${labelData.courierId}.com/${labelData.trackingNumber}`,
                    width: 60,
                    height: 60,
                    correctLevel: QRCode.CorrectLevel.H
                });
            } catch (e) {
                console.warn('QR code generation failed:', e);
            }
        }
    }

    /**
     * Capture label as image
     * @param {string} labelElementId - DOM element ID of label
     * @param {Object} [options] - Capture options
     * @param {number} [options.scale=3] - Rendering scale for quality
     * @param {string} [options.format='png'] - Image format ('png', 'jpg')
     * @returns {Promise<Blob>} Promise resolving to image blob
     */
    async captureAsImage(labelElementId, options = {}) {
        const { scale = 3, format = 'png' } = options;
        const element = document.getElementById(labelElementId);
        if (!element) {
            throw new Error(`Label element with ID '${labelElementId}' not found`);
        }

        if (typeof html2canvas === 'undefined') {
            throw new Error('html2canvas library is not loaded');
        }

        try {
            const canvas = await html2canvas(element, {
                scale,
                useCORS: true,
                allowTaint: true,  // Allow tainted images (local files)
                logging: false,
                backgroundColor: '#ffffff'
            });

            return new Promise((resolve, reject) => {
                canvas.toBlob(blob => {
                    if (blob) resolve(blob);
                    else reject(new Error('Failed to create blob from canvas'));
                }, `image/${format}`);
            });
        } catch (error) {
            throw new Error(`Image capture failed: ${error.message}`);
        }
    }

    /**
     * Download label as image file
     * @param {string} labelElementId - DOM element ID of label
     * @param {string} [filename] - Custom filename (auto-generated if omitted)
     * @param {string} [format='png'] - Image format
     * @returns {Promise<void>}
     */
    async downloadAsImage(labelElementId, filename = null, format = 'png') {
        const blob = await this.captureAsImage(labelElementId, { format });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename || `label-${labelElementId}.${format}`;
        link.click();
        URL.revokeObjectURL(url);
    }

    /**
     * Download label as PDF
     * @param {string} labelElementId - DOM element ID of label
     * @param {string} [filename] - Custom filename
     * @returns {Promise<void>}
     */
    async downloadAsPDF(labelElementId, filename = null) {
        if (typeof jspdf === 'undefined' && typeof jsPDF === 'undefined') {
            throw new Error('jsPDF library is not loaded');
        }
        const { jsPDF } = window.jspdf || window;

        const blob = await this.captureAsImage(labelElementId, { scale: 3, format: 'png' });
        const url = URL.createObjectURL(blob);
        const img = new Image();
        await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
            img.src = url;
        });

        const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'px',
            format: [img.width, img.height]
        });

        pdf.addImage(img, 'PNG', 0, 0, img.width, img.height);
        pdf.save(filename || `label-${labelElementId}.pdf`);

        URL.revokeObjectURL(url);
    }

    /**
     * Clear all rendered labels from DOM
     */
    clearAll() {
        this._container.innerHTML = '';
        this._renderedLabels.clear();
    }

    /**
     * Remove a specific label from DOM
     * @param {string} labelElementId - DOM element ID of label to remove
     */
    removeLabel(labelElementId) {
        const wrapper = document.getElementById(labelElementId)?.closest('.label-wrapper');
        if (wrapper) {
            wrapper.remove();
            this._renderedLabels.delete(labelElementId);
        }
    }

    /**
     * Get all rendered label IDs
     * @returns {string[]}
     */
    getRenderedLabelIds() {
        return Array.from(this._renderedLabels.keys());
    }

    /**
     * Get the DOM element ID for a given order ID
     * @param {string} orderId - Order ID to look up
     * @returns {string|null} Element ID if found, else null
     */
    getElementIdByOrderId(orderId) {
        for (const [elementId, record] of this._renderedLabels.entries()) {
            if (record.labelData.orderId === orderId) {
                return elementId;
            }
        }
        return null;
    }
}

// Attach helper functions to window for action buttons
window.downloadLabelAsImage = async (elementId) => {
    console.warn('downloadLabelAsImage not yet bound');
};
window.downloadLabelAsPDF = async (elementId) => {
    console.warn('downloadLabelAsPDF not yet bound');
};
window.removeLabel = (elementId) => {
    console.warn('removeLabel not yet bound');
};