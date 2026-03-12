/* ==============================
   FACTURING — Application Logic
   ============================== */

document.addEventListener('DOMContentLoaded', () => {
    // --- Elements ---
    const logoInput = document.getElementById('logo');
    const logoPreview = document.getElementById('logoPreview');
    const logoPlaceholder = document.getElementById('logoPlaceholder');
    const removeLogo = document.getElementById('removeLogo');
    const itemsBody = document.getElementById('itemsBody');
    const addRowBtn = document.getElementById('addRow');
    const previewBtn = document.getElementById('previewBtn');
    const printBtn = document.getElementById('printBtn');
    const resetBtn = document.getElementById('resetBtn');
    const previewSection = document.getElementById('previewSection');
    const invoicePreview = document.getElementById('invoicePreview');
    const invoiceDateInput = document.getElementById('invoiceDate');
    const invoiceDueInput = document.getElementById('invoiceDue');

    let logoDataUrl = null;

    // --- Load saved data from localStorage ---
    function loadSavedData() {
        const saved = localStorage.getItem('facturingData');
        if (saved) {
            try {
                const data = JSON.parse(saved);
                // Company
                document.getElementById('companyName').value = data.companyName || '';
                document.getElementById('companySiret').value = data.companySiret || '';
                document.getElementById('companyTva').value = data.companyTva || '';
                document.getElementById('companyAddress').value = data.companyAddress || '';
                document.getElementById('companyZip').value = data.companyZip || '';
                document.getElementById('companyCity').value = data.companyCity || '';
                document.getElementById('companyPhone').value = data.companyPhone || '';
                document.getElementById('companyEmail').value = data.companyEmail || '';
                // Logo
                if (data.logo) {
                    logoDataUrl = data.logo;
                    logoPreview.src = logoDataUrl;
                    logoPreview.classList.remove('hidden');
                    logoPlaceholder.classList.add('hidden');
                    removeLogo.classList.remove('hidden');
                }
            } catch (e) {
                console.warn('Erreur chargement données sauvegardées', e);
            }
        }
    }

    // --- Save data to localStorage on input ---
    function setupAutoSave() {
        const companyFields = ['companyName', 'companySiret', 'companyTva', 'companyAddress', 'companyZip', 'companyCity', 'companyPhone', 'companyEmail'];
        companyFields.forEach(id => {
            document.getElementById(id).addEventListener('change', saveCompanyData);
        });
    }

    function saveCompanyData() {
        const data = {
            companyName: document.getElementById('companyName').value,
            companySiret: document.getElementById('companySiret').value,
            companyTva: document.getElementById('companyTva').value,
            companyAddress: document.getElementById('companyAddress').value,
            companyZip: document.getElementById('companyZip').value,
            companyCity: document.getElementById('companyCity').value,
            companyPhone: document.getElementById('companyPhone').value,
            companyEmail: document.getElementById('companyEmail').value,
            logo: logoDataUrl,
        };
        localStorage.setItem('facturingData', JSON.stringify(data));
    }

    // Load on startup
    loadSavedData();
    setupAutoSave();

    // --- Set default dates ---
    const today = new Date();
    invoiceDateInput.value = formatDateInput(today);
    const due = new Date(today);
    due.setDate(due.getDate() + 30);
    invoiceDueInput.value = formatDateInput(due);

    // --- Logo handling ---
    logoInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Validate file type
        if (!file.type.startsWith('image/')) {
            alert('Veuillez sélectionner un fichier image.');
            return;
        }
        // Limit to 5MB
        if (file.size > 5 * 1024 * 1024) {
            alert('Le fichier est trop volumineux (max 5 Mo).');
            return;
        }

        const reader = new FileReader();
        reader.onload = (ev) => {
            logoDataUrl = ev.target.result;
            logoPreview.src = logoDataUrl;
            logoPreview.classList.remove('hidden');
            logoPlaceholder.classList.add('hidden');
            removeLogo.classList.remove('hidden');
            saveCompanyData();
        };
        reader.readAsDataURL(file);
    });

    removeLogo.addEventListener('click', () => {
        logoDataUrl = null;
        logoInput.value = '';
        logoPreview.src = '';
        logoPreview.classList.add('hidden');
        logoPlaceholder.classList.remove('hidden');
        removeLogo.classList.add('hidden');
        saveCompanyData();
    });

    // --- Items table ---
    let rowId = 0;

    function addItemRow(desc = '', qty = 1, unit = 'unité', price = 0) {
        rowId++;
        const tr = document.createElement('tr');
        tr.dataset.rowId = rowId;
        tr.innerHTML = `
            <td><input type="text" class="item-desc" value="${escapeHtml(desc)}" placeholder="Description de la prestation"></td>
            <td><input type="number" class="item-qty" value="${qty}" min="0" step="0.01"></td>
            <td>
                <select class="item-unit">
                    <option value="unité" ${unit === 'unité' ? 'selected' : ''}>Unité</option>
                    <option value="heure" ${unit === 'heure' ? 'selected' : ''}>Heure</option>
                    <option value="jour" ${unit === 'jour' ? 'selected' : ''}>Jour</option>
                    <option value="forfait" ${unit === 'forfait' ? 'selected' : ''}>Forfait</option>
                    <option value="mois" ${unit === 'mois' ? 'selected' : ''}>Mois</option>
                    <option value="kg" ${unit === 'kg' ? 'selected' : ''}>Kg</option>
                    <option value="m²" ${unit === 'm²' ? 'selected' : ''}>m²</option>
                </select>
            </td>
            <td><input type="number" class="item-price" value="${price}" min="0" step="0.01"></td>
            <td class="total-cell item-total">0,00</td>
            <td><button type="button" class="btn-remove" title="Supprimer">&times;</button></td>
        `;
        itemsBody.appendChild(tr);

        // Listeners
        const qtyInput = tr.querySelector('.item-qty');
        const priceInput = tr.querySelector('.item-price');
        const removeBtn = tr.querySelector('.btn-remove');

        qtyInput.addEventListener('input', () => updateRowTotal(tr));
        priceInput.addEventListener('input', () => updateRowTotal(tr));
        removeBtn.addEventListener('click', () => {
            tr.remove();
        });

        updateRowTotal(tr);
    }

    function updateRowTotal(tr) {
        const qty = parseFloat(tr.querySelector('.item-qty').value) || 0;
        const price = parseFloat(tr.querySelector('.item-price').value) || 0;
        const total = qty * price;
        tr.querySelector('.item-total').textContent = formatMoney(total);
    }

    // Add initial row
    addItemRow();

    addRowBtn.addEventListener('click', () => addItemRow());

    // --- Collect form data ---
    function collectData() {
        const val = (id) => document.getElementById(id).value.trim();

        const items = [];
        itemsBody.querySelectorAll('tr').forEach(tr => {
            const desc = tr.querySelector('.item-desc').value.trim();
            const qty = parseFloat(tr.querySelector('.item-qty').value) || 0;
            const unit = tr.querySelector('.item-unit').value;
            const price = parseFloat(tr.querySelector('.item-price').value) || 0;
            if (desc || price > 0) {
                items.push({ desc, qty, unit, price, total: qty * price });
            }
        });

        const totalHT = items.reduce((s, i) => s + i.total, 0);
        const vatRate = parseFloat(val('vatRate')) || 0;
        const totalTVA = totalHT * vatRate / 100;
        const totalTTC = totalHT + totalTVA;

        return {
            company: {
                name: val('companyName'),
                siret: val('companySiret'),
                tva: val('companyTva'),
                address: val('companyAddress'),
                zip: val('companyZip'),
                city: val('companyCity'),
                phone: val('companyPhone'),
                email: val('companyEmail'),
            },
            client: {
                name: val('clientName'),
                siret: val('clientSiret'),
                address: val('clientAddress'),
                zip: val('clientZip'),
                city: val('clientCity'),
                email: val('clientEmail'),
            },
            invoice: {
                number: val('invoiceNumber'),
                date: val('invoiceDate'),
                due: val('invoiceDue'),
                paymentTerms: val('paymentTerms'),
                vatRate,
            },
            items,
            totalHT,
            totalTVA,
            totalTTC,
            notes: val('notes'),
            bankInfo: val('bankInfo'),
            logo: logoDataUrl,
        };
    }

    // --- Validate ---
    function validate(data) {
        const missing = [];
        if (!data.company.name) missing.push('Nom de l\'entreprise');
        if (!data.company.address) missing.push('Adresse entreprise');
        if (!data.company.zip) missing.push('Code postal entreprise');
        if (!data.company.city) missing.push('Ville entreprise');
        if (!data.company.email) missing.push('Email entreprise');
        if (!data.client.name) missing.push('Nom du client');
        if (!data.client.address) missing.push('Adresse client');
        if (!data.client.zip) missing.push('Code postal client');
        if (!data.client.city) missing.push('Ville client');
        if (!data.invoice.number) missing.push('N° de facture');
        if (!data.invoice.date) missing.push('Date d\'émission');
        if (!data.invoice.due) missing.push('Date d\'échéance');
        if (data.items.length === 0) missing.push('Au moins une prestation');

        if (missing.length > 0) {
            alert('Champs obligatoires manquants :\n\n• ' + missing.join('\n• '));
            return false;
        }
        return true;
    }

    // --- Generate preview HTML ---
    function generateInvoiceHTML(data) {
        const itemRows = data.items.map(item => `
            <tr>
                <td>${escapeHtml(item.desc)}</td>
                <td class="text-center">${formatNumber(item.qty)}</td>
                <td class="text-center">${escapeHtml(item.unit)}</td>
                <td class="text-right">${formatMoney(item.price)}</td>
                <td class="text-right">${formatMoney(item.total)}</td>
            </tr>
        `).join('');

        const logoHTML = data.logo
            ? `<div class="inv-logo"><img src="${data.logo}" alt="Logo"></div>`
            : '';

        const companyExtra = [];
        if (data.company.siret) companyExtra.push(`SIRET : ${escapeHtml(data.company.siret)}`);
        if (data.company.tva) companyExtra.push(`TVA : ${escapeHtml(data.company.tva)}`);
        if (data.company.phone) companyExtra.push(`Tél : ${escapeHtml(data.company.phone)}`);

        const clientExtra = [];
        if (data.client.siret) clientExtra.push(`SIRET : ${escapeHtml(data.client.siret)}`);
        if (data.client.email) clientExtra.push(`Email : ${escapeHtml(data.client.email)}`);

        const notesHTML = data.notes
            ? `<p><strong>Notes :</strong> ${escapeHtml(data.notes)}</p>` : '';

        const bankHTML = data.bankInfo
            ? `<div class="inv-bank"><strong>Coordonnées bancaires :</strong> ${escapeHtml(data.bankInfo)}</div>` : '';

        return `
            <div class="inv-header">
                ${logoHTML}
                <div class="inv-title">
                    <h2>FACTURE</h2>
                    <p>N° ${escapeHtml(data.invoice.number)}</p>
                </div>
            </div>

            <div class="inv-parties">
                <div class="inv-from">
                    <h3>Émetteur</h3>
                    <p><strong>${escapeHtml(data.company.name)}</strong></p>
                    <p>${escapeHtml(data.company.address)}</p>
                    <p>${escapeHtml(data.company.zip)} ${escapeHtml(data.company.city)}</p>
                    <p>${escapeHtml(data.company.email)}</p>
                    ${companyExtra.map(e => `<p>${e}</p>`).join('')}
                </div>
                <div class="inv-to">
                    <h3>Destinataire</h3>
                    <p><strong>${escapeHtml(data.client.name)}</strong></p>
                    <p>${escapeHtml(data.client.address)}</p>
                    <p>${escapeHtml(data.client.zip)} ${escapeHtml(data.client.city)}</p>
                    ${clientExtra.map(e => `<p>${e}</p>`).join('')}
                </div>
            </div>

            <div class="inv-meta">
                <div>
                    <span>Date d'émission</span>
                    <strong>${formatDateDisplay(data.invoice.date)}</strong>
                </div>
                <div>
                    <span>Date d'échéance</span>
                    <strong>${formatDateDisplay(data.invoice.due)}</strong>
                </div>
                <div>
                    <span>Conditions</span>
                    <strong>${escapeHtml(data.invoice.paymentTerms)}</strong>
                </div>
            </div>

            <table class="inv-table">
                <thead>
                    <tr>
                        <th>Description</th>
                        <th class="text-center">Qté</th>
                        <th class="text-center">Unité</th>
                        <th class="text-right">P.U. HT</th>
                        <th class="text-right">Total HT</th>
                    </tr>
                </thead>
                <tbody>
                    ${itemRows}
                </tbody>
            </table>

            <div class="inv-totals">
                <table>
                    <tr>
                        <td>Total HT</td>
                        <td class="text-right">${formatMoney(data.totalHT)} €</td>
                    </tr>
                    <tr>
                        <td>TVA (${formatNumber(data.invoice.vatRate)} %)</td>
                        <td class="text-right">${formatMoney(data.totalTVA)} €</td>
                    </tr>
                    <tr>
                        <td>Total TTC</td>
                        <td class="text-right">${formatMoney(data.totalTTC)} €</td>
                    </tr>
                </table>
            </div>

            <div class="inv-footer">
                ${notesHTML}
                ${bankHTML}
                <p style="margin-top:10px; font-style:italic;">
                    En cas de retard de paiement, une pénalité de 3 fois le taux d'intérêt légal sera appliquée,
                    ainsi qu'une indemnité forfaitaire de recouvrement de 40 €.
                </p>
            </div>
        `;
    }

    // --- Preview ---
    previewBtn.addEventListener('click', () => {
        const data = collectData();
        if (!validate(data)) return;

        invoicePreview.innerHTML = generateInvoiceHTML(data);
        previewSection.classList.remove('hidden');
        previewSection.scrollIntoView({ behavior: 'smooth' });
    });

    // --- Print / Export to PDF ---
    printBtn.addEventListener('click', () => {
        const data = collectData();
        if (!validate(data)) return;

        invoicePreview.innerHTML = generateInvoiceHTML(data);
        previewSection.classList.remove('hidden');

        // Petit délai pour que le DOM soit mis à jour avant impression
        setTimeout(() => {
            window.print();
        }, 100);
    });

    // --- Reset ---
    resetBtn.addEventListener('click', () => {
        if (confirm('Êtes-vous sûr de vouloir réinitialiser les infos de votre entreprise ?')) {
            localStorage.removeItem('facturingData');
            logoDataUrl = null;
            document.getElementById('companyName').value = '';
            document.getElementById('companySiret').value = '';
            document.getElementById('companyTva').value = '';
            document.getElementById('companyAddress').value = '';
            document.getElementById('companyZip').value = '';
            document.getElementById('companyCity').value = '';
            document.getElementById('companyPhone').value = '';
            document.getElementById('companyEmail').value = '';
            logoPreview.src = '';
            logoPreview.classList.add('hidden');
            logoPlaceholder.classList.remove('hidden');
            removeLogo.classList.add('hidden');
            logoInput.value = '';
            alert('Données réinitialisées.');
        }
    });

    // --- Utility functions ---
    function formatMoney(n) {
        return n.toLocaleString('fr-FR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
    }

    function formatNumber(n) {
        return n.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
    }

    function formatDateInput(date) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    function formatDateDisplay(dateStr) {
        if (!dateStr) return '';
        const [y, m, d] = dateStr.split('-');
        return `${d}/${m}/${y}`;
    }

    function escapeHtml(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
});
