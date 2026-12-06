# 🤖 J.A.R.V.I.S. ULTIMATE AI

Assistente pessoal inteligente com IA (Claude), banco na nuvem (Supabase), voz, Sentinela com câmera e Lockdown validado no servidor.

**Desenvolvido por Mr. Robot.**

## Arquitetura
| Camada | Tecnologia |
|---|---|
| Frontend | HTML + CSS + JavaScript puro (PWA), hospedado no Netlify |
| Banco | Supabase PostgreSQL com RLS em todas as tabelas |
| Login | Supabase Auth (e-mail e senha) |
| Lockdown | PIN com bcrypt verificado no servidor (`unlock_with_pin`), sessão com expiração e RLS que só libera dados com o sistema desbloqueado |
| IA | Edge Function `jarvis-ai` → API do Claude, com ferramentas, pesquisa web, limites de uso e controle de custo |
| Alertas | Edge Function `jarvis-alert` → Telegram (foto do intruso) |
| Evidências | Supabase Storage, bucket privado `evidence` (pasta por usuário) |
| Tempo real | Supabase Realtime (tarefas, notas, segurança, lembretes) |

## Configuração (uma vez)
1. **Chave do Claude** — crie em https://console.anthropic.com e cadastre em
   Supabase → projeto `jarvis-ultimate` → Edge Functions → Secrets: `ANTHROPIC_API_KEY`.
   (Opcional: `JARVIS_MODEL` para trocar o modelo.)
2. **Telegram (opcional)** — crie um bot no @BotFather e cadastre `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID` nos mesmos Secrets.
3. Abra o site, crie a conta, confirme o e-mail, crie o PIN.

Nenhuma chave secreta fica no código. A chave `anon` no `app.js` é pública por design; a proteção vem do RLS.

## Módulos
Painel · JARVIS IA (voz, "Ei JARVIS", nuvem holográfica, anexos de texto) · Sentinela (rosto/movimento, foto, vídeo, sirene, Telegram) · Ocorrências · Tarefas e subtarefas · Agenda e lembretes · Notas · Memória · SST (checklists, NC → plano de ação, DDS com IA, CSV/PDF) · Tradutor · Biblioteca de prompts · Catálogo de funcionalidades · Admin · Configurações.

O **Catálogo** dentro do app mostra, com honestidade, o que está ativo, o que depende de configuração e o que está planejado.

## Limites conhecidos
- Lembretes tocam com o app aberto; envio com o navegador fechado está planejado (pg_cron + Telegram).
- Busca semântica (pgvector) e reconhecimento de pessoas autorizadas estão planejados.
- Um site não consegue bloquear atalhos do Windows. Veja `KIOSK-WINDOWS.md`.

Veja `DATABASE.md` para o modelo de dados.
