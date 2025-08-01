// Configurações do OAuth 2.0
const OAUTH_CONFIG = {
    baseUrl: 'http://localhost:3000', // Ajuste para a URL do seu backend
    clientId: null,
    clientSecret: null,
    redirectUri: window.location.origin + '/callback.html',
    scopes: ['read', 'write']
};

// Estado da aplicação
let currentUser = null;
let accessToken = null;
let refreshToken = null;

// Elementos do DOM
const elements = {
    loginForm: document.getElementById('loginForm'),
    registerForm: document.getElementById('registerForm'),
    loginFormElement: document.getElementById('loginFormElement'),
    registerFormElement: document.getElementById('registerFormElement'),
    oauthLoginBtn: document.getElementById('oauthLoginBtn'),
    oauthRegisterBtn: document.getElementById('oauthRegisterBtn'),
    showRegister: document.getElementById('showRegister'),
    showLogin: document.getElementById('showLogin'),
    toast: document.getElementById('toast')
};

// Inicialização
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    checkAuthStatus();
});

// Inicializar aplicação
async function initializeApp() {
    try {
        // Verificar se já existe um token salvo
        const savedToken = localStorage.getItem('accessToken');
        if (savedToken) {
            accessToken = savedToken;
            await validateToken();
        }
        
        // Registrar cliente OAuth se necessário
        await registerOAuthClient();
        
    } catch (error) {
        console.error('Erro na inicialização:', error);
        showToast('Erro ao inicializar aplicação', 'error');
    }
}

// Configurar event listeners
function setupEventListeners() {
    // Alternar entre formulários
    elements.showRegister.addEventListener('click', (e) => {
        e.preventDefault();
        showForm('register');
    });
    
    elements.showLogin.addEventListener('click', (e) => {
        e.preventDefault();
        showForm('login');
    });
    
    // Submissão dos formulários
    elements.loginFormElement.addEventListener('submit', handleLogin);
    elements.registerFormElement.addEventListener('submit', handleRegister);
    
    // Botões OAuth
    elements.oauthLoginBtn.addEventListener('click', () => initiateOAuthFlow('login'));
    elements.oauthRegisterBtn.addEventListener('click', () => initiateOAuthFlow('register'));
}

// Registrar cliente OAuth
async function registerOAuthClient() {
    try {
        const response = await fetch(`${OAUTH_CONFIG.baseUrl}/oauth/clients`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name: 'SecureAuth Frontend',
                redirectUris: [OAUTH_CONFIG.redirectUri],
                scopes: OAUTH_CONFIG.scopes
            })
        });
        
        if (response.ok) {
            const clientData = await response.json();
            OAUTH_CONFIG.clientId = clientData.client.clientId;
            OAUTH_CONFIG.clientSecret = clientData.client.clientSecret;
            
            // Salvar configurações
            localStorage.setItem('oauthConfig', JSON.stringify({
                clientId: OAUTH_CONFIG.clientId,
                clientSecret: OAUTH_CONFIG.clientSecret
            }));
            
            console.log('Cliente OAuth registrado com sucesso');
        } else {
            throw new Error('Falha ao registrar cliente OAuth');
        }
    } catch (error) {
        console.error('Erro ao registrar cliente OAuth:', error);
        // Tentar carregar configurações salvas
        const savedConfig = localStorage.getItem('oauthConfig');
        if (savedConfig) {
            const config = JSON.parse(savedConfig);
            OAUTH_CONFIG.clientId = config.clientId;
            OAUTH_CONFIG.clientSecret = config.clientSecret;
        }
    }
}

// Iniciar fluxo OAuth
async function initiateOAuthFlow(mode) {
    if (!OAUTH_CONFIG.clientId) {
        showToast('Cliente OAuth não configurado', 'error');
        return;
    }
    
    // IMPORTANTE: Para que o OAuth funcione com seu backend,
    // o endpoint /oauth/authorize deve:
    // 1. Verificar se o usuário está logado
    // 2. Se não estiver, mostrar a página de login
    // 3. Após login, continuar com o fluxo OAuth
    // 4. Gerar o código de autorização e redirecionar
    
    const state = generateRandomState();
    const authUrl = `${OAUTH_CONFIG.baseUrl}/oauth/authorize?` + new URLSearchParams({
        response_type: 'code',
        client_id: OAUTH_CONFIG.clientId,
        redirect_uri: OAUTH_CONFIG.redirectUri,
        scope: OAUTH_CONFIG.scopes.join(' '),
        state: state
    });
    
    // Salvar state para verificação
    sessionStorage.setItem('oauth_state', state);
    sessionStorage.setItem('oauth_mode', mode);
    
    // Redirecionar para autorização
    // Seu backend deve gerenciar a autenticação automaticamente
    window.location.href = authUrl;
}

// Gerar state aleatório
function generateRandomState() {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

// Processar callback OAuth
async function handleOAuthCallback() {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    const state = urlParams.get('state');
    const error = urlParams.get('error');
    
    if (error) {
        showToast(`Erro OAuth: ${error}`, 'error');
        return;
    }
    
    if (!code || !state) {
        showToast('Parâmetros OAuth inválidos', 'error');
        return;
    }
    
    // Verificar state
    const savedState = sessionStorage.getItem('oauth_state');
    if (state !== savedState) {
        showToast('State inválido', 'error');
        return;
    }
    
    try {
        // Trocar código por token
        const tokenResponse = await fetch(`${OAUTH_CONFIG.baseUrl}/oauth/token`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: new URLSearchParams({
                grant_type: 'authorization_code',
                code: code,
                client_id: OAUTH_CONFIG.clientId,
                client_secret: OAUTH_CONFIG.clientSecret,
                redirect_uri: OAUTH_CONFIG.redirectUri
            })
        });
        
        if (tokenResponse.ok) {
            const tokens = await tokenResponse.json();
            accessToken = tokens.access_token;
            refreshToken = tokens.refresh_token;
            
            // Salvar tokens
            localStorage.setItem('accessToken', accessToken);
            localStorage.setItem('refreshToken', refreshToken);
            
            // Obter informações do usuário
            await fetchUserInfo();
            
            showToast('Login OAuth realizado com sucesso!', 'success');
            
            // Redirecionar para dashboard
            setTimeout(() => {
                window.location.href = '/dashboard.html';
            }, 1000);
            
            // Limpar parâmetros da URL
            window.history.replaceState({}, document.title, window.location.pathname);
        } else {
            throw new Error('Falha ao obter tokens');
        }
    } catch (error) {
        console.error('Erro no callback OAuth:', error);
        showToast('Erro ao processar autorização', 'error');
    }
}

// Obter informações do usuário via OAuth
async function fetchUserInfo() {
    try {
        const response = await fetch(`${OAUTH_CONFIG.baseUrl}/oauth/userinfo`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`
            }
        });
        
        if (response.ok) {
            currentUser = await response.json();
            localStorage.setItem('userData', JSON.stringify(currentUser));
        } else {
            throw new Error('Falha ao obter informações do usuário');
        }
    } catch (error) {
        console.error('Erro ao obter informações do usuário:', error);
        showToast('Erro ao carregar informações do usuário', 'error');
    }
}

// Login tradicional
async function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    const rememberMe = document.getElementById('rememberMe').checked;
    
    setButtonLoading(elements.loginFormElement.querySelector('.btn-primary'), true);
    
    try {
        const response = await fetch(`${OAUTH_CONFIG.baseUrl}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                username: username,
                password: password
            })
        });
        
        if (response.ok) {
            const data = await response.json();
            accessToken = data.token;
            currentUser = data.user;
            
            if (rememberMe) {
                localStorage.setItem('accessToken', accessToken);
                localStorage.setItem('userData', JSON.stringify(currentUser));
            } else {
                sessionStorage.setItem('accessToken', accessToken);
                sessionStorage.setItem('userData', JSON.stringify(currentUser));
            }
            
            showToast(data.message || 'Login realizado com sucesso!', 'success');
            
            // Redirecionar para dashboard
            setTimeout(() => {
                window.location.href = '/dashboard.html';
            }, 1000);
        } else {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Credenciais inválidas');
        }
    } catch (error) {
        console.error('Erro no login:', error);
        showToast(error.message || 'Erro ao fazer login', 'error');
    } finally {
        setButtonLoading(elements.loginFormElement.querySelector('.btn-primary'), false);
    }
}

// Registro tradicional
async function handleRegister(e) {
    e.preventDefault();
    
    const name = document.getElementById('registerName').value;
    const username = document.getElementById('registerUsername').value;
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerConfirmPassword').value;
    const acceptTerms = document.getElementById('acceptTerms').checked;
    
    if (password !== confirmPassword) {
        showToast('As senhas não coincidem', 'error');
        return;
    }
    
    if (!acceptTerms) {
        showToast('Você deve aceitar os termos de uso', 'error');
        return;
    }
    
    setButtonLoading(elements.registerFormElement.querySelector('.btn-primary'), true);
    
    try {
        const response = await fetch(`${OAUTH_CONFIG.baseUrl}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name: name,
                username: username,
                password: password
            })
        });
        
        if (response.ok) {
            const data = await response.json();
            accessToken = data.token;
            currentUser = data.user;
            
            localStorage.setItem('accessToken', accessToken);
            localStorage.setItem('userData', JSON.stringify(currentUser));
            
            showToast(data.message || 'Conta criada com sucesso!', 'success');
            
            // Redirecionar para dashboard
            setTimeout(() => {
                window.location.href = '/dashboard.html';
            }, 1000);
        } else {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Erro ao criar conta');
        }
    } catch (error) {
        console.error('Erro no registro:', error);
        showToast(error.message || 'Erro ao criar conta', 'error');
    } finally {
        setButtonLoading(elements.registerFormElement.querySelector('.btn-primary'), false);
    }
}

// Validar token
async function validateToken() {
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
        
        if (response.ok) {
            const introspection = await response.json();
            if (introspection.active) {
                // Carregar dados do usuário salvos
                const savedUserData = localStorage.getItem('userData') || sessionStorage.getItem('userData');
                if (savedUserData) {
                    currentUser = JSON.parse(savedUserData);
                }
                return true;
            } else {
                handleLogout();
                return false;
            }
        } else {
            handleLogout();
            return false;
        }
    } catch (error) {
        console.error('Erro ao validar token:', error);
        handleLogout();
        return false;
    }
}

// Verificar status de autenticação
async function checkAuthStatus() {
    const savedToken = localStorage.getItem('accessToken') || sessionStorage.getItem('accessToken');
    
    if (savedToken) {
        accessToken = savedToken;
        
        const isValid = await validateToken();
        if (isValid) {
            // Redirecionar para dashboard se já está logado
            window.location.href = '/dashboard.html';
        }
    }
}

// Logout
function handleLogout() {
    accessToken = null;
    currentUser = null;
    
    localStorage.removeItem('accessToken');
    localStorage.removeItem('userData');
    sessionStorage.removeItem('accessToken');
    sessionStorage.removeItem('userData');
    
    showToast('Logout realizado com sucesso', 'success');
    showLoginForm();
}

// Mostrar formulário de login
function showLoginForm() {
    elements.loginForm.classList.remove('hidden');
    elements.registerForm.classList.add('hidden');
}

// Mostrar formulário de registro
function showForm(formType) {
    if (formType === 'register') {
        elements.loginForm.classList.add('hidden');
        elements.registerForm.classList.remove('hidden');
    } else {
        elements.loginForm.classList.remove('hidden');
        elements.registerForm.classList.add('hidden');
    }
}

// Configurar loading do botão
function setButtonLoading(button, loading) {
    const btnText = button.querySelector('.btn-text');
    const btnLoader = button.querySelector('.btn-loader');
    
    if (loading) {
        btnText.style.display = 'none';
        btnLoader.style.display = 'block';
        button.disabled = true;
    } else {
        btnText.style.display = 'block';
        btnLoader.style.display = 'none';
        button.disabled = false;
    }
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

// Verificar se estamos na página de callback
if (window.location.search.includes('code=')) {
    handleOAuthCallback();
} 