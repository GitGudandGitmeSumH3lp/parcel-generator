// app.js – Main application controller for Multi-Courier Parcel Generator

// ========== Core Initialization ==========
const courierRegistry = new CourierRegistry();
window.courierRegistry = courierRegistry; // make global for exporter

const labelEngine = new LabelEngine(courierRegistry);
const labelRenderer = new LabelRenderer(document.getElementById('labelGrid'));
const groundTruthExporter = new GroundTruthExporter(labelRenderer);

// Register couriers
courierRegistry.registerCourier(FLASH_EXPRESS_CONFIG);
courierRegistry.registerCourier(SHOPEE_SPX_CONFIG);

// Set default active courier
labelEngine.setActiveCourier('flash-express');

// Track if this is the first courier selection
let isFirstSelection = true;

// ========== UI Elements ==========
const courierTabs = document.getElementById('courierTabs');
const barangaySelect = document.getElementById('barangaySelect');
const districtSelect = document.getElementById('districtSelect');
const totalCountSpan = document.getElementById('totalCount');
const flashCountSpan = document.getElementById('flashCount');
const spxCountSpan = document.getElementById('spxCount');
const toastContainer = document.getElementById('toastContainer');
const loadingOverlay = document.getElementById('loadingOverlay');
const heroSection = document.querySelector('.hero-section');

// ========== Dynamic Theme Function ==========
function applyCourierTheme(courierId) {
    const courier = courierRegistry.getCourier(courierId);
    const root = document.documentElement;
    
    // Update CSS custom properties
    root.style.setProperty('--primary-color', courier.branding.primaryColor);
    root.style.setProperty('--secondary-color', courier.branding.secondaryColor);
    
    // Transform hero section on first courier selection
    if (isFirstSelection) {
        transformHeroToCourier(courier);
        isFirstSelection = false;
    } else {
        // Update existing courier hero for subsequent selections
        updateCourierHero(courier);
    }
    
    // Update active tab border to match primary color
    const activeTabs = document.querySelectorAll('.courier-tab.active');
    activeTabs.forEach(tab => {
        tab.style.borderColor = courier.branding.primaryColor;
    });
}

function transformHeroToCourier(courier) {
    if (!heroSection) return;
    
    // Add fade-out animation
    heroSection.style.opacity = '0';
    heroSection.style.transition = 'opacity 0.3s ease';
    
    setTimeout(() => {
        // Update background
        heroSection.style.background = `linear-gradient(135deg, ${courier.branding.primaryColor}, ${courier.branding.secondaryColor})`;
        
        // Determine if background is light (for logo color inversion)
        const isLightBackground = isLightColor(courier.branding.primaryColor);
        if (isLightBackground) {
            heroSection.classList.add('hero-light-theme');
        } else {
            heroSection.classList.remove('hero-light-theme');
        }
        
        // Replace content with courier branding
        heroSection.innerHTML = `
            <div class="hero-courier-branding">
                <img src="assets/${courier.id === 'flash-express' ? 'flash-express-logo.png' : 'shopee-logo.png'}" 
                     alt="${courier.name}" 
                     class="hero-courier-logo">
                <h1 class="hero-courier-name">${courier.name}</h1>
                <p class="hero-tagline">Label Generator</p>
            </div>
        `;
        
        // Add transformed class for styling
        heroSection.classList.add('hero-transformed');
        
        // Fade back in
        setTimeout(() => {
            heroSection.style.opacity = '1';
        }, 50);
    }, 300);
}

function updateCourierHero(courier) {
    if (!heroSection || !heroSection.classList.contains('hero-transformed')) return;
    
    // Determine if background is light
    const isLightBackground = isLightColor(courier.branding.primaryColor);
    if (isLightBackground) {
        heroSection.classList.add('hero-light-theme');
    } else {
        heroSection.classList.remove('hero-light-theme');
    }
    
    // Smooth transition for subsequent changes
    heroSection.style.transition = 'background 0.5s ease';
    heroSection.style.background = `linear-gradient(135deg, ${courier.branding.primaryColor}, ${courier.branding.secondaryColor})`;
    
    // Update logo and text
    const logo = heroSection.querySelector('.hero-courier-logo');
    const name = heroSection.querySelector('.hero-courier-name');
    
    if (logo) {
        logo.src = `assets/${courier.id === 'flash-express' ? 'flash-express-logo.png' : 'shopee-logo.png'}`;
        logo.alt = courier.name;
    }
    
    if (name) {
        name.textContent = courier.name;
    }
}

// Helper function to determine if a color is light
function isLightColor(hexColor) {
    // Remove # if present
    const hex = hexColor.replace('#', '');
    
    // Convert to RGB
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    
    // Calculate relative luminance
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    
    // Return true if luminance > 0.5 (light background)
    return luminance > 0.5;
}

// ========== Courier Tabs ==========
function renderCourierTabs() {
    const couriers = courierRegistry.getAllCouriers();
    courierTabs.innerHTML = '';
    couriers.forEach(courier => {
        const tab = document.createElement('div');
        tab.className = `courier-tab ${courier.id === labelEngine.getActiveCourier()?.id ? 'active' : ''}`;
        tab.dataset.courierId = courier.id;
        tab.innerHTML = `
            <img src="${courier.branding.logoPath}" alt="${courier.name}" onerror="this.src='data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2232%22%20height%3D%2232%22%20viewBox%3D%220%200%2032%2032%22%3E%3Crect%20width%3D%2232%22%20height%3D%2232%22%20fill%3D%22%23${courier.branding.primaryColor.slice(1)}%22%2F%3E%3Ctext%20x%3D%2216%22%20y%3D%2220%22%20font-size%3D%2210%22%20fill%3D%22white%22%20text-anchor%3D%22middle%22%3E${courier.id}%3C%2Ftext%3E%3C%2Fsvg%3E'; this.onerror=null;">
            <span>${courier.name}</span>
        `;
        tab.addEventListener('click', () => switchCourier(courier.id));
        courierTabs.appendChild(tab);
    });
}

function switchCourier(courierId) {
    try {
        labelEngine.setActiveCourier(courierId);
        document.querySelectorAll('.courier-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.courierId === courierId);
        });
        populateLocationDropdowns();
        applyCourierTheme(courierId); // Apply theme based on selected courier
        showNotification(`Switched to ${courierRegistry.getCourier(courierId).name}`);
    } catch (err) {
        showNotification(`Error: ${err.message}`, 'error');
    }
}

// ========== Location Dropdowns ==========
function populateLocationDropdowns() {
    const courier = labelEngine.getActiveCourier();
    const dictionaries = courier.dataDictionaries;

    // Barangay dropdown
    barangaySelect.innerHTML = '<option value="random">Random</option>';
    dictionaries.barangays.forEach(barangay => {
        const option = document.createElement('option');
        option.value = barangay;
        option.textContent = barangay;
        barangaySelect.appendChild(option);
    });

    // District dropdown – will be populated on barangay change
    updateDistrictOptions();
}

function updateDistrictOptions() {
    const courier = labelEngine.getActiveCourier();
    const selectedBarangay = barangaySelect.value;
    districtSelect.innerHTML = '<option value="random">Random</option>';

    if (selectedBarangay !== 'random') {
        const districts = courier.dataDictionaries.districts[selectedBarangay] || [];
        districts.forEach(dist => {
            const option = document.createElement('option');
            option.value = dist.name;
            option.textContent = dist.name;
            districtSelect.appendChild(option);
        });
    }
}

function getLocationOverrides() {
    const overrides = {};
    if (barangaySelect.value !== 'random') overrides.barangay = barangaySelect.value;
    if (districtSelect.value !== 'random') overrides.district = districtSelect.value;
    return overrides;
}

// ========== Label Generation ==========
async function generateSingleLabel() {
    try {
        const overrides = getLocationOverrides();
        const labelData = labelEngine.generateSingleLabel(overrides);
        await labelRenderer.renderLabel(labelData, labelEngine.getActiveCourier());
        updateStats();
        showNotification('Label generated successfully!');
    } catch (error) {
        showNotification(`Error: ${error.message}`, 'error');
    }
}

async function generateBulkLabels(count = 5) {
    try {
        showLoading();
        const overrides = getLocationOverrides();
        const labels = labelEngine.generateBatch(count, { overrides });
        for (const label of labels) {
            await labelRenderer.renderLabel(label, courierRegistry.getCourier(label.courierId));
        }
        updateStats();
        showNotification(`${count} labels generated successfully!`);
    } catch (error) {
        showNotification(`Batch generation failed: ${error.message}`, 'error');
    } finally {
        hideLoading();
    }
}

function generateCustomBatch() {
    const count = prompt('Enter number of labels to generate (max 100):', '10');
    if (count === null) return;
    const num = parseInt(count, 10);
    if (isNaN(num) || num < 1 || num > 100) {
        showNotification('Please enter a number between 1 and 100.', 'warning');
        return;
    }
    generateBulkLabels(num);
}

// ========== Download Functions ==========
async function downloadAllAsZIP() {
    const labels = labelEngine.getGeneratedLabels();
    if (labels.length === 0) {
        showNotification('No labels to export!', 'warning');
        return;
    }
    showLoading();
    try {
        await groundTruthExporter.bundleAndDownload(labels);
        showNotification('ZIP download started!');
    } catch (error) {
        showNotification(`ZIP export failed: ${error.message}`, 'error');
    } finally {
        hideLoading();
    }
}

async function downloadAllLabelsAsPDF() {
    const labelIds = labelRenderer.getRenderedLabelIds();
    if (labelIds.length === 0) {
        showNotification('No labels to download!', 'warning');
        return;
    }
    showLoading();
    try {
        if (typeof jspdf === 'undefined' && typeof jsPDF === 'undefined') {
            throw new Error('jsPDF not loaded');
        }
        const { jsPDF } = window.jspdf || window;
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'px' });

        for (let i = 0; i < labelIds.length; i++) {
            const elementId = labelIds[i];
            const blob = await labelRenderer.captureAsImage(elementId, { format: 'png' });
            const url = URL.createObjectURL(blob);
            const img = new Image();
            await new Promise((resolve, reject) => {
                img.onload = resolve;
                img.onerror = reject;
                img.src = url;
            });
            if (i > 0) pdf.addPage();
            pdf.addImage(img, 'PNG', 0, 0, img.width, img.height);
            URL.revokeObjectURL(url);
        }
        pdf.save(`labels-${new Date().toISOString().slice(0, 10)}.pdf`);
        showNotification(`All labels saved as PDF!`);
    } catch (error) {
        showNotification(`Error generating PDF: ${error.message}`, 'error');
    } finally {
        hideLoading();
    }
}

// ========== Dictionary Export ==========
function exportDictionaries() {
    const labels = labelEngine.getGeneratedLabels();
    if (labels.length === 0) {
        showNotification('No labels to extract dictionaries from!', 'warning');
        return;
    }
    
    try {
        // Define the fields to extract (adjust as needed)
        const fieldNames = [
            'buyerAddress.barangay',
            'buyerAddress.district',
            'buyerAddress.city',
            'buyerAddress.province',
            'buyerAddress.zipCode',
            'sortCode',
            'routeCode',
            'hubCode'
        ];
        
        const dictionaries = DictionaryExtractor.extractDictionaries(labels, fieldNames);
        DictionaryExtractor.exportDictionariesAsJSON(dictionaries, 'dictionaries.json');
        showNotification('Dictionaries exported successfully!');
    } catch (error) {
        showNotification(`Dictionary export failed: ${error.message}`, 'error');
    }
}

// ========== Clear All ==========
function clearAllLabels() {
    if (labelRenderer.getRenderedLabelIds().length === 0) return;
    labelRenderer.clearAll();
    labelEngine.clearHistory();
    updateStats();
    showNotification('All labels cleared.');
}

// ========== Stats Update ==========
function updateStats() {
    const labels = labelEngine.getGeneratedLabels();
    totalCountSpan.textContent = labels.length;
    const flashCount = labels.filter(l => l.courierId === 'flash-express').length;
    const spxCount = labels.filter(l => l.courierId === 'shopee-spx').length;
    flashCountSpan.textContent = flashCount;
    spxCountSpan.textContent = spxCount;
}

// ========== UI Helpers ==========
function showNotification(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    toastContainer.appendChild(toast);
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

function showLoading() {
    loadingOverlay.classList.remove('hidden');
}

function hideLoading() {
    loadingOverlay.classList.add('hidden');
}

// ========== Attach Global Handlers for Label Actions ==========
window.downloadLabelAsPDF = async (elementId) => {
    try {
        showLoading();
        await labelRenderer.downloadAsPDF(elementId);
        showNotification('PDF saved!');
    } catch (error) {
        showNotification(`PDF error: ${error.message}`, 'error');
    } finally {
        hideLoading();
    }
};

window.downloadLabelAsImage = async (elementId) => {
    try {
        await labelRenderer.downloadAsImage(elementId);
        showNotification('Image saved!');
    } catch (error) {
        showNotification(`Image error: ${error.message}`, 'error');
    }
};

window.removeLabel = (elementId) => {
    labelRenderer.removeLabel(elementId);
    // Note: we don't remove from engine history – that's intentional (history kept)
    updateStats();
    showNotification('Label removed.');
};

// ========== Event Listeners ==========
document.addEventListener('DOMContentLoaded', () => {
    renderCourierTabs();
    populateLocationDropdowns();
    // Don't apply initial theme - let user choose first
    barangaySelect.addEventListener('change', updateDistrictOptions);
    // Don't generate initial label - wait for user interaction
});

document.getElementById('generateSingle').addEventListener('click', generateSingleLabel);
document.getElementById('generateBatch').addEventListener('click', () => generateBulkLabels(5));
document.getElementById('generateCustom').addEventListener('click', generateCustomBatch);
document.getElementById('downloadAllImages').addEventListener('click', downloadAllAsZIP);
document.getElementById('downloadAllPDF').addEventListener('click', downloadAllLabelsAsPDF);
document.getElementById('clearAll').addEventListener('click', clearAllLabels);
document.getElementById('exportDictionaries').addEventListener('click', exportDictionaries);