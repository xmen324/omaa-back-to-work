/**
 * Back to Previous Work
 * Career App JavaScript - Filter Logic & Content Display
 */

// Career Data (will be loaded from JSON)
let careerData = null;

// State
let currentIndustry = null;
let currentDomain = null;
let currentRole = null;
let isSubscribed = false;

// DOM Elements
const industrySelect = document.getElementById('industrySelect');
const domainSelect = document.getElementById('domainSelect');
const roleSelect = document.getElementById('roleSelect');
const domainGroup = document.getElementById('domainGroup');
const roleGroup = document.getElementById('roleGroup');
const showGuideBtn = document.getElementById('showGuideBtn');
const contentSection = document.getElementById('contentSection');
const recommendedSection = document.getElementById('recommendedSection');
const enrollModal = document.getElementById('enrollModal');

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    await loadCareerData();
    setupEventListeners();
    checkSubscription();
});

// Load career data from JSON
async function loadCareerData() {
    try {
        const response = await fetch('data/career-data.json');
        careerData = await response.json();
        populateIndustries();
    } catch (error) {
        console.error('Failed to load career data:', error);
        // Use fallback data if JSON fails to load
        careerData = getFallbackData();
        populateIndustries();
    }
}

// Populate industry dropdown
function populateIndustries() {
    if (!careerData || !careerData.industries) return;

    industrySelect.innerHTML = '<option value="">Select an industry...</option>';

    Object.entries(careerData.industries).forEach(([key, industry]) => {
        const option = document.createElement('option');
        option.value = key;
        option.textContent = industry.name;
        industrySelect.appendChild(option);
    });
}

// Populate domain dropdown (for Technology industry)
function populateDomains(industryKey) {
    const industry = careerData.industries[industryKey];
    if (!industry || !industry.domains) return;

    domainSelect.innerHTML = '<option value="">Select a domain...</option>';

    Object.entries(industry.domains).forEach(([key, domain]) => {
        const option = document.createElement('option');
        option.value = key;
        option.textContent = domain.name;
        domainSelect.appendChild(option);
    });
}

// Populate role dropdown
function populateRoles(industryKey, domainKey = null) {
    const industry = careerData.industries[industryKey];
    if (!industry) return;

    roleSelect.innerHTML = '<option value="">Select a role...</option>';

    let roles = {};

    if (domainKey && industry.domains && industry.domains[domainKey]) {
        // Get roles from specific domain
        roles = industry.domains[domainKey].roles || {};
    } else if (industry.roles) {
        // Get roles directly from industry (for non-tech industries)
        roles = industry.roles;
    }

    Object.entries(roles).forEach(([key, role]) => {
        const option = document.createElement('option');
        option.value = key;
        option.textContent = role.name;
        roleSelect.appendChild(option);
    });
}

// Setup event listeners
function setupEventListeners() {
    // Industry change
    industrySelect.addEventListener('change', (e) => {
        currentIndustry = e.target.value;
        currentDomain = null;
        currentRole = null;

        if (currentIndustry === 'technology') {
            // Show domain dropdown for technology
            populateDomains(currentIndustry);
            domainGroup.style.display = 'block';
            roleGroup.style.display = 'none';
            domainSelect.value = '';
            roleSelect.value = '';
        } else if (currentIndustry) {
            // Show roles directly for other industries
            domainGroup.style.display = 'none';
            roleGroup.style.display = 'block';
            populateRoles(currentIndustry);
            roleSelect.value = '';
        } else {
            domainGroup.style.display = 'none';
            roleGroup.style.display = 'none';
        }

        updateShowGuideButton();
        hideContent();
    });

    // Domain change
    domainSelect.addEventListener('change', (e) => {
        currentDomain = e.target.value;
        currentRole = null;

        if (currentDomain) {
            roleGroup.style.display = 'block';
            populateRoles(currentIndustry, currentDomain);
            roleSelect.value = '';
        } else {
            roleGroup.style.display = 'none';
        }

        updateShowGuideButton();
        hideContent();
    });

    // Role change
    roleSelect.addEventListener('change', (e) => {
        currentRole = e.target.value;
        updateShowGuideButton();
    });

    // Show Guide button
    showGuideBtn.addEventListener('click', () => {
        if (isSubscribed) {
            showContent();
        } else {
            showEnrollModal();
        }
    });

    // Background buttons (quick path)
    document.querySelectorAll('.background-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const background = btn.dataset.background;
            showRecommendedRoles(background);
        });
    });

    // Tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.dataset.tab;
            switchTab(tab);
        });
    });

    // Modal close
    if (document.getElementById('modalClose')) {
        document.getElementById('modalClose').addEventListener('click', hideEnrollModal);
    }
    if (document.querySelector('.modal-overlay')) {
        document.querySelector('.modal-overlay').addEventListener('click', hideEnrollModal);
    }

    // Enroll button
    if (document.getElementById('enrollBtn')) {
        document.getElementById('enrollBtn').addEventListener('click', handleEnroll);
    }
}

// Update Show Guide button state
function updateShowGuideButton() {
    const hasRole = currentRole && currentRole !== '';
    showGuideBtn.disabled = !hasRole;
}

// Show content section
function showContent() {
    if (!currentRole) return;

    contentSection.style.display = 'block';
    recommendedSection.style.display = 'none';

    // Update header
    const role = getRoleData();
    if (role) {
        document.getElementById('roleTitle').textContent = role.name;

        let subtitle = careerData.industries[currentIndustry].name;
        if (currentDomain) {
            subtitle += ' - ' + careerData.industries[currentIndustry].domains[currentDomain].name;
        }
        document.getElementById('roleSubtitle').textContent = subtitle;
    }

    // Load first tab content
    switchTab('overview');

    // Scroll to content
    contentSection.scrollIntoView({ behavior: 'smooth' });
}

// Hide content section
function hideContent() {
    contentSection.style.display = 'none';
}

// Get current role data
function getRoleData() {
    if (!currentIndustry || !currentRole) return null;

    const industry = careerData.industries[currentIndustry];

    if (currentDomain && industry.domains) {
        return industry.domains[currentDomain].roles[currentRole];
    } else if (industry.roles) {
        return industry.roles[currentRole];
    }

    return null;
}

// Switch tab
function switchTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    // Update tab panes
    document.querySelectorAll('.tab-pane').forEach(pane => {
        pane.classList.remove('active');
    });

    const activePane = document.getElementById(`${tabName}-pane`);
    if (activePane) {
        activePane.classList.add('active');
        loadTabContent(tabName, activePane);
    }
}

// Load tab content
function loadTabContent(tabName, pane) {
    const role = getRoleData();
    if (!role || !role.sections) {
        pane.innerHTML = '<p>Content coming soon...</p>';
        return;
    }

    const sectionMap = {
        'overview': 'overview',
        'skills': 'skillsRefresh',
        'flexible': 'flexibleOptions',
        'resume': 'resumeGap',
        'networking': 'networking',
        'interview': 'interview',
        'phd': 'phdGuidance',
        'companies': 'momFriendlyCompanies'
    };

    const sectionKey = sectionMap[tabName];
    const content = role.sections[sectionKey];

    if (content) {
        pane.innerHTML = formatContent(content);
    } else {
        pane.innerHTML = '<p>Content for this section is coming soon...</p>';
    }
}

// Format content (convert markdown-like syntax to HTML)
function formatContent(content) {
    if (typeof content === 'object') {
        return formatObjectContent(content);
    }

    // Simple markdown-like formatting
    let html = content
        .replace(/^### (.+)$/gm, '<h3>$1</h3>')
        .replace(/^## (.+)$/gm, '<h2>$1</h2>')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/^- (.+)$/gm, '<li>$1</li>')
        .replace(/\n\n/g, '</p><p>')
        .replace(/<li>/g, '</p><ul><li>')
        .replace(/<\/li>(?!\n-)/g, '</li></ul><p>');

    return `<div class="content-text"><p>${html}</p></div>`;
}

// Format object content
function formatObjectContent(obj) {
    let html = '<div class="content-text">';

    if (obj.intro) {
        html += `<p class="content-intro">${obj.intro}</p>`;
    }

    if (obj.sections) {
        obj.sections.forEach(section => {
            html += `<div class="content-section">`;
            if (section.title) {
                html += `<h3>${section.title}</h3>`;
            }
            if (section.content) {
                html += `<p>${section.content}</p>`;
            }
            if (section.items) {
                html += '<ul>';
                section.items.forEach(item => {
                    if (typeof item === 'object') {
                        html += `<li><strong>${item.name}:</strong> ${item.description}</li>`;
                    } else {
                        html += `<li>${item}</li>`;
                    }
                });
                html += '</ul>';
            }
            html += '</div>';
        });
    }

    if (obj.items) {
        html += '<ul>';
        obj.items.forEach(item => {
            if (typeof item === 'object') {
                html += `<li><strong>${item.name}:</strong> ${item.description}</li>`;
            } else {
                html += `<li>${item}</li>`;
            }
        });
        html += '</ul>';
    }

    html += '</div>';
    return html;
}

// Show recommended roles based on background
function showRecommendedRoles(background) {
    if (!careerData || !careerData.backgroundRecommendations) return;

    const recommendations = careerData.backgroundRecommendations[background];
    if (!recommendations) return;

    // Update UI
    document.querySelectorAll('.background-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.background === background);
    });

    // Show section
    recommendedSection.style.display = 'block';
    contentSection.style.display = 'none';

    // Update label
    const labels = {
        'coding': 'coding background',
        'design': 'design background',
        'data': 'data background',
        'writing': 'writing background'
    };
    document.getElementById('backgroundLabel').textContent = `Based on your ${labels[background]}`;

    // Populate roles
    const rolesContainer = document.getElementById('recommendedRoles');
    rolesContainer.innerHTML = '';

    recommendations.forEach((rec, index) => {
        const card = document.createElement('div');
        card.className = 'recommended-card';
        card.innerHTML = `
            <div class="rec-number">${index + 1}</div>
            <div class="rec-content">
                <h3>${rec.role}</h3>
                <p class="rec-domain">${rec.domain}</p>
                <p class="rec-desc">${rec.description}</p>
                ${rec.starterProject ? `
                <div class="rec-project">
                    <span class="project-label">Starter Project:</span>
                    <span class="project-name">${rec.starterProject}</span>
                </div>
                ` : ''}
            </div>
            <button class="rec-select-btn" data-industry="technology" data-domain="${rec.domainKey}" data-role="${rec.roleKey}">
                View Guide →
            </button>
        `;
        rolesContainer.appendChild(card);
    });

    // Add click handlers for recommended role cards
    document.querySelectorAll('.rec-select-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            selectRecommendedRole(btn.dataset.industry, btn.dataset.domain, btn.dataset.role);
        });
    });

    // Scroll to section
    recommendedSection.scrollIntoView({ behavior: 'smooth' });
}

// Select a recommended role
function selectRecommendedRole(industry, domain, role) {
    // Set dropdowns
    industrySelect.value = industry;
    currentIndustry = industry;

    if (domain) {
        populateDomains(industry);
        domainGroup.style.display = 'block';
        domainSelect.value = domain;
        currentDomain = domain;

        populateRoles(industry, domain);
        roleGroup.style.display = 'block';
        roleSelect.value = role;
        currentRole = role;
    }

    updateShowGuideButton();

    // Show guide
    if (isSubscribed) {
        showContent();
    } else {
        showEnrollModal();
    }
}

// Check subscription status
async function checkSubscription() {
    const urlParams = new URLSearchParams(window.location.search);
    const sessionId = urlParams.get('session_id');
    const status = urlParams.get('status');

    if (sessionId && status === 'success') {
        try {
            const response = await fetch(`/api/verify-session?session_id=${sessionId}`);
            const data = await response.json();

            if (data.valid && data.canAccess) {
                isSubscribed = true;
                localStorage.setItem('btw_subscribed', 'true');
                localStorage.setItem('btw_session_id', sessionId);

                // Clean up URL
                window.history.replaceState({}, document.title, window.location.pathname);
            }
        } catch (error) {
            console.error('Failed to verify session:', error);
        }
    } else {
        // Check local storage
        isSubscribed = localStorage.getItem('btw_subscribed') === 'true';
    }
}

// Show enrollment modal
function showEnrollModal() {
    enrollModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

// Hide enrollment modal
function hideEnrollModal() {
    enrollModal.classList.remove('active');
    document.body.style.overflow = '';
}

// Handle enrollment
async function handleEnroll() {
    const plan = document.querySelector('input[name="plan"]:checked').value;
    const btn = document.getElementById('enrollBtn');

    btn.innerHTML = 'Loading...';
    btn.disabled = true;

    try {
        const response = await fetch('/api/create-checkout-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ plan })
        });

        const data = await response.json();

        if (data.url) {
            window.location.href = data.url;
        } else {
            throw new Error(data.error || 'Failed to create checkout session');
        }
    } catch (error) {
        console.error('Checkout error:', error);
        alert('Unable to start checkout. Please try again.');
        btn.innerHTML = 'Start Free Trial';
        btn.disabled = false;
    }
}

// Fallback data if JSON fails to load
function getFallbackData() {
    return {
        industries: {
            technology: {
                name: "Technology",
                domains: {
                    product: {
                        name: "Product",
                        roles: {
                            product_manager: { name: "Product Manager", sections: {} },
                            product_owner: { name: "Product Owner", sections: {} },
                            program_manager: { name: "Program Manager", sections: {} }
                        }
                    },
                    software_engineering: {
                        name: "Software Engineering",
                        roles: {
                            frontend_developer: { name: "Frontend Developer", sections: {} },
                            backend_developer: { name: "Backend Developer", sections: {} },
                            fullstack_developer: { name: "Full Stack Developer", sections: {} }
                        }
                    }
                }
            },
            healthcare: {
                name: "Healthcare",
                roles: {
                    health_data_analyst: { name: "Health Data Analyst", sections: {} },
                    software_developer: { name: "Software Developer", sections: {} }
                }
            },
            finance: {
                name: "Finance",
                roles: {
                    data_analyst: { name: "Data Analyst", sections: {} },
                    backend_developer: { name: "Backend Developer", sections: {} }
                }
            }
        },
        backgroundRecommendations: {
            coding: [
                { role: "Backend Developer", domain: "Software Engineering", domainKey: "software_engineering", roleKey: "backend_developer", description: "Build server-side logic and APIs", starterProject: "Build a REST API" }
            ],
            design: [
                { role: "UX Designer", domain: "Design", domainKey: "design", roleKey: "ux_designer", description: "Design user experiences", starterProject: "Redesign a mobile app" }
            ],
            data: [
                { role: "Data Analyst", domain: "Data", domainKey: "data", roleKey: "data_analyst", description: "Analyze data for insights", starterProject: "Build a dashboard" }
            ],
            writing: [
                { role: "Technical Writer", domain: "Documentation", domainKey: "documentation", roleKey: "technical_writer", description: "Write technical documentation", starterProject: "Document an API" }
            ]
        }
    };
}

console.log('Career App initialized!');
