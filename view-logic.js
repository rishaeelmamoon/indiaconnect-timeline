class HeritageRenderer {
    constructor(templatePath) {
        this.templatePath = templatePath;
        this.cachedTemplate = null;
        this.originalData = []; // Stores data for search functionality
    }

    async init(containerId) {
        await this.fetchTemplate();
        this.container = document.getElementById(containerId);
    }

    async fetchTemplate() {
        try {
            const response = await fetch(this.templatePath);
            if (!response.ok) throw new Error("Template not found");
            this.cachedTemplate = await response.text();
        } catch (err) {
            console.error(err);
        }
    }

    //  Client-Side Validation 
    validateData(data) {
        if (!data || !data.historical_events || !Array.isArray(data.historical_events)) {
            console.error("Validation Failed: Missing 'historical_events' array");
            return false;
        }
        return true;
    }

    render(dataset) {
        if (!this.cachedTemplate) return;

        // Clone template
        let finalHtml = this.cachedTemplate;
        
        // Handle the loop {{#each historical_events}}
        const loopPattern = /{{#each (\w+)}}([\s\S]*?){{\/each}}/g;
        
        finalHtml = finalHtml.replace(loopPattern, (match, arrayKey, templateBlock) => {
            
            const dataArray = Array.isArray(dataset) ? dataset : dataset[arrayKey];
            
            if (!dataArray || dataArray.length === 0) {
                return '<div style="text-align:center; padding:20px;">No events found matching your search.</div>';
            }

            return dataArray.map(item => {
                let itemHtml = templateBlock;
                // Replace variables {{key}}
                for (const key in item) {
                    const regex = new RegExp(`{{${key}}}`, 'g');
                    itemHtml = itemHtml.replace(regex, item[key]);
                }
                return itemHtml;
            }).join('');
        });

        this.container.innerHTML = finalHtml;
    }

    filterAndSort(searchTerm, sortOrder) {
        if (!this.originalData) return;

        let filtered = this.originalData.filter(item => {
            const term = searchTerm.toLowerCase();
            return item.title.toLowerCase().includes(term) || 
                   item.year.includes(term) ||
                   item.detail1.toLowerCase().includes(term);
        });

        filtered.sort((a, b) => {
            return sortOrder === 'asc' 
                ? parseInt(a.year) - parseInt(b.year) 
                : parseInt(b.year) - parseInt(a.year);
        });

        this.render(filtered);
    }
}

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    const containerId = 'main-content-area';
    
    // Only run on pages that have the content area
    if (!document.getElementById(containerId)) return;

    const app = new HeritageRenderer('list-template.html');

    // UI References
    const searchInput = document.getElementById('search-box');
    const sortSelect = document.getElementById('sort-select');
    const themeBtn = document.getElementById('theme-toggle');

    app.init(containerId).then(() => {
        fetch('/api/get-history')
            .then(res => res.json())
            .then(data => {
                // 1. Validate Data before processing
                if (!app.validateData(data)) {
                    document.getElementById(containerId).innerHTML = '<p class="error">Data Validation Failed.</p>';
                    return;
                }

                // 2. Store Original Data
                app.originalData = data.historical_events;
                
                // 3. Initial Render
                app.render(data);

                // 4. Attach Search Listeners
                if(searchInput) {
                    searchInput.addEventListener('input', (e) => {
                        app.filterAndSort(e.target.value, sortSelect ? sortSelect.value : 'asc');
                    });
                }

                if(sortSelect) {
                    sortSelect.addEventListener('change', (e) => {
                        app.filterAndSort(searchInput ? searchInput.value : '', e.target.value);
                    });
                }
            })
            .catch(err => {
                const el = document.getElementById(containerId);
                if(el) el.innerHTML = '<p class="error">Failed to load history data.</p>';
            });
    });

    // Dark Mode Logic (Global)
    if(themeBtn) {
        themeBtn.addEventListener('click', () => {
            document.body.classList.toggle('dark-mode');
            themeBtn.innerText = document.body.classList.contains('dark-mode') ? '☀️' : '🌙';
        });
    }
});