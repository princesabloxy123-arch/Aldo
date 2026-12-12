# Prof. Dr. Aldo Maurício — Plataforma de Concursos

Plataforma educacional com editais em tempo real do PCI Concursos (foco em Macapá/AP e todos os estados), comparador inteligente de editais, apostilas PDF/Word com liberação via Pix e senha pessoal, certificados de honraria pós-prova, robô **Fala com Aldo**, sala ao vivo de sábado e aplicativo instalável (PWA).

## Como subir para o GitHub e hospedar no Render

1. **Subir no GitHub**
   ```bash
   git init
   git add .
   git commit -m "Plataforma Prof. Dr. Aldo Maurício pronta para produção"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/SEU_REPOSITORIO.git
   git push -u origin main
   ```

2. **Hospedar no Render (Web Service ou Blueprint)**
   - No painel do [Render](https://render.com), clique em **New + > Blueprint** (usando o arquivo `render.yaml` incluído) ou **New + > Web Service** conectado ao seu repositório do GitHub.
   - **Runtime**: Node (versão `22.14.0` ou superior — já configurado no `render.yaml`)
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Variáveis de Ambiente (Environment Variables)**:
     - `NODE_ENV` = `production`
     - `GEMINI_API_KEY` = sua chave do Gemini AI
     - `APP_URL` = URL do seu serviço no Render (ex.: `https://prof-aldo-mauricio-concursos.onrender.com`)

3. **Autorizar domínio no Firebase Authentication**
   - No Console do Firebase > Authentication > Settings > Authorized domains, adicione o domínio gerado pelo Render (ex.: `seu-app.onrender.com`) para que o login com Google funcione em produção.
