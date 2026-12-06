# JARVIS Evolution 3.0

Aplicação web local com interface holográfica,
backend Node.js, chat conectado à API da OpenAI,
tarefas, memória de sessão, voz do navegador
e diagnóstico.

## Requisitos

- Node.js 20 ou superior
- Chave de API da OpenAI para ativar respostas de IA
- Navegador atualizado

## Iniciar

1. Extraia o projeto.
2. Copie `.env.example` para `.env`.
3. Abra `.env` e coloque sua chave em OPENAI_API_KEY.
4. Abra o terminal na pasta do projeto.
5. Execute `npm start`.
6. Acesse http://localhost:3000.

Sem chave, o servidor e as funções de tarefas
e memória funcionam, mas o chat informa que a IA
não está configurada.

## Segurança e limites

- A chave da API fica no servidor, nunca no HTML.
- O servidor não expõe execução arbitrária de comandos.
- Não controla celular, computador, câmera ou casa inteligente.
- Tarefas e memória ficam em RAM e são apagadas
  ao reiniciar o servidor.
- Não use para guardar dados sensíveis.
- Antes de publicar na internet, adicione autenticação,
  HTTPS, limites de requisição e armazenamento persistente.
- A API pode gerar custos conforme o uso.

## Estrutura

- server.js: backend e rotas API
- public/index.html: interface
- public/style.css: visual
- public/app.js: comunicação, tarefas, memória e voz
- .env.example: exemplo de configuração

## Próximas melhorias

1. Banco de dados persistente.
2. Autenticação por usuário.
3. Conversação por voz em tempo real.
4. Visão computacional com consentimento.
5. Integrações com permissões e registros de ações.
