# Volte. CRM — Prospecção Presencial (O!Fluxo & Volte!Sempre.)

CRM web responsivo (otimizado para **tablets em campo** e **painel desktop/mobile da liderança**) com a identidade visual oficial da **Volte.** (`usevolte.com.br`).

## Funcionalidades Principais

- **Fluxo Presencial em 2 Etapas**: O representante seleciona **O!Fluxo** ou **Volte!Sempre.**, tira a foto da fachada (com captura automática de GPS e endereço) e entra na loja. Ao sair, volta ao CRM e preenche os dados associados à foto salva online.
- **Status Inteligentes & Regra de Visita Técnica**: Voltar depois, Voltar tal dia, Proposta feita, Vai pensar, Dono ausente (com registro de dias/turnos que o dono costuma estar), Fechado, Sem interesse e **Visita Técnica** (com alerta e confirmação obrigatória de que a mensalidade já foi paga).
- **Agenda & Google Maps**: Direcionamento em 1 toque para o Google Maps nas visitas e na agenda de retornos.
- **Login Simples (Multitenant sem Supabase Auth)**:
  - Representantes entram apenas com seu e-mail `@usevolte.com.br` liberado pelo Manager (PIN padrão `1234` na tabela `crm_users`).
  - Managers pré-cadastrados: `c2mchip@gmail.com`, `joaodavies24@gmail.com`, `joaovictordavies123@gmail.com` (PIN inicial `1234`).
- **Painel Manager em Tempo Real**:
  - Acompanhamento ao vivo dos tablets online + localização + feed de visitas.
  - CRUD completo de representantes e managers com dados pessoais (CPF, RG, endereço) e **Chave PIX + dados bancários visíveis apenas para o Manager**.
  - **Extrato Financeiro** completo (diárias + comissões + bônus/descontos) com saldo **A Pagar** e **Pago**, cópia rápida do PIX e quitação em 1 clique.
  - **Alertas Sonoros Remotos** nos tablets em tempo real (com som sintetizado + voz em português + confirmação de leitura).
  - **Envio Rápido para Grupo do WhatsApp** (relatório do dia geral, O!Fluxo, Volte!Sempre., visita individual ou extrato).

## Como Configurar o Supabase

1. Crie um projeto no [Supabase](https://supabase.com).
2. Abra **SQL Editor → New Query**, cole todo o conteúdo do arquivo `supabase/schema.sql` e clique em **Run**.
3. Vá em **Project Settings → API** e copie:
   - `Project URL` → variável `NEXT_PUBLIC_SUPABASE_URL`
   - `anon / public key` → variável `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Variáveis de Ambiente na Vercel

Adicione estas **2 variáveis** em **Settings → Environment Variables** no seu projeto na Vercel:

| Nome da Variável | Valor |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL do seu projeto Supabase (`https://xxxx.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave `anon public` do Supabase |

Após adicionar, clique em **Redeploy** na Vercel.
