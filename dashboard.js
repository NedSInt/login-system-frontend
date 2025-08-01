// Configurações do OAuth
const OAUTH_CONFIG = {
    baseUrl: 'http://localhost:3000', // Ajuste para a URL do seu backend
    clientId: null,
    clientSecret: null
};

// Estado da aplicação
let currentUser = null;
let accessToken = null;

// Elementos do DOM
const elements = {
    logoutBtn: document.getElementById('logoutBtn'),
    toast: document.getElementById('toast')
};

// Inicialização
document.addEventListener('DOMContentLoaded', function() {
    initializeDashboard();
    setupEventListeners();
});

// Inicializar dashboard
function initializeDashboard() {
    try {
        // Carregar dados salvos
        const savedToken = localStorage.getItem('accessToken') || sessionStorage.getItem('accessToken');
        const savedUserData = localStorage.getItem('userData') || sessionStorage.getItem('userData');
        
        if (savedToken && savedUserData) {
            accessToken = savedToken;
            currentUser = JSON.parse(savedUserData);
            updateDashboard();
        } else {
            // Se não há dados, redirecionar para login
            window.location.href = '/';
        }
        
        // Carregar configurações OAuth
        const savedConfig = localStorage.getItem('oauthConfig');
        if (savedConfig) {
            const config = JSON.parse(savedConfig);
            OAUTH_CONFIG.clientId = config.clientId;
            OAUTH_CONFIG.clientSecret = config.clientSecret;
        }
        
    } catch (error) {
        console.error('Erro na inicialização do dashboard:', error);
        showToast('Erro ao carregar dashboard', 'error');
        window.location.href = '/';
    }
}

// Configurar event listeners
function setupEventListeners() {
    elements.logoutBtn.addEventListener('click', handleLogout);
}

// Atualizar dashboard
function updateDashboard() {
    if (currentUser) {
        // Informações do usuário
        document.getElementById('userName').textContent = currentUser.username || 'Usuário';
        document.getElementById('userUsername').textContent = `ID: ${currentUser.id || 'N/A'}`;
        
        // Token de acesso
        const tokenDisplay = accessToken ? 
            accessToken.substring(0, 20) + '...' + accessToken.substring(accessToken.length - 10) : 
            'Token não disponível';
        document.getElementById('accessTokenDisplay').textContent = tokenDisplay;
        
        // Status da sessão
        document.getElementById('sessionStatus').innerHTML = `
            <i class="fas fa-check-circle"></i>
            Sessão ativa
        `;
        
        // Informações OAuth
        document.getElementById('clientId').textContent = OAUTH_CONFIG.clientId || 'N/A';
        document.getElementById('scopes').textContent = 'read, write';
        document.getElementById('tokenExpiry').textContent = '1 hora';
    }
}

// Logout
function handleLogout() {
    // Revogar token no servidor (opcional)
    revokeToken();
    
    // Limpar dados locais
    accessToken = null;
    currentUser = null;
    
    localStorage.removeItem('accessToken');
    localStorage.removeItem('userData');
    sessionStorage.removeItem('accessToken');
    sessionStorage.removeItem('userData');
    
    showToast('Logout realizado com sucesso', 'success');
    
    // Redirecionar para login
    setTimeout(() => {
        window.location.href = '/';
    }, 1000);
}

// Revogar token (opcional)
async function revokeToken() {
    try {
        await fetch(`${OAUTH_CONFIG.baseUrl}/oauth/revoke`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: new URLSearchParams({
                token: accessToken,
                client_id: OAUTH_CONFIG.clientId,
                client_secret: OAUTH_CONFIG.clientSecret
            })
        });
    } catch (error) {
        console.error('Erro ao revogar token:', error);
        // Não é crítico se falhar
    }
}

// Validar token periodicamente
function startTokenValidation() {
    setInterval(async () => {
        try {
            const response = await fetch(`${OAUTH_CONFIG.baseUrl}/oauth/introspect`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: new URLSearchParams({
                    token: accessToken,
                    client_id: OAUTH_CONFIG.clientId,
                    client_secret: OAUTH_CONFIG.clientSecret
                })
            });
            
            if (!response.ok) {
                // Token inválido, fazer logout
                handleLogout();
            }
        } catch (error) {
            console.error('Erro ao validar token:', error);
        }
    }, 60000); // Validar a cada minuto
}

// Mostrar toast
function showToast(message, type = 'info') {
    const toast = elements.toast;
    const toastMessage = toast.querySelector('.toast-message');
    
    toast.className = `toast ${type}`;
    toastMessage.textContent = message;
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 5000);
}

// Iniciar validação de token
startTokenValidation(); 