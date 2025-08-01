# Configuração do Backend OAuth 2.0

## 🔍 Problema Identificado

O erro `{"error":"unauthorized","error_description":"Usuário não autenticado"}` indica que seu endpoint `/oauth/authorize` precisa que o usuário esteja autenticado primeiro.

## 🛠️ Soluções para o Backend

### Opção 1: Integrar Login ao OAuth (Recomendado)

Modifique seu endpoint `/oauth/authorize` para:

```javascript
// Seu endpoint /oauth/authorize deve:
app.get('/oauth/authorize', async (req, res) => {
  const { response_type, client_id, redirect_uri, scope, state } = req.query;
  
  // 1. Verificar se o usuário está logado
  if (!req.session.user) {
    // 2. Se não estiver logado, mostrar página de login
    return res.render('oauth-login', {
      client_id,
      redirect_uri,
      scope,
      state
    });
  }
  
  // 3. Se estiver logado, gerar código de autorização
  const authCode = generateAuthCode();
  
  // 4. Redirecionar com o código
  const redirectUrl = `${redirect_uri}?code=${authCode}&state=${state}`;
  res.redirect(redirectUrl);
});
```

### Opção 2: Página de Login OAuth

Crie uma página de login específica para OAuth:

```html
<!-- oauth-login.ejs -->
<form action="/oauth/login" method="POST">
  <input type="hidden" name="client_id" value="<%= client_id %>">
  <input type="hidden" name="redirect_uri" value="<%= redirect_uri %>">
  <input type="hidden" name="scope" value="<%= scope %>">
  <input type="hidden" name="state" value="<%= state %>">
  
  <input type="text" name="username" placeholder="Usuário" required>
  <input type="password" name="password" placeholder="Senha" required>
  <button type="submit">Login e Autorizar</button>
</form>
```

### Opção 3: Middleware de Autenticação

Crie um middleware que redireciona para login se não autenticado:

```javascript
const requireOAuthAuth = (req, res, next) => {
  if (!req.session.user) {
    // Salvar parâmetros OAuth na sessão
    req.session.oauth_params = req.query;
    return res.redirect('/login?oauth=true');
  }
  next();
};

app.get('/oauth/authorize', requireOAuthAuth, (req, res) => {
  // Usuário já está autenticado, gerar código
  const authCode = generateAuthCode();
  const { redirect_uri, state } = req.query;
  
  res.redirect(`${redirect_uri}?code=${authCode}&state=${state}`);
});
```

## 🔧 Implementação Recomendada

### 1. Modificar o Endpoint de Autorização

```javascript
app.get('/oauth/authorize', async (req, res) => {
  const { response_type, client_id, redirect_uri, scope, state } = req.query;
  
  // Validar cliente OAuth
  const client = await OAuthClient.findOne({ clientId: client_id });
  if (!client) {
    return res.status(400).json({ error: 'invalid_client' });
  }
  
  // Verificar se usuário está logado
  if (!req.session.userId) {
    // Salvar parâmetros OAuth para continuar após login
    req.session.oauth_pending = {
      client_id,
      redirect_uri,
      scope,
      state
    };
    
    // Redirecionar para login
    return res.redirect('/login?oauth=true');
  }
  
  // Usuário está logado, gerar código de autorização
  const authCode = await generateAuthorizationCode(req.session.userId, client_id);
  
  // Redirecionar com código
  const redirectUrl = `${redirect_uri}?code=${authCode}&state=${state}`;
  res.redirect(redirectUrl);
});
```

### 2. Modificar o Endpoint de Login

```javascript
app.post('/auth/login', async (req, res) => {
  const { username, password } = req.body;
  
  // Autenticar usuário
  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ message: 'Credenciais inválidas' });
  }
  
  // Salvar na sessão
  req.session.userId = user.id;
  
  // Verificar se há OAuth pendente
  if (req.session.oauth_pending) {
    const { client_id, redirect_uri, scope, state } = req.session.oauth_pending;
    
    // Gerar código de autorização
    const authCode = await generateAuthorizationCode(user.id, client_id);
    
    // Limpar dados pendentes
    delete req.session.oauth_pending;
    
    // Redirecionar para callback OAuth
    const redirectUrl = `${redirect_uri}?code=${authCode}&state=${state}`;
    return res.redirect(redirectUrl);
  }
  
  // Login normal
  const token = generateJWT(user);
  res.json({ message: 'Login realizado com sucesso', token, user });
});
```

### 3. Função para Gerar Código de Autorização

```javascript
async function generateAuthorizationCode(userId, clientId) {
  const code = crypto.randomBytes(32).toString('hex');
  
  await OAuthAuthorizationCode.create({
    code,
    userId,
    clientId,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000) // 10 minutos
  });
  
  return code;
}
```

## 🧪 Testando

### 1. Testar Fluxo Completo

1. Acesse: `http://localhost:8000`
2. Clique em "Login com OAuth 2.0"
3. Você deve ser redirecionado para: `http://localhost:3000/oauth/authorize?...`
4. Se não estiver logado, deve aparecer a página de login
5. Após login, deve ser redirecionado para o callback com o código

### 2. Verificar Logs

```bash
# No seu backend, adicione logs:
console.log('OAuth Authorize:', req.query);
console.log('Session:', req.session);
console.log('User:', req.session.userId);
```

## 🔍 Debugging

### Verificar se o Cliente OAuth Existe

```bash
curl -X POST http://localhost:3000/oauth/clients \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test App",
    "redirectUris": ["http://localhost:8000/callback.html"],
    "scopes": ["read", "write"]
  }'
```

### Verificar Sessão

```javascript
// No seu backend
app.get('/debug/session', (req, res) => {
  res.json({
    session: req.session,
    userId: req.session.userId,
    oauth_pending: req.session.oauth_pending
  });
});
```

## ✅ Checklist

- [ ] Endpoint `/oauth/authorize` verifica autenticação
- [ ] Se não autenticado, redireciona para login
- [ ] Após login, continua fluxo OAuth
- [ ] Gera código de autorização
- [ ] Redireciona para callback com código
- [ ] Endpoint `/oauth/token` troca código por token
- [ ] Endpoint `/oauth/userinfo` retorna dados do usuário

## 🚀 Próximos Passos

1. Implementar as modificações no backend
2. Testar o fluxo completo
3. Configurar HTTPS para produção
4. Implementar PKCE para maior segurança 