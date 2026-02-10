/**
 * WhatsApp Outreach CRM Logic
 * Author: Antigravity
 */

// --- Translations ---
const translations = {
    en: {
        leads: 'Leads Dashboard',
        settings: 'Settings',
        totalLeads: 'Total Leads',
        contacted: 'Contacted',
        searchPlaceholder: 'Search businesses, categories...',
        filterCategory: 'Category',
        allCategories: 'All Categories',
        filterStatus: 'Status',
        allStatus: 'All Leads',
        notSent: 'Not Messaged Yet',
        sent: 'Already Contacted',
        messageTemplate: 'Message Template',
        templateDefault: 'Standard Greeting',
        templateEnquiry: 'Business Enquiry',
        templatePartnership: 'Partnership Proposal',
        whatsappBtn: 'WhatsApp',
        sentBadge: 'SENT',
        pendingBadge: 'PENDING',
        noLeads: 'No leads found matching your filters.',
        lastContacted: 'Last Contacted',
        configuration: 'Database Configuration',
        sortBy: 'Sort By',
        sortDateNew: 'Newest Contacted',
        sortDateOld: 'Oldest Contacted',
        sortName: 'Business Name (A-Z)',
        sortHasWebsite: 'Has Website (Yes First)',
        sortNoWebsite: 'No Website (No First)',
        visitSite: 'Visit Site',
        filterWebsite: 'Website',
        allWebsites: 'All Leads',
        withWebsite: 'Has Website',
        withoutWebsite: 'No Website',
        markContacted: 'Contacted?'
    },
    te: {
        leads: 'లీడ్స్ డ్యాష్‌బోర్డ్',
        settings: 'సెట్టింగులు',
        totalLeads: 'మొత్తం లీడ్స్',
        contacted: 'సంప్రదించినవి',
        searchPlaceholder: 'వ్యాపారాలు, వర్గాలను వెతకండి...',
        filterCategory: 'వర్గం',
        allCategories: 'అన్ని వర్గాలు',
        filterStatus: 'స్థితి',
        allStatus: 'అన్ని లీడ్స్',
        notSent: 'ఇంకా పంపలేదు',
        sent: 'సంప్రదించినవి',
        messageTemplate: 'సందేశం టెంప్లేట్',
        templateDefault: 'సాధారణ గ్రీటింగ్',
        templateEnquiry: 'వ్యాపార విచారణ',
        templatePartnership: 'భాగస్వామ్య ప్రతిపాదన',
        whatsappBtn: 'వాట్సాప్',
        sentBadge: 'పంపబడింది',
        pendingBadge: 'పెండింగ్',
        noLeads: 'మీ ఫిల్టర్‌లకు సరిపోయే లీడ్స్ లేవు.',
        lastContacted: 'చివరిగా సంప్రదించినది',
        configuration: 'డేటాబేస్ ఆకృతీకరణ',
        sortBy: 'క్రమబద్ధీకరించు',
        sortDateNew: 'ఇటీవల సంప్రదించినవి',
        sortDateOld: 'చాలా కాలం క్రితం సంప్రదించినవి',
        sortName: 'వ్యాపార పేరు (A-Z)',
        sortHasWebsite: 'వెబ్‌సైట్ ఉంది',
        sortNoWebsite: 'వెబ్‌సైట్ లేదు',
        visitSite: 'సైట్‌ను సందర్శించండి',
        filterWebsite: 'వెబ్‌సైట్',
        allWebsites: 'అన్ని లీడ్‌లు',
        withWebsite: 'వెబ్‌సైట్ ఉంది',
        withoutWebsite: 'వెబ్‌సైట్ లేదు',
        markContacted: 'సంప్రదించారా?'
    }
};

// --- State Management ---
let state = {
    leads: [],
    filteredLeads: [],
    activeLang: localStorage.getItem('crm_lang') || 'en',
    userName: localStorage.getItem('crm_user_name') || 'Mani',
    sheetId: localStorage.getItem('crm_sheet_id') || '',
    tabName: localStorage.getItem('crm_tab_name') || 'Sheet1',
    scriptUrl: localStorage.getItem('crm_script_url') || '',
    filters: {
        search: '',
        category: 'all',
        status: 'all',
        website: 'all',
        sort: 'none'
    },
    templates: {
        default: (row) => `Hi ${row.businessName},\nI found your school under ${row.category}.\nCan we connect?\n– ${state.userName}`,
        enquiry: (row) => `Hello ${row.businessName},\nI am interested in your services as a ${row.category}.\nHow can I reach you?\n– ${state.userName}`,
        partnership: (row) => `Hi Team ${row.businessName},\nWe are looking for partners in the ${row.category} sector.\nWould you be open for a quick chat?\n– ${state.userName}`
    },
    activeTemplate: 'default'
};

// --- Core Functions ---

async function fetchLeads() {
    showLoader();

    if (!state.sheetId) {
        document.getElementById('loader').innerHTML = `<p>Please configure your <b>Sheet ID</b> in Settings.</p>`;
        return;
    }

    const url = `https://opensheet.elk.sh/${state.sheetId}/${state.tabName}`;
    console.log("Fetching from:", url);

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error("Google Sheet not found or invalid Tab Name.");

        const data = await response.json();

        if (!Array.isArray(data) || data.length === 0) {
            setLoaderContent(`
                <div class="loader-error">
                    <ion-icon name="alert-circle-outline" style="font-size: 3rem; color: #f59e0b;"></ion-icon>
                    <p><b>No leads found in "${state.tabName}"</b></p>
                    <p>1. Ensure your sheet has headers in Row 1.</p>
                    <p>2. Ensure there is data below the headers.</p>
                </div>
            `);
            state.leads = [];
            updateStats();
            return;
        }

        // Map data safely handle case variations and empty rows
        state.leads = data.map((item, index) => {
            const bizName = item["Business Name"] || item["Business"] || item["Name"] || "";
            const phone = item["Phone Number"] || item["Phone"] || item["Mobile"] || "";
            const cat = item["Category"] || item["Type"] || "General";
            // Check "status" or "MessageSent"
            const statusVal = item["status"] || item["Status"] || item["MessageSent"] || "";
            const isSent = (statusVal.toString().toUpperCase() === "YES" || statusVal.toString().toUpperCase() === "SENT");
            const website = item["Website Link"] || item["Website"] || "";
            const lastContact = item["LastContacted"] || item["Date"] || "";

            return {
                ...item,
                id: index,
                businessName: bizName || "Unknown Business",
                phoneNumber: phone || "",
                category: cat,
                status: isSent ? "sent" : "pending",
                LastContacted: lastContact,
                websiteUrl: website && website !== "Directions" ? website : "",
                hasWebsite: (website && website.trim() !== "" && website !== "Directions")
            };
        }).filter(l => l.businessName !== "Unknown Business" || l.phoneNumber !== "");

        populateCategories();
        applyFilters();
        updateStats();
        hideLoader();
    } catch (error) {
        console.error("Error fetching leads:", error);
        setLoaderContent(`
            <div class="loader-error">
                <ion-icon name="cloud-offline-outline" style="font-size: 3rem; color: #ef4444;"></ion-icon>
                <p><b>Failed to connect</b></p>
                <p>Ensure Sheet is shared as <b>"Anyone with the link can view"</b>.</p>
                <p><small>${error.message}</small></p>
            </div>
        `);
    }
}

function populateCategories() {
    const categories = [...new Set(state.leads.map(l => l.category))];
    const select = document.getElementById('categoryFilter');

    // Clear existing except "All"
    select.innerHTML = `<option value="all" data-tr="allCategories">${translations[state.activeLang].allCategories}</option>`;

    categories.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        select.appendChild(opt);
    });
}

function applyFilters() {
    const { search, category, status, website, sort } = state.filters;

    let filtered = state.leads.filter(lead => {
        const matchesSearch = lead.businessName.toLowerCase().includes(search.toLowerCase()) ||
            lead.category.toLowerCase().includes(search.toLowerCase());
        const matchesCategory = category === 'all' || lead.category === category;
        const matchesStatus = status === 'all' ||
            (status === 'sent' && lead.status === 'sent') ||
            (status === 'not_sent' && lead.status === 'pending');
        const matchesWebsite = website === 'all' ||
            (website === 'yes' && lead.hasWebsite) ||
            (website === 'no' && !lead.hasWebsite);

        return matchesSearch && matchesCategory && matchesStatus && matchesWebsite;
    });

    // Sorting Logic
    if (sort === 'date_new') {
        filtered.sort((a, b) => new Date(b.LastContacted || 0) - new Date(a.LastContacted || 0));
    } else if (sort === 'date_old') {
        filtered.sort((a, b) => new Date(a.LastContacted || 0) - new Date(b.LastContacted || 0));
    } else if (sort === 'name') {
        filtered.sort((a, b) => a.businessName.localeCompare(b.businessName));
    } else if (sort === 'website_yes') {
        filtered.sort((a, b) => (b.hasWebsite === a.hasWebsite) ? 0 : b.hasWebsite ? 1 : -1);
    } else if (sort === 'website_no') {
        filtered.sort((a, b) => (b.hasWebsite === a.hasWebsite) ? 0 : b.hasWebsite ? -1 : 1);
    }

    state.filteredLeads = filtered;
    renderLeads();
}

function renderLeads() {
    const grid = document.getElementById('leadsGrid');
    grid.innerHTML = '';

    if (state.filteredLeads.length === 0) {
        grid.innerHTML = `<div class="loader-container"><p data-tr="noLeads">${translations[state.activeLang].noLeads}</p></div>`;
        return;
    }

    state.filteredLeads.forEach(lead => {
        const card = document.createElement('div');
        card.className = 'lead-card';

        const msg = state.templates[state.activeTemplate](lead);
        const phone = lead.phoneNumber.toString().replace(/\s/g, '');
        const waLink = `https://wa.me/91${phone}?text=${encodeURIComponent(msg)}`;

        card.innerHTML = `
            <div class="lead-header">
                <div class="business-info">
                    <h3>${lead.businessName}</h3>
                    <span class="category-tag">${lead.category}</span>
                </div>
                <div class="header-right">
                    <div class="toggle-status">
                        <span class="toggle-label">${translations[state.activeLang].markContacted}</span>
                        <label class="switch">
                            <input type="checkbox" ${lead.status === 'sent' ? 'checked' : ''} 
                                onchange="toggleStatus(${lead.id}, this.checked)">
                            <span class="slider round"></span>
                        </label>
                    </div>
                </div>
            </div>
            
            <div class="message-preview-container">
                <div class="preview-label">Message Preview:</div>
                <div class="preview-text">${msg.replace(/\n/g, '<br>')}</div>
            </div>

            <div class="lead-details">
                <div class="detail-row">
                    <ion-icon name="call-outline"></ion-icon>
                    <span>${lead.phoneNumber || 'N/A'}</span>
                </div>
                ${lead.status === 'sent' ? `
                <div class="detail-row">
                    <ion-icon name="time-outline"></ion-icon>
                    <span>${lead.LastContacted || 'Recently'}</span>
                </div>` : ''}
            </div>
            <div class="card-actions">
                <button class="btn btn-primary" onclick="handleSend('${waLink}', ${lead.id}, \`${msg.replace(/`/g, '\\`').replace(/\${/g, '\\${')}\`)">
                    <ion-icon name="logo-whatsapp"></ion-icon>
                    <span>${translations[state.activeLang].whatsappBtn}</span>
                </button>
                ${lead.hasWebsite ? `
                <a href="${lead.websiteUrl}" target="_blank" class="btn btn-secondary">
                    <ion-icon name="globe-outline"></ion-icon>
                    <span>${translations[state.activeLang].visitSite}</span>
                </a>` : ''}
            </div>
        `;
        grid.appendChild(card);
    });
}

// --- UI Logic ---

function toggleLanguage(lang) {
    state.activeLang = lang;
    localStorage.setItem('crm_lang', lang);

    document.getElementById('en-btn').classList.toggle('active', lang === 'en');
    document.getElementById('te-btn').classList.toggle('active', lang === 'te');

    document.querySelectorAll('[data-tr]').forEach(el => {
        const key = el.getAttribute('data-tr');
        if (translations[lang][key]) {
            el.textContent = translations[lang][key];
        }
    });

    document.querySelectorAll('[data-tr-placeholder]').forEach(el => {
        const key = el.getAttribute('data-tr-placeholder');
        if (translations[lang][key]) {
            el.placeholder = translations[lang][key];
        }
    });

    applyFilters();
}

async function toggleStatus(rowIndex, isContacted) {
    const lead = state.leads.find(l => l.id === rowIndex);
    if (!lead) return;

    if (!state.scriptUrl) {
        showToast("Error: No Script URL in Settings!", "error");
        return;
    }

    const newStatus = isContacted ? 'sent' : 'pending';

    // Optimistic Update UI
    lead.status = newStatus;
    if (isContacted) {
        lead.LastContacted = new Date().toLocaleString();
    }

    applyFilters();
    updateStats();

    showToast("Syncing Status...", "info");
    const payload = {
        row: rowIndex,
        status: isContacted ? 'YES' : 'NO',
        message: 'Status Toggle'
    };

    console.log("SYNC SENDING...", { url: state.scriptUrl, payload });

    try {
        await fetch(state.scriptUrl, {
            method: "POST",
            mode: 'no-cors', // MUST be 'no-cors' for Google Apps Script
            cache: 'no-cache',
            body: JSON.stringify(payload)
        });

        showToast("Sent! Check Sheet in 2s.", "success");
        console.log("SYNC SENT (Check Sheet for updates)");
    } catch (e) {
        console.error("Sync Error Detailed:", e);
        showToast("Sync Error! Check Console.", "error");
    }
}

async function handleSend(link, rowIndex, message) {
    window.open(link, "_blank");

    if (!state.scriptUrl) return;

    // Optimistic Update
    const lead = state.leads.find(l => l.id === rowIndex);
    if (lead) {
        lead.status = 'sent';
        lead.LastContacted = new Date().toLocaleString();
        applyFilters();
        updateStats();
    }

    showToast("Messaging & Syncing...", "info");
    const payload = {
        row: rowIndex,
        message: message,
        status: 'YES'
    };

    console.log("SYNC SENDING (WhatsApp):", { url: state.scriptUrl, payload });

    try {
        await fetch(state.scriptUrl, {
            method: "POST",
            mode: 'no-cors',
            body: JSON.stringify(payload)
        });
        showToast("Sent & Saved!", "success");
    } catch (e) {
        console.error("Sync Error:", e);
        showToast("Sent! Check Sheet.", "success");
    }
}

function showToast(msg, type = 'info') {
    let toast = document.getElementById('toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toast';
        document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.className = `toast show ${type}`;
    setTimeout(() => {
        toast.className = toast.className.replace('show', '');
    }, 3000);
}

function updateStats() {
    document.getElementById('totalCount').textContent = state.leads.length;
    document.getElementById('contactedCount').textContent = state.leads.filter(l => l.status === 'sent').length;
}

function hideLoader() {
    document.getElementById('loaderOverlay').style.display = 'none';
}

function showLoader() {
    const loader = document.getElementById('loaderOverlay');
    loader.style.display = 'flex';
    loader.innerHTML = `
        <div class="loader-container">
            <div class="loader"></div>
            <p>Gathering your leads...</p>
        </div>
    `;
}

function setLoaderContent(html) {
    const loader = document.getElementById('loaderOverlay');
    loader.style.display = 'flex';
    loader.innerHTML = `<div class="loader-container">${html}</div>`;
}

// --- Navigation & Settings ---

function switchView(view) {
    document.getElementById('leadsNav').classList.toggle('active', view === 'leads');
    document.getElementById('settingsNav').classList.toggle('active', view === 'settings');

    document.getElementById('leadsView').classList.toggle('active', view === 'leads');
    document.getElementById('settingsView').classList.toggle('active', view === 'settings');

    if (view === 'settings') {
        document.getElementById('sheetIdInput').value = state.sheetId;
        document.getElementById('sheetTabInput').value = state.tabName;
        document.getElementById('scriptUrlInput').value = state.scriptUrl;
        document.getElementById('userNameInput').value = state.userName;
    }
}

function saveSettings() {
    state.sheetId = document.getElementById('sheetIdInput').value.trim();
    state.tabName = document.getElementById('sheetTabInput').value.trim() || 'Sheet1';
    state.scriptUrl = document.getElementById('scriptUrlInput').value.trim();
    state.userName = document.getElementById('userNameInput').value.trim();

    localStorage.setItem('crm_sheet_id', state.sheetId);
    localStorage.setItem('crm_tab_name', state.tabName);
    localStorage.setItem('crm_script_url', state.scriptUrl);
    localStorage.setItem('crm_user_name', state.userName);

    alert('Settings Saved! Refreshing data...');

    state.templates = {
        default: (row) => `Hi ${row.businessName},\nI found your school under ${row.category}.\nCan we connect?\n– ${state.userName}`,
        enquiry: (row) => `Hello ${row.businessName},\nI am interested in your services as a ${row.category}.\nHow can I reach you?\n– ${state.userName}`,
        partnership: (row) => `Hi Team ${row.businessName},\nWe are looking for partners in the ${row.category} sector.\nWould you be open for a quick chat?\n– ${state.userName}`
    };

    switchView('leads');
    fetchLeads();
}

// --- Event Listeners ---

document.getElementById('searchInput').addEventListener('input', (e) => {
    state.filters.search = e.target.value;
    applyFilters();
});

document.getElementById('categoryFilter').addEventListener('change', (e) => {
    state.filters.category = e.target.value;
    applyFilters();
});

document.getElementById('statusFilter').addEventListener('change', (e) => {
    state.filters.status = e.target.value;
    applyFilters();
});

document.getElementById('websiteFilter').addEventListener('change', (e) => {
    state.filters.website = e.target.value;
    applyFilters();
});

document.getElementById('sortFilter').addEventListener('change', (e) => {
    state.filters.sort = e.target.value;
    applyFilters();
});

document.getElementById('templateSelector').addEventListener('change', (e) => {
    state.activeTemplate = e.target.value;
    applyFilters();
});

document.getElementById('en-btn').addEventListener('click', () => toggleLanguage('en'));
document.getElementById('te-btn').addEventListener('click', () => toggleLanguage('te'));

// Init
window.addEventListener('DOMContentLoaded', () => {
    toggleLanguage(state.activeLang);
    fetchLeads();
});
