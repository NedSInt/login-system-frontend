# Sistema de Login OAuth 2.0

Um sistema de autenticação moderno e responsivo com integração OAuth 2.0 e JWT, construído com HTML, CSS e JavaScript puro.

## 🚀 Funcionalidades

- **Login tradicional** com username e senha
- **Cadastro de usuários** com validação
- **Integração OAuth 2.0** com fluxo Authorization Code
- **Autenticação JWT** com refresh tokens
- **Interface moderna e responsiva**
- **Notificações toast** para feedback do usuário
- **Dashboard do usuário** com informações da sessão
- **Persistência de sessão** com localStorage/sessionStorage

## 📁 Estrutura do Projeto

```
login-system-frontend/
├── index.html          # Página de login/registro
├── dashboard.html      # Dashboard do usuário
├── callback.html       # Página de callback OAuth
├── styles.css          # Estilos CSS
├── auth.js            # Lógica de autenticação
├── dashboard.js       # Lógica do dashboard
└── README.md          # Este arquivo
```

## ⚙️ Configuração

### 1. Configurar URL do Backend

Edite o arquivo `auth.js` e ajuste a URL do seu backend:

```javascript
const OAUTH_CONFIG = {
    baseUrl: 'http://localhost:3000', // Altere para a URL do seu backend
    // ...
};
```

### 2. Endpoints Necessários no Backend

O sistema espera os seguintes endpoints no seu backend:

#### OAuth 2.0
- `POST /oauth/clients` - Registrar cliente OAuth
- `GET /oauth/authorize` - Página de autorização
- `POST /oauth/token` - Trocar código por token
- `GET /oauth/userinfo` - Informações do usuário
- `POST /oauth/introspect` - Validar token
- `POST /oauth/revoke` - Revogar token

#### Autenticação Tradicional
- `POST /auth/login` - Login com username/senha
- `POST /auth/register` - Cadastro de usuário



## 🔧 Como Usar

### 1. Servir os Arquivos

Você pode usar qualquer servidor HTTP simples. Por exemplo:

```bash
# Com Python 3
python -m http.server 8000

# Com Node.js (npx serve)
npx serve .

# Com PHP
php -S localhost:8000
```

### 2. Acessar a Aplicação

Abra `http://localhost:8000` no seu navegador.

## 🔐 Fluxo OAuth 2.0

O sistema implementa o fluxo Authorization Code do OAuth 2.0:

1. **Registro do Cliente**: O frontend registra automaticamente um cliente OAuth
2. **Autorização**: Usuário é redirecionado para a página de autorização
3. **Callback**: Após autorização, o usuário retorna com um código
4. **Troca de Token**: O código é trocado por access_token e refresh_token
5. **Acesso à API**: O access_token é usado para requisições autenticadas

## 🎨 Interface

### Design Features
- **Gradiente moderno** no background
- **Glassmorphism** nos containers
- **Animações suaves** e transições
- **Ícones Font Awesome** para melhor UX
- **Responsivo** para mobile e desktop
- **Loading states** nos botões
- **Toast notifications** para feedback

### Componentes
- **Página de Login/Registro**: Username, senha, "lembrar de mim"
- **Dashboard Separado**: Informações completas do usuário
- **Botões OAuth**: Integração OAuth 2.0 completa
- **Sistema de Notificações**: Toast para sucesso, erro e info
- **Validação de Token**: Verificação automática de sessão

## 🔧 Personalização

### Cores
As cores principais estão definidas no CSS:
- **Primária**: `#667eea` (azul)
- **Secundária**: `#764ba2` (roxo)
- **Sucesso**: `#2ed573` (verde)
- **Erro**: `#ff4757` (vermelho)

### Logo e Branding
Edite o HTML para personalizar:
```html
<h1 class="logo">
    <i class="fas fa-shield-alt"></i>
    SecureAuth  <!-- Altere para seu nome -->
</h1>
```

## 🛡️ Segurança

### Implementado
- **State parameter** para prevenir CSRF
- **Validação de tokens** JWT
- **Refresh token** automático
- **Sanitização** de inputs
- **HTTPS** recomendado para produção

### Recomendações
- Use HTTPS em produção
- Configure CORS adequadamente no backend
- Implemente rate limiting
- Valide tokens no servidor
- Use cookies httpOnly para refresh tokens

## 🐛 Troubleshooting

### Problemas Comuns

1. **CORS Errors**
   - Configure o backend para aceitar requisições do frontend
   - Adicione headers CORS adequados

2. **OAuth Client Registration Fails**
   - Verifique se o endpoint `/oauth/clients` existe
   - Confirme se o backend aceita JSON no body

3. **Token Validation Fails**
   - Verifique se o endpoint `/api/user/profile` existe
   - Confirme se o header `Authorization: Bearer <token>` está sendo enviado

4. **Callback Not Working**
   - Verifique se a URL de callback está configurada corretamente
   - Confirme se o state parameter está sendo validado

## 📱 Compatibilidade

- **Navegadores**: Chrome, Firefox, Safari, Edge (versões modernas)
- **Dispositivos**: Desktop, tablet, mobile
- **JavaScript**: ES6+ (async/await, fetch API)

## 🤝 Contribuição

Para contribuir:
1. Fork o projeto
2. Crie uma branch para sua feature
3. Commit suas mudanças
4. Push para a branch
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo LICENSE para detalhes.

## 📞 Suporte

Se você encontrar problemas ou tiver dúvidas:
1. Verifique a seção de troubleshooting
2. Abra uma issue no repositório
3. Consulte a documentação do seu backend OAuth

---

**Desenvolvido com ❤️ para integração OAuth 2.0** 